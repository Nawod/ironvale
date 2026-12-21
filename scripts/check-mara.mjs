import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5195,strictPort:true}});
await server.listen();
const folder='docs/mara-first-seal';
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
 await page.goto('http://127.0.0.1:5195/scripts/portrait-bake.html');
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
  spawn(s,'unit','spearman',0,{x:16.35,y:20});
  const hunter=spawn(s,'unit','zombie',-2,{x:18.72,y:20});
  const brute=spawn(s,'unit','zombie',-2,{x:22,y:20});
  brute.hp=brute.maxHp=360;
  for(let x=12;x<=27;x++)build('wall',x,14);
  field.update(snapshot(s));await field.init();
  window.frame=i=>{
   field.suspended=true;
   const t=i/24;
   s.tick=2300+t*20;
   s.paused=true;
   for(const unit of [hunter,brute]){
    unit.y=20+Math.min(t,2.7)*1.16;
    if(t>=3.1)unit.attackFx={tick:2362,x:unit.x,y:unit.y+1};
    if(t>=4.65)unit.attackFx={tick:2393,x:unit.x,y:unit.y+1};
   }
   if(t>=5.6)delete s.entities[hunter.id];
   if(t>=6.1)delete s.entities[brute.id];
   field.update(snapshot(s));
   const a=.75-.15*t;
   window.view(20.99-2.65*Math.sin(a),hunter.y-2.65*Math.cos(a),2.31,a);
   field.lastTime=performance.now()-1000/24;
   field.draw();
   return field.app.canvas.toDataURL('image/jpeg',.93).split(',')[1];
  };
  window.view=(x,y,z,a)=>{field.zoom=z;field.yaw=a;field.center({x,y});};
  window.view(20,18,3.5,0);
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 for(const [name,x,y,z,a] of [['lineup',20.27,17.41,2.68,.18],['vanguard',16.69,17.12,4.88,.615],['battlefield',18.96,17.36,2,.54],['siege',20.13,18.27,3.04,.84]]){
  await page.evaluate(v=>window.view(...v),[x,y,z,a]);
  await page.waitForTimeout(520);
  await page.screenshot({path:folder+'/'+name+'.jpg',quality:97});
 }
 if(process.argv.includes('--motion')){
  const {spawn}=await import('node:child_process');
  const {once}=await import('node:events');
  const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart',folder+'/mara.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  try{
   for(let i=0;i<174;i++){
    const bytes=await page.evaluate(i=>window.frame(i),i);
    if(!encoder.stdin.write(Buffer.from(bytes,'base64')))await once(encoder.stdin,'drain');
   }
  }finally{encoder.stdin.end();}
  if((await done)[0]!==0)throw Error('Video encoding failed');
 }
 if(errors.length)throw new Error(errors.join('\n'));
} finally{await browser?.close();await server.close()}
