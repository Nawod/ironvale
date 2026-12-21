import {useState} from 'react';
import {commandPortrait} from '../render/portraits';
import {entityImage} from '../render/art';
import type {Entity,FactionId} from '../sim/types';

export function EntityPortrait({type,owner=0,age=1,wallTier,faction,className='',eager=false}:{type:Entity['type'];owner?:number;age?:number;wallTier?:3;faction?:FactionId;className?:string;eager?:boolean}){
 const source=commandPortrait(type,owner,age,wallTier,faction),[failed,setFailed]=useState<string>();
 if(type==='zombie')return <svg viewBox="0 0 64 64" width="44" height="44" className="entity-portrait" aria-label="Mara"><path fill="#101421" stroke="#788296" d="M5 4L23 17L32 10L41 17L59 4L48 30L56 55L32 42L8 55L16 30Z"/><path fill="#ff283a" d="M15 19L30 25L27 29ZM49 19L34 25L37 29ZM32 34L39 45L32 59L25 45Z"/></svg>;
 return <img className={`entity-portrait ${className}`} src={source&&source!==failed?source:entityImage(type,owner)} width={192} height={192} alt="" loading={eager?'eager':'lazy'} decoding="async" onError={()=>setFailed(source)}/>;
}
