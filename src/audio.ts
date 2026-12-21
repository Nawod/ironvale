import {loadFoley,TribalMixer,type Cue} from './tribal-audio';
export class Soundscape {
 private ctx?:AudioContext;private musicGain?:GainNode;private timer?:ReturnType<typeof setInterval>;private index=0;private started=false;music=.3;private level=.65;
 private mixer?:TribalMixer;
 get effects(){return this.level;}
 set effects(value:number){this.level=value;this.mixer?.volume(value);}
 unit(cue:Cue){
  if(this.ctx?.state==='running'&&this.level>0&&!document.hidden)this.mixer?.play(cue);
 }
 private async prepare(ctx:AudioContext){
  try{
   const buffer=await loadFoley(ctx);
   if(ctx.state!=='closed')this.mixer=new TribalMixer(ctx,buffer,this.level);
  }catch{ /* The existing alert and music channels still work without the bank. */ }
 }
 async unlock():Promise<void>{try{if(!this.ctx){this.ctx=new AudioContext();void this.prepare(this.ctx);this.musicGain=this.ctx.createGain();this.musicGain.gain.value=this.music;this.musicGain.connect(this.ctx.destination);this.timer=setInterval(()=>this.phrase(),1600);}if(this.ctx.state!=='running')await this.ctx.resume();if(this.ctx.state==='running'&&!this.started){this.started=true;this.phrase();}}catch{/* Audio may be unavailable on this device; gameplay remains usable. */}}
 private tone(hz:number,duration:number,volume:number,type:OscillatorType='triangle',music=false):void{if(!this.ctx||this.ctx.state!=='running'||volume<=0)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain(),t=this.ctx.currentTime;o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,volume),t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(music?this.musicGain!:this.ctx.destination);o.start(t);o.stop(t+duration+.02);}
 private phrase():void{const notes=[146.83,0,220,196,0,164.81,0,130.81];const hz=notes[this.index++%notes.length];if(hz)this.tone(hz,1.4,.35,'triangle',true);}
 async play(kind:'click'|'order'|'complete'|'attack'|'capture'):Promise<void>{await this.unlock();const hz={click:390,order:260,complete:523,attack:110,capture:660}[kind];this.tone(hz,kind==='attack'?.35:.15,this.effects*.35,kind==='attack'?'sawtooth':'triangle');}
 setMusic(value:number):void{this.music=value;if(this.musicGain)this.musicGain.gain.value=value;}
 destroy():void{if(this.timer)clearInterval(this.timer);void this.ctx?.close();}
}
