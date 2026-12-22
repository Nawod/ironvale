import {BufferGeometry,Float32BufferAttribute,Matrix4,Euler,Quaternion,Vector3,type Object3D} from 'three';
import type {Entity,TribeId} from '../sim/types';
import {isTribe} from '../sim/factions';
import {isFish,isShip,type Ship} from '../sim/naval';
import type {ModelBatches} from './batches3d';
import type {ModelPart} from './models3d';
import type {Vec} from './lanka-geometry3d';
import {craft} from './tribal-craft';
import {YakkaBank,bronze,ebony,gold,ivory,sea,team,timber,type Carving} from './yakka-carving';

const sides=[-1,1],skin=0x7a4a2e,ember=0xff8422,foam=0xe4f4f0;
interface Hull {length:number;width:number;board:number;prow:number;stern:number}
export const HULLS:Record<Ship,Hull>={
 fishingBoat:{length:2.3,width:.46,board:.3,prow:.34,stern:.24},
 transport:{length:3,width:1.02,board:.44,prow:.42,stern:.34},
 warBoat:{length:3.3,width:.7,board:.42,prow:.62,stern:.5},
 flagship:{length:4,width:1.2,board:.62,prow:.72,stern:.66},
};
/** Clearance for health bars above the masthead. */
export const SHIP_HEIGHT:Record<Ship,number>={fishingBoat:2,transport:2.7,warBoat:2.9,flagship:3.8};

function style(k:Carving,id:TribeId){
 if(id!=='yakka'){const c=craft(k,id);return {...c,sail:id==='humans'?ivory:id==='deva'?0x91b733:c.cloth};}
 return {post:timber,cloth:sea,trim:bronze,stone:0x494446,sail:sea,roof:undefined,badge:(x:number,y:number,z:number,s:number)=>k.mask(x,y,z,s*.9)};
}
function carveHull(k:Carving,h:Hull,wood:number,trim:number,deck:number){
 const n=16,m=10,at=(i:number)=>i/n*2-1;
 const half=(u:number)=>Math.max(.018,h.width/2*Math.pow(1-Math.abs(u)**2.4,.62));
 const rim=(u:number)=>h.board+(u>0?h.prow*u**3.2:h.stern*(-u)**3.2);
 const keel=(u:number)=>-.16+(rim(u)+.1)*Math.abs(u)**5;
 const point=(u:number,t:number,out=0):Vec=>{const a=Math.PI*t;return [-Math.cos(a)*(half(u)+out),rim(u)-(rim(u)-keel(u))*Math.sin(a)**.8,u*h.length/2];};
 const surface=(rows:Vec[][],color:number,up:boolean)=>{
  const pos:number[]=[],index:number[]=[],w=rows[0].length;
  for(const row of rows)for(const p of row)pos.push(...p);
  for(let i=1;i<rows.length;i++)for(let j=1;j<w;j++){const a=(i-1)*w+j-1,b=a+1,c=i*w+j-1,d=c+1;index.push(...(up?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();
  k.shape(g,color,[0,0,0],[1,1,1]);g.dispose();
 };
 surface(Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>point(at(i),j/m))),wood,false);
 surface(Array.from({length:n-1},(_,i)=>sides.map(d=>{const u=at(i+1);return [d*half(u)*.97,rim(u)-.085,u*h.length/2] as Vec;})),deck,true);
 for(let i=0;i<n;i++)for(const t of [0,.17,.3]){
  for(const e of [t,1-t])k.line(t?wood===timber?ebony:0x3d2617:trim,point(at(i),e,.008),point(at(i+1),e,.008),t?.028:.07);
 }
 return {rim,half,z:(u:number)=>u*h.length/2};
}
function sail(k:Carving,z:number,base:number,h:number,w:number,color:number,post:number,emblem?:(x:number,y:number,z:number,s:number)=>void){
 k.line(post,[0,base,z],[0,base+h+.2,z],.085,.05);
 k.line(post,[-w*.56,base+h,z+.05],[w*.56,base+h,z+.05],.055);
 k.line(post,[-w*.5,base+h*.24,z+.05],[w*.5,base+h*.24,z+.05],.04);
 const n=7;
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,belly=.2*Math.sin(Math.PI*t);
  const lean=.2*Math.PI*Math.cos(Math.PI*t)/(h*.76);
  k.box(i===n-1?team:i%3===2?ivory:color,0,base+h*(.24+.76*t),z+.07+belly,w*(1.06-.13*Math.sin(Math.PI*t)),h*.76/n+.012,.026,[Math.atan(lean),0,0]);
 }
 for(const d of sides)k.line(ivory,[0,base+h+.16,z],[d*w*.5,base+.02,z-.35],.012);
 emblem?.(0,base+h*.64,z+.32,w*.44);
}
function sailor(k:Carving,x:number,y:number,z:number,cloth:number,s=1){
 k.ball(cloth,[x,y+.2*s,z],[.24*s,.42*s,.2*s]);k.ball(skin,[x,y+.48*s,z],[.17*s,.19*s,.17*s]);k.ball(0x17100d,[x,y+.53*s,z-.02],[.185*s,.13*s,.18*s]);
 for(const d of sides)k.line(skin,[x+d*.1*s,y+.32*s,z],[x+d*.13*s,y+.16*s,z+.17*s],.055*s);
}
function figurehead(k:Carving,id:TribeId,y:number,z:number,s:number){
 const art=id==='yakka'?undefined:craft(k,id),post=art?.post??timber;
 switch(id){
  case 'yakka':k.mask(0,y+.1*s,z+.02,s*.72);for(const d of sides)k.line(ivory,[d*.2*s,y+.3*s,z],[d*.4*s,y+.72*s,z-.05],.1*s,.004);break;
  case 'raksha':k.line(bronze,[0,y-.2*s,z-.06],[0,y+.3*s,z],.15*s,.1*s);art!.badge(0,y+.5*s,z+.02,.62*s);k.ball(ember,[0,y+.5*s,z+.05],[.18*s,.18*s,.16*s]);break;
  case 'naga':{
   const neck:Vec[]=[[0,y-.25*s,z-.2*s],[0,y+.1*s,z+.05*s],[0,y+.45*s,z-.02],[0,y+.72*s,z+.04]];
   for(let i=1;i<neck.length;i++)k.line(i%2?gold:art!.cloth,neck[i-1],neck[i],.2*s,.17*s);
   for(let i=-1;i<=1;i++)art!.badge(i*.22*s,y+(.86-.1*Math.abs(i))*s,z+.1-.04*Math.abs(i),.56*s);break;
  }
  case 'deva':
   for(let i=0;i<6;i++){const a=i*.62,r=.26*s*(1-i/8),b=(i+1)*.62,q=.26*s*(1-(i+1)/8);k.line(post,[0,y+.3*s+r*Math.sin(a),z-r*Math.cos(a)],[0,y+.3*s+q*Math.sin(b),z-q*Math.cos(b)],.1*s,.08*s);}
   for(const d of sides)k.ball(0x91b733,[d*.13*s,y+.34*s,z-.12*s],[.12*s,.42*s,.3*s],d*.5);k.ball(0xe4bd51,[0,y+.32*s,z],[.16*s,.16*s,.16*s]);break;
  case 'giants':
   k.box(0x73665b,0,y+.08*s,z-.05,.36*s,.44*s,.26*s);
   for(const d of sides){k.line(ivory,[d*.17*s,y,z+.02],[d*.25*s,y+.14*s,z+.42*s],.13*s,.09*s);k.line(ivory,[d*.25*s,y+.14*s,z+.42*s],[d*.2*s,y+.5*s,z+.6*s],.09*s,.01);}break;
  default:
   k.line(post,[0,y-.15*s,z-.05],[0,y+.62*s,z+.02],.12*s,.06*s);art!.badge(0,y+.25*s,z+.08,.55*s);k.ball(gold,[0,y+.68*s,z+.02],[.14*s,.14*s,.14*s]);
 }
}
function carveShip(k:Carving,type:Ship,id:TribeId){
 const s=style(k,id),h=HULLS[type],deck=0xa07a4c,hull=carveHull(k,h,s.post===0x32262a?0x5a3a2c:s.post===0xffe7b8?0xb98a55:s.post,s.trim,deck);
 const {line,ball,box}=k,rim=hull.rim,front=h.length/2;
 const pennant=(z:number,y:number)=>{line(ebony,[0,rim(z/front)-.1,z],[0,y,z],.045);box(team,0,y-.13,z-.2,.03,.22,.36);};
 if(type==='fishingBoat'){
  // The oruwa balances on a single outrigger log.
  const out=-.92;
  for(const z of [-.5,.5]){line(s.post,[0,.33,z],[out*.6,.42,z],.055);line(s.post,[out*.6,.42,z],[out,.06,z],.055,.045);}
  line(0x8a6238,[out,.03,-.95],[out,.05,.85],.13,.12);line(0x8a6238,[out,.05,.85],[out,.16,1.08],.12,.02);
  sail(k,.16,.24,1.22,.82,s.sail,s.post);
  sailor(k,0,.24,-.62,s.cloth,.92);
  line(ebony,[.12,.5,-.5],[.5,.02,-.86],.035);ball(0x8f7f58,[0,.33,.72],[.3,.16,.36]);
  for(const p of [[-.05,.42,.66],[.05,.43,.75],[0,.44,.6]] as Vec[])ball(0xa9c2c9,p,[.06,.045,.19]);
  figurehead(k,id,rim(1)-.06,front-.04,.42);
 }else if(type==='transport'){
  sail(k,.62,.36,1.72,1.42,s.sail,s.post,s.badge);
  // An arched palm-thatch cabin shelters the passengers.
  for(let j=0;j<9;j++){const a=Math.PI*(j+.5)/9;box(j%2?0xb79756:0x9c7c40,-Math.cos(a)*.42,.42+Math.sin(a)*.46,-.62,.19,.07,1.12,[0,0,Math.PI/2-a]);}
  for(const z of [-1.17,-.07])for(let j=0;j<8;j++){const p=(i:number):Vec=>[-Math.cos(i*Math.PI/8)*.45,.4+Math.sin(i*Math.PI/8)*.5,z];line(s.trim,p(j),p(j+1),.055);}
  for(const d of sides){for(const z of [.05,.3])ball(0x9a6b3c,[d*.3,.47,z],[.22,.26,.22]);sailor(k,d*.24,.34,1.02,s.cloth,.85);}
  line(ebony,[.4,.5,-1.2],[.66,-.05,-1.5],.06,.1);box(team,0,.92,-.62,.26,.035,1.02);
  figurehead(k,id,rim(1)-.05,front-.05,.6);
 }else if(type==='warBoat'){
  sail(k,.08,.34,1.8,1.16,s.sail,s.post,s.badge);
  for(let i=0;i<5;i++)for(const d of sides){
   const z=-.98+i*.44,w=hull.half(z/front);
   ball(i%2?s.cloth:s.trim,[d*(w+.035),.42,z],[.07,.3,.32]);ball(gold,[d*(w+.07),.42,z],[.05,.1,.1]);
   if(i!==2)sailor(k,d*w*.45,.3,z,s.cloth,.78);
  }
  box(s.post,0,.5,1.02,.46,.09,.4);sailor(k,0,.55,1.02,s.cloth,.95);line(ivory,[.13,.75,1.18],[.13,1.25,1.12],.03);
  pennant(-1.36,1.62);figurehead(k,id,rim(1)-.05,front-.05,.74);
 }else{
  for(const [z,height,w] of [[.86,2.1,1.35],[-.28,2.55,1.62]])sail(k,z,.52,height,w,s.sail,s.post,z<0?s.badge:undefined);
  // Stern castle with a carved roof, and a siege thrower amidships.
  box(s.post,0,.86,-1.32,.86,.6,.78);box(s.trim,0,1.18,-1.32,.98,.06,.9);
  for(const d of sides){for(const z of [-1.66,-.98])line(s.post,[d*.41,1.18,z],[d*.41,1.72,z],.075);box(ember,d*.44,.92,-1.32,.02,.2,.26);line(s.trim,[d*.47,1.36,-1.74],[d*.47,1.36,-.9],.04);}
  if(s.roof)s.roof(0,1.7,-1.32,1.16,1.12,.42);
  else for(let i=0;i<4;i++)box(i%2?0x703924:0x854427,0,1.74+i*.1,-1.32,1.2-i*.26,.11,1.14-i*.24);
  line(s.post,[-.26,.56,.24],[-.26,.98,.3],.08);line(s.post,[.26,.56,.24],[.26,.98,.3],.08);line(bronze,[-.32,.96,.3],[.32,.96,.3],.07);line(s.post,[0,.7,-.04],[0,1.2,.62],.075);ball(0x4d4640,[0,1.24,.66],[.22,.2,.22]);
  for(let i=0;i<7;i++)for(const d of sides){const z=-1.02+i*.36,w=hull.half(z/front);ball(i%2?s.cloth:s.trim,[d*(w+.045),.62,z],[.08,.34,.32]);}
  for(const d of sides){sailor(k,d*.34,.5,.66,s.cloth,.9);sailor(k,d*.28,1.2,-1.12,s.cloth,.85);}
  pennant(-1.88,2.5);figurehead(k,id,rim(1)-.04,front-.06,1.02);
 }
}
function carveOars(k:Carving,type:Ship){
 const h=HULLS[type],count=type==='flagship'?6:type==='warBoat'?5:0;
 for(let i=0;i<count;i++)for(const d of sides){
  const z=-h.length*.31+i*h.length*.13;
  k.line(0xb58a52,[d*h.width*.4,h.board+.02,z],[d*(h.width*.5+.62),.03,z-.12],.036);
  k.box(0xc79c62,d*(h.width*.5+.66),.0,z-.13,.24,.02,.12,[0,0,-d*.5]);
 }
}
function carveWake(k:Carving,type:Ship){
 const h=HULLS[type],w=h.width*.55;
 for(const d of sides)for(let i=0;i<6;i++)k.box(foam,d*(w*.35+i*w*.24),.012,h.length*.36-i*h.length*.21,.075+.012*i,.012,h.length*.2,[0,-d*.16,0]);
 for(let i=0;i<3;i++)k.box(foam,(i-1)*w*.5,.012,-h.length*(.58+.05*(i%2)),.06,.012,.42);
}
function carveShoal(k:Carving){
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+.2*(i%2),r=.34+.14*(i%3),x=Math.cos(a)*r,z=Math.sin(a)*r,dx=-Math.sin(a),dz=Math.cos(a),y=.045+.025*(i%2),c=[0xb9d3d6,0x8fb6bf,0xe0a65a][i%3];
  k.line(c,[x-dx*.17,y,z-dz*.17],[x+dx*.04,y+.02,z+dz*.04],.05,.115);k.line(c,[x+dx*.04,y+.02,z+dz*.04],[x+dx*.2,y,z+dz*.2],.115,.02);
  for(const d of sides)k.line(0x5f8f9c,[x-dx*.15,y,z-dz*.15],[x-dx*.28+d*dz*.07,y,z-dz*.28-d*dx*.07],.035,.012);
 }
 // One jumper catches the eye from a commander's distance.
 k.line(0xd9ecec,[-.12,.2,0],[.02,.36,0],.06,.13);k.line(0xd9ecec,[.02,.36,0],[.2,.27,0],.13,.02);
 for(const d of sides)k.line(0x5f8f9c,[-.11,.21,0],[-.23,.14+d*.05,d*.06],.045,.012);
 for(const r of [.62,.84])for(let i=0;i<20;i++){const p=(j:number):Vec=>[r*Math.cos(j*Math.PI/10),.01,r*Math.sin(j*Math.PI/10)];if(i%5!==4)k.line(foam,p(i),p(i+1),.022);}
}

export interface ShipPose {tick:number;moving:boolean;hit?:number}
export class ShipModels{
 private bank=new YakkaBank();
 private bob=new Matrix4();private local=new Matrix4();private turn=new Quaternion();private euler=new Euler();private at=new Vector3();private one=new Vector3(1,1,1);
 get(e:Pick<Entity,'kind'|'type'|'owner'>,faction?:string):ModelPart[]|undefined{
  if(isFish(e))return this.bank.get('shoal',0,carveShoal);
  if(e.kind!=='unit'||!isShip(e.type))return;
  const type=e.type,id=isTribe(faction)?faction:'humans';
  return this.bank.get(`${id}-${type}`,((e.owner%8)+8)%8,k=>carveShip(k,type,id));
 }
 /** Swell, roll and rowing are cosmetic; the hull never leaves its own tile. */
 draw(batches:ModelBatches,root:Object3D,e:Entity,faction:string|undefined,pose:ShipPose){
  const parts=this.get(e,faction)!,tint=e.ghost?0x697466:0xffffff,id=e.ghost?0:e.id,t=pose.tick;
  const place=(x:number,y:number,z:number,rx:number,ry:number,rz:number,to:Matrix4)=>to.multiplyMatrices(root.matrix,this.local.compose(this.at.set(x,y,z),this.turn.setFromEuler(this.euler.set(rx,ry,rz)),this.one));
  if(isFish(e)){place(0,e.ghost?0:.02*Math.sin(t*.11+e.id),0,0,e.ghost?0:t*.012+e.id,0,this.bob);for(const p of parts)batches.add(p,this.bob,tint,0,0,false,false,false,id);return;}
  const type=e.type as Ship,recoil=pose.hit!==undefined&&t-pose.hit<14?Math.sin((t-pose.hit)/14*Math.PI)*.05:0;
  place(0,.03*Math.sin(t*.09+e.id),0,.022*Math.sin(t*.07+e.id*1.7)-(pose.moving?.03:0)+recoil,0,.035*Math.sin(t*.06+e.id),this.bob);
  for(const p of parts)batches.add(p,this.bob,tint,0,0,false,false,false,id);
  if(e.ghost)return;
  if(type==='warBoat'||type==='flagship'){
   const a=t*.42+e.id,row=pose.moving?1:0;
   place(0,.05*row*Math.cos(a)+(row?0:.03),.16*row*Math.sin(a),0,0,0,this.bob);
   for(const p of this.bank.get('oars-'+type,0,k=>carveOars(k,type)))batches.add(p,this.bob,tint,0,0,false,false,false,id);
  }
  if(pose.moving){place(0,.004*Math.sin(t*.5),0,0,0,0,this.bob);for(const p of this.bank.get('wake-'+type,0,k=>carveWake(k,type)))batches.add(p,this.bob,tint,0,0,false,false,false,id);}
 }
 dispose(){this.bank.dispose();}
}
