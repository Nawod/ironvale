import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const folder='docs/tribal-figures';
await mkdir(folder,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5197,strictPort:true}});
await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())});
 await page.goto('http://127.0.0.1:5197/scripts/portrait-bake.html');
 await page.exposeFunction('save',async(name,url)=>writeFile(folder+'/'+name+'.jpg',Buffer.from(url.split(',')[1],'base64')));
 await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {FigureRig}=await import('/src/render/figure-rig.ts');
  const {TRIBES,tribeIds}=await import('/src/sim/factions.ts');
  const rig=new FigureRig();
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(1600,740);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.73,3.73,1.725,-1.725,.1,70);
  camera.position.set(0,2.52,11);camera.lookAt(0,1.49,0);
  scene.background=new T.Color(0xf3e3cd);
  const key=new T.DirectionalLight(0xffeed9,2.47);
  key.position.set(-4,7,4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
  const rim=new T.DirectionalLight(0xfff3d8,2.27);rim.position.set(2,3,-3);
  scene.add(key,rim,new T.HemisphereLight(0xf2f4ff,0xf0caa1,1.58));
  const plane=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.26}));
  plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
  for(const id of tribeIds){
   const units=new T.Group();scene.add(units);
   for(const [i,type] of ['villager',TRIBES[id].weapon,'heavyCavalry'].entries()){
    const group=new T.Group();units.add(group);group.position.x=[-2.89,-1.013,1.61][i];group.rotation.y=[.33,.37,1.034][i];
    const parts=rig.get({kind:'unit',owner:0,type},id,{time:0,working:false,attacking:false,moving:false});
    for(const p of parts){
     const mesh=new T.Mesh(p.geometry,p.material);
     mesh.position.fromArray(p.position);mesh.rotation.set(...p.rotation);mesh.scale.fromArray(p.scale);
     mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
   }
   renderer.render(scene,camera);
   const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=740;
   const c=canvas.getContext('2d');c.drawImage(renderer.domElement,0,0);
   c.fillStyle='#523324';c.font='bold 46px Georgia';c.fillText(TRIBES[id].name.toUpperCase(),46,70);
   c.font='24px Georgia';c.fillText('Kingdom Lanka    /    '+TRIBES[id].title,48,110);
   await window.save(id,canvas.toDataURL('image/jpeg',.96));scene.remove(units);
  }
  renderer.dispose();rig.dispose();
  const {Battlefield}=await import('/src/render/battlefield.ts');
  const {createGame,spawn}=await import('/src/sim/world.ts');
  const {snapshot}=await import('/src/sim/visibility.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);
  host.style.cssText='position:fixed;inset:0;overflow:hidden';
  const field=new Battlefield(host,{error:console.error,action(){},cancel(){},select(){}});
  const s=createGame({opponents:1,seed:42,faction:'giants',difficulty:'normal'});
  s.terrain.fill(0);s.elevation.fill(.2);s.visible[0].fill(1);s.intel[0]={};s.entities={};s.paused=true;
  s.tick=2300;
  const cap=spawn(s,'building','capital',0,{x:29,y:29});s.players[0].capital=cap.id;
  field.update(snapshot(s));await field.init();field.suspended=true;
  await Promise.all([field.imported.load(),field.lanka.load()]);
  for(const id of tribeIds){
   s.players[0].faction=id;
   s.entities={[cap.id]:cap};
   for(let i=0;i<11;i++)spawn(s,'building','wall',0,{x:15+i,y:15});
   for(const [i,type] of ['villager',TRIBES[id].weapon,'heavyCavalry'].entries()){
    const e=spawn(s,'unit',type,0,{x:[17.4,19.27,21.8][i],y:20});
    field.poses.set(e.id,{x:e.x,y:e.y,heading:[.46,.53,.931][i],seenAt:performance.now()});
   }
   field.update(snapshot(s));field.zoom=3.55;field.yaw=0;field.center({x:20,y:17.45});
   field.draw();
   await window.save(id+'-game',field.app.canvas.toDataURL('image/jpeg',.96));
  }
  field.destroy();
 });
 if(errors.length)throw Error(errors.join("\n"));
}finally{await browser?.close();await server.close()}
