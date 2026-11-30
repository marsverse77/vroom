import test from 'node:test';
import { Raycaster,Vector3 } from 'three';
import assert from 'node:assert/strict';
import { CARS,TRACKS } from '../web/src/content.js';
import { createTrack,crossed } from '../web/src/track.js';
import { Race, RACER_COUNT, RACE_LAPS } from '../web/src/sim.js';
import { makeCar,disposeObject } from '../web/src/models.js';
import { MOMENTS,momentGeometry } from '../web/src/moments.js';
test('50 distinct closed, long, elevated circuits with continuous seams',()=>{
 const shapes=new Set();for(const theme of TRACKS){const t=createTrack(theme);assert.ok(t.length>=4000,theme.name+' must have at least four kilometres per lap');const a=t.sample(.01),b=t.sample(t.length-.01);assert.ok(a.p.distanceTo(b.p)<.04);assert.ok(a.t.dot(b.t)>.999);assert.ok(Math.max(...t.frames.map(f=>f.p.y))-Math.min(...t.frames.map(f=>f.p.y))>3);shapes.add(t.frames.filter((_,i)=>i%64===0).map(f=>f.p.x.toFixed(1)).join());for(const f of t.frames)assert.ok(Number.isFinite(f.p.x)&&Math.abs(f.t.length()-1)<.001);}assert.equal(shapes.size,50);
});
test('every car can finish all three laps of every circuit with auto acceleration',()=>{
 for(const theme of TRACKS){
  const track=createTrack(theme);
  for(const car of CARS){
   const race=new Race(track,car), lapEvents=[];
   const maxSeconds=race.totalDistance/20;
   while(!race.finished && race.time<maxSeconds){
    race.step(1/30);
    if(race.events.includes('lap'))lapEvents.push(race.lap);
   }
   const detail=car.id+' on '+theme.id;
   assert.ok(race.finished,detail);
   assert.deepEqual(lapEvents,[2,3],detail);
   assert.equal(race.s,track.length*RACE_LAPS,detail);
   assert.equal(race.progress,1,detail);
   assert.ok(race.time>race.totalDistance/55 && race.time<maxSeconds,detail);
   assert.ok(race.jumps>=RACE_LAPS,detail);
  }
 }
});
test('holding either steering control stays inside guardrails',()=>{for(const direction of [-1,1]){const t=createTrack(TRACKS[5]),r=new Race(t,CARS[0]);for(let i=0;i<6000;i++){r.step(1/60,{steer:direction,boost:true});assert.ok(Math.abs(r.lateral)<=t.theme.width/2-1.25+1e-6);assert.ok(r.charge>=0&&r.charge<=100);}}});
test('boost depletion requires release; road pads refill and accelerate',()=>{const t=createTrack(TRACKS[0]),r=new Race(t,CARS[0]);r.s=500;r.charge=1;for(let i=0;i<20;i++)r.step(1/60,{boost:true});assert.ok(r.boostLocked);r.step(1/60,{boost:false});assert.equal(r.boostLocked,false);const p=t.pads[0];r.s=p.s-.1;r.lateral=p.lane;r.speed=30;r.charge=20;r.step(1/60,{});assert.equal(r.padHits,1);assert.ok(r.charge>40&&r.padTime>1);});
test('wrong-way and invalid state recover automatically',()=>{const r=new Race(createTrack(TRACKS[0]),CARS[0]);r.heading=Math.PI;r.lateral=5;r.step(1/60,{});assert.equal(r.resets,1);assert.equal(r.heading,0);assert.equal(r.lateral,0);r.s=NaN;r.step(1/60,{});assert.ok(Number.isFinite(r.s));});
test('jump lands safely in every gravity profile',()=>{for(const th of TRACKS){const t=createTrack(th),r=new Race(t,CARS[0]);r.s=t.jumps[0].s-.1;r.speed=30;r.step(1/60,{});assert.ok(r.jump>0);for(let i=0;i<300;i++)r.step(1/60,{});assert.equal(r.jump,0);assert.equal(r.jumpVelocity,0);}});
test('distance crossing handles loop boundaries without duplicate events',()=>{assert.ok(crossed(99,101,100,1000));assert.equal(crossed(100,101,100,1000),false);assert.ok(crossed(999,1002,1,1000));});
test('eight-car staggered grid launches from rest with a clear center lane',()=>{
 const race=new Race(createTrack(TRACKS[5]),CARS[0]);
 assert.equal(race.buddies.length+1,RACER_COUNT);
 assert.equal(race.rank,8);
 assert.ok(race.buddies.every(distance=>distance>0));
 assert.ok(race.buddyLanes.every(lane=>Math.abs(lane)>2.4));
 const previous=[race.speed,...race.buddySpeeds];
 assert.ok(previous.every(speed=>speed===0));
 for(let frame=0;frame<150;frame++){
   race.step(1/60,{});
   [race.speed,...race.buddySpeeds].forEach((speed,i)=>{
     assert.ok(speed>=previous[i]-.03&&speed-previous[i]<1.7);
     previous[i]=speed;
   });
   assert.equal(race.impacts,0);assert.equal(race.lastSide,undefined);
   for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){
     assert.ok(Math.abs(race.buddies[i]-race.buddies[j])>5||Math.abs(race.buddyLanes[i]-race.buddyLanes[j])>2.4);
   }
 }
 race.buddies.forEach((_,i)=>race.buddies[i]=race.s+(i<3?20+i:-20-i));
 race.step(1/60,{});assert.equal(race.rank,4);
});
function sideFixture(){
 const track=createTrack(TRACKS[5]);track.obstacles=[];
 const r=new Race(track,CARS[0]);
 r.time=8;r.s=200;r.speed=38;r.lateral=0;r.lateralSpeed=8;
 r.buddies.fill(-200);r.buddies[0]=r.s+.4;
 r.buddySpeeds.fill(38);r.buddyLanes[0]=2.16;
 return r;
}
test('only a closing flank contact bounces both cars and emits a single pop',()=>{
 const r=sideFixture();r.step(1/60,{steer:1});
 assert.equal(r.lastImpact.source,'side');assert.equal(r.impacts,1);
 assert.equal(r.events.filter(e=>e==='bump').length,1);
 assert.ok(r.lateralSpeed<0&&r.buddyImpulses[0]>0);
 const lane=r.buddyLanes[0];
 for(let i=0;i<18;i++)r.step(1/60,{});
 assert.ok(r.buddyOffsets[0]>1.4&&r.lateral<-.55);
 assert.ok(lane+r.buddyOffsets[0]-r.lateral>4.1);
 assert.equal(r.impacts,1);
 const launch=sideFixture();launch.time=.25;launch.step(1/60,{steer:1});
 assert.equal(launch.impacts,0);assert.equal(launch.bumpTime,0);
 const slow=sideFixture();slow.speed=2;slow.buddySpeeds[0]=2;slow.step(1/60,{steer:1});
 assert.ok(slow.speed<4);assert.equal(slow.impacts,1);
});
test('rail contact preserves physical clearance throughout a sustained turn',()=>{
 const r=sideFixture(),limit=r.track.theme.width/2-1.25;
 r.lateral=limit-2.16;r.buddyLanes[0]=limit;
 for(let i=0;i<180;i++){
   r.step(1/60,{steer:1});
   const ds=Math.abs(r.buddies[0]-r.s),dl=Math.abs(r.buddyLanes[0]+r.buddyOffsets[0]-r.lateral);
   assert.ok(ds>=4.3||dl>=2.09);assert.ok(Math.abs(r.lateral)<=limit+.001);
 }
 assert.equal(r.impacts,1);
});
test('same-lane nose and tail traffic follows or yields quietly',()=>{
 for(const gap of [-5,5]){
   const r=sideFixture(),limit=r.track.theme.width/2-1.25;
   r.speed=gap>0?52:30;r.lateral=limit;r.lateralSpeed=0;r.buddyLanes[0]=limit;r.buddies[0]=r.s+gap;
   for(let i=0;i<120;i++){
     r.step(1/60,{steer:1,boost:gap>0});
     const ds=Math.abs(r.buddies[0]-r.s),dl=Math.abs(r.buddyLanes[0]+r.buddyOffsets[0]-r.lateral);
     assert.ok(ds>=4.3||dl>=2.09);
     assert.equal(r.impacts,0);assert.equal(r.bumpTime,0);
   }
 }
});
test('themed roadside objects break once and leave the player moving',()=>{for(const th of TRACKS){const t=createTrack(th),r=new Race(t,CARS[0]),o=t.obstacles[0];r.s=o.s-.1;r.lateral=o.lane;r.speed=31;r.buddies.fill(-300);r.step(1/60,{});assert.ok(r.hitObstacles.has(o.index),th.id);assert.equal(r.lastImpact.kind,o.kind);assert.equal(r.impacts,1);assert.ok(r.speed>=24);for(let i=0;i<60;i++)r.step(1/60,{});assert.equal(r.impacts,1);assert.ok(Math.abs(r.lateral)<th.width/2-1.25);}});
test('every jump awards three stars exactly once; a finished spin adds two',()=>{for(const th of TRACKS){const t=createTrack(th),r=new Race(t,CARS[0]);while(!r.finished&&r.time<r.totalDistance/20)r.step(1/60,{});assert.ok(r.finished);assert.equal(r.jumpAwards,t.jumps.length*RACE_LAPS,th.id);assert.ok(r.bonusStars>=t.jumps.length*3*RACE_LAPS,th.id);}const t=createTrack(TRACKS[5]),r=new Race(t,CARS[0]);r.s=t.jumps[1].s-.1;r.speed=31;for(let i=0;i<150;i++)r.step(1/60,{spin:true});assert.equal(r.bonusStars,5);});
test('every location has unique named moments and a safe gap jump',()=>{const names=new Set();for(const th of TRACKS){const t=createTrack(th);assert.ok(t.zones.length>=4);for(const z of t.zones)assert.ok(["lane","wood","dirt","stone","ice","pink","neon"].includes(z.surface),`${th.id}: missing surface material ${z.surface}`);assert.equal(t.moments.length,2);for(const m of t.moments){names.add(m.name);const g=momentGeometry(m.kind,th.width);assert.ok(g.attributes.position.count>0);for(const p of g.attributes.position.array)assert.ok(Number.isFinite(p));g.dispose();}const jump=t.jumps[1],r=new Race(t,CARS[0]);r.s=jump.s-2;r.speed=31;let spin=false;for(let i=0;i<240;i++){r.step(1/60,{spin:true});if(r.spinning)spin=true;if(t.isGap(r.s))assert.ok(r.jump>.1,`${th.id}: gap must be crossed in the air`);}assert.ok(spin,`${th.id}: optional spin`);assert.equal(r.jump,0);assert.ok(Math.abs(r.heading)<.01);}assert.equal(names.size,TRACKS.length*2);assert.equal(Object.keys(MOMENTS).length,TRACKS.length);});
test('20 car models have valid geometry and distinct silhouettes',()=>{const signatures=new Set();for(const c of CARS){const car=makeCar(c);let vertices=0;car.traverse(m=>{if(!m.geometry)return;const p=m.geometry.attributes.position;vertices+=p.count;for(const n of p.array)assert.ok(Number.isFinite(n),`${c.id}: invalid vertex`);});assert.equal(car.userData.wheels.length,4);assert.ok(vertices<100000,`${c.id} exceeds budget: ${vertices}`);signatures.add(vertices);disposeObject(car);}assert.ok(signatures.size>=17,`${signatures.size} geometry variants`);});

test('formula, buggy and hot-rod eyes remain in front of their bodywork',()=>{for(const id of ['pip','sparky','dune']){const c=makeCar(CARS.find(c=>c.id===id));c.updateMatrixWorld(true);const face=c.children[1];for(const x of [-.2,.2]){const ray=new Raycaster(new Vector3(x,face.position.y-.04,10),new Vector3(0,0,-1));assert.equal(ray.intersectObject(c)[0].object,face,`${id}: eyes occluded`);}disposeObject(c);}});
