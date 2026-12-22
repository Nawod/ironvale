import type {WorkerPose} from './worker-motion';
import type {SoldierPose} from './soldier-motion';
import {AdditiveBlending,Color,CylinderGeometry,IcosahedronGeometry,InstancedMesh,MeshBasicMaterial,Object3D,Scene,Vector3} from 'three';
import type {Entity} from '../sim/types';
import type {SpecialUnit} from '../sim/arsenal';

const up=new Vector3(0,1,0),tau=Math.PI*2;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const wave=(v:number)=>Math.sin(Math.PI*clamp(v));
// Bounded shared instance pools. Only visible attackers and their last public
// impact point enter this renderer, never a lookup into hidden enemy state.
export class TribalEffects{
 private glow:InstancedMesh;
 private solid:InstancedMesh;
 private spark:InstancedMesh;
 private object=new Object3D();
 private color=new Color();
 private pools:InstancedMesh[];
 private sources=new Map<number,{tick:number;p:Vector3}>();
 private tick=0;
 constructor(private scene:Scene,capacity=2048){
  const light=new MeshBasicMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,opacity:.83,toneMapped:false});
  this.glow=new InstancedMesh(new CylinderGeometry(1,1,1,5),light,capacity);
  this.spark=new InstancedMesh(new IcosahedronGeometry(1,0),light,capacity);
  this.solid=new InstancedMesh(new CylinderGeometry(.25,1,1,5),new MeshBasicMaterial(),capacity);
  this.pools=[this.glow,this.spark,this.solid];
  for(const mesh of this.pools){mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);}
 }
 begin(tick:number){
  for(const mesh of this.pools)mesh.count=0;
  for(const [id,s] of this.sources)if(tick<s.tick||tick-s.tick>=20)this.sources.delete(id);
  this.tick=tick;
 }
 private line(a:Vector3,b:Vector3,r:number,c:number,mesh=this.glow){
  if(r<.001||mesh.count>=mesh.instanceMatrix.count)return;
  const o=this.object;
  o.position.subVectors(b,a);const length=o.position.length();
  if(length<.00001)return;
  o.quaternion.setFromUnitVectors(up,o.position.normalize());
  o.position.lerpVectors(a,b,.5);o.scale.set(r,length,r);o.updateMatrix();
  mesh.setColorAt(mesh.count,this.color.setHex(c));mesh.setMatrixAt(mesh.count++,o.matrix);
 }
 private dot(p:Vector3,r:number,c:number){
  if(r<.001||this.spark.count>=this.spark.instanceMatrix.count)return;
  const o=this.object;o.position.copy(p);o.scale.setScalar(r);o.updateMatrix();
  this.spark.setColorAt(this.spark.count,this.color.setHex(c));this.spark.setMatrixAt(this.spark.count++,o.matrix);
 }
 add(type:SpecialUnit,e:Entity,pos:Vector3,targetGround:number){
  const fx=e.attackFx;if(!fx)return;
  const t=this.tick-fx.tick;if(t<0||t>=20)return;
  let source=this.sources.get(e.id);
  if(!source||source.tick!==fx.tick){source={tick:fx.tick,p:pos.clone()};this.sources.set(e.id,source);}
  const a=source.p,b=new Vector3(fx.x,targetGround+(fx.height??0),fx.y);
  const dir=b.clone().sub(a);dir.y=0;dir.normalize();
  const right=new Vector3(dir.z,0,-dir.x);
  const at=(p:Vector3,x:number,y:number,z:number)=>p.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(dir,z);
  const radial=(p:Vector3,i:number,r:number,y:number)=>at(p,Math.cos(i)*r,y,Math.sin(i)*r);
  const burst=(p:Vector3,u:number,c:number)=>{
   if(u<=0||u>=1)return;
   for(let i=0;i<14;i++){
    const angle=i*2.4,len=.46+i%5*.14;
    const tip=radial(p,angle,len*u,.075+wave(u)*(.34+i%4*.23));
    this.line(tip,radial(p,angle,len*u*.79,.08+wave(u)*(.29+i%4*.2)),.024*(1-u),c);
    this.dot(tip,.052*(1-u),c);
   }
  };
  switch(type){
   case 'veilPanther':{
    for(let j=-1;j<=1;j++){
     const u=(t-2-j*.55)/8;
     if(u<0||u>=1)continue;
     const slash=(v:number)=>at(b,j*.175+.57-v*1.04,1.46-1.22*v,-.35+.45*wave(v));
     for(let i=0;i<10;i++){
      const v=clamp(1.8*u-i*.081);
      this.line(slash(v),slash(clamp(v-.081)),.043*wave(v),i<3?0xadfffd:0x00cabc);
     }
    }
    burst(b,(t-5)/8,0x42ffe4);break;
   }
   case 'moonStag':{
    const u=clamp(t/19);
    for(let j=0;j<8;j++){
     const angle=j*tau/8+u*.52;
     const petal=(v:number)=>radial(a,angle+.26*Math.sin(v*tau),(.24+1.63*wave(v))*Math.sqrt(u),.068+.19*wave(v));
     for(let i=0;i<10;i++)this.line(petal(i/10),petal((i+1)/10),.021*wave(u),j%2?0x83ff98:0xfff09c);
     this.dot(radial(a,angle+u,1.42*wave(u),u*2.46),.074*wave(u),0xb8ff84);
    }
    for(const d of [-1,1])this.dot(at(pos,d*.51,2.14,.54),.157*wave(u),0xfff4a7);
    break;
   }
   case 'mountainOx':{
    const u=clamp((t-4)/14);
    for(let j=0;j<9&&u>0&&u<1;j++){
     const angle=j*tau/9;
     let prev=radial(b,angle,.09,.045);
     for(let i=1;i<=4;i++){
      const next=radial(b,angle+.13*Math.sin(i*7+j),i*.374*Math.sqrt(u),.051);
      this.line(prev,next,.056*(1-u),0x532c1d,this.solid);
      this.line(prev,next,.027*(1-u),0xff9217);prev=next;
     }
     this.line(prev,radial(b,angle,1.6*Math.sqrt(u),.064+wave(u)*(.24+j%3*.18)),.14*wave(u),0x84543a,this.solid);
    }
    burst(b,u,0xffb348);break;
   }
   case 'sunEngine':{
    const core=at(a,0,1.25,.26),hit=at(b,0,.64,0);
    const power=wave((t-2)/9);
    this.dot(core,.48*wave(t/11),0xff931c);
    if(power>0){
     this.line(core,hit,.118*power,0xff6511);
     this.line(core,hit,.043*power,0xfff1ac);
     for(let j=0;j<12;j++){
      const v=(j/12+t*.08)%1;
      this.dot(at(core.clone().lerp(hit,v),.18*Math.cos(v*19+t),.18*Math.sin(v*19+t),0),.048*power,0xffbe32);
     }
    }
    burst(hit,(t-3)/13,0xff9029);break;
   }
   case 'riverCobra':{
    const from=at(a,0,1.31,1.02);
    for(let j=0;j<14;j++){
     const v=(t-3-j*.26)/8;
     if(v<0||v>1)continue;
     const p=from.clone().lerp(b,v);p.y+=wave(v)*.56+.53*v;
     this.dot(at(p,.05*Math.sin(v*17),0,0),.117-j*.006,j<4?0xc2ff42:0x48cf05);
    }
    burst(b,(t-10)/10,0x90ff26);break;
   }
   case 'tideBallista':{
    const u=(t-3)/10;
    if(u>=0&&u<=1){
     const tip=at(a,0,1.01,Math.min(1.95,a.distanceTo(b))).lerp(at(b,0,.61,0),u);tip.y+=.18*wave(u);
     const tail=at(tip,0,.04,-2.02);
     this.line(tail,tip,.077,0x784722,this.solid);
     this.line(at(tip,0,0,-.42),tip,.147,0xffdfa6,this.solid);
     for(const d of [-1,1])this.line(at(tip,d*.17,0,-.42),tip,.054,0xfff5bb,this.solid);
     for(let i=0;i<15;i++){
      const angle=i*.62+t;
      this.dot(at(tip,.126*Math.cos(angle),.126*Math.sin(angle),-i*.14),.054,0x57baff);
     }
    }
    burst(b,(t-12)/8,0x63dfff);break;
   }
  }
 }
 work(p:WorkerPose,origin:Vector3,heading:number){
  const job=p.job;if(!job||job==='hunt')return;
  const u=(p.phase-.5)/.31;
  if(u<0||u>=1)return;
  const ground=job==='farm'||job==='pick',metal=job==='mine'||job==='repair';
  const z=job==='repair'?.61:job==='build'?.78:ground?.66:.94;
  const y=ground?.11:job==='mine'?.59:job==='build'?.83:.94;
  const c=job==='farm'?0x93612e:job==='pick'?0x92b24a:metal?0xffbd5f:0xc38a4d;
  const a=origin.clone();a.x+=Math.sin(heading)*z;a.z+=Math.cos(heading)*z;a.y+=y;
  for(let i=0;i<5;i++){
   const angle=i*2.4,dx=.39*Math.cos(angle),dz=.42*Math.sin(angle);
   const tip=a.clone().add(new Vector3(dx*u,(.17+i*.031)*wave(u)-y*u*u,dz*u));
   const tail=tip.clone().add(new Vector3(dx*.16,.066*(1-u),dz*.16));
   this.line(tip,tail,.032*(1-u),c,this.solid);
   if(metal&&i%2===0)this.dot(tip,.031*(1-u),c);
  }
 }
 soldier(p:SoldierPose,e:Entity,pos:Vector3,targetGround:number){
  const fx=e.attackFx;if(!fx)return;
  const age=p.age-p.impact;
  if(age<0||age>=12)return;
  let source=this.sources.get(e.id);
  if(!source||source.tick!==fx.tick){source={tick:fx.tick,p:pos.clone()};this.sources.set(e.id,source);}
  const a=source.p,b=new Vector3(fx.x,targetGround+(fx.height??0),fx.y);
  const dir=b.clone().sub(a);dir.y=0;dir.normalize();
  const side=new Vector3(dir.z,0,-dir.x);
  const at=(v:Vector3,x:number,y:number,z:number)=>v.clone().addScaledVector(side,x).addScaledVector(up,y).addScaledVector(dir,z);
  const c=p.style.color,u=age/12,power=wave(u),hit=at(b,0,.99,0);
  if(p.ranged){
   const start=at(a,0,1.31,.64),fly=clamp(age/7);
   const flight=(v:number)=>{const point=start.clone().lerp(hit,v);point.y+=wave(v)*(p.prop==='boulder'?1.5:.21);return point;};
   if(fly<1){
    const tip=flight(fly),tail=at(tip,0,.016,-.67);
    if(p.prop==='chakra'){
     const spin=(v:number)=>at(tip,.27*Math.cos(v),.05*Math.sin(v),.27*Math.sin(v));
     for(let j=0;j<10;j++)this.line(spin(j*tau/10+age),spin((j+1)*tau/10+age),.03,j%2?0xe9c069:0xc9d4d2,this.solid);
     for(let j=1;j<5;j++)this.dot(flight(clamp(fly-j*.06)),.05-j*.008,0xffb14a);
    }else if(p.prop==='boulder'){
     this.line(at(tip,-.2,-.05,0),at(tip,.06,.03,0),.24,0x857b70,this.solid);this.line(at(tip,.2,.06,0),at(tip,-.05,0,0),.22,0x6f665c,this.solid);
    }else{
    this.line(tail,tip,.022,0x77452a,this.solid);
    this.line(at(tip,0,0,-.14),tip,.048,0xc1b691,this.solid);
    }
    if(p.magic){
     this.line(tail,tip,.028,c);
     for(let j=0;j<8;j++)this.dot(flight(clamp(fly-j*.052)),.056-j*.006,c);
    }
   }
  }
  const impact=clamp((age-(p.ranged?7:0))/5);
  if(impact>0&&impact<1)for(let j=0;j<6;j++){
   const d=j*2.4;
   this.line(hit,at(hit,.38*Math.cos(d)*impact,.51*Math.sin(d)*impact,.33*impact),.018*(1-impact),p.magic?c:0xf9c072);
  }
  if(!p.magic)return;
  switch(p.tribe){
   case 'yakka':{
    // Warden veil curves around the shield arm.
    for(let i=0;i<14;i++){
     const arc=(v:number)=>at(a,.82*Math.sin(v),.98+.18*Math.sin(2*v+u*5),.83*Math.cos(v));
     this.line(arc(i*.23-1.6),arc((i+1)*.23-1.6),.026*power,c);
    }
    for(let i=0;i<7;i++)this.dot(at(a,.73*Math.cos(i*2.4),.25+u*1.48,.49*Math.sin(i*2.4)),.064*power,c);
    break;
   }
   case 'raksha':{
    for(let j=0;j<16;j++){
     const v=(j/16+u)%1;
     this.dot(at(hit,Math.sin(j*2.4)*(.15+v*.34),v*.91-.19,Math.cos(j*2.4)*.37),.105*(1-v)*power,j%2?c:0xffb228);
    }
    break;
   }
   case 'naga':{
    for(let j=0;j<2;j++)for(let i=0;i<15;i++){
     const tide=(v:number)=>at(a,.69*Math.cos(v),.1+u*1.39+.21*Math.sin(v*2),.69*Math.sin(v));
     const d=i*.188+u*5+j*Math.PI;
     this.line(tide(d),tide(d+.19),.034*power,c);
    }
    break;
   }
   case 'deva':
    for(let j=0;j<4;j++){
     const v=clamp((age-j*.91)/8),x=Math.sin(j*4)*.61;
     this.line(at(hit,x*(1-v),2.37*(1-v),-.45*(1-v)),at(hit,x*(1-v),2.37*(1-v)+.57,-.56*(1-v)),.025*wave(v),c);
    }
    break;
   case 'giants':
    for(let i=0;i<10;i++){
     const dust=(v:number)=>at(b,Math.cos(i*2.4)*v,.051,Math.sin(i*2.4)*v);
     const radius=Math.sqrt(u)*1.4;
     this.line(dust(radius*.23),dust(radius),.04*(1-u),c);
     this.line(dust(radius),dust(radius).addScaledVector(up,power*(.23+i%4*.14)),power*.125,0x634031,this.solid);
    }
    break;
   case 'humans':
    for(let j=0;j<3;j++)for(let i=0;i<10;i++){
     const crest=(v:number)=>at(a,v,.12+.16*Math.sin(4*v+u*7+j),.41+u*1.37-v*v*.48-j*.19);
     this.line(crest(i*.16-.8),crest(i*.16-.64),power*.024,j===1?c:0x72daff);
    }
  }
 }
 end(){
  for(const mesh of this.pools)if(mesh.count){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 }
 dispose(){
  for(const mesh of this.pools){this.scene.remove(mesh);mesh.geometry.dispose();mesh.dispose();}
  for(const material of new Set(this.pools.map(m=>m.material as MeshBasicMaterial)))material.dispose();
  this.sources.clear();
 }
}
