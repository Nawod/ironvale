import type {Entity,Snapshot} from '../sim/types';
import {isAnimal} from '../sim/nature';
export function workerStatus(e:Entity,s:Snapshot){
 const t=s.entities.find(v=>v.id===e.order.target);
 const load=e.carry?' · '+Math.ceil(e.carry.amount)+'/15 '+e.carry.resource:'';
 if(e.order.returning||e.carry&&e.order.kind==='idle')return 'Delivering'+load;
 if(e.order.kind==='build'||e.order.kind==='repair'){
  const repair=e.order.kind==='repair',progress=t?(repair?t.hp/t.maxHp:t.progress):0;
  return (repair?'Repairing':'Building')+' · '+Math.floor(progress*100)+'%';
 }
 if(e.order.kind==='gather'&&t){
  const task=t.type==='wood'?'Cutting timber':t.type==='farm'?'Farming':isAnimal(t)?'Hunting':t.type==='gold'||t.type==='stone'?'Mining':'Foraging';
  return task+load;
 }
 return Math.ceil(e.hp)+' / '+e.maxHp+' health · '+(e.order.kind==='idle'?'Ready':e.order.kind==='move'?'Walking':'On task')+load;
}
