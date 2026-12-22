import {expect,test,type Page} from '@playwright/test';
import {createGame,spawn} from '../../src/sim/world';
import {encodeSave,decodeSave} from '../../src/sim/save';
import {updateVisibility} from '../../src/sim/visibility';
import {RTSCamera} from '../../src/render/camera3d';
import {openCommands,onChart} from './hud-helpers';
import type {Entity,GameState,Position} from '../../src/sim/types';

/** Water south of row 40 on a flat field, so every click lands where it should. */
function harborScene(){
 const s=createGame({opponents:1,difficulty:'easy',seed:42,mapType:'coast',participants:[{name:'You',controller:'human',faction:'naga'},{name:'Rival',controller:'human',faction:'raksha'}]});
 s.intel=s.intel.map(()=>({}));
 const cap=s.entities[s.players[0].capital],rival=s.entities[s.players[1].capital];
 for(const e of Object.values(s.entities))if(e!==cap&&e!==rival)delete s.entities[e.id];
 s.elevation?.fill(0);s.terrain=s.terrain.map((_,i)=>{const y=Math.floor(i/s.size),x=i%s.size;return y>=40&&y<60&&x>4&&x<60?3:0;});
 Object.assign(cap,{x:20,y:28});Object.assign(rival,{x:s.size-12,y:s.size-12});
 s.players[0].age=2;s.players[0].resources={food:5000,wood:5000,stone:5000,gold:5000};
 for(let i=0;i<4;i++)spawn(s,'building','house',0,{x:12+i*3,y:22});
 const worker=spawn(s,'unit','villager',0,{x:28.5,y:36.5}),fish=spawn(s,'resource','fish',-1,{x:33.5,y:44.5});
 const troops=[0,1,2].map(i=>spawn(s,'unit','spearman',0,{x:22.5+i,y:38.6})),boat=spawn(s,'unit','transport',0,{x:24.5,y:42.5});
 s.explored[0].fill(1);updateVisibility(s);return {s,worker,fish,troops,boat};
}
async function load(page:Page,s:GameState){
 decodeSave(encodeSave(s));
 await page.addInitScript(()=>{const root=window as any,Native=Worker;root.Worker=class extends Native{constructor(url:string|URL,options?:WorkerOptions){super(url,options);this.addEventListener('message',event=>{if(event.data.type==='snapshot')root.__seaSnapshot=event.data.snapshot;});}};});
 await page.goto('/');await page.evaluate(text=>new Promise<void>(resolve=>{const request=indexedDB.open('ironvale-saves',1);request.onupgradeneeded=()=>request.result.createObjectStore('matches',{keyPath:'slot'});request.onsuccess=()=>{const db=request.result,tx=db.transaction('matches','readwrite');tx.objectStore('matches').put({slot:'manual',text,date:new Date().toISOString()});tx.oncomplete=()=>{db.close();resolve();};};}),encodeSave(s));
 await page.reload();await page.getByRole('button',{name:'Load saved match',exact:true}).click();await page.getByRole('button',{name:'Resume match',exact:true}).click();await expect(page.locator('[data-testid="battlefield"] canvas')).toHaveAttribute('data-model-detail','ready',{timeout:40000});
}
const entities=(page:Page):Promise<Entity[]>=>page.evaluate(()=>(window as any).__seaSnapshot?.entities??[]);

test('a harbor is built, sends boats fishing and ferries troops through the normal controls',async({page},info)=>{
 test.skip(info.project.name!=='desktop');test.setTimeout(90000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const {s,fish,boat,troops}=harborScene();await load(page,s);
 const focus={x:27,y:40},viewport=page.viewportSize()!,camera=new RTSCamera();
 camera.configure({...viewport,focus,zoom:1.1,yaw:Math.PI/4,origin:.42});
 const screen=(p:Position)=>camera.project(p),press=async(p:Position,button:'left'|'right'='left')=>{const at=screen(p);await page.mouse.click(at.x,at.y,{button});};
 const rect=(await page.locator('.minimap canvas').boundingBox())!,at=onChart(rect,focus,s.size);
 await page.getByRole('button',{name:'Idle villagers',exact:true}).click();await page.mouse.click(at.x,at.y);
 await openCommands(page,'Build');await page.getByRole('button',{name:/^Build .*(Dock|Harbor|Landing|Pier|Moorings)/i}).click();
 // Inland is refused with a reason; the shoreline works.
 await press({x:27.5,y:33.5});await expect(page.locator('.toast')).toContainText('touching a lake');
 await press({x:30.5,y:37.5});await expect.poll(async()=>(await entities(page)).find(e=>e.type==='dock')?.progress??0,{timeout:45000}).toBe(1);
 const dock=(await entities(page)).find(e=>e.type==='dock')!;
 await press({x:dock.x+1.2,y:dock.y+.8});await openCommands(page,'Train');await page.locator('[data-guide=fishingBoat]').click();
 await expect.poll(async()=>(await entities(page)).some(e=>e.type==='fishingBoat'),{timeout:30000}).toBe(true);
 const fisher=(await entities(page)).find(e=>e.type==='fishingBoat')!;
 if(fisher.order.kind!=='gather'){await press(fisher);await expect(page.locator('.selection-panel h2')).toContainText(/fishing/i);await page.screenshot({path:'test-results/desktop-fishing.png'});await press(fish,'right');}
 await expect.poll(async()=>(await entities(page)).find(e=>e.id===fisher.id)?.order.kind).toBe('gather');
 // Troops right-click the transport, then it carries them and unloads.
 const a=screen({x:21.3,y:37.6}),b=screen({x:25.9,y:39.6}),box={x0:Math.min(a.x,b.x)-30,x1:Math.max(a.x,b.x)+30,y0:Math.min(a.y,b.y)-30,y1:Math.max(a.y,b.y)+5};
 await page.mouse.move(box.x0,box.y0);await page.mouse.down();await page.mouse.move(box.x1,box.y1,{steps:6});await page.mouse.up();await expect(page.locator('.selection-panel')).toContainText('3');
 await press(boat,'right');
 await expect.poll(async()=>(await entities(page)).find(e=>e.id===boat.id)?.garrison.length,{timeout:20000}).toBe(troops.length);
 const loaded=(await entities(page)).find(e=>e.id===boat.id)!;await press(loaded);await expect(page.getByRole('button',{name:/^Unload 3 of 10/})).toBeVisible();
 await page.screenshot({path:'test-results/desktop-harbor.png'});
 await page.getByRole('button',{name:/^Unload 3 of 10/}).click();
 await expect.poll(async()=>(await entities(page)).filter(e=>e.type==='spearman'&&e.garrisoned===undefined&&e.y<40).length,{timeout:20000}).toBe(troops.length);
 expect(errors).toEqual([]);
});
