import {BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Vector3} from 'three';
import {YakkaBank,bronze,gold,ivory,light,team,ebony,timber,sea,basalt,type Carving} from './yakka-carving';
import type {ModelPart} from './models3d';
import type {SpecialUnit} from '../sim/arsenal';
import type {Vec} from './lanka-geometry3d';

const sides=[-1,1],ember=0xff8422;
function ring(k:Carving,x:number,y:number,z:number,r:number,c:number,axis:'x'|'y'|'z',width:number){
 const point=(a:number):Vec=>{
  const u=r*Math.cos(a),v=r*Math.sin(a);
  return axis==='x'?[x,y+u,z+v]:axis==='y'?[x+u,y,z+v]:[x+u,y+v,z];
 };
 for(let i=0;i<16;i++)k.line(c,point(i*Math.PI/8),point((i+1)*Math.PI/8),width);
}
function engine(k:Carving,sun:boolean){
 const wood=sun?0x381e16:timber;
 for(const d of sides){
  k.box(wood,d*.34,.55,0,.2,.22,1.94);
  k.box(gold,d*.34,.55,.95,.21,.23,.1);
  k.line(bronze,[d*.34,.6,-.7],[0,1.07,.15],.14);
  k.box(team,d*.46,.62,0,.05,.32,.4);
 }
 for(let i=-2;i<=2;i++)k.box(i%2?wood:timber,i*.154,.7,0,.148,.18,1.72);
 for(const d of sides){
  // Brass trunnions, braced uprights and a transverse winch.
  k.line(bronze,[d*.34,.8,.39],[d*.34,1.37,.04],.108);
  k.line(wood,[d*.34,.8,-.46],[d*.34,1.37,.04],.116);
  k.line(gold,[d*.24,1.29,.05],[d*.43,1.29,.05],.119);
  k.line(bronze,[d*.3,.8,-.62],[d*.3,1.04,-.62],.075);
 }
 if(!sun){
  k.box(timber,0,1,0,.32,.28,2.22);
  for(const d of sides){
   skin(k,timber,[[0,1,.79,.114,.12],[d*.61,1,.754,.103,.103],[d*.91,1,.6,.09,.081],[d*1.27,1,.16,.057,.042],[d*1.36,1,-.04,.028,.046]],[0,1,0]);
   for(let i=0;i<5;i++)k.line(i%2?bronze:ivory,[d*.68,.803+i*.08,.69],[d*.68,.894+i*.08,.69],.247);
   k.line(gold,[d*1.318,1,.042],[d*1.37,1,-.05],.104);
   k.line(gold,[d*.14,1.14,-1],[d*.14,1.14,1.11],.045);
  }
 }
}
// Each section stores the spine position, lateral radius and depth.
// Parallel transport keeps the skin from flipping around tight bends.
type Section=[number,number,number,number,number];
function skin(k:Carving,color:number,sections:Section[],axis:Vec=[1,0,0]){
 const spine=new CatmullRomCurve3(sections.map(([x,y,z])=>new Vector3(x,y,z)));
 const across=new Vector3(...axis),normal=new Vector3(),pos:number[]=[],indices:number[]=[];
 const n=(sections.length-1)*3,m=12;
 for(let i=0;i<=n;i++){
  const t=i/n,p=spine.getPoint(t),dir=spine.getTangent(t);
  across.addScaledVector(dir,-across.dot(dir)).normalize();
  normal.crossVectors(dir,across);
  const j=Math.min(sections.length-2,Math.floor(i/3)),u=i/3-j;
  const radius=(a:3|4)=>sections[j][a]*(1-u)+sections[j+1][a]*u;
  for(let h=0;h<m;h++){
   const a=h*2*Math.PI/m,v=p.clone().addScaledVector(across,Math.cos(a)*radius(3)).addScaledVector(normal,Math.sin(a)*radius(4));
   pos.push(v.x,v.y,v.z);
   if(i){const b=i*m+h,c=i*m+(h+1)%m;indices.push(b-m,c-m,b,c-m,c,b);}
  }
 }
 for(let j=1;j<m-1;j++)indices.push(0,j+1,j,n*m,n*m+j,n*m+j+1);
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();
 k.shape(g,color,[0,0,0],[1,1,1]);g.dispose();
}
function coilBase(k:Carving){
 const coil:Section[]=[];
 for(let i=0;i<24;i++){
  const t=i/23,a=t*3.55*Math.PI-.2,r=.94-t*.58,w=Math.min(.188,.018+i*.034);
  coil.push([Math.cos(a)*r,.07+w*.52+t*t*.37,Math.sin(a)*r-.22,w,w]);
 }
 coil.push([.22,.66,-.19,.206,.18],[.04,.81,.1,.218,.165]);
 skin(k,0x103e3c,coil,[0,1,0]);
}
function hood(k:Carving){
 const coil:Section[]=[[.22,.66,-.19,.206,.18],[.04,.81,.1,.218,.165],[0,1.11,.2,.194,.16],[0,1.54,.09,.174,.15],[0,1.93,.11,.168,.158],[0,2.08,.33,.18,.14]];
 skin(k,0x103e3c,coil,[0,1,0]);
 skin(k,sea,[[0,.8,.14,.17,.082],[0,1.09,.18,.31,.093],[0,1.54,.07,.584,.105],[0,1.81,.06,.636,.115],[0,2.03,.1,.47,.09],[0,2.09,.16,.15,.08]]);
 skin(k,0xb29a62,[[0,.77,.312,.12,.04],[0,1.11,.34,.167,.055],[0,1.54,.258,.14,.04],[0,1.92,.282,.127,.046],[0,2.04,.47,.17,.086]]);
 for(let i=0;i<12;i++){
  const y=.87+i*.092,z=.355+.038*Math.cos((y-1.06)*5);
  skin(k,0x735b36,[[-.124,y,z-.02,.004,.004],[0,y-.015,z+.005,.008,.008],[.124,y,z-.02,.004,.004]],[0,1,0]);
 }
 for(const d of sides){
  skin(k,gold,[[d*.19,.98,.23,.012,.01],[d*.53,1.53,.132,.024,.024],[d*.611,1.82,.1,.029,.023],[d*.39,2.04,.139,.014,.013]]);
  k.ball(ebony,[d*.39,1.7,.16],[.3,.53,.064],-d*.26);
  k.ball(gold,[d*.39,1.7,.19],[.214,.382,.045],-d*.26);
  k.ball(team,[d*.39,1.7,.22],[.16,.302,.033],-d*.26);
  k.ball(light,[d*.38,1.75,.241],[.045,.11,.03]);
 }
 skin(k,0x0d3030,[[0,2.06,.18,.13,.125],[0,2.12,.36,.282,.17],[0,2.1,.57,.251,.138],[0,2.04,.79,.155,.077],[0,2.03,.83,.081,.04]]);
 skin(k,ivory,[[0,1.99,.4,.17,.07],[0,1.91,.61,.196,.052],[0,1.88,.79,.113,.029]]);
 for(const d of sides){
  k.ball(gold,[d*.214,2.134,.628],[.092,.085,.113]);
  k.ball(ebony,[d*.236,2.139,.66],[.044,.079,.059]);
  k.line(ivory,[d*.133,2,.73],[d*.126,1.85,.77],.047,.003);
  k.line(0x9e2524,[0,1.92,.94],[d*.075,1.85,1.11],.018,.002);
 }
 k.line(0x9e2524,[0,1.92,.69],[0,1.92,.94],.025,.02);
}
function beast(k:Carving,type:SpecialUnit,h:number,coat:number,neck:boolean){
 const ox=type==='mountainOx',cat=type==='veilPanther',w=ox?.51:cat?.265:.298,b=ox?.58:cat?.301:.36;
 const head=h+(cat?.18:ox?.16:.815),z=cat?1.24:ox?1.09:1.02;
 if(!neck){
 skin(k,coat,[[0,h,-1,.052,.102],[0,h,-.86,w*.82,b*.82],[0,h,-.64,w,b],[0,h+.02,-.28,w*.85,b*.79],[0,h-.036,.08,w*.94,b],[0,h,.43,w*1.05,b*1.12],[0,h+.026,.65,w*.91,b*.95],[0,h+.09,.85,w*.38,b*.5]]);
 // Draped saddlecloth with narrow hammered brass borders.
 for(const dz of [-.397,-.191,.016]){
  const edge=dz!==-.191;
  skin(k,edge?gold:team,[[w*1.04,h-.18,dz,.023,edge?.018:.198],[w*.92,h+b*.55,dz,.037,edge?.018:.198],[0,h+b*1.018,dz,.037,edge?.018:.198],[-w*.92,h+b*.55,dz,.037,edge?.018:.198],[-w*1.04,h-.18,dz,.023,edge?.018:.198]],[0,1,0]);
 }
 for(const d of sides){
  if(ox){
   for(let i=0;i<5;i++)k.box(basalt,d*.42,h+.347,.49-i*.245,.337,.196,.222,[0,0,-d*.861]);
   k.line(bronze,[d*.43,h+.471,.57],[d*.43,h+.471,-.6],.056);
  }else if(cat){
   for(let i=0;i<4;i++)skin(k,sea,[[d*.139,h+.17,.39+i*.11,.066,.056],[d*.29,h+.256,.29+i*.11,.054,.043],[d*.39,h+.353,.21+i*.11,.002,.002]]);
  }
 }
 return;
 }
 skin(k,coat,[[0,h,.39,w*.92,b],[0,h+.12,.65,w*.9,b*.88],[0,head-.06,z-.14,w*.64,b*.71],[0,head,z,w*.6,b*.59]]);
 const cheek=ox?.36:cat?.223:.177,len=cat?.416:.561;
 skin(k,coat,[[0,head,z-.18,.065,.089],[0,head,z,cheek,cheek*1.12],[0,head-.036,z+.167,cheek*.91,cheek],[0,head-.112,z+len*.69,cheek*.59,cheek*.59],[0,head-.182,z+len,cheek*.59,.093]]);
 k.ball(0x231b1c,[0,head-.137,z+len],[cheek*.97,.109,.103]);
 for(const d of sides){
  const x=d*cheek;
  k.ball(ox?0x806454:cat?0x464452:0xe0c191,[x*.239,head-.202,z+len-.042],[cheek*.72,.128,.142]);
  k.ball(ebony,[x*.82,head+.026,z+.168],[.068,.068,.104]);
  k.ball(cat?light:0xe8ab50,[x*.883,head+.036,z+.199],[.037,.039,.047]);
  const ear=cat?.119:.28;
  if(cat){
   k.ball(coat,[d*.169,head+.172,z-.048],[.147,.195,.116],-d*.28);
   k.ball(0x72554e,[d*.169,head+.19,z-.002],[.094,.131,.038],-d*.28);
   k.ball(light,[d*.172,head+.036,z+.225],[.057,.042,.042]);
  }
  skin(k,coat,[[x*.64,head+cheek*.58,z,.044,.051],[x*.92,head+cheek*.76,z-.031,.077,.04],[x+d*ear,head+cheek+(ox?-.118:ear*.65),z-.09,.012,.01]],[0,0,1]);
  k.line(gold,[0,head+cheek*.96,z+.125],[x*.97,head+cheek*.26,z+.073],.036,.021);
  if(cat){
   k.line(ivory,[d*.086,head-.211,z+.389],[d*.079,head-.32,z+.37],.041,.002);
  }else if(ox){
   skin(k,ivory,[[x*.68,head+.177,z,.136,.134],[d*.62,head+.26,z+.036,.131,.12],[d*.964,head+.36,z+.045,.086,.08],[d*1.163,head+.61,z+.178,.047,.045],[d*1.13,head+.84,z+.355,.004,.004]],[0,1,0]);
  }else{
   const horn=0xc99650;
   skin(k,horn,[[d*.086,head+.108,z,.064,.061],[d*.265,head+.41,z-.144,.056,.052],[d*.57,head+.57,z-.39,.042,.042],[d*.72,head+.848,z-.67,.026,.026],[d*.61,head+1.09,z-.725,.002,.002]]);
   for(const [a,y,t] of [[.214,.331,.115],[.485,.528,.32],[.685,.77,.61]]){
    skin(k,horn,[[d*a,head+y,z-t,.037,.037],[d*(a+.044),head+y+.214,z-t+.067,.025,.025],[d*(a-.04),head+y+.427,z-t+.16,.001,.001]]);
   }
  }
 }
 k.ball(gold,[0,head+cheek*.96,z+.125],[.099,.124,.056]);
 k.ball(light,[0,head+cheek*.96+.041,z+.148],[.05,.065,.024]);
}
function limb(k:Carving,h:number,w:number,coat:number,end:number,cat:boolean,lower:boolean){
 const front=end>0;
 if(!lower){
 skin(k,coat,[[0,.125,0,w*.5,w*.5],[0,-.036,0,w,w*1.24],[0,-h*.38,front?-.09:.11,w*.7,w*.76],[0,-h*.42,front?-.09:.11,w*.58,w*.59]]);
 return;
 }
 skin(k,coat,[[0,-h*.34,front?-.09:.11,w*.657,w*.681],[0,-h*.64,front?.009:-.11,w*.43,w*.51],[0,-h*.83,front?.02:-.062,w*.322,w*.33],[0,-h+.074,.018,w*.392,w*.399]]);
 if(cat){
  k.ball(coat,[0,-h+.098,.077],[.164,.156,.218]);
  for(let i=-1;i<3;i++)k.ball(0x232837,[(i-.5)*.046,-h+.059,.175-Math.abs(i-.5)*.016],[.062,.104,.115]);
  return;
 }
 const foot=w*.56;
 for(const d of sides)k.ball(cat?coat:ebony,[d*foot*.42,-h+.067,.081],[foot*.92,.139,foot*2.11]);
 k.ball(bronze,[0,-h+.176,front?.02:-.041],[w*.96,.049,w*.98]);
}

export type Joint='segment'|'body'|'neck'|'tail'|'wheel'|'winch'|'sun'|'string'|'shaft'|'hood'|'upper'|'lower';
export interface TribalPart extends ModelPart {joint:Joint}
export class TribalModels{
 private bank=new YakkaBank();
 private cache=new Map<string,TribalPart[]>();
 get(type:SpecialUnit,owner:number,rig=false){
  const key=type+owner+(rig?1:0),cached=this.cache.get(key);if(cached)return cached;
  const ox=type==='mountainOx',cat=type==='veilPanther',h=ox?1.12:cat?.737:1.05,coat=ox?0x633b29:cat?0x182333:0xa47145;
  const parts:TribalPart[]=[];
  const group=(joint:Joint,draw:(k:Carving)=>void,position:Vec=[0,0,0],suffix='')=>{
   for(const part of this.bank.get(type+joint+suffix,owner,draw))parts.push({...part,joint,position});
  };
  if(type==='sunEngine'||type==='tideBallista'){
   const solar=type==='sunEngine',wood=solar?0x381e16:timber;
   group('body',k=>engine(k,solar));
   for(const z of [-.56,.56])group('wheel',k=>{
    for(const d of sides){
   const x=d*.59;
   ring(k,x,.4,0,.36,wood,'x',.11);
   ring(k,x+d*.055,.4,0,.33,bronze,'x',.04);
   for(let i=0;i<8;i++)k.line(bronze,[x,.4,0],[x,.4+.34*Math.sin(i*Math.PI/4),0+.34*Math.cos(i*Math.PI/4)],.05);
   k.line(gold,[0,.4,0],[d*.74,.4,0],.16);

    }
   },[0,0,z]);
   group('winch',k=>{
 k.line(timber,[-.52,.98,-.62],[.52,.98,-.62],.145);
 for(let i=-4;i<=4;i++)ring(k,i*.048,.98,-.62,.079,ivory,'x',.036);
 k.line(bronze,[.52,.98,-.62],[.52,1.23,-.78],.055);
 k.line(timber,[.52,1.23,-.78],[.68,1.23,-.78],.081);
   });
   if(solar)group('sun',k=>{
  ring(k,0,1.51,0,.72,gold,'z',.105);
  ring(k,0,1.51,0,.51,bronze,'z',.09);
  ring(k,0,1.51,0,.61,bronze,'y',.06);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
   k.line(i%2?bronze:gold,[x*.49,1.51+y*.49,0],[x*(i%2?.87:1),1.51+y*(i%2?.87:1),0],.17,.008);
   k.ball(ember,[x*.72,1.51+y*.72,.074],[.09,.09,.08]);
  }
  k.ball(ember,[0,1.51,0],[.83,.83,.83]);
  k.ball(0xffef8a,[0,1.51,.29],[.5,.5,.39]);
   });
   else{
    group('string',k=>{for(const d of sides){
   k.line(ivory,[d*1.36,1,-.04],[0,1.19,-1],.036);
    }});
    group('shaft',k=>{
     for(const d of sides){
   k.line(ivory,[0,1.23,1.53],[d*.21,1.23,1.14],.13,.02);
   k.line(team,[0,1.23,-.5],[d*.14,1.23,-.96],.12,.03);
     }
  k.line(bronze,[0,1.23,-1.1],[0,1.23,1.35],.12);
  k.line(ivory,[0,1.23,1.23],[0,1.23,1.8],.26,.01);
    });
   }
  }else if(type==='riverCobra'){
   group('body',coilBase);
   group('hood',hood);
   if(rig)group('segment',k=>k.ball(0x103e3c,[0,0,0],[1,1,1]));
  }else{
   group('body',k=>beast(k,type,h,coat,false));
   group('neck',k=>beast(k,type,h,coat,true));
   group('tail',k=>{
 if(cat)skin(k,coat,[[0,h+.1,-.797,.082,.082],[.139,h,-1.19,.063,.063],[.429,h-.35,-1.55,.051,.051],[.76,h-.234,-1.708,.049,.049],[.91,h+.143,-1.57,.057,.057],[.9,h+.197,-1.53,.012,.012]]);
 else skin(k,coat,[[0,h+.111,-.8,.074,.073],[.05,h-.067,-1.08,.056,.054],[.144,h-(ox?.82:.313),-1.143,.014,.011]]);
   });
   const w=ox?.211:cat?.13:.117;
   for(const side of sides)for(const end of sides)for(const lower of [false,true]){
    group(lower?'lower':'upper',k=>limb(k,h,w,coat,end,cat,lower),[side*(ox?.312:.169),h,end*.57],String(end));
   }
  }
  this.cache.set(key,parts);return parts;
 }
 dispose(){this.bank.dispose();this.cache.clear();}
}
