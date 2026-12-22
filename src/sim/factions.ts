import {arsenal} from './arsenal';
import {elites} from './elites';
import {naval,shipName} from './naval';
import type {BuildingType,Entity,FactionId,TribeId,Player,UnitType} from './types';
import {BUILDINGS,UNITS} from './definitions';
import type {BuildingDef,UnitDef} from './definitions';
export interface FactionDef {id:FactionId;name:string;era:string;category:'historical'|'legendary';summary:string;specialties:string[];architecture:'lankan'|'dravidian'|'colonial'|'legendary'}
// The old registry stays available for loading pre-Seal saves and portrait banks.
const LEGACY:Record<Exclude<FactionId,TribeId>,FactionDef>={
 anuradhapura:{id:'anuradhapura',name:'Anuradhapura',era:'Ancient kingdom',category:'historical',summary:'An ancient Lankan kingdom with elephant armies and an epic warrior tradition.',specialties:['War elephants: +10% health','Yodha: epic champions inspired by legend, not literal giants'],architecture:'lankan'},
 polonnaruwa:{id:'polonnaruwa',name:'Polonnaruwa',era:'Medieval kingdom',category:'historical',summary:'A kingdom of irrigation, farming and monumental stone construction.',specialties:['War elephants','Farms cost 20% less wood','Stone buildings construct 15% faster'],architecture:'lankan'},
 kandy:{id:'kandy',name:'Kandy',era:'Highland kingdom',category:'historical',summary:'A highland kingdom drawing on forest warfare, firearms and fortified defense.',specialties:['Musketeers and war elephants','Towers and fortresses: +15% health'],architecture:'lankan'},
 chola:{id:'chola',name:'Chola',era:'Medieval South Indian empire',category:'historical',summary:'An expansionist South Indian power with spear infantry and elephants.',specialties:['War elephants','Spearmen and pikemen: +15% attack'],architecture:'dravidian'},
 elara:{id:'elara',name:'Elara',era:'Ancient Anuradhapura reign',category:'historical',summary:'A faction inspired by the Tamil ruler of ancient Anuradhapura.',specialties:['War elephants','Spear and sword infantry: +1 armor'],architecture:'dravidian'},
 jaffna:{id:'jaffna',name:'Jaffna',era:'Medieval northern kingdom',category:'historical',summary:'A northern kingdom represented through archery, trade and elephant forces.',specialties:['War elephants','Archers and crossbowmen: +10% attack','Market exchanges return 75 per 100'],architecture:'dravidian'},
 portuguese:{id:'portuguese',name:'Portuguese',era:'Early colonial period',category:'historical',summary:'A colonial faction centered on firearms, cannon and coastal forts.',specialties:['Musketeers and cannon','Fortresses: +20% health'],architecture:'colonial'},
 dutch:{id:'dutch',name:'Dutch',era:'Dutch colonial period',category:'historical',summary:'A colonial trading power with firearm troops and artillery.',specialties:['Musketeers and cannon','Markets cost 20% less wood','Market exchanges return 80 per 100'],architecture:'colonial'},
 british:{id:'british',name:'British',era:'British colonial period',category:'historical',summary:'A later colonial faction with expensive ranged infantry and artillery.',specialties:['Musketeers, riflemen and cannon'],architecture:'colonial'},
 ravana:{id:'ravana',name:'Ravana',era:'Mythic Lanka',category:'legendary',summary:'A clearly legendary faction inspired by the Ramayana and later Lankan folklore.',specialties:['War elephants and champions','Dandu Monara: costly legendary flying craft; cannot occupy or garrison'],architecture:'legendary'},
};
export const TRIBES = {
 yakka:{name:'Yakka',era:'Veil of the Warden',summary:'Masked guardians of the cliff cities.',specialties:['Warden spears deal 25% more damage at night','Wardens strike Mara for double damage'],weapon:'spearman',title:'Warden spear',art:'anuradhapura'},
 raksha:{name:'Raksha',era:'Star forge',summary:'Star-readers of the iron halls.',specialties:['Star-forged blades pierce 3 armor','Scouts see 3 tiles farther · Dandu Monara unlocked'],weapon:'swordsman',title:'Star blade',art:'chola'},
 naga:{name:'Naga',era:'River blessing',summary:'Serpent-crowned keepers of the waterways.',specialties:['River pikes deal 40% more damage near water','Paddy farms cost 20% less wood'],weapon:'pikeman',title:'River pike',art:'polonnaruwa'},
 deva:{name:'Deva',era:'Canopy sight',summary:'Longbow hunters of the forest canopy.',specialties:['Leaf bows gain 1 range and 2 sight','Archers deal 25% more damage from woodland'],weapon:'archer',title:'Leaf bow',art:'jaffna'},
 giants:{name:'Giants',era:'Mountain breaker',summary:'The Yodha clans of the high peaks.',specialties:['Yodha giants gain 150 health and double damage against buildings','Stone structures take 15% less time to build'],weapon:'champion',title:'Yodha giant',art:'ravana'},
 humans:{name:'Humans',era:'Coastal kinship',summary:'Fishing clans of the southern shores.',specialties:['Coast guards gain 2 armor · villagers train 20% faster','Markets return 80 resources per 100'],weapon:'spearman',title:'Coast guard',art:'kandy'}
} as const;
export const tribeIds=Object.keys(TRIBES) as TribeId[];
export const isTribe=(id:unknown):id is TribeId=>typeof id==='string'&&Object.hasOwn(TRIBES,id);
export const artFaction=(id:string|undefined)=>isTribe(id)?TRIBES[id].art:id;
export const FACTIONS:Record<FactionId,FactionDef>={...LEGACY,...Object.fromEntries(tribeIds.map(id=>[id,{id,...TRIBES[id],category:'legendary',architecture:'lankan'}]))} as Record<FactionId,FactionDef>;
type FactionPlayer=Pick<Player,'faction'>;
export function validFaction(value:unknown):value is FactionId{return typeof value==='string'&&Object.hasOwn(FACTIONS,value);}
export function factionFor(player?:FactionPlayer):FactionDef|undefined{return player?.faction?FACTIONS[player.faction]:undefined;}
const elephants=new Set<FactionId>(['anuradhapura','polonnaruwa','kandy','chola','elara','jaffna','ravana']);
const firearms=new Set<FactionId>(['kandy','portuguese','dutch','british']);
export function factionUnitTypes(player:FactionPlayer|undefined,building:BuildingType):UnitType[]{
 const types=[...(BUILDINGS[building].trains??[])],f=player?.faction;if(!f)return types;
 if(isTribe(f)){
  if(building===arsenal[f].building)types.push(arsenal[f].unit);
  if(building==='monument')types.push(elites[f].unit);
  if(building==='stable')types.push('warElephant');
  if(building==='barracks'&&(f==='giants'||f==='yakka'))types.push('champion');
  if(building==='workshop'&&f==='raksha')types.push('danduMonara');
  return types;
 }
 if(building==='stable'&&elephants.has(f))types.push('warElephant');
 if(building==='barracks'&&(f==='anuradhapura'||f==='ravana'))types.push('champion');
 if(building==='range'&&firearms.has(f))types.push('musketeer');
 if(building==='range'&&f==='british')types.push('rifleman');
 if(building==='workshop'&&['portuguese','dutch','british'].includes(f))types.push('cannon');
 if(building==='workshop'&&f==='ravana')types.push('danduMonara');
 return types;
}
export function unitName(type:UnitType,player?:FactionPlayer):string{const f=player?.faction;
 if(isTribe(f)){
  if(f==='giants'){
   if(type==='scout')return 'Elephant scout';
   if(type==='cavalry')return 'Elephant rider';
   if(type==='heavyCavalry')return 'Elephant lancer';
  }
  const ship=shipName(type,f);if(ship)return ship;
  if(TRIBES[f].weapon===type)return TRIBES[f].title;
  if(type==='champion')return 'Great Warden';
 }
 return type==='champion'?(player?.faction==='anuradhapura'?'Yodha champion':player?.faction==='ravana'?'Rakshasa giant':UNITS[type].name):UNITS[type].name;}
/** Shared authoritative stats for UI, humans and AI. Undefined faction keeps legacy balance. */
export function unitStats(type:UnitType,player?:FactionPlayer):UnitDef{
 const base=UNITS[type],f=player?.faction;if(!f)return base;
 let {hp,damage,armor,range,sight,seconds}=base;
 if(f==='giants'&&type==='champion')hp+=150;
 if(f==='deva'&&type==='archer'){range++;sight+=2;}
 if(f==='raksha'&&type==='scout')sight+=3;
 if(f==='humans'&&type==='spearman')armor+=2;
 if(f==='humans'&&type==='villager')seconds*=.8;
 if(f==='anuradhapura'&&type==='warElephant')hp*=1.1;
 if(f==='chola'&&['spearman','pikeman'].includes(type))damage*=1.15;
 if(f==='elara'&&['spearman','pikeman','swordsman'].includes(type))armor++;
 if(f==='jaffna'&&['archer','crossbowman'].includes(type))damage*=1.1;
 return {...base,range,sight,seconds,name:unitName(type,player),hp:Math.round(hp),damage:Math.round(damage*100)/100,armor};
}
export function buildingStats(type:BuildingType,player?:FactionPlayer):BuildingDef{
 const base=BUILDINGS[type],f=player?.faction;if(!f)return base;
 let hp=base.hp,seconds=base.seconds,cost=base.cost;
 if((f==='naga'||f==='polonnaruwa')&&type==='farm'||f==='dutch'&&type==='market')cost={...base.cost,wood:Math.ceil((base.cost.wood??0)*.8)};
 if((f==='giants'||f==='polonnaruwa')&&(base.cost.stone??0)>0)seconds*=.85;
 if(f==='kandy'&&['tower','fortress'].includes(type))hp*=1.15;
 if(f==='portuguese'&&type==='fortress')hp*=1.2;
 return {...base,name:type==='monument'&&isTribe(f)?elites[f].landmark:base.name,cost,hp:Math.round(hp),seconds,trains:factionUnitTypes(player,type)};
}
/** Buildings that belong to the ancient tribes only. */
export const tribalBuilding=(type:BuildingType):boolean=>type==='monument';
export function tradeReturn(player?:FactionPlayer):number{return player?.faction==='humans'||player?.faction==='dutch'?80:player?.faction==='jaffna'?75:65;}
export function populationCost(type:UnitType):number{return UNITS[type].population??1;}
export function airborne(e:Pick<Entity,'kind'|'type'>):boolean{return e.kind==='unit'&&e.type==='danduMonara';}
export function flightHeight(e:Pick<Entity,'kind'|'type'>):number{return airborne(e)?3:0;}
/** Craft in the air or on the water are out of reach of hand weapons. */
export function canAttack(a:Entity,b:Entity):boolean{if(a.kind==='unit'&&UNITS[a.type as UnitType].damage<=0)return false;return !airborne(b)&&!naval(b)||(a.kind==='unit'?UNITS[a.type as UnitType].range>2:a.kind==='building'&&(BUILDINGS[a.type as BuildingType].range??0)>2);}
