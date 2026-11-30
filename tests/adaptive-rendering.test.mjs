import assert from 'node:assert/strict';
import test from 'node:test';
import { World } from '../web/src/world.js';

test('Auto reacts to sustained slow frames during the countdown and recovers conservatively',()=>{
 const world={quality:1.15,samples:[],sampleTime:0,goodTime:0,autoShade:true,effectsBudget:true,
  renderer:{shadowMap:{enabled:true}},resize(){}};
 for(let i=0;i<18;i++)World.prototype.adapt.call(world,.05);
 assert.ok(world.quality<1,'a 20 fps start should adapt inside one second');
 for(let i=0;i<18;i++)World.prototype.adapt.call(world,.05);
 assert.equal(world.quality,.7);
 assert.equal(world.effectsBudget,false);
 assert.equal(world.autoShade,false);
 for(let i=0;i<100;i++)World.prototype.adapt.call(world,1/60);
 assert.equal(world.quality,.7,'short bursts of headroom should not reallocate the framebuffer');
 for(let i=0;i<1800;i++)World.prototype.adapt.call(world,1/60);
 assert.ok(world.quality>=.98);
 assert.ok(world.effectsBudget&&world.autoShade&&world.renderer.shadowMap.enabled);
});
