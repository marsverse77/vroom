import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { TRACKS, CARS } from '../web/src/content.js';
import { createTrack } from '../web/src/track.js';
import { Race } from '../web/src/sim.js';
import { ROAD_PROPS, placeObstacles } from '../web/src/obstacle-layout.js';
import { breakableModel } from '../web/src/breakables.js';
import { World } from '../web/src/world.js';

test('every seeded course has three meaningful breakables and a clear racing line',()=>{
  for(const theme of TRACKS){
    const track=createTrack(theme);
    for(const seed of [0,1,0xffffffff,0x1a2b]){
      const {length,jumps,pads,stars}=track;
      const obstacles=placeObstacles(theme,length,jumps,pads,stars,seed);
      assert.deepEqual(new Set(obstacles.map(o=>o.kind)),new Set(ROAD_PROPS[theme.id]));
      assert.ok(obstacles.length>=8,theme.id);
      for(const [i,o] of obstacles.entries()){
        assert.equal(o.index,i);
        assert.ok(i===0 || o.s-obstacles[i-1].s>=34,theme.id);
        assert.ok(Math.abs(o.lane)>=3.2 && Math.abs(o.lane)+1.05<theme.width/2,theme.id);
        assert.ok(pads.every(p=>Math.abs(p.s-o.s)>=22));
        assert.ok(stars.every(p=>Math.abs(p.s-o.s)>=8 || Math.abs(p.lane-o.lane)>=3));
        assert.ok(jumps.every(j=>{
          const landing=j.s+2*j.power*theme.gravity**.25/(18*theme.gravity)*66;
          return o.s<j.s-30 || o.s>landing+18;
        }));
      }
    }
    assert.deepEqual(track.obstacles,createTrack(theme,0).obstacles);
    assert.notDeepEqual(track.obstacles,createTrack(theme,1).obstacles);
  }
});

test('all modeled pieces reconstruct each intact mesh and fit a road lane',()=>{
  for(const kind of new Set(Object.values(ROAD_PROPS).flat())){
    const {intact,fragments}=breakableModel(kind);
    const points=intact.attributes.position;
    assert.ok(points.count/3<2400,kind);
    assert.ok(fragments.length>=2 && fragments.length<=5,kind);
    intact.computeBoundingBox();
    const size=intact.boundingBox.getSize(new T.Vector3());
    assert.ok(size.x<2.45 && size.z<2.25 && size.y>.6 && size.y<2.7,kind);
    let index=0;
    for(const part of fragments){
      const p=part.geometry.attributes.position;
      for(let j=0;j<p.count;j++,index++){
        for(const [axis,get] of [['x','getX'],['y','getY'],['z','getZ']]){
          assert.ok(Math.abs(points[get](index)-(p[get](j)+part.origin[axis]))<2e-5,kind);
        }
      }
      part.geometry.dispose();
    }
    assert.equal(index,points.count);
    intact.dispose();
  }
});

test('mixed props stream in the right shape and stay gone after a chunk reload',()=>{
  const track=createTrack(TRACKS[5]);
  track.obstacles=[{s:80,lane:-4,kind:'tire',index:0,yaw:.1},{s:118,lane:-4,kind:'harborBuoy',index:1,yaw:-.08}];
  const world=Object.create(World.prototype);
  world.track=track;
  world.materials={breakable:new T.MeshStandardMaterial({vertexColors:true})};
  world.breakables=new Map(['tire','harborBuoy'].map(kind=>[kind,breakableModel(kind)]));
  const matrix=new T.Matrix4();
  for(let pass=0;pass<2;pass++){
    const group=new T.Group();
    world.chunks=new Map([[0,group]]);
    world.addBreakables(group,0,125);
    const [tires,buoy]=group.userData.breakables;
    assert.equal(tires.mesh.geometry,world.breakables.get('tire').intact);
    assert.equal(buoy.mesh.geometry,world.breakables.get('harborBuoy').intact);
    world.hideBrokenProps(new Set([1]));
    tires.mesh.getMatrixAt(0,matrix);assert.ok(Math.abs(matrix.determinant()-1)<1e-4);
    buoy.mesh.getMatrixAt(0,matrix);assert.equal(matrix.determinant(),0);
    // Keep this same chunk across the stripe. The old buoy must return even
    // when the new lap has exactly the same number of broken props.
    world.hideBrokenProps(new Set([0]),2);
    buoy.mesh.getMatrixAt(0,matrix);assert.ok(Math.abs(matrix.determinant()-1)<1e-5);
    tires.mesh.getMatrixAt(0,matrix);assert.equal(matrix.determinant(),0);
    tires.mesh.dispose();buoy.mesh.dispose();
  }
  for(const {intact,fragments} of world.breakables.values()){
    intact.dispose();fragments.forEach(f=>f.geometry.dispose());
  }
  world.materials.breakable.dispose();
});

test('boosting through a prop keeps momentum, bypasses and midair passes leave it intact',()=>{
  const track=createTrack(TRACKS[3]),o=track.obstacles[0];
  function racer(){
    const race=new Race(track,CARS[0]);
    race.buddies.fill(-400);race.s=o.s-3.4;race.speed=62;
    return race;
  }
  const hit=racer();
  hit.lateral=o.lane;
  hit.step(1/30,{boost:true});
  assert.equal(hit.lastBreak.kind,o.kind);assert.ok(hit.speed>59);
  assert.ok(hit.s<o.s,'front bumper hits before the car center');
  hit.step(1/30,{boost:true});
  assert.equal(hit.impacts,1);
  const bypass=racer();
  bypass.step(1/30,{boost:true});
  assert.equal(bypass.impacts,0);
  const airborne=racer();
  airborne.jump=2;airborne.jumpVelocity=1;airborne.airTime=0;airborne.lateral=o.lane;
  airborne.step(1/30,{boost:true});
  assert.equal(airborne.impacts,0);
  const slow=racer();
  slow.s=o.s-1;slow.speed=6;slow.lateral=o.lane;
  slow.step(1/60,{});
  assert.equal(slow.lastBreak.kind,o.kind);
  assert.ok(slow.speed<slow.lastBreak.speed,'an impact cannot accelerate a slow car');
  const simultaneous=racer();
  simultaneous.time=8;simultaneous.speed=38;simultaneous.s=o.s-2.2;
  simultaneous.lateral=o.lane;simultaneous.lateralSpeed=8;
  simultaneous.buddies[0]=simultaneous.s+.4;simultaneous.buddySpeeds[0]=38;
  simultaneous.buddyLanes[0]=o.lane+2.16;
  simultaneous.step(1/60,{steer:1});
  assert.equal(simultaneous.lastBreak.kind,o.kind);
  assert.equal(simultaneous.lastImpact.kind,undefined);
});
