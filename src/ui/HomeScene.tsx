import {useEffect,useState} from 'react';
import type {FactionId} from '../sim/types';
import {isTribe} from '../sim/factions';

/** The chosen tribe's own town, as the game draws it. The last scene stays
 * underneath until the next has arrived, so a slow connection never shows a gap. */
export function HomeScene({faction}:{faction:FactionId}){
 const tribe=isTribe(faction)?faction:'yakka',[shown,setShown]=useState<string[]>([]);
 useEffect(()=>{let live=true;const image=new Image();image.src=`./art/home/${tribe}.webp`;image.decode().then(()=>{if(live)setShown(v=>[...v.filter(t=>t!==tribe).slice(-1),tribe]);}).catch(()=>{});return()=>{live=false;};},[tribe]);
 return <div className="home-scene" aria-hidden="true">{shown.map(t=><img key={t} src={`./art/home/${t}.webp`} alt=""/>)}</div>;
}
