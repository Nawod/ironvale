import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true}});
await server.listen();
const folder='docs/tribal-soldiers';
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
 await page.goto('http://127.0.0.1:5196/scripts/portrait-bake.html');
 await page.evaluate(async()=>{
  const {Battlefield}=await import('/src/render/battlefield.ts');
  const {createGame,spawn}=await import('/src/sim/world.ts');
  const {snapshot}=await import('/src/sim/visibility.ts');
  const {tribeIds,TRIBES}=await import('/src/sim/factions.ts');
  const host=document.createElement('div');document.body.replaceChildren(host);
  host.style.cssText='position:fixed;inset:0;overflow:hidden';
  const {TribalMixer,loadFoley}=await import('/src/tribal-audio.ts');
  const audio=new OfflineAudioContext(2,21*48000,48000);
  const mixer=new TribalMixer(audio,await loadFoley(audio),.65);
  const heard=new Set();
  let clock=0;
  window.mix=async()=>{
   if(heard.size!==18)throw Error('Missing cues: '+Array.from(heard).join(', '));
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
  const abilities=tribeIds.map(id=>GIFTS[id].name);
  let actor,enemy,scene=-1;
  window.frame=(i,n)=>{
   clock=(i*84+n)/24;field.suspended=true;field.qualityFrames=0;s.paused=true;
   const tribe=tribeIds[i],type=TRIBES[tribe].weapon,def=UNITS[type],long=def.range>2,angle=1.19;
   s.players[0].faction=tribe;s.players[0].giftUntil=4000;s.players[0].weapons=1;
   const x=20,y=20,dist=[1.88,1.56,2.47,4.28,2.62,1.89][i];
   const point=d=>({x:x+d*Math.sin(angle),y:y+d*Math.cos(angle)});
   if(scene!==i){
    s.entities={[cap.id]:cap};scene=i;
    actor=spawn(s,'unit',type,0,point(-1.7));
    enemy=spawn(s,'unit','zombie',-2,point(dist));
    field.poses.clear();
   }
   const time=n/24,tick=2300+i*100+time*20;
   s.tick=tick;
   Object.assign(actor,point(-Math.max(0,1.16-time)*Math.min(def.speed,2.55)));
   if(n>=33)actor.attackFx={...point(dist),tick:2300+i*100+27.5};
   const delay=long?12:i===1?20:23;
   if(n>=33)actor.attackFx.tick+=delay*Math.floor((n-33)*20/24/delay);
   field.update(snapshot(s));
   for(const [e,heading] of [[actor,angle],[enemy,angle-Math.PI]]){
    if(!field.poses.has(e.id))field.poses.set(e.id,{x:e.x,y:e.y,heading,seenAt:performance.now()});
   }
   const mid=point(dist*.5+Math.min(0,time-1.23)*Math.min(def.speed,2.55)*.56);
   field.zoom=long?2.55:i===4?2.14:3.19;field.yaw=0;field.center({x:mid.x,y:mid.y-(i===4?2.71:1.84)});
   field.lastTime=performance.now()-1000/24;field.draw();
   ctx.drawImage(field.app.canvas,0,0,960,540);
   const shade=ctx.createLinearGradient(0,423,0,540);
   shade.addColorStop(0,'rgba(8,12,14,0)');shade.addColorStop(1,'rgba(7,13,15,.94)');
   ctx.fillStyle=shade;ctx.fillRect(0,423,960,117);
   ctx.fillStyle='#ffdb85';ctx.font='bold 14px Segoe UI';ctx.fillText(tribes[i].split('').join('  '),34,480);
   ctx.font='32px Georgia';ctx.fillStyle='#fff4dc';ctx.fillText(TRIBES[tribe].title,32,516);
   ctx.font='italic 24px Georgia';ctx.textAlign='right';ctx.fillText(abilities[i],923,512);ctx.textAlign='left';
   return canvas.toDataURL('image/jpeg',.945).split(',')[1];
  };
 });
 await page.waitForSelector('canvas[data-lanka-actors=ready][data-model-detail=ready]',{timeout:60000});
 const {writeFile}=await import('node:fs/promises');
 const {spawn}=await import('node:child_process');
 const {once}=await import('node:events');
 const stills=process.argv.includes('--stills');
 const encoder=stills?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart',folder+'/tribal-soldiers.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const done=encoder&&once(encoder,'close');
 try{
  for(let i=0;i<6;i++){
   const hit=[43,43,45,42,47,46][i];
   for(const n of stills?[0,hit]:Array.from({length:84},(_,n)=>n)){
    const bytes=Buffer.from(await page.evaluate(([i,n])=>window.frame(i,n),[i,n]),'base64');
    if(n===hit)await writeFile(folder+'/strike-'+i+'.jpg',bytes);
    if(encoder&&!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
   }
   console.log('Captured scene',i+1);
  }
 }finally{encoder?.stdin.end();}
 if(done&&(await done)[0]!==0)throw Error('Video encoding failed');
 if(!stills){
  const track=Buffer.from(await page.evaluate(()=>window.mix()),'base64');
  const mux=spawn('ffmpeg',['-loglevel','error','-y','-i',folder+'/tribal-soldiers.mp4','-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',folder+'/tribal-soldiers-sound.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const complete=once(mux,'close');mux.stdin.end(track);
  if((await complete)[0]!==0)throw Error('Sound mix failed');
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();await server.close()}
