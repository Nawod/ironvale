import {isTribe} from '../sim/factions';
import type {FactionId} from '../sim/types';

export function rulerPortrait(id:FactionId){
 return {backgroundImage:"url('./art/rulers/"+(isTribe(id)?id:'yakka')+".webp')"};
}

export function Dynasty({faction}:{faction:FactionId}){
 return <div className="dynasty" data-tribe={faction} aria-hidden="true">
  <svg viewBox="0 0 500 500" fill="none" stroke="currentColor">
   <circle cx="250" cy="250" r="238" strokeDasharray="1 6.48" strokeWidth="7"/>
   {[210,214,226,231,245].map(r=><circle key={r} cx="250" cy="250" r={r}/>)}
   {Array.from({length:32},(_,i)=><path key={i} transform={'rotate('+i*11.25+' 250 250)'} d="M228 25Q245 27 250 6Q255 27 272 25L250 39ZM248 24L250 19L252 24L250 28Z"/>)}
  </svg>
  <div className="dynasty-hero" key={faction} style={rulerPortrait(faction)}/>
  <div className="embers">{Array.from({length:28},(_,i)=><i key={i} style={{left:i*37%100+'%',bottom:i*13%42+'%',animationDelay:-i*.53+'s'}}/>)}</div>
 </div>;
}

export function Lotus(){
 return <svg className="lotus" viewBox="0 0 320 36" fill="none" stroke="currentColor" aria-hidden="true">
  {[false,true].map(flip=><g key={String(flip)} transform={flip?'translate(320) scale(-1 1)':undefined}>
   <path d="M0 18H100L107 15L114 18H128Q137 18 145 25T160 30M132 13Q144 26 160 26Q148 21 143 12T132 13ZM141 8Q150 7 155 14M120 18L124 14L128 18L124 22Z"/>
   <path fill="currentColor" d="M105 18l2-2 2 2-2 2ZM35 22H99L116 20Z"/>
  </g>)}
  <path d="M160 1Q147 18 160 26Q173 18 160 1Z"/><path fill="currentColor" d="M160 12l2 5-2 5-2-5Z"/>
 </svg>;
}
