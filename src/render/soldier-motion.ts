import type {Entity,Player,TribeId} from '../sim/types';
import {TRIBES} from '../sim/factions';
import type {Cue,CueState} from '../tribal-audio';
import type {Stride} from './tribal-motion';
import {Matrix4,type Object3D} from 'three';
import {eliteProp} from './elite-kit';

export const styles={
 yakka:{pace:1.52,lean:.105,turn:-.12,reach:.24,tempo:6,color:0x2afedb},
 raksha:{pace:1.45,lean:.064,turn:.39,reach:.16,tempo:5,color:0xff6d21},
 naga:{pace:1.68,lean:.047,turn:-.16,reach:.095,tempo:7,color:0x35bfff},
 deva:{pace:1.56,lean:.06,turn:.07,reach:.09,tempo:6,color:0xb4f96c},
 giants:{pace:2.13,lean:.092,turn:.28,reach:.12,tempo:9,color:0xffb653},
 humans:{pace:1.37,lean:.032,turn:.19,reach:.17,tempo:7,color:0xffe19b}
};
const weapons={
 spearman:'spear',swordsman:'sword',archer:'bow',pikeman:'pike',champion:'sword',
 scout:'hook',cavalry:'sword',heavyCavalry:'lance',crossbowman:'crossbow',warElephant:'tusk',
 maskDancer:'hook',chakraThrower:'sword',coilGuard:'pike',thornStalker:'sword',boulderHurler:'maul',angampora:'sword'
} as const;
export function soldierWeapon(type:Entity['type'],tribe:TribeId){
 if(!Object.hasOwn(weapons,type))return;
 if(type==='champion'&&tribe==='giants')return 'maul';
 if(type==='spearman'&&tribe==='humans')return 'hook';
 return weapons[type as keyof typeof weapons];
}
export type Weapon=NonNullable<ReturnType<typeof soldierWeapon>>;
const smooth=(n:number)=>{const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x);};
export function soldierPose(e:Entity,tribe:TribeId,weapon:Weapon,player:Player,tick:number,state:Stride){
 const style=styles[tribe],age=e.attackFx?tick-e.attackFx.tick:-1;
 const mounted=e.type==='scout'||e.type==='cavalry'||e.type==='heavyCavalry';
 const prop=eliteProp(e.type),ranged=weapon==='bow'||weapon==='crossbow'||!!prop?.thrown,gift=(player.giftUntil??0)>tick;
 const signature=e.type===TRIBES[tribe].weapon;
 const magic=gift||signature&&player.weapons>0;
 const rapid=gift&&tribe==='deva'&&weapon==='bow';
 const impact=rapid?4:ranged?6:weapon==='tusk'?7:style.tempo;
 const duration=rapid?10:impact+(weapon==='maul'?11:weapon==='pike'?10:8);
 const stride=mounted?2.44:weapon==='tusk'?2.65:style.pace;
 const cycle=(state.travel??0)/stride+e.id*.173;
 const gait=cycle*Math.PI*2;
 const attacking=age>=0&&age<duration;
 const contact=ranged&&!prop||mounted||weapon==='tusk'?.5:.625;
 const recovery=smooth((age-impact)/(duration-impact)),swing=smooth(age/impact);
 const phase=attacking?(age<impact?contact*age/impact:contact+(.996-contact)*(age-impact)/(duration-impact)):cycle%1;
 return {weapon,prop:prop?.prop,tribe,style,stamp:e.attackFx?.tick,age,ranged,mounted,magic,impact,duration,cycle,gait,attacking,phase,
  walk:attacking?0:state.stride??0,hit:swing*(1-recovery),wind:smooth(age/(impact*.6))*(1-smooth((age-impact*.6)/(impact*.4))),recovery};
}
export type SoldierPose=ReturnType<typeof soldierPose>;

export function poseSoldier(root:Object3D,p:SoldierPose){
 const {style,walk,gait,hit,wind,ranged,mounted,weapon}=p;
 const thrust=weapon==='spear'||weapon==='lance'||weapon==='pike';
 const heavy=weapon==='maul',sweep=weapon==='sword'||weapon==='hook';
 const weight=heavy?1.45:mounted?.43:1;
 const hook=weapon==='hook'&&!mounted;
 const pull=hook&&p.attacking?Math.sin(Math.PI*p.recovery):0;
 const reach=ranged?0:style.reach*hit-(thrust?.079:.043)*wind;
 root.translateZ(reach-.205*pull);
 root.position.y+=weight*(walk*.018*Math.sin(gait*2)-wind*(heavy?.09:.033)-hit*(heavy?.105:.012));
 root.rotation.order='YXZ';
 root.rotation.x=weight*(style.lean*walk+(ranged?-.036:heavy?.19:thrust?.085:.043)*hit-wind*(heavy?.18:.063));
 root.rotation.y+=weight*(.039*walk*Math.sin(gait)+style.turn*(hit-wind)+(sweep?.22:0)*(hit-wind)-.52*pull);
 root.rotation.z=weight*(.038*walk*Math.cos(gait)+(sweep?.12:heavy?.084:.023)*(wind-hit));
 root.updateMatrix();
}

// Rotate around the sampled grip, keeping the maul attached during the backswing.
export class MaulSwing{
 private matrix=new Matrix4();
 private offset=new Matrix4();
 apply(root:Matrix4,grip:[number,number,number],p:SoldierPose){
  const [x,y,z]=grip;
  const arc=-1.43*smooth(p.age/4)*(1-smooth((p.age-5)/4))+.55*p.hit;
  return this.matrix.copy(root).multiply(this.offset.makeTranslation(x,y,z))
   .multiply(this.offset.makeRotationX(arc)).multiply(this.offset.makeTranslation(-x,-y,-z));
 }
}

export function soldierCues(state:CueState,p:SoldierPose,id:number,tick:number,x:number,y:number,zoom:number,emit?:(cue:Cue)=>void){
 if(state.audioTick!==undefined&&state.audioTick>tick)state.stepIndex=state.strikeTick=state.powerTick=undefined;
 state.audioTick=tick;
 const step=Math.floor(p.cycle*2),stamp=p.stamp;
 const pan=x*2-1,volume=Math.min(1,zoom*.74)*(1-.35*(pan*pan+(y*2-1)**2));
 function send(unit:Cue['unit'],action:Cue['action']){
  if(!emit||x<0||x>1||y<0||y>1)return;
  emit({unit,action,volume:volume*(action==='move'?.74:.9),pan:pan*.82,pitch:action==='magic'?1:1+.047*Math.sin(id*7.62+step*2.1)});
 }
 if(p.walk>.08&&state.stepIndex!==undefined&&step>state.stepIndex)send(p.weapon==='tusk'||p.mounted&&p.tribe==='giants'?'elephant':p.mounted?'horse':p.tribe,'move');
 state.stepIndex=step;
 if(!p.attacking||stamp===undefined)return;
 if(p.age>=p.impact-3&&state.strikeTick!==stamp){
  state.strikeTick=stamp;
  if(p.age<p.impact+3)send(p.weapon,'attack');
 }
 if(p.magic&&p.age>=p.impact&&state.powerTick!==stamp){
  state.powerTick=stamp;
  if(p.age<p.impact+5)send(p.tribe,'magic');
 }
}
