import {describe,expect,it} from 'vitest';
import {createGame} from '../src/sim/world';
import {isBlockedTerrain,TERRAIN} from '../src/sim/terrain';
import {MONUMENT_SIZE} from '../src/sim/frontier-maps';
import {maraWrecks} from '../src/sim/wonders';
import {MAP_TYPES} from '../src/sim/maps';
import {decodeSave,encodeSave} from '../src/sim/save';

const count=(t:number[],kind:number)=>t.filter(v=>v===kind).length;
describe('landmarks',()=>{
 for(const mapType of MAP_TYPES)for(const seed of [3,42,777])it(`stand on open, connected ground on ${mapType} ${seed}`,()=>{
  const s=createGame({opponents:1,difficulty:'normal',seed,mapType}),n=s.size,t=s.terrain;
  expect(count(t,TERRAIN.sigiriya)).toBe(1);expect(count(t,TERRAIN.maraWreck)).toBeGreaterThan(0);expect(count(t,TERRAIN.vatadage)).toBeGreaterThan(0);
  const caps=s.players.map(p=>s.entities[p.capital]);
  for(let i=0;i<t.length;i++)if([TERRAIN.sigiriya,TERRAIN.maraWreck,TERRAIN.vatadage].includes(t[i] as never)){
   const w=MONUMENT_SIZE[t[i]],x=i%n,y=Math.floor(i/n);
   for(const c of caps)expect(Math.hypot(c.x-x-w/2,c.y-y-w/2)).toBeGreaterThan(20);
   for(let d=-1;d<=w;d++)for(const j of [(y-1)*n+x+d,(y+w)*n+x+d,(y+d)*n+x-1,(y+d)*n+x+w])expect(isBlockedTerrain(t[j])).toBe(false);
  }
  const seen=new Uint8Array(n*n),start=t.findIndex(v=>!isBlockedTerrain(v)),queue=[Math.floor(caps[0].y+4)*n+Math.floor(caps[0].x)];seen[queue[0]]=1;expect(start).toBeGreaterThanOrEqual(0);
  for(let h=0;h<queue.length;h++){const i=queue[h],x=i%n;for(const j of [x?i-1:-1,x<n-1?i+1:-1,i-n,i+n])if(j>=0&&j<n*n&&!seen[j]&&!isBlockedTerrain(t[j])){seen[j]=1;queue.push(j);}}
  const lost=t.filter((v,i)=>!isBlockedTerrain(v)&&!seen[i]&&i%n>0&&i%n<n-1&&i>=n&&i<n*(n-1)).length;expect(lost).toBe(0);
  for(const w of maraWrecks(t,n))expect(Object.values(s.entities).some(e=>e.type==='gold'&&Math.hypot(e.x-w.x,e.y-w.y)<7)).toBe(true);
  expect(createGame({opponents:1,difficulty:'normal',seed,mapType}).terrain).toEqual(t);
  expect(decodeSave(encodeSave(s)).terrain).toEqual(t);
 });
 it('moves with the seed',()=>{const at=(seed:number)=>createGame({opponents:1,difficulty:'normal',seed,mapType:'lowlands'}).terrain.indexOf(TERRAIN.sigiriya);expect(new Set([1,2,3,4].map(at)).size).toBeGreaterThan(2);});
});
