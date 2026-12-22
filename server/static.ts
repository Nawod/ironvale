import {createReadStream} from 'node:fs';
import {readFile,stat} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {brotliCompress,constants,gzip} from 'node:zlib';
import {promisify} from 'node:util';
import type {IncomingMessage,ServerResponse} from 'node:http';

const TYPES:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wav':'audio/wav','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.json':'application/json'};
// Pictures and woff2 are already compressed; these shrink two to eight times.
const SQUEEZE=new Set(['.html','.js','.css','.svg','.json','.gltf','.glb','.bin','.wav']);
const MAX_PACKED=32*1024*1024;
const brotli=promisify(brotliCompress),zip=promisify(gzip);
type Coding='br'|'gzip';

const accepts=(header:string|string[]|undefined,coding:Coding)=>String(header??'').split(',').some(part=>{const [name,...rest]=part.trim().split(';');return name.trim()===coding&&!rest.some(p=>/^\s*q=0(\.0*)?\s*$/.test(p));});

/** Serves the built game. Each file is compressed once and kept for the next player. */
export function staticFiles(root:string){
 const packed=new Map<string,{tag:string;body:Promise<Buffer>}>();
 const pack=(file:string,tag:string,coding:Coding)=>{
  const key=`${coding}:${file}`,kept=packed.get(key);if(kept?.tag===tag)return kept.body;
  const body=readFile(file).then(data=>coding==='br'?brotli(data,{params:{[constants.BROTLI_PARAM_QUALITY]:5,[constants.BROTLI_PARAM_SIZE_HINT]:data.length}}):zip(data));
  packed.set(key,{tag,body});body.catch(()=>packed.delete(key));return body;
 };
 return async(req:IncomingMessage,res:ServerResponse)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url??'/','http://localhost').pathname),file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
   if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
   const info=await stat(file);if(!info.isFile()){res.writeHead(404).end();return;}
   const type=extname(file).toLowerCase(),tag=`W/"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
   const squeeze=SQUEEZE.has(type)&&info.size>1024&&info.size<=MAX_PACKED;
   res.setHeader('Content-Type',TYPES[type]??'application/octet-stream');
   res.setHeader('Cache-Control',type==='.html'?'no-store':pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache');
   if(squeeze)res.setHeader('Vary','Accept-Encoding');
   if(type!=='.html'){
    res.setHeader('ETag',tag);
    const known=String(req.headers['if-none-match']??'').split(',').map(t=>t.trim());
    if(known.includes(tag)){res.writeHead(304).end();return;}
   }
   const coding:Coding|undefined=!squeeze?undefined:accepts(req.headers['accept-encoding'],'br')?'br':accepts(req.headers['accept-encoding'],'gzip')?'gzip':undefined;
   if(coding){
    const body=await pack(file,tag,coding);res.setHeader('Content-Encoding',coding);res.setHeader('Content-Length',body.length);
    res.end(req.method==='HEAD'?undefined:body);return;
   }
   res.setHeader('Content-Length',info.size);
   if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{if(res.headersSent)res.destroy();else res.writeHead(404).end('Not found');}
 };
}
