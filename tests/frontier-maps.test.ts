import {describe,expect,it} from 'vitest';
import {createGame} from '../src/sim/world';
import {FRONTIERS,MAP_TYPES,validMapType,type Frontier} from '../src/sim/maps';
import {TERRAIN,isBlockedTerrain,terrainHeight,canBuildOnTerrain} from '../src/sim/terrain';
import {decodeSave,encodeSave} from '../src/sim/save';
import {MONUMENT_SIZE} from '../src/sim/frontier-maps';
import {speciesAt,terrainScenery} from '../src/render/tropical-scenery3d';
import {riverSurfaceMask} from '../src/render/riverlands3d';
import type {GameState,MatchConfig} from '../src/sim/types';
const game=(mapType:Frontier,seed=42,opponents=1,extra:Partial<MatchConfig>={})=>createGame({mapType,seed,opponents,difficulty:'normal',mapSize:'standard',faction:'yakka',...extra} as MatchConfig);
function pockets(s:GameState):number{
 const seen=new Uint8Array(s.terrain.length),open=(x:number,y:number)=>x>0&&y>0&&x<s.size-1&&y<s.size-1&&!isBlockedTerrain(s.terrain[y*s.size+x]);let groups=0;
 for(let i=0;i<seen.length;i++){if(seen[i]||!open(i%s.size,Math.floor(i/s.size)))continue;groups++;const q=[i];seen[i]=1;for(let h=0;h<q.length;h++){const x=q[h]%s.size,y=Math.floor(q[h]/s.size);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const j=(y+dy)*s.size+x+dx;if(open(x+dx,y+dy)&&!seen[j]){seen[j]=1;q.push(j);}}}}
 return groups;
}
describe.each(FRONTIERS)('%s battlefield',type=>{
 it('is one connected land with equal flat starts on several seeds and player counts',()=>{
  for(const [seed,opponents] of [[1,1],[42,1],[777,3],[5,7]] as const){
   const s=game(type,seed,opponents);expect(pockets(s),`seed ${seed}`).toBe(1);
   const resources=Object.values(s.entities).filter(e=>e.kind==='resource');
   expect(new Set(resources.map(e=>`${Math.floor(e.x)},${Math.floor(e.y)}`)).size).toBe(resources.length);
   for(const e of Object.values(s.entities))expect(isBlockedTerrain(s.terrain[Math.floor(e.y)*s.size+Math.floor(e.x)]),e.type).toBe(e.type==='fish');
   for(const p of s.players){
    const cap=s.entities[p.capital],near=resources.filter(e=>Math.hypot(e.x-cap.x,e.y-cap.y)<14),wider=resources.filter(e=>Math.hypot(e.x-cap.x,e.y-cap.y)<50);
    expect(['wood','gold','stone','berries'].map(t=>near.filter(e=>e.type===t).length)).toEqual([18,4,4,2]);
    expect(wider.filter(e=>e.type==='gold').length).toBeGreaterThanOrEqual(9);
    for(let dy=-12;dy<=12;dy+=3)for(let dx=-12;dx<=12;dx+=3)if(Math.hypot(dx,dy)<13)expect(terrainHeight(s,cap.x+dx,cap.y+dy)).toBeCloseTo(.2,5);
   }
  }
 });
 it('repeats exactly for a seed, changes with it, and survives a save',()=>{
  const s=game(type);expect(encodeSave(game(type))===encodeSave(s)).toBe(true);expect(game(type,43).terrain).not.toEqual(s.terrain);expect(encodeSave(decodeSave(encodeSave(s)))===encodeSave(s)).toBe(true);
  const bad=structuredClone(s);bad.terrain[0]=16;expect(()=>decodeSave(encodeSave(bad))).toThrow(/terrain/i);
 });
 it('joins cities by road and gives each ruin its whole footprint',()=>{
  const s=game(type);expect(s.terrain.filter(t=>t===TERRAIN.road).length).toBeGreaterThan(40);
  let ruins=0;s.terrain.forEach((t,i)=>{const n=MONUMENT_SIZE[t];if(!n)return;ruins++;for(let dy=0;dy<n;dy++)for(let dx=0;dx<n;dx++)if(dx||dy)expect(s.terrain[i+dy*s.size+dx]).toBe(TERRAIN.ruin);expect(canBuildOnTerrain(s.terrain,s.size,i%s.size,Math.floor(i/s.size),1,s.elevation)).toBe(false);});
  expect(ruins).toBeGreaterThan(1);expect(terrainScenery(s).filter(e=>e.kind==='ruin')).toHaveLength(ruins);
 });
});
it('gives each battlefield its own character',()=>{
 const share=(s:GameState,t:number)=>s.terrain.filter(v=>v===t).length/s.terrain.length;
 const coast=game('coast');for(let i=1;i<coast.size-1;i++)expect(coast.terrain[i]).toBe(TERRAIN.water);expect(share(coast,TERRAIN.sand)).toBeGreaterThan(.015);
 const high=game('highlands');expect(Math.max(...high.terrain.map((t,i)=>t===TERRAIN.road||t===TERRAIN.grass?terrainHeight(high,i%high.size+.5,Math.floor(i/high.size)+.5):0))).toBeGreaterThan(2.5);
 expect(share(game('drylands'),TERRAIN.earth)).toBeGreaterThan(.25);expect(share(game('ruins'),TERRAIN.woodland)).toBeGreaterThan(.35);
});
it('keeps scenery stable and never leaks hidden water',()=>{
 for(const map of MAP_TYPES)expect(speciesAt(map,31,47)).toBe(speciesAt(map,31,47));
 const s=game('coast');expect(riverSurfaceMask({...s,fog:s.terrain.map(()=>0)}).every((v,i)=>i%4===3||v===0)).toBe(true);
 for(const bad of ['ocean','Coast','',null,'toString'])expect(validMapType(bad)).toBe(false);
});
