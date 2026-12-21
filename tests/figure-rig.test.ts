import {it,expect} from 'vitest';
import {FigureRig} from '../src/render/figure-rig';
import {tribeIds,unitName} from '../src/sim/factions';
import {dressed} from '../src/render/tribe-costumes';
import {soldierCues,soldierPose} from '../src/render/soldier-motion';
import type {Entity,Player} from '../src/sim/types';
import {jobs} from '../src/render/worker-motion';

const unit=(type:string)=>({id:12,owner:0,kind:'unit',type} as Entity);
const idle={time:0,working:false,moving:false,attacking:false};
it('renders every tribe and profession with finite rig transforms and shared geometry',()=>{
 const rig=new FigureRig(),checked=new Set();
 for(const id of tribeIds)for(const type of dressed)for(const detail of ['full','crowd'] as const){
  const e=unit(type);
  const poses=[idle,{...idle,moving:true,phase:.25},{...idle,attacking:true,phase:.625},...type==='villager'?jobs.map(job=>({...idle,working:true,phase:.5,job})):[]];
  for(const pose of poses){
   const parts=rig.get(e,id,{...pose,detail})!;
   expect(parts.length).toBeGreaterThan(10);
   expect(rig.get(e,id,{...pose,detail})).toBe(parts);
   expect(parts.some(p=>p.material.userData.lankaRole==='team')).toBe(true);
   for(const p of parts){
    if(![...p.position,...p.rotation,...p.scale].every(Number.isFinite))throw Error(id+type);
    if(checked.has(p.geometry))continue;
    checked.add(p.geometry);
    expect(p.geometry.boundingSphere?.radius).toBeGreaterThan(0);
    expect(p.geometry.attributes.normal.array.every(Number.isFinite)).toBe(true);
   }
  }
 }
 expect(rig.get(unit('villager'),'chola',idle)).toBeUndefined();
 rig.dispose();
},30000);

it('gives Giant riders the elephant body, moving trunk and heavy footsteps',()=>{
 const rig=new FigureRig(),player={faction:'giants'} as Player;
 const war=rig.get(unit('warElephant'),'giants',idle)!;
 for(const type of ['scout','cavalry','heavyCavalry'] as const){
  const e=unit(type),frame=rig.get(e,'giants',idle)!;
  expect(unitName(type,player)).toMatch(/Elephant/);
  expect(frame[0].geometry).toBe(war[0].geometry);
  expect(frame[0].geometry).not.toBe(rig.get(e,'yakka',idle)![0].geometry);
  expect(frame[1].rotation).not.toEqual(rig.get(e,'giants',{...idle,moving:true,phase:.25})![1].rotation);
  const pose=soldierPose(e,'giants','lance',player,1,{stride:1,travel:4});
  const heard:string[]=[];
  soldierCues({stepIndex:0},pose,1,1,.5,.5,1,cue=>heard.push(cue.unit));
  expect(heard).toEqual(['elephant']);
 }
 rig.dispose();
});
