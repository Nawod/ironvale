import type {Entity,FoodSourceType,GameState,Position} from './types';
import {TERRAIN} from './terrain';

/** Groves and clustered deposits. Every city gets the same clusters nearby;
 * the rest of the map holds contested ones. */
export function populateFrontier(s:GameState,starts:Position[],random:()=>number,add:(type:Entity['type'],p:Position)=>void,species:readonly FoodSourceType[]):void{
 const size=s.size,used=new Set(Object.values(s.entities).map(e=>Math.floor(e.y)*size+Math.floor(e.x)));
 const city=(x:number,y:number)=>Math.min(...starts.map(p=>Math.hypot(x-p.x,y-p.y)));
 const open=(x:number,y:number)=>x>=3&&y>=3&&x<size-3&&y<size-3&&(s.terrain[y*size+x]<TERRAIN.water||s.terrain[y*size+x]===TERRAIN.sand)&&!used.has(y*size+x)&&city(x,y)>=17;
 const cluster=(type:Entity['type']|'herd',cx:number,cy:number,count:number):boolean=>{
  const spots:Position[]=[];
  for(let y=cy-3;y<=cy+3;y++)for(let x=cx-3;x<=cx+3;x++)if(open(x,y))spots.push({x,y});
  if(spots.length<Math.max(count*2,14))return false;
  const kind=type==='herd'?species[Math.floor(random()*species.length)]:type;
  spots.sort((a,b)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy)||a.y-b.y||a.x-b.x);
  for(const p of spots.slice(0,count)){add(kind,p);used.add(p.y*size+p.x);}
  return true;
 };
 for(const [type,count,near,far] of [['gold',5,20,27],['stone',4,20,28],['herd',4,20,27],['berries',4,19,26],['gold',5,28,40],['stone',4,28,40],['herd',4,28,40]] as const)for(const start of starts)
  for(let tries=0;tries<160;tries++){const a=random()*Math.PI*2,r=near+random()*(far-near)+tries*.06;if(cluster(type,Math.round(start.x+Math.cos(a)*r),Math.round(start.y+Math.sin(a)*r),count))break;}
 const rounds=Math.round(size*size/900);
 for(let j=0;j<rounds;j++){const type=(['gold','herd','stone','berries'] as const)[j%4];for(let tries=0;tries<12;tries++){const x=Math.floor(random()*size),y=Math.floor(random()*size);if(city(x,y)>30&&cluster(type,x,y,3+Math.floor(random()*3)))break;}}
 // Trees fill the woodland, up to a budget that keeps large battles smooth.
 const woods:number[]=[],meadow:number[]=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(open(x,y))(s.terrain[y*size+x]===TERRAIN.woodland?woods:meadow).push(y*size+x);
 const budget=size*17,density=Math.min(.5,budget/Math.max(1,woods.length));
 for(const i of woods)if(random()<density)add('wood',{x:i%size,y:Math.floor(i/size)});
 for(const i of meadow)if(random()<.022)add('wood',{x:i%size,y:Math.floor(i/size)});
}
