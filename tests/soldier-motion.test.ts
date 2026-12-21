import {expect,it} from 'vitest';
import {Object3D,Vector3,Matrix4} from 'three';
import {soldierWeapon,soldierCues,soldierPose,poseSoldier,MaulSwing} from '../src/render/soldier-motion';
import {tribeIds,TRIBES} from '../src/sim/factions';
import type {Player,Entity,UnitType} from '../src/sim/types';
import type {Cue,CueState} from '../src/tribal-audio';
import {clips} from '../src/tribal-clips';

const types:UnitType[]=['spearman','swordsman','pikeman','champion','scout','archer','crossbowman','cavalry','heavyCavalry','warElephant'];
const unit=(type:UnitType)=>({type,id:27,attackFx:{tick:100,x:18,y:16}} as Entity);
it.each(tribeIds)('%s synchronizes every soldier with weapon contact, steps and power',tribe=>{
 for(const type of types){
  const state:CueState={},sounds:Cue[]=[],e=unit(type),player={giftUntil:200} as Player;
  const weapon=soldierWeapon(type,tribe)!;expect(weapon).toBeDefined();
  for(let i=-20;i<66;i++){
   const tick=100+i/3,root=new Object3D();
   const p=soldierPose(e,tribe,weapon,player,tick,{travel:Math.min(20,i+20)*.12,stride:1});
   expect(p.phase>=0&&p.phase<1).toBe(true);
   poseSoldier(root,p);
   expect(root.matrix.elements.every(Number.isFinite)).toBe(true);
   for(let j=0;j<2;j++)soldierCues(state,p,e.id,tick,.3,.7,1,c=>sounds.push(c));
  }
  expect(sounds.filter(c=>c.action==='move').length).toBeGreaterThan(0);
  expect(sounds.filter(c=>c.action==='attack').map(c=>c.unit)).toEqual([weapon]);
  expect(sounds.filter(c=>c.action==='magic').map(c=>c.unit)).toEqual([tribe]);
  for(const cue of sounds)expect(Object.hasOwn(clips,`${cue.unit}.${cue.action}`)).toBe(true);
 }
});
it('uses forged magic only for signature troops and fits Starfall into the rapid cooldown',()=>{
 for(const t of tribeIds){
  const type=TRIBES[t].weapon,e=unit(type),w=soldierWeapon(type,t)!;
  expect(soldierPose(e,t,w,{weapons:0} as Player,105,{}).magic).toBe(false);
  expect(soldierPose(e,t,w,{weapons:1} as Player,105,{}).magic).toBe(true);
  expect(soldierPose(unit('scout'),t,'hook',{weapons:1} as Player,105,{}).magic).toBe(false);
 }
 expect(soldierPose(unit('archer'),'deva','bow',{giftUntil:170} as Player,111,{}).attacking).toBe(false);
 expect(soldierWeapon('villager','deva')).toBeUndefined();
});
it('preserves the maul hand pivot during the whole strike',()=>{
 const swing=new MaulSwing(),root=new Matrix4().makeRotationY(.3),h:[number,number,number]=[.4,1.8,1];
 for(let t=100;t<120;t++){
  const p=soldierPose(unit('champion'),'giants','maul',{} as Player,t,{});
  const grip=new Vector3(...h),m=swing.apply(root,h,p);
  expect(grip.clone().applyMatrix4(m).distanceTo(grip.applyMatrix4(root))).toBeLessThan(1e-6);
 }
});
