import {isTribe,TRIBES,airborne,buildingStats,factionUnitTypes,unitStats} from './factions';
import type { BuildingType, Difficulty, Entity, GameState, Resource, UnitType } from './types';
import { distance, military } from './types';
import { BUILDINGS, AGE_COSTS, UNITS } from './definitions';
import { applyCommand, affordable } from './economy';
import { capacity,population,seen } from './visibility';
import { canPlace, navigationGrids, pathfind, approach, adjacentDistance } from './navigation';
import { random } from './world';
import {hostile} from './teams';
import {harvestedResource} from './nature';
import {harborBody,isFish,naval,warship} from './naval';
import {bodyOf} from './shipping';
import {PACES,armyWanted,temper,waveSize,workersWanted} from './ai-pace';
/** `skill` lets a test seat play at another difficulty than the match. */
export function updateAI(s:GameState,includeHuman=false,skill?:(player:number)=>Difficulty):void{
 for(const p of s.players){
  if(!p.alive||p.controller==='human'&&!includeHuman||s.tick<p.ai.nextThink)continue;
  const pace=PACES[skill?.(p.id)??s.config.difficulty];p.ai.nextThink=s.tick+pace.think;
  const all=Object.values(s.entities),own=all.filter(e=>e.owner===p.id),cap=s.entities[p.capital];if(!cap)continue;
  const workers=own.filter(e=>e.type==='villager'),army=own.filter(e=>military(e)&&!naval(e)&&e.type!=='scout'&&!e.garrisoned),scouts=own.filter(e=>e.type==='scout');
  const buildings=own.filter(e=>e.kind==='building'),idle=workers.filter(e=>e.order.kind==='idle'&&!e.taskQueue?.length),ready=(t:string)=>buildings.some(e=>e.type===t&&e.progress===1&&e.hp>0),count=(t:string)=>buildings.filter(e=>e.type===t).length;
  const submit=(c:any)=>applyCommand(s,{...c,player:p.id});
  // A person tends one thing at a time; whatever is left waits for the next look.
  let attention=pace.actions;
  const manage=(c:any):string|null=>{if(attention<=0)return 'Busy.';const error=submit(c);if(error===null)attention--;return error;};
  if(cap.hp<=0){submit({type:'rebuild',workers:workers.slice(0,3).map(e=>e.id)});continue;}
  const build=(type:BuildingType):boolean=>{
   if(attention<=0||type!=='house'&&s.tick<(p.ai.nextBuild??0)||!affordable(s,p.id,buildingStats(type,p).cost)||p.age<BUILDINGS[type].age)return false;
   const builder=idle[0]??workers.filter(e=>e.order.kind==='gather').sort((a,b)=>distance(a,cap)-distance(b,cap))[0];if(!builder)return false;
   for(let r=4;r<19;r+=2)for(let dx=-r;dx<=r;dx+=2)for(const dy of [-r,r]){const point={x:Math.floor(cap.x+dx),y:Math.floor(cap.y+dy)};if(canPlace(s,type,point)&&manage({type:'build',building:type,point,workers:[builder.id]})===null){if(type!=='house')p.ai.nextBuild=s.tick+pace.buildGap;return true;}}return false;
  };
  if(population(s,p.id)>=capacity(s,p.id)-3&&!buildings.some(e=>e.type==='house'&&e.progress<1)&&capacity(s,p.id)<100)build('house');
  const unfinished=buildings.find(e=>e.progress<1&&e.hp>0&&!workers.some(w=>w.order.target===e.id&&w.order.kind==='build'));
  if(unfinished&&idle[0])manage({type:'order',ids:[idle[0].id],order:{kind:'build',target:unfinished.id}});
  if(!count('storage'))build('storage');else if(!count('barracks'))build('barracks');
  if(workers.length>=9&&count('farm')<Math.min(7,Math.floor(workers.length/3))&&!buildings.some(e=>e.type==='farm'&&e.progress<1))build('farm');
  if(cap.queue.length<1&&!scouts.length)manage({type:'recruit',building:cap.id,unit:'scout'});
  else if(cap.queue.length<1&&workers.length<workersWanted(pace,s.tick))manage({type:'recruit',building:cap.id,unit:'villager'});
  const gathering=workers.filter(w=>w.order.kind==='gather'),onResource=(w:Entity):Resource|undefined=>{const t=w.order.target?s.entities[w.order.target]:undefined;return t?harvestedResource(t):undefined;};
  for(const worker of workers.filter(w=>w.order.kind==='idle'&&!w.taskQueue?.length)){
   const priorities:Resource[]=['food','wood','gold','stone'];const weights={food:.47,wood:.30,gold:p.age===1?.13:.16,stone:.10};
   priorities.sort((a,b)=>gathering.filter(w=>onResource(w)===a).length/weights[a]-gathering.filter(w=>onResource(w)===b).length/weights[b]);
   for(const r of priorities){const choices=all.filter(e=>e.amount>0&&seen(s,p.id,e)&&!isFish(e)&&harvestedResource(e)===r&&(e.kind==='resource'||e.type==='farm'&&e.owner===p.id&&e.progress===1)).sort((a,b)=>distance(worker,a)+workers.filter(w=>w.order.target===a.id).length*4-(distance(worker,b)+workers.filter(w=>w.order.target===b.id).length*4));
    if(choices[0]&&manage({type:'order',ids:[worker.id],order:{kind:'gather',target:choices[0].id}})===null){gathering.push(worker);break;}
   }
  }
  if(p.age===2){for(const type of ['smithy','market','range','stable','tower']as BuildingType[])if(!count(type)){build(type);break;}}
  if(p.age>=2&&isTribe(p.faction)&&!count('monument')&&count('smithy'))build('monument');
  if(p.age===3){if(!count('workshop'))build('workshop');else if(!count('fortress'))build('fortress');}
  if(p.age<3&&cap.queue.length===0&&s.tick>=pace.age[p.age-1])manage({type:'research',building:cap.id,research:'age'});
  const ageReserved=p.age<3&&s.tick>=pace.age[p.age-1]&&!cap.queue.some(q=>q.kind==='age')&&workers.length>=15;
  let recruits=buildings.reduce((n,b)=>n+b.queue.filter(q=>q.kind==='unit'&&q.unit!=='villager'&&q.unit!=='scout'&&b.type!=='dock').length,0);
  for(const b of buildings){if(b.queue.length||b.progress<1||b.hp<=0||b.type==='dock')continue;
   if(b.type==='smithy'){if(p.weapons+p.armor<s.tick/pace.techGap-1)manage({type:'research',building:b.id,research:p.weapons<=p.armor?'weapons':'armor'});continue;}
   const trains=factionUnitTypes(p,b.type as keyof typeof BUILDINGS).filter(u=>u!=='villager'&&u!=='scout'&&UNITS[u].age<=p.age);if(!trains?.length||army.length+recruits>=armyWanted(pace,s.tick))continue;
   if(ageReserved&&p.resources.food<(AGE_COSTS[p.age].food??0)+100)continue;
   const signature=isTribe(p.faction)?TRIBES[p.faction].weapon:undefined;
   const preferred=signature&&trains.includes(signature)&&army.filter(e=>e.type===signature).length<Math.ceil((army.length+1)*.35);
   const unit:UnitType=preferred&&affordable(s,p.id,unitStats(signature,p).cost)?signature:b.type==='workshop'&&!p.faction?(army.filter(e=>e.type==='ram').length<3?'ram':'trebuchet'):trains[Math.floor(random(s)*trains.length)];if(manage({type:'recruit',building:b.id,unit})===null)recruits++;
  }
  if(ready('market')){for(const r of ['gold','stone']as Resource[])if(p.resources[r]<100){const sell=p.resources.wood>600?'wood':p.resources.food>700?'food':undefined;if(sell)submit({type:'trade',sell,buy:r});}}
  // A scout whose goal turned out to be out of reach picks another one.
  for(const scout of scouts)if(scout.order.kind==='idle'||scout.order.kind==='move'&&!scout.path.length){
   for(let tries=0;tries<12;tries++){const point={x:5+Math.floor(random(s)*(s.size-10)),y:5+Math.floor(random(s)*(s.size-10))};if(!s.explored[p.id][point.y*s.size+point.x]||tries===11){submit({type:'order',ids:[scout.id],order:{kind:'move',point}});break;}}
  }
  // Harbors: fishing first, then a small patrol that answers ships and strikes docks.
  const shoals=all.filter(e=>isFish(e)&&e.amount>0&&seen(s,p.id,e)),boats=own.filter(naval),fleet=boats.filter(warship),dock=buildings.find(e=>e.type==='dock'&&e.progress===1&&e.hp>0);
  if(!count('dock')&&attention>0&&s.tick>=(p.ai.nextBuild??0)&&workers.length>=9&&count('barracks')&&affordable(s,p.id,buildingStats('dock',p).cost)){
   const waters=new Set([...shoals,...Object.values(s.intel[p.id]).filter(isFish)].map(e=>bodyOf(s,e)));
   if(waters.size){
    const sites:{x:number;y:number}[]=[],n=BUILDINGS.dock.size;
    for(let y=cap.y-30;y<=cap.y+30;y++)for(let x=cap.x-30;x<=cap.x+30;x++)if(x>1&&y>1&&x<s.size-n-1&&y<s.size-n-1&&s.visible[p.id][y*s.size+x]&&s.visible[p.id][(y+n-1)*s.size+x+n-1]&&waters.has(harborBody(s.terrain,s.size,x,y,n)))sites.push({x,y});
    const builder=workers.filter(e=>['idle','gather'].includes(e.order.kind))[0];
    if(builder)for(const point of sites.sort((a,b)=>distance(a,cap)-distance(b,cap)).slice(0,40))if(canPlace(s,'dock',point)&&manage({type:'build',building:'dock',point,workers:[builder.id]})===null){p.ai.nextBuild=s.tick+pace.buildGap;break;}
   }
  }
  if(dock){
   const fishers=boats.filter(e=>e.type==='fishingBoat');
   if(!dock.queue.length){
    const wanted:UnitType|undefined=fishers.length<4&&shoals.length?'fishingBoat':p.age>=2&&fleet.length<(s.config.difficulty==='easy'?2:4)&&!ageReserved?(p.age===3&&fleet.length>=2&&!fleet.some(e=>e.type==='flagship')?'flagship':'warBoat'):undefined;
    if(wanted)manage({type:'recruit',building:dock.id,unit:wanted});
   }
   for(const e of fishers)if(e.order.kind==='idle'&&!e.carry){const fish=shoals.filter(f=>bodyOf(s,f)===bodyOf(s,e)).sort((a,b)=>distance(a,e)-distance(b,e))[0];if(fish)submit({type:'order',ids:[e.id],order:{kind:'gather',target:fish.id}});}
   const foes=all.filter(e=>hostile(s,p.id,e.owner)&&e.hp>0&&seen(s,p.id,e)&&(naval(e)&&!e.garrisoned||e.type==='dock')),free=fleet.filter(e=>e.order.kind==='idle');
   if(free.length&&foes.length){const goal=foes.sort((a,b)=>distance(a,dock)-distance(b,dock)||a.id-b.id)[0];submit({type:'order',ids:free.map(e=>e.id),order:{kind:'attackMove',point:{x:goal.x,y:goal.y}}});}
   else if(free.length>=3)for(let tries=0;tries<8;tries++){const point={x:4+Math.floor(random(s)*(s.size-8)),y:4+Math.floor(random(s)*(s.size-8))};if(bodyOf(s,point)===bodyOf(s,free[0])){submit({type:'order',ids:free.map(e=>e.id),order:{kind:'attackMove',point}});break;}}
  }
  const threats=all.filter(e=>military(e)&&!naval(e)&&e.type!=='scout'&&hostile(s,p.id,e.owner)&&seen(s,p.id,e)&&distance(e,cap)<18);
  if(p.age>=2&&isTribe(p.faction)&&s.tick>=(p.giftReady??0)){
   const fighting=army.some(e=>e.attackFx&&s.tick-e.attackFx.tick<60);
   const needed=p.faction==='humans'?buildings.some(b=>b.queue[0]?.kind==='unit'):
    p.faction==='naga'?army.some(e=>e.hp<e.maxHp*.7):
    p.faction==='giants'?army.some(e=>e.order.kind==='attack'&&s.entities[e.order.target!]?.kind==='building'&&distance(e,s.entities[e.order.target!])<7):
    p.faction==='deva'?army.some(e=>e.type==='archer'&&e.attackFx&&s.tick-e.attackFx.tick<60):fighting;
   if(needed)submit({type:'gift'});
  }
  if(threats.length){
   threats.sort((a,b)=>distance(a,cap)-distance(b,cap)||a.id-b.id);
   // Troops away on a raid come back only when the capital itself is in danger.
   const away=cap.hp>cap.maxHp*.5?p.ai.party:undefined,guard=army.filter(e=>!away?.includes(e.id));
   if(guard.length)submit({type:'order',ids:guard.map(e=>e.id),order:{kind:'attackMove',point:{x:threats[0].x,y:threats[0].y}}});for(const w of workers.slice(0,2))if(cap.hp<cap.maxHp*.75)submit({type:'order',ids:[w.id],order:{kind:'repair',target:cap.id}});continue;}
  const standing=army;
  const known=Object.values(s.intel[p.id]).filter(e=>e.type==='capital'&&hostile(s,p.id,e.owner)&&s.players[e.owner]?.alive).sort((a,b)=>distance(cap,a)-distance(cap,b));
  const target=known.find(e=>e.id===p.ai.target)??known[0];if(!target||!standing.length)continue;
  const live=s.entities[target.id],fallen=live&&seen(s,p.id,live)&&live.hp<=0,mood=temper(s.config.seed,p.id);
  const near=standing.filter(e=>distance(e,target)<16),size=waveSize(pace,p.ai.waves??0),established=p.ai.target===target.id&&!p.ai.party&&p.ai.nextWave===undefined;
  // Attacks come in waves. Soldiers already at the gates, or a city ready to be
  // taken, are an opening nobody would walk away from.
  const opening=established||fallen||near.length>=Math.min(8,size)&&near.length*2>standing.length;
  if(!p.ai.party){
   if(!opening&&(s.tick<(p.ai.nextWave??pace.firstWave*mood)||standing.length<size))continue;
   const band=opening?standing:[...standing].sort((a,b)=>distance(b,cap)-distance(a,cap)||a.id-b.id).slice(0,size);
   p.ai.target=target.id;p.ai.party=band.map(e=>e.id);p.ai.partySize=band.length;p.ai.partySince=s.tick;
  }
  const troops=standing.filter(e=>p.ai.party!.includes(e.id));
  const beaten=troops.length<Math.ceil((p.ai.partySize??1)*(1-pace.courage)),spent=s.tick-(p.ai.partySince??0)>pace.waveTime+distance(cap,target)*10;
  const winning=!!live&&seen(s,p.id,live)&&live.hp<live.maxHp*.3&&troops.length>0;
  if(p.ai.target!==target.id||!troops.length||!fallen&&!winning&&!established&&(beaten||spent)){
   if(troops.length){submit({type:'stance',ids:troops.map(e=>e.id),stance:'defensive'});submit({type:'order',ids:troops.map(e=>e.id),order:{kind:'move',point:{x:cap.x+1,y:cap.y+5}}});}
   p.ai.party=p.ai.partySize=p.ai.partySince=p.ai.target=undefined;p.ai.waves=(p.ai.waves??0)+1;p.ai.nextWave=s.tick+Math.round(pace.waveGap*mood);continue;
  }
  const point={x:target.x-1,y:target.y+1};
  if(fallen){
   // Keep a stable occupying guard; resetting its movement each think prevents arrival.
   const occupiers=troops.filter(e=>!airborne(e)),guards=occupiers.slice(0,3),grid=navigationGrids(s)[p.id];
   for(const e of guards){
    if(distance(e,{x:target.x+1.5,y:target.y+1.5})>=5&&!pathfind(s,e,point,p.id,grid).length){
     const current=e.order.target?s.entities[e.order.target]:undefined;
     if(e.order.kind==='attack'&&current&&current.hp>0&&['palisade','wall','gate'].includes(current.type)&&hostile(s,p.id,current.owner)&&seen(s,p.id,current)&&(adjacentDistance(e,current)<=unitStats(e.type as UnitType,p).range||pathfind(s,e,approach(s,e,current,grid),p.id,grid).length))continue;
     const breach=all.filter(t=>t.kind==='building'&&['palisade','wall','gate'].includes(t.type)&&t.hp>0&&hostile(s,p.id,t.owner)&&seen(s,p.id,t)).sort((a,b)=>distance(e,a)-distance(e,b)).find(t=>adjacentDistance(e,t)<=unitStats(e.type as UnitType,p).range||pathfind(s,e,approach(s,e,t,grid),p.id,grid).length);
     if(breach){submit({type:'stance',ids:[e.id],stance:'aggressive'});submit({type:'order',ids:[e.id],order:{kind:'attack',target:breach.id}});}
     continue;
    }
    if(e.stance!=='hold'||e.order.kind!=='move'&&distance(e,{x:target.x+1.5,y:target.y+1.5})>=5){submit({type:'stance',ids:[e.id],stance:'hold'});submit({type:'order',ids:[e.id],order:{kind:'move',point}});}
   }
   const screen=troops.filter(e=>!guards.includes(e)).filter(e=>e.order.kind==='idle'&&distance(e,target)>7);if(screen.length)submit({type:'order',ids:screen.map(e=>e.id),order:{kind:'attackMove',point}});
   continue;
  }
  if(live&&seen(s,p.id,live)&&live.hp>0){
   // A small screen fights defenders while the main force finishes the capital.
   const assault=troops.filter(e=>e.type==='ram'||e.type==='trebuchet'||e.type==='cannon'||troops.indexOf(e)<Math.max(1,Math.ceil(troops.length*.75))),grid=navigationGrids(s)[p.id];
   for(const e of assault){
    const current=e.order.target?s.entities[e.order.target]:undefined;
    if(e.stance==='hold')submit({type:'stance',ids:[e.id],stance:'aggressive'});
    if(e.order.kind==='attack'&&current&&current.hp>0&&seen(s,p.id,current)&&hostile(s,p.id,current.owner)&&(current.id===live.id||['palisade','wall','gate'].includes(current.type))&&(adjacentDistance(e,current)<=unitStats(e.type as UnitType,p).range||pathfind(s,e,approach(s,e,current,grid),p.id,grid).length))continue;
    let objective=live;
    if(adjacentDistance(e,live)>unitStats(e.type as UnitType,p).range&&!pathfind(s,e,approach(s,e,live,grid),p.id,grid).length){
     const breach=all.filter(t=>t.kind==='building'&&['palisade','wall','gate'].includes(t.type)&&t.hp>0&&hostile(s,p.id,t.owner)&&seen(s,p.id,t)).sort((a,b)=>distance(e,a)-distance(e,b)).find(t=>adjacentDistance(e,t)<=unitStats(e.type as UnitType,p).range||pathfind(s,e,approach(s,e,t,grid),p.id,grid).length);
     if(breach)objective=breach;
    }
    if(submit({type:'order',ids:[e.id],order:{kind:'attack',target:objective.id}})===null)p.ai.raids++;
   }
   const screen=troops.filter(e=>!assault.includes(e)&&e.order.kind==='idle');if(screen.length)submit({type:'order',ids:screen.map(e=>e.id),order:{kind:'attackMove',point}});
  }else{
   const available=troops.filter(e=>e.order.kind==='idle');if(available.length){submit({type:'order',ids:available.map(e=>e.id),order:{kind:'attackMove',point}});p.ai.raids++;}
  }
 }
}
