// node scripts/check-hud.mjs <folder> [desktop|phone|landscape]  one device takes about 50 s; run others at once with another PORT.
// Photographs the menu, match setup and HUD
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
const folder=process.argv[2]??'test-results/hud',sizes={desktop:[1440,900],phone:[390,844],landscape:[844,390]},wanted=(process.argv[3]??'desktop').split(','),port=+(process.env.PORT??5194);
await mkdir(folder,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const errors=[];
 for(const name of wanted){
  const [width,height]=sizes[name],page=await browser.newPage({viewport:{width,height},hasTouch:name!=='desktop'}),compact=width<=1100;
  page.on('pageerror',e=>errors.push(name+': '+e.message));
  const shot=async label=>{await page.waitForTimeout(500);await page.screenshot({path:`${folder}/${name}-${label}.jpg`,type:'jpeg',quality:86});};
  await page.goto(`http://127.0.0.1:${port}/`);await page.getByText('Match setup').waitFor({timeout:40000});
  await page.waitForTimeout(900);await shot('menu');await page.getByText('Match setup').click();await shot('setup');
  await page.getByLabel('Map seed',{exact:true}).fill('hud');await page.getByLabel('Close match setup').click();
  await page.getByRole('button',{name:'Begin your reign'}).click();
  await page.locator('canvas[data-model-detail=ready]').waitFor({timeout:45000});
  await page.locator('.quick-tools button').first().click();await page.waitForTimeout(700);
  if(compact)await page.getByRole('button',{name:'Open commands',exact:true}).click();
  await page.getByRole('tab',{name:'Build',exact:true}).click();await shot('build');
  if(compact)await page.getByRole('button',{name:'Close commands',exact:true}).click();
  await page.getByRole('button',{name:'Town center'}).click();await page.waitForTimeout(500);
  if(compact)await page.getByRole('button',{name:'Open commands',exact:true}).click();
  for(let i=0;i<3;i++)await page.getByRole('button',{name:'Recruit Villager'}).or(page.locator('[data-guide=villager]')).first().click();
  await shot('train');
  if(compact){await page.getByRole('button',{name:'Close commands',exact:true}).click();await page.getByRole('button',{name:'Show minimap',exact:true}).click();await shot('map');}
  if(compact)await page.getByRole('button',{name:'Hide minimap',exact:true}).click();
  await page.getByRole('button',{name:'Pause match'}).click();await shot('pause');
  await page.getByRole('button',{name:'Main menu'}).click();await page.getByRole('button',{name:'Play with friends'}).click();await shot('online');
  await page.close();
 }
 console.log(errors.length?errors.slice(0,8).join('\n'):'no page errors');
}finally{await browser?.close();await server.close();}
