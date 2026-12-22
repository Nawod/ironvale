import {describe,expect,it} from 'vitest';
import {createGame,spawn} from '../src/sim/world';
import {command,step} from '../src/sim/engine';
import {encodeSave,decodeSave} from '../src/sim/save';
import {CARGO_SLOTS,harborBody,isFish,naval,waterOf} from '../src/sim/naval';
import {fishingGrounds} from '../src/sim/fishing-grounds';
import {canPlace} from '../src/sim/navigation';
import {attackDamage} from '../src/sim/combat';
import {updateVisibility} from '../src/sim/visibility';
import {isWaterTerrain,TERRAIN} from '../src/sim/terrain';
import {canAttack,tribeIds,unitName} from '../src/sim/factions';
import {validateCommand} from '../server/validation';
import type {Entity,GameState,UnitType} from '../src/sim/types';

/** Flat grass with a wide north-south channel at x 60..79 between two shores. */
const strait=():GameState=>{
 const s=createGame({seed:34,difficulty:'normal',opponents:1,faction:'naga'});
 s.terrain=s.terrain.map((_,i)=>i%s.size>=60&&i%s.size<80?TERRAIN.water:TERRAIN.grass);s.elevation!.fill(0);
 for(const e of Object.values(s.entities))if(e.kind==='resource'||e.kind==='unit')delete s.entities[e.id];
 s.players[0].resources={food:2000,wood:2000,stone:2000,gold:2000};s.players[0].age=3;
 return s;
};
const dockAt=(s:GameState,owner=0,y=40):Entity=>spawn(s,'building','dock',owner,{x:57,y});
const unit=(s:GameState,type:UnitType,x:number,y:number,owner=0):Entity=>spawn(s,'unit',type,owner,{x:x+.5,y:y+.5});
const wet=(s:GameState,e:Entity)=>isWaterTerrain(s.terrain[Math.floor(e.y)*s.size+Math.floor(e.x)]);

describe('docks',()=>{
 it('stand on dry land touching a lake, and nowhere else',()=>{
  const s=strait();
  expect(canPlace(s,'dock',{x:57,y:40})).toBe(true);
  expect(canPlace(s,'dock',{x:56,y:40})).toBe(false);
  expect(canPlace(s,'dock',{x:58,y:40})).toBe(false);
  expect(canPlace(s,'house',{x:56,y:40})).toBe(true);
 });
 it('ignore ponds too small to sail',()=>{
  const terrain=Array(64*64).fill(0);for(let y=20;y<25;y++)for(let x=20;x<25;x++)terrain[y*64+x]=TERRAIN.water;
  expect(harborBody(terrain,64,17,21,3)).toBe(0);
 });
 it('are built by command, launch boats on the water, and explain a bad site',()=>{
  const s=strait(),w=unit(s,'villager',55,41);s.visible[0].fill(1);
  const build=validateCommand({type:'build',building:'dock',workers:[w.id],point:{x:40,y:40}});
  expect(command(s,build)).toContain('touching');
  expect(command(s,{...build,point:{x:57,y:40}} as typeof build)).toBeNull();
  step(s,20*30,false);
  const dock=Object.values(s.entities).find(e=>e.type==='dock')!;expect(dock.progress).toBe(1);
  for(let i=0;i<3;i++)spawn(s,'building','house',0,{x:30+i*3,y:30});
  expect(command(s,validateCommand({type:'recruit',building:dock.id,unit:'fishingBoat',count:5}))).toBeNull();
  step(s,20*85,false);
  const boats=Object.values(s.entities).filter(naval);
  expect(boats).toHaveLength(5);expect(boats.every(b=>wet(s,b))).toBe(true);
 });
});

describe('boats',()=>{
 it('keep to the water even when sent inland, and stop at fords and bridges',()=>{
  const s=strait();for(let x=60;x<80;x++)for(let y=60;y<63;y++)s.terrain[y*s.size+x]=x<70?TERRAIN.ford:TERRAIN.bridge;
  s.terrain=[...s.terrain];
  const boat=unit(s,'warBoat',70,40),far=unit(s,'warBoat',70,45);
  command(s,{type:'order',ids:[boat.id],order:{kind:'move',point:{x:20.5,y:50.5}},player:0});
  command(s,{type:'order',ids:[far.id],order:{kind:'move',point:{x:70.5,y:90.5}},player:0});
  for(let i=0;i<500;i++){step(s,1,false);expect(wet(s,boat)&&wet(s,far)).toBe(true);}
  expect(boat.x).toBeLessThan(62);expect(boat.y).toBeGreaterThan(48);expect(boat.order.kind).toBe('idle');
  expect(far.y).toBeLessThan(60);
 });
 it('net fish and land the catch at a dock, while villagers cannot',()=>{
  const s=strait();dockAt(s);const boat=unit(s,'fishingBoat',62,42),w=unit(s,'villager',58,45);
  const fish=spawn(s,'resource','fish',-1,{x:68,y:42});updateVisibility(s);
  expect(command(s,{type:'order',ids:[w.id],order:{kind:'gather',target:fish.id},player:0})).toContain('fishing boats');
  expect(command(s,{type:'order',ids:[boat.id,w.id],order:{kind:'gather',target:fish.id},player:0})).toBeNull();
  expect(w.order.kind).toBe('idle');
  const food=s.players[0].resources.food;step(s,20*45,false);
  expect(s.players[0].resources.food).toBeGreaterThan(food+29);expect(fish.amount).toBeLessThan(420);expect(boat.order.kind).toBe('gather');
 });
 it('move on to the next shoal and rest when the water is empty',()=>{
  const s=strait();dockAt(s);const boat=unit(s,'fishingBoat',64,42),a=spawn(s,'resource','fish',-1,{x:66,y:42}),b=spawn(s,'resource','fish',-1,{x:66,y:46});
  a.amount=5;b.amount=5;updateVisibility(s);command(s,{type:'order',ids:[boat.id],order:{kind:'gather',target:a.id},player:0});
  const food=s.players[0].resources.food;step(s,20*30,false);
  expect(a.amount+b.amount).toBe(0);expect(boat.order.kind).toBe('idle');expect(s.players[0].resources.food).toBeCloseTo(food+10);
 });
});

describe('transports',()=>{
 it('meet troops at the shore, carry them over and set them down dry',()=>{
  const s=strait(),boat=unit(s,'transport',72,44),party=[unit(s,'spearman',50,40),unit(s,'villager',51,42),unit(s,'warElephant',49,44)];
  expect(command(s,{type:'order',ids:party.map(e=>e.id),order:{kind:'garrison',target:boat.id},player:0})).toBeNull();
  step(s,20*20,false);expect(boat.garrison).toHaveLength(3);
  expect(decodeSave(encodeSave(s)).entities[boat.id].garrison).toEqual(boat.garrison);
  command(s,{type:'order',ids:[boat.id],order:{kind:'move',point:{x:70.5,y:44.5}},player:0});step(s,20*8,false);
  expect(command(s,{type:'ungarrison',building:boat.id,player:0})).toContain('beside open land');
  command(s,{type:'order',ids:[boat.id],order:{kind:'move',point:{x:90.5,y:44.5}},player:0});step(s,20*12,false);
  expect(command(s,{type:'ungarrison',building:boat.id,player:0})).toBeNull();
  for(const e of party){expect(e.garrisoned).toBeUndefined();expect(e.x).toBeGreaterThanOrEqual(80);expect(wet(s,e)).toBe(false);}
  decodeSave(encodeSave(s));
 });
 it('refuse boats and extra passengers, and take their cargo down with them',()=>{
  const s=strait(),boat=unit(s,'transport',61,44),other=unit(s,'warBoat',63,44),crowd=Array.from({length:12},(_,i)=>unit(s,'spearman',54+i%4,42+Math.floor(i/4)));
  expect(command(s,{type:'order',ids:[other.id],order:{kind:'garrison',target:boat.id},player:0})).toContain('land units');
  command(s,{type:'order',ids:crowd.map(e=>e.id),order:{kind:'garrison',target:boat.id},player:0});step(s,20*15,false);
  expect(boat.garrison).toHaveLength(CARGO_SLOTS);
  expect(command(s,{type:'order',ids:crowd.map(e=>e.id),order:{kind:'garrison',target:boat.id},player:0})).toContain('full');
  const aboard=[...boat.garrison];boat.hp=1;delete s.entities[other.id];const foe=unit(s,'warBoat',65,44,1);foe.stance='aggressive';step(s,40,false);
  expect(s.entities[boat.id]).toBeUndefined();expect(aboard.some(id=>s.entities[id])).toBe(false);
 });
});

describe('sea fights',()=>{
 it('put boats out of reach of hand weapons but not bows',()=>{
  const s=strait(),boat=unit(s,'warBoat',61,44,1),spear=unit(s,'spearman',59,44),bow=unit(s,'archer',58,44),fisher=unit(s,'fishingBoat',62,48);
  expect(canAttack(spear,boat)).toBe(false);expect(canAttack(bow,boat)).toBe(true);expect(canAttack(boat,spear)).toBe(true);expect(canAttack(fisher,boat)).toBe(false);
 });
 it('sail within range of an ordered target inland, and hold off when none exists',()=>{
  const s=strait(),ship=unit(s,'flagship',75,60),near=spawn(s,'building','house',1,{x:54,y:50}),deep=spawn(s,'building','house',1,{x:30,y:50});
  s.visible[0].fill(1);expect(command(s,{type:'order',ids:[ship.id],order:{kind:'attack',target:near.id},player:0})).toBeNull();
  unit(s,'scout',56,55);step(s,20*25,false);expect(s.entities[near.id]?.hp??0).toBeLessThan(400);expect(wet(s,ship)).toBe(true);
  ship.x=75.5;ship.y=60.5;unit(s,'scout',34,55).stance='hold';updateVisibility(s);command(s,{type:'order',ids:[ship.id],order:{kind:'attack',target:deep.id},player:0});step(s,20,false);
  expect(ship.order.kind).toBe('idle');expect(deep.hp).toBe(deep.maxHp);
 });
 it('give flagships their siege role',()=>{
  const s=strait(),ship=unit(s,'flagship',70,60),house=spawn(s,'building','house',1,{x:54,y:50}),man=unit(s,'swordsman',55,60,1);
  expect(attackDamage(s,ship,house)).toBeGreaterThan(attackDamage(s,ship,man)*2);
 });
 it('never let ships occupy a fallen capital',()=>{
  const s=strait(),cap=s.entities[s.players[1].capital];cap.x=81;cap.y=60;cap.hp=0;unit(s,'warBoat',78,61);
  step(s,20*35,false);expect(s.players[1].alive).toBe(true);
 });
});

describe('saves and maps',()=>{
 it('reject ships on land, docks away from water and false cargo',()=>{
  const s=strait(),dock=dockAt(s),boat=unit(s,'transport',62,44),man=unit(s,'spearman',50,44);
  decodeSave(encodeSave(s));
  const broken=(change:(c:GameState)=>void)=>{const c=structuredClone(s);change(c);return()=>decodeSave(encodeSave(c));};
  expect(broken(c=>{c.entities[boat.id].x=40.5;})).toThrow('terrain');
  expect(broken(c=>{c.entities[dock.id].x=40;})).toThrow('terrain');
  expect(broken(c=>{c.entities[man.id].x=65.5;})).toThrow('terrain');
  expect(broken(c=>{c.entities[boat.id].garrison=[man.id];})).toThrow('cargo');
  expect(broken(c=>{c.entities[boat.id].order={kind:'gather',target:dock.id};})).toThrow('ship');
 });
 it.each(['coast','drylands','highlands','riverlands'] as const)('stock %s with reachable fish in open water, the same way every time',mapType=>{
  const make=()=>createGame({seed:77,difficulty:'normal',opponents:3,faction:'humans',mapType,worldGeneration:2});
  const s=make(),fish=Object.values(s.entities).filter(isFish),{body,area}=waterOf(s.terrain,s.size);
  expect(fish.length).toBeGreaterThan(5);
  expect(fish.every(f=>area[body[f.y*s.size+f.x]]>=60)).toBe(true);
  expect(Object.values(make().entities).filter(isFish).map(f=>[f.x,f.y])).toEqual(fish.map(f=>[f.x,f.y]));
  decodeSave(encodeSave(s));
 });
 it('leaves moats too narrow to sail without fish',()=>{expect(Object.values(createGame({seed:77,difficulty:'normal',opponents:1,faction:'humans',mapType:'ruins',worldGeneration:2}).entities).some(isFish)).toBe(false);});
 it('leaves dry maps without fish',()=>{expect(fishingGrounds(Array(96*96).fill(0),96,5,[{x:20,y:20}])).toEqual([]);});
 it('names the fighting ships of each tribe',()=>{expect(new Set(tribeIds.map(f=>unitName('warBoat',{faction:f}))).size).toBe(6);});
});

it('rivals on an island build a dock, fish and launch warships',()=>{
 const s=createGame({seed:41,difficulty:'hard',opponents:1,faction:'yakka',mapType:'coast',worldGeneration:2});
 const rich=()=>{for(const p of s.players)for(const r of ['food','wood','stone','gold'] as const)p.resources[r]=Math.max(p.resources[r],900);};
 let fished=false,warships=0;
 for(let i=0;i<400&&!(fished&&warships);i++){
  rich();step(s,40);const mine=Object.values(s.entities).filter(e=>e.owner===1);
  fished||=mine.some(e=>e.type==='fishingBoat'&&!!e.carry);warships=mine.filter(e=>e.type==='warBoat').length;
 }
 expect(fished).toBe(true);expect(warships).toBeGreaterThan(0);
 decodeSave(encodeSave(s));
},120000);
