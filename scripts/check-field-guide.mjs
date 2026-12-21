import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:5186,strictPort:true}});
await server.listen();
let browser;
try{
 await mkdir('docs/field-guide',{recursive:true});
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 for(const [device,width,height] of [['desktop',1360,810],['phone',390,844],['landscape',844,390]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:device!=='desktop'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto('http://127.0.0.1:5186/');
  await page.getByRole('button',{name:'How to play',exact:true}).click();
  await page.waitForSelector('.field-guide');
  await page.waitForSelector('canvas[data-model-detail=ready]',{timeout:45000});
  const screenshot=name=>page.screenshot({path:'docs/field-guide/'+device+'-'+name+'.jpg',quality:90});
  await screenshot('start');
  for(let i=0;i<65;i++){
   await page.waitForTimeout(295);
   const text=await page.locator('.field-guide').innerText();
   console.log(device,i,text.replaceAll('\n',' '));
   if(text.includes('Your reign begins')){await screenshot('complete');console.log(device,'PASS');break;}
   if(text.includes('under construction')||text.includes('Training ')){
    await page.waitForTimeout(2600);
    continue;
   }
   const node=page.locator('.guide-marker:visible,.guide-focus:visible').first();
   if(i===3||text.includes('Choose House'))await screenshot('action');
   try{if(device==='desktop')await node.click({timeout:3000});else await node.tap({timeout:3000});}
   catch(e){await screenshot('error');throw e;}
  }
  await page.getByRole('button',{name:'Finish guide'}).click({timeout:3000});
  if(errors.length)throw Error(errors.join('\n'));
  await page.close();
 }
}finally{await browser?.close();await server.close()}
