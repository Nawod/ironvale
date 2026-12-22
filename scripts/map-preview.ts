// Draws sample battlefields to a PPM sheet: npx tsx scripts/map-preview.ts out.ppm [seed]
import {writeFileSync} from 'node:fs';
import {createGame} from '../src/sim/world';
import {MAP_TYPES} from '../src/sim/maps';
import {harvestedResource} from '../src/sim/nature';
const [out,seed='42']=process.argv.slice(2),colors=[[125,140,80],[170,145,95],[80,112,58],[42,105,140],[105,165,165],[205,180,125],[130,128,120],[196,180,140],[226,208,155],[150,110,90],[230,220,205],[200,190,170],[180,170,150]];
const width=3*170,data=Buffer.alloc(width*2*340*3*2);let row=0;
for(const [k,players] of [[0,1],[1,5]] as const)for(const [j,mapType] of MAP_TYPES.entries()){
 const t=performance.now(),s=createGame({seed:+seed+k,opponents:players,difficulty:'normal',mapType,mapSize:'large',faction:'yakka'}),n=s.size,step=n/168;
 const kinds:Record<string,number>={};for(const e of Object.values(s.entities)){const r=e.kind==='resource'?harvestedResource(e)!:e.kind;kinds[r]=(kinds[r]??0)+1;}
 console.log(mapType,n,Math.round(performance.now()-t)+'ms',JSON.stringify(kinds));
 const px=new Map<number,number[]>();for(const e of Object.values(s.entities))px.set(Math.floor(e.y)*n+Math.floor(e.x),e.type==='capital'?[255,40,40]:e.type==='gold'?[250,210,40]:e.type==='stone'?[220,220,235]:e.type==='wood'?[45,78,38]:[215,80,110]);
 for(let y=0;y<168;y++)for(let x=0;x<168;x++){const i=Math.floor(y*step)*n+Math.floor(x*step),h=s.elevation![Math.floor(y*step)*(n+1)+Math.floor(x*step)],c=px.get(i)??colors[s.terrain[i]].map(v=>Math.min(255,v*(.86+h*.07)));const o=((k*340+Math.floor(j/3)*170+y)*width+(j%3)*170+x)*3;for(let b=0;b<3;b++)data[o+b]=c[b];}
 row++;
}
writeFileSync(out,Buffer.concat([Buffer.from(`P6 ${width} 680 255\n`),data.subarray(0,width*680*3)]));
