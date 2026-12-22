import {lionRock,maraEmbers,maraShip,relicHouse} from './wonders3d';
import {MONUMENT_SIZE} from '../sim/frontier-maps';
import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,MeshStandardMaterial,Vector3} from 'three';
import type {MapType} from '../sim/types';
import {TERRAIN} from '../sim/terrain';
import type {ModelPart} from './models3d';

type V=[number,number,number];
export type Species='coconut'|'areca'|'banyan'|'jak'|'umbrella'|'bamboo'|'mangrove'|'satinwood';
/** Which trees grow where. Repeats make a species more common. */
export const WOODS:Record<MapType,readonly Species[]>={
 riverlands:['jak','coconut','banyan','satinwood','areca','jak','bamboo','satinwood'],
 lowlands:['satinwood','jak','banyan','areca','satinwood','umbrella','jak','bamboo'],
 coast:['coconut','coconut','jak','coconut','mangrove','areca','satinwood','coconut'],
 highlands:['satinwood','jak','satinwood','areca','umbrella','jak','bamboo','satinwood'],
 drylands:['umbrella','satinwood','umbrella','banyan','coconut','umbrella','satinwood','jak'],
 ruins:['banyan','jak','areca','jak','bamboo','satinwood','banyan','coconut'],
};
/** Position decides the species, so a tree never changes when others are felled. */
export function speciesAt(map:MapType,x:number,y:number):Species{
 const h=(Math.imul(Math.floor(x)+31,73856093)^Math.imul(Math.floor(y)+17,19349663))>>>0,list=WOODS[map];
 return list[(h>>>4)%list.length];
}

/** Collects coloured triangles for one single-draw model. */
export class Sculpt {
 private p:number[]=[];private n:number[]=[];private c:number[]=[];private tone=new Color();
 private random:()=>number;
 constructor(seed:number){let s=seed;this.random=()=>{s=Math.imul(s^(s>>>15),2246822519)+0x9e3779b9|0;return ((s^(s>>>13))>>>0)/4294967296;};}
 rnd=(a=0,b=1)=>a+this.random()*(b-a);
 tri(a:V,b:V,c:V,color:number,shade=1,normal?:V){
  const u=new Vector3(...b).sub(new Vector3(...a)),v=new Vector3(...c).sub(new Vector3(...a)),turned=u.cross(v).normalize(),face=normal?new Vector3(...normal).normalize():turned;
  // Two-sided materials flip the light on back faces, so wind toward the normal.
  if(normal&&turned.dot(face)<0)[b,c]=[c,b];
  this.tone.setHex(color);
  for(const q of [a,b,c]){this.p.push(...q);this.n.push(face.x,face.y,face.z);this.c.push(this.tone.r*shade,this.tone.g*shade,this.tone.b*shade);}
 }
 limb(a:V,b:V,ra:number,rb:number,color:number,sides=6){
  const axis=new Vector3(...b).sub(new Vector3(...a)).normalize(),side=new Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize(),up=axis.clone().cross(side);
  const at=(o:V,r:number,i:number):V=>{const t=i/sides*Math.PI*2;return[o[0]+r*(side.x*Math.cos(t)+up.x*Math.sin(t)),o[1]+r*(side.y*Math.cos(t)+up.y*Math.sin(t)),o[2]+r*(side.z*Math.cos(t)+up.z*Math.sin(t))];};
  for(let i=0;i<sides;i++){const p=at(a,ra,i),q=at(a,ra,i+1),r=at(b,rb,i),s=at(b,rb,i+1),shade=this.rnd(.86,1.1),mid=at([0,0,0],1,i+.5);this.tri(p,q,s,color,shade,mid);this.tri(p,s,r,color,shade,mid);}
 }
 /** Leaves on a shell, lit as a rounded mass and darker underneath. */
 crown(o:V,size:V,count:number,leaf:number,colors:number[]){
  for(let i=0;i<count;i++){
   const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),t=i*2.39996+this.rnd(-.3,.3);if(y<-.62)continue;
   const d:V=[r*Math.cos(t),y,r*Math.sin(t)],k=this.rnd(.76,1.08),m:V=[o[0]+d[0]*size[0]*k,o[1]+d[1]*size[1]*k,o[2]+d[2]*size[2]*k];
   const a=this.rnd(0,6.28),l=leaf*this.rnd(.75,1.3),out=new Vector3(...d),tx=new Vector3(Math.cos(a),this.rnd(-.4,.25),Math.sin(a)).normalize(),ty=out.clone().cross(tx).normalize();
   const q=(u:number,v:number):V=>[m[0]+tx.x*u*l+ty.x*v*l,m[1]+tx.y*u*l+ty.y*v*l,m[2]+tx.z*u*l+ty.z*v*l];
   const shade=(.5+.36*(y+1)/2)*this.rnd(.84,1.14),color=colors[Math.floor(this.rnd(0,colors.length))],lift:V=[d[0],d[1]+.45,d[2]];
   this.tri(q(-1,0),q(-.1,.52),q(1,0),color,shade,lift);this.tri(q(-1,0),q(1,0),q(-.1,-.52),color,shade*.9,lift);
  }
  // A dark core hides the sky through the leaves.
  for(let j=0;j<4;j++)for(let i=0;i<7;i++){const f=(b:number,a:number):V=>{const e=b/4*Math.PI-Math.PI/2,h=a/7*Math.PI*2;return[o[0]+Math.cos(e)*Math.cos(h)*size[0]*.78,o[1]+Math.sin(e)*size[1]*.74,o[2]+Math.cos(e)*Math.sin(h)*size[2]*.78];};this.tri(f(j,i),f(j+1,i),f(j+1,i+1),colors[0],.52+j*.07);this.tri(f(j,i),f(j+1,i+1),f(j,i+1),colors[0],.52+j*.07);}
 }
 frond(o:V,yaw:number,length:number,rise:number,droop:number,colors:number[],width=.3){
  const c=Math.cos(yaw),s=Math.sin(yaw),steps=9,point=(t:number):V=>[o[0]+c*length*t,o[1]+rise*Math.sin(t*2.3)-droop*t*t,o[2]+s*length*t];
  for(let j=0;j<steps;j++){
   const a=point(j/steps),b=point((j+1)/steps),w=width*Math.sin(Math.PI*(j+.9)/(steps+.8))**.6,color=colors[j%colors.length];
   for(const side of [-1,1]){const tip:V=[(a[0]+b[0])/2+c*w*.55-s*side*w,(a[1]+b[1])/2-w*.55,(a[2]+b[2])/2+s*w*.55+c*side*w];this.tri(a,b,tip,color,side>0?1:.82,[c*.3-s*side*.35,1,s*.3+c*side*.35]);}
   this.tri(a,[a[0],a[1]+.028,a[2]],b,0xa6a05a,.9,[0,1,0]);
  }
 }
 rock(o:V,s:V,color:number,seed=0){
  const ring=(level:number,r:number,i:number):V=>{const t=i/7*Math.PI*2+seed,j=1+.24*Math.sin(i*4.7+seed*3+level*2.1);return[o[0]+s[0]*r*j*Math.cos(t),o[1]+s[1]*level,o[2]+s[2]*r*j*Math.sin(t)];};
  const rows:[number,number][]=[[-.15,1],[.4,.94],[.78,.66],[1,.24]];
  for(let k=0;k<3;k++)for(let i=0;i<7;i++){const shade=.78+k*.14+.12*Math.sin(i*2.3+seed),a=ring(...rows[k],i),b=ring(...rows[k],i+1),c=ring(...rows[k+1],i),d=ring(...rows[k+1],i+1);this.tri(a,c,b,color,shade);this.tri(b,c,d,color,shade*.95);}
  for(let i=0;i<7;i++)this.tri(ring(1,.24,i),[o[0],o[1]+s[1]*1.05,o[2]],ring(1,.24,i+1),color,1.12);
 }
 block(o:V,s:V,color:number,yaw=0,tilt=0){
  const c=Math.cos(yaw),n=Math.sin(yaw),at=(x:number,y:number,z:number):V=>{const u=x*s[0]/2-y*s[1]*tilt,v=z*s[2]/2;return[o[0]+u*c-v*n,o[1]+y*s[1],o[2]+u*n+v*c];};
  const shade=this.rnd(.9,1.08);
  const quad=(a:V,b:V,d:V,e:V,k:number)=>{this.tri(a,b,d,color,shade*k);this.tri(a,d,e,color,shade*k);};
  quad(at(-1,1,-1),at(-1,1,1),at(1,1,1),at(1,1,-1),1.08);quad(at(-1,0,1),at(1,0,1),at(1,1,1),at(-1,1,1),1);quad(at(1,0,-1),at(-1,0,-1),at(-1,1,-1),at(1,1,-1),.92);quad(at(1,0,1),at(1,0,-1),at(1,1,-1),at(1,1,1),.98);quad(at(-1,0,-1),at(-1,0,1),at(-1,1,1),at(-1,1,-1),.94);
 }
 /** Solid of revolution, listed as [height, radius] rows. */
 lathe(o:V,rows:[number,number][],color:number,sides=18){
  for(let k=0;k<rows.length-1;k++)for(let i=0;i<sides;i++){const at=(row:[number,number],j:number):V=>{const t=j/sides*Math.PI*2;return[o[0]+row[1]*Math.cos(t),o[1]+row[0],o[2]+row[1]*Math.sin(t)];};
   const a=at(rows[k],i),b=at(rows[k],i+1),c=at(rows[k+1],i),d=at(rows[k+1],i+1),shade=this.rnd(.92,1.05);if(rows[k][1]>0)this.tri(a,c,b,color,shade);if(rows[k+1][1]>0)this.tri(b,c,d,color,shade);}
 }
 vines(o:V,count:number,spread:number,length:number,color:number){for(let i=0;i<count;i++){const a=i*2.4,r=spread*this.rnd(.4,1),x=o[0]+Math.cos(a)*r,z=o[2]+Math.sin(a)*r,l=length*this.rnd(.5,1);this.limb([x,o[1],z],[x+this.rnd(-.08,.08),o[1]-l,z],.03,.015,color,3);}}
 geometry():BufferGeometry{const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(this.p,3));g.setAttribute('normal',new Float32BufferAttribute(this.n,3));g.setAttribute('color',new Float32BufferAttribute(this.c,3));g.computeBoundingBox();g.computeBoundingSphere();return g;}
}

const JAK=[0x3a6b2c,0x4f8538,0x659a42,0x82ad4c],FIG=[0x33632f,0x467a38,0x5f9042,0x76a34a],DRY=[0x6c7d34,0x879544,0xa0a752],SATIN=[0x4a7a33,0x679342,0x8fad50],PALM=[0x456f2b,0x577f35,0x365f27];
function tree(k:Sculpt,type:Species):void{
 const {rnd}=k;
 if(type==='coconut'){
  const lean=.5,at=(t:number):V=>[lean*t*t,3.7*t,.12*Math.sin(t*3)],top=at(1);
  for(let i=0;i<8;i++)k.limb(at(i/8),at((i+1)/8),.17-.011*i,.155-.011*i,i%2?0x8a7657:0x79664a);
  for(let i=0;i<14;i++)k.frond(top,i*2.4,1.75,i%3?.55:.95,i%3===0?.35:1.35,i===9?[0x8c8040,0x7a7038]:PALM,.36);
  for(let i=0;i<6;i++)k.rock([top[0]+.18*Math.cos(i*1.05),top[1]-.28,top[2]+.18*Math.sin(i*1.05)],[.1,.2,.1],i%2?0x8c9a3c:0xa07b35,i);
 }else if(type==='areca'){
  for(const [x,z,h] of [[0,0,3.6],[.42,.22,2.7],[-.3,.35,2.2]] as const){for(let i=0;i<5;i++)k.limb([x,h*i/5,z],[x,h*(i+1)/5,z],.085,.08,i%2?0x9aa07a:0x868c68,5);k.limb([x,h,z],[x,h+.4,z],.1,.05,0x6d9a42,5);for(let i=0;i<8;i++)k.frond([x,h+.36,z],i*.79+h,1.02,.42,.72,PALM,.27);}
 }else if(type==='banyan'){
  k.limb([0,0,0],[.05,1.5,0],.46,.33,0x6d5a45,8);
  for(let i=0;i<7;i++){const a=i*.9,x=Math.cos(a),z=Math.sin(a);k.limb([x*.72,0,z*.72],[x*.16,.75,z*.16],.13,.13,0x66543f,5);k.limb([0,1.35,0],[x*1.05,2.25,z*1.05],.18,.09,0x6d5a45,5);if(i%2===0){k.limb([x*1.15,0,z*1.15],[x*1.05,2.2,z*1.05],.055,.075,0x7a664f,5);}}
  k.crown([0,2.9,0],[1.05,.75,1.05],130,.36,FIG);for(let i=0;i<6;i++){const a=i*1.05;k.crown([1.05*Math.cos(a),2.5+.18*(i%2),1.05*Math.sin(a)],[.78,.55,.78],84,.33,FIG);}
  k.vines([0,2.2,0],14,1.5,1.25,0x7c6d4d);
 }else if(type==='jak'){
  k.limb([0,0,0],[.06,1.55,.03],.24,.17,0x73583d,7);for(let i=0;i<4;i++){const a=i*1.57+.4;k.limb([.05,1.25,.02],[.6*Math.cos(a),2.15,.6*Math.sin(a)],.11,.06,0x73583d,5);}
  k.crown([0,3.1,0],[.88,.85,.88],130,.34,JAK);for(let i=0;i<4;i++){const a=i*1.57+.4;k.crown([.68*Math.cos(a),2.35+.2*(i%2),.68*Math.sin(a)],[.68,.6,.68],84,.32,JAK);}
 }else if(type==='umbrella'){
  k.limb([0,0,0],[.18,1.35,0],.17,.12,0x6b5540,6);for(let i=0;i<5;i++){const a=i*1.26;k.limb([.17,1.25,0],[.17+.85*Math.cos(a),2.35,.85*Math.sin(a)],.085,.035,0x6b5540,5);k.crown([.17+.8*Math.cos(a),2.5+.1*(i%2),.8*Math.sin(a)],[.68,.24,.68],80,.26,DRY);}
  k.crown([.17,2.72,0],[.8,.26,.8],90,.26,DRY);
 }else if(type==='bamboo'){
  for(let i=0;i<13;i++){const a=i*2.4,r=.09*Math.sqrt(i)+.04,h=rnd(2.4,3.8),x=Math.cos(a),z=Math.sin(a),at=(t:number):V=>[x*(r+t*t*.62),h*t,z*(r+t*t*.62)];for(let j=0;j<4;j++)k.limb(at(j/4),at((j+1)/4),.045,.038,i%3?0x8aa04a:0xa8a858,4);for(let j=0;j<5;j++)k.frond(at(.5+j*.12),a+j*2.1,.62,.12,.36,[0x6d9440,0x86a84c],.13);}
 }else if(type==='mangrove'){
  for(let i=0;i<9;i++){const a=i*.7;k.limb([.62*Math.cos(a),0,.62*Math.sin(a)],[.1*Math.cos(a),.85,.1*Math.sin(a)],.045,.06,0x6a5140,4);}
  k.limb([0,.75,0],[0,1.5,0],.14,.1,0x6a5140,6);k.crown([0,2,0],[.85,.62,.85],120,.28,FIG);k.crown([.55,1.6,.3],[.55,.42,.55],66,.26,JAK);k.crown([-.5,1.65,-.28],[.55,.42,.55],66,.26,JAK);
 }else{
  k.limb([0,0,0],[-.05,2.1,0],.17,.1,0x8a7253,6);k.limb([-.03,1.5,0],[.42,2.3,.2],.08,.04,0x8a7253,5);k.limb([-.03,1.3,0],[-.45,2.2,-.2],.08,.04,0x8a7253,5);
  k.crown([-.05,3.15,0],[.72,.92,.72],125,.3,SATIN);k.crown([.42,2.45,.22],[.55,.5,.55],66,.28,SATIN);k.crown([-.45,2.35,-.2],[.55,.5,.55],66,.28,SATIN);
 }
}
const STONE=0xb3a58c,DARK=0x8c816f,PALE=0xd9cfb8,BRICK=0xa8714f,MOSS=0x6d7a45;
function monument(k:Sculpt,kind:number):void{
 const {rnd}=k;
 if(kind===TERRAIN.stupa){
  // An overgrown dagoba: square terrace, bell dome, square harmika and broken spire.
  k.block([0,0,0],[3.9,.34,3.9],DARK);k.block([0,.34,0],[3.5,.2,3.5],STONE);
  k.lathe([0,.54,0],[[0,1.62],[.12,1.62],[.12,1.52],[.24,1.52],[.24,1.42],[.55,1.46],[1,1.36],[1.4,1.1],[1.7,.72],[1.84,.34],[1.86,0]],PALE,22);
  k.block([0,2.36,0],[.72,.42,.72],STONE);k.lathe([0,2.78,0],[[0,.3],[.3,.24],[.32,.27],[.62,.17],[.64,.2],[.98,.08],[1.05,0]],BRICK,10);
  for(const [x,z] of [[1.75,0],[-1.75,0],[0,1.75],[0,-1.75]]){k.block([x,.34,z],[x?.4:.95,.72,x?.95:.4],STONE);k.block([x*1.03,.34,z*1.03],[x?.32:.42,.58,x?.42:.32],0x4b443a);}
  for(let i=0;i<8;i++){const a=i*.785+.39;k.block([1.75*Math.cos(a),.34,1.75*Math.sin(a)],[.16,rnd(.45,1.05),.16],STONE,a,rnd(-.08,.08));}
  k.crown([.75,1.75,.62],[.42,.24,.42],34,.2,[MOSS,0x58713a]);k.crown([-1,1.1,-.75],[.4,.22,.4],30,.19,[MOSS,0x58713a]);
 }else if(kind===TERRAIN.shrine){
  // A roofless image house with a seated figure still in place.
  k.block([0,0,0],[2.9,.3,2.9],DARK);for(let i=0;i<3;i++)k.block([0,.1*(2-i),1.45+.13*i],[.95,.1,.26],STONE);
  for(const [x,z,w,d,h] of [[-1.05,-.2,.28,2,1.5],[1.05,-.2,.28,2,1.05],[0,-1.12,2.3,.28,1.85],[-.78,.92,.8,.28,.9],[.78,.92,.8,.28,.6]]){const n=Math.round(Math.max(w,d)/.36);for(let i=0;i<n;i++){const t=(i+.5)/n-.5;k.block([x+(w>d?t*w:0),.3,z+(w>d?0:t*d)],[w>d?w/n:w,h*rnd(.72,1.06),w>d?d:d/n],i%3?BRICK:STONE);}}
  k.block([0,.3,-.55],[.95,.32,.6],STONE);k.lathe([0,.62,-.55],[[0,.42],[.14,.4],[.2,.24],[.5,.25],[.6,.17],[.64,.09],[.7,.13],[.86,.14],[.98,.06],[1.05,0]],PALE,12);
  for(const s of [-1,1]){k.block([s*.5,.3,1.32],[.24,.55,.12],PALE);k.block([s*1.2,.3,1.28],[.2,1.3,.2],STONE,0,s*.05);}
  k.crown([1.05,1.35,-.5],[.45,.28,.5],34,.2,[MOSS,0x58713a]);k.vines([-1.02,1.6,.2],7,.32,1.1,MOSS);
 }else{
  k.block([0,0,0],[1.9,.16,1.9],DARK);
  for(let i=0;i<9;i++){const x=(i%3-1)*.68,z=(Math.floor(i/3)-1)*.68,h=[1.7,1.25,1.8,.6,1.55,1.9,1.35,.35,1.6][i],lean=[0,.05,0,.16,0,-.04,0,.1,.03][i];k.block([x,.16,z],[.2,h,.2],i%2?STONE:DARK,i*.02,lean);if(h>1.3)k.block([x-lean*h,.16+h,z],[.32,.14,.32],PALE);}
  k.limb([.9,.24,.3],[-.1,.28,1],.11,.11,STONE,6);k.crown([.1,.3,-.35],[.3,.15,.3],22,.16,[MOSS,0x58713a]);
 }
}

/** Procedural tropical trees, ruins and cliff boulders. Each model is a single
 * geometry and all share one material, so a jungle costs a few draw calls. */
export class TropicalScenery {
 private material=new MeshStandardMaterial({name:'Tropical scenery',vertexColors:true,roughness:.92,side:DoubleSide});
 private embers=new MeshStandardMaterial({name:'Mara embers',vertexColors:true,emissive:0xff3a12,emissiveIntensity:.85,roughness:1,side:DoubleSide});
 private cache=new Map<string,ModelPart[]>();
 private get(key:string,build:(k:Sculpt)=>void):ModelPart[]{
  let parts=this.cache.get(key);
  if(!parts){let seed=7;for(const c of key)seed=Math.imul(seed,31)+c.charCodeAt(0)|0;const k=new Sculpt(seed);build(k);parts=[{geometry:k.geometry(),material:this.material,position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}];this.cache.set(key,parts);}
  return parts;
 }
 tree(species:Species):ModelPart[]{return this.get(species,k=>tree(k,species));}
 ruin(kind:number):ModelPart[]{
  const parts=this.get('ruin'+kind,k=>kind===TERRAIN.sigiriya?lionRock(k):kind===TERRAIN.maraWreck?maraShip(k):kind===TERRAIN.vatadage?relicHouse(k):monument(k,kind));
  if(kind===TERRAIN.maraWreck&&parts.length===1){const k=new Sculpt(3);maraEmbers(k);parts.push({geometry:k.geometry(),material:this.embers,position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]});}
  return parts;
 }
 boulder(variant:number):ModelPart[]{
  const v=variant%3;
  return this.get('boulder'+v,k=>{const c=[0x8d8577,0x7e776c,0x99907f][v];k.rock([0,0,0],[.62,.78+.2*v,.55],c,v);k.rock([.45,-.05,.3],[.36,.42,.34],c,v+2);k.rock([-.42,-.05,-.28],[.32,.34,.38],c,v+4);if(v===1)k.crown([.1,.85,0],[.4,.18,.36],26,.18,[MOSS,0x58713a]);});
 }
 metrics(){let triangles=0;for(const parts of this.cache.values())triangles+=parts[0].geometry.getAttribute('position').count/3;return{models:this.cache.size,triangles};}
 dispose():void{for(const parts of this.cache.values())for(const part of parts)part.geometry.dispose();this.material.dispose();this.embers.dispose();this.cache.clear();}
}

export interface SceneryItem {kind:'ruin'|'boulder';variant:number;x:number;y:number;tile:number;yaw:number;scale:number}
/** Fixed scenery comes from terrain codes. The caller hides unexplored tiles. */
export function terrainScenery(s:{size:number;terrain:number[]},boulders=true):SceneryItem[]{
 const items:SceneryItem[]=[],at=(x:number,y:number)=>x<0||y<0||x>=s.size||y>=s.size?TERRAIN.mountain:s.terrain[y*s.size+x];
 for(let y=0;y<s.size;y++)for(let x=0;x<s.size;x++){
  const t=at(x,y),tile=y*s.size+x,h=(Math.imul(x+5,2654435761)^Math.imul(y+9,1597334677))>>>0;
  if(t>=TERRAIN.stupa){const n=MONUMENT_SIZE[t]??1;items.push({kind:'ruin',variant:t,x:x+n/2,y:y+n/2,tile,yaw:t===TERRAIN.sigiriya?Math.PI/4*((h>>>5)%2):t===TERRAIN.maraWreck?(h>>>5)%628/100:(h>>>5)%4*Math.PI/2,scale:t===TERRAIN.maraWreck?1.42:1});}
  else if(boulders&&t===TERRAIN.mountain&&(h>>>7)%5<3&&[at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1)].some(v=>v!==TERRAIN.mountain))items.push({kind:'boulder',variant:(h>>>11)%3,x:x+.5,y:y+.5,tile,yaw:(h>>>3)%628/100,scale:.75+(h>>>13)%50/100});
 }
 return items;
}
