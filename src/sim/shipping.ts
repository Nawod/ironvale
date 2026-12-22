import {actors} from './roster';
import type {Entity,GameState,Position} from './types';
import {distance} from './types';
import {CARGO_SLOTS,CATCH,harborBody,isFish,naval,waterOf} from './naval';
import {adjacentDistance,blockedGrid,bounds,buildingSize,travel} from './navigation';
import {airborne} from './factions';
import {FOOD_SOURCES} from './nature';
import {seen} from './visibility';
import {assign} from './tasks';
import {clearAttackLine} from './combat-tactics';

const tile=(s:GameState,p:Position):number=>Math.floor(p.y)*s.size+Math.floor(p.x);
export const bodyOf=(s:GameState,p:Position):number=>waterOf(s.terrain,s.size).body[tile(s,p)];
export const canBoard=(e:Entity):boolean=>e.kind==='unit'&&!naval(e)&&!airborne(e);

/** Dry, open tiles a boat can put people ashore on, nearest first. */
function landings(s:GameState,p:Position,grid:Uint8Array):Position[]{
 const out:Position[]=[],cx=Math.floor(p.x),cy=Math.floor(p.y);
 for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++){
  const at={x:x+.5,y:y+.5};if(bounds(s,at)&&!grid[y*s.size+x]&&distance(at,p)<=2.3)out.push(at);
 }
 return out.sort((a,b)=>distance(a,p)-distance(b,p));
}
/** Where a transport should wait for passengers: water beside open land. */
export function pickupPoint(s:GameState,boat:Entity,near:Position,grid=blockedGrid(s,boat.owner)):Position|undefined{
 const {body}=waterOf(s.terrain,s.size),mine=bodyOf(s,boat);let best:Position|undefined,score=Infinity;
 for(let y=1;y<s.size-1;y++)for(let x=1;x<s.size-1;x++){
  if(body[y*s.size+x]!==mine)continue;
  const at={x:x+.5,y:y+.5},value=distance(at,near)+distance(at,boat)*.25;
  if(value>=score||![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!grid[(y+dy)*s.size+x+dx]))continue;
  score=value;best=at;
 }
 return best;
}
export function unload(s:GameState,boat:Entity):string|null{
 if(!boat.garrison.length)return 'This transport is empty.';
 const spots=landings(s,boat,blockedGrid(s,boat.owner));
 if(!spots.length)return 'Sail beside open land to unload.';
 boat.garrison.forEach((id,i)=>{
  const e=s.entities[id];if(!e)return;const p=spots[i%spots.length];
  e.garrisoned=undefined;e.x=p.x;e.y=p.y;assign(e,{kind:'idle'});
 });
 boat.garrison=[];return null;
}
export const cargoRoom=(boat:Entity):number=>boat.type==='transport'?CARGO_SLOTS-boat.garrison.length:0;

/** New boats appear on the closest free water their dock touches. */
export function launchPoint(s:GameState,dock:Entity):Position|undefined{
 const n=buildingSize(dock),mine=harborBody(s.terrain,s.size,dock.x,dock.y,n),{body}=waterOf(s.terrain,s.size);if(!mine)return;
 const moored=actors(s).filter(e=>naval(e)&&e.hp>0&&Math.hypot(e.x-dock.x,e.y-dock.y)<14);
 const spots:Position[]=[];
 for(let y=Math.floor(dock.y)-5;y<dock.y+n+5;y++)for(let x=Math.floor(dock.x)-5;x<dock.x+n+5;x++){
  const at={x:x+.5,y:y+.5};if(bounds(s,at)&&body[y*s.size+x]===mine)spots.push(at);
 }
 // Clear of the pier and of other hulls when the harbor has room, crowded otherwise.
 const cost=(p:Position)=>{const gap=adjacentDistance(p,dock),near=moored.reduce((d,e)=>Math.min(d,Math.hypot(e.x-p.x,e.y-p.y)),2);return gap+(gap<1?2:0)+(2-near)*4;};
 return spots.map(p=>({p,c:cost(p)})).sort((a,b)=>a.c-b.c||a.p.y-b.p.y||a.p.x-b.p.x)[0]?.p;
}
/** Ships and troops fight across the shoreline, where the target's own tile can
 * never be entered. Keep a chosen spot while it still works, so paths settle. */
export function firingPoint(s:GameState,e:Entity,target:Entity,range:number,grid:Uint8Array):Position|undefined{
 const reach=Math.max(1,range-.4),works=(p:Position)=>adjacentDistance(p,target)<=reach&&!grid[tile(s,p)]&&clearAttackLine(s,{...e,x:p.x,y:p.y},target);
 if(e.pathGoal&&bounds(s,e.pathGoal)&&works(e.pathGoal))return e.pathGoal;
 const {body}=waterOf(s.terrain,s.size),mine=naval(e)?bodyOf(s,e):0,n=buildingSize(target),r=Math.ceil(reach),spots:Position[]=[];
 for(let y=Math.floor(target.y)-r;y<=target.y+n+r;y++)for(let x=Math.floor(target.x)-r;x<=target.x+n+r;x++){
  const at={x:x+.5,y:y+.5};if(bounds(s,at)&&!grid[y*s.size+x]&&(!mine||body[y*s.size+x]===mine)&&adjacentDistance(at,target)<=reach)spots.push(at);
 }
 return spots.sort((a,b)=>distance(a,e)-distance(b,e)||a.y-b.y||a.x-b.x).find(works);
}

function land(s:GameState,e:Entity,dt:number):void{
 const {grid,body}=waterOf(s.terrain,s.size),mine=bodyOf(s,e);
 let dock:Entity|undefined,berth:Position|undefined,best=Infinity;
 for(const b of actors(s)){
  if(b.type!=='dock'||b.owner!==e.owner||b.progress<1||b.hp<=0)continue;
  const n=buildingSize(b);
  for(let y=b.y-1;y<=b.y+n;y++)for(let x=b.x-1;x<=b.x+n;x++){
   const at={x:Math.floor(x)+.5,y:Math.floor(y)+.5};
   if(!bounds(s,at)||body[tile(s,at)]!==mine)continue;
   const d=distance(at,e);if(d<best){best=d;dock=b;berth=at;}
  }
 }
 if(!dock||!berth)return;
 if(adjacentDistance(e,dock)>=1.6){travel(s,e,berth,dt,grid);return;}
 if(e.carry)s.players[e.owner].resources[e.carry.resource]+=e.carry.amount;
 e.carry=undefined;e.order.returning=undefined;e.path=[];e.pathGoal=undefined;
}
export function updateFishing(s:GameState,e:Entity,dt:number):void{
 const o=e.order;
 if(o.kind==='idle'){if(e.carry)land(s,e,dt);return;}
 if(o.kind!=='gather')return;
 if(e.carry&&(o.returning||e.carry.amount>=CATCH-.001)){o.returning=true;land(s,e,dt);return;}
 const target=o.target?s.entities[o.target]:undefined;
 if(!target||!isFish(target)||target.amount<=0||bodyOf(s,target)!==bodyOf(s,e)){
  const next=Object.values(s.entities).filter(f=>isFish(f)&&f.amount>0&&seen(s,e.owner,f)&&bodyOf(s,f)===bodyOf(s,e)).sort((a,b)=>distance(a,e)-distance(b,e)||a.id-b.id)[0];
  assign(e,next?{kind:'gather',target:next.id}:{kind:'idle'});return;
 }
 if(distance(e,target)>1.4){travel(s,e,target,dt,waterOf(s.terrain,s.size).grid);return;}
 const n=Math.min(dt*FOOD_SOURCES.fish.gatherRate,target.amount,CATCH-(e.carry?.amount??0));
 target.amount-=n;e.carry={resource:'food',amount:(e.carry?.amount??0)+n};
}
