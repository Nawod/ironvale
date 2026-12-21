import {it,expect} from 'vitest';
import {existsSync} from 'node:fs';
import {MedievalBuildings} from '../src/render/medieval-buildings3d';
import {BUILDINGS} from '../src/sim/definitions';
import {commandPortrait} from '../src/render/portraits';
import type {Entity,BuildingType} from '../src/sim/types';

const building=(type:BuildingType,owner=0)=>({type,owner,kind:'building',hp:100} as Entity);
it('shares Yakka carvings across owners, never across tribes, and has matching portraits',()=>{
 const city=new MedievalBuildings();
 for(const type of Object.keys(BUILDINGS) as BuildingType[]){
  const model=city.get(building(type),1,undefined,true,true)!;
  const shared=city.get(building(type,1),1,undefined,true,true)!;
  const other=city.get(building(type),1,undefined,true)!;
  const parts=model.filter(p=>p.geometry.userData.yakka);
  expect(parts.length).toBeGreaterThan(0);
  for(const {geometry} of parts){
   expect(Number.isFinite(geometry.boundingSphere!.radius)).toBe(true);
   expect(shared.some(p=>p.geometry===geometry)).toBe(true);
   expect(other.some(p=>p.geometry===geometry)).toBe(false);
  }
  expect(existsSync('public/'+commandPortrait(type,0,1,undefined,'yakka'))).toBe(true);
 }
 city.dispose();
});
it('retains moving gates, connected walls and the reinforced relief',()=>{
 const city=new MedievalBuildings();
 const gate=city.get(building('gate'),2,{mask:10,gatePorts:255,yaw:0},true,true)!;
 expect(gate.some(p=>p.motion==='gate')).toBe(true);
 const wall=building('wall'),cross={mask:15,gatePorts:0,yaw:0};
 const both=city.get(wall,2,cross,true,true)!;
 expect(both.some(p=>p.geometry.boundingBox?.max.z===.5)).toBe(true);
 const upgraded=city.get({...wall,wallTier:3},3,cross,true,true)!;
 expect(upgraded).not.toBe(both);
 expect(upgraded.some(p=>p.material.name==='Yakka glow')).toBe(true);
 expect(existsSync('public/'+commandPortrait('wall',0,3,3,'yakka'))).toBe(true);
 city.dispose();
});
