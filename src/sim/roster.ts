import {isAnimal} from './nature';
import type {Entity,GameState} from './types';

interface Roster {entities:GameState['entities'];next:number;actors:Entity[];animals:Entity[]}
const rosters=new WeakMap<GameState,Roster>();

/** Thousands of trees never act, so every system that only cares about units and
 * buildings reads this list instead of walking the whole island each tick.
 * Lists keep id order, exactly like Object.values, and are replaced, never edited. */
function roster(s:GameState):Roster{
 let r=rosters.get(s);
 if(!r||r.entities!==s.entities||r.next>s.nextId){
  const all=Object.values(s.entities);
  r={entities:s.entities,next:s.nextId,actors:all.filter(e=>e.kind!=='resource'),animals:all.filter(isAnimal)};rosters.set(s,r);return r;
 }
 const present=(e:Entity)=>s.entities[e.id]===e;
 if(!r.actors.every(present))r.actors=r.actors.filter(present);
 if(!r.animals.every(present))r.animals=r.animals.filter(present);
 if(r.next<s.nextId){
  const born:Entity[]=[];for(let id=r.next;id<s.nextId;id++){const e=s.entities[id];if(e)born.push(e);}
  r.next=s.nextId;
  const actors=born.filter(e=>e.kind!=='resource'),animals=born.filter(isAnimal);
  if(actors.length)r.actors=[...r.actors,...actors];if(animals.length)r.animals=[...r.animals,...animals];
 }
 return r;
}
/** Every unit and building, in id order. */
export const actors=(s:GameState):readonly Entity[]=>roster(s).actors;
/** Every wild animal, in id order. */
export const animals=(s:GameState):readonly Entity[]=>roster(s).animals;
/** A deep copy of plain match data, several times faster than structuredClone. */
export function copyOf<T>(value:T):T{
 if(typeof value!=='object'||value===null)return value;
 if(Array.isArray(value))return value.map(copyOf) as T;
 const copy:Record<string,unknown>={};for(const key in value)copy[key]=copyOf(value[key]);return copy as T;
}
