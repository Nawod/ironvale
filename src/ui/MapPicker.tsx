import {useId} from 'react';
import {MAPS,MAP_TYPES} from '../sim/maps';
import type {MapType} from '../sim/types';
import './map-picker.css';

export const mapPicture=(id:MapType)=>`./art/maps/${id}.webp`;
/** The chosen battlefield as a view of the land, with the others beneath it. */
export function MapPicker({value,onChange}:{value:MapType;onChange:(value:MapType)=>void}){
 const name=useId(),map=MAPS[value];
 return <fieldset className="map-picker"><legend>Battlefield</legend>
  <div className="map-view"><img src={mapPicture(value)} alt="" width={640} height={360}/><div><strong>{map.name}</strong><span>{map.terrain}</span><p id={name+'-summary'}>{map.summary}</p></div></div>
  <div className="map-row">{MAP_TYPES.map(id=><label key={id}><input type="radio" name={name} value={id} checked={id===value} onChange={()=>onChange(id)} aria-describedby={id===value?name+'-summary':undefined}/><img src={mapPicture(id)} alt="" width={640} height={360}/><span>{MAPS[id].name}</span></label>)}</div>
 </fieldset>;
}
