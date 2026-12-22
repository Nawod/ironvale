import {craft,type Clan} from './tribal-craft';
import {Carving,bronze,ebony,gold,ivory,light,team} from './yakka-carving';
import type {BuildingType} from '../sim/types';
import type {Vec} from './lanka-geometry3d';
import {carveLandmark,enrichBuilding} from './tribal-landmarks';

export function carveCity(k:Carving,type:BuildingType,reinforced:boolean,age:number,id:Clan|'yakka'='yakka'){
 if(type==='monument'){carveLandmark(k,id,age);return;}
 const {box,ball,line,mask,curl}=k,signs=[-1,1],pi=Math.PI;
 const style=id==='yakka'?undefined:craft(k,id);
 const timber=style?.post??0x512a18,basalt=style?.stone??0x39383d,sea=style?.cloth??0x085051;
 const emblem=(x:number,y:number,z:number,s:number)=>style?style.badge(x,y,z,s):mask(x,y,z,s);
 const banner=style?.banner??((x:number,y:number,z:number,w:number)=>{
  box(sea,x,y,z,w,w*1.65,.038);
  box(gold,x,y+w*.85,z,w*1.3,.043,.055);
  box(team,x,y-w*.75,z+.023,w,.16*w,.023);
  curl(x,y,z+.027,w*.43);
 });
 const horn=(x:number,y:number,z:number,d:number,s:number)=>{
  line(bronze,[x,y,z],[x+d*s*.12,y+s*.25,z],.32*s,.26*s);
  line(ivory,[x+d*s*.12,y+s*.25,z],[x+d*s*.22,y+s*.64,z],.265*s,.16*s);
  line(ivory,[x+d*s*.22,y+s*.64,z],[x+d*s*.15,y+s,z],.162*s,.004);
 };
 const pier=(x:number,z:number,y:number,h:number,w:number)=>{
  box(timber,x,y+h/2,z,w,h,w);
  for(const f of [.06,.17,.88,.96])box(f===.06?basalt:bronze,x,y+f*h,z,w*1.34,.055,w*1.34);
 };
 const base=(x:number,z:number,w:number,d:number,h:number)=>{
  box(basalt,x,h/2,z,w,h,d);box(ebony,x,h-.08,z,w+.04,.07,d+.04);
  box(bronze,x,h-.04,z,w+.055,.023,d+.055);
  const rows=Math.ceil(h/.26),cols=Math.ceil(w/.43);
  for(const a of signs)for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){
   const c=style?.stone??[0x555053,0x494446,0x635958][(i+r*2)%3];
   box(c,x+w*((i+.5)/cols-.5),(r+.48)*(h-.1)/rows,z+a*d/2,w/cols-.009,(h-.1)/rows-.01,.034);
   box(c,x+a*w/2,(r+.48)*(h-.1)/rows,z+d*((i+.5)/cols-.5),.034,(h-.1)/rows-.01,d/cols-.009);
  }
 };
 // Each shingle course flares at both ends. A gilded roll caps the ridge.
 const roof=style?.roof??((x:number,y:number,z:number,w:number,d:number,h:number)=>{
  const count=Math.ceil(w/.166),rows=Math.max(3,Math.ceil(h/.15));
  const lift=(u:number)=>h*.22*Math.pow(Math.abs(u),4);
  const point=(u:number,t:number,a:number):Vec=>[x+u*w*.5,y+h*(1-t)**1.45+lift(u),z+a*t*d/2];
  for(const a of signs){
   for(let i=0;i<count;i++){
    const u=(i+.5)*2/count-1;
    for(let j=0;j<rows;j++){
     const p=point(u,j/rows,a),q=point(u,(j+1)/rows,a);
     const tilt=Math.atan2(p[1]-q[1],d/(rows*2));
     box([0x703924,0x854427,0x814029,0x663322,0x874329][(i*3+j*4)%5],p[0],(p[1]+q[1])/2-j*.004,(p[2]+q[2])/2,w/count*1.02,.066,Math.hypot(p[1]-q[1],p[2]-q[2])+.057,[a*tilt,0,Math.atan((lift(u+.01)-lift(u-.01))/(w*.01))]);
    }
    for(const t of [0,1])line(t?bronze:gold,point(i*2/count-1,t,a),point((i+1)*2/count-1,t,a),t?.054:.095);
   }
   for(const b of signs){
    for(let j=0;j<rows;j++)line(gold,point(b,j/rows,a),point(b,(j+1)/rows,a),.055);
    const p=point(b,1,a);
    line(bronze,p,[p[0]+b*.08,p[1]+.16,p[2]+a*.06],.093,.007);
   }
   const end=point(a,0,1);
   curl(end[0],end[1]+.056,z+.048,.104,gold,a);
   ball(bronze,[end[0],end[1]+.056,z],[.2,.2,.094]);
  }
 });
 const pavilion=(x:number,z:number,w:number,d:number,floor:number,h:number,rise:number,open=false)=>{
  if(!open){
   box(timber,x,floor+h*.5,z,w*.82,h,d*.79);
   for(const a of signs)for(let i=-3;i<=3;i++){
    box(ebony,x+a*w*.41,floor+h*.5,z+i*.095*d,.04,h*.91,.034);
    box(ebony,x+i*.095*w,floor+h*.5,z+a*d*.398,.034,h*.91,.04);
   }
  }
  for(const a of signs){
   for(const b of signs)pier(x+a*w*.4,z+b*d*.4,floor,h+.1,.115);
   box(ebony,x,floor+h,z+a*d*.42,w,.135,.13);
   box(gold,x,floor+h+.05,z+a*d*.42,w,.028,.14);
   for(let i=0;i<7;i++){
    const t=(i+.5)/7;
    box(timber,x+a*w*.415,floor+h+rise*(1-t)**1.45*.5,z+t*d*.5,.083,.095+rise*(1-t)**1.45,d/7);
    box(timber,x+a*w*.415,floor+h+rise*(1-t)**1.45*.5,z-t*d*.5,.083,.095+rise*(1-t)**1.45,d/7);
   }
   for(const b of signs)line(bronze,[x+a*w*.4,floor+h*.65,z+b*d*.4],[x+a*w*.24,floor+h,z+b*d*.4],.063);
  }
  roof(x,floor+h+.09,z,w,d,rise);
 };
 const stairs=(z:number,w:number,h:number)=>{
  for(let i=0;i<6;i++)box(0x817570,0,h*(i+1)/12,z-i*.086,w-i*.025,h*(i+1)/6,.13);
 };
 const torch=(x:number,z:number,y:number)=>{
  line(ebony,[x,y,z],[x,y+.31,z],.16,.12);line(gold,[x,y+.28,z],[x,y+.4,z],.12,.31);
  for(const a of [-1,0,1])line(0xff8422,[x+a*.066,y+.39,z],[x+a*.08,y+.66-.09*Math.abs(a),z],.11,.004);
 };
 const lookout=(x:number,z:number,y:number,w:number)=>{
  pavilion(x,z,w,w*.95,y,w*.45,w*.28,true);
  for(const a of signs){
   box(timber,x,y+.17,z+a*w*.425,w,.14,.08);box(bronze,x,y+.25,z+a*w*.425,w,.03,.09);
   box(timber,x+a*w*.425,y+.17,z,.08,.14,w);
  }
 };
 if(style&&(type==='gate'||type==='wall'||type==='palisade'))return style.defense(type,reinforced);
 if(type==='wall'||type==='palisade'){
  const z=type==='palisade'?.19:reinforced?.39:.32;
  k.radial(2,()=>{
   if(reinforced){
    box(team,0,.585,z,.26,.086,.047);
    mask(0,1.32,z,.68);
    for(const a of signs){
     line(0x534b46,[a*.45,.1,.4],[a*.44,2.1,.32],.18,.135);
     line(gold,[a*.45,.17,.49],[a*.44,1.8,.395],.024);
     box(sea,a*.438,.54,.49,.091,.25,.038,[0,0,.09*a]);
    }
   }
   else banner(0,1.01,z,.34);
   if(type==='wall')for(const a of signs){
    if(a===1)box(bronze,0,reinforced?1.99:1.5,z,1,.05,.045);
    box(light,a*.36,reinforced?1.83:1.35,z,.081,.081,.035,[0,0,.785]);
   }
  });return;
 }
 if(type==='gate'){
  for(const a of signs){
   roof(a*.77,2.61,0,.67,1.55,.31);horn(a*.63,2.86,0,a,.44);
  }
  box(ebony,0,2.45,0,1.1,.57,.76);roof(0,2.71,0,1.21,.88,.24);
  k.radial(2,()=>{
   for(const a of signs){
    mask(a*.77,2.04,.746,.50);banner(a*.77,1.13,.741,.38);
    box(bronze,a*.51,.99,.735,.061,1.74,.08);
   }
   for(const a of signs)line(gold,[0,2.67,.42],[a*.53,2.45,.42],.084);
   curl(0,2.32,.42,.24);
  });return;
 }
 if(type==='dock'){
  const post=timber,out=1.84;
  // Dry end: a boathouse on a stone quay. Wet end: a planked pier on piles.
  base(0,-.72,2.8,1.36,.3);pavilion(-.42,-.8,1.62,1.14,.3,.74+.06*age,.5);
  for(let i=0;i<11;i++)box(i%2?0x9a7347:0x84603a,.12,.3,-.1+i*.18,1.18,.06,.165);
  for(const a of signs){
   for(const z of [.12,.95,1.7])line(post,[.12+a*.6,-.02,z],[.12+a*.6,.62,z],.13,.11);
   for(const z of [.12,.95,1.7])ball(bronze,[.12+a*.6,.64,z],[.16,.1,.16]);
   for(const [z,to] of [[.12,.95],[.95,1.7]])for(let i=0;i<4;i++){const p=(t:number):Vec=>[.12+a*.6,.56-.12*Math.sin(t*pi/4),z+(to-z)*t/4];line(ivory,p(i),p(i+1),.028);}
  }
  // A hoist swings the catch ashore.
  line(post,[1.12,.3,-.5],[1.12,1.72+.08*age,-.5],.15,.11);line(post,[1.12,1.66+.08*age,-.5],[1.0,1.5+.08*age,.62],.09,.07);line(ebony,[1.12,1,-.5],[1.06,1.55+.08*age,.06],.055);
  line(ivory,[1.0,1.5+.08*age,.6],[1.0,.92,.6],.022);ball(0x8f7f58,[1.0,.8,.6],[.36,.32,.36]);for(let i=0;i<3;i++)ball(0xa9c2c9,[.94+i*.06,.94,.56+i*.05],[.07,.06,.2]);
  for(const [x,z] of [[-1.16,.18],[-.86,.3]])line(0x9a6b3c,[x,.02,z],[x,.4,z],.28,.25);
  box(sea,-.42,.86,-.17,.46,.62,.035);emblem(-.42,.9,-.13,.42);box(team,-.42,.52,-.145,.46,.09,.03);
  if(age>1){torch(-.42+1.0,-.2,.3);banner(-1.27,1.0,-.12,.27);}
  if(age>2){for(const a of signs){line(post,[.12+a*.6,.6,out-.14],[.12+a*.6,1.42,out-.14],.09);line(gold,[.12+a*.6,1.42,out-.14],[.12,1.72,out-.14],.07);}emblem(.12,1.42,out-.1,.4);}
  return;
 }
 if(type==='capital'||type==='fortress'){
  const fort=type==='fortress',h=fort?1.42:.58,w=fort?3.63:2.85;
  base(0,-.22,w,w-.57,h);stairs(w*.5-.025,1.18,h);
  pavilion(0,-.23,w*.99,w*.73,h,1.05,.69);
  if(!style||id==='humans'||id==='naga')pavilion(0,-.22,w*.63,w*.51,h+1.54,.28,.45);
  for(const a of signs){
   const x=a*(w*.5-.26);
   banner(x,h+.59,w*.365-.16,.33);
   if(id!=='naga'){
    base(x,w*.5-.35,.43,.46,h+.12);torch(x,w*.5-.35,h+.12);
   }
   if(!style)curl(x,h*.52,w*.5-.085,.158,light);
   if(fort)for(const b of signs){
    base(a*1.48,b*1.4,.77,.77,2.3);
    lookout(a*1.48,b*1.4,2.3,.99);
   }
  }
  const front=fort?1.17:.83;
  if(style){
   box(ebony,0,h+.57,front,.85,1.16,.18);
   for(const a of signs)pier(a*.49,front,h,1.22,.134);
   box(style.trim,0,h+1.2,front,1.21,.11,.26);
   style.badge(0,h+1.34,front+.31,.5);
   style.landmark(h,w,front,age);return;
  }
  for(const a of signs){
   line(gold,[a*.72,h,front+.03],[a*.72,h+1.45,front+.03],.053);
   curl(a*.92,h+1.17,front+.035,.138,gold,a);
  }
  box(ebony,0,h+.54,front,1.22,1.12,.29);
  mask(0,h+1.11,front+.12,1.42);
  box(ebony,0,h+.32,front+.36,.59,.67,.21);
  for(const a of signs)line(gold,[a*.33,h,front+.45],[a*.33,h+.6,front+.45],.049);
  for(let j=-2;j<=2;j++)line(ivory,[j*.105,h+.74,front+.465],[j*.105,h+.61,front+.47],.086,.002);
  if(!fort){
   const cy=h+2.54;
   for(let j=0;j<2+age;j++){
    const orbit=(i:number):Vec=>{const t=i*pi/18;return [Math.cos(t)*1.04,cy+Math.sin(t)*(.37+j*.155),-.22+Math.sin(t)*(.72-j*.39)];};
    for(let i=0;i<36;i++)line(j%2?bronze:gold,orbit(i),orbit(i+1),.044);
   }
   ball(gold,[0,cy+.39,-.22],[.19,.19,.19]);
  }
  return;
 }
 if(type==='tower'){
  base(0,0,1.58,1.58,.53);
  base(0,0,1.23,1.23,1.18);
  for(const a of signs)for(const b of signs){
   pier(a*.5,b*.5,1.16,1.03,.17);
   line(basalt,[a*.76,.08,b*.76],[a*.51,1.54,b*.51],.25,.16);
  }
  box(ebony,0,2.15,0,1.58,.17,1.58);box(bronze,0,2.24,0,1.6,.05,1.6);
  lookout(0,0,2.26,1.81);
  if(style){
   style.badge(0,.63,.683,.63);
   for(const a of signs){
    banner(a*.78,1.69,.57,.35);
    if(id==='giants')style.tusk(.63*a,2.58,.57,a,1.28);
    if(id==='humans')line(timber,[a*.61,.15,.65],[-a*.61,2.14,.65],.094);
    if(id==='naga')style.badge(a*.58,3.66,.21,.52);
    if(id==='raksha')line(bronze,[a*.65,.15,.65],[a*.45,2.11,.61],.104);
   }
   if(id==='deva')style.canopy(0,3.49,0,.87);
   return;
  }
  for(const a of signs){horn(a*.43,3.48,0,a,.63);banner(a*.78,1.69,.57,.35);}
  curl(0,.63,.65,.29,light);return;
 }
 if(type==='farm'){
  pavilion(.94,-.94,.94,.95,.22,.65,.32,true);pier(-1.31,1.36,0,1.4,.063);banner(-1.1,1.08,1.36,.36);return;
 }
 if(type==='outpost'){
  base(0,0,2.76,2.65,.21);pavilion(.45,-.06,1.73,1.73,.23,.94,.56,true);
  for(const a of signs)for(const b of signs)pier(-.91+a*.31,-.61+b*.31,.18,1.52,.1);
  box(timber,-.91,1.7,-.61,.91,.12,.91);lookout(-.91,-.61,1.76,.94);
  for(const a of signs)for(let i=0;i<6;i++)line(timber,[a*(.5+i*.16),.17,1.21],[a*(.5+i*.16),.99,1.21],.21,.03);
  pier(.39,0,1.75,1.08,.06);banner(.6,2.52,0,.41);return;
 }
 if(type==='range'){
  base(0,0,2.73,2.62,.16);
  for(const a of signs){pier(a*1.18,-.67,.16,1.51,.12);banner(a*1.18,1.28,-.55,.36);}
  roof(0,1.66,-.72,2.77,.78,.29);
  for(const x of [-.78,0,.78]){
   for(const a of signs)line(timber,[x+a*.21,.16,.04],[x,1,-.22],.07);
   for(let i=0;i<5;i++)line(i%2?timber:gold,[x,.93,-.22],[x,.93,-.12+i*.014],.58-i*.12);
  }
  return;
 }
 const small=['house','storage','smithy'].includes(type),w=small?1.88:2.79,front=small?.56:.72;
 base(0,0,w,w,.29);
 pavilion(0,-.21,w,w*.79,.29,small?.84:1.19,small?.57:.79,!['house','storage'].includes(type));
 banner(-w*.38,small?.88:1.14,front,.29);
 enrichBuilding(k,id,w,front,small?1.7:2.27,age);
 if(type==='house'||type==='storage'||type==='barracks'){
  box(ebony,0,.76,front-.115,.66,1,.18);
  for(const a of signs)pier(a*.36,front,.28,1.02,.087);
  if(type==='barracks')emblem(0,1.52,front,.87);
  else if(style)style.badge(0,1.23,front+.03,.34);
  else curl(0,1.32,front+.015,.18,light);
  stairs(w/2-.06,.68,.32);
 }
 if(type==='storage')for(const a of signs)for(let i=0;i<3;i++)line(0x945527,[a*.66,.37+.155*i,.55],[a*.66,.37+.155*i,.97],.168);
 if(type==='barracks')for(const a of signs)for(let i=0;i<3;i++){
  const x=a*(.65+i*.27);
  line(timber,[x,.27,1],[x,1.18,1],.05);line(ivory,[x,1.18,1],[x,1.48,1],.1,0);
  ball(bronze,[x,.62,1.09],[.33,.56,.12]);ball(sea,[x,.62,1.14],[.27,.49,.07]);if(style)style.badge(x,.62,1.19,.25);else curl(x,.62,1.18,.11);
 }
 if(type==='market')for(const a of signs){
  const x=a*.62;box(timber,x,.53,.94,1.14,.52,.66);
  for(let j=0;j<5;j++){
   box([sea,style?.trim??bronze,style?sea:0xae3924][j%3],x-.48+j*.24,1.47,.9,.25,.06,1.16,[.24,0,0]);
   for(let i=0;i<3;i++)ball([0xdb4221,0xeaa833,0x68911e][i],[x-.43+j*.21,.86,.76+.18*i],[.21,.2,.2]);
  }
  for(const b of signs)pier(x+b*.54,1.31,.28,1.1,.066);
 }
 if(type==='stable'){
  for(const a of signs)for(const h of [.58,.9])box(timber,a*.68,h,1,.99,.092,.09);
  for(const x of [-1.13,0,1.13])pier(x,1,.26,.92,.1);
  ball(0x854427,[.5,.76,.012],[.64,.81,1.35]);
  line(0x854427,[.5,.72,.28],[.5,1.25,.65],.45,.32);
  ball(timber,[.5,1.22,.82],[.37,.42,.61]);
  for(const a of signs)line(timber,[.5+a*.11,1.37,.69],[.5+a*.15,1.59,.68],.12,0);
  box(gold,.5,1.25,1.064,.31,.055,.085);
  box(0xc59438,-.59,.55,.69,.74,.54,.75);
 }
 if(type==='smithy'){
  box(basalt,.34,.91,-.08,.77,1.32,.83);box(basalt,.34,1.85,-.08,.43,1.22,.47);
  box(ebony,.34,2.46,-.08,.56,.12,.56);box(ebony,.34,.71,.349,.55,.58,.05);
  torch(.34,.46,.29);line(timber,[-.32,.27,.64],[-.32,.68,.64],.39);box(0x827a74,-.32,.76,.64,.67,.18,.28);
 }
 if(type==='workshop'){
  box(timber,0,.47,.89,1.96,.16,.71);
  for(const a of signs)line(timber,[a*.69,.48,.86],[0,1.59,.86],.155);
  line(bronze,[-1.04,.96,.86],[1,2.01,.86],.122);
  line(timber,[1,2,.86],[1,1.34,.86],.035);ball(basalt,[1,1.25,.86],[.47,.49,.47]);
 }
}
