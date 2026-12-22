import {actors} from './roster';
import {airborne,canAttack} from './factions';
import {naval} from './naval';
import type {Entity,GameState,Position} from './types';
import {distance} from './types';
import {environmentFor} from './environment';
import {adjacentDistance,approach,bounds,pathfind,travel} from './navigation';
import {spawn} from './world';
import {assign} from './tasks';
import {event} from './economy';
import {maraWrecks,wreckside} from './wonders';

const NIGHTFALL=12000,DAY=28800;
/** Three bands leave the forest through the night, so a raid builds instead of landing at once. */
export const DEPARTURES=[600,4200,7800];
const HORDE={easy:[5,8],normal:[8,12],hard:[10,12]} as const;
/** Once a raider turns back it stays among the trees until most wounds have closed. */
const resting=(z:Entity)=>z.maxHp<=200&&!!z.home&&z.hp<z.maxHp*.7&&z.order.kind!=='attack'&&(z.order.kind==='idle'?distance(z,z.home)<3:z.order.kind==='move'&&!!z.order.point&&distance(z.order.point,z.home)<.1);

export const isZombie=(e:Entity):boolean=>e.kind==='unit'&&e.type==='zombie'&&e.owner===-2;
/** Generic unit assignments reset defensive home; undead retain their forest refuge. */
export function assignZombie(e:Entity,order:Entity['order']):void{const refuge=e.home??{x:e.x,y:e.y};assign(e,order);e.home=refuge;}
export function zombieNight(s:GameState):boolean{const hour=environmentFor(s).hour;return hour>=18||hour<6;}
const cityCenter=(e:Entity):Position=>({x:e.x+1.5,y:e.y+1.5});
/** A local hash keeps optional waves independent of the ordinary simulation RNG. */
function hash(seed:number,n:number):number{let v=Math.imul(seed^n,0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);return (v^(v>>>16))>>>0;}
function refill(s:GameState,cities:Entity[],zombies:Entity[],grid:Uint8Array,cycle:number):void{
 const trees=Object.values(s.entities).filter(e=>e.kind==='resource'&&e.type==='wood'&&e.amount>0);
 const [first,most]=HORDE[s.config.difficulty],desired=Math.min(most,first+Math.floor(cycle/2));let total=zombies.length;
 const nearestCity=(p:Position)=>cities.reduce((best,c)=>distance(p,cityCenter(c))<distance(p,cityCenter(best))?c:best,cities[0]);
 for(const city of cities){
  let count=zombies.filter(z=>nearestCity(z.home??z).id===city.id).length;if(count>=desired||total>=96)continue;
  // Only real tree clusters outside every city's safe radius are eligible.
  const candidates=trees.filter(t=>cities.every(c=>distance(t,cityCenter(c))>=17)&&nearestCity(t).id===city.id).sort((a,b)=>distance(a,city)-distance(b,city)||a.id-b.id).slice(0,80);
  const forests=candidates.filter(t=>trees.filter(v=>distance(v,t)<6).length>=3);
  for(let attempt=0;attempt<96&&count<desired&&total<96&&forests.length;attempt++){
   const n=hash(s.config.seed,cycle*997+city.id*131+attempt),tree=forests[n%forests.length],angle=(n%6283)/1000;
   const point={x:Math.floor(tree.x+Math.cos(angle)*2)+.5,y:Math.floor(tree.y+Math.sin(angle)*2)+.5};
   if(!bounds(s,point)||nearestCity(point).id!==city.id||grid[Math.floor(point.y)*s.size+Math.floor(point.x)]||cities.some(c=>distance(point,cityCenter(c))<16)||Object.values(s.entities).some(e=>e.hp>0&&distance(e,point)<.7))continue;
   const zombie=spawn(s,'unit','zombie',-2,point);if(count===0&&cycle>=1)zombie.hp=zombie.maxHp=360;
   zombie.home={...point};zombies.push(zombie);count++;total++;
  }
 }
}
/** The authoritative clock owns spawning, goals and dawn retreat, including reconnects. */
export function updateZombies(s:GameState,dt:number,grid:Uint8Array):void{
 if(!s.config.zombies)return;
 const zombies=actors(s).filter(e=>isZombie(e)&&e.hp>0),night=zombieNight(s);
 if(!night){
  for(const z of zombies){z.home??={x:z.x,y:z.y};if(distance(z,z.home)<3&&z.hp<z.maxHp)z.hp=Math.min(z.maxHp,z.hp+z.maxHp*.01*dt);if(z.order.kind!=='move'||!z.order.point||distance(z.order.point,z.home)>.1)assignZombie(z,{kind:'move',point:{...z.home}});if(travel(s,z,z.home,dt,grid))assignZombie(z,{kind:'idle'});}
  return;
 }
 const cities=s.players.filter(p=>p.alive).map(p=>s.entities[p.capital]).filter((e):e is Entity=>!!e);
 if(!cities.length)return;
 const cycle=Math.max(0,Math.floor((s.tick-NIGHTFALL)/DAY));
 if(s.zombieNight!==cycle){s.zombieNight=cycle;refill(s,cities,zombies,grid,cycle);}
 const into=s.tick-NIGHTFALL-cycle*DAY;
 const closest=new Map<number,Entity>(),cityOf=(z:Entity)=>{let c=closest.get(z.id);if(!c){c=cities.reduce((best,e)=>distance(z.home??z,cityCenter(e))<distance(z.home??z,cityCenter(best))?e:best,cities[0]);closest.set(z.id,c);}return c;};
 const leader=(z:Entity)=>zombies.find(o=>o.id%3===z.id%3&&cityOf(o)===cityOf(z))??z;
 // The forest falls quiet, then drums: each city hears about a band as it sets out.
 const leaving=DEPARTURES.indexOf(into);
 if(leaving>=0)for(const city of cities){const first=zombies.find(z=>z.id%3===leaving&&cityOf(z)===city&&!resting(z));if(first)event(s,city.owner,leaving?'Another Mara band leaves the forest.':'The Mara leave the forest.','attack',first);}
 const targets=actors(s).filter(e=>!airborne(e)&&!naval(e)&&e.owner>=0&&s.players[e.owner]?.alive&&e.hp>0&&!e.garrisoned&&(e.kind==='unit'||e.kind==='building'));
 const walls=targets.filter(e=>e.kind==='building'&&['palisade','wall','gate'].includes(e.type));
 const crowd=new Map<number,number>(),hunters=new Set<string>(),shots=targets.filter(t=>t.attackFx&&s.tick-t.attackFx.tick<40);
 for(const z of zombies)if(z.order.kind==='attack'&&z.order.target)crowd.set(z.order.target,(crowd.get(z.order.target)??0)+1);
 for(const t of targets)if(t.kind==='unit'&&t.order.kind==='attack'&&t.order.target)hunters.add(t.id+':'+t.order.target);
 for(const z of zombies){
  z.home??={x:z.x,y:z.y};const current=z.order.target?s.entities[z.order.target]:undefined,siege=z.maxHp>200;
  // Raiders lose heart when badly hurt, mend among the trees, then return. Brutes never do.
  if(!siege&&(z.hp<z.maxHp*.3||resting(z))){
   if(distance(z,z.home)<3){z.hp=Math.min(z.maxHp,z.hp+z.maxHp*.01*dt);if(z.order.kind!=='idle')assignZombie(z,{kind:'idle'});}
   else if(z.order.kind!=='move'||!z.order.point||distance(z.order.point,z.home)>.1)assignZombie(z,{kind:'move',point:{...z.home}});
   continue;
  }
  if((s.tick+z.id)%20!==0&&(z.order.kind!=='attack'||current&&canAttack(z,current)&&current.hp>0)&&z.order.kind!=='idle')continue;
  for(const t of shots)if(distance(t.attackFx!,z)<1.2)hunters.add(t.id+':'+z.id);
  // Bands share out their victims, answer whoever is striking them, and prefer the unarmed.
  const score=(t:Entity)=>adjacentDistance(z,t)+(t.kind==='unit'?t.type==='villager'?-1:0:siege?-8:3)+Math.max(0,(crowd.get(t.id)??0)-(z.order.target===t.id?1:0))*(t.kind==='unit'?1.6:.3)-(hunters.has(t.id+':'+z.id)?siege?4:9:0)-(z.order.target===t.id?1:0);
  const local=targets.filter(t=>adjacentDistance(z,t)<=(hunters.has(t.id+':'+z.id)?12:8)).map(t=>({t,n:score(t)})).sort((a,b)=>a.n-b.n||a.t.id-b.t.id).map(v=>v.t);
  const city=cityOf(z);
  if(!local.length&&into<DEPARTURES[z.id%3]){
   const lair=maraWrecks(s.terrain,s.size).filter(w=>distance(w,cityCenter(city))<60&&distance(w,z.home!)<38).sort((a,b)=>distance(a,z.home!)-distance(b,z.home!)||a.x-b.x)[0];
   const camp=lair?wreckside(s.terrain,s.size,lair).filter(p=>!grid[p.y*s.size+p.x])[z.id%3]??leader(z).home??z.home:leader(z).home??z.home;
   if(distance(z,camp)>2.5){if(z.order.kind!=='move'||!z.order.point||distance(z.order.point,camp)>.1)assignZombie(z,{kind:'move',point:{...camp}});}
   else if(z.order.kind!=='idle')assignZombie(z,{kind:'idle'});
   continue;
  }
  const folk=targets.filter(t=>t.owner===city.owner);
  // The second band stalks people working beyond the reach of soldiers.
  const lonely=!local.length&&!siege&&z.id%3===1?folk.filter(t=>t.type==='villager'&&!folk.some(g=>g.kind==='unit'&&g.type!=='villager'&&distance(g,t)<6)).sort((a,b)=>distance(z,a)-distance(z,b)||a.id-b.id)[0]:undefined;
  const objective=local[0]??lonely??(city.hp>0?city:folk.sort((a,b)=>distance(z,a)-distance(z,b)||a.id-b.id)[0]);
  if(!objective){assignZombie(z,{kind:'idle'});continue;}
  const reachable=(t:Entity)=>adjacentDistance(z,t)<=1.25||pathfind(s,z,approach(s,z,t,grid),-2,grid).length>0;
  let target=objective;
  if(!reachable(target)){
   const breach=walls.slice().sort((a,b)=>distance(z,a)-distance(z,b)||a.id-b.id).slice(0,24).find(reachable);
   if(breach)target=breach;
  }
  if(z.order.kind!=='attack'||z.order.target!==target.id){assignZombie(z,{kind:'attack',target:target.id});crowd.set(target.id,(crowd.get(target.id)??0)+1);}
 }
}
