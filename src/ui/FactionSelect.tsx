import {rulerPortrait} from './Dynasty';
import {GIFTS} from '../sim/gifts';
import {FACTIONS,TRIBES,tribeIds,isTribe} from '../sim/factions';
import type {FactionId} from '../sim/types';
import {TribeEmblem} from './TribeEmblem';
import './factions.css';

export function FactionCrest({faction='yakka',className=''}:{faction?:FactionId;className?:string}){
 return <TribeEmblem tribe={isTribe(faction)?faction:'yakka'} className={'seal-face '+className}/>;
}
export function FactionSelect({value,onChange,label='Choose your tribe',disabled=false,compact=false}:{value:FactionId;onChange:(value:FactionId)=>void;label?:string;disabled?:boolean;compact?:boolean}){
 const f=FACTIONS[value];
 return <section className={'tribes '+(compact?'small':'')} aria-label={label}>
  <div className="seal-label">{label}</div>
  <div className="gift" aria-live="polite" key={value}><div className="gift-heading"><FactionCrest faction={value} className="ruler-crest"/><b>{f.name}</b><small>{f.era}</small></div>{isTribe(value)&&<p><strong>{GIFTS[value].name}</strong> {GIFTS[value].effect} for 20 seconds, from the Town age.</p>}<ul>{f.specialties.map(v=><li key={v}>{v}</li>)}</ul></div>
  <div className="tribe-row">{tribeIds.map(id=><button key={id} type="button" disabled={disabled} aria-pressed={id===value} onClick={()=>onChange(id)}><i aria-hidden="true" className="dynasty-portrait" data-tribe={id} style={rulerPortrait(id)}/><FactionCrest faction={id}/>{TRIBES[id].name}</button>)}</div>
 </section>;
}
export function FactionBadge({faction}:{faction?:FactionId}){return faction?<span className="faction-badge"><FactionCrest faction={faction}/>{FACTIONS[faction]?.name}</span>:null;}
export function FactionGuide(){return <details className="faction-dossier"><summary>The six tribes and their gifts</summary><div>{tribeIds.map(id=><p key={id}><strong>{TRIBES[id].name} · {TRIBES[id].era}</strong> — {TRIBES[id].summary} {GIFTS[id].name} — {GIFTS[id].effect} for 20 seconds. {TRIBES[id].specialties.join(' · ')}</p>)}</div></details>;}
