import type {TribeId} from '../sim/types';
import {craft} from './tribal-craft';
import {Carving,basalt,bronze,ebony,gold,ivory,light,sea,team,timber} from './yakka-carving';

// One four-faced pier fits every bend, tee and crossing. The original wall
// arms still reach the exact tile boundary under its cap.
export function carvePier(k:Carving,id:TribeId,wood:boolean,heavy:boolean,end:boolean){
 const art=id==='yakka'?undefined:craft(k,id);
 const stone=art?.stone??basalt,post=art?.post??timber,trim=art?.trim??bronze,cloth=art?.cloth??sea;
 const {box,line,ball}=k;
 const w=wood?.44:heavy?.77:.66,h=(wood?1.9:heavy?2.66:2.16)+(end?.035:.19);
 const face=w/2;
 box(wood?post:stone,0,h/2,0,w,h,w);
 for(const y of [.14,h-.19,h-.025]){
  box(post,0,y,0,w+.07,.12,w+.07);
  box(trim,0,y+.038,0,w+.085,.035,w+.085);
 }
 k.radial(4,()=>{
  box(trim,face-.034,h/2,face,.054,h-.18,.042);
  box(cloth,0,h*.55,face+.012,w*.72,.74,.038);
  box(team,0,h*.55-.34,face+.035,w*.72,.064,.025);
  if(art)art.badge(0,h*.55,face+.048,w*.61);
  else if(heavy)k.mask(0,h*.55,face+.045,.415);
  else k.curl(0,h*.55,face+.05,w*.26,light);
 });
 if(end){
  line(trim,[0,h,0],[0,h+.22,0],w,.09);return;
 }
 const r=w*.58;
 switch(id){
  case 'yakka':
   k.radial(4,()=>{
    line(gold,[r*.55,h,r*.55],[r*.72,h+.15,r*.72],.115,.077);
    line(ivory,[r*.72,h+.15,r*.72],[r*.59,h+.36,r*.59],.08,.002);
   });
   line(ebony,[0,h,0],[0,h+.21,0],w*.71,.17);
   ball(light,[0,h+.24,0],[.17,.19,.17]);break;
  case 'raksha':
   line(post,[0,h,0],[0,h+.19,0],w,.28);
   ball(gold,[0,h+.33,0],[.21,.21,.21]);
   for(const side of [-1,1])for(let i=0;i<12;i++){
    const point=(a:number):[number,number,number]=>[r*Math.cos(a),h+.33+.28*Math.sin(a),side*.19*Math.sin(a)];
    line(bronze,point(i*Math.PI/6),point((i+1)*Math.PI/6),.05);
   }
   break;
  case 'naga':
   line(gold,[0,h,0],[0,h+.27,0],w,.22);
   k.radial(4,()=>art!.badge(0,h+.35,.102,.48));break;
  case 'deva':
   k.radial(4,()=>{
    line(post,[-face*.81,.18,face+.04],[-face*.64,h,face+.035],.103,.071);
    ball(0x789e29,[0,h+.13,r*.54],[w*.78,.29,w*.72]);
   });
   ball(0xa5bf39,[0,h+.27,0],[w*.77,.27,w*.77]);break;
  case 'giants':
   box(stone,0,h+.11,0,w+.101,.21,w+.101);
   for(const a of [-1,1])art!.tusk(r*.72*a,h+.09,0,a,.54);break;
  case 'humans':
   line(0xdba153,[0,h,0],[0,h+.33,0],w*1.43,.107);
   k.radial(4,()=>line(post,[0,h+.36,0],[r*.68,h,r*.68],.043));
   ball(wood?ivory:cloth,[0,h+.37,0],[.112,.134,.112]);break;
 }
}
