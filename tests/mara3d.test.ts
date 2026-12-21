import {it,expect} from 'vitest';
import {InstancedMesh,Matrix4,Scene} from 'three';
import {ModelLibrary} from '../src/render/models3d';
import {ModelBatches} from '../src/render/batches3d';

it('uses two distinct, reusable Mara skeletons with finite joints and red engines',()=>{
 const lib=new ModelLibrary();
 for(const siege of [false,true]){
  const rig=lib.mara.get(siege);
  expect(lib.get('zombie',-2,Number(siege))).toBe(rig);
  expect(rig.filter(p=>p.joint==='leg')).toHaveLength(siege?6:2);
  expect(rig.some(p=>p.joint==='blade')).toBe(!siege);
  expect(rig.some(p=>p.joint==='heart'&&p.material.emissive.r>0)).toBe(true);
  for(const p of rig){
   expect(p.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
   expect(p.geometry.attributes.normal.array.every(Number.isFinite)).toBe(true);
  }
 }
 lib.dispose();
});

it.each([false,true])('animates movement, attacks, pulses and collapse without adding batches, siege=%s',siege=>{
 const lib=new ModelLibrary(),scene=new Scene(),bank=new ModelBatches(scene);
 const sample=(tick:number,walk=false,attack?:number,death=0)=>{
  bank.begin();lib.mara.draw(bank,new Matrix4(),siege,1,tick,walk,attack,death);bank.end();
  return lib.mara.get(siege).map(p=>{
   const mesh=scene.children.find(m=>m instanceof InstancedMesh&&m.geometry===p.geometry) as InstancedMesh;
   const matrix=new Matrix4();mesh.getMatrixAt(0,matrix);
   expect(matrix.elements.every(Number.isFinite)).toBe(true);
   return matrix.elements;
  });
 };
 const idle=sample(30),count=bank.drawCalls(),moving=sample(30,true),attack=sample(30,false,25),pulse=sample(34),fallen=sample(30,false,undefined,.75);
 const rig=lib.mara.get(siege);
 const leg=rig.findIndex(p=>p.joint==='leg'),strike=rig.findIndex(p=>p.joint===(siege?'head':'blade')),heart=rig.findIndex(p=>p.joint==='heart');
 expect(moving[leg]).not.toEqual(idle[leg]);
 expect(attack[strike]).not.toEqual(idle[strike]);
 expect(pulse[heart][0]).not.toEqual(idle[heart][0]);
 expect(fallen[heart][0]).toBeLessThan(idle[heart][0]);
 expect(bank.drawCalls()).toBe(count);
 bank.dispose();lib.dispose();
});
