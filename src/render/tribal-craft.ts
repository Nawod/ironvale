import type {TribeId} from '../sim/types';
import type {Vec} from './lanka-geometry3d';
import {Carving,bronze,gold,ivory,team} from './yakka-carving';

export type Clan=Exclude<TribeId,'yakka'>;
// Foundation, structure, emblem field, trim, roof, second roof course.
const dyes={
 raksha:[0x813421,0x32262a,0xb42c11,bronze,0x34313a,0x4b4141],
 naga:[0xe2bf86,0xffe7b8,0x007c86,gold,0x00838c,0x11a6ae],
 deva:[0x848454,0x644025,0x2e611a,0xe4bd51,0x527f1b,0x91b733],
 giants:[0x73665b,0x453328,0x923324,ivory,0x873b26,0xa45230],
 humans:[0xaa7750,0x743d1a,0x223e72,0xe6ac5c,0xc68b42,0xf1bd67]
};
export function craft(k:Carving,id:Clan){
 const [stone,post,cloth,trim,tile,alt]=dyes[id],{line,ball,box}=k;
 const iron=id==='raksha',river=id==='naga',tree=id==='deva',rock=id==='giants',coast=id==='humans';
 const sides=[-1,1],pi=Math.PI;
 function loop(point:(i:number)=>Vec,n:number,c:number,r:number){
  for(let i=0;i<n;i++)line(c,point(i*2*pi/n),point((i+1)*2*pi/n),r);
 }
 function badge(x:number,y:number,z:number,s:number){
  const p=(a:number,b:number,d=0):Vec=>[x+a*s,y+b*s,z+d*s];
  if(iron){
   loop(t=>p(.47*Math.cos(t),.47*Math.sin(t)),12,gold,s*.066);
   for(let i=0;i<8;i++){
    const t=i*pi/4,r=i%2?.32:.58;
    line(gold,p(0,0,.04),p(r*Math.cos(t),r*Math.sin(t),.05),.19*s,.002);
   }
   ball(0xff8422,p(0,0,.1),[.18*s,.18*s,.12*s]);
  }else if(river){
   ball(gold,p(0,.19),[.71*s,.73*s,.25*s]);
   ball(cloth,p(0,.21,.07),[.55*s,.54*s,.18*s]);
   line(gold,p(.095,-.54),p(-.05,-.19,.1),s*.081,s*.18);
   line(gold,p(-.05,-.19,.1),p(0,.27,.18),s*.18,s*.25);
   ball(gold,p(0,.27,.23),[s*.33,s*.23,s*.29]);
   for(const a of sides)ball(0x231711,p(.106*a,.31,.335),[s*.047,s*.047,s*.047]);
  }else if(tree){
   for(let i=-2;i<=2;i++)ball(i%2?alt:ivory,p(i*.171,.1-i*i*.043,.06-.021*Math.abs(i)),[s*.26,s*.76,s*.13],-i*.54);
   ball(gold,p(0,-.17,.18),[.28*s,.27*s,.18*s]);
  }else if(rock){
   line(trim,p(0,-.47),p(0,.31),s*.105);
   for(const a of sides)line(trim,p(0,.31),p(.44*a,.46),s*.129);
  }else{
   for(const a of sides)for(const h of [-.22,.06]){
    line(ivory,p(0,h),p(a*.25,h+.16),s*.1);line(ivory,p(a*.25,h+.16),p(a*.48,h),s*.1);
   }
  }
 }
 function banner(x:number,y:number,z:number,w:number){
  box(cloth,x,y,z,w,w*1.62,.036);box(trim,x,y+.81*w,z,w*1.19,.04,.053);
  box(team,x,y-.732*w,z+.02,w,.14*w,.021);badge(x,y,z+.032,w*.84);
 }
 function tusk(x:number,y:number,z:number,a:number,h:number){
  const p=(t:number):Vec=>[x+a*h*(.19*t-.47*t*t),y+h*t,z+.13*h*Math.sin(pi*t)];
  for(let i=0;i<5;i++)line(i?ivory:post,p(i/5),p((i+1)/5),h*(.237-.047*i),h*(.19-.047*i));
 }
 function roof(x:number,y:number,z:number,w:number,d:number,h:number){
  if(iron){
   // Barrel vault with separate transverse ribs and raised vents.
   const arc=(u:number,t:number):Vec=>[x+w*u*.5,y+h*Math.sin(t),z+d*.5*Math.cos(t)];
   for(let i=0;i<10;i++){
    const p=arc(0,i*pi/10),q=arc(0,(i+1)*pi/10);
    box(i%2?tile:alt,x,(p[1]+q[1])/2,(p[2]+q[2])/2,w,.08,Math.hypot(q[1]-p[1],q[2]-p[2])+.025,[Math.atan2(q[1]-p[1],p[2]-q[2]),0,0]);
    for(const u of [-1,-.5,.5,1])line(bronze,arc(u,i*pi/10),arc(u,(i+1)*pi/10),.118);
   }
   for(const a of sides){
    box(bronze,x,y,z+a*d*.5,w,.115,.09);
    if(w>1.5)line(post,[x+a*w*.27,y+h-.04,z],[x+a*w*.27,y+h+.3,z],.28,.13);
   }
  }else if(rock){
   for(const a of sides){
    const length=Math.hypot(d*.5,h);
    box(tile,x,y+h*.5,z+a*d*.25,w,.096,length,[a*Math.atan2(h,d*.5),0,0]);
    for(let i=-2;i<=2;i++){
     const u=x+i*w*.24;
     line(post,[u,y+h+.073,z],[u,y,a*d*.55+z],.098);
     line(trim,[u,y+.1,a*d*.49+z],[u,y-.06,a*d*.55+z],.11,.042);
    }
   }
   line(post,[x-w*.54,y+h,z],[x+w*.54,y+h,z],.163);
  }else if(coast){
   const count=Math.ceil(w/.085);
   for(const a of sides){
    box(tile,x,y+h*.5,z+a*d*.25,w,.073,Math.hypot(h,d/2),[a*Math.atan2(h,d/2),0,0]);
    for(let i=0;i<count;i++){
     const u=x+w*((i+.5)/count-.5);
     line(i%3?alt:tile,[u,y+h+.032,z],[u,y-.034*(i%4),z+a*d*.55],.084,.12);
    }
    line(post,[x-w*.51,y+h+.04,z+a*.04],[x+w*.51,y+h+.04,z+a*.04],.114);
    for(const b of sides)line(post,[x+a*w*.46,y+h+.18,z-b*.135],[x+a*w*.46,y,z+b*d*.5],.081);
   }
  }else{
   const n=Math.ceil(w/.19),rows=tree?3:5;
   const point=(u:number,t:number,a:number):Vec=>[x+u*w*.5,y+h*((1-t)**(river?1.8:1.1)+.32*u**4),z+a*d*.5*t];
   for(const a of sides){
    for(let i=0;i<n;i++){
     const u=(i+.5)*2/n-1;
     for(let j=0;j<rows;j++){
      const p=point(u,j/rows,a),q=point(u,(j+1)/rows,a);
      const r:Vec=[a*Math.atan2(p[1]-q[1],d/(2*rows)),0,Math.atan(2.56*h*u**3/w)];
      const c=(i+j)%3?tile:alt;
      box(c,p[0],(p[1]+q[1])/2,(p[2]+q[2])/2,w/n*1.16,.082,Math.hypot(p[1]-q[1],p[2]-q[2])+.03,r);
      if(tree)ball(c,[q[0],q[1]+.021,q[2]],[w/n*1.39,.17,.33],u*.5);
     }
     for(const t of [0,1])line(tree?post:gold,point(i*2/n-1,t,a),point((i+1)*2/n-1,t,a),.1);
    }
    for(const b of sides)for(let j=0;j<rows;j++)line(trim,point(b,j/rows,a),point(b,(j+1)/rows,a),.063);
    if(river)badge(x+a*w*.49,y+h*1.36,z,.25);
   }
  }
 }
 function canopy(x:number,y:number,z:number,r:number){
  for(let i=0;i<10;i++){
   const t=i*2.4,a=r*Math.cos(t)*.68,b=r*Math.sin(t)*.68;
   line(post,[x,y-.79*r,z],[x+a,y,z+b],.21*r,.079*r);
   ball([tile,alt,0x376c23][i%3],[x+a,y+r*.091*(i%3),z+b],[.97*r,.55*r,.89*r],.3*Math.sin(t));
   if(i%2===0)line(0x527229,[x+a,y,z+b],[x+a-.06,y-r*(.57+i*.04),z+b],.058,.024);
  }
  ball(0x669629,[x,y+.29*r,z],[1.42*r,.68*r,1.28*r]);
  for(let i=0;i<28;i++){
   const t=i*2.4,u=r*(i%3===0?.48:.92);
   const h=y+r*(i%3===0?.49:.14)+.11*Math.cos(t*4);
   ball([0x83ac32,0x54781e,0x719224,0x3d691c][i%4],[x+u*Math.cos(t),h,z+u*Math.sin(t)],[.51*r,.26*r,.43*r],.52*Math.cos(t));
  }
 }
 function landmark(y:number,w:number,front:number,age:number){
  if(iron){
   for(const a of sides){
    const x=a*w*.39;
    line(post,[x,y,.34],[x,y+2.34,.34],.41,.22);
    for(const f of [.33,.58,.83])box(0xff8422,x,y+f,.551,.12,.16,.04);
    for(const h of [1.28,1.96,2.32])line(bronze,[x,y+h,.34],[x,y+h+.09,.34],.331);
   }
   const cy=y+2.48;
   for(let i=0;i<age+2;i++)loop(t=>[.9*Math.cos(t),cy+Math.sin(t)*(.22+.156*i),-.22+Math.sin(t)*(.7-.34*i)],24,gold,.047);
   ball(gold,[0,cy,-.22],[.39,.39,.39]);
  }else if(river){
   for(let i=-2;i<=2;i++)badge(i*.293,y+2.36-.091*i*i,-.04-.06*Math.abs(i),.87);
   for(const a of sides){
    const x=a*w*.351;
    line(0x66dbed,[x,y+1.19,front+.1],[x,.13,front+.48],.15,.221);
    ball(0x42b7ca,[x,.175,front+.46],[.72,.21,.66]);
    badge(x,y+1.2,front+.17,.44);
   }
  }else if(tree){
   line(post,[0,y,-.25],[0,y+2.59,-.25],.88,.53);
   canopy(0,y+2.36,-.25,w*.5);
   for(const a of sides)for(const b of sides){
    const x=a*w*.32,z=b*w*.32-.13;
    line(post,[x,1,z],[x*.78,y+2.46,z*.79],.24,.17);
    for(let i=-1;i<=1;i++)line(post,[x,1.2,z],[x+i*.345,0,z+b*.29],.23,.08);
   }
  }else if(rock){
   for(const a of sides){
    tusk(a*w*.4,y,front,a,2.26);
    box(stone,a*.58,y+.63,front,.36,1.36,.52,[0,0,a*.08]);
   }
   box(0x948374,0,y+1.33,front,1.66,.39,.59);
  }else{
   for(const a of sides){
    line(post,[0,y+2.24,-.22],[a*.66,y+2.38,-.22],.22,.18);
    line(post,[a*.66,y+2.38,-.22],[a*.98,y+2.73,-.22],.18,.05);
    line(trim,[0,y+2.35,-.22],[a*.66,y+2.49,-.22],.043);
   }
   line(post,[w*.38,y,-.55],[w*.38,y+2.6,-.55],.057);
   for(let i=0;i<7;i++)box(i===5?cloth:ivory,w*.38-.046*i,y+2.45-i*.132,-.55,.091*(i+1),.14,.027);
  }
 }
 function defense(type:'gate'|'wall'|'palisade',reinforced:boolean){
  if(type==='gate'){
   if(!rock)roof(0,2.66,0,2.11,1.56,.48);
   else box(stone,0,2.66,0,2.18,.52,1.51);
   k.radial(2,()=>{
    for(const a of sides){
     banner(a*.77,1.13,.741,.39);
     badge(a*.77,2.04,.751,.47);
     if(rock)tusk(a*.88,1.83,.712,a,1.35);
     if(tree)line(post,[a*.98,0,.751],[a*.59,2.98,.749],.25,.1);
    }
    badge(0,2.38,.505,.53);
   });return;
  }
  const z=type==='palisade'?.198:reinforced?.397:.32,h=reinforced?2.16:1.65;
  k.radial(2,()=>{
   if(!reinforced)banner(0,1.08,rock?z+.077:z,.36);
   else {badge(0,1.25,z+.09,.73);box(team,0,.585,z+.08,.26,.086,.047);}
   if(type==='wall')for(const a of sides){
    if(a===1)box(trim,0,h-.17,z,1,.07,.07);
    if(rock){
     for(let i=0;i<4;i++)box(i%2?stone:0x978470,a*.242,.26+i*h/4,z,.465,h/4-.018,.102,[0,0,.021*a]);
     if(reinforced)tusk(.35*a,1.83,z,a,.95);
    }else if(tree){
     line(post,[a*.44,0,z+.04],[a*.19,h,z+.02],.17,.08);
     for(let i=0;i<3;i++)ball(i%2?tile:alt,[a*.25,h-.34*i,z+.04],[.35,.21,.21],a*.56);
    }else if(coast){
     line(post,[a*.389,.08,z],[a*.389,h+.43,z],.155);
     if(a===1)for(const t of [h-.06,h+.2])box(post,0,t,z,1,.107,.116);
    }else if(iron){
     box(post,a*.4,h*.49,z,.134,h,.093);
     for(let i=0;i<4;i++)ball(bronze,[a*.4,.27+i*h*.226,z+.05],[.079,.079,.079]);
    }else if(reinforced)line(gold,[a*.36,.1,z],[a*.36,2.11,z],.085);
   }
  });
 }
 return {stone,post,cloth,trim,roof,badge,banner,defense,landmark,canopy,tusk};
}
