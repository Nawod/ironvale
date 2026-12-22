// Photographs each tribe's own town for the home screen, drawn by the game itself.
// node scripts/bake-home-scenes.mjs <folder> [tribe,tribe]   candidates as jpg
// node scripts/bake-home-scenes.mjs --publish                writes public/art/home/<tribe>.webp
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
/** Hour of day, the soldiers who parade before the gate, and a wash of evening colour. */
const SCENES={
 yakka:[8.4,'spearman','#a79ac8'],raksha:[8.6,'swordsman','#ffcfa0'],naga:[9.2,'spearman'],deva:[8.1,'archer','#ffeccb'],giants:[10.4,'swordsman'],humans:[11.2,'cavalry']
};
const publish=process.argv[2]==='--publish',folder=publish?'public/art/home':process.argv[2]??'test-results/home';
const tribes=(process.argv[3]??Object.keys(SCENES).join(',')).split(','),port=+(process.env.PORT??5189);
await mkdir(folder,{recursive:true});
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11','--force_high_performance_gpu']});
 const page=await browser.newPage({viewport:{width:1920,height:1200}});page.on('pageerror',e=>console.log(e.message));
 await page.goto(`http://127.0.0.1:${port}/scripts/portrait-bake.html`);
 await page.evaluate(async SCENES=>{
  const {Battlefield}=await import('/src/render/battlefield.ts'),{createGame,spawn}=await import('/src/sim/world.ts'),{snapshot}=await import('/src/sim/visibility.ts');
  const {elites}=await import('/src/sim/elites.ts'),{tribeIds}=await import('/src/sim/factions.ts'),{TERRAIN}=await import('/src/sim/terrain.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);host.style.cssText='position:fixed;inset:0;overflow:hidden';
  const field=window.field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});
  window.show=tribe=>{
   const owner=tribeIds.indexOf(tribe),[hour,rank]=SCENES[tribe],s=createGame({opponents:5,seed:42,difficulty:'normal',mapType:'coast',participants:tribeIds.map((faction,i)=>({name:faction,controller:i?'ai':'human',faction}))});
   const n=s.size,C=64;s.terrain=s.terrain.map(()=>0);s.elevation.fill(.2);s.entities={};s.intel[0]={};s.visible[0].fill(1);s.explored[0].fill(1);s.tick=Math.round((hour-8)/24*28800);
   const tile=(x,y,t)=>{s.terrain[y*n+x]=t;if(t===TERRAIN.water)for(let j=0;j<2;j++)for(let i=0;i<2;i++)s.elevation[(y+j)*(n+1)+x+i]=0;};
   const patch=(x0,y0,w,k)=>{for(let y=0;y<w;y++)for(let x=0;x<w;x++)tile(x0+x,y0+y,x||y?TERRAIN.ruin:k);};
   // A lotus tank fills the near left; the lion rock rises beyond the houses.
   for(let y=C-4;y<C+42;y++)for(let x=C-44;x<C+30;x++){const u=x-y,v=x+y-2*C,shore=16+4*Math.sin(u*.17)+2*Math.sin(u*.41+1);if(v>shore&&v<shore+17)tile(x,y,TERRAIN.water);}
   patch(C-15,C-15,9,TERRAIN.sigiriya);patch(C-22,C+1,4,TERRAIN.stupa);patch(C-4,C-22,2,TERRAIN.pillars);
   s.players.forEach((p,i)=>{p.age=3;p.controller='human';const c=spawn(s,'building','capital',i,i===owner?{x:C,y:C-1}:{x:130+i*5,y:140});p.capital=c.id;});
   const taken=[[C,C-1,4]],put=(t,x,y,w=3)=>{spawn(s,'building',t,owner,{x:C+x,y:C+y});taken.push([C+x,C+y,w]);};
   [['monument',7,-7],['barracks',-1,-7],['market',-7,1],['house',5,1],['house',8,-2],['house',5,4],['house',-4,-4],['house',12,-6],['house',12,-3],['smithy',9,2],['range',3,-11],['storage',-7,6],['farm',-13,6],['farm',-13,10],['house',-4,7],['stable',14,-11],['house',-12,2],['tower',-9,10,2],['tower',12,2,2]].forEach(v=>put(...v));
   for(let i=0;i<10;i++)spawn(s,'unit',rank,owner,{x:C-1.6+(i%5)*1.05,y:C+4.2+Math.floor(i/5)*1.1});
   spawn(s,'unit',elites[tribe].unit,owner,{x:C+.4,y:C+3});for(const [x,y] of [[-6,4.5],[-10,5],[4,3.4],[8.4,1.2],[-3,3.6]])spawn(s,'unit','villager',owner,{x:C+x,y:C+y});
   for(const [t,x,y] of [['fishingBoat',0,17],['warBoat',8,10.5],['fishingBoat',-9,28]])spawn(s,'unit',t,owner,{x:C+x,y:C+y});
   let r=owner*977+5;const rnd=()=>(r=Math.imul(r^r>>>15,2246822519)+0x9e3779b9|0,(r>>>0)/4294967296);
   for(let i=0;i<1500;i++){const x=C-46+Math.floor(rnd()*92),y=C-46+Math.floor(rnd()*92),d=Math.hypot(x-C,y-C);if(s.terrain[y*n+x]!==0||x-C>-17&&x-C<-3&&y-C>-17&&y-C<-3||taken.some(([a,b,w])=>x>a-2&&y>b-2&&x<a+w+1.5&&y<b+w+1.5)||d<9)continue;if(rnd()<Math.min(.9,(d-7)/20))spawn(s,'resource','wood',-1,{x,y});}
   field.update(snapshot(s),true);field.zoom=.98;field.yaw=Math.PI/4;field.center({x:C-6,y:C+2});
  };
  window.show(tribeOf());function tribeOf(){return Object.keys(SCENES)[0];}await field.init();
 },SCENES);
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 for(const tribe of tribes){
  await page.evaluate(t=>{window.show(t);},tribe);await page.waitForTimeout(1500);await page.evaluate(t=>{window.show(t);},tribe);await page.waitForTimeout(700);
  if(!publish){await page.screenshot({path:`${folder}/${tribe}.jpg`,type:'jpeg',quality:82});continue;}
  const png=(await page.screenshot({type:'png'})).toString('base64');
  const webp=await page.evaluate(async([data,wash])=>{const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();const c=document.createElement('canvas');c.width=1920;c.height=1200;const g=c.getContext('2d');g.filter='contrast(1.05) saturate(1.06)';g.drawImage(image,0,0);g.filter='none';if(wash){g.globalCompositeOperation='multiply';g.fillStyle=wash;g.fillRect(0,0,1920,1200);}return c.toDataURL('image/webp',.72).split(',')[1];},[png,SCENES[tribe][2]]);
  await writeFile(`${folder}/${tribe}.webp`,Buffer.from(webp,'base64'));
 }
}finally{await browser?.close();await server.close();}
