import {BoxGeometry,BufferGeometry,Color,CylinderGeometry,Float32BufferAttribute,MeshStandardMaterial,Object3D,SphereGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {ModelPart} from './models3d';
import type {Vec} from './lanka-geometry3d';
import {COLORS} from '../sim/definitions';

export const basalt=0x39383d, ebony=0x1a161a, bronze=0xbb702e, gold=0xffbe56, ivory=0xffebc0, sea=0x085051, light=0x32ffe5, timber=0x512a18, team=-1;
const cube=new BoxGeometry(),orb=new SphereGeometry(.5,10,7),rod=new CylinderGeometry(.5,.5,1,8);
const up=new Vector3(0,1,0);
type Finish='metal'|'body'|'glow'|'banner';
export class Carving {
 private groups=new Map<Finish,BufferGeometry[]>();
 private obj=new Object3D();
 // Repeat just the relief around the local vertical axis, leaving the shared
 // roof and core alone. Rotating preserves winding and handed symbols.
 radial(count:2|4,draw:()=>void){
  const starts=new Map(Array.from(this.groups,([key,list])=>[key,list.length]));
  draw();
  for(const [key,list] of this.groups){
   const start=starts.get(key)??0,end=list.length;
   for(let side=1;side<count;side++)for(let i=start;i<end;i++)
    list.push(list[i].clone().rotateY(side*2*Math.PI/count));
  }
 }
 private put(g:BufferGeometry,c:number){
  const finish=c===team?'banner':c===light||c===0xff8422?'glow':c===gold||c===bronze?'metal':'body';
  const group=this.groups.get(finish)??[];
  const color=new Color(c===team?0xffffff:c),data=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<data.length;i+=3)color.toArray(data,i);
  g.deleteAttribute('uv');g.setAttribute('color',new Float32BufferAttribute(data,3));group.push(g);this.groups.set(finish,group);
 }
 shape=(base:BufferGeometry,c:number,p:Vec,s:Vec,r:Vec=[0,0,0])=>{
  this.obj.position.fromArray(p);this.obj.scale.fromArray(s);this.obj.rotation.set(...r);this.obj.updateMatrix();
  this.put(base.clone().applyMatrix4(this.obj.matrix),c);
 };
 box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r:Vec=[0,0,0])=>this.shape(cube,c,[x,y,z],[w,h,d],r);
 ball=(c:number,p:Vec,s:Vec,tilt=0)=>this.shape(orb,c,p,s,[0,0,tilt]);
 line=(c:number,a:Vec,b:Vec,w:number,end=w)=>{
  const delta=new Vector3(...b).sub(new Vector3(...a));
  const len=delta.length();if(len<.00001)return;
  const g=w===end?rod.clone():new CylinderGeometry(end/w*.5,.5,1,8);
  this.obj.position.fromArray(a).addScaledVector(delta,.5);this.obj.scale.set(w,len,w);
  this.obj.quaternion.setFromUnitVectors(up,delta.normalize());this.obj.updateMatrix();
  this.put(g.applyMatrix4(this.obj.matrix),c);
 };
 curl=(x:number,y:number,z:number,r:number,c=gold,dir=1)=>{
  let last:Vec=[x,y,z];
  for(let i=1;i<=18;i++){
   const a=i*.54,t=r*i/18,p:Vec=[x+dir*t*Math.cos(a),y+t*Math.sin(a),z];
   this.line(c,last,p,r*.17);last=p;
  }
 };
 // The same relief is used at different scales on the doors, helmets and barding.
 mask=(x:number,y:number,z:number,s:number,half=false)=>{
  const p=(a:number,b:number,d:number):Vec=>[x+a*s,y+b*s,z+d*s];
  const oval=(c:number,a:number,b:number,d:number,w:number,h:number,l:number,t=0)=>this.ball(c,p(a,b,d),[w*s,h*s,l*s],t);
  oval(ebony,0,half?-.17:0,0,1,half?.42:.95,.48);
  for(const k of [-1,1]){
   oval(bronze,k*.38,-.14,.13,.31,.36,.2);
   oval(ebony,k*.38,-.14,.17,.265,.31,.2);
   this.curl(x+k*.39*s,y-.13*s,z+.276*s,.112*s,gold,k);
   if(half)continue;
   oval(bronze,k*.22,.12,.18,.51,.23,.13,k*.39);
   oval(ebony,k*.22,.064,.215,.446,.183,.115,k*.39);
   oval(light,k*.21,.054,.257,.296,.098,.07,k*.39);
   this.line(gold,p(0,.09,.26),p(k*.48,.31,.15),s*.045,s*.008);
   this.line(bronze,p(k*.39,.22,.05),p(k*.54,.42,.005),s*.175,s*.1);
   this.line(gold,p(k*.54,.4,.005),p(k*.56,.62,-.09),s*.103,.001);
   this.line(bronze,p(k*.32,-.31,.16),p(k*.38,-.36,.3),s*.19,s*.16);
   this.line(ivory,p(k*.38,-.36,.3),p(k*.49,-.25,.41),s*.16,s*.108);
   this.line(ivory,p(k*.49,-.25,.41),p(k*.53,-.07,.425),s*.11,s*.05);
   this.line(ivory,p(k*.53,-.07,.425),p(k*.51,.066,.39),s*.052,.001);
  }
  if(!half)for(const a of [-1,1]){
   this.line(gold,p(0,.434,.085),p(a*.3,.31,.17),.037*s,.022*s);
   this.line(bronze,p(a*.09,-.18,.31),p(a*.228,-.245,.263),.058*s,.009*s);
   this.line(gold,p(a*.06,-.021,.264),p(a*.317,.036,.249),.021*s,.007*s);
  }
  oval(bronze,0,-.054,.241,.123,.3,.135);
  oval(gold,0,-.162,.287,.24,.083,.105);
  if(!half){
   this.box(gold,x,y+.28*s,z+.226*s,.18*s,.18*s,.05*s,[0,0,.785]);
   oval(sea,0,.28,.267,.143,.174,.08);
   oval(light,0,.28,.302,.06,.108,.035);
  }
 };
 finish(){
  return Array.from(this.groups,([kind,group])=>{
   const geometry=mergeGeometries(group,false)!;group.forEach(g=>g.dispose());
   geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.userData.yakka=true;
   return {geometry,kind};
  });
 }
}

// Geometry is shared across owners. Only the small identification ribbon is dyed.
export class YakkaBank{
 private templates=new Map<string,ReturnType<Carving['finish']>>();
 private materials=new Map<string,MeshStandardMaterial>();
 private variants=new Map<string,ModelPart[]>();
 get(key:string,owner:number,build:(kit:Carving)=>void){
  const id=key+':'+owner,cached=this.variants.get(id);if(cached)return cached;
  let template=this.templates.get(key);
  if(!template){const kit=new Carving();build(kit);template=kit.finish();this.templates.set(key,template);}
  const parts=template.map<ModelPart>(({geometry,kind})=>{
   const name=kind==='banner'?kind+owner:kind;
   let material=this.materials.get(name);
   if(!material){
    material=new MeshStandardMaterial({name:'Yakka '+name,color:kind==='banner'?COLORS[owner]:0xffffff,vertexColors:true,roughness:kind==='metal'?.38:.81,metalness:kind==='metal'?.32:0});
    if(kind==='body'||kind==='metal'){
     // Local coordinates keep the grain fixed to each moving carving.
     material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 carvingPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n carvingPoint=position;');
      shader.fragmentShader=`varying vec3 carvingPoint;
       float grain(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
       }
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 g=carvingPoint*vec3(43.,102.,68.);
       float fleck=grain(floor(g*2.))*.29+grain(floor(g*.37))*.18;
       diffuseColor.rgb*=.726+fleck+.086*sin(g.y*1.24+sin(g.x*.25)+sin(g.z*.21));
      `);
     };
    }
    if(kind==='glow'){material.emissive.setHex(0x10716a);material.emissiveIntensity=1.5;}
    if(kind==='banner')material.userData.lankaRole='team';
    this.materials.set(name,material);
   }
   return {geometry,material,position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]};
  });
  this.variants.set(id,parts);return parts;
 }
 dispose(){
  this.templates.forEach(parts=>parts.forEach(p=>p.geometry.dispose()));
  this.materials.forEach(m=>m.dispose());this.templates.clear();this.variants.clear();this.materials.clear();
 }
}
