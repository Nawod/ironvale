import type {MapType} from './types';
/** One registry for the setup screen, the lobby, the server and save checks. */
export const MAPS:Record<MapType,{name:string;terrain:string;summary:string;water:'none'|'some'|'open'}>={
 riverlands:{name:'Mahaweli Basin',terrain:'Rivers and lakes',summary:'Control the fords between lotus banks and winding rivers.',water:'some'},
 lowlands:{name:'Ritigala Forest',terrain:'Meadow and ridges',summary:'Use the forest cover and defend narrow mountain passes.',water:'none'},
 coast:{name:'Ruhuna Coast',terrain:'Island and open sea',summary:'A beach-ringed island with coves and causeways to the outer islets.',water:'open'},
 highlands:{name:'Hanthana Highlands',terrain:'Plateaus and cliffs',summary:'Hold the ramps. Archers on the plateaus outrange the valleys below.',water:'some'},
 drylands:{name:'Rajarata Tanks',terrain:'Dry zone reservoirs',summary:'Open plains around great reservoirs, with little forest to hide behind.',water:'some'},
 ruins:{name:'Lost City',terrain:'Jungle and ruins',summary:'Dense jungle, stone roads and moated ruins around a rock citadel.',water:'some'},
};
export const MAP_TYPES=Object.keys(MAPS) as MapType[];
export const validMapType=(value:unknown):value is MapType=>typeof value==='string'&&Object.hasOwn(MAPS,value);
export const FRONTIERS=['coast','highlands','drylands','ruins'] as const;
export type Frontier=typeof FRONTIERS[number];
export const isFrontier=(value:unknown):value is Frontier=>FRONTIERS.includes(value as Frontier);
