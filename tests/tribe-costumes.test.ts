import {it,expect} from 'vitest';
import {existsSync} from 'node:fs';
import {BoxGeometry,MeshStandardMaterial} from 'three';
import {TribeCostumes,dressed} from '../src/render/tribe-costumes';
import {commandPortrait} from '../src/render/portraits';
import {tribeIds} from '../src/sim/factions';
import {COLORS} from '../src/sim/definitions';
import type {Entity} from '../src/sim/types';
import type {ModelPart} from '../src/render/models3d';

it('distinguishes every tribe for one owner without mutating shared animation frames',()=>{
 const bank=new TribeCostumes(),geometry=new BoxGeometry(),material=new MeshStandardMaterial({name:'City cloth',color:COLORS[0]});
 const base:ModelPart[]=[{geometry,material,position:[0,0,0],scale:[1,1,1],rotation:[0,0,0]}];
 for(const type of dressed){
  const e={kind:'unit',owner:0,type} as Entity;
  const colors=new Set<number>();
  for(const id of tribeIds){
   const frame=bank.dress(e,id,base);
   expect(bank.dress(e,id,base)).toBe(frame);
   colors.add(frame[0].material.color.getHex());
   const ribbon=frame.find(p=>p.material.userData.lankaRole==='team');
   expect('#'+ribbon?.material.color.getHexString()).toBe(COLORS[0]);
   const url=commandPortrait(e.type,0,1,undefined,id)!;
   expect(url).toContain(id+'-');expect(existsSync('public/'+url)).toBe(true);
  }
  expect(colors.size).toBe(6);
  expect(bank.dress(e,undefined,base)).toBe(base);
 }
 expect('#'+material.color.getHexString()).toBe(COLORS[0]);
 bank.dispose();geometry.dispose();material.dispose();
});
