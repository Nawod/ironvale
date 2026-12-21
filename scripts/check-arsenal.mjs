import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5199,strictPort:true}});
await server.listen();
const folder='docs/tribal-arsenal';
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1152,height:680}});
 const errors=[];
 await page.route('**/favicon.ico',route=>route.fulfill({status:204}));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.goto('http://127.0.0.1:5199/scripts/portrait-bake.html');
 await page.evaluate(async()=>{
  const {Battlefield}=await import('/src/render/battlefield.ts');
  const {createGame,spawn}=await import('/src/sim/world.ts');
  const {snapshot}=await import('/src/sim/visibility.ts');
  const {tribeIds,TRIBES}=await import('/src/sim/factions.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);
  host.style.cssText='position:fixed;inset:0;overflow:hidden';
  const field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});
  const s=createGame({opponents:1,seed:42,faction:'yakka',difficulty:'normal'});
  s.terrain.fill(0);s.elevation.fill(.2);s.visible[0].fill(1);s.intel[0]={};s.entities={};
  s.tick=2300;

  const build=(type,x,y)=>spawn(s,'building',type,0,{x,y});
  const cap=build('capital',31,31);s.players[0].capital=cap.id;
  const {specials}=await import('/src/sim/arsenal.ts');
  specials.forEach(({unit},i)=>spawn(s,'unit',unit,0,{x:17+(i%3)*3.35+Math.floor(i/3)*1.65,y:17.9+Math.floor(i/3)*4.75-(i%3)*1.16}));
  window.side=()=>{
   for(const u of Object.values(s.entities))if(u.kind==='unit')field.poses.get(u.id).heading=1.31;
   field.update(snapshot(s));
  };
  field.update(snapshot(s));await field.init();
  field.zoom=2.2;field.yaw=.335;field.center({x:20.5,y:16.91});
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 await page.waitForTimeout(780);
 await page.screenshot({path:folder+'/lineup.jpg',quality:97});
 await page.evaluate(()=>window.side());
 await page.waitForTimeout(490);
 await page.screenshot({path:folder+'/profile.jpg',quality:97});
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();await server.close()}
