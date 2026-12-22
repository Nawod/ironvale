import {spawn} from 'node:child_process';
import {mkdir,writeFile,readdir,stat} from 'node:fs/promises';
import {chromium} from '@playwright/test';

const tribesOnly=process.argv.includes('--tribes');
// --only=<pattern> renders matching files and leaves the manifest untouched.
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7)??'';
const port=5193,out=tribesOnly?'public/art/tribes':'public/art/portraits',preview=process.argv.includes('--preview'),historicalOnly=process.argv.includes('--historical'),lankaOnly=process.argv.includes('--lanka');
if(lankaOnly&&historicalOnly)throw new Error('Choose either --lanka or --historical for one portrait batch.');
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{windowsHide:true,stdio:'pipe'});let startup='';server.stderr.on('data',data=>startup+=data);let browser;
try{
 let ready=false;for(let i=0;i<60;i++){if(server.exitCode!==null)throw new Error(`Portrait server exited: ${startup}`);try{ready=(await fetch(`http://127.0.0.1:${port}/scripts/portrait-bake.html`)).ok;}catch{}if(ready)break;await new Promise(resolve=>setTimeout(resolve,200));}if(!ready)throw new Error('Portrait workshop did not start.');
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--use-gl=angle',`--use-angle=${process.platform==='win32'?'d3d11':'default'}`,'--enable-webgl','--ignore-gpu-blocklist']});const page=await browser.newPage({viewport:{width:256,height:256}}),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 let count=0;const outputs:string[]=[];
 await page.exposeFunction('savePortrait',async(name:string,data:string)=>{if(!/^[a-zA-Z0-9-]+\.webp$/.test(name)||lankaOnly&&!name.startsWith('lanka-')||!data.startsWith('data:image/webp;base64,'))throw new Error('Unexpected portrait output.');await writeFile(`${out}/${name}`,Buffer.from(data.split(',')[1],'base64'));outputs.push(name);if(++count%64===0)console.log(`Rendered ${count} portraits`);});
 await page.goto(`http://127.0.0.1:${port}/scripts/portrait-bake.html`);const result=await page.evaluate(async({preview,historicalOnly,lankaOnly,tribesOnly,only})=>{const baker=await import('/src/render/portrait-baker.ts' as string);return baker.bakeCommandPortraits((window as any).savePortrait,preview,historicalOnly,lankaOnly,tribesOnly,only);},{preview,historicalOnly,lankaOnly,tribesOnly,only});
 if(errors.length)throw new Error(errors.join('\n'));let bytes=0;for(const file of await readdir(out))if(file.endsWith('.webp')&&(!lankaOnly||file.startsWith('lanka-')))bytes+=(await stat(`${out}/${file}`)).size;
 const report={tribesOnly,...result,preview,historicalOnly,lankaOnly,bytes,source:'Kingdom Lanka game model providers; generated locally',...(tribesOnly?{files:outputs,attribution:[
 {units:['villager','scout','cavalry','heavyCavalry','crossbowman','spearman','pikeman','archer','swordsman','champion','warElephant'],authors:'Kingdom Lanka contributors',changes:'Original articulated figures, tribal attire and mounts based on the supplied Yakka concept sheets.'}
 ]}:lankaOnly?{files:outputs,license:'CC-BY-SA-3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',attribution:[{authors:'Wildfire Games and 0 A.D. art contributors',url:'https://www.wildfiregames.com/',source:'../../models/lanka/manifest.json',changes:'Local WebP portraits rendered from derived native regional tunics, heads, equipment and Asian elephant pose banks.'},{authors:'Kingdom Lanka project contributors',changes:'Original Lanka equipment, headwear, cannon and legendary winged craft; original city architecture overlays and underlying functional buildings.'}],notes:'Game-art interpretations, not faithful historical reconstruction. Native artwork source notices are retained in public/models/lanka. Composite faction portraits are distributed under CC BY-SA 3.0.'}:{}),generatedAt:new Date().toISOString()};
 if(!only)await writeFile(`${out}/${lankaOnly?'lanka-manifest':historicalOnly?'historical-manifest':'manifest'}.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,...lankaOnly||tribesOnly?{files:`${outputs.length} entries`}:{}}));
}finally{await browser?.close();server.kill();}
