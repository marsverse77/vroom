import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Run against a production preview. Each repetition launches a fresh Chrome
// process and follows the touch menu through the first five seconds of driving.
const url=process.env.VROOM_URL||'http://127.0.0.1:4173';
const track=Number(process.env.VROOM_TRACK||5);
const count=Number(process.env.VROOM_RUNS||3);
const runs=[];
const quantile=(sorted,q)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*q))];

for(let i=0;i<count;i++){
 const browser=await chromium.launch({
  channel:'chrome', headless:true,
  ...(process.platform==='darwin'?{args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist']}:{})
 });
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);
  await page.locator('.go-button').tap();
  await page.locator('.garage-footer [data-action=paint]').tap();
  await page.locator('.garage-footer [data-action=tracks]').tap();
  await page.locator(`[data-action=track][data-index="${track}"]`).tap();
  await page.waitForTimeout(250);
  await page.evaluate(()=>{
   document.addEventListener('click',function begin(event){
    if(!event.target.closest('[data-action=race]'))return;
    document.removeEventListener('click',begin,true);
    const start=performance.now();
    const result={loading:[],countdown:[],driving:[],firstRaceFrame:null,firstMovingFrame:null};
    window.startTiming=result;
    let last=start;
    const frame=()=>{
     const now=performance.now();
     const elapsed=now-start;
     const inRace=document.querySelector('#game').dataset.screen==='race';
     const moving=inRace&&Number(document.querySelector('#speed')?.textContent)>0;
     const phase=moving?'driving':inRace?'countdown':'loading';
     result[phase].push(now-last);
     last=now;
     if(inRace&&result.firstRaceFrame===null)result.firstRaceFrame=elapsed;
     if(moving&&result.firstMovingFrame===null)result.firstMovingFrame=elapsed;
     if(result.firstMovingFrame!==null&&elapsed-result.firstMovingFrame>=5000){
      const diagnostics=window.vroomDiagnostics();
      result.graphics=diagnostics.graphics;
      result.track=diagnostics.track;
      result.metres=diagnostics.race.s;
      result.done=true;
     }else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
   },true);
  });
  await page.locator('[data-action=race]').tap();
  await page.waitForFunction(()=>window.startTiming?.done,null,{timeout:120000});
  const timing=await page.evaluate(()=>window.startTiming);
  assert.deepEqual(errors,[]);
  assert.ok(timing.metres>0);
  const result={track:timing.track,firstRaceFrameMs:Math.round(timing.firstRaceFrame),
   firstMovingFrameMs:Math.round(timing.firstMovingFrame),graphics:timing.graphics,intervals:{}};
  for(const phase of ['loading','countdown','driving']){
   const values=timing[phase].sort((a,b)=>a-b);
   result.intervals[phase]={frames:values.length,p50:quantile(values,.50),p95:quantile(values,.95),
    max:values.at(-1),over50Ms:values.filter(ms=>ms>50).length};
  }
  runs.push(result);
  console.log(JSON.stringify(result));
 }finally{await browser.close();}
}
await mkdir('test-results',{recursive:true});
await writeFile('test-results/startup-profile.json',JSON.stringify(runs,null,2));
