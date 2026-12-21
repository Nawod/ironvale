import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {specials} from '../src/sim/arsenal';
import {unitCues,type Cue,type CueState} from '../src/tribal-audio';
import {clips,rate} from '../src/tribal-clips';

it('includes an audible, non-clipping recording for each motion and power',()=>{
 const wav=readFileSync('public/audio/tribal.wav');
 expect(wav.readUInt32LE(24)).toBe(rate);
 const offset=wav.indexOf('data')+8;
 for(const [start,length] of Object.values(clips)){
  expect(offset+(start+length)*2).toBeLessThanOrEqual(wav.length);
  let peak=0;
  for(let i=start;i<start+length;i++)peak=Math.max(peak,Math.abs(wav.readInt16LE(offset+i*2)));
  expect(peak).toBeGreaterThan(3000);expect(peak).toBeLessThan(32767);
 }
});
it.each(specials)('$unit emits one attack and one power across repeated frames',({unit})=>{
 const state:CueState={},heard:Cue[]=[];
 for(let i=0;i<60;i++)unitCues(state,unit,3,i/4,i<4?0:.25,1,.2,.5,1,cue=>heard.push(cue));
 expect(heard.map(c=>c.action)).toEqual(['move','attack','magic']);
 for(const cue of heard){
  expect(Object.hasOwn(clips,`${cue.unit}.${cue.action}`)).toBe(true);
  expect(cue.pan).toBeLessThan(0);
 }
});
it('does not replay stale strikes, stationary steps or offscreen sounds when the camera returns',()=>{
 const state:CueState={},heard:Cue[]=[];
 for(const [tick,x] of [[11,1.5],[12,1.5],[17,.45],[18,.45],[18,.45],[51,.45]]){
  unitCues(state,'moonStag',9,tick,4,tick<20?11:25,x,.5,1,c=>heard.push(c));
 }
 expect(heard).toEqual([]);
});
