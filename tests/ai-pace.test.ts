import {expect,it} from 'vitest';
import {createGame,spawn} from '../src/sim/world';
import {step} from '../src/sim/engine';
import {updateAI} from '../src/sim/ai';
import {updateVisibility} from '../src/sim/visibility';
import {PACES,armyWanted,temper,waveSize,workersWanted} from '../src/sim/ai-pace';
import {naval} from '../src/sim/naval';
import {military,type Difficulty,type GameState} from '../src/sim/types';

const levels:Difficulty[]=['easy','normal','hard'],minute=1200;
const match=(difficulty:Difficulty)=>createGame({opponents:1,difficulty,seed:42,mapType:'riverlands',participants:[{name:'You',controller:'human',faction:'humans'},{name:'Rival',controller:'ai',faction:'raksha'}]});
const count=(s:GameState,test:(e:GameState['entities'][number])=>boolean)=>Object.values(s.entities).filter(e=>e.owner===1&&test(e)).length;

it('orders every habit from relaxed to demanding',()=>{
 const [easy,normal,hard]=levels.map(l=>PACES[l]);
 for(const [a,b] of [[easy,normal],[normal,hard]]){
  for(const key of ['think','workerGap','buildGap','armyGap','firstWave','waveGap'] as const)expect(a[key],key).toBeGreaterThan(b[key]);
  for(const key of ['actions','workers','army','waveSize','courage'] as const)expect(a[key],key).toBeLessThan(b[key]);
 }
 for(const pace of [easy,normal,hard]){expect(waveSize(pace,50)).toBeLessThan(pace.army);expect(armyWanted(pace,0)).toBe(0);expect(workersWanted(pace,1e6)).toBe(pace.workers);}
 expect(new Set([1,2,3,4,5,6,7].map(p=>temper(42,p))).size).toBe(7);
});
it('grows a settlement gradually, and each difficulty differs after five minutes',()=>{
 const seen=levels.map(level=>{const s=match(level);step(s,5*minute);const pace=PACES[level];
  const workers=count(s,e=>e.type==='villager'),army=count(s,e=>military(e)&&!naval(e)&&e.type!=='scout');
  expect(workers).toBeLessThanOrEqual(workersWanted(pace,s.tick));expect(army).toBeLessThanOrEqual(armyWanted(pace,s.tick));
  expect(s.players[1].ai.party).toBeUndefined();expect(s.entities[s.players[0].capital].hp).toBe(s.entities[s.players[0].capital].maxHp);
  return {workers,army};});
 expect(seen[0].workers).toBeLessThan(seen[1].workers);expect(seen[1].workers).toBeLessThan(seen[2].workers);
 expect(seen[0].army).toBeLessThan(seen[1].army);expect(seen[1].army).toBeLessThan(seen[2].army);
},60000);
it('never gives more economic orders in one look than a person could',()=>{
 const s=match('easy');s.players[1].ai.nextThink=0;updateAI(s);
 const busy=count(s,e=>e.type==='villager'&&e.order.kind!=='idle')+count(s,e=>e.queue.length>0);
 expect(busy).toBeGreaterThan(0);expect(busy).toBeLessThanOrEqual(PACES.easy.actions);
});
function raid(){
 const s=match('normal'),cap=s.entities[s.players[0].capital],home=s.entities[s.players[1].capital];s.tick=9*minute;
 for(const e of Object.values(s.entities))if(e.kind==='unit')delete s.entities[e.id];
 const army=Array.from({length:12},(_,i)=>spawn(s,'unit','spearman',1,{x:home.x-3+i%4,y:home.y-3-Math.floor(i/4)}));
 s.intel[1][cap.id]={...structuredClone(cap),ghost:true};s.players[1].ai.nextThink=0;return {s,cap,home,army};
}
it('sends a wave of the planned size and keeps guards at home',()=>{
 const {s,army}=raid();s.tick=5*minute;updateVisibility(s);updateAI(s);expect(s.players[1].ai.party).toBeUndefined();
 s.tick=14*minute;updateAI(s);expect(s.players[1].ai.party).toHaveLength(PACES.normal.waveSize);
 expect(army.filter(e=>e.order.kind==='idle')).toHaveLength(12-PACES.normal.waveSize);
});
it('turns a beaten wave around and rests before the next one',()=>{
 const {s,home}=raid();s.tick=14*minute;updateVisibility(s);updateAI(s);const ai=s.players[1].ai,party=ai.party!;
 for(const id of party.slice(0,6))delete s.entities[id];s.tick=ai.nextThink;updateAI(s);
 expect(ai.party).toBeUndefined();expect(ai.waves).toBe(1);expect(ai.nextWave).toBeGreaterThanOrEqual(s.tick+PACES.normal.waveGap);
 for(const id of party.slice(6)){const e=s.entities[id];expect(e.order.kind).toBe('move');expect(Math.hypot(e.order.point!.x-home.x,e.order.point!.y-home.y)).toBeLessThan(9);}
});
it('ignores a lone scout and gives a stranded scout a new errand',()=>{
 const {s,home}=raid();s.tick=14*minute;spawn(s,'unit','scout',0,{x:home.x-6,y:home.y-6});
 const lost=spawn(s,'unit','scout',1,{x:home.x-5,y:home.y-8});lost.order={kind:'move',point:{x:1,y:1}};lost.path=[];
 updateVisibility(s);updateAI(s);expect(s.players[1].ai.party).toBeDefined();expect(lost.order.point).not.toEqual({x:1,y:1});
});
