import {createServer,get,type IncomingMessage,type Server} from 'node:http';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {brotliDecompressSync,gunzipSync} from 'node:zlib';
import type {AddressInfo} from 'node:net';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {staticFiles} from '../server/static';

let root='',server:Server;const model=Buffer.alloc(50000,'stupa');
const fetchFile=(path:string,headers:Record<string,string>={})=>new Promise<{res:IncomingMessage;body:Buffer}>((done,fail)=>get({port:(server.address() as AddressInfo).port,path,headers},res=>{const parts:Buffer[]=[];res.on('data',c=>parts.push(c));res.on('end',()=>done({res,body:Buffer.concat(parts)}));}).on('error',fail));
beforeAll(async()=>{
 root=await mkdtemp(join(tmpdir(),'lanka-static-'));await mkdir(join(root,'assets'));
 await writeFile(join(root,'index.html'),'<h1>Lanka</h1>');await writeFile(join(root,'army.bin'),model);await writeFile(join(root,'map.webp'),model);await writeFile(join(root,'assets','game.js'),'/*'+'x'.repeat(4000)+'*/');
 server=createServer((req,res)=>void staticFiles(root)(req,res));await new Promise<void>(r=>server.listen(0,'127.0.0.1',()=>r()));
});
afterAll(async()=>{server.close();await rm(root,{recursive:true,force:true});});

describe('serving the game files',()=>{
 it('sends models compressed to browsers that accept it',async()=>{
  const br=await fetchFile('/army.bin',{'accept-encoding':'gzip, deflate, br'});
  expect(br.res.headers['content-encoding']).toBe('br');expect(br.body.length).toBeLessThan(model.length/4);expect(brotliDecompressSync(br.body).equals(model)).toBe(true);expect(Number(br.res.headers['content-length'])).toBe(br.body.length);
  const gz=await fetchFile('/army.bin',{'accept-encoding':'br;q=0, gzip'});expect(gz.res.headers['content-encoding']).toBe('gzip');expect(gunzipSync(gz.body).equals(model)).toBe(true);
  const plain=await fetchFile('/army.bin');expect(plain.res.headers['content-encoding']).toBeUndefined();expect(plain.body.equals(model)).toBe(true);
 });
 it('leaves pictures alone',async()=>{const {res,body}=await fetchFile('/map.webp',{'accept-encoding':'br'});expect(res.headers['content-encoding']).toBeUndefined();expect(res.headers['content-type']).toBe('image/webp');expect(body.equals(model)).toBe(true);});
 it('answers a returning visitor without sending the file again',async()=>{
  const first=await fetchFile('/army.bin'),tag=String(first.res.headers.etag);const again=await fetchFile('/army.bin',{'if-none-match':tag});
  expect(again.res.statusCode).toBe(304);expect(again.body.length).toBe(0);
  await writeFile(join(root,'army.bin'),Buffer.concat([model,Buffer.from('!')]));const changed=await fetchFile('/army.bin',{'if-none-match':tag});expect(changed.res.statusCode).toBe(200);await writeFile(join(root,'army.bin'),model);
 });
 it('keeps hashed files for good and never stores the page',async()=>{expect((await fetchFile('/assets/game.js')).res.headers['cache-control']).toContain('immutable');expect((await fetchFile('/')).res.headers['cache-control']).toBe('no-store');});
 it('refuses paths outside the game folder',async()=>{expect((await fetchFile('/%2e%2e%2fsecret.txt')).res.statusCode).toBeGreaterThanOrEqual(403);expect((await fetchFile('/missing.js')).res.statusCode).toBe(404);});
});
