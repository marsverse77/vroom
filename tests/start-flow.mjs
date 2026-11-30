import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Exercise the shipped UI using touch coordinates. Locator.click() can silently
// scroll a clipped action into view, masking a missing Start Race button.
async function touchPoint(locator) {
  await locator.waitFor({state:'visible'});
  const target = await locator.evaluate(button => {
    const {left, top, right, bottom, width, height} = button.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    const visible = left >= -1 && top >= -1 && right <= innerWidth+1 && bottom <= innerHeight+1;
    const inset = Math.min(8, width / 4, height / 4);
    const tappable = [[x,y], [left+inset,y], [right-inset,y], [x,top+inset], [x,bottom-inset]]
      .every(([px,py]) => button.contains(document.elementFromPoint(px,py)));
    return {x,y,visible,tappable,label:button.getAttribute('aria-label') || button.innerText,
      bounds:[left,top,right,bottom].map(Math.round),viewport:[innerWidth,innerHeight]};
  });
  assert.ok(target.visible && target.tappable, `Unreachable control ${JSON.stringify(target)}`);
  return target;
}

async function tap(page,locator) {
  const {x,y} = await touchPoint(locator);
  await page.touchscreen.tap(x,y);
}

const runs = [
  {width:640,height:360,track:49,id:'paper'},
  {width:390,height:844,track:49,id:'paper'},
  {width:320,height:568,track:1,id:'canyon'},
  {width:960,height:540,track:0,id:'meadow'},
];
const out = new URL('../test-results/start-flow/',import.meta.url);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({
  headless:true,
  args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist'],
  ...(process.platform==='darwin'?{executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}:{}),
});
const report=[],errors=[];
try {
  for(const {width,height,track,id} of runs) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
    await page.goto(process.env.VROOM_URL || 'http://127.0.0.1:5173/');
    await tap(page,page.locator('.go-button'));
    await tap(page,page.locator('[data-action="car"][data-index="1"]'));
    await tap(page,page.locator('.garage-footer [data-action="paint"]'));
    await tap(page,page.getByRole('button',{name:'Ocean blue',exact:true}));
    await tap(page,page.locator('.garage-footer [data-action="tracks"]'));

    assert.equal(await page.locator('.track-card').count(),50);
    const start=page.locator('[data-action="race"]');
    await touchPoint(start);
    const list=page.locator('.track-browser');
    // Scroll only the map list. The race button must already be reachable.
    if(track===49) await list.evaluate(el=>el.scrollTop=el.scrollHeight);
    await touchPoint(start);
    const scrollBefore=await list.evaluate(el=>el.scrollTop);
    if(track===49) assert.ok(scrollBefore>0,'Last map should exercise a scrolled list');
    const selection=track===49?[49,48,49]:[track];
    for(const index of selection) {
      const card=page.locator(`[data-action="track"][data-index="${index}"]`);
      await tap(page,card);
      await page.waitForFunction(i=>document.querySelector(`[data-action="track"][data-index="${i}"]`)?.getAttribute('aria-pressed')==='true',index);
      assert.equal(await list.evaluate(el=>el.scrollTop),scrollBefore,`Selecting map ${index} moved the list`);
      await touchPoint(card);
      await touchPoint(start);
    }
    assert.match(await start.innerText(),/start\s+race/i);
    await touchPoint(start);
    await page.screenshot({path:new URL(`selected-${width}x${height}.png`,out).pathname});
    await tap(page,start);
    await page.waitForFunction(()=>window.vroomDiagnostics().screen==='race' && window.vroomDiagnostics().countdown>0);
    const race=await page.evaluate(()=>window.vroomDiagnostics());
    assert.equal(race.track,id);
    assert.equal(race.car,'pip');
    assert.equal(await page.locator('#lap').innerText(),'LAP 1 / 3');
    await page.waitForFunction(()=>{const d=window.vroomDiagnostics();return d.screen==='race' && !d.paused && d.countdown<=0 && d.race.s>15 && d.race.speed>0;});
    await touchPoint(page.getByRole('button',{name:'Pause race',exact:true}));
    report.push({width,height,track:id,scrollBefore,startVisible:true,countdown:true,drove:true});
    await page.close();
  }
  // Exercise Home's direct route and a canceled first load on a slow device.
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(process.env.VROOM_URL || 'http://127.0.0.1:5173/');
  const worlds=page.getByRole('button',{name:'50 ADVENTURES',exact:true});
  await tap(page,worlds);
  await page.keyboard.press('Escape');
  await tap(page,worlds);
  const start=page.locator('[data-action="race"]');
  const list=page.locator('.track-browser');
  const offset=await list.evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop;});
  assert.ok(offset>0);
  const paper=page.locator('[data-action="track"][data-index="49"]');
  await tap(page,paper);
  let finishLoad;
  const gate=new Promise(resolve=>{finishLoad=resolve;});
  await page.route('**/cars/rivals.glb',async route=>{await gate;await route.continue();});
  const fetching=page.waitForRequest('**/cars/rivals.glb');
  try {
    await tap(page,start);
    await fetching;
    await tap(page,page.locator('.loading [data-action="tracks"]'));
    await touchPoint(start);
    assert.equal(await list.evaluate(el=>el.scrollTop),offset,'Canceling the load moved the map list');
    assert.equal(await paper.getAttribute('aria-pressed'),'true');
    await touchPoint(paper);
    await tap(page,page.locator('[data-action="track"][data-index="48"]'));
    await tap(page,start);
    await page.waitForFunction(()=>window.vroomDiagnostics().screen==='loading');
  }finally {finishLoad();}
  await page.waitForFunction(()=>{const d=window.vroomDiagnostics();return d.screen==='race' && d.track==='geysermoon' && d.race.s>15;});
  await page.close();
  report.push({directMapEntry:true,backToHome:true,canceledOn:'paper',restoredScroll:offset,restartedOn:'geysermoon'});
  assert.deepEqual(errors,[]);
  await writeFile(new URL('report.json',out),JSON.stringify(report,null,2));
  console.log('Home-to-driving touch flows passed.',JSON.stringify(report));
}finally{
  await browser.close();
}
