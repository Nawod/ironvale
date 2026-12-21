import {it,expect} from 'vitest';
import {createGame,spawn} from '../src/sim/world';
import {command,step} from '../src/sim/engine';
import {decodeSave,encodeSave} from '../src/sim/save';
import {attackDamage,updateCombat} from '../src/sim/combat';
import {attackRange} from '../src/sim/combat-tactics';
import {factionUnitTypes,tribeIds,TRIBES} from '../src/sim/factions';
import {validateMessage,validateCommand} from '../server/validation';
import {navigationGrids} from '../src/sim/navigation';
import {TERRAIN} from '../src/sim/terrain';
import type {TribeId} from '../src/sim/types';
const game=(faction:TribeId)=>createGame({opponents:1,seed:42,difficulty:'normal',faction,mapType:'riverlands',zombies:true});
it('limits new lobbies to ancient tribes, including filled AI and duplicate tribes',()=>{
 expect(()=>validateMessage({type:'faction',faction:'british'})).toThrow();
 const s=createGame({opponents:7,seed:51,difficulty:'hard',faction:'yakka'});
 expect(new Set(s.players.map(p=>p.name)).size).toBe(8);
 for(const p of s.players)expect(tribeIds).toContain(p.faction);
 for(const faction of tribeIds){
  const roster=(['barracks','stable','workshop','range'] as const).flatMap(b=>factionUnitTypes({faction},b));
  expect(roster).toContain(TRIBES[faction].weapon);
  expect(roster.some(u=>['cannon','musketeer','rifleman'].includes(u))).toBe(false);
 }
});
it.each(tribeIds)('gates %s power by age and preserves cooldown over a save',f=>{
 const s=game(f),p=s.players[0],gift=validateCommand({type:'gift',player:1});
 expect(gift.player).toBe(0);
 expect(command(s,gift)).toContain('Town');
 p.age=2;expect(command(s,gift)).toBeNull();
 expect(command(decodeSave(encodeSave(s)),gift)).toContain('recharging');
 s.tick=2400;expect(command(s,gift)).toBeNull();
});
it('applies all six powers on the simulation clock',()=>{
 for(const f of tribeIds){
  const s=game(f),p=s.players[0];p.age=2;
  const a=spawn(s,'unit',TRIBES[f].weapon,0,{x:20,y:20}),b=spawn(s,'unit','spearman',1,{x:21,y:20});
  const cap=s.entities[p.capital],target=f==='giants'?s.entities[s.players[1].capital]:b;
  const damage=attackDamage(s,a,target),incoming=attackDamage(s,b,a);
  a.hp-=10;
  expect(command(s,{type:'gift',player:0})).toBeNull();
  if(f==='giants'||f==='raksha')expect(attackDamage(s,a,target)).toBeGreaterThan(damage);
  if(f==='yakka')expect(attackDamage(s,b,a)).toBeLessThan(incoming);
  if(f==='humans'){
   command(s,{type:'recruit',building:cap.id,unit:'villager',player:0});step(s,20,false);
   expect(cap.queue[0].remaining).toBeCloseTo(6);
  }
  if(f==='naga'){delete s.entities[b.id];step(s,20,false);expect(a.hp).toBe(a.maxHp-6);}
  if(f==='deva'){
   expect(attackRange(s,a).base).toBe(7);updateCombat(s,.05,navigationGrids(s));expect(a.cooldown).toBeCloseTo(.575);
  }
  s.tick=401;expect(attackDamage(s,a,target)).toBe(damage);
 }
});
it('rewards woodland archery and riverside pikes',()=>{
 for(const f of ['deva','naga'] as const){
  const s=game(f),a=spawn(s,'unit',TRIBES[f].weapon,0,{x:20,y:20}),b=s.entities[s.players[1].capital];
  s.terrain.fill(0);const damage=attackDamage(s,a,b);
  if(f==='deva')s.terrain[20*s.size+20]=TERRAIN.woodland;
  else s.terrain[20*s.size+22]=TERRAIN.water;
  expect(attackDamage(s,a,b)).toBeGreaterThan(damage);
 }
});
it('spawns siege beasts on a fresh second night and preserves them on load',()=>{
 const s=game('yakka');s.tick=40799;step(s,1,false);
 const beast=Object.values(s.entities).find(e=>e.owner===-2&&e.maxHp===360)!;
 expect(beast).toBeDefined();
 expect(attackDamage(s,beast,s.entities[s.players[0].capital])).toBe(42);
 expect(decodeSave(encodeSave(s)).entities[beast.id].maxHp).toBe(360);
});
