import type {Snapshot} from '../sim/types';
/** Map layers cross from the worker as typed arrays: copying them costs almost
 * nothing, where a plain list is rebuilt number by number five times a second. */
export type PackedSnapshot=Omit<Snapshot,'terrain'|'fog'|'elevation'>&{terrain:Uint8Array;fog:Uint8Array;elevation?:Float64Array};
export const packLayers=(s:Snapshot):PackedSnapshot=>({...s,terrain:Uint8Array.from(s.terrain),fog:Uint8Array.from(s.fog),elevation:s.elevation&&Float64Array.from(s.elevation)});
/** Gives back ordinary lists, keeping the previous list while a layer is unchanged. */
export class LayerReader{
 private kept:{terrain?:number[];fog?:number[];elevation?:number[]}={};
 read(s:PackedSnapshot):Snapshot{return {...s,terrain:this.layer('terrain',s.terrain),fog:this.layer('fog',s.fog),elevation:s.elevation&&this.layer('elevation',s.elevation)};}
 private layer(name:'terrain'|'fog'|'elevation',next:Uint8Array|Float64Array):number[]{
  const old=this.kept[name];if(old?.length===next.length){let i=0;while(i<next.length&&old[i]===next[i])i++;if(i===next.length)return old;}
  return this.kept[name]=Array.from(next);
 }
}
