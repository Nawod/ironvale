import {expect,it} from 'vitest';
import {InstancedMesh,Scene,Matrix4,Vector3} from 'three';
import {specials} from '../src/sim/arsenal';
import {TribalModels} from '../src/render/tribal-units';
import {TribalMotion,advanceStride,type Stride} from '../src/render/tribal-motion';
import {TribalEffects} from '../src/render/tribal-effects';
import {ModelBatches} from '../src/render/batches3d';
import type {Entity} from '../src/sim/types';

const matrices=(scene:Scene)=>scene.children.flatMap(mesh=>{
 if(!(mesh instanceof InstancedMesh))return [];
 return Array.from(mesh.instanceMatrix.array.slice(0,mesh.count*16));
});
it('preserves stride on pause and resets after a backwards seek',()=>{
 const state:Stride={};advanceStride(state,0,1);advanceStride(state,.1,2);
 const before={...state};advanceStride(state,.2,2);expect(state).toEqual(before);
 advanceStride(state,0,0);expect(state.travel).toBe(0);expect(state.stride).toBe(0);
});
it.each(specials)('$unit animates movement, attack and recovery on reusable instances',({unit})=>{
 const scene=new Scene(),bank=new ModelBatches(scene),models=new TribalModels(),motion=new TribalMotion();
 const parts=models.get(unit,1,true);
 function pose(walk:number,attack?:number){
  bank.begin();motion.draw(bank,parts,new Matrix4(),unit,4,70,{travel:walk,stride:walk},attack);bank.end();
  const m=matrices(scene);expect(m.length).toBeGreaterThan(0);expect(m.every(Number.isFinite)).toBe(true);return m;
 }
 const idle=pose(0);
 expect(pose(1)).not.toEqual(idle);expect(pose(0,65)).not.toEqual(idle);
 expect(pose(0,65)).toEqual(pose(0,65));
 if(unit==='tideBallista')expect(pose(0,25).length).toBe(idle.length);
 bank.dispose();models.dispose();
});
it.each(specials)('$unit casts a bounded effect and clears it on expiry and seek',({unit})=>{
 const scene=new Scene(),fx=new TribalEffects(scene,20);
 const entity={type:unit,id:1,attackFx:{tick:10,x:4,y:4}} as Entity;
 const frame=(t:number)=>{
  fx.begin(t);fx.add(unit,entity,new Vector3(),.1);fx.end();
  const m=matrices(scene);expect(m.every(Number.isFinite)).toBe(true);
  expect(m.length).toBeLessThanOrEqual(3*20*16);return m;
 };
 expect(frame(16).length).toBeGreaterThan(0);
 expect(frame(30)).toEqual([]);expect(frame(9)).toEqual([]);
 fx.dispose();expect(scene.children.length).toBe(0);
});
