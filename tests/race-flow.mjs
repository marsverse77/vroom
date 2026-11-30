import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('test-results/action',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,
 ...(process.platform==='darwin'?{args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist']}:{})
});
const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.goto(process.env.VROOM_URL||'http://127.0.0.1:4173/');await page.waitForTimeout(600);await page.screenshot({path:'test-results/action/home.png'});
await page.evaluate(()=>{window.vroomQA.select(0,5);return window.vroomQA.start();});await page.waitForTimeout(500);await page.evaluate(()=>{const q=window.vroomQA,r=q.get().race;q.ready();q.warp(60);r.buddies.fill(-200);r.buddies[0]=60.4;r.buddyLanes[0]=2.16;r.buddySpeeds.fill(38);q.set({time:8,speed:38,lateral:0,lateralSpeed:8});});await page.waitForTimeout(180);assert.ok((await page.evaluate(()=>window.vroomDiagnostics().race.impacts))>0);await page.screenshot({path:'test-results/action/car-bump.png'});
await page.evaluate(()=>{const q=window.vroomQA,r=q.get().race,o=r.track.obstacles[0];q.warp(o.s-1);r.buddies.fill(-300);q.set({speed:31,lateral:o.lane});});await page.waitForTimeout(180);assert.equal(await page.evaluate(()=>window.vroomQA.get().race.hitObstacles.size),1);await page.screenshot({path:'test-results/action/tire-pop.png'});
await page.evaluate(()=>{const q=window.vroomQA,r=q.get().race;q.warp(r.track.pads[0].s-22);q.set({speed:31,lateral:r.track.pads[0].lane});});await page.waitForTimeout(200);await page.screenshot({path:'test-results/action/coastal-boost-pad.png'});await page.keyboard.down(' ');await page.waitForTimeout(650);await page.screenshot({path:'test-results/action/nitro.png'});await page.keyboard.up(' ');
await page.evaluate(()=>{const q=window.vroomQA,r=q.get().race;q.warp(r.track.jumps[1].s-4);q.set({speed:31,jump:0,jumpVelocity:0,padTime:0,lateral:0});});await page.keyboard.down('s');await page.locator('.jump-reward.show').waitFor();await page.screenshot({path:'test-results/action/jump-reward.png'});assert.ok(await page.evaluate(()=>window.vroomDiagnostics().race.jumpAwards>0));await page.keyboard.up('s');await page.waitForTimeout(1500);assert.equal(await page.evaluate(()=>window.vroomQA.get().race.jump),0);
// Drive the complete race in wall-clock time from a fresh start.
await page.evaluate(()=>window.vroomQA.start());
const started=Date.now();
const distance=await page.evaluate(()=>window.vroomQA.get().race.totalDistance);
const laps=new Set();
let jumps=0,impacts=0;
while(Date.now()-started<(distance/20+20)*1000){
 await page.waitForTimeout(1000);
 const d=await page.evaluate(()=>window.vroomDiagnostics());
 if(d.screen==='race')laps.add(d.race.lap);
 jumps=Math.max(jumps,d.race?.jumpAwards||0);
 impacts=Math.max(impacts,d.race?.impacts||0);
 if(d.screen==='victory')break;
}
const d=await page.evaluate(()=>window.vroomDiagnostics());
assert.equal(d.screen,'victory');assert.ok(d.race.finished);assert.deepEqual([...laps],[1,2,3]);assert.ok(jumps>=9);
await page.screenshot({path:'test-results/action/natural-finish.png'});
await page.getByRole('button',{name:'Go home',exact:true}).click();
assert.equal(await page.evaluate(()=>window.vroomDiagnostics().screen),'home');
await writeFile('test-results/action/report.json',JSON.stringify({fullRaceWallSeconds:(Date.now()-started)/1000,laps:[...laps],jumpAwards:jumps,impacts,final:d,errors},null,2));
await browser.close();assert.deepEqual(errors,[]);console.log('Contact, debris, boost, jump photos, spin landing and natural three-lap finish passed.');
