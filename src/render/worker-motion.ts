import {Vector3,type Object3D} from 'three';
import type {Entity,TribeId} from '../sim/types';
import {adjacentDistance} from '../sim/navigation';
import type {Cue} from '../tribal-audio';
import type {Stride} from './tribal-motion';
import {YakkaBank,bronze,gold,ivory,timber,basalt} from './yakka-carving';
import type {ModelPart} from './models3d';

export const jobs=['chop','mine','hunt','farm','build','repair','pick'] as const;
export type Job=typeof jobs[number];
const periods={chop:21,mine:25,hunt:29,farm:23,build:17,repair:13,pick:22};
const styles={
 yakka:{pace:1.56,tempo:1,twist:.119,lean:.063,pitch:.97},
 raksha:{pace:1.45,tempo:.95,twist:.076,lean:.041,pitch:1.04},
 naga:{pace:1.51,tempo:1.04,twist:-.087,lean:.055,pitch:1.015},
 deva:{pace:1.38,tempo:.92,twist:.069,lean:.028,pitch:1.09},
 giants:{pace:1.86,tempo:1.16,twist:.094,lean:.089,pitch:.82},
 humans:{pace:1.48,tempo:.99,twist:-.058,lean:.047,pitch:1}
};
export interface WorkerState extends Stride{
 job?:Job;site?:number;started?:number;beat?:number;step?:number;lastWork?:number;
}
export function jobAt(e:Entity,target?:Entity):Job|undefined{
 const order=e.visualWork??e.order;
 if(!target||target.ghost||target.hp<=0||e.order.returning||order.target!==target.id)return;
 const kind=order.kind;
 if(kind==='build'||kind==='repair'){
  if(target.kind!=='building'||target.owner!==e.owner||adjacentDistance(e,target)>1.7)return;
  if(kind==='build')return target.progress<1?'build':undefined;
  return target.progress===1&&target.hp<target.maxHp?'repair':undefined;
 }
 if(kind!=='gather'||target.amount<=0||adjacentDistance(e,target)>1.4)return;
 switch(target.type){
  case 'wood':return 'chop';
  case 'stone':case 'gold':return 'mine';
  case 'farm':return 'farm';
  case 'deer':case 'alpaca':case 'fox':case 'cow':return 'hunt';
  case 'berries':case 'food':return 'pick';
 }
}
export function workerPose(e:Entity,tribe:TribeId,state:WorkerState,target:Entity|undefined,tick:number,moving:boolean){
 const style=styles[tribe],job=moving?undefined:jobAt(e,target);
 const load=job?undefined:e.visualLoad??(e.carry&&e.carry.amount>0?e.carry.resource:undefined);
 const reset=state.lastWork===undefined||tick<state.lastWork||tick-state.lastWork>5;
 if(reset||job!==state.job||target?.id!==state.site){
  state.started=tick;state.job=job;state.site=target?.id;state.beat=-1;
 }
 state.lastWork=tick;
 const step=(state.travel??0)/(style.pace*(load?.87:1))+e.id*.137;
 const cycle=job?(tick-(state.started??tick))/(periods[job]*style.tempo):step;
 const phase=cycle%1;
 const beat=Math.floor(cycle-.5),foot=Math.floor(step*2);
 const sound:Job|'move'|undefined=job&&beat>(state.beat??-1)?job:moving&&!reset&&state.step!==undefined&&foot>state.step?'move':undefined;
 state.beat=beat;state.step=foot;
 return {job,load,phase,sound,style,tribe,moving,step,beat} as const;
}
export type WorkerPose=ReturnType<typeof workerPose>;
export function workerSound(p:WorkerPose,x:number,y:number,zoom:number,emit?:(c:Cue)=>void){
 if(!emit||!p.sound||x<0||x>1||y<0||y>1)return;
 const pan=x*2-1,dy=y*2-1;
 const volume=Math.min(1,zoom*.72)*(1-.35*(pan*pan+dy*dy));
 const pitch=p.style.pitch+.033*Math.sin(p.beat*2.14+p.step*1.61);
 if(p.sound==='move')emit({unit:p.tribe,action:'move',pan:pan*.78,volume:volume*.68,pitch});
 else emit({unit:p.sound,action:'work',pan:pan*.78,volume:volume*1.09,pitch});
}
export function poseWorker(root:Object3D,p:WorkerPose){
 const {style,job,phase,load,moving}=p;
 const sway=Math.sin(phase*Math.PI*2);
 root.rotation.order='YXZ';
 if(job){
  root.rotation.y+=style.twist*sway;
  if(job==='hunt')root.translateZ(.128*Math.sin((phase-.25)*Math.PI*2));
  else if(job==='farm'||job==='pick')root.translateZ(.049*sway);
  root.rotation.z=style.lean*sway;
 }else if(moving){
  root.rotation.x=style.lean+(load?.078:0);
  root.rotation.z=sway*(load?.048:.025);
  root.rotation.y+=style.twist*sway*.46;
 }
 root.updateMatrix();
}

// Strike reaches the surface halfway through each cycle. Lift progressively,
// accelerate into contact, then recover without restarting the underlying rig.
const smooth=(n:number)=>{const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x);};
export function stroke(job:Job,phase:number){
 const wind=smooth(phase/.31)*(1-smooth((phase-.31)/.19));
 const hit=smooth((phase-.29)/.21)*(1-smooth((phase-.5)/.43));
 const sweep=Math.sin(phase*2*Math.PI);
 const mining=job==='mine',low=job==='farm'||job==='pick';
 const reach=job==='hunt',chop=job==='chop',mend=job==='repair';
 const bend=low?.5+.41*hit:mining?.11+.55*hit:reach?.12+.26*hit:chop?.06+.19*hit:mend?.16+.08*hit:.16*hit;
 const twist=chop?-.5*wind+.36*hit:low?.23*sweep:reach?.29*hit:-.14*wind+.12*hit;
 const angle=reach?1.06+.67*hit-.76*wind:low?1.99+.44*hit:chop?1.08-1.27*wind+.74*hit:mining?.84-1.17*wind+1.42*hit:mend?1.08-.51*wind+.58*hit:.84-1.06*wind+.83*hit;
 const lift=(mend?.35:1)*wind;
 const right=reach?[-.48,-.42+.31*hit,-.48+1.23*hit]:low?[-.28+.39*sweep,-.8,.32+.44*hit]:[-.38-(chop?.49*wind:0),-.66+lift*1.52-(mining?.12:0),.23+.54*hit];
 const elbow=reach?[.39,.16-.23*hit,.73]:low?[.22,-.63+.31*wind,.73]:[.26,.46+.55*lift-(mining?.96:.55)*hit,.7];
 const brace=job==='build'||mend||reach;
 const left=brace?[.29,-.37,.83]:[.17,-.78+.74*lift,.48+.36*hit];
 const wrist=brace?[-.23,.16,.9]:[-.53,.45+.34*lift-(low?.82:.58)*hit,.79];
 return {bend,twist,angle,roll:low?.61*sweep:chop?.83*wind-.42*hit:0,right,elbow,left,wrist};
}

export class WorkerTools{
 private bank=new YakkaBank();
 private cargo=new Map<string,ModelPart[]>();
 get(job:Job,hand:Vector3,phase:number){
  const {angle,roll}=stroke(job,phase),steel=0xb3c3c4;
  const parts=this.bank.get(job,0,k=>{
   if(job==='pick')return;
   const length={hunt:1.04,farm:.73,chop:.79,mine:.91,build:.53,repair:.37}[job];
   k.line(timber,[0,job==='hunt'?-.61:-.13,0],[0,length,0],.056,.044);
   k.line(bronze,[0,length-.088,0],[0,length,0],.075);
   if(job==='hunt'){
    k.line(steel,[0,length,0],[0,length+.27,0],.12,.002);
    for(const d of [-1,1])k.line(ivory,[0,length+.09,0],[d*.085,length-.01,0],.045,.002);
   }else if(job==='mine'){
    for(const d of [-1,1]){
     k.line(basalt,[0,length,0],[0,length-.035,d*.23],.125,.077);
     k.line(steel,[0,length-.035,d*.23],[0,length-.132,d*.36],.077,.008);
    }
   }else if(job==='chop'){
    k.box(basalt,0,length,0,.105,.16,.18);
    k.box(steel,0,length,.139,.059,.239,.145);
    k.box(ivory,0,length,.211,.022,.245,.021);
   }else if(job==='farm'){
    k.box(basalt,0,length,.078,.197,.061,.216);
    k.box(steel,0,length-.029,.213,.217,.032,.114,[.38,0,0]);
   }else{
    const big=job==='build',size=big?.202:.129;
    k.line(big?0x9d572a:basalt,[0,length,-size],[0,length,size],size);
    k.line(big?bronze:steel,[0,length,size*.6],[0,length,size],size*1.04);
   }
  });
  return parts.map<ModelPart>(part=>({...part,position:[hand.x,hand.y,hand.z],rotation:[angle,0,roll]}));
 }
 carry(load:NonNullable<WorkerPose['load']>,giant:boolean){
  const key=load+giant,found=this.cargo.get(key);if(found)return found;
  const scale=giant?1.23:1;
  const parts=this.bank.get('load'+load,0,k=>{
   if(load==='wood'){
    for(let i=0;i<4;i++){
     const z=-.31-i%2*.12,y=1.1+Math.floor(i/2)*.145;
     k.line(timber,[-.48,y,z],[.48,y,z],.145);
     for(const d of [-1,1])k.line(0xd7a968,[d*.48,y,z],[d*.49,y,z],.127);
    }
    for(const d of [-1,1])k.box(0xb58c52,d*.32,1.17,-.37,.055,.31,.29);
   }else{
    k.line(0xad7338,[0,.81,-.31],[0,1.29,-.35],.39,.61);
    for(let i=0;i<5;i++)k.line(timber,[0,.86+i*.096,-.34],[0,.883+i*.096,-.34],.45+i*.048);
    for(let i=0;i<7;i++)k.ball(load==='gold'?gold:load==='stone'?basalt:i%2?0xb64321:0x799934,[Math.cos(i*2.4)*.174,1.31+i%2*.06,-.35+Math.sin(i*2.4)*.174],[.187,.163,.17]);
   }
   for(const d of [-1,1])k.line(0xac7c46,[d*.17,1.14,-.38],[d*.21,1.47,.059],.062);
  }).map<ModelPart>(part=>({...part,scale:[scale,scale,scale]}));
  this.cargo.set(key,parts);return parts;
 }
 dispose(){this.bank.dispose();this.cargo.clear();}
}
