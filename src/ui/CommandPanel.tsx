import {specialty,arsenal} from '../sim/arsenal';
import {isTribe,tribalBuilding} from '../sim/factions';
import {elite} from '../sim/elites';
import {CARGO_SLOTS,hasHarbors,naval,workboat} from '../sim/naval';
import {useEffect,useId,useMemo,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {Anchor,ArrowRightLeft,ArrowUp,Castle,Coins,Flag,Footprints,Hammer,Hand,Leaf,Map,Mountain,Move,Shield,Swords,Trash2,TreePine,Users,Wheat} from 'lucide-react';
import {AGE_COSTS,AGE_NAMES,BUILDINGS,UNITS,wallUpgrade} from '../sim/definitions';
import {pendingTaskCount} from '../sim/tasks';
import {MAX_RECRUIT_BATCH,scaledCost} from '../sim/production';
import type {BuildingType,Entity,QueueItem,Resource,Snapshot} from '../sim/types';
import {EntityPortrait} from './EntityPortrait';
import {commandPortrait} from '../render/portraits';
import {SelectionRoster} from './SelectionRoster';
import {WorkerTasks} from './WorkerTasks';
import {buildingStats,unitStats,unitName,populationCost,tradeReturn,airborne} from '../sim/factions';
import {UnitTactics} from './UnitTactics';
import {GRID_KEYS,gridSlot} from './command-keys';

interface CommandPanelProps {
 snapshot:Snapshot;
 selected:Entity[];
 mode:string;
 placement?:BuildingType;
 issue:(command:any)=>void;
 select:(ids:number[])=>void;
 setMode:(mode:string)=>void;
 setPlacement:(building?:BuildingType)=>void;
 startWallLine?:(building:'palisade'|'wall')=>void;
}

type Tab='orders'|'build'|'tasks'|'train'|'improve'|'manage';
const TAB_ICONS={orders:Swords,build:Hammer,tasks:Leaf,train:Users,improve:ArrowUp,manage:Castle};
const TAB_LABELS:Record<Tab,string>={orders:'Orders',build:'Build',tasks:'Tasks',train:'Train',improve:'Improve',manage:'Manage'};
const RESOURCE_ICONS={food:Wheat,wood:TreePine,stone:Mountain,gold:Coins};

function costText(cost:Partial<Record<Resource,number>>):string {
 return Object.entries(cost).map(([resource,amount])=>`${amount} ${resource}`).join(' · ');
}

function buildingName(building:Entity,player?:Snapshot['players'][number]):string {
 return building.type==='wall'&&building.wallTier===3?'Reinforced stone wall':buildingStats(building.type as BuildingType,player).name;
}

function ResourceCost({cost}:{cost:Partial<Record<Resource,number>>}) {
 return <span className="cost">{Object.entries(cost).map(([resource,amount])=>{
  const Icon=RESOURCE_ICONS[resource as Resource];
  return <span key={resource} title={resource}><Icon size={14} aria-hidden="true"/><span className="sr-only">{resource} </span>{amount}</span>;
 })}</span>;
}

export function CommandPanel({snapshot:s,selected,mode,placement,issue,select,setMode,setPlacement,startWallLine}:CommandPanelProps) {
 const pid=s.playerId,player=s.players[pid],primary=selected[0];
 const units=selected.filter(entity=>entity.owner===pid&&entity.kind==='unit');
 const workers=units.filter(entity=>entity.type==='villager'),soldiers=units.filter(entity=>entity.type!=='villager'&&!workboat(entity));
 const building=primary?.kind==='building'&&primary.owner===pid&&primary.hp>0?primary:undefined;
 const complete=building?.progress===1;
 const farmer=building?.type==='farm'?s.entities.find(e=>e.owner===pid&&e.type==='villager'&&e.order.kind==='idle'&&!e.carry):undefined;
 const definition=building?buildingStats(building.type as BuildingType,player):undefined;
 const nextWall=building?wallUpgrade(building):undefined;
 const originalCapital=!!building&&(building.type==='capital'||s.players.some(p=>p.capital===building.id));
 const canImprove=!!building&&complete&&(building.id===player.capital&&player.age<3||building.type==='smithy'||building.type==='palisade'||building.type==='wall');
 const tabs:Tab[]=building?[...(complete&&definition?.trains?.length?['train' as const]:[]),...(canImprove?['improve' as const]:[]),'manage']:workers.length?['orders','build','tasks']:units.length?['orders']:[];
 const category=building?'building':workers.length?'workers':units.length?'soldiers':'none';
 const context=`${primary?.id??'none'}:${category}:${tabs.join(',')}`;
 const [tabState,setTabState]=useState<{context:string;tab:Tab}>({context,tab:tabs[0]??'orders'});
 const activeTab=tabState.context===context&&tabs.includes(tabState.tab)?tabState.tab:tabs[0];
 const [removeConfirmation,setRemoveConfirmation]=useState<number>();
 const [tradeSell,setTradeSell]=useState<Resource>('wood'),[tradeBuy,setTradeBuy]=useState<Resource>('gold');
 const [recruitBatch,setRecruitBatch]=useState(1);
 const selectionKey=selected.map(entity=>entity.id).join(',');
 const [detail,setDetail]=useState<{name:string;cost:Partial<Record<Resource,number>>;note:string}>();
 const grid=useRef<HTMLDivElement>(null);
 const id=useId();
 // Terrain never changes during a match, so one look per map is enough.
 const harbors=useMemo(()=>hasHarbors(s.terrain,s.size),[s.size,s.config.seed,s.config.mapType]);
 const transports=units.filter(entity=>entity.type==='transport');
 const pendingCount=workers.reduce((count,worker)=>count+pendingTaskCount(worker),0);

 useEffect(()=>setRemoveConfirmation(undefined),[selectionKey]);

 const canBuild=tabs.includes('build');
 useEffect(()=>setDetail(undefined),[context,activeTab]);
 useEffect(()=>{
  // Letters press the grid button that shows them, so every rule stays in one place.
  const press=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||document.querySelector('.modal'))return;
   if(event.code==='KeyB'&&canBuild&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!(event.target as HTMLElement).closest?.('input,select,textarea,[contenteditable=true]')){event.preventDefault();setTabState({context,tab:'build'});return;}
   const slot=gridSlot(event);if(slot<0||activeTab!=='build'&&activeTab!=='train')return;
   const button=grid.current?.querySelector<HTMLButtonElement>(`[data-key="${GRID_KEYS[slot]}"]`);
   if(button){event.preventDefault();button.click();}
  };
  window.addEventListener('keydown',press);return()=>window.removeEventListener('keydown',press);
 },[context,activeTab,canBuild]);
 const lacks=(cost:Partial<Record<Resource,number>>)=>Object.entries(cost).some(([resource,amount])=>player.resources[resource as Resource]<amount!);
 const describe=(name:string,cost:Partial<Record<Resource,number>>,note:string)=>{const show=()=>setDetail({name,cost,note});return {onPointerEnter:show,onFocus:show,onPointerLeave:()=>setDetail(undefined),onBlur:()=>setDetail(undefined)};};
 const hotkey=(slot:number)=>{const key=GRID_KEYS[slot];return key?{'data-key':key,'aria-keyshortcuts':key}:{};};
 const activateTab=(tab:Tab)=>{setTabState({context,tab});setRemoveConfirmation(undefined);};
 const handleTabKey=(event:ReactKeyboardEvent<HTMLButtonElement>,index:number)=>{
  let next:number;
  if(event.key==='ArrowRight')next=(index+1)%tabs.length;
  else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=tabs.length-1;
  else return;
  event.preventDefault();event.stopPropagation();activateTab(tabs[next]);
  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
 };
 const stop=()=>{setPlacement(undefined);setMode('');issue({type:'order',ids:units.map(entity=>entity.id),order:{kind:'idle'}});};
 const queueLabel=(item:QueueItem)=>item.kind==='unit'?`Training ${unitName(item.unit!,player)}`:item.kind==='age'?'Advancing empire':item.kind==='wall'?`Upgrading to ${nextWall?.name??'wall'}`:`Researching ${item.kind}`;
 const queueRow=(item:QueueItem,index:number)=><div className="queue-item" key={index}><EntityPortrait type={item.kind==='unit'?item.unit!:item.kind==='wall'?'wall':building!.type} owner={pid} faction={player.faction} age={item.kind==='age'?Math.min(3,player.age+1):player.age} wallTier={item.kind==='wall'&&nextWall?.age===3?3:undefined}/><div className="queue-description"><span>{queueLabel(item)}</span><progress aria-label={item.kind==='unit'?`Training ${unitName(item.unit!,player)}`:item.kind==='wall'?'Wall upgrade progress':'Research progress'} max={item.total} value={item.total-item.remaining}/></div><small>{Math.ceil(item.remaining)}s left</small></div>;

 return <div className="command-panel">
  {tabs.length>0&&<div className="command-tabs" role="tablist" aria-label="Selected unit actions">{tabs.map((tab,index)=>{const Icon=TAB_ICONS[tab];return <button key={tab} data-guide={tab} id={`${id}-tab-${tab}`} role="tab" aria-selected={activeTab===tab} aria-controls={`${id}-panel-${tab}`} tabIndex={activeTab===tab?0:-1} className={activeTab===tab?'active':''} onClick={()=>activateTab(tab)} onKeyDown={event=>handleTabKey(event,index)}><Icon size={17} aria-hidden="true"/>{TAB_LABELS[tab]}{tab==='tasks'&&pendingCount>0?` (${pendingCount})`:''}</button>})}{detail&&<div className="command-detail" aria-hidden="true"><strong>{detail.name}</strong>{lacks(detail.cost)&&<em>Not enough</em>}<ResourceCost cost={detail.cost}/><span>{detail.note}</span></div>}</div>}

  {activeTab?<div ref={grid} className="command-content" role="tabpanel" id={`${id}-panel-${activeTab}`} aria-labelledby={`${id}-tab-${activeTab}`} tabIndex={0}>
   {activeTab==='orders'&&<>
    <SelectionRoster selected={selected} playerId={pid} faction={player.faction} select={select} className="selection-roster-mobile"/>
    {units.length===1&&units[0].type!=='villager'&&<UnitTactics unit={units[0]} snapshot={s}/>}
    <div className="order-buttons">{[
     {key:'move',label:'Move',Icon:Move},
     ...(units.length&&units.every(workboat)?[]:[{key:'attackMove',label:'Attack-move',Icon:Swords},{key:'patrol',label:'Patrol',Icon:Footprints}]),
     {key:'idle',label:'Stop',Icon:Hand},
     ...(workers.length?[{key:'gather',label:'Gather',Icon:Leaf},{key:'repair',label:'Repair',Icon:Hammer}]:units.some(e=>e.type==='fishingBoat')?[{key:'gather',label:'Fish',Icon:Leaf}]:units.some(e=>!airborne(e)&&!naval(e))?[{key:'garrison',label:'Garrison',Icon:Castle}]:[]),
    ].map(({key,label,Icon})=><button key={key} data-guide={key==='attackMove'?'advance':undefined} className={mode===key?'active':''} aria-pressed={key!=='idle'?mode===key:undefined} onClick={()=>{if(key==='idle')stop();else{setPlacement(undefined);setMode(key);}}}><Icon size={18} aria-hidden="true"/>{label}</button>)}</div>
    {transports.map(boat=><button key={boat.id} className="unload-transport" disabled={!boat.garrison.length} onClick={()=>issue({type:'ungarrison',building:boat.id})}><Anchor size={18} aria-hidden="true"/>{boat.garrison.length?`Unload ${boat.garrison.length} of ${CARGO_SLOTS} at the shore`:'No passengers aboard'}</button>)}
    {!!soldiers.length&&<label className="stance-control">Army stance<select aria-label="Army stance" value={soldiers[0].stance} onChange={event=>issue({type:'stance',ids:soldiers.map(entity=>entity.id),stance:event.target.value})}><option value="aggressive">Aggressive</option><option value="defensive">Defensive</option><option value="hold">Hold position</option></select></label>}
    {!!soldiers.length&&<label className="stance-control">Formation<select aria-label="Army formation" value={soldiers[0].formation??'line'} onChange={event=>issue({type:'formation',ids:soldiers.map(entity=>entity.id),formation:event.target.value})}><option value="line">Line · melee in front</option><option value="box">Box · compact ranks</option><option value="spread">Spread · wider spacing</option></select></label>}
    <p className="command-guidance">{transports.length?'Select land units and right-click a transport, or use Garrison, to board.':'Choose an order, then a destination or target on the battlefield.'}</p>
   </>}

   {activeTab==='build'&&<div className="building-buttons">{startWallLine&&(['palisade','wall'] as const).map((type,slot)=><button key={`line-${type}`} {...hotkey(slot)} {...describe(`${BUILDINGS[type].name} line`,{},'Set two endpoints')} className="asset-button wall-line-choice" aria-label={`Build ${BUILDINGS[type].name} line`} disabled={player.age<BUILDINGS[type].age} onClick={()=>startWallLine(type)}><EntityPortrait type={type} owner={pid} faction={player.faction} age={player.age}/><span><span className="build-name">{BUILDINGS[type].name} line</span><small className="duration">Set endpoints</small></span><kbd aria-hidden="true">{GRID_KEYS[slot]}</kbd></button>)}{Object.keys(BUILDINGS).map(type=>[type,buildingStats(type as BuildingType,player)] as const).filter(([type])=>!['capital','outpost'].includes(type)&&(type!=='dock'||harbors)&&(!tribalBuilding(type as BuildingType)||isTribe(player.faction))).map(([type,def],i)=><button key={type} data-guide={'place-'+type} data-short={lacks(def.cost)} {...hotkey(i+(startWallLine?2:0))} {...describe(def.name,def.cost,player.age<def.age?'Unlocks in '+AGE_NAMES[def.age]:`${def.seconds}s`)} className={'asset-button '+(placement===type&&mode!=='wallLine'?'active':'')} disabled={player.age<def.age} title={`${def.name}: ${costText(def.cost)} · ${def.seconds}s construction${player.age<def.age?' — unlocks in '+AGE_NAMES[def.age]:''}`} aria-label={`Build ${def.name}`} aria-pressed={placement===type&&mode!=='wallLine'} onClick={()=>{setMode('');setPlacement(type as BuildingType);}}><EntityPortrait type={type as BuildingType} owner={pid} faction={player.faction} age={player.age}/><span><span className="build-name">{def.name}</span><ResourceCost cost={def.cost}/><small className="duration">{def.seconds}s<span className="sr-only"> construction</span></small></span>{GRID_KEYS[i+(startWallLine?2:0)]&&<kbd aria-hidden="true">{GRID_KEYS[i+(startWallLine?2:0)]}</kbd>}</button>)}
    {s.entities.find(entity=>entity.id===player.capital)?.hp===0&&<button className="asset-button" onClick={()=>issue({type:'rebuild',workers:workers.map(entity=>entity.id)})}><Hammer size={22} aria-hidden="true"/><span>Rebuild capital</span></button>}
   </div>}

   {activeTab==='tasks'&&<>
    <WorkerTasks workers={workers} snapshot={s}/>
    {!pendingCount&&<p className="command-guidance">No saved tasks. New orders let villagers return to their earlier work.</p>}
    <button className="clear-tasks" onClick={stop}><Hand size={18} aria-hidden="true"/>Stop</button><p className="command-guidance">Stop clears current orders and all saved tasks.</p>
   </>}

   {activeTab==='train'&&building&&<div className="action-buttons"><label className="recruit-batch">Units per order<select aria-label="Recruitment batch size" value={recruitBatch} onChange={event=>setRecruitBatch(+event.target.value)}><option value={1}>1 unit</option><option value={MAX_RECRUIT_BATCH}>{MAX_RECRUIT_BATCH} units</option></select></label>{definition?.trains?.map((unit,i)=><button key={unit} data-guide={unit} data-short={lacks(scaledCost(unitStats(unit,player).cost,recruitBatch))} {...hotkey(i)} className="asset-button" aria-label={`Recruit ${recruitBatch===1?'':`${recruitBatch} `}${unitStats(unit,player).name}`} title={`${recruitBatch} × ${unitStats(unit,player).name}: ${costText(scaledCost(unitStats(unit,player).cost,recruitBatch))} · ${unitStats(unit,player).seconds*recruitBatch}s sequential training`} disabled={player.age<unitStats(unit,player).age} onClick={()=>issue({type:'recruit',building:building.id,unit,count:recruitBatch})}><EntityPortrait type={unit} owner={pid} faction={player.faction} age={player.age}/><span>{recruitBatch>1?`${recruitBatch} × `:''}{unitStats(unit,player).name}{(specialty(unit)??elite(unit))&&<small>{(specialty(unit)??elite(unit))?.power}</small>}<ResourceCost cost={scaledCost(unitStats(unit,player).cost,recruitBatch)}/><small className="duration">{unitStats(unit,player).seconds*recruitBatch}s {recruitBatch>1?'total training':'training'}</small><small className="population-cost">{populationCost(unit)*recruitBatch} population</small></span><kbd aria-hidden="true">{GRID_KEYS[i]}</kbd></button>)}<button className="asset-button rally-set" aria-label="Set rally point" aria-pressed={mode==='rally'} onClick={()=>{setPlacement(undefined);setMode('rally');}}><Flag size={23}/><span>Set rally point<small className="duration">Choose ground or a resource</small></span></button>{building.rally&&<button className="asset-button" aria-label="Clear rally point" onClick={()=>issue({type:'clearRally',building:building.id})}><Hand size={23}/><span>Clear rally point<small className="duration">New recruits stay here</small></span></button>}</div>}

   {activeTab==='improve'&&building&&<div className="action-buttons">
    {building.id===player.capital&&player.age<3&&<button className="asset-button research-button" onClick={()=>issue({type:'research',building:building.id,research:'age'})}><ArrowUp size={24} aria-hidden="true"/><span>Advance to {AGE_NAMES[player.age+1]}<ResourceCost cost={AGE_COSTS[player.age]}/><small className="duration">45s research</small></span></button>}
    {building.type==='smithy'&&(['weapons','armor'] as const).map(research=><button className="asset-button research-button" key={research} onClick={()=>issue({type:'research',building:building.id,research})}>{research==='weapons'?<Swords size={24} aria-hidden="true"/>:<Shield size={24} aria-hidden="true"/>}<span>Upgrade {research}<small>Level {player[research]+1}</small>{research==='weapons'&&player.weapons===0&&isTribe(player.faction)&&<small>Forge {arsenal[player.faction].item} · {arsenal[player.faction].effect}</small>}<ResourceCost cost={{food:100*(player[research]+1),gold:80*(player[research]+1)}}/><small className="duration">30s research</small></span></button>)}
    {nextWall&&<button className="asset-button wall-upgrade" aria-label={`Upgrade to ${nextWall.name}`} disabled={player.age<nextWall.age||building.queue.length>0||Object.entries(nextWall.cost).some(([resource,amount])=>player.resources[resource as Resource]<amount!)} onClick={()=>issue({type:'upgradeWall',building:building.id})}><Shield size={24} aria-hidden="true"/><span>Upgrade to {nextWall.name}<ResourceCost cost={nextWall.cost}/><small className="duration">{nextWall.seconds}s upgrade</small></span></button>}
    {nextWall&&player.age<nextWall.age&&<p className="wall-guidance">Requires town hall level {nextWall.age}</p>}
    {building.type==='wall'&&building.wallTier===3&&<p className="wall-guidance">Maximum wall strength</p>}
   </div>}

   {activeTab==='manage'&&building&&<>
    {complete&&<>
     <div className="action-buttons">{!!building.garrison.length&&<button onClick={()=>issue({type:'ungarrison',building:building.id})}><Users size={20} aria-hidden="true"/>Release garrison ({building.garrison.length})</button>}
      {building.type==='farm'&&<button disabled={!farmer} onClick={()=>{
       if(!farmer)return;
       issue({type:'order',ids:[farmer.id],order:{kind:'gather',target:building.id}});select([farmer.id]);
      }}><Wheat size={20} aria-hidden="true"/>{farmer?'Assign a farmer':'No idle villagers'}</button>}
     </div>
     {building.type==='market'&&<div className="trade"><select aria-label="Sell resource" value={tradeSell} onChange={event=>setTradeSell(event.target.value as Resource)}>{Object.keys(RESOURCE_ICONS).map(resource=><option key={resource}>{resource}</option>)}</select><ArrowRightLeft size={16} aria-hidden="true"/><select aria-label="Buy resource" value={tradeBuy} onChange={event=>setTradeBuy(event.target.value as Resource)}>{Object.keys(RESOURCE_ICONS).map(resource=><option key={resource}>{resource}</option>)}</select><button onClick={()=>issue({type:'trade',sell:tradeSell,buy:tradeBuy})}>Exchange 100 for {tradeReturn(player)}</button></div>}
    </>}
    <div className="building-management">{originalCapital?<p>Town centers stay fixed to protect the conquest objective.</p>:<>
     <div className="management-buttons"><button aria-label="Move building" aria-pressed={mode==='relocate'} disabled={!complete||!!building.queue.length||!!building.garrison.length} onClick={()=>{setRemoveConfirmation(undefined);setPlacement(building.type as BuildingType);setMode('relocate');}}><Move size={18} aria-hidden="true"/>Move building</button><button aria-label="Remove building" disabled={!!building.queue.length||!!building.garrison.length} onClick={()=>setRemoveConfirmation(building.id)}><Trash2 size={18} aria-hidden="true"/>Remove building</button></div>
     {removeConfirmation===building.id?<div className="remove-confirmation" role="group" aria-label="Confirm building removal"><p>Remove {buildingName(building,player)} permanently? Resources are not refunded.</p><button aria-label="Confirm removal" onClick={()=>{issue({type:'removeBuilding',building:building.id});setRemoveConfirmation(undefined);}}>Confirm removal</button><button onClick={()=>setRemoveConfirmation(undefined)}>Keep building</button></div>:<p>Empty the queue and garrison first. Buildings must be clear of enemies and safe from attacks for 10 seconds. Moving preserves damage and upgrades.</p>}
    </>}</div>
   </>}
  </div>:<div className="command-content command-hint"><Map size={24} aria-hidden="true"/><p>Select your villagers, soldiers, or a building to give orders.</p><small>Explore the land. Shape its future.</small></div>}

  {building&&building.queue.length>0&&<div className="queue" aria-label="Production queue">{building.queue[0].kind==='unit'&&s.population+(building.queue[0].unit?populationCost(building.queue[0].unit):1)>s.capacity&&<p className="production-paused" role="status">Training paused: build houses for more population.</p>}{queueRow(building.queue[0],0)}{building.queue.length>1&&<div className="queue-more"><small>{building.queue.length===2?<>Next: <span>{queueLabel(building.queue[1])}</span></>:`${building.queue.length-1} more queued`}</small><div className="queue-chips" aria-hidden="true">{building.queue.slice(1,9).map((item,index)=><span key={index} title={queueLabel(item)}><img alt="" src={commandPortrait(item.kind==='unit'?item.unit!:item.kind==='wall'?'wall':building.type,pid,player.age,item.kind==='wall'&&nextWall?.age===3?3:undefined,player.faction)}/></span>)}</div></div>}</div>}
 </div>;
}
