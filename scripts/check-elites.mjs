// node scripts/check-elites.mjs <folder> [view,view]  views: elites, landmarks, town1, town2, town3, ships, docks, harbor
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const folder=process.argv[2]??'test-results/elites',views=(process.argv[3]??'elites,landmarks,town1,town3').split(',');
await mkdir(folder,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5195,strictPort:true}});await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1500,height:860}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404|favicon/.test(m.text()))errors.push(m.text());});
 for(const view of views){
  await page.goto('http://127.0.0.1:5195/scripts/portrait-bake.html');
  await page.evaluate(async view=>{
   const {Battlefield}=await import('/src/render/battlefield.ts');
   const {createGame,spawn}=await import('/src/sim/world.ts');
   const {snapshot}=await import('/src/sim/visibility.ts');
   const {elites}=await import('/src/sim/elites.ts');
   const {tribeIds}=await import('/src/sim/factions.ts');
   const {BUILDINGS}=await import('/src/sim/definitions.ts');
   const host=document.createElement('div');document.body.replaceChildren(host);host.style.cssText='position:fixed;inset:0;overflow:hidden';
   const field=window.field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});
   const shore=view==='harbor'||view==='docks'||view==='ships';
   const s=createGame({opponents:5,seed:42,difficulty:'normal',...(shore?{mapType:'coast',worldGeneration:2}:{}),participants:tribeIds.map((faction,i)=>({name:faction,controller:i?'ai':'human',faction}))});
   if(view!=='harbor'){s.terrain=s.terrain.map((_,i)=>view==='ships'||view==='docks'&&Math.floor(i/s.size)%7>=3?3:0);s.elevation.fill(shore?0:.2);}
   const shoals=Object.values(s.entities).filter(e=>e.type==='fish'),home=s.entities[s.players[0].capital];s.visible[0].fill(1);s.explored[0].fill(1);s.intel[0]={};if(view!=='harbor')s.entities={};s.tick=5200;
   const caps=view==='harbor'?[]:s.players.map((p,i)=>{const c=spawn(s,'building','capital',i,{x:70+i*5,y:80});p.capital=c.id;return c;});
   let focus={x:20.5,y:17},zoom=2.5;
   if(view==='elites'||view==='fight'){
    tribeIds.forEach((id,i)=>{const e=spawn(s,'unit',elites[id].unit,i,{x:17+(i%3)*2.6,y:15.4+Math.floor(i/3)*2.7});if(view==='fight')e.attackFx={x:e.x+3,y:e.y+2,tick:s.tick-5};});
   }else if(view==='landmarks'){
    tribeIds.forEach((id,i)=>{const b=spawn(s,'building','monument',i,{x:12+(i%3)*5,y:12+Math.floor(i/3)*5});s.players[i].age=i%2?3:2;void b;});focus={x:18.5,y:16.5};zoom=1.45;
   }else if(view==='docks'){
    tribeIds.forEach((id,i)=>{s.players[i].age=1+i%3;spawn(s,'building','dock',i,{x:14+(i%3)*5,y:14+Math.floor(i/3)*7});spawn(s,'unit','fishingBoat',i,{x:17.8+(i%3)*5,y:18.5+Math.floor(i/3)*7});spawn(s,'resource','fish',-1,{x:14+(i%3)*5,y:19+Math.floor(i/3)*7});});focus={x:20,y:20};zoom=1.5;
   }else if(view==='harbor'){
    const {canPlace}=await import('/src/sim/navigation.ts'),{launchPoint}=await import('/src/sim/shipping.ts'),{dockYaw}=await import('/src/sim/naval.ts');
    let best,score=1e9;for(let y=2;y<s.size-5;y++)for(let x=2;x<s.size-5;x++){const d=Math.hypot(x-home.x,y-home.y);if(d>score-1||!canPlace(s,'dock',{x,y})||dockYaw(s.terrain,s.size,x,y,3))continue;const trees=Object.values(s.entities).filter(e=>e.type==='wood'&&Math.hypot(e.x-x-1,e.y-y-4)<8).length;if(trees*6+d<score){score=trees*6+d;best={x,y};}}
    s.players[0].age=2;const dock=spawn(s,'building','dock',0,best);for(const t of ['warBoat','transport','fishingBoat','flagship','fishingBoat','warBoat'])spawn(s,'unit',t,0,launchPoint(s,dock));
    void shoals;focus={x:best.x+2,y:best.y+4};zoom=1.25;
   }else if(view==='ships'){
    const types=['fishingBoat','transport','warBoat','flagship'];
    tribeIds.forEach((id,i)=>types.forEach((t,j)=>spawn(s,'unit',t,i,{x:12+i*3.4,y:12+j*3.2})));focus={x:20,y:17};zoom=1.25;
   }else{
    const owner=+(new URLSearchParams(location.hash.slice(1)).get('tribe')??0),age=+view.slice(4);s.players.forEach(p=>p.age=age);
    const put=(t,x,y)=>spawn(s,'building',t,owner,{x,y});
    caps[owner].x=20;caps[owner].y=20;
    [['house',15,16],['house',18,16],['house',15,19],['storage',15,22],['barracks',24,16],['range',24,20],['stable',20,25],['smithy',17,25],['market',15,28],['workshop',25,25],['monument',28,20],['house',21,16],['farm',20,29]].forEach(v=>put(...v));
    for(const [t,x,y] of [['villager',19,24],['spearman',23,24],['archer',23.5,24.8],['cavalry',25,24.4]])spawn(s,'unit',t,owner,{x,y});
    focus={x:22,y:22.5};zoom=1.15;
   }
   for(const p of s.players)p.controller='human';
   const snap=()=>{const v=snapshot(s);v.players.forEach((p,i)=>p.age=s.players[i].age);return v;};
   field.update(snap());await field.init();field.zoom=zoom;field.yaw=.4;
   for(const e of Object.values(s.entities))if(e.kind==='unit'){const pose=field.poses.get(e.id);if(pose)pose.heading=view==='harbor'?e.id%3:.2;}
   field.center(focus);field.update(snap());
  },view);
  await page.waitForFunction(()=>document.querySelector('canvas[data-lanka-actors=ready]')||document.querySelector('canvas')?.dataset.lankaActors==='ready',null,{timeout:45000}).catch(()=>{});
  await page.waitForTimeout(900);await page.screenshot({path:`${folder}/${view}.jpg`,quality:88,type:'jpeg'});
 }
 console.log(errors.length?[...new Set(errors)].slice(0,8).join('\n'):'no page errors');
}finally{await browser?.close();await server.close();}
