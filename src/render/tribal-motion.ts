import {Matrix4,Object3D} from 'three';
import type {SpecialUnit} from '../sim/arsenal';
import type {TribalPart} from './tribal-units';
import type {ModelBatches} from './batches3d';

const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
function pulse(t:number,start:number,peak:number,end:number){
 return smooth((t-start)/(peak-start))*(1-smooth((t-peak)/(end-peak)));
}
export interface Stride {travel?:number;stride?:number;lastTick?:number}
// Distance drives footfalls and wheel revolutions independently of snapshot rate.
export function advanceStride(state:Stride,step:number,tick:number){
 if(state.lastTick!==undefined&&state.lastTick>tick){state.travel=0;state.stride=0;}
 const dt=Math.min(3,Math.max(0,tick-(state.lastTick??tick)));
 if(dt){
  state.travel=(state.travel??0)+step;
  const speed=clamp(step*20/dt/1.25);
  state.stride=((state.stride??0)-speed)*Math.exp(-dt*.62)+speed;
 }
 state.lastTick=tick;
}
export class TribalMotion{
 private base=new Matrix4();
 private joint=new Matrix4();
 private offset=new Matrix4();
 private local=new Object3D();
 private bend(m:Matrix4,y:number,z:number,xAngle:number,yAngle=0,zAngle=0,x=0){
  const o=this.local;
  o.position.set(x,y,z);o.rotation.set(xAngle,yAngle,zAngle);o.updateMatrix();
  m.multiply(o.matrix).multiply(this.offset.makeTranslation(-x,-y,-z));
 }
 draw(bank:ModelBatches,parts:TribalPart[],root:Matrix4,type:SpecialUnit,id:number,tick:number,state:Stride,attackTick?:number){
  const travel=state.travel??0,walk=state.stride??0,age=attackTick===undefined?-1:tick-attackTick;
  const cat=type==='veilPanther',ox=type==='mountainOx',snake=type==='riverCobra',machine=type==='sunEngine'||type==='tideBallista';
  const gait=travel*2*Math.PI/(cat?2.14:ox?1.53:1.76)+id;
  const breath=Math.sin(tick*.16+id),wind=pulse(age,0,2,4),strike=pulse(age,1.5,5,11),settle=pulse(age,5,9,15);
  const base=this.base.copy(root),shift=this.offset;
  const kick=pulse(age,2,3.3,9),load=pulse(age,3,6,39);
  if(machine){
   base.multiply(shift.makeTranslation(0,.013*walk*Math.sin(travel*14),-.14*kick));
   this.bend(base,.4,0,-.058*kick);
  }else if(snake){
   this.bend(base,.1,0,0,.16*walk*Math.sin(gait));
  }else{
   const bounce=walk*(cat?.122:ox?.038:.073);
   const lift=bounce*(cat?Math.sin(gait):Math.sin(2*gait))+.014*breath;
   base.multiply(shift.makeTranslation(0,lift+(cat?.28:ox?-.05:.09)*strike-.105*wind-.048*settle,(cat?.49:ox?.33:.15)*strike-.104*wind));
   this.bend(base,.83,0,(cat?.115:.038)*walk*Math.cos(gait)+(cat?-.142:ox?.127:.056)*strike,0,.029*walk*Math.sin(gait));
  }
  for(const part of parts){
   const m=this.joint.copy(base),[x,h,z]=part.position;
   switch(part.joint){
    case 'body':if(snake&&walk>.015)continue;break;
    case 'segment':{
     if(walk<=.015)continue;
     // Overlap tapered cross sections along the same spiral as the resting
     // model. The lateral wave propagates from neck to tail as it uncoils.
     for(let i=0;i<=52;i++){
      const u=i/52,a=u*3.55*Math.PI-.2,r=.94-u*.58,w=Math.min(.188,.046+u*.782);
      const phase=gait-8.15*(1-u),wave=.48*Math.sin(phase)*(1-u*.65);
      const x=Math.cos(a)*r*(1-walk)+walk*(wave+.17);
      const z=(Math.sin(a)*r-.22)*(1-walk)+walk*(-.32-2.49*(1-u));
      const y=.07+w*.52+u*u*.37*(1-walk)+walk*(.045+.31*Math.pow(u,8));
      const width=w*2.04;
      m.copy(base).multiply(shift.makeTranslation(x,y,z)).multiply(shift.makeRotationY(-a*(1-walk))).multiply(shift.makeScale(width,width,width+.14*(1-walk)+.074));
      bank.add(part,m,0xffffff,0,0,false,false,false,id);
     }
     for(let i=0;i<5;i++){
      const u=i/5;
      m.copy(base).multiply(shift.makeTranslation(.22+walk*.12*Math.sin(gait)*(1-u),.52+.22*u,-.33+u*.31)).multiply(shift.makeScale(.373,.38,.402));
      bank.add(part,m,0xffffff,0,0,false,false,false,id);
     }
     continue;
    }
    case 'wheel':this.bend(m,.4,z,travel/(.82*.4)-.35*kick);break;
    case 'sun':this.bend(m,1.51,0,.23*kick,0,tick*.022+smooth(age/12)*Math.PI*2);break;
    case 'winch':this.bend(m,.98,-.62,Math.PI*4*smooth((age-6)/32));break;
    case 'string':{
     const tension=1-.963*pulse(age,1,3,36);
     m.multiply(shift.makeTranslation(0,0,-.04)).multiply(shift.makeScale(1,1,tension)).multiply(shift.makeTranslation(0,0,.04));break;
    }
    case 'shaft':
     if(age>=3&&age<28)continue;
     m.multiply(shift.makeTranslation(0,0,age>=28?.38*load:.86*smooth((age-1)/2)));break;
    case 'hood':
     this.bend(m,.72,.04,.068*breath-.24*wind+.46*strike+.19*walk-.09*settle,.115*breath,.091*breath+.23*Math.sin(gait+.72)*walk);break;
    case 'neck':
     this.bend(m,cat?.74:1.08,.46,.043*breath+.072*walk*Math.sin(gait)+(ox?.53:cat?.33:.48)*strike-.16*wind-.17*settle,(ox?.26:cat?-.19:.11)*settle);break;
    case 'tail':this.bend(m,h+.84,-.79,.14*breath+.29*strike,.33*Math.sin(tick*.21+id)+walk*.34*Math.sin(gait));break;
    case 'upper':case 'lower':{
     const front=z>0;
     // Gallop with staggered pairs, diagonal trot and four-beat heavy walk.
     const phase=gait+(cat?(front?0:Math.PI)+(x>0?.55:0):ox?(x>0?Math.PI:0)+(front?0:1.63):x*z>0?Math.PI:0);
     const flex=Math.max(0,Math.sin(phase))*walk;
     const reach=(cat?.68:ox?.34:.53)*walk*Math.cos(phase);
     this.bend(m,h,z,-reach+(front?-1:1)*(flex*.29+strike*(cat?.81:ox?.26:.46)),0,0,x);
     if(part.joint==='lower')this.bend(m,h*.62,z+(front?-.09:.11),(front?1:-1)*(flex*(ox?.51:.88)+wind*.32+strike*.22),0,0,x);
     break;
    }
   }
   bank.add(part,m,0xffffff,0,0,false,false,false,id);
  }
 }
}
