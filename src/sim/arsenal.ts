import type {Entity,TribeId} from './types';

// The first paid weapon tier also forges a permanent tribal weapon.
export const arsenal={
 yakka:{unit:'veilPanther',building:'stable',power:'Veil hunt · Double damage against archers, crossbows and Mara.',item:'Crescent spear',effect:'Wardens drain up to 4 health on unit hits.'},
 raksha:{unit:'sunEngine',building:'workshop',power:'Solar lance · Ignores armor and burns buildings for double damage.',item:'Meteor edge',effect:'Star blades strike 20% faster.'},
 naga:{unit:'riverCobra',building:'stable',power:'Venom tide · Ranged bites drain up to 9 health from units.',item:'Viper tine',effect:'River pikes pierce 5 armor.'},
 deva:{unit:'moonStag',building:'stable',power:'Moon bloom · Each strike heals up to 3 nearby injured allies for 6.',item:'Moonstring',effect:'Leaf bows deal 5 extra damage to flying enemies and Mara.'},
 giants:{unit:'mountainOx',building:'stable',power:'Fault line · Triple damage against buildings.',item:'Granite maul',effect:'Yodha giants deal 12 extra damage to siege engines.'},
 humans:{unit:'tideBallista',building:'workshop',power:'Coir harpoon · Double damage against beasts, riders and flying craft.',item:'Reef hook',effect:'Coast guards deal 6 extra damage to ranged troops.'}
} as const satisfies Record<TribeId,{unit:string;building:string;power:string;item:string;effect:string}>;
export type SpecialUnit=typeof arsenal[TribeId]['unit'];
export const specials=Object.values(arsenal);
const byUnit=new Map<string,typeof specials[number]>(specials.map(a=>[a.unit,a]));
export const specialty=(type:Entity['type'])=>byUnit.get(type);
export function forgedWeapon(player:{faction?:string;weapons:number}){
 return player.weapons>0&&player.faction&&Object.hasOwn(arsenal,player.faction)?arsenal[player.faction as TribeId]:undefined;
}
