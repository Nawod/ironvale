import type {Job} from './render/worker-motion';
import type {TribeId} from './sim/types';
import type {Weapon} from './render/soldier-motion';
import type {SpecialUnit} from './sim/arsenal';
import {clips,rate} from './tribal-clips';

export interface Cue {
 unit:SpecialUnit|Job|TribeId|Weapon|'horse'|'elephant';
 action:'move'|'attack'|'magic'|'work';
 pan:number;
 volume:number;
 pitch:number;
}
export interface CueState {stepIndex?:number;strikeTick?:number;powerTick?:number;audioTick?:number}
const cadence:Record<SpecialUnit,number>={
 veilPanther:1.07,moonStag:.88,mountainOx:.765,riverCobra:.89,sunEngine:.52,tideBallista:.58
};
// Offsets in simulation ticks, aligned to the release poses in TribalMotion.
const release:Record<SpecialUnit,number>={
 veilPanther:2,moonStag:0,mountainOx:4,riverCobra:3,sunEngine:2,tideBallista:3
};
export function unitCues(state:CueState,unit:SpecialUnit,id:number,tick:number,travel:number,attack:number|undefined,
 x:number,y:number,zoom:number,emit?:(cue:Cue)=>void){
 if(state.audioTick!==undefined&&state.audioTick>tick){
  state.stepIndex=state.powerTick=state.strikeTick=undefined;
 }
 state.audioTick=tick;
 const pan=x*2-1,dy=y*2-1;
 const volume=Math.min(1,Math.max(.24,zoom*.72))*(1-.34*(pan*pan+dy*dy));
 const send=(action:Cue['action'],variation:number)=>{
  if(!emit||x<0||x>1||y<0||y>1)return;
  const pitch=action==='magic'?1:1+.045*Math.sin(id*3.14+variation*23.7+id*.71);
  emit({unit,action,volume,pan:pan*.77,pitch});
 };
 const step=Math.floor(travel/cadence[unit]+.85);
 if(state.stepIndex!==undefined&&step>state.stepIndex)send('move',step);
 state.stepIndex=step;
 if(attack===undefined||attack>tick)return;
 const age=tick-attack;
 if(state.strikeTick!==attack){
  state.strikeTick=attack;
  if(age<7)send('attack',attack);
 }
 if(state.powerTick!==attack&&age>=release[unit]){
  state.powerTick=attack;
  if(age<release[unit]+6)send('magic',attack);
 }
}

export async function loadFoley(ctx:BaseAudioContext){
 const response=await fetch('./audio/tribal.wav');
 if(!response.ok)throw Error('Tribal sounds unavailable');
 return ctx.decodeAudioData(await response.arrayBuffer());
}

// Shared by the game and the offline preview. A separate movement budget
// keeps space for attacks even when a full army marches through the camera.
export class TribalMixer{
 private bus:GainNode;
 private active:{end:number;action:Cue['action']}[]=[];
 private recent=new Map<string,number>();
 constructor(private ctx:BaseAudioContext,private buffer:AudioBuffer,volume:number){
  this.bus=ctx.createGain();
  this.bus.gain.value=volume;
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=7;
  limiter.attack.value=.004;limiter.release.value=.16;
  this.bus.connect(limiter);limiter.connect(ctx.destination);
 }
 volume(level:number){this.bus.gain.setTargetAtTime(level,this.ctx.currentTime,.012);}
 play(cue:Cue,when=this.ctx.currentTime){
  const key=`${cue.unit}.${cue.action}` as const;
  const movement=cue.action==='move'||cue.action==='work';
  this.active=this.active.filter(v=>v.end>when);
  if(when-(this.recent.get(key)??-1)<(movement?.105:.072)||this.active.length>=24||
     movement&&this.active.filter(v=>v.action==='move').length>=8)return false;
  if(!Object.hasOwn(clips,key))return false;
  const [start,length]=clips[key as keyof typeof clips],source=this.ctx.createBufferSource(),gain=this.ctx.createGain();
  gain.gain.value=cue.volume*(movement?.75:1.04);
  source.buffer=this.buffer;source.playbackRate.value=cue.pitch;
  source.connect(gain);
  if(this.ctx.createStereoPanner){
   const pan=this.ctx.createStereoPanner();pan.pan.value=cue.pan;gain.connect(pan);pan.connect(this.bus);
  }else gain.connect(this.bus);
  source.start(when,start/rate,length/rate);
  this.active.push({action:cue.action,end:when+length/rate/cue.pitch});
  this.recent.set(key,when);
  return true;
 }
}
