// Photographs every battlefield for the match setup screen.
// node scripts/bake-map-previews.mjs <candidate folder>   renders candidates to choose from
// node scripts/bake-map-previews.mjs --publish            writes public/art/maps/<map>.webp from SHOTS
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
/** Chosen view per map: seed, spot, zoom and a step toward the viewer. */
const SHOTS={riverlands:[42,'bridge',.62],lowlands:[42,'sigiriya',.74,3],coast:[42,'ruin',.66,5],highlands:[42,'wreck',.66],drylands:[42,'sigiriya',.74,-3],ruins:[42,'ruin',.78]};
const publish=process.argv[2]==='--publish',folder=publish?'public/art/maps':process.argv[2]??'test-results/maps';
const maps=(process.argv[3]??Object.keys(SHOTS).join(',')).split(','),port=+(process.env.PORT??5192);
await mkdir(folder,{recursive:true});
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 await page.goto(`http://127.0.0.1:${port}/scripts/portrait-bake.html`);
 await page.evaluate(async([mapType,seed])=>{
  const {Battlefield}=await import('/src/render/battlefield.ts'),{createGame}=await import('/src/sim/world.ts'),{snapshot}=await import('/src/sim/visibility.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);host.style.cssText='position:fixed;inset:0;overflow:hidden';
  const field=window.field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});
  window.show=(mapType,seed)=>{
   const s=createGame({opponents:1,seed,faction:'yakka',difficulty:'normal',mapType});s.tick=5200;s.players[0].age=3;s.visible[0].fill(1);s.explored[0].fill(1);
   const cap=s.entities[s.players[0].capital];field.update(snapshot(s),true);
   const find=codes=>{let best,score=1e9;for(let i=0;i<s.terrain.length;i++)if(codes.includes(s.terrain[i])){const x=i%s.size,y=Math.floor(i/s.size),d=Math.abs(Math.hypot(x-cap.x,y-cap.y)-34)+(x<14||y<14||x>s.size-14||y>s.size-14?50:0);if(d<score){score=d;best={x,y};}}return best;};
   return {city:{x:cap.x+4,y:cap.y+3},ruin:find([10])??find([11,12]),shore:find([8])??find([3]),cliff:find([6]),bridge:find([5]),sigiriya:find([13]),wreck:find([14]),vatadage:find([15])};
  };
  window.show(mapType,seed);await field.init();
 },[maps[0],SHOTS[maps[0]][0]]);
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 for(const map of maps){
  const [seed,chosen,zoom,step=0]=SHOTS[map],spots=await page.evaluate(([m,s])=>window.show(m,s),[map,seed]);
  for(const [name,p] of Object.entries(spots)){
   if(!p||publish&&name!==chosen)continue;
   await page.evaluate(([p,z])=>{field.zoom=z;field.center(p);},[{x:p.x+step,y:p.y+step},zoom]);await page.waitForTimeout(publish?1400:450);
   if(!publish){await page.screenshot({path:`${folder}/${map}-${name}.jpg`,type:'jpeg',quality:80});continue;}
   const png=(await page.screenshot({type:'png'})).toString('base64');
   const webp=await page.evaluate(async data=>{const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(image,0,0,640,360);return c.toDataURL('image/webp',.8).split(',')[1];},png);
   await writeFile(`${folder}/${map}.webp`,Buffer.from(webp,'base64'));
  }
 }
}finally{await browser?.close();await server.close();}
