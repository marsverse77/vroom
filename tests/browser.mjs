import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { CARS, TRACKS } from '../web/src/content.js';
const out=new URL('../test-results/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=metal","--enable-webgl","--ignore-gpu-blocklist"],...(process.platform==='darwin'?{executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}:{})});
const errors=[],report={machine:process.platform,physicalAndroid:false,viewports:[],profiles:[],tracks:[]};
const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1});
const page=await context.newPage();page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url());});page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text());}});
await page.goto(process.env.VROOM_URL||'http://127.0.0.1:5173/');
async function shot(name){await page.screenshot({path:new URL(`${name}.png`,out).pathname});}
async function visibleControls(){return page.locator('button').evaluateAll(bs=>bs.filter(b=>b.offsetWidth&&b.offsetHeight&&getComputedStyle(b).visibility!=='hidden').map(b=>{const r=b.getBoundingClientRect();return {text:b.getAttribute('aria-label')||b.textContent.trim(),x:r.x,y:r.y,w:r.width,h:r.height,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollable:!!b.closest('.carousel,.track-browser') && b.dataset.action !== 'race'};}).filter(b=>!b.inside&&!b.scrollable));}
for(const [w,h] of [[1280,800],[1024,600],[844,390],[390,844],[800,1280]]){
 await page.setViewportSize({width:w,height:h});await page.reload();await page.getByRole('button',{name:'GO! Let’s play',exact:true}).waitFor();await shot(`home-${w}x${h}`);assert.deepEqual(await visibleControls(),[],`Home clipping ${w}x${h}`);
 await page.getByRole('button',{name:'GO! Let’s play',exact:true}).click();
 const startingBuddy = await page.locator('.driver-plate h2').innerText();
 await page.getByRole('button',{name:'Next buddy'}).click();
 assert.notEqual(await page.locator('.driver-plate h2').innerText(),startingBuddy);
 await page.getByRole('button',{name:'Previous buddy'}).click();
 assert.equal(await page.locator('.driver-plate h2').innerText(),startingBuddy);
 await page.waitForTimeout(300);await shot(`garage-${w}x${h}`);assert.deepEqual(await visibleControls(),[],`Garage clipping ${w}x${h}`);
 await page.getByRole('button',{name:'Pick paint',exact:true}).click();await page.getByRole('button',{name:'Ocean blue',exact:true}).click();assert.deepEqual(await visibleControls(),[],`Paint clipping ${w}x${h}`);await shot(`paint-${w}x${h}`);
 await page.getByRole('button',{name:'Pick a world',exact:true}).click();assert.equal(await page.locator('.track-card').count(),50);assert.deepEqual(await visibleControls(),[],`Tracks clipping ${w}x${h}`);await shot(`tracks-${w}x${h}`);
 await page.getByRole('button',{name:/start race/i}).click();await page.getByRole('button',{name:'Pause race',exact:true}).waitFor();await page.waitForTimeout(4000);await shot(`race-${w}x${h}`);assert.deepEqual(await visibleControls(),[],`Race clipping ${w}x${h}`);
 await page.getByRole('button',{name:'Pause race',exact:true}).click();await shot(`pause-${w}x${h}`);assert.deepEqual(await visibleControls(),[],`Pause clipping ${w}x${h}`);const t=await page.evaluate(()=>window.vroomDiagnostics().race.time);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.vroomDiagnostics().race.time),t);await page.getByRole('button',{name:'KEEP VROOMING ➜',exact:true}).click();
 await page.evaluate(()=>window.vroomQA.finish());await page.locator('.finish-stage .finish-place').waitFor();
 const result=await page.evaluate(()=>window.vroomDiagnostics().race);
 assert.equal(result.lap,3);
 assert.equal(result.finished,true);
 assert.equal(parseInt(await page.locator('.finish-place strong').innerText(),10),result.rank);
 assert.equal(await page.locator('.finish-title h1').innerText(),result.rank===1?'VICTORY!':'FINISH!');
 await shot(`victory-${w}x${h}`);assert.deepEqual(await visibleControls(),[],`Victory clipping ${w}x${h}`);report.viewports.push({width:w,height:h,flow:'home → garage → paint → tracks → race → pause → resume → victory',passed:true});
}
await page.setViewportSize({width:1280,height:800});
assert.equal(TRACKS.length,50);
for(const [index,theme] of TRACKS.entries()){
 const car=index%CARS.length, lap=1+index%3;
 await page.evaluate(async({car,index,lap})=>{
   const qa=window.vroomQA;
   qa.select(car,index);
   await qa.start();
   const race=qa.get().race;
   qa.ready();
   qa.warp(race.track.length*(lap-1+.48));
   qa.set({speed:38});
 },{car,index,lap});
 await page.waitForTimeout(350);
 await shot(`circuit-${String(index+1).padStart(2,'0')}`);
 const d=await page.evaluate(()=>window.vroomDiagnostics());
 assert.equal(d.screen,'race');
 assert.equal(d.track,theme.id);
 assert.equal(d.race.lap,lap);
 assert.equal(await page.locator('#lap').innerText(),`LAP ${lap} / 3`);
 assert.ok(d.graphics.chunks>0 && d.graphics.chunks<=8);
 assert.ok(d.graphics.drawCalls>0 && d.graphics.triangles>0);
 report.tracks.push({index,track:d.track,lap,drawCalls:d.graphics.drawCalls,triangles:d.graphics.triangles,chunks:d.graphics.chunks});
}
await page.evaluate(()=>{window.vroomQA.select(0,5);return window.vroomQA.start();});await page.waitForTimeout(3700);
report.renderer=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable';});
for(const preset of ['eco','auto','high']){await page.evaluate(p=>{const q=window.vroomQA;q.get().world.setQuality(p);q.resetSamples();},preset);await page.waitForTimeout(6500);const s=await page.evaluate(()=>window.vroomQA.samples());const ms=s.map(x=>x.frameMs).sort((a,b)=>a-b);report.profiles.push({preset,samples:s.length,meanFrameMs:ms.reduce((a,b)=>a+b,0)/ms.length,p95FrameMs:ms[Math.floor(ms.length*.95)],maxDrawCalls:Math.max(...s.map(x=>x.drawCalls)),maxTriangles:Math.max(...s.map(x=>x.triangles)),last:s.at(-1)});}
await page.evaluate(()=>window.vroomQA.get().world.setAO(true));await page.waitForTimeout(1500);assert.equal(await page.evaluate(()=>window.vroomDiagnostics().graphics.ssao),true);await shot('optional-ssao');
// Emulated touch and high-density rendering exercise the real pixel-ratio caps.
// This remains desktop Chrome; it is not a physical Android benchmark.
await context.close();
const dense=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true}),touch=await dense.newPage();
touch.on('pageerror',e=>errors.push(e.message));touch.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await touch.goto(process.env.VROOM_URL||'http://127.0.0.1:5173/');await touch.evaluate(()=>{window.vroomQA.select(0,5);return window.vroomQA.start();});await touch.waitForTimeout(1200);await touch.evaluate(()=>{window.vroomQA.ready();window.vroomQA.warp(60);window.vroomQA.set({speed:31});});
const left=await touch.getByRole('button',{name:'Steer left',exact:true}).boundingBox(),boost=await touch.getByRole('button',{name:'Hold boost',exact:true}).boundingBox(),cdp=await dense.newCDPSession(touch);
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:left.x+left.width/2,y:left.y+left.height/2,id:1},{x:boost.x+boost.width/2,y:boost.y+boost.height/2,id:2}]});await touch.waitForTimeout(600);
assert.ok(await touch.evaluate(()=>window.vroomDiagnostics().race.lateral>.5));assert.ok(await touch.evaluate(()=>window.vroomQA.get().race.boosting));
const right=await touch.getByRole('button',{name:'Steer right',exact:true}).boundingBox();
const rightGrip={x:right.x+right.width*.7,y:right.y+right.height/2,id:1};
const boostFinger={x:boost.x+boost.width/2,y:boost.y+boost.height/2,id:2};
await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[rightGrip,boostFinger]});
await touch.waitForTimeout(250);
assert.ok(await touch.evaluate(()=>window.vroomQA.get().race.lateralSpeed< -1),'A continuous drag must steer across the wheel center');
assert.ok(await touch.evaluate(()=>window.vroomQA.get().race.boosting),'Boost should continue during a steering drag');
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(150);
assert.equal(await touch.evaluate(()=>window.vroomQA.get().race.boosting),false);
assert.equal(await touch.locator('.wheel-art').evaluate(el=>el.style.transform),'rotate(0deg)');
const kph=await touch.locator('#speed').innerText();
assert.ok(Number(kph)>0);
assert.equal(await touch.locator('.dial-hand').evaluate(el=>el.style.transform.slice(0,7)), 'rotate(');
report.emulatedTouch={simultaneousSteeringAndBoost:true,steeringDrag:true,releasesCleanly:true};report.highDensity=[];
for(const preset of ['eco','auto','high']){await touch.evaluate(p=>{window.vroomQA.get().world.setQuality(p);window.vroomQA.resetSamples();},preset);await touch.waitForTimeout(6500);const samples=await touch.evaluate(()=>window.vroomQA.samples()),ms=samples.map(x=>x.frameMs).sort((a,b)=>a-b);report.highDensity.push({preset,cssViewport:'844x390',emulatedDeviceScaleFactor:3,samples:samples.length,meanFrameMs:ms.reduce((a,b)=>a+b,0)/ms.length,p95FrameMs:ms[Math.floor(ms.length*.95)],maxDrawCalls:Math.max(...samples.map(x=>x.drawCalls)),maxTriangles:Math.max(...samples.map(x=>x.triangles)),pixelRatio:samples.at(-1).pixelRatio});}
await touch.screenshot({path:new URL('race-touch-high-density.png',out).pathname});await dense.close();
report.errors=errors;await writeFile(new URL('browser-report.json',out),JSON.stringify(report,null,2));await browser.close();assert.deepEqual(errors,[]);console.log(JSON.stringify(report,null,2));
