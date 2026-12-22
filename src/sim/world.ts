import {FACTIONS,isTribe,tribeIds,buildingStats,unitStats,validFaction} from './factions';
import type { Entity, GameState, MatchConfig, Position } from './types';
import { BUILDINGS, UNITS, COLORS } from './definitions';
import { updateVisibility } from './visibility';
import {teamStarts,validateTeams} from './teams';
import {ANIMAL_TYPES,FOOD_SOURCES} from './nature';
import type {FoodSourceType} from './types';
import {isBlockedTerrain,TERRAIN} from './terrain';
import {isFrontier,validMapType} from './maps';
import {frontierStarts} from './frontier-maps';
import {populateFrontier} from './frontier-resources';
import {maraWrecks,placeWonders,wonderClearing,wreckside} from './wonders';
import {fishingGrounds} from './fishing-grounds';
import {battlefieldSize,generateBattlefield} from './map-generation';
export function random(s:GameState):number { let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296; }
export function spawn(s:GameState,kind:Entity['kind'],type:Entity['type'],owner:number,p:Position):Entity {
 const def=kind==='building'?buildingStats(type as keyof typeof BUILDINGS,s.players[owner]):kind==='unit'?unitStats(type as keyof typeof UNITS,s.players[owner]):null;
 const e:Entity={id:s.nextId++,kind,type,owner,...p,hp:def?.hp??100,maxHp:def?.hp??100,order:{kind:'idle'},path:[],cooldown:0,progress:1,queue:[],amount:type==='farm'?900:kind==='resource'?FOOD_SOURCES[type as FoodSourceType]?.amount??500:0,stance:'aggressive',garrison:[]};s.entities[e.id]=e;return e;
}
export function createGame(config:MatchConfig):GameState {
 if(config.faction!==undefined&&!validFaction(config.faction)||config.participants?.some(p=>p.faction!==undefined&&!validFaction(p.faction)))throw new Error('Choose a valid faction.');
 if(config.mapType!==undefined&&!validMapType(config.mapType))throw new Error('Choose a valid map type.');
 if(config.zombies!==undefined&&typeof config.zombies!=='boolean')throw new Error('Choose a valid zombie mode setting.');
 if(config.mapSize!==undefined&&!['standard','large','huge'].includes(config.mapSize))throw new Error('Choose a valid map size.');
 if(config.worldGeneration!==undefined&&config.worldGeneration!==2)throw new Error('Choose a valid world generation version.');
 const n=config.opponents+1;if(!Number.isInteger(n)||n<2||n>8||config.participants&&config.participants.length!==n)throw new Error('Choose between two and eight empires.');
 // Normalize only explicitly faction-enabled solo games. Existing saves and
 // factionless callers retain their original neutral balance and random stream.
 if(config.faction&&!config.participants){
  const tribes=isTribe(config.faction);
  const choices=(tribes?tribeIds.map(id=>FACTIONS[id]):Object.values(FACTIONS).filter(f=>!isTribe(f.id))).filter(f=>f.id!==config.faction),offset=(config.seed>>>0)%choices.length;
  config={...config,participants:Array.from({length:n},(_,i)=>{
   if(i===0)return{name:'Your kingdom',controller:'human' as const,faction:config.faction};
   const faction=choices[(offset+i-1)%choices.length];return{name:`${faction.name} commander${i>choices.length?" II":""}`,controller:'ai' as const,faction:faction.id};
  })};
 }
 validateTeams(config.participants);const size=battlefieldSize(n,config.mapSize);
 const s:GameState={version:2,config:{...config,mapSize:config.mapSize??'large',worldGeneration:2},tick:0,rng:(config.seed>>>0)||1,nextId:1,nextEvent:1,size,terrain:[],entities:{},players:[],explored:Array.from({length:n},()=>Array(size*size).fill(0)),visible:Array.from({length:n},()=>Array(size*size).fill(0)),intel:Array.from({length:n},()=>({})),events:[],winner:null,paused:false};
 const speciesList=config.participants?.some(p=>isTribe(p.faction))?(['deer','cow','deer','deer'] as const):ANIMAL_TYPES;
 const corners=teamStarts(config,size)??(n===2||n===4?[{x:18,y:18},{x:size-20,y:size-20},{x:size-20,y:18},{x:18,y:size-20}]:Array.from({length:n},(_,i)=>{const a=-Math.PI*.75+i*Math.PI*2/n,r=size/2-24;return{x:Math.round(size/2+Math.cos(a)*r),y:Math.round(size/2+Math.sin(a)*r)};}));
 const starts=isFrontier(config.mapType)?frontierStarts(config.mapType,size,corners):corners;
 const land=generateBattlefield(size,config.seed,config.mapType??'lowlands',starts.slice(0,n));placeWonders(land,size,config.seed,config.mapType??'lowlands',starts.slice(0,n));Object.assign(s,land);
 for(let i=0;i<n;i++){
  const at=starts[i];const cap=spawn(s,'building','capital',i,at);
  s.players.push({faction:config.participants?.[i].faction??(i===0?config.faction:undefined),id:i,team:config.participants?.[i].team,controller:config.participants?.[i].controller??(i===0?'human':'ai'),name:config.participants?.[i].name??['Your empire','Redcliff','Goldmere','Duskwatch','Ashford','Silverfen','Briarhold','Stormreach'][i],color:COLORS[i],alive:true,age:1,resources:{food:350,wood:450,stone:200,gold:150},capital:cap.id,weapons:0,armor:0,ai:{nextThink:20+i*10,raids:0}});
  cap.hp=cap.maxHp=buildingStats('capital',s.players[i]).hp;
  for(let j=0;j<6;j++)spawn(s,'unit','villager',i,{x:at.x-1+(j%3)*1.3,y:at.y+4+Math.floor(j/3)*1.2});
  spawn(s,'unit','scout',i,{x:at.x+5,y:at.y+3});
  for(let j=0;j<18;j++){const a=j*Math.PI*2/18;spawn(s,'resource','wood',-1,{x:Math.round(at.x+Math.cos(a)*10),y:Math.round(at.y+Math.sin(a)*10)});}
  for(let j=0;j<4;j++){spawn(s,'resource',speciesList[j],-1,{x:at.x+5+j,y:at.y-5});spawn(s,'resource','gold',-1,{x:at.x-6+j,y:at.y+5});spawn(s,'resource','stone',-1,{x:at.x-7+j,y:at.y-5});}
  for(let j=0;j<2;j++)spawn(s,'resource','berries',-1,{x:at.x-4-j*1.5,y:at.y+2});
 }
 // Metal salvaged from a fallen Mara ship is worth a journey.
 for(const wreck of maraWrecks(s.terrain,size))for(const p of wreckside(s.terrain,size,wreck).filter((_,j)=>j%2===0).slice(0,3))spawn(s,'resource','gold',-1,p);
 const clearWonders=()=>{for(const w of wonderClearing(s.terrain,size))for(const e of Object.values(s.entities))if(e.type==='wood'&&Math.hypot(e.x-w.x,e.y-w.y)<w.r+(e.x+e.y>w.x+w.y?2:0))delete s.entities[e.id];};
 const stockWaters=()=>{if((config.mapType??'lowlands')!=='lowlands')for(const p of fishingGrounds(s.terrain,size,config.seed,starts.slice(0,n)))spawn(s,'resource','fish',-1,p);};
 if(isFrontier(config.mapType)){populateFrontier(s,starts.slice(0,n),()=>random(s),(type,p)=>{spawn(s,'resource',type,-1,p);},[...speciesList]);stockWaters();clearWonders();updateVisibility(s);return s;}
 const occupied=new Set(Object.values(s.entities).map(e=>`${Math.floor(e.x)},${Math.floor(e.y)}`));
 for(let j=0;j<size*size*.12;j++){
  const x=4+Math.floor(random(s)*(size-8)),y=4+Math.floor(random(s)*(size-8)),tile=s.terrain[y*size+x],key=`${x},${y}`;
  if(isBlockedTerrain(tile)||tile===TERRAIN.ford||tile===TERRAIN.bridge||occupied.has(key)||starts.slice(0,n).some(p=>Math.hypot(x-p.x,y-p.y)<18))continue;
  const r=random(s),species=speciesList[Math.floor(random(s)*speciesList.length)];
  // Trees favor the coherent woodland patches produced by the same map seed.
  if(r<.74&&tile!==TERRAIN.woodland&&random(s)>.08)continue;
  spawn(s,'resource',r<.74?'wood':r<.83?species:r<.87?'berries':r<.94?'stone':'gold',-1,{x,y});occupied.add(key);
 }
 stockWaters();clearWonders();updateVisibility(s);return s;
}
