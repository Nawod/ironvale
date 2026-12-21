import {expect,it} from 'vitest';
import {arsenal} from '../src/sim/arsenal';
import {tribeIds,factionUnitTypes,TRIBES} from '../src/sim/factions';
import {createGame,spawn} from '../src/sim/world';
import {attackDamage,updateCombat} from '../src/sim/combat';
import {navigationGrids} from '../src/sim/navigation';
import {command} from '../src/sim/engine';
import {encodeSave,decodeSave} from '../src/sim/save';
import {validateCommand} from '../server/validation';
import {UNITS} from '../src/sim/definitions';
import type {TribeId,UnitType} from '../src/sim/types';
const game=(faction:TribeId)=>createGame({seed:34,difficulty:'normal',opponents:1,faction});
it.each(tribeIds)('%s has exclusive recruitment with age, payment and save continuity',f=>{
 const s=game(f),p=s.players[0],{unit,building}=arsenal[f],def=UNITS[unit];
 for(const other of tribeIds)expect(factionUnitTypes({faction:other},building).includes(unit)).toBe(f===other);
 const b=spawn(s,'building',building,0,{x:20,y:20});
 spawn(s,'building','house',0,{x:24,y:20});
 const recruit=validateCommand({type:'recruit',unit,building:b.id,player:0});
 p.resources={wood:900,gold:900,stone:900,food:900};
 expect(command(s,recruit)).toContain('available');
 p.age=3;
 expect(command(s,recruit)).toBeNull();
 expect(p.resources.gold).toBe(900-def.cost.gold!);
 expect(decodeSave(encodeSave(s)).entities[b.id].queue[0].unit).toBe(unit);
});
function duel(f:TribeId,unit:UnitType,enemy:UnitType){
 const s=game(f);s.terrain.fill(0);s.visible[0].fill(1);s.players[1].faction='yakka';
 const a=spawn(s,'unit',unit,0,{x:45,y:45}),b=spawn(s,'unit',enemy,1,{x:46,y:45});
 b.cooldown=10;a.order={kind:'attack',target:b.id};
 return {s,a,b,hit:()=>updateCombat(s,.05,navigationGrids(s))};
}
it('heals the three most injured allies, excluding the stag, opponents and distant units',()=>{
 const {s,a,b,hit}=duel('deva','moonStag','spearman');
 const friends=[1,2,3,3.5,6].map(y=>spawn(s,'unit','villager',0,{x:45,y:45+y}));
 friends.forEach((u,i)=>u.hp=20+i);a.hp=50;b.hp=50;hit();
 expect(friends.map(u=>u.hp)).toEqual([26,27,28,23,24]);expect(a.hp).toBe(50);expect(b.hp).toBeLessThan(50);
});
it('drains actual health only, with a forge requirement for wardens',()=>{
 for(const [unit,tier,amount] of [['riverCobra',0,9],['spearman',0,0],['spearman',1,4]] as const){
  const {s,a,hit}=duel(unit==='spearman'?'yakka':'naga',unit,'villager');
  s.players[0].weapons=tier;a.hp=30;hit();expect(a.hp).toBe(30+amount);
 }
});
it('resolves beast counters, siege and armor piercing',()=>{
 const {s,a,b}=duel('humans','tideBallista','warElephant');
 expect(attackDamage(s,a,b)).toBe(71);
 a.type='sunEngine';expect(attackDamage(s,a,b)).toBe(44);
 const wall=spawn(s,'building','wall',1,{x:48,y:45});
 expect(attackDamage(s,a,wall)).toBe(88);
 a.type='mountainOx';expect(attackDamage(s,a,wall)).toBe(73);
 a.type='veilPanther';b.type='archer';expect(attackDamage(s,a,b)).toBe(38);
});
it.each([['naga','ram',5],['humans','archer',6],['giants','ram',12],['deva','danduMonara',5]] as const)('%s smithy unlock applies beyond the base upgrade',(f,enemy,bonus)=>{
 const {s,a,b}=duel(f,TRIBES[f].weapon,enemy);
 const base=attackDamage(s,a,b);s.players[0].weapons=1;
 expect(attackDamage(s,a,b)).toBe(base+3+bonus);
});
it('speeds forged star blades',()=>{
 const {s,a,hit}=duel('raksha','swordsman','spearman');s.players[0].weapons=1;hit();
 expect(a.cooldown).toBeCloseTo(1.15/1.2);
});
