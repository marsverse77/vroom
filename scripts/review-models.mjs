import { chromium } from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {CARS} from '../web/src/content.js';
await mkdir('test-results/models',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist'],executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const page=await browser.newPage({viewport:{width:1280,height:800}});await page.goto('http://127.0.0.1:4173/');await page.getByRole('button',{name:'GO! Let’s play',exact:true}).click();await page.waitForTimeout(800);
for(let i=0;i<20;i++)for(const view of ['front','side','rear','top']){
 const data=await page.evaluate(({i,view})=>{window.vroomQA.screenshotCar(i);const w=window.vroomQA.get().world;w.player.rotation.set(0,0,0);w.scene.background=null;w.renderer.setClearColor('#e7f1f1');w.garageObjects.forEach(o=>o.visible=false);w.camera.fov=20;w.camera.aspect=4/3;w.camera.up.set(0,1,0);if(view==='front')w.camera.position.set(0,1.25,16);if(view==='rear')w.camera.position.set(0,1.25,-16);if(view==='side')w.camera.position.set(16,1.25,0);if(view==='top'){w.camera.position.set(0,17,.001);w.camera.up.set(0,0,-1);}w.camera.lookAt(0,1.25,0);w.camera.updateProjectionMatrix();w.renderer.setPixelRatio(1);w.renderer.setSize(400,300,false);w.renderer.render(w.scene,w.camera);return w.canvas.toDataURL('image/webp',.9);},{i,view});
 await writeFile(`test-results/models/${CARS[i].id}-${view}.webp`,Buffer.from(data.split(',')[1],'base64'));
}
await browser.close();console.log('Saved front, side, rear, and top geometry checks for 20 models.');
