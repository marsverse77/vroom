import assert from 'node:assert/strict';
import test from 'node:test';
import {TRACKS,CARS} from '../web/src/content.js';
import {createTrack} from '../web/src/track.js';
import {Race} from '../web/src/sim.js';
import {flightDuration,flightHeight} from '../web/src/jump-physics.js';

test('every authored launch has a climbable physical lip and a visible break in the road',()=>{
  for(const theme of TRACKS){
    const track=createTrack(theme);
    for(const ramp of track.jumps){
      const where=theme.name+' at '+Math.round(ramp.s)+' m';
      assert.ok(ramp.start<ramp.s-8 && ramp.rise>=1,where);
      const absoluteLip=track.sample(ramp.s).p.y+ramp.rise;
      assert.ok(absoluteLip-track.sample(ramp.start).p.y>=2,where+' visibly rises even on a downhill road');
      const justBefore=track.sample(ramp.s-1).p.y+track.rampLiftAt(ramp.s-1,0);
      assert.ok(absoluteLip-justBefore>.12,where+' takeoff is pitched up');
      assert.ok(ramp.halfWidth>=theme.width/2-1.25,where+' covers the accessible lanes');
      for(const lane of [0,theme.width/2-1.25,1.25-theme.width/2]){
        const sample=fraction=>track.rampLiftAt(ramp.start+(ramp.s-ramp.start)*fraction,lane);
        assert.ok(sample(0)<.06,where+' foot is flush with road');
        assert.ok(sample(.85)>sample(.4) && sample(.4)>sample(0),where+' approach rises');
        assert.ok(Math.abs(sample(.9999)-ramp.rise)<.02,where+' wheel and mesh meet at lip');
        assert.equal(track.takeoffBetween(ramp.s-.5,ramp.s+.1,lane),ramp);
      }
      assert.ok(track.isGap(ramp.s+.1),where+' road ends at the lip');
      assert.equal(track.isGap(ramp.gapEnd+.1),false,where+' visible landing');
      assert.equal(track.takeoffBetween(ramp.s-2,ramp.s-1,0),undefined);
      assert.equal(track.takeoffBetween(ramp.s-.5,ramp.s+.2,ramp.halfWidth+2),undefined);
    }
  }
});

test('slow, cruising and boosting cars only earn a photo after lifting off, then land beyond the gap',()=>{
  for(const theme of TRACKS){
    const track=createTrack(theme);
    for(const ramp of track.jumps){
      for(const [dt,speed,boost] of [[1/30,16,false],[1/60,38,false],[1/30,62,true]]){
        const race=new Race(track,CARS[0]);
        race.s=ramp.start-3;
        race.speed=speed;
        let launches=0,photos=0,landed=false;
        for(let tick=0;tick<300&&!landed;tick++){
          race.step(dt,{boost});
          if(race.events.includes('jump')){
            launches++;
            assert.equal(race.launchRamp,ramp);
            assert.ok(race.s>=ramp.s && race.jump>=ramp.rise);
          }
          if(race.s<ramp.s){assert.equal(race.jump,0);assert.equal(race.jumpAwards,0);}
          if(track.isGap(race.s))assert.ok(race.jump>0,'Safe airborne crossing on '+theme.id);
          if(race.events.includes('jump-reward')){
            photos++;
            assert.equal(launches,1);
            assert.ok(race.jump>ramp.rise+.5);
            assert.ok(race.airTime>=.11);
            assert.ok(track.isGap(race.s),'Snapshot is visibly over the gap on '+theme.id);
          }
          if(race.events.includes('land')){
            assert.ok(race.s>ramp.gapEnd,'Safe landing on '+theme.id);
            assert.equal(race.jump,0);landed=true;
          }
        }
        assert.deepEqual([launches,photos,landed],[1,1,true],theme.id);
        assert.equal(flightHeight(ramp,theme.gravity,0),ramp.rise);
        assert.ok(flightHeight(ramp,theme.gravity,flightDuration(ramp,theme.gravity))<.000001);
      }
    }
  }
});

test('road elevation or an upward nudge alone cannot earn a jump photo',()=>{
  for(const theme of TRACKS){
    const track=createTrack(theme);
    const race=new Race(track,CARS[0]);
    race.speed=40;
    race.jump=1.4;
    race.jumpVelocity=2;
    for(let i=0;i<120;i++)race.step(1/60,{});
    assert.equal(race.jumps,0);
    assert.equal(race.jumpAwards,0);
    assert.equal(race.bonusStars,0);
  }
});
