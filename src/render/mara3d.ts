import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Matrix4,MeshStandardMaterial,Object3D,Vector3} from 'three';
import type {ModelPart} from './models3d';
import type {ModelBatches} from './batches3d';
import type {Vec} from './lanka-geometry3d';

type Station=[number,number,number,number,number?];
type Joint='body'|'head'|'blade'|'leg'|'heart'|'ash';
interface Segment extends ModelPart {joint:Joint; phase:number}
const black=0x1b1923,iron=0x44424f,rim=0x827985,vein=0x950c1c;
const sides=[-1,1];

// Elliptical cross sections along a spine. A narrow dorsal ridge catches
// grazing light on the shell and a flat section gives the blades a sharp edge.
class Shell{
 private xyz:number[]=[];
 private rgb:number[]=[];
 private indices:number[]=[];
 sweep(color:number,nodes:Station[],axis:Vec=[1,0,0],slices=8){
  const start=this.xyz.length/3,base=new Color(color);
  const points=nodes.map(([x,y,z])=>new Vector3(x,y,z));
  for(let j=0;j<nodes.length;j++){
   const tangent=points[Math.min(j+1,nodes.length-1)].clone().sub(points[Math.max(j-1,0)]).normalize();
   const b=tangent.clone().cross(new Vector3(...axis));
   if(b.lengthSq()<.001)b.cross(new Vector3(0,1,0));
   b.normalize();
   const a=b.clone().cross(tangent).normalize();
   const [,,,w,h=w]=nodes[j];
   for(let i=0;i<slices;i++){
    const t=2*Math.PI*i/slices;
    const v=points[j].clone().addScaledVector(a,Math.max(.001,w)*Math.cos(t)).addScaledVector(b,Math.max(.001,h)*Math.sin(t));
    this.xyz.push(v.x,v.y,v.z);
    const shade=i===0||i===slices/2?1.55:.84;
    this.rgb.push(base.r*shade,base.g*shade,base.b*shade);
    if(j){
     const l=start+j*slices+i,r=start+j*slices+(i+1)%slices;
     this.indices.push(l-slices,r-slices,l,l,r-slices,r);
    }
   }
  }
  const last=start+(nodes.length-1)*slices;
  for(let i=1;i<slices-1;i++)this.indices.push(start,start+i+1,start+i,last,last+i,last+i+1);
 }
 oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  this.sweep(c,[-1,-.75,-.38,0,.38,.75,1].map(t=>[x,y+h*t,z,w*Math.sqrt(1-t*t),d*Math.sqrt(1-t*t)]),[1,0,0],12);
 }
 mesh(){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(this.xyz,3));
  g.setAttribute('color',new Float32BufferAttribute(this.rgb,3));
  g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  g.userData.importedActor=true;
  return g;
 }
}

function sculpt(siege:boolean,metal:MeshStandardMaterial,fire:MeshStandardMaterial){
 const parts:Segment[]=[];
 function part(joint:Joint,p:Vec,phase:number,draw:(s:Shell)=>void,hot=false){
  const s=new Shell();draw(s);
  const geometry=s.mesh().translate(-p[0],-p[1],-p[2]);
  parts.push({geometry,joint,phase,material:hot?fire:metal,position:p,scale:[1,1,1],rotation:[0,0,0]});
 }
 function heart(p:Vec){
  const [x,y,z]=p;
  part('heart',p,0,s=>{
   s.oval(0xff0b03,x,y,z,.142,.16,.134);
   s.oval(0xff5b20,x,y,z+.099,.069,.074,.057);
   for(const a of sides)for(let j=0;j<3;j++){
    const h=y+(j-1)*.079;
    s.sweep(0xe70503,[[x+a*.057,h,z+.05,.024],[x+a*.158,h,z,.016],[x+a*.26,h+.087,z-.07,0]],[0,0,1],5);
   }
  },true);
 }
 if(!siege){
  part('body',[0,.94,0],0,s=>{
   s.sweep(black,[[0,.78,0,.085],[0,.91,-.04,.203,.137],[0,1.11,-.094,.124],[0,1.37,-.031,.31,.221],[0,1.55,.013,.35,.203],[0,1.65,.103,.152],[0,1.75,.21,.122]]);
   for(const a of sides){
    for(let j=0;j<6;j++){
     const y=1.54-j*.1,w=.34-j*.038;
     s.sweep(j%2?iron:0x292532,[[a*.037,y+.12,-.15,.01],[a*w,y+.062,-.062,.064,.099],[a*w*.86,y,.126,.057],[a*.052,y-.083,.262-j*.036,.004]],[0,1,0]);
     s.sweep(vein,[[a*w*.93,y+.051,.076,.011],[a*w*.74,y-.022,.173,.018],[a*.068,y-.085,.266-j*.036,0]],[0,1,0]);
    }
    s.sweep(iron,[[a*.105,1.54,.11,.038],[a*.342,1.572,.021,.16,.145],[a*.484,1.464,-.084,.069],[a*.535,1.377,-.172,0]],[0,1,0]);
    for(let j=0;j<3;j++)s.sweep(iron,[[a*(.23+j*.075),1.54,0,.071],[a*(.29+j*.075),1.69,-.11,.044],[a*(.34+j*.07),1.77,-.245,0]]);
   }
   for(let j=0;j<6;j++)s.oval(iron,0,1.56-j*.105,-.198,.072,.08,.091);
  });
  heart([0,1.376,.217]);
  part('body',[0,.94,0],0,s=>{
   for(const a of sides)for(let j=-1;j<=1;j++){
    const y=1.38+.081*j;
    s.sweep(iron,[[a*.228,y+.074,.153,.041],[a*.138,y+.03,.327,.022],[a*.062,y,.357,0]],[0,1,0]);
   }
  });
  part('head',[0,1.67,.138],0,s=>{
   s.oval(black,0,1.826,.192,.191,.189,.219);
   for(const a of sides)for(let j=0;j<3;j++){
    const x=a*(.049+j*.046),y=2.045-j*.078;
    s.sweep(j===0?iron:0x292435,[[x*.48,y-.275,.511-j*.017,0],[x,y-.071,.384,.099,.049],[x,y,.194,.116,.066],[x*.93,y+.054,-.054,.079,.033],[x*1.4,y+.116,-.315+j*.064,0]]);
    s.sweep(rim,[[x,y-.13,.451,.004],[x,y+.059,.205,.012],[x,y+.098,-.133,0]]);
   }
   s.sweep(black,[[0,1.8,.238,.149],[0,1.727,.347,.095],[0,1.594,.439,0]]);
  });
  part('head',[0,1.67,.138],0,s=>{
   for(const a of sides)s.sweep(0xff1708,[[a*.039,1.765,.438,0],[a*.137,1.822,.369,.021],[a*.188,1.862,.275,0]],[0,1,0]);
  },true);
  for(const a of sides){
   part('leg',[a*.124,.934,0],a,s=>{
    s.sweep(black,[[a*.107,.963,0,.107],[a*.221,.807,.084,.132],[a*.274,.638,.177,.074],[a*.29,.373,-.082,.072],[a*.321,.117,.007,.051]]);
    s.sweep(iron,[[a*.178,1.056,-.121,0],[a*.198,.864,.076,.127,.094],[a*.278,.635,.238,.022]]);
    s.sweep(iron,[[a*.277,.692,.211,.034],[a*.316,.46,-.034,.081],[a*.355,.32,-.196,0]]);
    s.sweep(iron,[[a*.307,.405,-.141,.021],[a*.335,.187,-.038,.064],[a*.316,.065,.055,.081]]);
    for(const t of [-1,0,1])s.sweep(black,[[a*.321,.122,.011,.052],[a*.321+t*.055,.067,.105,.044],[a*.321+t*.117,.009,.25-.047*Math.abs(t),0]]);
   });
   part('blade',[a*.363,1.5,0],a,s=>{
    s.sweep(0xa90603,[[a*.761,.916,.231,.002],[a*.851,.746,.366,.012],[a*.861,.46,.522,.013],[a*.756,.128,.599,0]]);
   },true);
   part('blade',[a*.363,1.5,0],a,s=>{
    s.sweep(black,[[a*.309,1.534,0,.089],[a*.437,1.361,.021,.116],[a*.542,1.097,.031,.061],[a*.634,.89,.226,.093]]);
    s.sweep(iron,[[a*.417,1.506,.118,.03],[a*.483,1.321,.093,.067],[a*.616,1.087,.068,.01]]);
    s.sweep(iron,[[a*.488,1.156,-.023,.01],[a*.64,.951,.179,.129,.073],[a*.75,.726,.362,.105,.054],[a*.793,.46,.51,.066,.027],[a*.756,.128,.599,0]]);
    s.sweep(rim,[[a*.718,.969,.181,.005],[a*.855,.707,.372,.027],[a*.857,.46,.511,.012],[a*.756,.128,.599,0]]);
    for(let j=0;j<3;j++)s.sweep(black,[[a*(.614+j*.052),.899-.12*j,.236+j*.087,.063],[a*(.693+j*.052),1.01-.12*j,.137+j*.087,.045],[a*(.707+j*.052),1.12-.12*j,.014+j*.087,0]]);
   });
  }
 }else{
  part('body',[0,1.23,0],0,s=>{
   s.oval(black,0,1.286,-.104,1.007,.75,1.444);
   for(const a of sides){
    for(let j=0;j<6;j++){
     const z=1.01-.435*j,y=1.644-.102*(j-2)**2;
     s.sweep(iron,[[0,y+.256,z+.23,.106],[a*.582,y+.272,z,.307,.112],[a*.963,y+.091,z-.166,.297,.093],[a*1.146,y-.157,z-.446,0]],[0,0,1]);
     s.sweep(rim,[[a*.142,y+.33,z+.12,.01],[a*.658,y+.345,z-.012,.022],[a*1.146,y-.157,z-.446,0]],[0,0,1]);
    }
    for(let j=0;j<4;j++)s.sweep(0x43353d,[[a*.347,1.733,.76,.097],[a*(.562+.11*j),1.422,.984,.089],[a*(.472+.09*j),1.103,.986,.046],[a*.339,.906,.962,0]]);
   }
   for(let j=0;j<7;j++){
    const z=1.22-.385*j,y=2.03-.065*(j-3)**2;
    s.sweep(0x2e2a36,[[0,y-.326,z+.39,.093],[0,y-.058,z,.481,.158],[0,y+.072,z-.305,.331,.109],[0,y+.166,z-.68,0]]);
    s.sweep(iron,[[0,y,z,.12],[0,y+.225,z-.27,.079],[0,y+.344,z-.54,0]]);
   }
  });
  for(const a of sides){
   heart([a*.74,1.317,1.149]);
   part('heart',[a*1.001,1.475,.23],0,s=>{
    s.oval(0xf41004,a*1.001,1.475,.23,.123,.188,.227);
    s.oval(0xff5b20,a*1.109,1.475,.23,.048,.097,.091);
    for(let j=-1;j<=1;j++)s.sweep(0xc40703,[[a*1.027,1.457+.085*j,.21,.02],[a*1.051,1.474+.11*j,-.145,.027],[a*.97,1.56+.12*j,-.808,0]],[0,1,0]);
   },true);
  }
  part('body',[0,1.23,0],0,s=>{
   for(const a of sides){
    for(let j=-2;j<=2;j++)s.sweep(iron,[[a*.89,1.49+j*.115,-.39,.08],[a*1.103,1.46+j*.081,.009,.038],[a*1.126,1.463+j*.057,.221,0]],[0,1,0]);
    for(let j=0;j<4;j++){
     const z=.78-j*.43;
     s.sweep(iron,[[a*.48,1.82,z,.143],[a*.59,2.048,z-.28,.082],[a*.675,2.14,z-.58,0]]);
    }
   }
  });
  part('head',[0,1.37,.711],0,s=>{
   s.sweep(black,[[0,1.445,.589,.718,.393],[0,1.33,1.284,.513,.309],[0,1.047,1.829,.271,.152],[0,.795,2.303,0]]);
   for(const a of sides){
    s.sweep(iron,[[a*.51,1.796,.346,0],[a*.308,1.679,1.025,.316,.116],[a*.166,1.267,1.728,.182,.083],[0,.795,2.303,0]]);
    s.sweep(rim,[[a*.518,1.766,.569,.01],[a*.35,1.656,1.268,.027],[0,.795,2.303,0]]);
    s.sweep(black,[[a*.36,1.295,1.205,.174],[a*.387,1.022,1.56,.092],[a*.22,.711,1.868,0]]);
   }
  });
  for(const a of sides)for(let j=-1;j<=1;j++){
   const z=j*.857,x=1.47-.184*Math.abs(j);
   part('leg',[a*.664,1.18,z],a*(j===0?1:-1),s=>{
    s.sweep(black,[[a*.522,1.109,z,.21],[a*x,1.465,z*1.4,.188],[a*(x+.329),.896,z*1.62,.129],[a*(x+.443),0,z*1.924,0]]);
    s.sweep(iron,[[a*(x-.203),1.775,z*1.301,0],[a*x,1.443,z*1.442,.251,.196],[a*(x+.361),.941,z*1.644,.179,.104],[a*(x+.462),.441,z*1.824,.081,.061],[a*(x+.443),0,z*1.924,0]],[0,0,1]);
    s.sweep(rim,[[a*x,1.676,z*1.442,.012],[a*(x+.469),.942,z*1.644,.033],[a*(x+.443),0,z*1.924,0]]);
    for(let i=0;i<3;i++)s.sweep(black,[[a*(x+.09*i),1.41-.154*i,z*1.47,.13],[a*(x+.163+.09*i),1.595-.154*i,z*1.47-.19,0]]);
   });
  }
 }
 return parts;
}

export class MaraModels {
 private metal=new MeshStandardMaterial({name:'Mara black chrome',vertexColors:true,metalness:.46,roughness:.31,side:DoubleSide,emissive:0x080509});
 private fire=new MeshStandardMaterial({name:'Mara living engine',vertexColors:true,emissive:0xcc0000,emissiveIntensity:.67,side:DoubleSide});
 constructor(){
  this.metal.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 shellPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shellPoint=position;');
   shader.fragmentShader='varying vec3 shellPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p = fract(floor(shellPoint * 160.) * .1031);
    p += dot(p,p.yzx+33.33);
    float grit = fract((p.x+p.y)*p.z);
    diffuseColor.rgb *= .78 + .56*grit;
   `).replace('#include <opaque_fragment>',`
    float sheen = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.0);
    outgoingLight += vec3(.135,.101,.116)*sheen;
    #include <opaque_fragment>
   `);
  };
 }
 private forms=new Map<boolean,Segment[]>();
 private local=new Object3D();
 private transform=new Matrix4();
 private ash?:ModelPart;
 get(siege:boolean){
  let parts=this.forms.get(siege);
  if(!parts){parts=sculpt(siege,this.metal,this.fire);this.forms.set(siege,parts);}
  return parts;
 }
 // Drive the same instanced geometry for every pose, including the final collapse.
 draw(batches:ModelBatches,root:Matrix4,siege:boolean,id:number,tick:number,moving:boolean,attackTick?:number,death=0){
  const t=tick/20,phase=t*(siege?6:9)+id*1.72;
  const elapsed=attackTick===undefined?1:Math.max(0,(tick-attackTick)/10);
  const strike=elapsed>=1?0:Math.sin(Math.PI*elapsed)**2;
  const stride=moving?Math.sin(phase):0;
  const rise=.036*Math.sin(3.4*t+id)+.051*Math.abs(stride);
  const pulse=1+.15*Math.sin(7*t+id)+strike*.46;
  const o=this.local;
  const submit=(part:ModelPart,pick:number)=>{
   o.updateMatrix();this.transform.multiplyMatrices(root,o.matrix);
   batches.add(part,this.transform,0xffffff,0,0,false,false,false,pick);
  };
  for(const part of this.get(siege)){
   const [x,y,z]=part.position;
   o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1);
   const side=part.phase;
   if(part.joint==='leg'){
    if(siege){
     o.position.y=Math.max(0,stride*side)*.245;
     o.position.z=moving?.232*side*Math.cos(phase):0;
     o.rotation.z=-Math.sign(x)*death*.89;
     if(z>0)o.rotation.x=-strike*.46;
    }else{
     o.rotation.x=.372*stride*side;
     o.position.y=moving?.108*Math.max(0,side*Math.cos(phase)):0;
     o.rotation.z=-side*death*.62;
    }
   }else{
    o.position.y=rise;
    o.position.z=.138*strike;
    if(part.joint==='blade'){
     o.rotation.x=.18*stride*side-strike*1.12+.038*Math.sin(phase*.5);
     o.rotation.y=-side*.33*strike;
     o.rotation.z=side*(.085+death*.74);
    }else if(part.joint==='head'){
     o.rotation.x=.054*Math.sin(phase*.4)+strike*(siege?.33:.19)+death*.59;
     o.position.z+=strike*(siege?.39:.086);
    }else if(part.joint==='heart')o.scale.setScalar((siege?pulse:pulse*.83)*(1-death));
   }
   // The batch adds the neutral translation after this pivot transform.
   o.position.x+=x;o.position.y+=y;o.position.z+=z;
   o.position.sub(this.pivot.set(x,y,z).multiply(o.scale).applyQuaternion(o.quaternion));
   submit(part,death?0:id);
  }
  if(!this.ash){
   const s=new Shell();s.sweep(black,[[0,-1,0,0],[0,0,0,.42],[0,1,0,0]],[1,0,0],4);
   this.ash={geometry:s.mesh(),material:this.metal,position:[0,0,0],scale:[1,1,1],rotation:[0,0,0]};
  }
  for(let i=0;i<(death?18:5);i++){
   const a=i*2.4+id+t*.9,f=death||((t*.74+i*.203+id*.17)%1);
   const r=(siege?1.21:.46)+f*(death?1.09:.24);
   o.position.set(Math.sin(a)*r,.16+f*1.56,Math.cos(a)*r);
   o.rotation.set(a,f*6,t+i);o.scale.setScalar((death?.124:.046)*Math.sin(f*Math.PI));
   submit(this.ash,0);
  }
 }
 private pivot=new Vector3();
 dispose(){
  this.forms.forEach(parts=>parts.forEach(p=>p.geometry.dispose()));this.forms.clear();
  this.ash?.geometry.dispose();this.ash=undefined;this.metal.dispose();this.fire.dispose();
 }
}
