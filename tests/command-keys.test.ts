import {expect,it} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {GRID_KEYS,gridSlot} from '../src/ui/command-keys';
import {CommandPanel} from '../src/ui/CommandPanel';
import {MapPicker} from '../src/ui/MapPicker';
import {MAPS,MAP_TYPES} from '../src/sim/maps';
import {createGame} from '../src/sim/world';
import {snapshot} from '../src/sim/visibility';
import {existsSync} from 'node:fs';
const press=(code:string,extra={})=>gridSlot({code,ctrlKey:false,metaKey:false,altKey:false,repeat:false,target:null,...extra});
it('never takes a letter that already moves the camera or gives an order',()=>{
 expect(new Set(GRID_KEYS).size).toBe(GRID_KEYS.length);for(const key of 'QEAMPSHB')expect(GRID_KEYS).not.toContain(key);
});
it('ignores typing, browser shortcuts and held keys',()=>{
 expect(press('KeyW')).toBe(0);expect(press('KeyR')).toBe(1);expect(press('KeyQ')).toBe(-1);expect(press('Digit1')).toBe(-1);
 expect(press('KeyR',{ctrlKey:true})).toBe(-1);expect(press('KeyR',{repeat:true})).toBe(-1);
 expect(press('KeyR',{target:{closest:(q:string)=>q.includes('input')}})).toBe(-1);
});
it('labels every training choice with its key',()=>{
 const s=createGame({opponents:1,difficulty:'normal',seed:42,faction:'yakka'}),cap=s.entities[s.players[0].capital];
 const html=renderToStaticMarkup(createElement(CommandPanel,{snapshot:snapshot(s),selected:[cap],mode:'',issue:()=>{},select:()=>{},setMode:()=>{},setPlacement:()=>{}}));
 expect(html).toMatch(/aria-keyshortcuts="W"/);expect(html).toContain('<kbd');
});
it('offers every battlefield with its own picture and marks the choice',()=>{
 const html=renderToStaticMarkup(createElement(MapPicker,{value:'coast',onChange:()=>{}}));
 expect(html.match(/type="radio"/g)).toHaveLength(MAP_TYPES.length);expect(html.match(/checked=""/g)).toHaveLength(1);
 for(const id of MAP_TYPES){expect(html).toContain(MAPS[id].name);expect(html).toContain(`art/maps/${id}.webp`);expect(existsSync(`public/art/maps/${id}.webp`)).toBe(true);}
 expect(html).toContain(MAPS.coast.summary);
});
