import type {TribeId} from '../sim/types';
import type {Vec} from './lanka-geometry3d';
import {craft} from './tribal-craft';
import {basalt,bronze,ebony,gold,ivory,light,sea,team,timber,type Carving} from './yakka-carving';

const pi=Math.PI,sides=[-1,1];
/** Original wonders, one per tribe. Everything stays inside a 3x3 footprint;
 * later ages add a course of ornament rather than a different silhouette. */
export function carveLandmark(k:Carving,id:TribeId,age:number){
 const {box,ball,line}=k,art=id==='yakka'?undefined:craft(k,id);
 const ring=(x:number,y:number,z:number,r:number,w:number,c:number,n=20)=>{for(let i=0;i<n;i++){const p=(j:number):Vec=>[x+r*Math.cos(j*2*pi/n),y,z+r*Math.sin(j*2*pi/n)];line(c,p(i),p(i+1),w);}};
 const terrace=(w:number,h:number,y:number,c:number,trim:number)=>{box(c,0,y+h/2,0,w,h,w);box(trim,0,y+h-.03,0,w+.05,.06,w+.05);};
 const steps=(z:number,w:number,h:number,c:number)=>{for(let i=0;i<5;i++)box(c,0,h*(i+1)/10,z-i*.075,w,h*(i+1)/5,.1);};
 const ribbon=(x:number,y:number,z:number,h:number)=>{line(ebony,[x,0,z],[x,y,z],.05);box(team,x,y-h/2-.04,z+.03,.26,h,.03);box(gold,x,y-.02,z+.03,.33,.045,.05);};
 if(id==='yakka'){
  terrace(2.86,.28,0,basalt,bronze);steps(1.42,1,.28,0x5c5553);
  // Three stacked mask galleries, each face turned to a quarter.
  for(let j=0;j<2+(age>1?1:0);j++){
   const y=.28+j*.86,w=1.78-j*.38;
   box(timber,0,y+.36,0,w*.8,.72,w*.8);
   for(const a of sides)for(const b of sides){line(ebony,[a*w*.45,y,b*w*.45],[a*w*.42,y+.78,b*w*.42],.13,.1);line(gold,[a*w*.45,y+.1,b*w*.45],[a*w*.45,y+.16,b*w*.45],.18);}
   box(ebony,0,y+.8,0,w*1.16,.08,w*1.16);box(bronze,0,y+.86,0,w*1.2,.035,w*1.2);
   k.radial(4,()=>{k.mask(0,y+.39,w*.43,.7-.13*j);for(const a of sides){line(bronze,[a*w*.58,y+.84,w*.58],[a*w*.66,y+1.02,w*.66],.09,.002);}});
  }
  const top=.28+(age>1?3:2)*.86;
  line(ebony,[0,top,0],[0,top+.36,0],.7,.2);ball(light,[0,top+.48,0],[.28,.3,.28]);
  k.radial(4,()=>{line(ivory,[.13,top+.24,.13],[.27,top+.5,.27],.09,.05);line(ivory,[.27,top+.5,.27],[.17,top+.78,.17],.05,.002);});
 }else if(id==='raksha'){
  terrace(2.86,.24,0,art!.stone,bronze);terrace(2.1,.3,.24,art!.post,bronze);steps(1.42,.9,.24,0x9b7463);
  line(art!.stone,[0,.54,0],[0,1.5,0],1.3,1.02);for(const y of [.72,1.1,1.46])ring(0,y,0,.6-.07*(y-.7),.06,gold);
  // An armillary sphere on a stepped drum, with braziers at the corners.
  const cy=2.42,r=.78;
  for(let j=0;j<2+age;j++){const t=j*pi/(2+age);for(let i=0;i<24;i++){const p=(n:number):Vec=>{const a=n*pi/12;return [r*Math.cos(a)*Math.cos(t),cy+r*Math.sin(a),r*Math.cos(a)*Math.sin(t)];};line(j%2?bronze:gold,p(i),p(i+1),.05);}}
  ring(0,cy,0,r*1.08,.075,gold,28);ball(0xff8422,[0,cy,0],[.42,.42,.42]);
  for(const a of sides)line(bronze,[a*.58,1.46,0],[a*.8,cy,0],.12,.07);
  for(const a of sides)for(const b of sides){line(art!.post,[a*1.2,.24,b*1.2],[a*1.2,.8,b*1.2],.2,.13);ball(bronze,[a*1.2,.86,b*1.2],[.34,.17,.34]);line(0xff8422,[a*1.2,.88,b*1.2],[a*1.2,1.2,b*1.2],.17,.003);}
  k.radial(4,()=>art!.badge(0,.93,.66,.42));
 }else if(id==='naga'){
  // A stepped bathing pool guarded by hooded serpents.
  terrace(2.88,.2,0,art!.stone,gold);
  for(let j=0;j<3;j++)k.radial(4,()=>box(j%2?0xf3d9ae:art!.stone,0,.27+j*.13,1.28-j*.17,2.88-j*.34-.02,.14,.19));
  box(0x18a9b8,0,.31,0,1.9,.05,1.9);ring(0,.35,0,.62,.035,0x9ff0ee,20);ring(0,.35,0,.36,.03,0x9ff0ee,16);
  line(art!.stone,[0,.2,0],[0,.78,0],.42,.3);ball(gold,[0,.86,0],[.74,.16,.74]);
  for(let i=0;i<8;i++){const a=i*pi/4;line(0x9ff0ee,[.3*Math.cos(a),.86,.3*Math.sin(a)],[.52*Math.cos(a),.36,.52*Math.sin(a)],.05,.08);}
  const hood=(x:number,z:number,s:number)=>{for(let i=0;i<9;i++){const a=i*.55;line(i%2?art!.cloth:gold,[x+.2*s*Math.cos(a),.62+i*.05*s,z+.2*s*Math.sin(a)],[x+.2*s*Math.cos(a+.55),.67+i*.05*s,z+.2*s*Math.sin(a+.55)],.17*s);}line(gold,[x,.95*s+.1,z],[x,1.45*s,z+.06],.2*s,.17*s);for(let i=-2;i<=2;i++)art!.badge(x+i*.13*s,1.62*s-Math.abs(i)*.05*s,z+.09-Math.abs(i)*.02,.42*s);};
  for(const a of sides){hood(a*1.13,1.13,.86+.09*age);hood(a*1.13,-1.13,1.05+.12*age);}
  line(gold,[0,.92,0],[0,1.5+.12*age,0],.14,.09);art!.badge(0,1.75+.12*age,.04,.72);
 }else if(id==='deva'){
  terrace(2.86,.26,0,art!.stone,art!.trim);terrace(2.2,.2,.26,0x9a9a68,art!.trim);steps(1.42,.8,.26,0xa8a874);
  line(art!.post,[0,.4,0],[.05,2.05,.02],.72,.42);
  for(let i=0;i<8;i++){const a=i*pi/4+.2,r=.62+.12*(i%3);line(art!.post,[r*Math.cos(a),.42,r*Math.sin(a)],[r*.92*Math.cos(a),2.1,r*.92*Math.sin(a)],.13,.08);line(art!.post,[.2*Math.cos(a),.62,.2*Math.sin(a)],[.7*Math.cos(a),.44,.7*Math.sin(a)],.24,.06);}
  art!.canopy(0,2.35,0,1.02+.05*age);
  k.radial(4,()=>{for(const a of sides){line(art!.post,[a*1,.46,1],[a*1,.95,1],.1);line(gold,[a*1,.95,1],[a*1,1.02,1],.15);}for(const y of [.66,.86])line(gold,[-1,y,1],[1,y,1],.05);if(age>1)for(let i=-2;i<=2;i++)box([0xe5a74c,0xc23322,ivory,0x2f6db4,0xe5a74c][i+2],i*.34,.74,1.02,.2,.2,.02);});
 }else if(id==='giants'){
  terrace(2.84,.2,0,art!.stone,art!.post);
  for(let i=0;i<7;i++){
   const a=i*2*pi/7+pi/14,x=1.05*Math.cos(a),z=1.05*Math.sin(a),h=1.55+.32*((i*5)%3);
   box(i%2?0x8a7b6e:art!.stone,x,.2+h/2,z,.44,h,.32,[0,-a+pi/2,.05*((i%3)-1)]);box(0x9d8d7f,x,.2+h,z,.36,.13,.26,[0,-a+pi/2,0]);
   if(i%2===0){const b=(i+1)*2*pi/7+pi/14;box(0x978472,1.05*(Math.cos(a)+Math.cos(b))/2,2.05,1.05*(Math.sin(a)+Math.sin(b))/2,.95,.24,.36,[0,-(a+b)/2+pi/2,0]);}
  }
  // A leaning colossus of piled boulders, crowned with tusks.
  for(let j=0;j<3+(age>1?1:0);j++)ball([0x7d6f63,0x94867a,0x6e6157,0x8d7e70][j],[.04*(j%2?1:-1),.52+j*.5,0],[1.05-j*.17,.68-j*.05,.98-j*.16],.12*j);
  const top=.7+(age>1?4:3)*.5;for(const a of sides)art!.tusk(a*.22,top-.1,0,a,.92);
  art!.badge(0,1.05,.52,.5);
 }else{
  terrace(2.86,.22,0,art!.stone,art!.trim);terrace(2.1,.28,.22,ivory,art!.trim);steps(1.42,.9,.22,0xcaa27a);
  // Whitewashed tiers of lamp niches, lit all the way to the finial.
  const tiers=4+age;
  for(let j=0;j<tiers;j++){
   const y=.5+j*.37,w=.98-j*.092;line(ivory,[0,y,0],[0,y+.31,0],w,w*.93);ring(0,y+.33,0,w*.5,.075,art!.trim,14);
   for(let i=0;i<8;i++){const a=i*pi/4+j*.3;ball(0xff8422,[w*.55*Math.cos(a),y+.41,w*.55*Math.sin(a)],[.075,.11,.075]);}
  }
  const top=.5+tiers*.37;line(gold,[0,top,0],[0,top+.46,0],.24,.03);ball(gold,[0,top+.1,0],[.3,.2,.3]);
  for(const a of sides)for(const b of sides){line(art!.post,[a*1.2,.22,b*1.2],[a*1.2,1.1,b*1.2],.1);ball(0xff8422,[a*1.2,1.2,b*1.2],[.16,.22,.16]);line(art!.post,[a*1.2,1.05,b*1.2],[a*.5,1.7,b*.5],.02);}
  k.radial(4,()=>art!.badge(0,.4,1.07,.34));
 }
 for(const a of sides)ribbon(a*1.3,1.45,1.3,.62);
 void sea;
}

/** Ornament each building gains as its city advances: lamps and jars in the
 * second age, gilded finials, garlands and carved balustrades in the third. */
export function enrichBuilding(k:Carving,id:TribeId,w:number,front:number,height:number,age:number){
 if(age<2)return;
 const {ball,line,box}=k,trim=id==='yakka'?bronze:craft(k,id).trim,post=id==='yakka'?ebony:craft(k,id).post,x=w*.44,z=w*.44;
 for(const a of sides){
  line(post,[a*x,.29,z],[a*x,.95,z],.07);ball(id==='yakka'?light:0xff8422,[a*x,1.03,z],[.13,.17,.13]);box(trim,a*x,1.13,z,.17,.035,.17);
  ball(0xa95c36,[a*(x-.24),.4,z],[.19,.23,.19]);line(0x7b3f25,[a*(x-.24),.49,z],[a*(x-.24),.55,z],.1,.13);
 }
 if(age<3)return;
 for(let i=-4;i<4;i++){const p=(n:number):Vec=>[n*w*.09,height*.86-.14*(1-(n/4)**2),front+.09];line([gold,0xc84a2c][Math.abs(i)%2],p(i),p(i+1),.055);}
 for(const a of sides){
  line(gold,[a*w*.36,height,-.2],[a*w*.36,height+.32,-.2],.12,.004);ball(gold,[a*w*.36,height+.05,-.2],[.17,.13,.17]);
  for(let i=0;i<4;i++){const u=-w*.4+i*w*.2;line(trim,[a*w*.485,.29,u],[a*w*.485,.52,u],.07);}
  line(trim,[a*w*.485,.53,-w*.42],[a*w*.485,.53,w*.24],.06);
 }
}
