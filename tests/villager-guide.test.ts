import {it, expect, vi} from 'vitest';
import {createGame,spawn} from '../src/sim/world';
import {snapshot} from '../src/sim/visibility';
import {canPlace} from '../src/sim/navigation';
import {guideSite} from '../src/ui/FieldGuide';
import {workerStatus} from '../src/ui/worker-status';
import {jobAt,workerPose,workerSound} from '../src/render/worker-motion';
import type {Entity} from '../src/sim/types';

const worker=()=>({x:1,y:1,id:1,owner:0,type:'villager',order:{kind:'gather',target:2}} as Entity);
const site=()=>({x:2,y:1,id:2,kind:'resource',type:'wood',amount:55,hp:50,maxHp:100,owner:0} as Entity);

it('matches worker activity to task, range and target condition',()=>{
 const w=worker(), t=site();
 for(const [type,job] of Object.entries({wood:'chop',gold:'mine',stone:'mine',deer:'hunt',cow:'hunt',berries:'pick',farm:'farm'})){
  t.type=type as Entity['type'];expect(jobAt(w,t)).toBe(job);
 }
 t.amount=0;expect(jobAt(w,t)).toBeUndefined();
 t.kind='building';t.type='house';w.order.kind='build';t.progress=.8;
 expect(jobAt(w,t)).toBe('build');t.progress=1;expect(jobAt(w,t)).toBeUndefined();
 w.order.kind='repair';expect(jobAt(w,t)).toBe('repair');
 t.x=8;expect(jobAt(w,t)).toBeUndefined();
 t.x=2;t.hp=t.maxHp;expect(jobAt(w,t)).toBeUndefined();
});

it('plays a single audible strike per cycle, suppresses offscreen and repeated ticks, then carries timber home',()=>{
 for(const tribe of ['yakka','raksha','naga','deva','giants','humans'] as const){
  const w=worker(), t=site(), state={}, emit=vi.fn();
  for(let tick=0;tick<=16;tick++)for(const x of [-1,.5,.5]){
   const pose=workerPose(w,tribe,state,t,tick,false);
   workerSound(pose,x,.5,1,emit);
   if(x===-1&&pose.sound)workerSound(pose,.5,.5,1,emit);
  }
  expect(emit).toHaveBeenCalledTimes(1);
  w.order.returning=true;w.carry={resource:'wood',amount:15};
  expect(workerPose(w,tribe,state,t,17,false)).toMatchObject({job:undefined,load:'wood'});
  expect(workerStatus(w,{entities:[t]} as ReturnType<typeof snapshot>)).toContain('15/15 wood');
 }
});

it.each([1,42,650])('guides builders to visible legal land on seed %i',seed=>{
 const game=createGame({seed,opponents:1,difficulty:'easy'}),s=snapshot(game);
 for(const type of ['house','farm','barracks'] as const){
  const p=guideSite(s,game.entities[s.players[0].capital],type)!;
  const x=Math.floor(p.x),y=Math.floor(p.y);
  expect(s.fog[y*s.size+x]).toBe(2);
  expect(canPlace(game,type,{x,y})).toBe(true);
 }
});

it('shows nearby visible rivals working without exposing private orders or cargo amounts',()=>{
 const game=createGame({seed:40,opponents:1,difficulty:'easy'});
 const rival=spawn(game,'unit','villager',1,{x:20,y:20});
 const tree=spawn(game,'resource','wood',-1,{x:21,y:20});
 rival.order={kind:'gather',target:tree.id,point:{x:22,y:21}};
 rival.carry={resource:'wood',amount:12};
 game.visible[0][20*game.size+20]=1;
 const tile=20*game.size+21;
 game.visible[0][tile]=1;
 const view=()=>snapshot(game).entities.find(e=>e.id===rival.id)!;
 const actor=view();
 expect(actor.order).toEqual({kind:'idle'});
 expect(actor.carry).toBeUndefined();
 expect(jobAt(actor,tree)).toEqual('chop');
 game.visible[0][tile]=0;
 expect(view().visualWork).toBeUndefined();
 rival.order.returning=true;
 expect(view().visualLoad).toBe('wood');
});
