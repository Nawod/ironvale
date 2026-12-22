import type {Position} from './types';
import {HARBOR_WATER,waterOf} from './naval';

/** Shoals drift in open water large enough for a harbor. Each city near a shore
 * gets its own first; the rest are scattered. A private random stream leaves the
 * layout of everything else on the map untouched. */
export function fishingGrounds(terrain:number[],size:number,seed:number,starts:readonly Position[]):Position[]{
 const {grid,body,area}=waterOf(terrain,size),open:number[]=[],out:Position[]=[];
 let state=(seed^0x5f15)>>>0||1;const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
 for(let y=2;y<size-2;y++)for(let x=2;x<size-2;x++){
  if(area[body[y*size+x]]<HARBOR_WATER||grid[y*size+x])continue;
  let clear=true;for(let dy=-1;dy<=1&&clear;dy++)for(let dx=-1;dx<=1;dx++)if(grid[(y+dy)*size+x+dx]){clear=false;break;}
  if(clear)open.push(y*size+x);
 }
 if(!open.length)return out;
 const centers:Position[]=[],shoal=(i:number):boolean=>{
  const x=i%size,y=Math.floor(i/size);if(centers.some(p=>Math.hypot(p.x-x,p.y-y)<8))return false;
  centers.push({x,y});for(const [dx,dy] of [[0,0],[1,0],[0,1]])out.push({x:x+dx,y:y+dy});return true;
 };
 for(const start of starts){
  const near=open.map(i=>({i,d:Math.hypot(i%size-start.x,Math.floor(i/size)-start.y)})).filter(v=>v.d<42).sort((a,b)=>a.d-b.d||a.i-b.i);
  for(const v of near)if(shoal(v.i))break;
 }
 const wanted=Math.min(Math.round(size/5),centers.length+Math.ceil(open.length/130));
 for(let tries=0;tries<400&&centers.length<wanted;tries++)shoal(open[Math.floor(random()*open.length)]);
 return out;
}
