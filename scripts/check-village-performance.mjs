import {createServer} from 'vite';
import {chromium} from '@playwright/test';
const server=await createServer({server:{host:'127.0.0.1',port:5191,strictPort:true}});
await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:'msedge',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1152,height:680}});
 await page.goto('http://127.0.0.1:5191/scripts/portrait-bake.html');
 console.log(await page.evaluate(async()=>{
  const {Battlefield}=await import('/src/render/battlefield.ts');
  const {createGame,spawn}=await import('/src/sim/world.ts');
  const {snapshot}=await import('/src/sim/visibility.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);host.style.cssText='position:fixed;inset:0';
  const field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});
  const s=createGame({opponents:3,seed:42,faction:'yakka',difficulty:'normal'});
  s.terrain.fill(0);s.elevation.fill(.2);s.visible[0].fill(1);s.intel[0]={};s.entities={};s.paused=true;
  for(let i=0;i<400;i++){
   const x=20+(i%20)*.83,y=20+Math.floor(i/20)*.78;
   const w=spawn(s,'unit','villager',0,{x,y});
   if(i%4===0){const rock=spawn(s,'resource','stone',-1,{x:x+.57,y});w.order={kind:'gather',target:rock.id};}
  }
  const view=snapshot(s);field.update(view);
  field.suspended=true;
  const start=performance.now();await field.init();await field.imported.load();await field.lanka.load();
  const ready=performance.now()-start,initial=field.imported.stats();
  field.center({x:28,y:28});field.zoom=.84;field.yaw=0;
  const frames=[];
  for(let i=0;i<112;i++){
   await new Promise(r=>requestAnimationFrame(r));
   if(i%3===0){view.tick=2300+i/3;field.update(view)}
   field.qualityFrames=0;field.draw();
   if(i>21)frames.push(performance.now());
  }
  const times=frames.slice(1).map((v,i)=>v-frames[i]).sort((a,b)=>a-b);
  const result={ready,initial,loaded:field.imported.stats(),fps:89000/(frames[89]-frames[0]),p95:times[84],calls:field.renderer.info.render.calls};
  field.destroy();return result;
 }));
}finally{await browser?.close();await server.close()}
