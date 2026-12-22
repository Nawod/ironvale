import type {TribeId} from '../sim/types';

export function TribeEmblem({tribe,className=''}:{tribe:TribeId;className?:string}){
 return <img className={'tribe-emblem '+className} src={'./art/crests/'+tribe+'.webp'}
  width={192} height={192} alt="" aria-hidden="true" draggable={false}/>;
}
