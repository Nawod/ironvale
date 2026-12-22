import type {Entity,TribeId} from './types';

/** One age-three guard per tribe, raised at that tribe's landmark. */
export const elites={
 yakka:{unit:'maskDancer',landmark:'Hall of masks',power:'Dread mask · A struck soldier hesitates before the next blow.'},
 raksha:{unit:'chakraThrower',landmark:'Star observatory',power:'Returning ring · Each throw also cuts one enemy beside the target for half damage.'},
 naga:{unit:'coilGuard',landmark:'Serpent pool',power:'Scaled wall · Takes 40% less damage from ranged attacks.'},
 deva:{unit:'thornStalker',landmark:'Great banyan',power:'Canopy ambush · 60% more damage while standing in woodland.'},
 giants:{unit:'boulderHurler',landmark:'Standing stones',power:'Falling stone · Double damage against buildings from a distance.'},
 humans:{unit:'angampora',landmark:'Lamp tower',power:'Urumi lash · Fast strikes that slip past 4 armor.'},
} as const satisfies Record<TribeId,{unit:string;landmark:string;power:string}>;
export type EliteUnit=typeof elites[TribeId]['unit'];
const byUnit=new Map<string,{tribe:TribeId;power:string}>(Object.entries(elites).map(([tribe,e])=>[e.unit,{tribe:tribe as TribeId,power:e.power}]));
export const eliteUnits=[...byUnit.keys()] as EliteUnit[];
export const elite=(type:Entity['type'])=>byUnit.get(type);
/** Tiles around a landmark in which friendly units recover. */
export const LANDMARK_RADIUS=7;
export const LANDMARK_HEAL=2;
