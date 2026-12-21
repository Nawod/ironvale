import {FigureMesh as Mesh,type V,ink,leather,pearl,gold,edge,brass,tau} from './figure-mesh';
import {type Look,sides,star} from './figure-art';

export function limb(m:Mesh,l:Look,arm:boolean,lower:boolean){
 const {skin,giant,woman,worker,dark}=l;
 const r=(giant?1.32:woman?.824:1)*(arm?.067:.094);
 const length=arm?.298:.43;
 m.loft(skin,[[-length,.66*r,.72*r],[-length*.76,.734*r,.77*r],[-length*.45,r*1.02,r*1.08],[-.064,r,r],[0,.88*r,.89*r],[.042,.41*r,.43*r]]);
 m.oval(skin,0,0,0,r*.957,r,r);
 if(lower){
  const y=-length;
  if(arm){
   m.oval(skin,0,y,0,.058,.067,.057);
   for(let i=-1;i<3;i++)m.oval(skin,.021,y+i*.022,.022,.038,.013,.039);
  }else{
   m.oval(skin,0,y+.038,.055,.064,.053,.136);
   m.oval(leather,0,y+.014,.056,.071,.022,.141);
   for(const z of [.027,.092])m.oval(brass,0,y+.054,z,.071,.047,.019);
  }
  if(!worker)m.line(giant?leather:dark,[0,y*.34,0],[0,y*.795,0],r*1.245,r*.944);
  for(const t of worker?[.73,.825]:[.33,.41,.725,.796])m.line(giant?pearl:gold,[0,y*t,0],[0,y*t-.016,0],r*(1.515-.56*t));
 }else if(arm)m.line(gold,[0,-.134,0],[0,-.156,0],r*1.073);
}
export function equipment(m:Mesh,l:Look,kind:string){
 const {id,gem,dark,giant}=l,metal=0xa6b6b4;
 if(kind==='shield'){
  const radius=id==='humans'?.361:.281;
  m.oval(id==='humans'?0xa3662a:dark,0,0,0,radius,radius,.061,18);
  for(let i=0;i<(m.low?12:40);i++){
   const a=tau*i/(m.low?12:40);
   m.line(i%2?gold:brass,[0,0,.088],[radius*Math.sin(a),radius*Math.cos(a),.014],.007);
  }
  for(const t of [.53,.91,1])m.loop(gold,0,0,.038,radius*t,.011);
  m.jewel(0,0,.081,.098,gold);
 }else if(kind==='bow'||kind==='crossbow'){
  const r=kind==='bow'?.714:.384;
  const end:V=[0,0,-.28];
  for(const d of sides){
   m.tube(brass,[[0,0,0],[0,d*r*.55,-.041],[0,d*r*.91,-.201],[0,d*r,-.176]],[.024,.021,.015,.009]);
   m.line(pearl,[0,d*r,-.176],end,.004);
   m.oval(edge,0,d*r*.42,-.031,.027,.046,.026);
  }
  if(kind==='crossbow')m.line(leather,[0,0,-.404],[0,0,.32],.041);
 }else if(kind==='quiver'){
  m.line(leather,[0,-.316,0],[0,.187,0],.063,.088);
  m.line(gold,[0,.162,0],[0,.187,0],.095);
  for(let i=-2;i<=2;i++){
   m.line(brass,[0,0,0],[i*.052,.454,0],.008);
   m.leaf(pearl,[i*.039,.336,0],[i*.052,.454,0],.014);
  }
 }else if(kind==='sword'){
  m.line(leather,[0,-.192,0],[0,.155,0],.024);
  m.line(gold,[-.121,.142,0],[.121,.142,0],.022);
  for(const d of sides)m.tube(d===1?edge:metal,[[0,.14,0],[.066,.38,0],[.041,.736,0],[-.061,.896,0]],[.02,.047,.039,.001],6,1.74);
  m.jewel(0,.141,.029,.042,gem);
 }else{
  const maul=kind==='maul',high=maul?.633:kind==='pike'?1.534:1.162;
  m.line(leather,[0,-(maul?.476:.98),0],[0,high,0],maul?.045:.022);
  for(const y of [-.393,-.287,.163,high-.117,high-.079,high-.039])m.line(gold,[0,y,0],[0,y+.022,0],maul?.054:.032);
  if(maul){
   m.tube(0x68564a,[[0,high,-.305],[0,high,-.257],[0,high,.244],[0,high,.299]],[.139,.201,.207,.14],8);
   for(const d of sides){
    m.line(0x8c7970,[0,high,d*.291],[0,high,d*.306],.14,.003);
    m.line(brass,[0,high,d*.124],[0,high,d*.168],.214);
    m.oval(gold,d*.194,high,0,.017,.057,.057);
   }
  }else if(kind==='staff')star(m,0,high,0,.217);
  else{
   if(kind==='hook')m.tube(metal,[[0,high,.015],[.088,high+.1,0],[.097,high+.028,0]],[.021,.029,.001]);
   m.leaf(metal,[0,high,0],[0,high+.34,0],.053);
   m.leaf(gold,[0,high,.022],[0,high+.268,.021],.021);
   if(id==='naga')m.tube(gold,Array.from({length:34},(_,i)=>[.055*Math.sin(i*.47),high-.563+i*.017,.055*Math.cos(i*.47)]),.017);
  }
 }
}
