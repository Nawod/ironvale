import {it,expect} from 'vitest';
import {existsSync} from 'node:fs';
import {MedievalBuildings} from '../src/render/medieval-buildings3d';
import {BUILDINGS} from '../src/sim/definitions';
import {tribeIds} from '../src/sim/factions';
import {commandPortrait} from '../src/render/portraits';
import type {Entity,BuildingType} from '../src/sim/types';

it('keeps each settlement distinct across faction switches and shares geometry within a tribe',()=>{
 const bank=new MedievalBuildings();
 try{
  for(const type of Object.keys(BUILDINGS) as BuildingType[]){
   const seen=new Set<string>();
   for(const tribe of tribeIds){
    const entity={type,owner:0,hp:100,kind:'building'} as Entity;
    const parts=bank.get(entity,2,undefined,true,tribe)!;
    const other=bank.get({...entity,owner:3},2,undefined,true,tribe)!;
    const body=parts.find(p=>p.material.vertexColors&&p.material.name.endsWith('body'))!;
    expect(body,tribe+' '+type).toBeDefined();
    expect(other.some(p=>p.geometry===body.geometry)).toBe(true);
    expect(Number.isFinite(body.geometry.boundingSphere?.radius)).toBe(true);
    seen.add(body.geometry.uuid);
    if(type==='gate')expect(parts.some(p=>p.motion==='gate')).toBe(true);
    if(type==='wall'){
     const upgraded=bank.get({...entity,wallTier:3},3,undefined,true,tribe)!;
     expect(upgraded.some(p=>p.geometry===body.geometry)).toBe(false);
     expect(existsSync('public/'+commandPortrait(type,0,3,3,tribe))).toBe(true);
    }
    expect(existsSync('public/'+commandPortrait(type,0,2,undefined,tribe))).toBe(true);
   }
   expect(seen.size).toBe(6);
  }
 }finally{bank.dispose();}
});
