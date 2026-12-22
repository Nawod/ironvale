import {DoubleSide,Euler,Matrix4,MeshStandardMaterial,Quaternion,Vector3} from 'three';
import {COLORS} from '../sim/definitions';
import {isTribe} from '../sim/factions';
import type {Entity} from '../sim/types';
import type {ModelPart} from './models3d';
import type {ImportedPoseOptions} from './imported-models3d';
import {FigureMesh,type V} from './figure-mesh';
import {traits,torso,face,sides} from './figure-art';
import {limb,equipment} from './figure-kit';
import {elephant,mount,hoof,pillar,trunk} from './figure-mount';
import {stroke,WorkerTools} from './worker-motion';
import {soldierWeapon} from './soldier-motion';
import {eliteCrest,eliteEquipment,eliteProp,serpentShield} from './elite-kit';
import {eliteUnits,type EliteUnit} from '../sim/elites';

const origin:V=[0,0,0],one:V=[1,1,1],down=new Vector3(0,-1,0);
const offset=(p:V,r:V=origin,s:V=one)=>new Matrix4().compose(new Vector3(...p),new Quaternion().setFromEuler(new Euler(...r)),new Vector3(...s));
const point=(a:Matrix4,p:V=origin)=>new Vector3(...p).applyMatrix4(a);
const aim=(p:Vector3,v:Vector3)=>new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(down,v.clone().normalize())).setPosition(p);
const mountTypes=['scout','cavalry','heavyCavalry','warElephant'];
const roles=['villager','spearman','swordsman','pikeman','archer','crossbowman','champion',...eliteUnits as string[],...mountTypes];

// Reuse the sculpted pieces across all poses and owners. The moving joints
// change only the instance transforms. No per-soldier meshes or mixers.
export class FigureRig{
 private pieces=new Map<string,ModelPart>();
 private material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.71,metalness:.13});
 constructor(){
  // Fine engraving is generated in local coordinates so it follows each joint.
  this.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 carvingP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n carvingP=position;');
   shader.fragmentShader='varying vec3 carvingP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=carvingP*vec3(102.,144.,116.);
    float visibility=1.-smoothstep(.8,3.,length(fwidth(p)));
    float grain=fract(sin(dot(floor(p*1.7),vec3(17.3,38.1,51.6)))*15863.47);
    diffuseColor.rgb*=1.+visibility*(.32*(grain-.5)+.08*sin(p.y*1.25+sin(p.x)));
   `);
  };
 }
 private colors=new Map<number,MeshStandardMaterial>();
 private tools=new WorkerTools();
 private frames=new Map<string,ModelPart[]>();
 private tags=new Map<string,ModelPart>();
 private piece(key:string,low:boolean,make:(m:FigureMesh)=>void){
  let part=this.pieces.get(key);
  if(!part){
   const mesh=new FigureMesh(low);make(mesh);
   part={geometry:mesh.finish(),material:this.material,position:origin,rotation:origin,scale:one};
   this.pieces.set(key,part);
  }
  return part;
 }
 get(e:Entity,id:unknown,pose:ImportedPoseOptions):ModelPart[]|undefined{
  if(!isTribe(id)||e.kind!=='unit'||!roles.includes(e.type))return;
  const worker=e.type==='villager',rider=mountTypes.includes(e.type),big=e.type==='warElephant',tusks=big||rider&&id==='giants';
  const low=pose.detail==='crowd',count=low?6:16;
  const action=pose.job??(pose.attacking?'attack':pose.moving?'walk':'idle');
  const frame=action==='idle'?0:Math.floor((pose.phase??pose.time)%1*count);
  const key=[id,e.type,action,low,frame,e.owner].join('/');
  const existing=this.frames.get(key);if(existing)return existing;
  const guard=eliteProp(e.type),l={...traits(id,worker,rider),...(guard?{cloth:guard.cloth}:{})},{giant,woman}=l,actor=id+(worker?'W':rider?'R':guard?'E'+e.type:'F');
  const t=frame/count,wave=Math.sin(t*2*Math.PI),walking=action==='walk',attack=action==='attack';
  const contact=rider||e.type==='archer'||e.type==='crossbowman'?.5:.625;
  const swing=walking?wave:0,hit=attack?Math.sin(Math.PI*.5*(t<=contact?t/contact:(1-t)/(1-contact)))**2:0;
  const job=pose.job,work=job&&stroke(job,t);
  const out:ModelPart[]=[];
  const bodyScale=giant?(rider?1.14:e.type==='champion'?1.42:guard?1.34:1.24):1;
  const body=offset([0,rider?(tusks?1.94:1.569)-.934*bodyScale:0,rider&&tusks?.227:0],origin,[bodyScale,bodyScale,bodyScale]);
  const lean=work?.bend??(rider?.113:walking?.061:0);
  const torsoBase=body.clone().multiply(offset([0,1,0],[lean,work?.twist??-.091*swing,0])).multiply(offset([0,-1,0]));
  const world=offset(origin,origin,big?[1.21,1.21,1.21]:one);
  function place(part:ModelPart,local:Matrix4){
   const p=new Vector3(),q=new Quaternion(),s=new Vector3();
   world.clone().multiply(local).decompose(p,q,s);
   const a=new Euler().setFromQuaternion(q);
   out.push({...part,position:p.toArray(),rotation:[a.x,a.y,a.z],scale:s.toArray()});
  }
  const add=(name:string,transform:Matrix4,make:(m:FigureMesh)=>void,prefix=actor)=>{
   place(this.piece(prefix+name+low,low,make),transform);
  };
  if(rider){
   const species=tusks?'elephant':'horse';
   add(species,new Matrix4(),m=>tusks?elephant(m,l):mount(m,l),id);
   if(tusks)add('trunk',offset([0,1.431,1.233],[-.68*hit+.139*swing,0,.09*swing]),trunk,'all');
   for(const d of sides)for(const a of sides){
    const gait=walking?Math.sin(t*2*Math.PI+d*Math.PI/2+a*.53):0;
    const rise=Math.max(0,walking?Math.cos(t*2*Math.PI+d*Math.PI/2+a*.53):0);
    const leg=offset([d*(tusks?.337:.167),(tusks?.96:.945)+rise*.097,tusks?(a===1?.487:-.729):a*.552],[gait*(tusks?.23:.421),0,0]);
    add(species+'leg'+a,leg,m=>tusks?pillar(m):hoof(m,l,a<0),id);
   }
  }
  const sheaf=worker&&id==='naga'&&action==='idle';
  add(sheaf?'rice':'wrap',torsoBase,m=>torso(m,l,sheaf));
  add('head',torsoBase.clone().multiply(offset([0,1.637,.01],[-lean*.52,-.071*swing,0])),m=>face(m,l));
  if(guard)add('crest',torsoBase.clone().multiply(offset([0,1.637,.01],[-lean*.52,-.071*swing,0])),m=>eliteCrest(m,l,e.type as EliteUnit));
  const ribbonKey=actor+low+e.owner;
  let ribbon=this.tags.get(ribbonKey);
  if(!ribbon){
   let material=this.colors.get(e.owner);
   if(!material){material=new MeshStandardMaterial({color:COLORS[e.owner%COLORS.length]});material.userData.lankaRole='team';this.colors.set(e.owner,material);}
   ribbon={...this.piece('team',true,m=>m.tube(0xffffff,[[-.071,0,0],[0,-.129,-.066],[.043,-.248,-.093]],[.041,.044,.005])),material};
   this.tags.set(ribbonKey,ribbon);
  }
  place(ribbon,torsoBase.clone().multiply(offset([.082,1.425,-.16])));
  const weapon=worker?undefined:e.type==='heavyCavalry'&&id==='raksha'?'staff':soldierWeapon(e.type,id);
  const bow=weapon==='bow'||weapon==='crossbow',shield=!!guard?.shield||!rider&&(e.type==='swordsman'||id==='humans'&&e.type==='spearman');
  if(bow||rider&&id==='deva')add('quiver',torsoBase.clone().multiply(offset([-.18,1.361,-.198],[0,0,.37])),m=>equipment(m,l,'quiver'));
  for(const d of sides){
   const hip=body.clone().multiply(offset([d*.115,.864,0],[rider?-.94:.525*d*swing,0,rider?d*(tusks?1.28:1.05):d*.073]));
   const knee=hip.clone().multiply(offset([0,-.43,0],[rider?1.056:Math.max(0,-d*swing)*.56,0,rider?-d*(tusks?1.09:.921):0]));
   add('thigh',hip,m=>limb(m,l,false,false));
   add('shin',knee,m=>limb(m,l,false,true));
   const right=d===-1,shoulder=point(torsoBase,[d*(giant?.28:woman?.198:.227),1.391,0]);
   let upper=new Vector3(d*.229,-.91,-d*swing*.605+(rider?.42:0)),lower=new Vector3(-d*.129,-.758,.52-d*swing*.517);
   if(work){
    upper.fromArray(right?work.right:work.left);lower.fromArray(right?work.elbow:work.wrist);
    upper.transformDirection(torsoBase);lower.transformDirection(torsoBase);
   }else if(sheaf){
    upper.set(d*.139,-.846,.433);lower.set(-d*.714,.39,.322);
   }else if(bow){
    upper.set(d*.6,-.54+hit*.565,.67-(right?hit*1.26:0));lower.set(-d*.637,.422,.805);
   }else if(weapon&&(right||guard?.dual)){
    upper.set(d*.539,-.91+hit*.95,.194+hit*.65);
    lower.set(d*.09,.389-hit*.424,.91);
   }else if(shield||rider&&!worker)lower.set(-d*.32,.063,.932);
   const elbow=shoulder.clone().addScaledVector(upper.normalize(),.298*bodyScale);
   const hand=elbow.clone().addScaledVector(lower.normalize(),.298*bodyScale);
   const scale=new Vector3(bodyScale,bodyScale,bodyScale);
   add('arm',aim(shoulder,upper).scale(scale),m=>limb(m,l,true,false));
   add('wrist',aim(elbow,lower).scale(scale),m=>limb(m,l,true,true));
   if(worker&&action==='idle'&&right&&(giant||id==='yakka'||id==='raksha')){
    const tool=giant?'maul':id==='raksha'?'build':'chop';
    if(tool==='maul')add('maul',offset(hand.toArray(),[.19,1.28,2.71]),m=>equipment(m,l,'maul'));
    else for(const part of this.tools.get(tool,hand,0))place(part,offset(part.position,[.398,0,2.656]));
   }
   if(job&&right)for(const part of this.tools.get(job,hand,t))place(part,offset(part.position,part.rotation,[bodyScale,bodyScale,bodyScale]));
   if(guard&&(right||guard.dual)){
    if(!(guard.thrown&&attack&&t>contact&&t<.93)){
     const stab=guard.prop==='coil',rot:V=[stab?.131+hit*1.42:guard.prop==='boulder'?.1+hit*.6:.319+hit*1.4,0,-d*(stab?.124:.25)];
     add('prop-'+guard.prop,offset(hand.toArray(),rot,[bodyScale,bodyScale,bodyScale]),m=>eliteEquipment(m,l,guard.prop));
    }
   }else if(weapon&&weapon!=='tusk'&&(bow?!right:right)){
    const slash=weapon==='sword'||weapon==='maul';
    const tilt=bow?0:weapon==='staff'?.392:slash?.319+hit*1.57-(attack&&t<.5?.775*Math.sin(t*2*Math.PI):0):rider?.988+hit*.541:.131+hit*1.42;
    const rot:V=[tilt,0,weapon==='crossbow'?Math.PI/2:bow?.076:slash?.361:.124];
    add(weapon,offset(hand.toArray(),rot).multiply(offset(origin,[0,weapon==='maul'?1.31:weapon==='staff'?-.89:0,0])),m=>equipment(m,l,weapon));
   }
   if(guard?.shield&&!right)add('serpent-shield',offset([hand.x+.09,hand.y-.1,hand.z+.09],[0,.42,0]),m=>serpentShield(m,l));
   else if(shield&&!right)add('shield',offset([hand.x+.057,hand.y,hand.z+.067],[0,.591,0]),m=>equipment(m,l,'shield'));
  }
  if(this.frames.size>=1400)this.frames.delete(this.frames.keys().next().value!);
  this.frames.set(key,out);
  return out;
 }
 dispose(){
  for(const part of this.pieces.values())part.geometry.dispose();
  for(const mat of this.colors.values())mat.dispose();
  this.tools.dispose();this.material.dispose();this.frames.clear();this.tags.clear();this.pieces.clear();this.colors.clear();
 }
}
