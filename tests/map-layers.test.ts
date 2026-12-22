import {describe,expect,it} from 'vitest';
import {createGame} from '../src/sim/world';
import {snapshot} from '../src/sim/visibility';
import {LayerReader,packLayers} from '../src/net/map-layers';

describe('sending the map to the screen',()=>{
 const s=createGame({opponents:1,difficulty:'easy',seed:42,mapType:'highlands'});
 it('arrives exactly as it left',()=>{
  const sent=snapshot(s),got=new LayerReader().read(structuredClone(packLayers(sent)));
  expect(got).toEqual(structuredClone(sent));expect(Array.isArray(got.terrain)).toBe(true);
 });
 it('keeps unchanged layers and replaces changed ones',()=>{
  const reader=new LayerReader(),first=reader.read(packLayers(snapshot(s))),again=reader.read(packLayers(snapshot(s)));
  expect(again.terrain).toBe(first.terrain);expect(again.fog).toBe(first.fog);
  const changed=snapshot(s);changed.fog=[...changed.fog];changed.fog[7]=changed.fog[7]===2?1:2;const next=reader.read(packLayers(changed));
  expect(next.fog).not.toBe(first.fog);expect(next.fog[7]).toBe(changed.fog[7]);expect(first.fog[7]).not.toBe(changed.fog[7]);
 });
 it('follows a new match on a map of another size',()=>{
  const reader=new LayerReader();reader.read(packLayers(snapshot(s)));const other=snapshot(createGame({opponents:7,difficulty:'easy',seed:3}));
  expect(reader.read(packLayers(other)).terrain).toEqual(other.terrain);
 });
});
