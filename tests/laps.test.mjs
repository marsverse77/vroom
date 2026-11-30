import test from 'node:test';
import assert from 'node:assert/strict';
import { CARS, TRACKS } from '../web/src/content.js';
import { createTrack } from '../web/src/track.js';
import { Race, RACE_LAPS } from '../web/src/sim.js';

test('each crossing refreshes course objects, keeps earned stars and only ends the race on lap three', () => {
  const track=createTrack(TRACKS[5]), race=new Race(track,CARS[0]);
  const star=track.stars[0], obstacle=track.obstacles[0], pad=track.pads[0], ramp=track.jumps[1];
  let oldStars=0;
  for(let lap=1;lap<=RACE_LAPS;lap++){
    const origin=(lap-1)*track.length;
    function cross(distance,lane=0){
      race.s=origin+distance-.2;
      race.lateral=lane;
      race.speed=42;
      race.step(1/60);
    }
    cross(star.s,star.lane);
    assert.ok(race.events.includes('star'),'star on lap '+lap);
    assert.equal(race.stars,oldStars+1);
    cross(pad.s,pad.lane);
    assert.ok(race.events.includes('pad'),'pad on lap '+lap);
    assert.equal(race.padHits,lap);
    cross(obstacle.s,obstacle.lane);
    assert.ok(race.hitObstacles.has(obstacle.index));
    assert.equal(race.impacts,lap);
    cross(ramp.s);
    assert.ok(race.events.includes('jump'),'launch on lap '+lap);
    let photo=false;
    while(race.jump>0){
      race.step(1/60,{spin:true});
      if(race.events.includes('jump-reward')){
        assert.ok(track.isGap(race.lapDistance));
        photo=true;
      }
    }
    assert.ok(photo);
    assert.equal(race.jumpAwards,lap);
    oldStars=race.stars;
    cross(track.length);
    if(lap===RACE_LAPS){
      assert.ok(race.events.includes('finish'));
      assert.equal(race.progress,1);
      assert.equal(race.lap,RACE_LAPS);
      assert.equal(race.finished,true);
    }else{
      assert.ok(race.events.includes('lap'));
      assert.equal(race.finished,false);
      assert.equal(race.lap,lap+1);
      assert.ok(race.lapDistance>=0 && race.lapDistance<1);
      assert.equal(race.hitObstacles.size,0);
      assert.equal(race.collected.size,0);
    }
    assert.equal(race.stars,oldStars);
  }
});

test('rivals crossing into a later lap can use pads ahead of the player',()=>{
  const track=createTrack(TRACKS[0]);
  track.pads=[{s:100,lane:-4}];
  const race=new Race(track,CARS[0]);
  for(let lap=1;lap<=RACE_LAPS;lap++){
    const before=(lap-1)*track.length+99.8;
    race.buddies[0]=race.buddies[1]=before;
    race.buddySpeeds.fill(40);
    race.buddyBoostTime.fill(0);
    race.step(1/30);
    assert.ok(Math.abs(race.buddyBoostTime[0]-1.8)<.001,'left-lane rival took lap '+lap+' pad');
    assert.equal(race.buddyBoostTime[1],0,'right-lane rival missed lap '+lap+' pad');
    assert.equal(race.rivalPad[0],lap);
    assert.ok(race.buddies[0]>before);
    assert.equal(race.lap,1);
  }
});

test('passing a backmarker at the stripe preserves overall race order and physical clearance',()=>{
  const track=createTrack(TRACKS[0]), race=new Race(track,CARS[0]);
  const length=track.length, dt=1/30;
  race.s=2*length-.2;
  race.speed=38;
  race.time=70;
  race.buddies.fill(length/2);
  race.buddySpeeds.fill(38);
  race.buddies[0]=length+5;
  race.buddies[1]=2*length+15;
  race.lateral=race.buddyLanes[0];
  race.step(dt);
  assert.equal(race.lap,3);
  assert.equal(race.rank,2,'only the driver on the same lap is ahead');
  assert.ok(race.events.includes('lap'));
  for(let i=0;i<50;i++){
    race.step(dt,{boost:true});
    const physicalGap=Math.abs((race.buddies[0]+length)-race.s);
    const laneGap=Math.abs(race.lateral-race.buddyLanes[0]-race.buddyOffsets[0]);
    assert.ok(physicalGap>=4.3||laneGap>=2.09,'the backmarker still occupies a lane');
  }
  assert.ok(race.s>2*length,'contact never sends the player back a lap');
});
