import {actors} from './roster';
import type {GameState,Player,TribeId} from './types';
import {isTribe} from './factions';

// Tick deadlines survive pauses, saves and server handover.
export const GIFTS:Record<TribeId,{name:string;effect:string}>={
 yakka:{name:'Warden’s veil',effect:'Soldiers take 40% less damage'},
 raksha:{name:'Forge fire',effect:'All troops deal 35% more damage'},
 naga:{name:'Healing tide',effect:'Units recover 4 health per second'},
 deva:{name:'Starfall',effect:'Archers fire twice as fast'},
 giants:{name:'Earthshaker',effect:'Troops deal double damage to structures'},
 humans:{name:'Rally the coast',effect:'Training queues run twice as fast'}
};
export function active(p:Player|undefined,tick:number){
 return p&&isTribe(p.faction)&&(p.giftUntil??0)>tick?p.faction:undefined;
}
export function invokeGift(s:GameState,p:Player){
 if(!isTribe(p.faction))return 'No tribal gift available.';
 if(p.age<2)return 'Advance to Town first.';
 if(s.entities[p.capital]?.hp<=0)return 'Rebuild your town center first.';
 if((p.giftReady??0)>s.tick)return 'Your tribal gift is recharging.';
 p.giftUntil=s.tick+400;
 p.giftReady=s.tick+2400;
 return null;
}
export function healingTide(s:GameState){
 if(!s.players.some(p=>active(p,s.tick)==='naga'&&(p.giftUntil!-s.tick)%20===19))return;
 for(const e of actors(s)){
  if(e.kind==='unit'&&e.hp>0&&active(s.players[e.owner],s.tick)==='naga'&&(s.players[e.owner].giftUntil!-s.tick)%20===19)e.hp=Math.min(e.maxHp,e.hp+4);
 }
}
