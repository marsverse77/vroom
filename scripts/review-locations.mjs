import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {TRACKS} from '../web/src/content.js';
await mkdir('test-results/locations',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist'],executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto('http://127.0.0.1:4173/');
for(let i=0;i<20;i++){await page.evaluate(i=>{window.vroomQA.select(0,i);return window.vroomQA.start();},i);await page.waitForTimeout(500);for(let moment=0;moment<2;moment++){await page.evaluate(m=>{const q=window.vroomQA,r=q.get().race;q.warp(r.track.moments[m].s-40);q.set({speed:32,jump:0,jumpVelocity:0});q.ready();},moment);await page.waitForTimeout(moment?1000:500);await page.screenshot({path:`test-results/locations/${TRACKS[i].id}-${moment}.png`});}}
await writeFile('test-results/locations/errors.json',JSON.stringify(errors,null,2));await browser.close();if(errors.length)throw new Error(errors.join('\n'));console.log('Rendered both signature passages on all 20 circuits.');
