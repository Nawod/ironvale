import type {TribeId} from '../sim/types';
import {FigureMesh as Mesh, type V,tau,gold,edge,ink,brass,leather,pearl} from './figure-mesh';

export const dyes={
 yakka:[0x104346,0x19232a,0x34ece1,0x241d20],
 raksha:[0xb43c12,0x35282a,0xffa339,0xd8c5ab],
 naga:[0x126078,0x17425c,0x4ee0cb,0xb9b6ad],
 deva:[0x58672a,0x313d1c,0xbac348,0x68371c],
 giants:[0xb86c22,0x57341e,0xdbb689,0x533422],
 humans:[0xf7d9a2,0x32315e,0x6d79ba,0x884120]
};
export const sides=[-1,1];
export function traits(id:TribeId,worker:boolean,rider:boolean){
 const [cloth,dark,gem,coat]=dyes[id],giant=id==='giants',woman=id==='naga'||id==='deva'&&!rider||id==='raksha'&&!worker&&!rider||worker&&id==='humans';
 return {id,worker,rider,cloth,dark,gem,coat,giant,woman,skin:woman?0x99502c:giant?0x804124:0x854223};
}
export type Look=ReturnType<typeof traits>;

export function star(m:Mesh,x:number,y:number,z:number,r:number){
 m.loop(brass,x,y,z,r,.014);m.loop(edge,x,y,z,r*.9,.006);
 for(let i=0;i<8;i++){
  const a=tau*i/8,s=Math.sin(a),c=Math.cos(a);
  m.tube(i%2?brass:gold,[[x,y,z],[x+r*s*.42,y+r*c*.42,z],[x+r*s*1.15,y+r*c*1.15,z]],[r*.08,r*.14,.001],5);
  m.oval(edge,x+r*s,y+r*c,z,.016,.016,.016);
 }
 m.jewel(x,y,z,r*.2,edge);
}

export function face(m:Mesh,l:Look){
 const {id,skin,worker,woman,giant,rider,gem}=l;
 const mask=id==='yakka',hair=id==='raksha'&&rider?0xbfab96:0x1d1414;
 m.loft(skin,[[-.135,.038,.06,.035],[-.11,.069,.087,.022],[-.055,.091,.103,.008],[-.014,.101,.107],[.056,.102,.108],[.113,.082,.093],[.142,.004,.009]],16);
 m.loft(skin,[[-.053,.016,.015,.119],[-.04,.022,.018,.121],[.025,.009,.01,.103]],9);
 m.oval(0x632d21,0,-.077,.108,.028,.006,.006);
 m.oval(0xad563c,0,-.084,.108,.021,.005,.006);
 for(const d of sides){
  m.oval(skin,d*.101,-.023,-.006,.017,.031,.023);
  m.loop(gold,d*.112,-.065,.004,.016,.005,.026);
  m.oval(ink,.041*d,-.007,.101,.025,.009,.005);
  m.tube(skin,[[.019*d,-.023,.099],[.062*d,-.027,.079],[.086*d,-.052,.058]],.01);
  m.oval(mask&&!worker?gem:pearl,.041*d,-.008,.105,.019,.005,.003);
  if(!mask||worker)m.oval(ink,.04*d,-.008,.108,.006,.006,.003);
  m.tube(hair,[[.014*d,.008,.107],[.053*d,.019,.099],[.076*d,.011,.078]],[.007,.009,.002]);
 }
 m.oval(hair,0,.073,-.035,.119,.104,.124,14);
 m.oval(hair,0,-.011,-.082,.114,.124,.094);
 const bun=giant||worker||id==='yakka';
 if(bun){
  m.oval(hair,0,.138,-.132,.092,.079,.082);
  for(let i=0;i<9;i++)m.oval(i%2?hair:0x33221a,.074*Math.cos(i*.7),.163,-.131+.073*Math.sin(i*.7),.032,.035,.031);
  m.line(gold,[0,.091,-.111],[0,.107,-.114],.071);
 }
 for(let i=0;i<(m.low?7:22);i++){
  const a=i*2.4,x=.106*Math.sin(a),z=.114*Math.cos(a);
  m.oval(i%4?hair:hair===0x1d1414?0x352321:0x948171,x,.067+.02*Math.sin(i*7),z-.042,.028,.04,.035);
  if(!bun&&z<.035)m.tube(hair,[[x,.075,z-.036],[x*1.16,-.07,z-.07],[x,-.18,z-.055],[x*1.17,-.29,z-.098]],[.031,.038,.033,.009]);
 }
 if(!woman&&!mask){
  for(let i=-4;i<=4;i++){
   const x=i*.019,z=.085-.003*i*i;
   m.tube(hair,[[x,-.056,z],[x,-.11,z+.009],[x*.7,-.16-(giant||id==='raksha'?.15:.013)+.003*i*i,z+.044]],[.014,.027,.005]);
   if(giant&&i%2===0)m.oval(gold,x*.8,-.21+.003*i*i,z+.035,.019,.017,.018);
  }
  for(const d of sides)m.line(hair,[0,-.063,.12],[d*.067,-.088,.093],.011,.019);
 }
 if(mask){
  m.loft(0x17363a,[[-.156,.034,.052,.068],[-.111,.081,.08,.064],[-.043,.102,.082,.064],[-.022,.094,.075,.057]],14);
  for(const d of sides){
   m.tube(gold,[[0,-.143,.127],[d*.073,-.093,.133],[d*.093,-.035,.087]],.007);
   if(!worker){
    m.tube(0x17272a,[[0,-.032,.14],[.036*d,.04,.126],[.108*d,.069,.069],[.146*d,.122,.026]],[.015,.039,.028,.001]);
    m.tube(edge,[[0,.01,.159],[.045*d,.065,.14],[.108*d,.092,.073],[.146*d,.122,.026]],.006);
    m.tube(pearl,[[d*.063,-.091,.13],[d*.126,-.124,.175],[d*.155,-.09,.196],[d*.149,-.015,.199]],[.022,.028,.018,.001],10);
   }
  }
  if(!worker)m.jewel(0,.075,.13,.037,gem);
 }
 if(id==='naga'||woman){
  m.tube(gold,[[-.108,.05,0],[-.08,.058,.088],[0,.039,.122],[.08,.058,.088],[.108,.05,0]],.009);
  m.jewel(0,.042,.125,.017,gem);
 }
 if(id==='naga'&&!worker){
  for(let i=-2;i<=2;i++){
   const a=i*.49,x=Math.sin(a),y=Math.cos(a);
   m.tube(gold,[[0,.049,-.073],[x*.21,y*.236,-.058],[x*.306,y*.334,-.028],[x*.313,y*.346,.035]],[.027,.058,.044,.023],10,1.23);
   m.tube(0x624223,[[x*.1,y*.15,-.028],[x*.21,y*.236,-.003],[x*.302,y*.321,.014]],[.012,.041,.018]);
   m.oval(gold,x*.315,y*.342,.052,.034,.028,.046);
   m.oval(gem,x*.315,y*.342,.095,.011,.009,.008);
  }
 }
 if(id==='deva'&&!worker)for(let i=-3;i<=3;i++)m.leaf(i%2?0x778635:0xb6a164,[0,.073,-.052],[i*.092,.377-i*i*.019,-.184],.035);
 if(worker&&woman&&id!=='naga')for(let i=0;i<6;i++)m.oval(pearl,.119,.03*Math.cos(i*1.047)+.046,.03*Math.sin(i*1.047),.016,.021,.019);
}

export function torso(m:Mesh,l:Look,sheaf:boolean){
 const {id,worker,rider,skin,giant,woman,cloth,dark,gem}=l;
 const armor=!worker&&!giant&&id!=='humans',w=giant?.264:woman?.185:.218;
 const body=armor?dark:skin;
 m.loft(body,[[.89,.173,.119],[1.083,.144,.104],[1.22,.161,.114],[1.36,w,.142],[1.43,w,.116],[1.49,.083,.082],[1.5,.036,.044]],16);
 m.line(skin,[0,1.45,0],[0,1.61,.008],.076,.067);
 for(const d of sides){
  m.oval(worker&&woman?cloth:body,d*w*.44,1.356,.082,w*.558,.085,woman?.096:.071);
  for(let i=0;i<3;i++)m.oval(worker&&woman&&i===0?cloth:body,d*.052,1.26-i*.058,.099,.051,.041,.023);
  if(armor||giant&&!worker)for(let j=0;j<3;j++){
   const x=d*(w+j*.028),y=1.46-j*.049;
   m.oval(gold,x,y-.018,0,.125,.033,.162);
   m.oval(giant?leather:dark,x,y+.01,0,.121,.043,.159);
   if(giant||id==='yakka')m.tube(giant?pearl:gold,[[x,y,.072-j*.057],[x+d*.067,y+.034,.045-j*.057],[x+d*.138,y+.195,.028-j*.057]],[.049,.034,.001]);
  }
  if(id==='deva')for(let i=0;i<5;i++)m.leaf(i%2?0x667a26:0x929442,[d*.107,1.477,.01],[d*(.24+i*.018),1.329,.134-i*.066],.043);
  if(id==='yakka'&&armor)for(let j=0;j<3;j++)m.tube(gem,[[d*.02,1.245+j*.065,.148],[d*.093,1.26+j*.065,.161],[d*.127,1.232+j*.065,.141],[d*.176,1.27+j*.065,.105]],.005);
 }
 if(armor&&!m.low){
  for(const d of sides)for(let i=0;i<4;i++){
   const y=1.105+i*.041;
   m.tube(gold,[[0,y,.143],[d*.081,y+.027,.126],[d*.164,y+.07,.057]],.005);
  }
 }
 if(worker&&woman)m.loft(cloth,[[1.217,.172,.151],[1.357,.193,.188],[1.421,.176,.15]],18);
 // A diagonal pleated wrap over the chest.
 const sash=id==='humans'&&!worker?dark:cloth;
 for(let i=-3;i<=3;i++){
  const x=i*.017;
  m.tube(Math.abs(i)===3?gold:sash,[[.145+x,1.418,-.106],[.141+x,1.482,0],[.123+x,1.417,.141],[.067+x,1.33,.187],[-.112+x,1.092,.105]],Math.abs(i)===3?.008:.017);
 }
 if(id==='raksha'&&worker)m.loft(leather,[[.724,.239,.198],[1.09,.161,.143],[1.4,.186,.174]],12);
 m.tube(gold,[[-.114,1.477,.054],[-.071,1.413,.151],[0,1.382,.189],[.071,1.413,.151],[.114,1.477,.054]],.008);
 m.jewel(0,1.365,.191,.036,gem);
 const hem=rider?.842:giant?.61:worker?.247:.436;
 const skirt=id==='naga'?cloth:id==='raksha'&&worker?leather:cloth;
 const width=rider?.282:giant?.318:.281;
 const fold=(a:number,t:number)=>1+.064*Math.cos(13*a+t*2);
 const wrap=(a:number,t:number,offset=0):V=>{
  const r=fold(a,t)*(.177+(width-.177)*t+offset);
  return [Math.sin(a)*r,1.058-t*(1.058-hem+.064*Math.sin(3*a+t)),Math.cos(a)*r*.874-.042*t];
 };
 m.rings(skirt,m.low?12:52,6,(_,j,a)=>wrap(a,j/5));
 for(const [t,r] of [[.88,.006],[.966,.012],[.987,.005]])m.tube(gold,Array.from({length:53},(_,i)=>wrap(i*tau/52,t,.004)),r,4);
 for(let i=-2;i<=2;i++)m.tube(i%2?skirt:dark,[[i*.028,1.051,.138],[i*.039,.894,.171],[i*.054,hem+.051+i*i*.027,.227-i*i*.008]],[.031,.034,.048],6);
 if(!m.low&&!rider){
  for(let i=0;i<28;i++){
   const a=i*tau/28;
   m.tube(edge,[wrap(a,.944,.012),wrap(a+.111,.886,.012),wrap(a+.224,.944,.012)],.0045,4);
   const [x,y,z]=wrap(a,.986,.009);
   m.line(brass,[x,y,z],[x,y-.039,z],.005,.008);
  }
 }
 if(id==='deva'||giant||id==='naga'&&!worker)for(let i=0;i<(m.low?10:24);i++){
  const a=i*tau/(m.low?10:24);
  m.leaf(giant?i%2?0x855022:0xbd863e:id==='deva'?i%2?0x969338:0x58662a:i%2?dark:cloth,wrap(a,.1,.009),wrap(a+.31,.51+i%3*.071,.049),.042);
 }
 for(const y of [1.011,1.077])m.loft(gold,[[y,.192,.165],[y+.014,.191,.165]]);
 m.loft(id==='humans'?dark:leather,[[1.01,.186,.162],[1.08,.183,.161]]);
 m.jewel(0,1.044,.174,.061,gem);
 if(id==='naga')for(const d of sides)for(let i=0;i<12;i++){
  const a=i*.135;m.oval(pearl,d*.231*Math.sin(a),1-.155*Math.sin(a*2),.217*Math.cos(a),.014,.014,.014);
 }
 if(worker){
  if(id==='raksha'){
   for(const d of sides)m.line(leather,[d*.115,1.47,.069],[d*.107,1.243,.159],.022);
   m.oval(0x3a2119,0,.922,.191,.125,.105,.04);
   m.line(brass,[-.119,.981,.218],[.119,.981,.218],.009);
  }else{
   const pack=id==='deva';
   const x=pack?0:.201,y=pack?1.157:.926,z=pack?-.279:.034,w=pack?.187:.091;
   m.loft(0xa6682b,[[y-.141,w*.75,w*.71,z,x],[y+.106,w,w,z,x]]);
   for(let i=0;i<8;i++)m.line(i%2?brass:0x713f1c,[x,y-.139+i*.034,z],[x,y-.127+i*.034,z],w*(.78+i*.035));
   for(let i=0;i<5;i++)m.oval(i%2?0xb84b19:0x9a9c29,x+w*.5*Math.cos(i*2.4),y+.097,z+w*.5*Math.sin(i*2.4),w*.39,w*.4,w*.39);
  }
 }
 if(sheaf){
  for(let i=-4;i<=4;i++){
   const a=i*.037;
   m.tube(0xe1aa42,[[-.21,1.113,.236],[.15,1.234,.263],[.39+a,1.55-.019*i*i,.224]],.009);
   m.leaf(0xecc35b,[.31+a*.6,1.431-.014*i*i,.235],[.413+a,1.571-.019*i*i,.216],.021);
  }
 }
 if(id==='raksha'&&!worker&&!rider)star(m,0,1.436,-.28,.37);
 if(!worker){
  const cape=(t:number,a:number):V=>[(.17+t*.301)*a,1.45-t*(rider?.55:1.058)+.057*t*Math.sin(a*6),-.123-t*(rider?.82:.424)+.041*Math.cos(a*14+t)];
  m.rings(id==='humans'?dark:giant?0x704422:cloth,m.low?9:32,7,(_,j,a)=>cape(j/6,a/Math.PI-1),false);
  for(const t of [.91,.98])m.tube(gold,Array.from({length:32},(_,i)=>cape(t,i/15.5-1)),.009);
  for(const d of sides)m.tube(gold,Array.from({length:7},(_,j)=>cape(j/6,d)),.009);
  if(!m.low)for(let i=0;i<20;i++)m.tube(edge,[cape(.979,i*.1-1),cape(.91,i*.1-.95),cape(.979,i*.1-.9)],.004,4);
 }
}
