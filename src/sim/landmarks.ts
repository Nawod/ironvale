import {actors} from './roster';
import type {GameState} from './types';
import {BUILDINGS} from './definitions';
import {allied} from './teams';
import {LANDMARK_HEAL,LANDMARK_RADIUS} from './elites';

/** Completed landmarks restore nearby friendly units once a second. Overlapping
 * landmarks do not stack, so allies cannot build a cluster that outheals an army. */
export function updateLandmarks(s:GameState):void{
 if(s.tick%20!==0)return;
 const half=BUILDINGS.monument.size/2,marks=actors(s).filter(e=>e.type==='monument'&&e.progress===1&&e.hp>0);
 if(!marks.length)return;
 for(const e of actors(s)){
  if(e.kind!=='unit'||e.owner<0||e.hp<=0||e.hp>=e.maxHp||e.garrisoned!==undefined)continue;
  if(marks.some(m=>allied(s,m.owner,e.owner)&&Math.hypot(e.x-m.x-half,e.y-m.y-half)<=LANDMARK_RADIUS))e.hp=Math.min(e.maxHp,e.hp+LANDMARK_HEAL);
 }
}
