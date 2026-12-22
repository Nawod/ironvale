import type {Sculpt} from './tropical-scenery3d';

type V=[number,number,number];
const STONE=0xb3a58c,DARK=0x7d7263,PALE=0xdccfb4,BRICK=0xa8623f,MOSS=[0x6d7a45,0x58713a],LEAF=[0x3f7030,0x568a3b,0x6f9f48];
const TAU=Math.PI*2;

/** Sigiriya: a sheer streaked rock crowned with palace terraces, entered between
 * the lion's paws. */
export function lionRock(k:Sculpt):void{
 const {rnd}=k,sides=44,rows:[number,number][]=[[0,4.05],[.5,3.9],[1.1,3.84],[1.9,3.9],[2.7,4],[3.5,4.08],[4.2,4.06],[4.7,3.86],[4.95,3.5]];
 const reach=(r:number,h:number,t:number)=>r*(1+.045*Math.sin(t*3+.6)+.04*Math.sin(t*7+h*.7)+.03*Math.sin(t*17+h*2.4));
 const at=(row:[number,number],i:number):V=>{const t=i/sides*TAU,r=reach(row[1],row[0],t);return[r*Math.cos(t),row[0]+.07*Math.sin(t*5+row[1]*9),r*.84*Math.sin(t)-.25];};
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<sides;i++){
  // Rain has drawn dark and pale streaks down the orange gneiss.
  const streak=Math.sin(i*1.9)+.6*Math.sin(i*4.3+1),color=j<1?0x85735c:streak>1.05?0x5e5247:streak>.5?0x94714f:streak<-.85?0xcbb18a:j>5?0xa68c68:0xb08c62;
  const a=at(rows[j],i),b=at(rows[j],i+1),c=at(rows[j+1],i),d=at(rows[j+1],i+1),shade=rnd(.86,1.08);k.tri(a,c,b,color,shade);k.tri(b,c,d,color,shade*.96);
 }
 const rim=rows[rows.length-1],top=4.95;
 for(let i=0;i<sides;i++)k.tri(at(rim,i),[0,top+.1,-.25],at(rim,i+1),i%5?0x7f8f4a:0x95894f,rnd(.92,1.08),[0,1,0]);
 // Palace foundations step across the summit around a rock-cut pool.
 for(const [x,z,w,d,h] of [[-1.25,-.7,1.7,1.5,.42],[-1.25,-.7,1.2,1.05,.68],[.95,-1.15,1.5,.95,.34],[1.15,.55,1.35,1.1,.26],[-.9,.95,1.35,.7,.24]])k.block([x,top,z],[w,h,d],h>.5?PALE:BRICK);
 k.block([.95,top+.34,-1.15],[1.15,.05,.62],0x3f8d9b);
 for(const [x,z] of [[-1.7,-1.1],[-.8,-1.1],[-1.7,-.3],[-.8,-.3]])k.block([x,top+.68,z],[.13,rnd(.35,.7),.13],STONE);
 k.block([-1.25,top+.68,-.7],[.5,.42,.5],BRICK);
 for(const [x,z,s] of [[1.95,-.35,.5],[.15,.35,.42],[-2.1,.45,.46],[.2,-1.75,.4]]){k.limb([x,top,z],[x+.05,top+.55,z],.06,.04,0x6d5a45,5);k.crown([x+.05,top+.82,z],[s,s*.72,s],46,.17,LEAF);}
 // The plaster gallery of the mirror wall climbs the western face.
 for(let i=0;i<15;i++){const t=1.9+i*.085,h=1.75+i*.055,r=reach(3.92,h,t)+.12;k.block([r*Math.cos(t),h,r*.84*Math.sin(t)-.25],[.13,.42,.3],i%4?0xe0b77c:0xeccf9d,t);}
 // Lion gate: two great paws flank the brick stair.
 for(const s of [-1,1]){
  k.block([s*1.12,0,3.4],[.98,.95,1.25],0xb98a58);k.rock([s*1.12,.5,3.5],[.62,.8,.8],0xc2935d,s+2);
  for(let i=-1;i<=1;i++){k.rock([s*1.12+i*.31,.02,4.2],[.21,.46,.36],0xcf9f66,i+3);k.limb([s*1.12+i*.31,.24,4.42],[s*1.12+i*.31,.05,4.66],.075,.012,0xf0e3c4,5);}
 }
 for(let i=0;i<9;i++)k.block([0,0,4.3-i*.13],[1.02,.14+i*.15,.16],i%2?PALE:STONE);
 k.block([0,1.3,3.15],[1.05,.95,.3],0x33291f);k.block([0,2.2,3.22],[1.5,.24,.36],BRICK);
 const stair:V[]=[[.1,2.2,3.15],[1.35,2.9,2.95],[.2,3.6,3.2],[1.1,4.4,3.05],[.55,5.02,2.5]];
 for(let i=1;i<stair.length;i++){k.limb(stair[i-1],stair[i],.05,.05,0x584c40,4);for(let j=0;j<6;j++){const t=j/6,p=stair[i-1].map((v,n)=>v+(stair[i][n]-v)*t) as V;k.block([p[0],p[1],p[2]+.03],[.24,.045,.16],0x8d7a62);}}
 // Boulder gardens and jungle gather at the foot.
 for(let i=0;i<13;i++){const t=i*2.4,r=4.15+rnd(0,.4),x=r*Math.cos(t),z=r*.93*Math.sin(t);if(z>1.6&&Math.abs(x)<2.9)continue;
  if(i%2)k.rock([x,-.05,z],[rnd(.34,.6),rnd(.4,.85),rnd(.34,.55)],i%3?0x9c7a58:0x82705c,i);else{k.limb([x,0,z],[x,.85,z],.09,.06,0x6d5a45,5);k.crown([x,1.25,z],[.6,.5,.6],58,.21,LEAF);}}
 k.crown([-3.2,2.9,1.55],[.4,.26,.36],26,.17,MOSS);k.crown([3.5,3.7,.9],[.36,.24,.4],24,.17,MOSS);k.vines([2,4.9,2.3],8,.7,1.3,0x6d7a45);
}

/** A ringed relic house: two circles of leaning columns about a low dagoba. */
export function relicHouse(k:Sculpt):void{
 const {rnd}=k;
 k.lathe([0,0,0],[[0,2.42],[.3,2.42],[.3,2.05],[.62,2.05],[.62,0]],STONE,28);
 k.lathe([0,.62,0],[[0,.82],[.1,.82],[.1,.74],[.42,.76],[.74,.55],[.92,.22],[.95,0]],PALE,20);k.block([0,1.52,0],[.32,.2,.32],STONE);k.lathe([0,1.72,0],[[0,.13],[.42,.03],[.44,0]],BRICK,8);
 for(const [r,n,h] of [[1.18,10,1.55],[1.82,16,1.15]])for(let i=0;i<n;i++){
  const t=(i+.5)/n*TAU,x=r*Math.cos(t),z=r*Math.sin(t);if(Math.abs(Math.sin(t*2))<.24&&r>1.5)continue;
  const broken=rnd()<.3,tall=broken?h*rnd(.25,.6):h;k.limb([x,.62,z],[x+rnd(-.05,.05),.62+tall,z+rnd(-.05,.05)],.075,.065,i%3?PALE:STONE,8);if(!broken)k.block([x,.62+tall,z],[.24,.11,.24],STONE,t);
 }
 for(let i=0;i<30;i++){const t=i/30*TAU;if(Math.abs(Math.sin(t*2))<.24)continue;k.block([1.5*Math.cos(t),.62,1.5*Math.sin(t)],[.13,rnd(.25,.72),.33],BRICK,t);}
 for(let i=0;i<4;i++){const t=i*Math.PI/2,c=Math.cos(t),s=Math.sin(t);for(let j=0;j<4;j++)k.block([c*(2.5-j*.13),0,s*(2.5-j*.13)],[c?.15:.72,.15+j*.15,c?.72:.15],j%2?PALE:STONE);
  for(const d of [-1,1])k.block([c*2.36-s*d*.5,0,s*2.36+c*d*.5],[.17,.72,.17],PALE,t);
  // Half-round moonstone at each stair.
  for(let j=0;j<7;j++){const a=t-Math.PI/2+(j+.5)*Math.PI/7;k.tri([c*2.44,.03,s*2.44],[c*2.44+.34*Math.cos(a-.24),.03,s*2.44+.34*Math.sin(a-.24)],[c*2.44+.34*Math.cos(a+.24),.03,s*2.44+.34*Math.sin(a+.24)],j%2?DARK:0x958a78,1,[0,1,0]);}}
 k.crown([-1.35,1.1,1.05],[.44,.26,.4],34,.18,MOSS);k.crown([1.6,.85,-1.1],[.36,.2,.36],26,.16,MOSS);
}

const HULL=0x2b2632,PLATE=0x383141,IRON=0x4a4353;
const spine=(t:number):V=>[-2.05+4.1*t,.15+1.15*Math.sin(t*Math.PI*.86+.22),.34*Math.sin(t*4)];
/** A Mara raider that fell from the sky: a broken horned hull, ribs open. */
export function maraShip(k:Sculpt):void{
 const {rnd}=k,n=16,ring=11,girth=(t:number)=>.18+.86*Math.sin(Math.PI*Math.min(1,t*.92+.06))**.8;
 for(let i=0;i<18;i++){const a=i/18*TAU,b=(i+1)/18*TAU,r=(j:number)=>2.25+.16*Math.sin(j*2.3);k.tri([0,.03,0],[r(i)*Math.cos(a),.02,r(i)*Math.sin(a)],[r(i+1)*Math.cos(b),.02,r(i+1)*Math.sin(b)],i%3?0x3b322d:0x2c2523,rnd(.85,1.1),[0,1,0]);}
 const at=(i:number,j:number):V=>{const t=i/n,c=spine(t),a=j/ring*TAU,r=girth(t);return[c[0],Math.max(.02,c[1]+r*.78*Math.sin(a)),c[2]+r*Math.cos(a)];};
 for(let i=0;i<n;i++)for(let j=0;j<ring;j++){
  // The back is torn away amidships, where the furnace still smoulders.
  if(i>5&&i<11&&j>=1&&j<=4)continue;const color=i%4===0?IRON:j%5===0?PLATE:HULL,shade=rnd(.94,1.08);k.tri(at(i,j),at(i+1,j),at(i+1,j+1),color,shade);k.tri(at(i,j),at(i+1,j+1),at(i,j+1),color,shade);
 }
 for(let i=6;i<=11;i++)for(const s of [-1,1]){const c=spine(i/n),r=girth(i/n);let last:V=[c[0],c[1]+.2,c[2]+s*r];for(let j=1;j<=5;j++){const a=j/5*1.25,p:V=[c[0]+rnd(-.03,.03),c[1]+.2+r*1.15*Math.sin(a),c[2]+s*r*(Math.cos(a)+.08)];k.limb(last,p,.075-.008*j,.067-.008*j,IRON,5);last=p;}}
 // Prow horns, fins and a shattered mast.
 for(const s of [-1,1]){let a:V=[1.7,.9,s*.3];for(const b of [[2.1,1.35,s*.62],[2.32,1.95,s*.6],[2.22,2.5,s*.36]] as V[]){k.limb(a,b,b[1]>2.4?.09:.15,b[1]>2.4?.01:.1,HULL,6);a=b;}
  for(const [x,l] of [[-1.2,1],[-.3,1.25],[.75,.95]]){const c=spine((x+2.05)/4.1),tip:V=[x-.65,c[1]+.35,c[2]+s*(.7+l)];k.tri([x-.3,c[1]+.12,c[2]+s*.6],[x+.35,c[1]+.12,c[2]+s*.6],tip,PLATE,1);k.limb([x+.35,c[1]+.12,c[2]+s*.6],tip,.06,.02,IRON,4);}}
 k.limb([-.75,1.1,0],[-1.25,2.75,.35],.13,.06,HULL,6);k.limb([-1.22,2.65,.33],[-.35,2.9,.75],.06,.02,IRON,5);k.tri([-1.2,2.6,.33],[-.35,2.9,.75],[-.75,1.65,.62],0x6d1c22,1);k.tri([-1.2,2.6,.33],[-.75,1.65,.62],[-1,1.8,.22],0x4f1519,1);
 for(let i=0;i<9;i++){const a=i*2.4,r=rnd(1.5,2.2);k.rock([r*Math.cos(a),-.03,r*Math.sin(a)],[rnd(.12,.28),rnd(.14,.4),rnd(.12,.26)],i%2?PLATE:0x4b423c,i);}
 k.crown([-1.75,.55,.75],[.4,.2,.35],24,.16,MOSS);
}
/** Self-lit so the furnace and cracks still burn at night. */
export function maraEmbers(k:Sculpt):void{
 const c=spine(.52);k.rock([c[0],c[1]-.12,c[2]],[.34,.55,.34],0xff3414,1);k.rock([c[0],c[1]+.05,c[2]],[.2,.5,.2],0xffa23c,4);
 for(const s of [-1,1])for(let i=0;i<4;i++){const t=.12+i*.055,p=spine(t),q=spine(t+.05);k.limb([p[0],p[1]+.05,p[2]+s*(.42+i*.1)],[q[0],q[1]+.2-(i%2)*.24,q[2]+s*(.5+i*.1)],.035,.02,0xff4a1c,4);}
 for(let i=0;i<7;i++){const a=i*.9+.3,r=1.1+.22*i%1;k.limb([a>3?-.9*r:.8*r,.045,Math.sin(a)*1.5],[Math.cos(a)*1.9,.045,Math.sin(a*1.3)*1.9],.025,.012,0xf0381a,3);}
}
