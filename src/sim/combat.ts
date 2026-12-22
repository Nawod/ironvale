import {actors} from './roster';
import {forgedWeapon} from './arsenal';
import {active} from './gifts';
import {TERRAIN} from './terrain';
import {naval,waterOf} from './naval';
import {cargoRoom,firingPoint} from './shipping';
import {airborne,buildingStats,canAttack,flightHeight,unitStats} from './factions';
import type {Entity,GameState} from './types';
import {distance,military} from './types';
import {allied,hostile,allianceKey} from './teams';
import {BUILDINGS,UNITS} from './definitions';
import {adjacentDistance,approach,travel,garrisonExit} from './navigation';
import {seen} from './visibility';
import {assign,event} from './economy';
import {assignZombie,isZombie,zombieNight} from './zombies';
import {attackRange,clearAttackLine,counterPreference} from './combat-tactics';
function combatOrder(e:Entity,order:Entity['order']):void{if(isZombie(e))assignZombie(e,order);else assign(e,order);}
export function attackDamage(s:GameState,a:Entity,b:Entity):number{
 if(!canAttack(a,b))return 0;
 const p=s.players[a.owner];let damage=a.kind==='building'?(buildingStats(a.type as keyof typeof BUILDINGS,p).damage??0)+a.garrison.length*3:unitStats(a.type as keyof typeof UNITS,p).damage;
 if(isZombie(a)&&a.maxHp>200&&b.kind==='building')damage*=4;
 damage+=(p?.weapons??0)*3;
 if(['spearman','pikeman'].includes(a.type)&&['cavalry','heavyCavalry','scout','warElephant','mountainOx','moonStag','veilPanther'].includes(b.type))damage*=2.8;
 if(['cavalry','heavyCavalry'].includes(a.type)&&['archer','crossbowman','musketeer','rifleman'].includes(b.type))damage*=1.6;
 if(['archer','crossbowman','musketeer','rifleman'].includes(a.type)&&['spearman','pikeman'].includes(b.type))damage*=1.5;
 if(a.type==='warElephant'&&['spearman','pikeman'].includes(b.type))damage*=.7;
 if(a.type==='champion'&&['spearman','pikeman','swordsman'].includes(b.type))damage*=1.25;
 if(a.type==='ram'||a.type==='trebuchet'||a.type==='cannon')damage*=b.kind==='building'?3:.2;
 if(a.type==='flagship'&&b.kind==='building')damage*=2.5;
 if(a.type==='tideBallista'&&naval(b))damage*=1.5;
 if(a.type==='thornStalker'&&s.terrain[Math.floor(a.y)*s.size+Math.floor(a.x)]===TERRAIN.woodland)damage*=1.6;
 if(a.type==='boulderHurler'&&b.kind==='building')damage*=2;
 if(b.type==='coilGuard'&&(a.kind==='building'||UNITS[a.type as keyof typeof UNITS].range>2))damage*=.6;
 const forged=p&&forgedWeapon(p);
 if(a.type==='veilPanther'&&(isZombie(b)||['archer','crossbowman'].includes(b.type)))damage*=2;
 if(a.type==='mountainOx'&&b.kind==='building')damage*=3;
 if(a.type==='sunEngine'&&b.kind==='building')damage*=2;
 if(a.type==='tideBallista'&&(['warElephant','cavalry','scout','heavyCavalry','mountainOx','moonStag','veilPanther','riverCobra'].includes(b.type)||airborne(b)))damage*=2;
 if(forged&&b.kind==='unit'){
  if(p.faction==='deva'&&a.type==='archer'&&(airborne(b)||isZombie(b)))damage+=5;
  if(p.faction==='giants'&&a.type==='champion'&&['ram','trebuchet','cannon','sunEngine','tideBallista'].includes(b.type))damage+=12;
  if(p.faction==='humans'&&a.type==='spearman'&&UNITS[b.type as keyof typeof UNITS].range>2)damage+=6;
 }
 const gift=active(p,s.tick);
 if(a.kind==='unit'&&gift==='raksha')damage*=1.35;
 if(a.kind==='unit'&&gift==='giants'&&b.kind==='building')damage*=2;
 if(b.kind==='unit'&&b.type!=='villager'&&active(s.players[b.owner],s.tick)==='yakka')damage*=.6;
 let pierce=a.type==='sunEngine'?Infinity:a.type==='angampora'?4:0;
 switch(p?.faction){
  case 'yakka':
   if(a.type==='spearman'&&zombieNight(s))damage*=1.25;
   if((a.type==='champion'||a.type==='spearman')&&isZombie(b))damage*=2;
   break;
  case 'raksha': if(a.type==='swordsman')pierce=3;break;
  case 'giants': if(a.type==='champion'&&b.kind==='building')damage*=2;break;
  case 'deva': if(a.type==='archer'&&s.terrain[Math.floor(a.y)*s.size+Math.floor(a.x)]===TERRAIN.woodland)damage*=1.25;break;
  case 'naga':
   if(a.type==='pikeman'){
    if(forged)pierce=5;
    water:for(let y=Math.max(0,Math.floor(a.y)-2);y<=Math.min(s.size-1,Math.floor(a.y)+2);y++)
     for(let x=Math.max(0,Math.floor(a.x)-2);x<=Math.min(s.size-1,Math.floor(a.x)+2);x++){
      const t=s.terrain[y*s.size+x];
      if(t===TERRAIN.water||t===TERRAIN.ford||t===TERRAIN.bridge){damage*=1.4;break water;}
     }
   }
 }
 const armor=b.kind==='unit'?unitStats(b.type as keyof typeof UNITS,s.players[b.owner]).armor+(s.players[b.owner]?.armor??0)*2:2;
 return Math.max(1,damage-Math.max(0,armor-pierce));
}
function kill(s:GameState,e:Entity):void{
 if(e.type==='transport'){for(const id of e.garrison)delete s.entities[id];e.garrison=[];}
 const exit=e.garrison.length?garrisonExit(s,e):undefined;
 // A destroyed enclosure opens its own dry footprint. If its perimeter was
 // sealed, survivors emerge there instead of skipping the surrounding siege.
 for(const id of e.garrison){const unit=s.entities[id];if(unit){unit.garrisoned=undefined;unit.x=exit?.x??e.x;unit.y=exit?.y??e.y;assign(unit,{kind:'idle'});}}e.garrison=[];e.queue=[];
 if(e.type==='capital'&&s.players[e.owner]?.capital===e.id){e.hp=0;event(s,e.owner,'Your capital has fallen. Clear the occupiers and rebuild!','attack',e);}
 else delete s.entities[e.id];
}
export function updateCombat(s:GameState,dt:number,grids:Uint8Array[]):void{
 const entities=actors(s),buckets=new Map<string,Entity[]>();
 for(const e of entities)if((e.owner>=0||isZombie(e))&&e.hp>0&&!e.garrisoned){const key=`${Math.floor(e.x/8)},${Math.floor(e.y/8)}`;const b=buckets.get(key)??[];b.push(e);buckets.set(key,b);}
 const nearby=(e:Entity,r:number):Entity[]=>{const out:Entity[]=[];for(let y=Math.floor((e.y-r)/8);y<=Math.floor((e.y+r)/8);y++)for(let x=Math.floor((e.x-r)/8);x<=Math.floor((e.x+r)/8);x++)out.push(...(buckets.get(`${x},${y}`)??[]));return out;};
 for(const e of entities){
  const zombie=isZombie(e),grid=grids[e.owner<0?s.players.length:e.owner];
  if(!s.entities[e.id]||e.owner<0&&!zombie||zombie&&(!s.config.zombies||!zombieNight(s))||e.hp<=0||e.garrisoned||e.kind==='building'&&e.progress<1)continue;
  e.cooldown=Math.max(0,e.cooldown-dt);
  const def=e.kind==='unit'?UNITS[e.type as keyof typeof UNITS]:BUILDINGS[e.type as keyof typeof BUILDINGS];
  const order=e.order;let target=order.kind==='attack'&&order.target?s.entities[order.target]:undefined;
  if(target&&(target.hp<=0||!canAttack(e,target)||!hostile(s,e.owner,target.owner)||target.garrisoned||!zombie&&!seen(s,e.owner,target))){target=undefined;combatOrder(e,{kind:'idle'});}
  const auto=!zombie&&(e.kind==='building'?!!(def as typeof BUILDINGS.capital).damage:e.type!=='villager'&&(def as typeof UNITS.scout).damage>0&&!['move','garrison'].includes(order.kind));
  if(!target&&auto){const fixed=e.kind==='building'||e.stance==='hold',r=fixed?attackRange(s,e).max:Math.max(6,attackRange(s,e).max);let best=Infinity;for(const t of nearby(e,r)){if(!canAttack(e,t)||!hostile(s,e.owner,t.owner)||t.hp<=0||t.garrisoned||!s.entities[t.id]||!seen(s,e.owner,t))continue;const d=adjacentDistance(e,t),reach=fixed||naval(e)!==naval(t)?attackRange(s,e,t).max:Math.max(6,attackRange(s,e,t).max);if(d>reach||e.stance==='defensive'&&e.home&&distance(t,e.home)>7)continue;const score=(t.kind==='unit'?0:3)+d-counterPreference(e,t);if(score<best){best=score;target=t;}}}
  let spot:{x:number;y:number}|undefined;
  if(target&&e.kind==='unit'&&e.stance!=='hold'&&(naval(e)||naval(target))){
   const range=attackRange(s,e,target).max;
   if(adjacentDistance(e,target)>range||!clearAttackLine(s,e,target)){spot=firingPoint(s,e,target,range,naval(e)?waterOf(s.terrain,s.size).grid:grid);if(!spot)target=undefined;}
  }
  if(target){const range=attackRange(s,e,target).max;if(adjacentDistance(e,target)<=range&&clearAttackLine(s,e,target)){if(e.cooldown<=0){const damage=attackDamage(s,e,target),player=s.players[e.owner];
    const drain=e.type==='riverCobra'?9:e.type==='spearman'&&player?.faction==='yakka'&&player.weapons>0?4:0;
    if(drain&&target.kind==='unit')e.hp=Math.min(e.maxHp,e.hp+Math.min(drain,damage,target.hp));
    if(e.type==='moonStag'){
     const injured=nearby(e,4).filter(u=>u!==e&&u.kind==='unit'&&u.hp>0&&u.hp<u.maxHp&&allied(s,e.owner,u.owner)&&distance(e,u)<=4);
     injured.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id);
     for(const u of injured.slice(0,3))u.hp=Math.min(u.maxHp,u.hp+6);
    }
    target.hp-=damage;if(target.kind==='building')target.lastDamagedTick=s.tick;e.attackFx={x:target.x,y:target.y,tick:s.tick,...(flightHeight(target)?{height:flightHeight(target)}:{})};e.cooldown=e.type==='trebuchet'?3:e.type==='cannon'?3.5:['musketeer','rifleman'].includes(e.type)?2:e.type==='ram'?2:1.15;
    if(e.type==='sunEngine'||e.type==='tideBallista')e.cooldown=2.4;
    if(e.type==='boulderHurler')e.cooldown=2.6;
    if(e.type==='flagship')e.cooldown=3;
    if(e.type==='angampora')e.cooldown=.8;
    if(e.type==='maskDancer'&&target.kind==='unit')target.cooldown=Math.min(2,target.cooldown+.5);
    if(e.type==='chakraThrower'){
     const other=nearby(target,2).filter(u=>u.id!==target!.id&&u.kind==='unit'&&u.hp>0&&s.entities[u.id]&&hostile(s,e.owner,u.owner)&&seen(s,e.owner,u)&&canAttack(e,u)&&distance(target!,u)<=2)
      .sort((a,b)=>distance(target!,a)-distance(target!,b)||a.id-b.id)[0];
     if(other){other.hp-=attackDamage(s,e,other)*.5;if(other.hp<=0)kill(s,other);}
    }
    if(e.type==='swordsman'&&player?.faction==='raksha'&&player.weapons>0)e.cooldown/=1.2;
    if(e.type==='archer'&&active(s.players[e.owner],s.tick)==='deva')e.cooldown*=.5;
    const latest=[...s.events].reverse().find(v=>v.player===target!.owner&&v.kind==='attack');if(target.owner>=0&&(!latest||s.tick-latest.tick>200))event(s,target.owner,'Your empire is under attack.','attack',target);
    if(target.hp<=0)kill(s,target);
   }}else if(e.kind==='unit'&&e.stance!=='hold')travel(s,e,spot??(zombie||s.elevation&&range>2?approach(s,e,target,grid):target),dt,grid);continue;}
  if(e.kind!=='unit')continue;
  if(['move','attackMove','patrol'].includes(order.kind)&&order.point){
   if(travel(s,e,order.point,dt,grid)){if(order.kind==='patrol'&&order.origin){const p=order.point;order.point=order.origin;order.origin=p;e.path=[];e.pathGoal=undefined;}else combatOrder(e,{kind:'idle'});}
  }else if(order.kind==='garrison'&&order.target){if(airborne(e)){combatOrder(e,{kind:'idle'});continue;}const b=s.entities[order.target],boat=b?.type==='transport',room=!b?0:boat?cargoRoom(b):(BUILDINGS[b.type as keyof typeof BUILDINGS]?.slots??0)-b.garrison.length;if(!b||b.owner!==e.owner||room<=0){combatOrder(e,{kind:'idle'});continue;}if(adjacentDistance(e,b)<(boat?2:1.7)){b.garrison.push(e.id);e.garrisoned=b.id;combatOrder(e,{kind:'idle'});}else travel(s,e,boat?b.order.point??b:{x:b.x-1,y:b.y+1},dt,grid);}
  else if(order.kind==='attack')combatOrder(e,{kind:'idle'});
 }
}
export function updateConquest(s:GameState,dt:number):void{
 for(const p of s.players){
  if(!p.alive)continue;const cap=s.entities[p.capital];if(!cap||cap.hp>0)continue;
  const nearby=actors(s).filter(e=>military(e)&&!airborne(e)&&!naval(e)&&!e.garrisoned&&e.hp>0&&distance(e,{x:cap.x+1.5,y:cap.y+1.5})<6);
  const factions=[...new Set(nearby.map(e=>e.owner))],attackers=factions.filter(id=>hostile(s,id,p.id)&&s.players[id]?.alive);
  if(cap.occupation&&!attackers.includes(cap.occupation.owner))cap.occupation=undefined;
  if(!cap.occupation&&attackers.length&&attackers.every(id=>allied(s,id,attackers[0])))cap.occupation={owner:attackers[0],progress:0};
  if(!cap.occupation||factions.some(id=>!allied(s,id,cap.occupation!.owner)))continue;
  cap.occupation.progress+=dt;if(cap.occupation.progress<30-1e-8)continue;
  const conqueror=cap.occupation.owner;p.alive=false;
  for(const e of Object.values(s.entities))if(e.owner===p.id){
   if(e.kind==='unit'&&e.type!=='villager'){delete s.entities[e.id];continue;}
   const health=Math.max(0,Math.min(1,e.hp/e.maxHp));e.owner=conqueror;
   const maxHp=e.kind==='building'?(e.wallTier===3?1400:buildingStats(e.type as keyof typeof BUILDINGS,s.players[conqueror]).hp):unitStats(e.type as keyof typeof UNITS,s.players[conqueror]).hp;e.maxHp=maxHp;e.hp=maxHp*health;e.rally=undefined;e.queue=[];e.garrison=[];e.garrisoned=undefined;e.taskQueue=undefined;assign(e,{kind:'idle'});
  }
  cap.type='outpost';cap.hp=buildingStats('outpost',s.players[conqueror]).hp;cap.maxHp=cap.hp;cap.progress=1;cap.occupation=undefined;
  event(s,-1,`${s.players[conqueror].name} conquered ${p.name}.`,'capture',cap);
  const alive=s.players.filter(v=>v.alive);if(new Set(alive.map(allianceKey)).size===1){s.winner=alive[0].id;event(s,-1,alive[0].team===undefined?`${alive[0].name} controls Kingdom Lanka.`:`Team ${alive[0].team+1} controls Kingdom Lanka.`,'capture');return;}
 }
}
