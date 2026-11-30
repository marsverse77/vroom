import test from 'node:test';
import assert from 'node:assert/strict';
import {CARS,TRACKS} from '../web/src/content.js';
import {createTrack} from '../web/src/track.js';
import {Race} from '../web/src/sim.js';
import {flightDuration} from '../web/src/jump-physics.js';
import {advanceRoadGame} from '../web/src/road-games.js';
import {readSave,writeSave,tourBest,finishRecord} from '../web/src/storage.js';

test('all 50 courses rotate three reachable challenges across their three laps',()=>{
  for(const theme of TRACKS){
    for(const seed of [0,765]){
      const track=createTrack(theme,seed);
      for(const [lap,stages] of track.roadGames.entries()){
        assert.deepEqual(stages.map(s=>s.kind).sort(),['flags','rings','sprint']);
        if(lap)assert.notEqual(stages[0].kind,track.roadGames[lap-1][0].kind);
        for(const stage of stages){
          for(const ramp of track.jumps){
            const landing=ramp.s+Math.max(ramp.gapEnd-ramp.s,flightDuration(ramp,theme.gravity)*69);
            assert.ok(stage.end+12<=ramp.start-50 || stage.start-16>=landing+22,theme.name+' '+stage.kind);
          }
          for(const marker of stage.markers){
            assert.ok(Math.abs(marker.lane)<theme.width/2-1.25);
            assert.ok(track.obstacles.every(o=>Math.abs(o.s-marker.s)>=12));
          }
        }
      }
    }
  }
});
test('gates give charge for accurate driving, award the whole string once and allow a free miss',()=>{
  const track=createTrack(TRACKS[0]),race=new Race(track,CARS[0]);
  for(let lap=1;lap<=race.laps;lap++){
    const base=(lap-1)*track.length;
    for(const stage of track.roadGames[lap-1]){
      const oldStars=race.stars;
      race.charge=10;
      for(const marker of stage.markers){
        race.events.length=0;race.s=base+marker.s+.1;
        race.lateral=marker.lane;race.speed=50;
        advanceRoadGame(race,race.s-.2,race.s);
      }
      assert.ok(race.charge>10);
      assert.equal(race.stars,oldStars+stage.stars);
      assert.ok(race.events.includes('road-bonus'));
      advanceRoadGame(race,race.s,race.s+.1);
      assert.equal(race.stars,oldStars+stage.stars);
    }
  }
  assert.equal(race.roadAwards,9);
  const casual=new Race(track,CARS[0]),stage=track.roadGames[0].find(s=>s.kind==='sprint');
  casual.speed=36;casual.charge=10;casual.s=stage.start+.1;
  advanceRoadGame(casual,casual.s-.2,casual.s);
  assert.deepEqual([casual.stars,casual.charge,casual.speed],[0,10,36]);
});
test('last world persists and earlier one-lap stamps survive the first longer race',()=>{
  const prior={time:65,stars:20,rank:3},race={time:308,stars:12,rank:4,laps:3};
  const record=finishRecord(prior,race);
  assert.equal(tourBest(prior,3),null);
  assert.equal(tourBest(record,3),308);
  assert.equal(record.stars,20);
  assert.equal(record.previousTour.time,65);
  assert.equal(finishRecord(record,{...race,time:290}).time,290);
  const stored=new Map();globalThis.localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
  try {
    writeSave({...readSave(),track:49,records:{meadow:record}});
    assert.equal(readSave().track,49);
    assert.deepEqual(readSave().records.meadow,record);
  } finally {delete globalThis.localStorage;}
});
