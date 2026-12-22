import type {TribeId} from '../sim/types';
import type {ModelPart} from './models3d';
import {bronze,ebony,gold,ivory,light,timber,YakkaBank,type Carving} from './yakka-carving';

const KINDS=6;
function carve(k:Carving,kind:number,id:TribeId){
 const {box,ball,line}=k,glow=id==='yakka'?light:0xff8422;
 if(kind===0){for(const [x,z,s] of [[-.13,0,1],[.13,.05,.8],[.02,-.17,.65]]){ball(0xa7582f,[x,.17*s,z],[.27*s,.32*s,.27*s]);line(0x7d3f22,[x,.3*s,z],[x,.38*s,z],.13*s,.17*s);}}
 else if(kind===1){line(ebony,[0,0,0],[0,.92,0],.08);box(timber,0,.05,0,.24,.1,.24);ball(glow,[0,1.02,0],[.16,.2,.16]);box(bronze,0,1.14,0,.22,.04,.22);}
 else if(kind===2){
  box(timber,0,.34,0,.42,.06,.66);for(const a of [-1,1]){box(timber,a*.2,.45,0,.035,.17,.66);for(let i=0;i<8;i++){const p=(n:number):[number,number,number]=>[a*.26,.22+.2*Math.cos(n*Math.PI/4),.2*Math.sin(n*Math.PI/4)];line(0x3a2417,p(i),p(i+1),.045);line(0x6a452a,[a*.26,.22,0],p(i),.025);}}
  for(let i=0;i<3;i++)ball([0xc9a04a,0xb87f3a,0x8fa23e][i],[(i%2)*.14-.07,.45,-.19+i*.18],[.23,.2,.21]);line(timber,[0,.34,.33],[0,.1,.68],.05);
 }
 else if(kind===3){for(let i=0;i<5;i++)line(0x8a5530,[-.28,.08+(i>2?.13:0),-.12+(i%3)*.13],[.28,.08+(i>2?.13:0),-.12+(i%3)*.13],.13);}
 else if(kind===4){for(const [x,z] of [[-.13,0],[.14,.08]]){line(0xb98a4a,[x,0,z],[x,.2,z],.2,.27);ball(x<0?0xd9862e:0x7f9c37,[x,.23,z],[.24,.14,.24]);}box(ivory,.02,.03,-.18,.34,.05,.14);}
 else{for(const a of [-1,1])line(timber,[a*.33,0,0],[a*.33,.82,0],.05);line(timber,[-.38,.78,0],[.38,.78,0],.04);for(let i=0;i<3;i++)box([0xc84a2c,gold,0x2f7f8c][i],-.21+i*.21,.58,.01,.17,.38,.02);}
}
/** Small street furniture, shared by owner and instanced with the other models. */
export class TownProps{
 private bank=new YakkaBank();
 get(kind:number,tribe:TribeId):ModelPart[]{kind=((kind%KINDS)+KINDS)%KINDS;return this.bank.get(`street-${kind}-${tribe==='yakka'?'y':'t'}`,0,k=>carve(k,kind,tribe));}
 dispose(){this.bank.dispose();}
}
/** Deterministic places just outside a footprint's corners. */
export function propSites(id:number,x:number,y:number,n:number):{x:number;y:number;kind:number;yaw:number}[]{
 return Array.from({length:n>2?3:2},(_,i)=>{
  const seed=id*31+i*17,corner=(id+i*(n>2?1:2))%4,along=.18+((seed*7)%10)/40;
  const sx=corner===0||corner===3,sy=corner<2;
  return {x:sx?x-.34:x+n+.34,y:sy?y+along:y+n-along,kind:(seed*5+id)%KINDS,yaw:(seed%8)*Math.PI/4};
 });
}
