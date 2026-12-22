import {FigureMesh as Mesh,type V,brass,edge,gold,ink,leather,pearl,tau} from './figure-mesh';
import type {Look} from './figure-art';
import type {EliteUnit} from '../sim/elites';
import type {Entity} from '../sim/types';

const sides=[-1,1],flame=0xff8a2c,steel=0xc4cfcc;
export type Prop='torch'|'chakra'|'coil'|'thorn'|'boulder'|'urumi';
/** What each guard carries, and whether both hands hold one. Thrown props leave
 * the hand at the moment the projectile effect starts. */
export const eliteProps:Record<EliteUnit,{prop:Prop;dual?:true;thrown?:true;shield?:true;cloth:number}>={
 maskDancer:{prop:'torch',dual:true,cloth:0xa8261c},
 chakraThrower:{prop:'chakra',thrown:true,cloth:0xe08a24},
 coilGuard:{prop:'coil',shield:true,cloth:0x0b8d8a},
 thornStalker:{prop:'thorn',dual:true,cloth:0x34501f},
 boulderHurler:{prop:'boulder',thrown:true,cloth:0x6f6357},
 angampora:{prop:'urumi',cloth:0xb5231b},
};
export const eliteProp=(type:Entity['type'])=>Object.hasOwn(eliteProps,type)?eliteProps[type as EliteUnit]:undefined;

export function eliteEquipment(m:Mesh,l:Look,prop:Prop){
 if(prop==='torch'){
  m.line(leather,[0,-.22,0],[0,.44,0],.024,.034);
  for(const y of [.1,.3,.41])m.line(gold,[0,y,0],[0,y+.03,0],.045);
  for(let i=0;i<5;i++){const a=i*2.4,r=i?.045:0;m.tube(i%2?0xffc557:flame,[[r*Math.sin(a),.44,r*Math.cos(a)],[1.7*r*Math.sin(a),.58,1.7*r*Math.cos(a)],[.4*r*Math.sin(a),.78-.03*i,.4*r*Math.cos(a)]],[.05,.062,.001],7);}
 }else if(prop==='chakra'){
  m.loop(steel,0,.24,0,.235,.021);m.loop(gold,0,.24,.014,.2,.012);m.loop(brass,0,.24,-.014,.2,.012);
  for(let i=0;i<(m.low?6:12);i++){const a=tau*i/(m.low?6:12),s=Math.sin(a),c=Math.cos(a);m.leaf(steel,[s*.23,.24+c*.23,0],[s*.33+c*.05,.24+c*.33-s*.05,0],.026);}
 }else if(prop==='coil'){
  m.line(leather,[0,-.98,0],[0,1.42,0],.026);
  m.tube(gold,Array.from({length:m.low?10:36},(_,i)=>{const n=m.low?10:36;return [.05*Math.sin(i*32/n*.5),.5+i*.86/n,.05*Math.cos(i*32/n*.5)] as V;}),.018);
  for(const x of [-.13,0,.13]){m.tube(gold,[[0,1.4,0],[x,1.49,0],[x,1.6,0]],.02);m.leaf(steel,[x,1.58,0],[x*1.12,x?1.86:1.98,0],.04);}
 }else if(prop==='thorn'){
  m.line(leather,[0,-.13,0],[0,.1,0],.025);m.line(gold,[-.07,.11,0],[.07,.11,0],.021);
  m.tube(steel,[[0,.1,0],[.03,.3,.02],[.02,.5,.1],[-.05,.66,.24]],[.03,.045,.036,.001],6,1.8);
  for(const y of [.24,.38])m.tube(edge,[[.03,y,.03],[.1,y+.05,.01]],[.02,.001],4);
 }else if(prop==='boulder'){
  m.oval(0x7c746a,0,.24,.02,.31,.27,.29,11);
  for(let i=0;i<6;i++){const a=i*2.4;m.oval(i%2?0x8f867a:0x675f56,.17*Math.sin(a),.24+.11*Math.cos(i*3),.02+.16*Math.cos(a),.17,.15,.16,7);}
  m.tube(leather,[[-.3,.2,0],[-.1,.5,.05],[.16,.45,.1],[.31,.2,.02]],.018,5);
 }else{
  m.line(leather,[0,-.13,0],[0,.08,0],.026);m.oval(gold,0,.1,0,.07,.03,.07);
  for(let i=-1;i<=1;i++)m.tube(i?steel:edge,[[i*.02,.1,0],[i*.09,.42,.12],[i*.16,.66,.42],[i*.21,.58,.8],[i*.25+.04,.3,1.06]],[.018,.017,.015,.012,.002],5,1.9);
 }
 void l;
}
/** The coil guard's man-high serpent shield. */
export function serpentShield(m:Mesh,l:Look){
 m.oval(l.dark,0,0,0,.36,.66,.075,16);m.oval(l.cloth,0,0,.026,.3,.58,.072,16);
 m.loop(gold,0,0,.03,.35,.018,.645);m.loop(brass,0,0,.07,.2,.012,.42);
 m.tube(gold,Array.from({length:m.low?9:26},(_,i)=>{const n=m.low?9:26,t=i/(n-1);return [.13*Math.sin(t*9),-.46+t*.8,.1] as V;}),[...Array.from({length:m.low?9:26},(_,i)=>.014+.024*i/(m.low?9:26))],7);
 m.oval(gold,.05,.38,.13,.075,.055,.08);for(const d of sides)m.oval(l.gem,.05+d*.035,.4,.19,.014,.012,.012);
}
/** Crest pieces share the sculpted head's origin, so they follow every pose. */
export function eliteCrest(m:Mesh,l:Look,type:EliteUnit){
 if(type==='maskDancer'){
  for(let i=-4;i<=4;i++){const a=i*.3,x=Math.sin(a),y=Math.cos(a);m.leaf([0xc23322,0xe5a74c,0x2c8f5a][Math.abs(i)%3],[x*.08,.07+y*.06,-.06],[x*.4,.1+y*.45,-.13],.062);}
  m.tube(gold,[[-.13,.1,.03],[0,.16,.1],[.13,.1,.03]],.018);
  for(const d of sides)for(let j=0;j<3;j++)m.tube(j%2?0xe5a74c:0xc23322,[[d*.12,.02,-.05],[d*(.19+j*.03),-.17,-.09],[d*(.17+j*.05),-.4,-.05]],[.022,.02,.004],5);
 }else if(type==='chakraThrower'){
  m.loop(gold,0,.13,-.1,.29,.018);m.loop(brass,0,.13,-.11,.24,.01);
  for(let i=0;i<9;i++){const a=tau*i/9;m.leaf(edge,[.29*Math.sin(a),.13+.29*Math.cos(a),-.1],[.4*Math.sin(a),.13+.4*Math.cos(a),-.1],.022);}
  m.oval(l.cloth,0,.12,-.02,.14,.1,.14,12);m.jewel(0,.12,.12,.036,l.gem);
 }else if(type==='coilGuard'){
  m.loft(gold,[[.03,.125,.13],[.1,.128,.133],[.19,.08,.09],[.24,.02,.02]],14);
  for(let i=-1;i<=1;i++){const x=i*.13;m.tube(gold,[[x*.5,.16,-.05],[x,.36,-.08],[x*1.25,.48,-.02],[x*1.3,.46,.09]],[.03,.075,.05,.03],9,1.3);m.oval(l.gem,x*1.3,.475,.13,.014,.014,.01);}
 }else if(type==='thornStalker'){
  for(const d of sides){m.tube(0x6d4a2b,[[d*.07,.12,-.02],[d*.17,.28,-.06],[d*.2,.44,-.02]],[.024,.018,.001],6);m.tube(0x6d4a2b,[[d*.15,.25,-.05],[d*.28,.32,.01]],[.015,.001],5);m.tube(0x6d4a2b,[[d*.18,.34,-.05],[d*.1,.45,-.02]],[.013,.001],5);}
  for(let i=0;i<11;i++){const a=(i/10-.5)*4.4;m.leaf(i%2?0x3d5c22:0x6d8b34,[.09*Math.sin(a),.08,-.03-.09*Math.cos(a)],[.21*Math.sin(a),-.12,-.05-.2*Math.cos(a)],.05);}
 }else if(type==='boulderHurler'){
  m.loft(leather,[[.02,.13,.135],[.11,.132,.138],[.18,.07,.08],[.2,.01,.01]],12);m.line(gold,[0,.03,0],[0,.055,0],.142);
  for(const d of sides)m.tube(pearl,[[d*.12,.09,0],[d*.28,.12,.04],[d*.34,.28,.1],[d*.27,.4,.16]],[.05,.045,.03,.001],9);
 }else{
  m.line(l.cloth,[0,.045,0],[0,.09,0],.125);m.oval(ink,0,.18,-.07,.06,.06,.06);m.line(gold,[0,.13,-.06],[0,.15,-.063],.05);
  for(const d of sides)m.tube(l.cloth,[[d*.03,.06,-.12],[d*.08,-.04,-.24],[d*.05,-.22,-.31]],[.03,.034,.004],5,.4);
  m.jewel(0,.068,.122,.026,l.gem);
 }
}
