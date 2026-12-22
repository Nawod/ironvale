import type {Position} from './types';
import type {Frontier} from './maps';
import {isBlockedTerrain,isGroundTerrain,isRuinTerrain,TERRAIN} from './terrain';
import {noise,seeded,smooth} from './map-noise';

const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const SIDES=[[1,0],[-1,0],[0,1],[0,-1]] as const;
const AROUND=[...SIDES,[1,1],[-1,1],[1,-1],[-1,-1]] as const;
export const MONUMENT_SIZE:Record<number,number>={[TERRAIN.stupa]:4,[TERRAIN.shrine]:3,[TERRAIN.pillars]:2,[TERRAIN.sigiriya]:9,[TERRAIN.maraWreck]:7,[TERRAIN.vatadage]:5};

/** An island needs sea outside every city, so its cities move toward the middle. */
export function frontierStarts(type:Frontier,size:number,starts:Position[]):Position[]{
 if(type!=='coast')return starts;
 return starts.map(p=>({x:Math.round(size/2+(p.x-size/2)*.64),y:Math.round(size/2+(p.y-size/2)*.64)}));
}

/** Seeded and independent of the simulation random stream. Heights are per tile
 * until the end, where they become the shared vertices of the ground mesh. */
export function generateFrontier(size:number,seed:number,type:Frontier,starts:Position[]):{terrain:number[];elevation:number[]}{
 const rng=seeded(seed^0x5a17),terrain=Array<number>(size*size).fill(0),heights=Array<number>(size*size).fill(.2);
 const near=(x:number,y:number)=>Math.min(...starts.map(p=>Math.hypot(x-p.x,y-p.y)));
 const inside=(x:number,y:number,pad=1)=>x>=pad&&y>=pad&&x<size-pad&&y<size-pad;
 const wave=(x:number,y:number,scale:number,salt:number)=>noise(seed+salt,x/scale,y/scale)*.68+noise(seed+salt+7,x/(scale*.4),y/(scale*.4))*.32;
 const at=(x:number,y:number)=>y*size+x;
 const walkCap=type==='highlands'?3.6:1.6;

 const relief=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=at(x,y),d=near(x+.5,y+.5),forest=wave(x,y,12,333),soil=wave(x,y,9,65);
  heights[i]=.12+1.3*wave(x,y,30,17);
  if(type==='highlands'){
   // Flat steps, joined by gentle ramps where the second noise field is high.
   const calm=smooth(clamp((38-d)/20)),level=wave(x,y,31,401)*(1-calm)+.39*calm,ramp=noise(seed+77,x/15,y/15)>.63;
   relief[i]=level;
   const step=ramp?smooth(clamp((level-.42)/.22)):smooth(clamp((level-.525)/.02));
   heights[i]=.2+.5*wave(x,y,14,17)+2.7*step;
   if(level>.8){heights[i]=3.4+(level-.8)*52;terrain[i]=TERRAIN.mountain;}
   else if(level<.27&&d>19){terrain[i]=TERRAIN.water;heights[i]=0;}
   else terrain[i]=forest>(step>.5?.6:.55)?TERRAIN.woodland:soil>.7?TERRAIN.earth:TERRAIN.grass;
  }else if(type==='coast'){
   const edge=size/2-Math.pow(Math.abs(x-size/2)**5+Math.abs(y-size/2)**5,.2),shore=size*.115+(wave(x,y,19,401)-.5)*size*.2,islet=edge>5&&noise(seed+91,x/11,y/11)>.77&&edge<shore-3;
   if(edge<shore&&!islet&&d>18){terrain[i]=TERRAIN.water;heights[i]=0;}
   else{terrain[i]=forest>.56?TERRAIN.woodland:soil>.74?TERRAIN.earth:TERRAIN.grass;if(islet)heights[i]=.3;}
  }else if(type==='drylands'){
   heights[i]*=.55;terrain[i]=forest>.64?TERRAIN.woodland:soil>.41?TERRAIN.earth:TERRAIN.grass;
  }else terrain[i]=forest>.45?TERRAIN.woodland:soil>.73?TERRAIN.earth:TERRAIN.grass;
 }
 if(type==='highlands'){
  // Any drop too steep to climb is a cliff, with its rim level with the high side.
  const source=heights.slice();
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
   const i=at(x,y);if(terrain[i]===TERRAIN.water||terrain[i]===TERRAIN.mountain)continue;
   let high=source[i],low=source[i];for(const [dx,dy] of SIDES){const h=source[at(x+dx,y+dy)];if(terrain[at(x+dx,y+dy)]===TERRAIN.mountain)continue;high=Math.max(high,h);low=Math.min(low,h);}
   if(high-low>.95&&source[i]<high-.4){terrain[i]=TERRAIN.mountain;heights[i]=high+.3;}
  }
 }
 const blob=(cx:number,cy:number,radius:number,height:number,salt:number,steep=1)=>{
  for(let y=Math.floor(cy-radius*1.6);y<=cy+radius*1.6;y++)for(let x=Math.floor(cx-radius*1.6);x<=cx+radius*1.6;x++){
   if(!inside(x,y,0)||near(x+.5,y+.5)<20)continue;
   const r=Math.hypot(x-cx,y-cy)/radius*(1.25-noise(seed+salt,x/4,y/4)*.5);if(r>1)continue;
   terrain[at(x,y)]=TERRAIN.mountain;heights[at(x,y)]=Math.max(heights[at(x,y)],height*Math.pow(1-r,1/steep)+1.2);
  }
 };
 if(type==='coast'||type==='drylands'){
  const count=type==='coast'?2+Math.floor(size/110):3+Math.floor(size/70);
  for(let j=0;j<count;j++){const x=size*(.25+rng()*.5),y=size*(.25+rng()*.5),r=3+rng()*3;blob(x,y,r,6+rng()*4,500+j,2);blob(x+(rng()-.5)*r*3,y+(rng()-.5)*r*3,r*.7,4,540+j,2);}
 }
 const waterTile=(x:number,y:number)=>{if(inside(x,y)&&near(x+.5,y+.5)>18.5){terrain[at(x,y)]=TERRAIN.water;heights[at(x,y)]=0;}};
 if(type==='drylands'){
  // Reservoirs hold water behind a straight raised bund, feeding a narrow canal.
  const tanks=4+Math.floor(size/42),placed:Array<Position&{r:number}>=[];
  for(let tries=0;tries<400&&placed.length<tanks;tries++){
   const p={x:size*(.12+rng()*.76),y:size*(.12+rng()*.76),r:size*(.045+rng()*.035)};
   if(near(p.x,p.y)<p.r+22||placed.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<p.r+q.r+11))continue;placed.push(p);
   const angle=rng()*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle);
   for(let y=Math.floor(p.y-p.r*1.8);y<=p.y+p.r*1.8;y++)for(let x=Math.floor(p.x-p.r*1.8);x<=p.x+p.r*1.8;x++){
    if(!inside(x,y,2)||near(x+.5,y+.5)<19)continue;
    const u=(x-p.x)*c+(y-p.y)*s,v=-(x-p.x)*s+(y-p.y)*c,shape=Math.hypot(u/1.45,v)/p.r+(noise(seed+700,x/6,y/6)-.5)*.42;
    if(v>p.r*.45){if(v<p.r*.45+2.6&&Math.abs(u)<p.r*1.4){terrain[at(x,y)]=TERRAIN.earth;heights[at(x,y)]=v<p.r*.45+1.7?1.25:.75;}}
    else if(shape<1)waterTile(x,y);
   }
   let cx=p.x-s*(p.r*.45+2),cy=p.y+c*(p.r*.45+2),turn=angle+Math.PI/2;
   for(let k=0;k<size*.2;k++){turn+=(noise(seed+placed.length*31,k/9,3)-.5)*.35;cx+=Math.cos(turn);cy+=Math.sin(turn);for(const [dx,dy] of [[0,0],[1,0],[0,1]]){const x=Math.round(cx)+dx,y=Math.round(cy)+dy;if(inside(x,y,3)&&terrain[at(x,y)]!==TERRAIN.mountain)waterTile(x,y);}}
  }
 }
 const monument=(x:number,y:number,kind:number)=>{
  const n=MONUMENT_SIZE[kind];
  for(let dy=-1;dy<=n;dy++)for(let dx=-1;dx<=n;dx++)if(!inside(x+dx,y+dy,3)||near(x+dx,y+dy)<21||!isGroundTerrain(terrain[at(x+dx,y+dy)])||isRuinTerrain(terrain[at(x+dx,y+dy)]))return false;
  for(let dy=-1;dy<=n;dy++)for(let dx=-1;dx<=n;dx++){const i=at(x+dx,y+dy),edge=dx<0||dy<0||dx===n||dy===n;heights[i]=.35;terrain[i]=edge?TERRAIN.road:dx||dy?TERRAIN.ruin:kind;}
  return true;
 };
 const precincts:Position[]=[];
 if(type==='ruins'){
  const middle=size/2;
  blob(middle,middle,size*.05,9,610,5);
  // Moated precincts, entered by a causeway on each side.
  const precinct=(cx:number,cy:number,half:number,centre:number)=>{
   for(let y=cy-half-2;y<=cy+half+2;y++)for(let x=cx-half-2;x<=cx+half+2;x++){
    if(!inside(x,y,2)||near(x+.5,y+.5)<20)continue;const dx=Math.abs(x-cx),dy=Math.abs(y-cy),ring=Math.max(dx,dy),i=at(x,y);if(terrain[i]===TERRAIN.mountain)continue;
    if(ring>half){if(Math.min(dx,dy)>1){terrain[i]=TERRAIN.water;heights[i]=0;}else{terrain[i]=TERRAIN.road;heights[i]=.35;}}
    else{heights[i]=.35;terrain[i]=Math.min(dx,dy)<=1||ring===half?TERRAIN.road:noise(seed+800,x/3,y/3)>.62?TERRAIN.woodland:TERRAIN.grass;}
   }
   monument(cx-(centre===TERRAIN.stupa?2:1),cy-(centre===TERRAIN.stupa?2:1),centre);
   const q=Math.floor(half*.62);for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])monument(cx+sx*q-1,cy+sy*q-1,rng()<.35?TERRAIN.shrine:TERRAIN.pillars);
  };
  const wanted=3+Math.floor(size/64);
  for(let tries=0;tries<600&&precincts.length<wanted;tries++){
   const p={x:Math.round(size*(.14+rng()*.72)),y:Math.round(size*(.14+rng()*.72))},half=8+Math.floor(rng()*3);
   if(near(p.x,p.y)<half+25||Math.hypot(p.x-middle,p.y-middle)<size*.08+half+5||precincts.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<32))continue;
   precincts.push(p);precinct(p.x,p.y,half,precincts.length%2?TERRAIN.stupa:TERRAIN.shrine);
  }
 }
 for(let tries=0,placed=0,wanted=type==='ruins'?size/9:4+size/48;tries<900&&placed<wanted;tries++){
  const roll=rng();if(monument(Math.floor(rng()*size),Math.floor(rng()*size),roll<.18?TERRAIN.stupa:roll<.45?TERRAIN.shrine:TERRAIN.pillars))placed++;
 }
 // Identical flat city ground.
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=at(x,y),d=near(x+.5,y+.5);
  if(d<16){terrain[i]=terrain[i]===TERRAIN.woodland&&d>9?TERRAIN.woodland:TERRAIN.grass;heights[i]=.2;}
  else if(d<19&&terrain[i]!==TERRAIN.water&&terrain[i]!==TERRAIN.mountain)heights[i]=.2+(Math.min(walkCap,heights[i])-.2)*smooth((d-16)/3);
 }

 // Crossing or cutting: water becomes a bridge or shallows, rock becomes a pass.
 const cut=new Set<number>();
 const carve=(x:number,y:number,over:number,land:number)=>{
  if(!inside(x,y))return;const i=at(x,y),t=terrain[i];if(isRuinTerrain(t))return;
  if(t===TERRAIN.water){terrain[i]=over;heights[i]=0;}
  else if(t===TERRAIN.mountain){terrain[i]=land;cut.add(i);}
  else if(land===TERRAIN.road&&t<TERRAIN.water)terrain[i]=TERRAIN.road;
 };
 const flood=(from:number,seen:Uint8Array):number[]=>{
  const queue=[from];seen[from]=1;
  for(let h=0;h<queue.length;h++){const x=queue[h]%size,y=Math.floor(queue[h]/size);for(const [dx,dy] of SIDES){const nx=x+dx,ny=y+dy,j=at(nx,ny);if(inside(nx,ny)&&!seen[j]&&!isBlockedTerrain(terrain[j])){seen[j]=1;queue.push(j);}}}
  return queue;
 };
 // Roads follow the easiest ground from every city to the middle of the map.
 let hub=at(Math.floor(size/2),Math.floor(size/2)),best=Infinity;
 for(let y=4;y<size-4;y++)for(let x=4;x<size-4;x++)if(terrain[at(x,y)]<TERRAIN.water){const d=Math.hypot(x-size/2,y-size/2);if(d<best){best=d;hub=at(x,y);}}
 const price=(i:number)=>{const t=terrain[i];if(isRuinTerrain(t))return Infinity;return (t===TERRAIN.road?.4:t===TERRAIN.water?9:t===TERRAIN.mountain?13:t===TERRAIN.woodland?1.7:t===TERRAIN.bridge||t===TERRAIN.ford?.6:1)+noise(seed+900,(i%size)/7,Math.floor(i/size)/7)*1.6;};
 for(const start of [...starts,...precincts.map(p=>({x:p.x-1,y:p.y+3}))]){
  const cost=new Float32Array(size*size).fill(Infinity),parent=new Int32Array(size*size).fill(-1),buckets:number[][]=[];
  const push=(i:number,c:number)=>{(buckets[Math.floor(c*4)]??=[]).push(i);};
  cost[hub]=0;push(hub,0);const goal=at(start.x+1,start.y+4);
  for(let b=0;b<buckets.length&&cost[goal]===Infinity;b++)for(let k=0;k<(buckets[b]?.length??0);k++){
   const i=buckets[b][k];if(Math.floor(cost[i]*4)<b)continue;const x=i%size,y=Math.floor(i/size);
   for(const [dx,dy] of AROUND){const nx=x+dx,ny=y+dy;if(!inside(nx,ny,3))continue;const j=at(nx,ny),c=cost[i]+price(j)*(dx&&dy?1.42:1);if(c<cost[j]){cost[j]=c;parent[j]=i;push(j,c);}}
  }
  for(let i=goal;i>=0&&cost[goal]<Infinity;i=parent[i]){
   const x=i%size,y=Math.floor(i/size);if(near(x+.5,y+.5)<8)continue;
   const wide=terrain[i]===TERRAIN.water||terrain[i]===TERRAIN.bridge||terrain[i]===TERRAIN.mountain;
   for(let dy=wide?-1:0;dy<=1;dy++)for(let dx=wide?-1:0;dx<=1;dx++)carve(x+dx,y+dy,TERRAIN.bridge,TERRAIN.road);
  }
 }
 // Join every remaining pocket; specks too small to matter close up instead.
 const reached=new Uint8Array(size*size);flood(hub,reached);
 for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
  const from=at(x,y);if(reached[from]||isBlockedTerrain(terrain[from]))continue;
  const pocket=flood(from,new Uint8Array(size*size));
  const wet=pocket.some(i=>SIDES.some(([dx,dy])=>terrain[i+dx+dy*size]===TERRAIN.water));
  const link=():boolean=>{
   const parent=new Int32Array(size*size).fill(-2),queue=[...pocket];for(const i of pocket)parent[i]=-1;
   for(let h=0;h<queue.length;h++){const i=queue[h];if(reached[i]){for(let j=i;j>=0;j=parent[j])for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]])carve(j%size+dx,Math.floor(j/size)+dy,TERRAIN.ford,TERRAIN.earth);return true;}
    const cx=i%size,cy=Math.floor(i/size);for(const [dx,dy] of SIDES){const j=at(cx+dx,cy+dy);if(inside(cx+dx,cy+dy,2)&&parent[j]===-2&&!isRuinTerrain(terrain[j])){parent[j]=i;queue.push(j);}}}
   return false;
  };
  if(pocket.length<26||!link())for(const i of pocket){terrain[i]=wet?TERRAIN.water:TERRAIN.mountain;heights[i]=wet?0:Math.max(heights[i],type==='highlands'?3.4:1.8);}
  else flood(from,reached);
 }
 // Passes ease between the ground at each end.
 for(let pass=0;pass<60&&cut.size;pass++)for(const i of cut){let sum=0,n=0;for(const [dx,dy] of SIDES){const j=i+dx+dy*size;if(terrain[j]===undefined||terrain[j]===TERRAIN.mountain)continue;sum+=heights[j];n++;}if(n)heights[i]=sum/n;}
 if(type==='coast'||type==='highlands')for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
  const i=at(x,y);if(terrain[i]>=TERRAIN.water||near(x+.5,y+.5)<16)continue;
  const reach=type==='coast'?2+Math.round(noise(seed+640,x/9,y/9)*2):1;let shore=false;
  for(let dy=-reach;dy<=reach&&!shore;dy++)for(let dx=-reach;dx<=reach;dx++)if(inside(x+dx,y+dy,0)&&dx*dx+dy*dy<=reach*reach&&terrain[at(x+dx,y+dy)]===TERRAIN.water){shore=true;break;}
  if(shore){terrain[i]=TERRAIN.sand;heights[i]=Math.min(heights[i],.35);}
 }
 const stride=size+1,elevation=Array<number>(stride*stride);
 for(let y=0;y<=size;y++)for(let x=0;x<=size;x++){
  let total=0,count=0,low=Infinity,water=false,walkable=false;
  for(let dy=-1;dy<=0;dy++)for(let dx=-1;dx<=0;dx++){const cx=x+dx,cy=y+dy;if(!inside(cx,cy,0))continue;const i=at(cx,cy),t=terrain[i];total+=heights[i];count++;water||=t===TERRAIN.water||t===TERRAIN.ford||t===TERRAIN.bridge;if(!isBlockedTerrain(t)||isRuinTerrain(t)){walkable=true;low=Math.min(low,heights[i]);}}
  elevation[y*stride+x]=water?0:clamp(walkable?Math.min(walkCap,low+.35,total/count):total/count,0,12);
 }
 return{terrain,elevation};
}
