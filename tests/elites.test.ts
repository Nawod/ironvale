import {expect,it} from 'vitest';
import {elites,eliteUnits} from '../src/sim/elites';
import {buildingStats,factionUnitTypes,tribeIds} from '../src/sim/factions';
import {createGame,spawn} from '../src/sim/world';
import {attackDamage,updateCombat} from '../src/sim/combat';
import {navigationGrids} from '../src/sim/navigation';
import {command,step} from '../src/sim/engine';
import {encodeSave,decodeSave} from '../src/sim/save';
import {validateCommand} from '../server/validation';
import {UNITS} from '../src/sim/definitions';
import {TERRAIN} from '../src/sim/terrain';
import type {TribeId,UnitType} from '../src/sim/types';
const game=(faction:TribeId)=>{const s=createGame({seed:34,difficulty:'normal',opponents:1,faction});s.terrain.fill(0);s.elevation!.fill(0);return s;};

it.each(tribeIds)('%s raises its own landmark once, and trains its guard there in the third age',f=>{
 const s=game(f),p=s.players[0],cap=s.entities[p.capital],unit=elites[f].unit;
 for(const e of Object.values(s.entities))if(e.kind==='resource')delete s.entities[e.id];
 const worker=Object.values(s.entities).find(e=>e.owner===0&&e.type==='villager')!;
 const build=validateCommand({type:'build',building:'monument',workers:[worker.id],point:{x:cap.x+5,y:cap.y}});
 p.resources={wood:900,gold:900,stone:900,food:900};
 expect(command(s,build)).toContain('Advance');
 p.age=2;s.visible[0].fill(1);
 expect(command(s,build)).toBeNull();
 expect(command(s,{...build,point:{x:cap.x+5,y:cap.y+5}} as typeof build)).toContain('already');
 const mark=Object.values(s.entities).find(e=>e.type==='monument')!;
 expect(buildingStats('monument',p).name).toBe(elites[f].landmark);
 mark.progress=1;mark.hp=mark.maxHp;
 const recruit=validateCommand({type:'recruit',unit,building:mark.id});
 expect(command(s,recruit)).toContain('available');
 p.age=3;expect(command(s,recruit)).toBeNull();
 expect(command(s,{type:'rally',building:mark.id,point:{x:20,y:20},player:0})).toBeNull();
 expect(decodeSave(encodeSave(s)).entities[mark.id].queue[0].unit).toBe(unit);
 for(const other of tribeIds)expect(factionUnitTypes({faction:other},'monument')).toEqual([elites[other].unit]);
});
it('keeps landmarks out of matches without tribes',()=>{
 const s=createGame({seed:34,difficulty:'normal',opponents:1});s.players[0].age=3;
 const worker=Object.values(s.entities).find(e=>e.owner===0&&e.type==='villager')!;
 expect(command(s,{type:'build',building:'monument',workers:[worker.id],point:{x:20,y:20},player:0})).toContain('tribe');
 expect(factionUnitTypes(undefined,'monument')).toEqual([]);
});
it('heals friends beside a finished landmark, without stacking or reaching rivals',()=>{
 const s=game('naga');
 const mark=spawn(s,'building','monument',0,{x:40,y:40});spawn(s,'building','monument',0,{x:44,y:40});
 const near=spawn(s,'unit','spearman',0,{x:42,y:45}),far=spawn(s,'unit','spearman',0,{x:42,y:60}),rival=spawn(s,'unit','villager',1,{x:39,y:39});
 near.hp=far.hp=50;rival.hp=20;mark.progress=1;
 step(s,20,false);
 expect(near.hp).toBe(52);expect(far.hp).toBe(50);expect(rival.hp).toBeLessThanOrEqual(20);
});
function duel(f:TribeId,unit:UnitType,enemy:UnitType){
 const s=game(f);s.visible[0].fill(1);s.players[1].faction='yakka';
 const a=spawn(s,'unit',unit,0,{x:45,y:45}),b=spawn(s,'unit',enemy,1,{x:46,y:45});
 b.cooldown=10;a.order={kind:'attack',target:b.id};
 return {s,a,b,hit:()=>updateCombat(s,.05,navigationGrids(s))};
}
it('makes soldiers struck by a mask dancer hesitate',()=>{
 const {b,hit}=duel('yakka','maskDancer','champion');b.cooldown=1;hit();
 expect(b.cooldown).toBeGreaterThan(1.3);expect(b.cooldown).toBeLessThanOrEqual(2);
});
it('carries the chakra into one neighbour, never into friends',()=>{
 const {s,b,hit}=duel('raksha','chakraThrower','champion');
 const near=spawn(s,'unit','champion',1,{x:47,y:45}),third=spawn(s,'unit','champion',1,{x:46,y:46.4}),friend=spawn(s,'unit','villager',0,{x:46.4,y:45});
 for(const e of [near,third])e.cooldown=10;
 hit();
 const lost=(e:typeof b)=>e.maxHp-e.hp;
 expect(lost(b)).toBeGreaterThan(0);expect(lost(near)).toBeGreaterThan(0);expect(lost(near)).toBeLessThan(lost(b));
 expect(lost(third)).toBe(0);expect(lost(friend)).toBe(0);
});
it('applies the coil, canopy, stone and urumi rules',()=>{
 const coil=duel('humans','archer','coilGuard');coil.s.players[1].faction='naga';
 const plain=UNITS.archer.damage;
 expect(attackDamage(coil.s,coil.a,coil.b)).toBeCloseTo(Math.max(1,plain*.6-UNITS.coilGuard.armor));
 const thorn=duel('deva','thornStalker','villager'),open=attackDamage(thorn.s,thorn.a,thorn.b);
 thorn.s.terrain[45*thorn.s.size+45]=TERRAIN.woodland;
 expect(attackDamage(thorn.s,thorn.a,thorn.b)).toBeCloseTo(open*1.6);
 const stone=duel('giants','boulderHurler','villager'),wall=spawn(stone.s,'building','wall',1,{x:48,y:45});
 expect(attackDamage(stone.s,stone.a,wall)).toBe(UNITS.boulderHurler.damage*2-2);
 const lash=duel('humans','angampora','heavyCavalry');
 expect(attackDamage(lash.s,lash.a,lash.b)).toBe(UNITS.angampora.damage-(UNITS.heavyCavalry.armor-4));
 lash.hit();expect(lash.a.cooldown).toBeLessThan(1);
});
it('lets computer tribes build their landmark and field the guard',()=>{
 const s=createGame({seed:8,difficulty:'hard',opponents:1,faction:'yakka'}),p=s.players[1];
 // An established rival: young ones pace their building and army by the clock.
 s.tick=12000;p.age=2;p.resources={food:9000,wood:9000,stone:9000,gold:9000};
 let seen=false;
 for(let i=0;i<90&&!seen;i++){step(s,100);p.resources={food:9000,wood:9000,stone:9000,gold:9000};seen=Object.values(s.entities).some(e=>e.owner===1&&eliteUnits.includes(e.type as never));}
 expect(Object.values(s.entities).filter(e=>e.owner===1&&e.type==='monument')).toHaveLength(1);
 expect(seen).toBe(true);
},60000);
