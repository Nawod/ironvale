import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5197,strictPort:true}});
await server.listen();
const folder='docs/tribal-preview';
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 await page.route('**/favicon.ico',route=>route.fulfill({status:204}));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.goto('http://127.0.0.1:5197/scripts/portrait-bake.html');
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
  s.tick=7260;

  const build=(type,x,y)=>spawn(s,'building',type,0,{x,y});
  const cap=build('capital',18,18);s.players[0].capital=cap.id;
  build('tower',15,19);build('barracks',22,17);build('farm',14,15);build('storage',18,14);build('house',22,14);
  for(const [x,y] of [[15,17],[16,15],[22,16],[13,18],[15,24],[26,24],[23,26],[16,26],[11,21],[25,14],[24,15],[23,12],[17,14],[14,23],[28,20],[27,19],[19,11],[18,12]])spawn(s,'resource','wood',-1,{x,y}).amount=200;
  build('smithy',25,20);build('market',11,19);build('gate',19,29);
  for(let x=12;x<27;x++)if(x!==19&&x!==20)build('wall',x,29).wallTier=x<19?3:undefined;
  build('fortress',27,14);build('outpost',11,14);build('range',11,23);build('workshop',27,21);build('stable',25,16);
  for(let y=15;y<29;y++)build('palisade',10,y);
  for(const [i,type] of ['villager','spearman','scout','archer','champion'].entries())spawn(s,'unit',type,0,{x:17.1+i*1.33,y:22.25});
  field.update(snapshot(s));await field.init();
  window.tribes=tribeIds;window.change=id=>{s.players[0].faction=id;field.update(snapshot(s))};window.view=(x,y,z,a)=>{field.center({x,y});field.zoom=z;field.yaw=a;};
  window.view(19.6,19,2,.22);
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 for(const id of await page.evaluate(()=>window.tribes)){await page.evaluate(id=>window.change(id),id);for(const [name,x,y,z,a] of [['city',20,19.32,1.05,.45],['hall',19.1,16.1,2.27,.17],['guards',19.62,20.16,3.82,.16],['walls',19.5,27.67,2.88,.17]]){
  await page.evaluate(v=>window.view(...v),[x,y,z,a]);
  await page.waitForTimeout(460);
  await page.screenshot({path:folder+'/'+id+'-'+name+'.jpg',quality:96});
 }
 }
 if(errors.length)throw new Error(errors.join('\n'));
} finally{await browser?.close();await server.close()}
