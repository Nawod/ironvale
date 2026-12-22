import type {MapType,Position} from './types';
import {isRuinTerrain,TERRAIN} from './terrain';
import {MONUMENT_SIZE} from './frontier-maps';
import {seeded} from './map-noise';

/** Great landmarks go on last, in new places each match: the lion rock, fallen
 * Mara ships and old temple grounds. Each stands on open ground with a walkable
 * ring around it, so no landmark can ever cut a route. */
export function placeWonders(map:{terrain:number[];elevation:number[]},size:number,seed:number,type:MapType,starts:Position[]):void{
 const {terrain,elevation}=map,rng=seeded(seed^0x51617),stride=size+1,placed:Position[]=[];
 const site=(x:number,y:number,n:number,slope:number):boolean=>{
  const cx=x+n/2,cy=y+n/2;
  if(x<5||y<5||x+n>size-5||y+n>size-5||starts.some(p=>Math.hypot(p.x-cx,p.y-cy)<n/2+25)||placed.some(p=>Math.hypot(p.x-cx,p.y-cy)<n/2+15))return false;
  let low=Infinity,high=-Infinity;
  for(let dy=-1;dy<=n;dy++)for(let dx=-1;dx<=n;dx++){
   const t=terrain[(y+dy)*size+x+dx],ring=dx<0||dy<0||dx===n||dy===n;
   if(!(t<TERRAIN.water||ring&&(t===TERRAIN.road||t===TERRAIN.sand)))return false;
  }
  for(let dy=0;dy<=n;dy++)for(let dx=0;dx<=n;dx++){const h=elevation[(y+dy)*stride+x+dx];low=Math.min(low,h);high=Math.max(high,h);}
  return high-low<=slope;
 };
 const raise=(kind:number)=>{
  const n=MONUMENT_SIZE[kind];
  for(let tries=0;tries<1600;tries++){
   const x=Math.floor(rng()*size),y=Math.floor(rng()*size);if(!site(x,y,n,tries<900?.8:1.7))continue;
   let sum=0;for(let dy=0;dy<=n;dy++)for(let dx=0;dx<=n;dx++)sum+=elevation[(y+dy)*stride+x+dx];
   const level=sum/(n+1)**2;
   for(let dy=0;dy<=n;dy++)for(let dx=0;dx<=n;dx++)elevation[(y+dy)*stride+x+dx]=level;
   for(let dy=0;dy<n;dy++)for(let dx=0;dx<n;dx++)terrain[(y+dy)*size+x+dx]=dx||dy?TERRAIN.ruin:kind;
   placed.push({x:x+n/2,y:y+n/2});return;
  }
 };
 raise(TERRAIN.sigiriya);
 for(let i=0;i<1+Math.round(size/110);i++)raise(TERRAIN.maraWreck);
 raise(TERRAIN.vatadage);if(size>=192)raise(TERRAIN.vatadage);
 // The older maps had no ruins of their own.
 if(type==='lowlands'||type==='riverlands')for(let i=0;i<3+Math.floor(size/48);i++)raise(([TERRAIN.pillars,TERRAIN.shrine,TERRAIN.stupa] as const)[Math.floor(rng()*2.6)]);
}
const known=new WeakMap<number[],Position[]>();
/** Centers of the fallen Mara ships, read back from the terrain itself. */
export function maraWrecks(terrain:number[],size:number):Position[]{
 let list=known.get(terrain);
 if(!list){list=[];const n=MONUMENT_SIZE[TERRAIN.maraWreck];for(let i=0;i<terrain.length;i++)if(terrain[i]===TERRAIN.maraWreck)list.push({x:i%size+n/2,y:Math.floor(i/size)+n/2});known.set(terrain,list);}
 return list;
}
/** Trees stand back from a great landmark, so it can be seen and walked around. */
export const wonderClearing=(terrain:number[],size:number):Array<Position&{r:number}>=>terrain.flatMap((t,i)=>t>=TERRAIN.sigiriya?[{x:i%size+MONUMENT_SIZE[t]/2,y:Math.floor(i/size)+MONUMENT_SIZE[t]/2,r:MONUMENT_SIZE[t]/2+2.6}]:[]);
/** Open tiles beside a wreck: salvage lies here, and raiders gather here. */
export function wreckside(terrain:number[],size:number,wreck:Position):Position[]{
 const r=MONUMENT_SIZE[TERRAIN.maraWreck]/2+1.5;
 return Array.from({length:8},(_,i)=>({x:Math.floor(wreck.x+Math.cos(i*Math.PI/4+.4)*r),y:Math.floor(wreck.y+Math.sin(i*Math.PI/4+.4)*r)}))
  .filter(p=>{const t=terrain[p.y*size+p.x];return t!==undefined&&!isRuinTerrain(t)&&(t<TERRAIN.water||t>=TERRAIN.road);});
}
