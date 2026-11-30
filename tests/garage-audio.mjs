import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser = await chromium.launch({
  args:['--use-gl=angle','--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist'],
  ...(process.platform==='darwin' ? {executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'} : {}),
});
const origin = process.env.VROOM_URL || 'http://127.0.0.1:5173';
const errors = [];
try {
  for (const viewport of [{width:844,height:390},{width:390,height:844}]) {
    const page = await browser.newPage({viewport,hasTouch:true,isMobile:true});
    page.on('pageerror', error=>errors.push(error.message));
    await page.goto(origin);
    const audio = () => page.evaluate(()=>window.vroomDiagnostics().audio);
    assert.equal((await audio()).context,'locked');
    await page.locator('.go-button').tap();
    await page.waitForFunction(()=>window.vroomDiagnostics().audio.music==='garage');
    const floor = page.getByRole('slider',{name:'Rotate car'});
    const angle = () => floor.getAttribute('aria-valuenow').then(Number);
    const bounds = await floor.boundingBox();
    const client = await page.context().newCDPSession(page);
    const swipe = async (start,end,interrupt=false) => {
      const y=bounds.y+bounds.height*.65;
      const points = fraction=>[{x:bounds.x+bounds.width*fraction,y}];
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(start)});
      for(let i=1;i<=6;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(start+(end-start)*i/6)});
      await client.send('Input.dispatchTouchEvent',{type:interrupt?'touchCancel':'touchEnd',touchPoints:[]});
    };
    await swipe(.25,.7);
    const first=await angle();
    assert.ok(first>75 && first<290,'Finger movement rotates the car');
    await swipe(.25,.7,true);
    const second=await angle();
    assert.ok(second!==first,'A second swipe can continue through the back');
    await swipe(.7,.25);
    assert.ok(Math.abs((await angle())-first)<2,'Reverse direction after a cancelled touch');
    await floor.focus();
    await page.keyboard.press('Home');
    for(let i=0;i<24;i++)await page.keyboard.press('ArrowRight');
    assert.equal(await angle(),0,'Accessible full revolution');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await angle(),345);
    await page.locator('[data-action=next-buddy]').tap();
    assert.equal(await angle(),345,'Compare another car at the same angle');
    await page.locator('.garage-footer [data-action=paint]').tap();
    await page.getByRole('button',{name:'Ocean blue',exact:true}).tap();
    assert.equal(await angle(),345,'Changing paint keeps the camera angle');
    await page.getByRole('button',{name:'Settings',exact:true}).tap();
    await page.locator('[data-sound=music]').uncheck();
    await page.waitForFunction(()=>!window.vroomDiagnostics().audio.music);
    await page.locator('[data-sound=music]').check();
    await page.waitForFunction(()=>window.vroomDiagnostics().audio.music==='garage');
    await page.locator('[data-sound=sound]').uncheck();
    assert.equal((await audio()).master,0);
    await page.locator('[data-sound=sound]').check();
    await page.getByRole('button',{name:'Close settings'}).tap();
    await page.locator('.garage-footer [data-action=tracks]').tap();
    await page.locator('[data-action=track][data-index="3"]').tap();
    await page.locator('[data-action=race]').tap();
    await page.waitForFunction(()=>{const d=window.vroomDiagnostics();return d.audio.music==='city' && d.audio.ambience && d.audio.motor && d.race.speed>0;},null,{timeout:60000});
    await page.getByRole('button',{name:'Pause race'}).tap();
    assert.equal((await audio()).music,null);
    assert.equal((await audio()).ambience,false);
    assert.equal((await audio()).motor,false);
    await page.locator('[data-action=resume]').tap();
    await page.waitForFunction(()=>window.vroomDiagnostics().audio.music==='city');
    await page.evaluate(()=>window.vroomNativePause());
    await page.waitForFunction(()=>window.vroomDiagnostics().audio.context==='suspended');
    assert.equal((await audio()).master,0);
    await page.evaluate(()=>window.vroomNativeResume());
    assert.equal((await audio()).music,null,'Race remains paused after app returns');
    await page.locator('[data-action=home]').tap();
    await page.waitForFunction(()=>window.vroomDiagnostics().audio.music==='garage');
    await page.close();
    console.log(viewport.width+' × '+viewport.height+': touch, cancel, full turn, car/paint, music controls, race audio and native pause passed.');
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
