import {createServer,type RequestListener} from 'node:http';
import {createServer as createSecureServer} from 'node:https';
import {voiceIceServers,type VoiceIceServer} from './voice-config';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {RoomService} from './rooms';
import {WorkerDriver} from './driver';
import {CheckpointStore} from './persistence';
import {staticFiles} from './static';
import {validateMessage} from './validation';
import type {ServerMessage,ServerPacket} from '../src/net/protocol';
export interface ServerOptions {port?:number;host?:string;dataDir?:string|false;countdownMs?:number;reconnectMs?:number;maxRooms?:number;maxConnections?:number;publicOrigin?:string;workerURL?:URL;staticDir?:string;iceServers?:VoiceIceServer[];tls?:{key:string|Buffer;cert:string|Buffer}}
export async function startServer(options:ServerOptions={}){
 const iceServers=voiceIceServers(options.iceServers);
 const directory=options.dataDir===false?undefined:options.dataDir??resolve('server-data');const store=directory?new CheckpointStore(directory):undefined;await store?.init();
 const workerURL=options.workerURL??new URL(import.meta.url.endsWith('.ts')?'../dist-server/match-worker.mjs':'./match-worker.mjs',import.meta.url),serveFile=staticFiles(resolve(options.staticDir??'dist'));
 const rooms=new RoomService({countdownMs:options.countdownMs,reconnectMs:options.reconnectMs,maxRooms:options.maxRooms,driver:(room,cb)=>new WorkerDriver(room,cb,workerURL),persist:room=>store?.save(room),remove:code=>store?.remove(code)});
 for(const room of await store?.load()??[])rooms.restore(room);
 let shuttingDown=false;
 const handleRequest:RequestListener=async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
  if(req.url==='/health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:!shuttingDown,rooms:rooms.rooms.size,protocol:1}));return;}
  if(req.url==='/voice-config'&&['GET','HEAD'].includes(req.method??'')){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(req.method==='HEAD'?undefined:JSON.stringify({iceServers}));return;}
  if(!['GET','HEAD'].includes(req.method??'')){res.writeHead(405).end();return;}
  await serveFile(req,res);
 };
 const http=options.tls?createSecureServer(options.tls,handleRequest):createServer(handleRequest);
 const ws=new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false}),ips=new Map<string,number>();
 http.on('upgrade',(req,socket,head)=>{
  const origin=req.headers.origin;let allowed=true;try{if(origin)allowed=options.publicOrigin?origin===options.publicOrigin:new URL(origin).host===req.headers.host;}catch{allowed=false;}
  const ip=req.socket.remoteAddress??'unknown';if(shuttingDown||req.url!=='/ws'||!allowed||ws.clients.size>=(options.maxConnections??256)||(ips.get(ip)??0)>=64){socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}
  ws.handleUpgrade(req,socket,head,c=>{ips.set(ip,(ips.get(ip)??0)+1);c.once('close',()=>ips.set(ip,Math.max(0,(ips.get(ip)??1)-1)));ws.emit('connection',c);});
 });
 let bytesSent=0;
 ws.on('connection',socket=>{
  const id=randomUUID();let alive=true,bucketAt=Date.now(),count=0,invalid=0;let previousFog:number[]|undefined,previousElevation:number[]|undefined,previousPlayer:number|undefined,previousSize:number|undefined,previousSeed:number|undefined;
  const send=(m:ServerMessage)=>{
   if(socket.readyState!==WebSocket.OPEN)return;if(socket.bufferedAmount>4*1024*1024){socket.close(1013,'Connection too slow');return;}if(m.type==='snapshot'&&socket.bufferedAmount>512*1024)return;
   if(m.type==='started'){previousFog=undefined;previousElevation=undefined;previousPlayer=undefined;previousSize=undefined;previousSeed=undefined;}
   let packet:ServerPacket=m;
   if(m.type==='snapshot'){
    const s=m.snapshot,changes:number[]=[],elevationChanges:number[]=[];
    if(previousPlayer!==s.playerId||previousSize!==s.size||previousSeed!==s.config.seed||previousFog?.length!==s.fog.length||previousElevation?.length!==s.elevation?.length){previousFog=undefined;previousElevation=undefined;}
    if(previousFog)for(let i=0;i<s.fog.length;i++)if(s.fog[i]!==previousFog[i])changes.push(i,s.fog[i]);
    // Heights are already masked by the player's snapshot. Never read world heights here.
    if(previousFog&&previousElevation&&s.elevation)for(let i=0;i<s.elevation.length;i++)if(s.elevation[i]!==previousElevation[i])elevationChanges.push(i,s.elevation[i]);
    const {terrain,fog,elevation,...rest}=s;packet={type:'snapshot',snapshot:{...rest,entities:rest.entities.map(e=>({...e,path:[],pathGoal:undefined,nextPathTick:undefined})),...(previousFog?{fogChanges:changes,...(elevation?{elevationChanges}:{})}:{terrain,fog,...(elevation?{elevation}:{})})}};previousFog=[...fog];previousElevation=elevation?[...elevation]:undefined;previousPlayer=s.playerId;previousSize=s.size;previousSeed=s.config.seed;
   }
   const text=JSON.stringify(packet);bytesSent+=Buffer.byteLength(text);socket.send(text);
  };
  rooms.connect(id,{send,close:()=>socket.close(4001,'This seat reconnected in another tab')});
  socket.on('pong',()=>alive=true);
  socket.on('message',data=>{
   if(Date.now()-bucketAt>=1000){bucketAt=Date.now();count=0;}if(++count>160){socket.close(1008,'Too many messages');return;}
   try{rooms.handle(id,validateMessage(JSON.parse(data.toString())));}catch(error){send({type:'error',error:error instanceof Error?error.message:'Invalid request.'});if(++invalid>=3)socket.close(1008,'Invalid messages');}
  });
  socket.on('error',()=>{});socket.once('close',()=>rooms.disconnect(id));
  (socket as any).heartbeat=()=>{if(!alive){socket.terminate();return;}alive=false;socket.ping();};
 });
 const sweep=setInterval(()=>rooms.sweep(),250),heartbeat=setInterval(()=>{for(const socket of ws.clients)(socket as any).heartbeat();},30000);
 await new Promise<void>((res,rej)=>{http.once('error',rej);http.listen(options.port??8180,options.host??'127.0.0.1',()=>res());});
 const port=(http.address() as {port:number}).port;
 let closing:Promise<void>|undefined;
 const close=()=>closing??=(async()=>{shuttingDown=true;clearInterval(sweep);clearInterval(heartbeat);await Promise.all([...rooms.rooms.values()].map(r=>(r.driver as WorkerDriver|undefined)?.flush()));await store?.flush();rooms.shutdown();for(const c of ws.clients)c.terminate();await new Promise<void>(res=>ws.close(()=>res()));await new Promise<void>(res=>http.close(()=>res()));})();
 return{port,close,rooms,stats:()=>({bytesSent,connections:ws.clients.size})};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const launch=async()=>{const key=process.env.HTTPS_KEY_FILE,cert=process.env.HTTPS_CERT_FILE;if(!!key!==!!cert)throw new Error('Set both HTTPS_KEY_FILE and HTTPS_CERT_FILE to enable HTTPS.');const tls=key&&cert?{key:await readFile(key),cert:await readFile(cert)}:undefined;const iceServers=process.env.VOICE_ICE_SERVERS?voiceIceServers(JSON.parse(process.env.VOICE_ICE_SERVERS)):undefined;return startServer({tls,iceServers,port:Number(process.env.PORT)||8180,host:process.env.HOST??'0.0.0.0',dataDir:process.env.DATA_DIR??resolve('server-data'),publicOrigin:process.env.PUBLIC_ORIGIN,maxRooms:Number(process.env.MAX_ROOMS)||32});};
 launch().then(server=>{console.log(`Kingdom Lanka multiplayer is running at ${process.env.HTTPS_KEY_FILE?'https':'http'}://localhost:${server.port}`);const stop=()=>{void server.close().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});};process.once('SIGINT',stop);process.once('SIGTERM',stop);}).catch(e=>{console.error('Kingdom Lanka server could not start:',e.message);process.exitCode=1;});
}
