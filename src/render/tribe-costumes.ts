import {craft} from './tribal-craft';
import {YakkaBank,bronze,ebony,sea,gold,light,team,ivory} from './yakka-carving';
import {Euler,Quaternion,Vector3,MeshStandardMaterial} from 'three';
import type {Entity,TribeId} from '../sim/types';
import {isTribe} from '../sim/factions';
import {COLORS} from '../sim/definitions';
import {LankaGeometry,detailBuilder,type Paint} from './lanka-geometry3d';
import type {ModelPart} from './models3d';

export const cloth:Record<TribeId,string>={
 yakka:'#155958',raksha:'#ad4522',naga:'#20bebd',deva:'#75a730',giants:'#75422d',humans:'#edc986'
};
export const dressed=['villager','scout','cavalry','heavyCavalry','crossbowman','archer','spearman','pikeman','swordsman','champion','warElephant'];
const dye:Record<TribeId,Paint>={yakka:'jade',raksha:'rust',naga:'aqua',deva:'lime',giants:'hide',humans:'sand'};

// All dimensions relative to the face. The same crest follows each sampled
// rig pose, including chopping and the rise and fall of a mounted scout.
function regalia(id:TribeId,worker:boolean){
 const {parts,add,beam}=detailBuilder(),fabric=dye[id];
 const band=(paint:Paint,y:number,w:number,h:number)=>add('cylinder',paint,[0,y,0],[w,h,w]);
 band(fabric,.154,.405,.076);
 band('gold',.192,.416,.031);
 // The team ribbon stays visible from above and behind.
 add('sphere','team',[0,-.26,-.16],[.58,.23,.29]);
 add('sphere',fabric,[0,-.43,-.19],[.53,.45,.22]);
 add('sphere','gold',[0,-.34,.18],[.129,.13,.08]);
 for(const d of [-1,1]){
  add('sphere',fabric,[d*.23,-.29,0],[.25,.205,.38]);
  if(!worker){
   // Cross-body sash visible between raised shields and weapon arms.
   beam(fabric,[d*.225,-.27,.134],[-d*.14,-.704,.148],.082);
   beam('gold',[d*.225,-.273,.173],[-d*.14,-.701,.188],.017);
  }
  if(!worker)add('sphere','gold',[d*.27,-.255,0],[.23,.1,.39]);
 }
 switch(id){
  case 'raksha':
   add('sphere','ivory',[0,.13,-.08],[.43,.28,.4]);
   add('sphere','ivory',[0,-.06,-.19],[.42,.59,.26]);
   if(worker)break;
   add('ring','gold',[0,.21,-.233],[.83,.83,.83]);
   add('ring','gold',[0,.21,-.233],[.53,.53,.53],[.35,0,.4]);
   for(let j=0;j<8;j++){const a=j*Math.PI/4;add('sphere','gold',[.4*Math.sin(a),.21+.4*Math.cos(a),-.23],[.08,.08,.08]);}
   band('rust',.156,.45,.071);
   add('sphere','gold',[0,.16,.224],[.095,.135,.064]);
   break;
  case 'naga':
   for(let i=worker?0:-2;i<=(worker?0:2);i++){
    const a=-i*.47,x=i*.136,y=.345-Math.abs(i)*.059;
    add('sphere','gold',[x,y,-.072],[.17,.49,.14],[0,0,a]);
    add('sphere','aqua',[x,y,-.011],[.104,.365,.09],[0,0,a]);
    add('sphere','gold',[x*1.32,y+.17,.03],[.13,.127,.21]);
    add('sphere','ivory',[x*1.32,y+.18,.132],[.06,.06,.05]);
   }
   for(let i=-3;i<=3;i++)add('sphere','ivory',[i*.066,-.355+.014*i*i,.185],[.074,.074,.074]);
   break;
  case 'deva':
   for(let i=-3;i<=3;i++){
    add('sphere',i%2?'green':'lime',[i*.087,.18,-.125],[.139,.61,.084],[-.66,0,-i*.36]);
    add('sphere',i%2?'lime':'green',[i*.09,-.31,-.185],[.147,.52,.12],[.53,0,i*.39]);
   }
   for(const d of [-1,1])add('cone','lime',[d*.24,.03,0],[.12,.36,.085],[0,0,-d*1.08]);
   break;
  case 'giants':
   add('sphere','dark',[0,.235,-.055],[.36,.39,.35]);
   add('sphere','hide',[0,-.19,.127],[.36,.22,.26]);
   for(let i=-1;i<=1;i++)add('cone','dark',[i*.087,-.31,.215],[.145,.39,.135],[Math.PI-.16,0,0]);
   for(const d of [-1,1]){
    add('sphere','hide',[d*.28,-.29,0],[.4,.34,.5]);
    for(let j=0;j<3;j++)add('cone','ivory',[d*(.31+j*.05),-.12,-.16+j*.14],[.113,.38-j*.055,.14],[-.32,0,-d*.58]);
   }
   break;
  case 'humans':
   if(worker){
    band('sand',.204,.79,.047);
    add('cone','sand',[0,.325,0],[.79,.246,.79]);
    band('hide',.29,.535,.029);
   }else{
    add('sphere','dark',[0,.16,-.01],[.44,.32,.445]);
    band('sand',.139,.48,.074);
    for(const d of [-1,1])add('sphere','sand',[.16,-.05,-.26],[.1,.52,.08],[.56,0,d*.24]);
   }
   break;
 }
 return parts;
}

export class TribeCostumes{
 private yakka=new YakkaBank();
 private ornaments=new LankaGeometry();
 private materials=new Map<string,MeshStandardMaterial>();
 private frames=new WeakMap<ModelPart[],Map<string,ModelPart[]>>();
 private fabric(source:MeshStandardMaterial,id:TribeId){
  const key=source.uuid+id;
  let m=this.materials.get(key);
  if(!m){
   m=source.clone();m.name='Tribe cloth '+id;
   if(source.userData.historicalTeamMask){
    // Preserve the original diffuse texture and replace only its dye mask.
    m.onBeforeCompile=(shader,renderer)=>{
     source.onBeforeCompile(shader,renderer);
     shader.uniforms.historicalTint.value=shader.uniforms.historicalTint.value.clone().set(cloth[id]);
    };
    m.customProgramCacheKey=source.customProgramCacheKey;
   }else m.color.set(cloth[id]);
   this.materials.set(key,m);
  }
  return m;
 }
 dress(e:Entity,id:string|undefined,base:ModelPart[]):ModelPart[]{
  if(!isTribe(id)||e.kind!=='unit'||!dressed.includes(e.type))return base;
  let variants=this.frames.get(base);
  if(!variants){variants=new Map();this.frames.set(base,variants);}
  const key=id+':'+e.type+':'+e.owner,cached=variants.get(key);
  if(cached)return cached;
  const elephant=e.type==='warElephant',worker=e.type==='villager';
  const parts:ModelPart[]=[];
  let head:ModelPart|undefined;
  for(const p of base){
   const m=p.material,role=m.userData.historicalRole;
   if(!elephant&&(m.userData.lankaRole||role==='helmet'))continue;
   if(id==='humans'&&e.type==='spearman'&&role==='blade'&&p.geometry.attributes.position.count===138){
    const attr=p.geometry.attributes.position;
    const tip=new Vector3().fromBufferAttribute(attr,15);
    const axis=tip.clone().sub(new Vector3().fromBufferAttribute(attr,11)).normalize();
    const rot=new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,0,1),axis));
    for(const piece of this.yakka.get('reef-hook',e.owner,k=>{
     k.line(bronze,[0,0,-.22],[0,0,.04],.061,.008);
     k.line(ivory,[0,0,-.014],[0,-.098,-.094],.048,.038);
     k.line(ivory,[0,-.098,-.094],[0,-.078,-.185],.038,.003);
     k.line(gold,[0,0,-.241],[0,0,-.186],.069);
    }))parts.push({...piece,position:[tip.x,tip.y,tip.z],rotation:[rot.x,rot.y,rot.z],scale:p.scale});
    continue;
   }
   if(id==='giants'&&e.type==='champion'&&role==='weapon'&&p.geometry.attributes.position.count===49){
    // Sampled hilt and tip on the Lanka sword mesh define the hand axis.
    const attr=p.geometry.attributes.position;
    const grip=new Vector3().fromBufferAttribute(attr,0);
    const axis=new Vector3().fromBufferAttribute(attr,33).sub(grip).normalize();
    const rot=new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,0,1),axis));
    const anchor=grip.multiplyScalar(p.scale[0]);
    for(const piece of this.yakka.get('granite-maul',e.owner,k=>{
     k.line(0x5e3722,[0,0,-.14],[0,0,.89],.059);
     for(const z of [-.12,.24,.56,.89])k.line(bronze,[0,0,z],[0,0,z+.046],.097);
     k.line(0x403a39,[0,-.209,.744],[0,.209,.744],.262);
     for(const d of [-1,1]){
      k.line(gold,[0,d*.145,.744],[0,d*.18,.744],.282);
      k.line(0x514c48,[0,d*.188,.744],[0,d*.233,.744],.31);
     }
    }))parts.push({...piece,articulation:'maul',position:[anchor.x,anchor.y,anchor.z],rotation:[rot.x,rot.y,rot.z],scale:p.scale});
    continue;
   }
   if(role==='shield'&&p.geometry.boundingBox){
    const {min,max}=p.geometry.boundingBox;
    for(const piece of this.yakka.get(id+'-shield',e.owner,k=>{
     if(id!=='yakka'){
      const art=craft(k,id);
      k.ball(art.trim,[0,0,0],[.66,.72,.135]);
      k.ball(id==='humans'?0x986136:art.cloth,[0,0,.031],[.602,.655,.128]);
      art.badge(0,0,.106,.43);
      return;
     }
     k.ball(bronze,[0,0,0],[.66,.7,.15]);k.ball(sea,[0,0,.024],[.603,.648,.151]);
     k.curl(0,0,.101,.227);
     for(let i=0;i<12;i++)k.ball(gold,[.272*Math.cos(i*.524),.289*Math.sin(i*.524),.067],[.034,.034,.034]);
    }))parts.push({...piece,position:[(min.x+max.x)*.5*p.scale[0],(min.y+max.y)*.5*p.scale[1],(min.z+max.z)*.5*p.scale[2]],rotation:[0,.48,0],scale:p.scale});
    continue;
   }
   if(role==='head'||p.geometry.userData.tribeHead)head=p;
   const replace=m.name==='City cloth'||role==='body'||m.userData.lankaRole==='team'||m.color.getHexString()===COLORS[e.owner]?.slice(1);
   parts.push(replace?{...p,material:this.fabric(m,id)}:p);
  }
  const mounted=['scout','cavalry','heavyCavalry'].includes(e.type);
  const scale=elephant?.72:head?.scale[1]??1;
  const box=head?.geometry.boundingBox;
  const top=box?.max.y??(mounted?2.47:1.69);
  const anchor=head?.geometry.userData.tribeHead;
  const x=anchor?.x??(box?(box.min.x+box.max.x)/2:0);
  const y=elephant?2.96:anchor?.y??top-.121;
  const z=elephant?.68:anchor?.z??(box?(box.min.z+box.max.z)/2:0);
  const ornaments=id==='yakka'?this.yakka.get(worker?'worker':'warden',e.owner,k=>{
   k.mask(0,worker?-.04:0,.138,worker?.366:.443,worker);
   k.ball(ebony,[0,.163,-.076],[.402,.295,.385]);
   k.line(sea,[0,.137,-.04],[0,.202,-.04],.424);
   k.line(gold,[0,.192,-.04],[0,.209,-.04],.431);
   k.ball(ebony,[0,.305,-.114],[.247,.23,.245]);
   k.line(gold,[0,.221,-.097],[0,.257,-.097],.217);
   k.box(team,0,-.29,-.203,.44,.109,.08);
   if(!worker)k.ball(ebony,[0,-.466,.062],[.53,.467,.31]);
   k.line(bronze,[0,-.701,0],[0,-.64,0],.465,.431);
   k.ball(gold,[0,-.669,.237],[.129,.128,.05]);
   for(let i=-2;i<=2;i++){
    const z=.196-Math.abs(i)*.021;
    k.line(i%2?0x0b393b:sea,[i*.074,-.71,z],[i*.101,-.982+Math.abs(i)*.036,z+.053],.099,.125);
    k.ball(gold,[i*.101,-.981+Math.abs(i)*.036,z+.055],[.119,.04,.116]);
   }
   for(const d of [-1,1]){
    k.line(gold,[d*.21,-.24,.09],[0,-.45,.204],.026);
    if(!worker){

     k.line(bronze,[.206*d,-.507,.155],[0,-.635,.174],.031);
     for(let j=0;j<3;j++){
      const px=d*(.24+j*.035),py=-.232-j*.069;
      k.ball(bronze,[px,py,0],[.293,.137,.43],d*.23);
      k.ball(ebony,[px,py+.021,0],[.294,.135,.43],d*.23);
     }
     k.curl(d*.284,-.29,.214,.087,gold,d);
     k.line(sea,[d*.21,-.28,-.131],[d*.24,-.78,-.267],.173,.072);
    }
   }
   k.ball(bronze,[0,-.429,.205],[.147,.174,.058]);
   k.ball(light,[0,-.429,.233],[.089,.121,.034]);
  }):this.ornaments.get(id+(worker?'-worker':'-warrior'),e.owner,()=>regalia(id,worker));
  const brow=mounted?base.find(p=>p.geometry.userData.brow)?.geometry.userData.brow:undefined;
  if(brow)for(const p of this.yakka.get(id+'-bridle',e.owner,k=>{
   if(id!=='yakka'){
    const art=craft(k,id);
    k.line(art.cloth,[0,.105,0],[0,-.31,.069],.241,.11);
    k.line(art.trim,[-.126,-.265,.09],[.126,-.265,.09],.049);
    art.badge(0,.03,.124,.28);
    for(const d of [-1,1])k.line(art.trim,[d*.146,.094,0],[d*.084,-.24,.075],.03);
    return;
   }
   k.mask(0,0,0,.39);k.line(bronze,[0,-.06,.082],[0,-.357,.07],.055);k.ball(gold,[0,-.337,.082],[.103,.105,.05]);})){
   parts.push({...p,position:[brow.x,brow.y-.05,brow.z+.207],rotation:[-.47,0,0]});
  }
  if(id!=='yakka'){
   const garb=this.yakka.get(id+(worker?'-civilian':'-guard'),e.owner,k=>{
    const art=craft(k,id);
    const belt=worker?-.641:-.696;
    k.line(art.post,[0,belt,0],[0,belt+.08,0],.451,.439);
    k.ball(art.trim,[0,belt+.042,.228],[.113,.093,.038]);
    for(let i=-2;i<=2;i++){
     const z=.203-.017*Math.abs(i);
     const hue=id==='humans'?ivory:art.cloth;
     k.line(hue,[i*.078,belt,z],[i*.102,belt-.263,z+.038],.093,.119);
     k.ball(art.trim,[i*.102,belt-.26,z+.04],[.118,.033,.116]);
    }
    if(worker){
     k.line(art.cloth,[-.199,-.24,.156],[.195,belt,.206],.068);
     if(id==='raksha')k.box(art.post,0,-.479,.201,.341,.395,.038);
     return;
    }
    k.ball(id==='raksha'?art.post:art.cloth,[0,-.46,.067],[.512,.448,.318]);
    art.badge(0,-.444,.238,.227);
    for(const a of [-1,1]){
     if(id==='giants')art.tusk(.345*a,-.25,.152,-a,.281);
     if(id==='naga'||id==='raksha')for(let j=0;j<3;j++){
      k.ball(art.trim,[a*(.243+.03*j),-.277-.066*j,0],[.257,.12,.392],a*.2);
      k.ball(id==='raksha'?art.post:art.cloth,[a*(.243+.03*j),-.253-.066*j,0],[.254,.12,.394],a*.2);
     }
     if(id==='deva')for(let j=0;j<4;j++)k.ball(j%2?0x92b431:0x457223,[a*(.155+j*.055),-.354,.147],[.102,.327,.122],a*.54);
     if(id==='humans')k.line(art.cloth,[a*.16,-.279,.189],[-a*.152,-.638,.209],.057);
    }
   });
   for(const p of garb)parts.push({...p,position:[x*scale,elephant?y:y*scale,elephant?z:z*scale],scale:[scale,scale,scale]});
  }
  for(const p of ornaments){
   parts.push({...p,position:[x*scale,elephant?y:y*scale,elephant?z:z*scale],scale:[scale,scale,scale]});
  }
  if(id==='giants'&&!mounted&&!elephant&&e.type!=='champion'){
   for(let i=0;i<parts.length;i++){
    const p=parts[i];
    parts[i]={...p,position:[p.position[0]*1.23,p.position[1]*1.23,p.position[2]*1.23],scale:[p.scale[0]*1.35,p.scale[1]*1.23,p.scale[2]*1.35]};
   }
  }
  variants.set(key,parts);return parts;
 }
 dispose(){this.yakka.dispose();this.ornaments.dispose();for(const m of this.materials.values())m.dispose();this.materials.clear();this.frames=new WeakMap();}
}
