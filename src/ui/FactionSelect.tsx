import {GIFTS} from '../sim/gifts';
import {FACTIONS,TRIBES,tribeIds,isTribe} from '../sim/factions';
import type {FactionId} from '../sim/types';
import './factions.css';

export function FactionCrest({faction='yakka',className=''}:{faction?:FactionId;className?:string}){
 const i=isTribe(faction)?tribeIds.indexOf(faction):0;
 return <i aria-hidden="true" className={'seal-face '+className} style={{backgroundPosition:(i%3)*50+'% '+Math.floor(i/3)*100+'%'}}/>;
}
export function FactionSelect({value,onChange,label='Choose your tribe',disabled=false,compact=false}:{value:FactionId;onChange:(value:FactionId)=>void;label?:string;disabled?:boolean;compact?:boolean}){
 const f=FACTIONS[value];
 return <section className={'tribes '+(compact?'small':'')} aria-label={label}>
  <div className="seal-label">{label}</div>
  <div className="tribe-row">{tribeIds.map(id=><button key={id} type="button" disabled={disabled} aria-pressed={id===value} onClick={()=>onChange(id)}><FactionCrest faction={id}/>{TRIBES[id].name}</button>)}</div>
  <div className="gift" aria-live="polite"><div className="gift-heading"><b>{f.name}</b><strong>{isTribe(value)?GIFTS[value].name:f.era}</strong></div><span>{isTribe(value)&&<em>{GIFTS[value].effect} for 20s · Unlock at Town</em>}{f.specialties.join(' · ')}</span></div>
 </section>;
}
export function FactionBadge({faction}:{faction?:FactionId}){return faction?<span className="faction-badge"><FactionCrest faction={faction}/>{FACTIONS[faction]?.name}</span>:null;}
export function FactionGuide(){return <details className="faction-dossier"><summary>The six tribes and their gifts</summary><div>{tribeIds.map(id=><p key={id}><strong>{TRIBES[id].name} · {TRIBES[id].era}</strong> — {TRIBES[id].summary} {GIFTS[id].name} — {GIFTS[id].effect} for 20 seconds. {TRIBES[id].specialties.join(' · ')}</p>)}</div></details>;}
