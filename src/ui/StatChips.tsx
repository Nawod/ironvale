import {Shield,Swords,Target,Gauge} from 'lucide-react';
import {attackRange} from '../sim/combat-tactics';
import {unitStats} from '../sim/factions';
import type {Entity,Snapshot,UnitType} from '../sim/types';
const tidy=(n:number)=>Number(n.toFixed(1));
/** Attack, armor, range and speed at a glance, with the owner's upgrades included. */
export function StatChips({unit,snapshot:s}:{unit:Entity;snapshot:Snapshot}){
 const owner=s.players[unit.owner],def=unit.kind==='unit'?unitStats(unit.type as UnitType,owner):undefined;if(!def)return null;
 const chips=[['attack',Swords,tidy(def.damage+(owner?.weapons??0)*3)],['armor',Shield,tidy(def.armor+(owner?.armor??0)*2)],['range',Target,tidy(attackRange(s,unit).base)],['speed',Gauge,tidy(def.speed)]] as const;
 return <ul className="stat-chips" aria-label="Unit statistics">{chips.map(([kind,Icon,value])=><li key={kind} data-kind={kind} title={`${value} ${kind}`}><Icon size={16} aria-hidden="true"/>{value}<span className="sr-only"> {kind}</span></li>)}</ul>;
}
