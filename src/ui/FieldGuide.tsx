import {useEffect,useRef,useState,type MutableRefObject} from 'react';
import {ChevronRight,Compass,LocateFixed,X} from 'lucide-react';
import type {BuildingType,Entity,Position,Snapshot} from '../sim/types';
import {BUILDINGS} from '../sim/definitions';
import {canBuildOnTerrain} from '../sim/terrain';
import {unitName} from '../sim/factions';
import type {ViewHandle} from './BattlefieldView';

const lessons=['A home for your people','Timber for your city','Room to grow','Food for your village','Train a defender','Raise your first spear','Take command','Explore the frontier','Your reign begins'];
const builds=['house','farm','barracks'] as const;
export function guideSite(s:Snapshot,cap:Entity,type:BuildingType):Position|undefined{
 const n=BUILDINGS[type].size;
 for(let r=2;r<10;r++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
  if(Math.max(Math.abs(j),Math.abs(k))!==r)continue;
  const x=cap.x+1+k,y=cap.y+1+j;
  if(x<0||y<0||x+n>s.size||y+n>s.size||!canBuildOnTerrain(s.terrain,s.size,x,y,n,s.elevation))continue;
  let clear=true;
  for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(s.fog[(y+a)*s.size+x+b]!==2)clear=false;
  if(!clear||s.entities.some(e=>{
   if(e.kind==='building'){
    const size=BUILDINGS[e.type as BuildingType].size;
    return x<e.x+size+.5&&x+n+.5>e.x&&y<e.y+size+.5&&y+n+.5>e.y;
   }
   return e.x>=x&&e.x<x+n&&e.y>=y&&e.y<y+n;
  }))continue;
  return {x:x+.5,y:y+.5};
 }
}
type Props={
 s:Snapshot;selected:Entity[];view:MutableRefObject<ViewHandle|undefined>;
 placement?:BuildingType;mode:string;open:boolean;obscured:boolean;
 select:(ids:number[])=>void;action:(point:Position,target?:Entity)=>void;
 hide:()=>void;end:()=>void;startOpen:boolean;closeCommands:()=>void;
};
export function FieldGuide({s,selected,view,placement,mode,open,obscured,select,action,hide,end,startOpen,closeCommands}:Props){
 const [step,setStep]=useState(0),[expanded,setExpanded]=useState(startOpen);
 const [tab,setTab]=useState(''),marker=useRef<HTMLButtonElement>(null);
 const player=s.players[s.playerId],own=s.entities.filter(e=>e.owner===player.id&&e.hp>0);
 const cap=own.find(e=>e.id===player.capital);
 const workers=own.filter(e=>e.type==='villager'),worker=workers.find(w=>w.order.kind==='idle')??workers[0];
 const primary=selected[0],hasWorker=selected.some(e=>e.type==='villager'&&e.owner===player.id);
 const military=own.filter(e=>e.kind==='unit'&&e.type!=='villager');
 const troop=unitName('spearman',player);
 const build=builds[step-2],site=own.find(e=>e.type===build);
 const barracks=own.find(e=>e.type==='barracks');
 const queued=(building:Entity|undefined,type:string)=>building?.queue.some(q=>q.unit===type);
 const complete=[
  workers.length>6||!!queued(cap,'villager'),
  workers.some(e=>e.order.kind==='gather'&&s.entities.some(t=>t.id===e.order.target&&t.type==='wood')),
  !!site,!!site,!!site,
  military.some(e=>e.type==='spearman'),
  selected.some(e=>military.includes(e)),
  military.some(e=>e.order.kind==='attackMove'||e.order.kind==='attack')
 ][step];
 const showing=expanded&&!obscured;
 useEffect(()=>{if(startOpen)setExpanded(true);},[startOpen]);
 useEffect(()=>{
  if(showing&&complete)setStep(n=>Math.min(n+1,lessons.length-1));
 },[showing,complete,step]);
 useEffect(()=>{
  if(!showing||!open)return;
  const read=()=>setTab(document.querySelector<HTMLElement>('.command-tabs [aria-selected=true]')?.dataset.guide??'');
  read();
  const observer=new MutationObserver(read);
  const deck=document.querySelector('.actions-panel');
  if(deck)observer.observe(deck,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-selected']});
  return ()=>observer.disconnect();
 },[showing,open,primary?.id]);
 let tip='',selector='',point:Position|undefined,perform:(()=>void)|undefined;
 const choose=(e:Entity|undefined,label:string)=>{
  tip=label;if(!e)return;
  const half=e.kind==='building'?BUILDINGS[e.type as BuildingType].size*.5:0;
  point={x:e.x+half,y:e.y+half};perform=()=>select([e.id]);
 };
 const command=(panel:string,control:string,label:string)=>{
  if(!open){selector='.command-toggle';tip='Open Commands.';}
  else if(tab!==panel){selector='[data-guide="'+panel+'"]';tip='Choose '+panel[0].toUpperCase()+panel.slice(1)+'.';}
  else{selector='[data-guide="'+control+'"]';tip=label;}
 };
 if(step===0||step===5){
  const trainer=step===0?cap:barracks;
  if(step===5&&queued(trainer,'spearman'))tip='Training '+troop.toLowerCase()+' · '+Math.floor(100*(1-trainer!.queue[0].remaining/trainer!.queue[0].total))+'%';
  else if(!trainer){tip='Build a barracks first.';}
  else if(trainer.progress<1){
   const busy=workers.some(w=>w.order.kind==='build'&&w.order.target===trainer.id);
   if(busy)tip='Barracks under construction · '+Math.floor(trainer.progress*100)+'%';
   else if(!hasWorker)choose(worker,'Select a builder to finish the barracks.');
   else{choose(trainer,'Send your builder to the barracks.');perform=()=>action(point!,trainer);}
  }else if(primary!==trainer)choose(trainer,step===0?'Select your town center.':'Select the barracks.');
  else command('train',step===0?'villager':'spearman',step===0?'Recruit one villager.':'Recruit a '+troop.toLowerCase()+'.');
 }else if(step===1){
  if(!hasWorker)choose(worker,'Select a villager.');
  else{
   const origin=selected.find(e=>e.type==='villager')!;
   const wood=s.entities.filter(e=>e.type==='wood'&&!e.ghost&&e.amount>0).sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y))[0];
   if(wood){point=wood;tip='Send your villager to this tree.';perform=()=>action(wood,wood);}
   else tip='Explore until you see a tree.';
  }
 }else if(build){
  const name=BUILDINGS[build].name;
  if(!hasWorker||(!placement&&worker?.order.kind==='idle'&&!selected.some(w=>w.type==='villager'&&w.order.kind==='idle')))choose(worker,'Select a villager to build.');
  else if(placement!==build)command('build','place-'+build,'Choose '+name+'.');
  else{
   point=cap&&guideSite(s,cap,build);
   tip=point?'Place your '+name.toLowerCase()+' here.':'Place it on clear, visible ground.';
   if(point)perform=()=>action(point!);
  }
 }else if(step===6){selector='[aria-label="Select all army"]';tip='Select your army.';}
 else if(step===7){
  if(!selected.some(e=>military.includes(e))){selector='[aria-label="Select all army"]';tip='Select your army.';}
  else if(mode!=='attackMove')command('orders','advance','Choose Attack-move.');
  else if(cap){
   point={x:cap.x+(cap.x<s.size/2?10:-10),y:cap.y+(cap.y<s.size/2?9:-9)};
   tip='Send your army to explore.';perform=()=>action(point!);
  }
 }else tip='Break the rival capital and hold its ruins for 30 seconds.';
 const x=point?.x,y=point?.y;
 const target=useRef(point);target.current=point;
 useEffect(()=>{
  if(!showing||!selector)return;
  const el=document.querySelector<HTMLElement>(selector);
  if(!el)return;
  el.classList.add('guide-focus');
  el.scrollIntoView({block:'nearest',inline:'nearest'});
  return ()=>el.classList.remove('guide-focus');
 },[showing,selector,tab,open,primary?.id,step]);
 useEffect(()=>{
  if(!showing||x===undefined||y===undefined)return;
  closeCommands();
  let raf=0,first=true;
  const move=()=>{
   const node=marker.current,v=view.current,p=target.current;
   if(node&&v&&p){
    if(first){v.center(p);first=false;}
    const projected=v.worldToScreen(p);
    node.style.transform='translate3d('+projected.x+'px,'+projected.y+'px,0) translate(-50%,-50%)';
    node.style.visibility='visible';
   }
   raf=requestAnimationFrame(move);
  };
  move();return ()=>cancelAnimationFrame(raf);
 },[showing,step,!!point,tip]);
 if(obscured)return null;
 const done=step===lessons.length-1;
 return <>
  <aside className="field-guide" data-expanded={expanded}>
   {!expanded?<button aria-label="Tutorial tip" onClick={()=>setExpanded(true)}><Compass size={20}/> Guide · {step+1}/{lessons.length}</button>:<>
    <button aria-label="Locate objective" onClick={()=>{if(point)view.current?.center(point);else if(selector)document.querySelector(selector)?.scrollIntoView({block:'nearest'});}}><LocateFixed size={20}/></button>
    <div aria-live="polite"><small>{step+1}/{lessons.length} · <span>{lessons[step]}</span></small><strong>{tip}</strong></div>
    {!done&&<button aria-label="Next tip" title="Skip this step" onClick={()=>setStep(i=>i+1)}><ChevronRight size={19}/></button>}
    <button aria-label={done?'Finish guide':'Hide tutorial tip'} onClick={()=>{if(done)end();else{setExpanded(false);hide();}}}><X size={18}/></button>
   </>}
  </aside>
  {expanded&&point&&perform&&<button className="guide-marker" ref={marker} aria-label={tip} onClick={()=>{closeCommands();perform?.();}}><span/></button>}
 </>;
}
