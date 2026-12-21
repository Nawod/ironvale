import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5194,strictPort:true}});
await server.listen();
const folder='docs/villagers';
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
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
  const {TribalMixer,loadFoley}=await import('/src/tribal-audio.ts');
  const audio=new OfflineAudioContext(2,27*48000,48000);
  const mixer=new TribalMixer(audio,await loadFoley(audio),.65);
  const heard=new Set();
  let clock=0;
  window.mix=async()=>{
   if(heard.size!==12)throw Error('Missing cues: '+Array.from(heard).join(', '));
   const result=await audio.startRendering();
   const left=result.getChannelData(0),right=result.getChannelData(1);
   const samples=new Int16Array(result.length*2);
   for(let i=0;i<result.length;i++){
    const fade=Math.min(1,(result.length-i)/4800);
    samples[i*2]=Math.max(-1,Math.min(1,left[i]))*32767*fade;
    samples[i*2+1]=Math.max(-1,Math.min(1,right[i]))*32767*fade;
   }
   const bytes=new Uint8Array(samples.buffer);let binary='';
   for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
   return btoa(binary);
  };
  const field=new Battlefield(host,{unitSound(cue){
   if(mixer.play(cue,clock))heard.add(cue.unit+'.'+cue.action);
  },error:console.error,action(){},cancel(){},select(){}});
  const s=createGame({opponents:1,seed:42,faction:'yakka',difficulty:'normal'});
  s.terrain.fill(0);s.elevation.fill(.2);s.visible[0].fill(1);s.intel[0]={};s.entities={};
  s.tick=2300;

  const build=(type,x,y)=>spawn(s,'building',type,0,{x,y});
  const cap=build('capital',31,31);s.players[0].capital=cap.id;
  const {GIFTS}=await import('/src/sim/gifts.ts');

  const {UNITS}=await import('/src/sim/definitions.ts');
  field.update(snapshot(s));await field.init();
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
  const ctx=canvas.getContext('2d');
  const tribes=['YAKKA','RAKSHA','NAGA','DEVA','GIANTS','HUMANS'];
  const jobs=['Cutting timber','Mining gold','Hunting','Cultivating rice','Building a house','Repairing a wall'];
  const tools=['Wood axe','Iron pick','Hunting spear','Field hoe','Timber mallet','Repair hammer'];
  let actor,site,scene=-1;
  window.frame=(i,n)=>{
   clock=(i*108+n)/24;field.suspended=true;field.qualityFrames=0;s.paused=true;
   const tribe=tribeIds[i],type=['wood','gold','deer','farm','house','wall'][i];
   s.players[0].faction=tribe;
   const time=n/24,dist=[1.03,1.15,1.22,.55,.67,.66][i],x=20,y=20;
   const kind=i<3?'resource':'building',size=[0,0,0,3,2,1][i];
   if(scene!==i){
    s.entities={[cap.id]:cap};scene=i;
    actor=spawn(s,'unit','villager',0,{x:x-1.28,y});
    site=spawn(s,kind,type,i<3?-1:0,{x:x+dist,y:y-size/2});
    actor.order={kind:i===4?'build':i===5?'repair':'gather',target:site.id};
    if(i===5)for(const d of [-2,-1,1,2])build('wall',site.x,site.y+d);
    field.poses.clear();
   }
   s.tick=2300+i*100+time*20;
   actor.x=x-Math.max(0,.62-time)*2.08;
   if(i===4)site.progress=.31+Math.max(0,time-.66)*.079;
   if(i===5)site.hp=300+Math.max(0,time-.66)*18;
   if(i<4&&time> .66){
    const amount=Math.min(15,Math.max(0,time-.66)*5.8);
    actor.carry={resource:['wood','gold','food','food'][i],amount};site.amount=500-amount;
    if(amount>=15){actor.order.returning=true;actor.x-=Math.max(0,time-3.25)*2.15;}
   }
   field.update(snapshot(s));
   if(!field.poses.has(actor.id))field.poses.set(actor.id,{x:actor.x,y,heading:Math.PI/2,seenAt:performance.now()});
   if(i===2&&!field.poses.has(site.id))field.poses.set(site.id,{x:site.x,y,heading:1.23,seenAt:performance.now()});
   field.zoom=i===4?2.78:3.48;field.yaw=-.37;field.center({x:x+.44+Math.min(0,time-.62)-(i<4?Math.max(0,time-3.25)*1.24:0),y:y-1.45});
   field.lastTime=performance.now()-1000/24;field.draw();
   ctx.drawImage(field.app.canvas,0,0,960,540);
   const shade=ctx.createLinearGradient(0,423,0,540);
   shade.addColorStop(0,'rgba(8,12,14,0)');shade.addColorStop(1,'rgba(7,13,15,.94)');
   ctx.fillStyle=shade;ctx.fillRect(0,423,960,117);
   ctx.fillStyle='#ffdb85';ctx.font='bold 14px Segoe UI';ctx.fillText(tribes[i].split('').join('  '),34,480);
   ctx.font='32px Georgia';ctx.fillStyle='#fff4dc';ctx.fillText(jobs[i],32,516);
   ctx.font='italic 24px Georgia';ctx.textAlign='right';ctx.fillText(tools[i],923,512);ctx.textAlign='left';
   return canvas.toDataURL('image/jpeg',.945).split(',')[1];
  };
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 const {writeFile}=await import('node:fs/promises');
 const {spawn}=await import('node:child_process');
 const {once}=await import('node:events');
 const stills=process.argv.includes('--stills');
 const encoder=stills?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart',folder+'/villagers.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const done=encoder&&once(encoder,'close');
 try{
  for(let i=0;i<6;i++){
   const hit=[38,40,44,38,38,34][i];
   for(const n of stills?[0,15,22,25,hit]:Array.from({length:108},(_,n)=>n)){
    const bytes=Buffer.from(await page.evaluate(([i,n])=>window.frame(i,n),[i,n]),'base64');
    if(n===hit)await writeFile(folder+'/work-'+i+'.jpg',bytes);
    if(encoder&&!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
   }
   console.log('Captured scene',i+1);
  }
 }finally{encoder?.stdin.end();}
 if(done&&(await done)[0]!==0)throw Error('Video encoding failed');
 if(!stills){
  const track=Buffer.from(await page.evaluate(()=>window.mix()),'base64');
  const mux=spawn('ffmpeg',['-loglevel','error','-y','-i',folder+'/villagers.mp4','-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',folder+'/villagers-sound.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const complete=once(mux,'close');mux.stdin.end(track);
  if((await complete)[0]!==0)throw Error('Sound mix failed');
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();await server.close()}
