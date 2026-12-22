import type {Entity,TribeId,UnitType} from './types';
import {canBuildOnTerrain,isWaterTerrain} from './terrain';

export type Ship='fishingBoat'|'transport'|'warBoat'|'flagship';
export const ships:readonly Ship[]=['fishingBoat','transport','warBoat','flagship'];
export const isShip=(type:string):type is Ship=>(ships as readonly string[]).includes(type);
export const naval=(e:Pick<Entity,'kind'|'type'>):boolean=>e.kind==='unit'&&isShip(e.type);
/** Working boats carry no weapons and never join the army. */
export const workboat=(e:Pick<Entity,'kind'|'type'>):boolean=>e.kind==='unit'&&(e.type==='fishingBoat'||e.type==='transport');
export const warship=(e:Pick<Entity,'kind'|'type'>):boolean=>e.kind==='unit'&&(e.type==='warBoat'||e.type==='flagship');
export const isFish=(e:Pick<Entity,'kind'|'type'>):boolean=>e.kind==='resource'&&e.type==='fish';
/** Things that only ever float: their tile must be water, never land. */
export const afloat=(e:Pick<Entity,'kind'|'type'>):boolean=>naval(e)||isFish(e);
export const CARGO_SLOTS=10,CATCH=30,HARBOR_WATER=60;
export const SHIP_NAMES:Record<TribeId,Record<'warBoat'|'flagship',string>>={
 yakka:{warBoat:'Mask prow',flagship:'Veil of the deep'},
 raksha:{warBoat:'Star galley',flagship:'Forge barge'},
 naga:{warBoat:'Serpent boat',flagship:'Hooded king'},
 deva:{warBoat:'Leaf runner',flagship:'Canopy ark'},
 giants:{warBoat:'Tusk boat',flagship:'Mountain barge'},
 humans:{warBoat:'Coast raider',flagship:'Kinship flagship'},
};
export const SHIP_ROLES:Record<Ship,string>={
 fishingBoat:'Nets fish and lands the catch at your dock. Unarmed.',
 transport:`Carries ${CARGO_SLOTS} land units between shores. Cargo is lost if it sinks.`,
 warBoat:'Fast archery ship. Hunts fishing boats and guards the shore.',
 flagship:'Heavy siege ship. Batters buildings near the water; escort it.',
};

interface Water {grid:Uint8Array;body:Int32Array;area:number[]}
const cache=new WeakMap<number[],Water>();
/** Fords and bridges are crossings for troops, so they close the channel to boats. */
export function waterOf(terrain:number[],size:number):Water{
 const known=cache.get(terrain);if(known)return known;
 const grid=new Uint8Array(size*size).fill(1),body=new Int32Array(size*size),area=[0],queue=new Int32Array(size*size);
 for(let i=0;i<grid.length;i++)if(isWaterTerrain(terrain[i]))grid[i]=0;
 for(let start=0;start<grid.length;start++){
  if(grid[start]||body[start])continue;
  const label=area.length;let head=0,tail=1;queue[0]=start;body[start]=label;
  while(head<tail){
   const i=queue[head++],x=i%size;
   for(const next of [x>0?i-1:-1,x<size-1?i+1:-1,i-size,i+size])if(next>=0&&next<grid.length&&!grid[next]&&!body[next]){body[next]=label;queue[tail++]=next;}
  }
  area.push(tail);
 }
 const water={grid,body,area};cache.set(terrain,water);return water;
}
/** The navigable water a dock footprint touches along its edges, or 0. */
export function harborBody(terrain:number[],size:number,x:number,y:number,n:number):number{
 const {body,area}=waterOf(terrain,size),touching=new Map<number,number>();
 for(let i=0;i<n;i++)for(const [tx,ty] of [[x+i,y-1],[x+i,y+n],[x-1,y+i],[x+n,y+i]]){
  if(tx<1||ty<1||tx>=size-1||ty>=size-1)continue;
  const label=body[ty*size+tx];if(label&&area[label]>=HARBOR_WATER)touching.set(label,(touching.get(label)??0)+1);
 }
 for(const [label,edges] of touching)if(edges>=2)return label;
 return 0;
}
export const hasHarbors=(terrain:number[],size:number):boolean=>waterOf(terrain,size).area.some(a=>a>=HARBOR_WATER);
export function buildableSite(type:string,terrain:number[],size:number,x:number,y:number,n:number,elevation?:number[]):boolean{
 // Banks are steeper than building plots; a dock stands on piles instead.
 return type==='dock'?canBuildOnTerrain(terrain,size,x,y,n,elevation,1.3)&&harborBody(terrain,size,x,y,n)>0:canBuildOnTerrain(terrain,size,x,y,n,elevation);
}
export const shipName=(type:UnitType,tribe:TribeId):string|undefined=>type==='warBoat'||type==='flagship'?SHIP_NAMES[tribe][type]:undefined;
/** Only boats can reach fish, and fish is all they gather. */
export const canHarvest=(e:Pick<Entity,'kind'|'type'>,target:Pick<Entity,'kind'|'type'>):boolean=>e.type==='fishingBoat'?isFish(target):e.type==='villager'&&!isFish(target);
/** Quarter turn that points a dock's pier at the most open water beside it. */
export function dockYaw(terrain:number[],size:number,x:number,y:number,n:number):number{
 const wet=(tx:number,ty:number)=>tx>=0&&ty>=0&&tx<size&&ty<size&&isWaterTerrain(terrain[ty*size+tx])?1:0,score=[0,0,0,0];
 for(let i=0;i<n;i++)for(let d=1;d<=3;d++){score[0]+=wet(x+i,y+n-1+d);score[1]+=wet(x+n-1+d,y+i);score[2]+=wet(x+i,y-d);score[3]+=wet(x-d,y+i);}
 return score.indexOf(Math.max(...score))*Math.PI/2;
}
