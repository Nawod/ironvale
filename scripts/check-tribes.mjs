import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5194,strictPort:true}});
await server.listen();
const folder='docs/first-seal-preview';
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1120,height:580}});
 const errors=[];
 await page.route('**/favicon.ico',route=>route.fulfill({status:204}));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.goto('http://127.0.0.1:5194/scripts/portrait-bake.html');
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
  s.tick=4800;
  const cap=spawn(s,'building','capital',0,{x:30,y:30});s.players[0].capital=cap.id;
  const units=['villager','villager','scout','spearman','archer','swordsman'];
  for(const [i,type] of units.entries())spawn(s,'unit',type,0,{x:15+i*1.25,y:21-i*1.25});
  field.update(snapshot(s));await field.init();
  field.center({x:18,y:18});field.zoom=2;
  window.show=id=>{s.players[0].faction=id;field.update(snapshot(s));};
  window.tribes=tribeIds;window.field=field;
  window.normal=()=>{field.zoom=1.1;window.show('naga')};
  window.wall=()=>{
   s.entities={};for(let x=0;x<7;x++)spawn(s,'building','palisade',0,{x,y:18});
   field.update(snapshot(s));field.center({x:1,y:18});
  };
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:90000});
 const urls=[];
 for(const id of await page.evaluate(()=>window.tribes)){
  await page.evaluate(id=>window.show(id),id);
  await page.waitForTimeout(400);
  const png=await page.screenshot({clip:{x:50,y:40,width:1020,height:270}});
  urls.push([id,'data:image/png;base64,'+png.toString('base64')]);
 }
 await page.evaluate(()=>window.normal());await page.waitForTimeout(500);
 await page.screenshot({path:folder+'/tribes-normal.jpg'});
 await page.evaluate(()=>window.wall());await page.waitForTimeout(700);
 await page.screenshot({path:folder+'/wall-edge.jpg'});

 await page.evaluate(urls=>{
  window.field.destroy();document.body.innerHTML='';document.body.style.cssText='margin:0;background:#102423;display:grid;grid-template-columns:repeat(2,1fr);gap:4px';
  for(const [id,url] of urls){
   const item=document.createElement('section');item.style.cssText='text-align:center;font:22px Georgia;color:#f9d59b;padding-top:10px;text-transform:capitalize';
   item.innerText=id;const img=new Image();img.src=url;img.style.cssText='display:block;width:100%;margin-top:10px';item.appendChild(img);document.body.appendChild(item);
  }
 },urls);
 await page.setViewportSize({width:1540,height:745});
 await page.screenshot({path:folder+'/tribes.jpg',fullPage:true,quality:96});
 if(errors.length)throw new Error(errors.join('\n'));
} finally{await browser?.close();await server.close()}
