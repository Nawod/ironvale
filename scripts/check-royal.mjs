import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const folder='docs/royal-ui';await mkdir(folder,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5198,strictPort:true}});await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.error(e));
 await page.goto('http://127.0.0.1:5198/');
 const sizes=[['desktop',1440,900],['phone',390,844],['wide',844,390],['tablet',768,1024]];
 const shot=async name=>{await page.waitForTimeout(330);await page.screenshot({path:folder+'/'+name+'.jpg',quality:92,animations:'disabled'})};
 for(const [name,width,height] of sizes){
  await page.setViewportSize({width,height});await page.locator('.seal-home').waitFor();await page.evaluate(()=>document.fonts.ready);
  await shot(name+'-menu');
  console.log(name,await page.locator('.seal-home').evaluate(e=>[e.clientHeight,e.scrollHeight]));
 }
 await page.setViewportSize({width:1440,height:900});await page.locator('.configure').click();await shot('setup');
 await page.getByLabel('Map seed',{exact:true}).fill('Royal court');
 await page.locator('.solo').click();await page.waitForSelector('canvas[data-model-detail=ready]',{timeout:60000});
 await shot('desktop-map');
 for(const [name,width,height] of sizes){
  await page.setViewportSize({width,height});await page.waitForTimeout(170);
  await page.getByRole('button',{name:'Idle villagers'}).click();
  const open=page.getByRole('button',{name:'Open commands'});if(await open.count())await open.click();
  await page.getByRole('tab',{name:'Build',exact:true}).click();await shot(name+'-build');
  if(name==='desktop'){
   const room=await page.locator('.building-buttons').evaluate(el=>{
    const rows=[...new Set([...el.children].map(c=>c.getBoundingClientRect().bottom))];
    return el.parentElement.getBoundingClientRect().bottom-rows[1];
   });
   if(room<0)throw Error('Second row clipped by '+(-room)+'px');
  }
  if(width<=1100)await page.getByRole('button',{name:'Close commands',exact:true}).click();
 }
}finally{await browser?.close();await server.close()}
