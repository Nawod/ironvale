import {expect,it} from 'vitest';
import {Mesh,Raycaster,Vector3} from 'three';
import {tribeIds} from '../src/sim/factions';
import type {Entity} from '../src/sim/types';
import {MedievalBuildings} from '../src/render/medieval-buildings3d';

it.each(tribeIds)('%s decorates both faces, closes corners and leaves the gate clear',tribe=>{
 const bank=new MedievalBuildings();
 try{
  for(const type of ['gate','palisade','wall','reinforced']){
   const entity={kind:'building',type:type==='reinforced'?'wall':type,wallTier:type==='reinforced'?3:undefined,owner:2,hp:100} as Entity;
   const get=(mask:number)=>bank.get(entity,2,{mask,gatePorts:type==='gate'?0b11001100:0,yaw:0},true,tribe)!;
   const straight=get(10);
   const ribbon=straight.find(p=>p.material.userData.lankaRole==='team')!.geometry.boundingBox!;
   expect(ribbon.min.z).toBeLessThan(-.15);
   expect(ribbon.max.z).toBeCloseTo(-ribbon.min.z);
   if(type==='gate'){
    // The gate's two side adapters cover the first 0.68 units on either face.
    expect(ribbon.min.z).toBeLessThan(-.68);
    const ray=new Raycaster(new Vector3(0,1,3),new Vector3(0,0,-1));
    const hits=(open:boolean)=>straight.flatMap(p=>{
     const mesh=new Mesh(p.geometry,p.material);
     mesh.position.fromArray(p.position);mesh.scale.fromArray(p.scale);mesh.rotation.set(...p.rotation);
     if(open&&p.motion==='gate')mesh.position.y+=1.5;
     mesh.updateMatrixWorld();return ray.intersectObject(mesh);
    });
    expect(hits(false).length).toBeGreaterThan(0);
    expect(hits(true)).toHaveLength(0);
    continue;
   }
   for(const mask of [1,2,4,8,3,6,9,12,7,11,13,14,15]){
    const parts=get(mask);
    const edges=parts.find(p=>p.material.userData.lankaRole==='team')!.geometry.boundingBox!;
    expect(edges.max.x).toBeCloseTo(-edges.min.x);
    expect(edges.max.z).toBeCloseTo(edges.max.x);
    const meshes=parts.filter(p=>!p.material.vertexColors).map(p=>new Mesh(p.geometry,p.material));
    for(const [i,[x,z]] of [[0,-.49],[.49,0],[0,.49],[-.49,0]].entries()){
     if(!(mask&(1<<i)))continue;
     const ray=new Raycaster(new Vector3(x,5,z),new Vector3(0,-1,0));
     expect(ray.intersectObjects(meshes).some(hit=>hit.point.y>1.3)).toBe(true);
    }
   }
  }
 }finally{bank.dispose();}
});
