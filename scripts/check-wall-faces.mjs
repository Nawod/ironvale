import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true}});
await server.listen();
const folder='docs/wall-preview';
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
 await page.goto('http://127.0.0.1:5196/scripts/portrait-bake.html');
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
  const cap=build('capital',31,31);s.players[0].capital=cap.id;
  build('gate',19,22);
  for(let x=15;x<=24;x++)if(x!==19&&x!==20)build('wall',x,22).wallTier=x<19?3:undefined;
  for(let y=17;y<22;y++){
   build('wall',15,y).wallTier=3;
   build('palisade',24,y);
  }
  for(let x=16;x<19;x++)build('palisade',x,17);
  for(let x=21;x<24;x++)build('wall',x,17);

  field.update(snapshot(s));await field.init();
  window.tribes=tribeIds;window.change=id=>{s.players[0].faction=id;field.update(snapshot(s))};window.view=(x,y,z,a)=>{field.center({x,y});field.zoom=z;field.yaw=a;};
  window.view(19.6,19,2,.22);
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 for(const id of await page.evaluate(()=>window.tribes)){await page.evaluate(id=>window.change(id),id);for(const [name,x,y,z,a] of [['outer',20,18.08,1.93,.45],['inner',20,22.92,1.93,3.59],['side',20.3,19.45,1.99,-1.06]]){
  await page.evaluate(v=>window.view(...v),[x,y,z,a]);
  await page.waitForTimeout(460);
  await page.screenshot({path:folder+'/'+id+'-'+name+'.jpg',quality:96});
 }
 }
 if(errors.length)throw new Error(errors.join('\n'));
} finally{await browser?.close();await server.close()}
