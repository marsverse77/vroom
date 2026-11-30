import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {CARS} from '../web/src/content.js';
await mkdir('web/public/cars',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist'],executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const page=await browser.newPage({viewport:{width:1280,height:800}});await page.goto(process.env.VROOM_URL || 'http://127.0.0.1:4173/');await page.getByRole('button',{name:'GO! Let’s play',exact:true}).click();await page.waitForTimeout(3500);
for(let i=0;i<CARS.length;i++){const data=await page.evaluate(i=>window.vroomQA.screenshotCar(i),i);await writeFile('web/public/cars/'+CARS[i].id+'.webp',Buffer.from(data.split(',')[1],'base64'));}
await browser.close();console.log('Rendered 20 garage thumbnails from the actual game meshes.');
