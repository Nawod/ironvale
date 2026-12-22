// Renders each new battlefield: node scripts/check-maps.mjs <folder> [seed] [map,map] [city,ruin,...]
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const [folder='docs/map-preview',seed='42',only,views]=process.argv.slice(2);
await mkdir(folder,{recursive:true});
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5196,strictPort:true}});
await server.listen();let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1280,height:760}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errors.push(m.text());});
 await page.goto('http://127.0.0.1:5196/scripts/portrait-bake.html');
 const maps=only?only.split(','):['coast','highlands','drylands','ruins'];
 await page.evaluate(async({mapType,seed})=>{
  const {Battlefield}=await import('/src/render/battlefield.ts'),{createGame}=await import('/src/sim/world.ts'),{snapshot}=await import('/src/sim/visibility.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);host.style.cssText='position:fixed;inset:0;overflow:hidden';
  const field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});window.field=field;
  window.show=mapType=>{const s=createGame({opponents:1,seed,faction:'yakka',difficulty:'normal',mapType});s.tick=7260;s.visible[0].fill(1);s.explored[0].fill(1);window.state=s;field.update(snapshot(s),true);const cap=s.entities[s.players[0].capital];
   const find=codes=>{let best,score=1e9;for(let i=0;i<s.terrain.length;i++)if(codes.includes(s.terrain[i])){const x=i%s.size,y=Math.floor(i/s.size),d=Math.abs(Math.hypot(x-cap.x,y-cap.y)-45);if(d<score){score=d;best={x,y};}}return best;};
   return{city:cap,sigiriya:find([13]),wreck:find([14]),vatadage:find([15]),ruin:find([10]),shore:find([8])??find([3]),cliff:find([6]),road:find([7])};};
  window.show(mapType);await field.init();
 },{mapType:maps[0],seed:+seed});
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 for(const map of maps){
  const spots=await page.evaluate(m=>window.show(m),map);
  for(const [name,p] of Object.entries(spots)){if(!p||views&&!views.split(',').includes(name))continue;
   await page.evaluate(([p,z,name])=>{field.center(name==='sigiriya'?{x:p.x+3,y:p.y+3}:{x:p.x+1,y:p.y+1});field.zoom=z;},[p,name==='city'?.62:.8,name]);await page.waitForTimeout(500);
   await page.screenshot({path:`${folder}/${map}-${name}.jpg`,quality:88});
  }
  console.log(map,await page.evaluate(()=>JSON.stringify({fps:Math.round(field.metrics().fps),calls:field.renderer.info.render.calls,triangles:field.renderer.info.render.triangles})));
 }
 if(errors.length)throw new Error([...new Set(errors)].join('\n'));
}finally{await browser?.close();await server.close();}
