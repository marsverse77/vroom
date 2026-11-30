import {chromium} from 'playwright';
import {TRACKS} from '../web/src/content.js';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir='test-results/lighting';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],report={physicalAndroid:false,worlds:[],snapshots:[],profiles:[]};
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
await page.goto(process.env.VROOM_URL || 'http://127.0.0.1:4173/');
// Compare each location with the same effects enabled. Auto is allowed to
// turn shading off at low display cadences and is exercised in the profiles below.
await page.evaluate(async()=>{
 const {world}=window.vroomQA.get();
 world.setQuality('high');
 await world.setAO(true);
});
for(let i=0;i<TRACKS.length;i++){
 await page.evaluate(i=>{const q=window.vroomQA;q.select(0,i);return q.start();},i);await page.waitForTimeout(650);
 await page.evaluate(()=>{const q=window.vroomQA;q.warp(180);q.ready();});await page.waitForTimeout(250);
 const d=await page.evaluate(()=>{const w=window.vroomQA.get().world;return {...window.vroomDiagnostics(),cloud:w.atmosphere.clouds.instanceMatrix.array.slice(0,16)}});
 assert.equal(d.graphics.msaa,4);assert.ok(d.graphics.bloom);assert.ok(d.graphics.ssao);assert.ok(d.graphics.chunks<=8);
 if(['canyon','station','city','beach','ice','crystal','galaxy','aurora','pyramid','kelp','geysermoon','paper'].includes(TRACKS[i].id))await page.screenshot({path:`${dir}/${d.track}.png`});
 await page.waitForTimeout(150);assert.notDeepEqual(await page.evaluate(()=>window.vroomQA.get().world.atmosphere.clouds.instanceMatrix.array.slice(0,16)),d.cloud);
 report.worlds.push({track:d.track,lighting:d.graphics.lighting,...d.graphics});
}
// Real ramp launch -> midair photograph over the gap -> safe landing on three viewports.
for(const [width,height] of [[1280,720],[844,390],[390,844]]){
 await page.setViewportSize({width,height});await page.evaluate(()=>{const q=window.vroomQA;q.select(0,5);return q.start();});await page.waitForTimeout(500);
 await page.evaluate(()=>{const q=window.vroomQA,r=q.get().race;q.ready();q.warp(r.track.jumps[1].s-4);q.set({speed:31,padTime:0,lateral:0});});
 await page.locator('.jump-reward.show').waitFor();await page.waitForTimeout(160);
 const result=await page.evaluate(async()=>{const w=window.vroomQA.get().world,points=[];w.player.traverseVisible(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=w.focusPoint.clone().set(x,y,z).applyMatrix4(o.matrixWorld).project(w.camera);points.push({x:(p.x*.5+.5)*innerWidth,y:(.5-p.y*.5)*innerHeight});}});return {carTop:Math.min(...points.map(p=>p.y)),carLeft:Math.min(...points.map(p=>p.x)),carRight:Math.max(...points.map(p=>p.x)),d:window.vroomDiagnostics(),text:document.querySelector('.jump-reward').getBoundingClientRect().toJSON(),photo:document.querySelector('#game')?.classList.contains('photo-moment')};});
 assert.ok(result.d.race.jumpAwards);assert.ok(result.d.graphics.dof);assert.ok(result.text.y>=50&&result.text.bottom<height*.38);assert.ok(result.text.bottom+5<result.carTop,`Jump praise overlaps car at ${width}x${height}: ${result.text.bottom} vs ${result.carTop}`);assert.ok(result.carLeft>=10&&result.carRight<=width-10,`Snapshot cropped car: ${result.carLeft} / ${result.carRight}`);await page.screenshot({path:`${dir}/snapshot-${width}x${height}.png`});
 report.snapshots.push({width,height,textBounds:result.text,ssao:result.d.graphics.ssao,msaa:result.d.graphics.msaa,dof:result.d.graphics.dof});
 await page.waitForTimeout(1800);assert.equal(await page.evaluate(()=>window.vroomQA.get().race.jump),0);
}
await page.setViewportSize({width:1280,height:720});
await page.getByRole('button',{name:'Pause race',exact:true}).click();await page.waitForTimeout(120);assert.ok(await page.evaluate(()=>window.vroomDiagnostics().graphics.dof));const t=await page.evaluate(()=>window.vroomDiagnostics().race.time);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.vroomDiagnostics().race.time),t);await page.screenshot({path:`dir/paused.png`.replace('dir',dir)});await page.getByRole('button',{name:'KEEP VROOMING ➜',exact:true}).click();await page.waitForTimeout(120);assert.equal(await page.evaluate(()=>window.vroomDiagnostics().graphics.dof),false);
for(const [preset,ao] of [['eco',false],['auto',false],['auto',true],['high',true]]){await page.evaluate(async([preset,ao])=>{const q=window.vroomQA,w=q.get().world;w.setQuality(preset);await w.setAO(ao);q.resetSamples();},[preset,ao]);await page.waitForTimeout(6000);const samples=await page.evaluate(()=>window.vroomQA.samples()),times=samples.map(x=>x.frameMs).sort((a,b)=>a-b);report.profiles.push({preset,ao,samples:times.length,meanFrameMs:times.reduce((a,b)=>a+b,0)/times.length,p95:times[Math.floor(times.length*.95)],maxDrawCalls:Math.max(...samples.map(x=>x.drawCalls)),maxTriangles:Math.max(...samples.map(x=>x.triangles)),last:samples.at(-1)});}
// Gentle mode still rewards the jump, without camera flash/freeze or photo DoF.
await page.evaluate(()=>{const q=window.vroomQA;q.get().save.settings.reduced=true;return q.start();});await page.waitForTimeout(500);await page.evaluate(()=>{const q=window.vroomQA,r=q.get().race;q.ready();q.warp(r.track.jumps[0].s-4);q.set({speed:31});});await page.locator('.jump-reward.show').waitFor();assert.equal(await page.locator('.photo-moment').count(),0);assert.equal(await page.evaluate(()=>window.vroomDiagnostics().graphics.dof),false);
report.errors=errors;await writeFile(`${dir}/report.json`,JSON.stringify(report,null,2));await browser.close();assert.deepEqual(errors,[]);console.log(TRACKS.length+' lighting worlds, moving sky, MSAA + SSAO + bloom, pause focus, jump photos, gentle mode and effects profiles passed.');
