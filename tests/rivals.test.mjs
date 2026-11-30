import test from 'node:test';
import assert from 'node:assert/strict';
import { CARS, TRACKS } from '../web/src/content.js';
import { createTrack } from '../web/src/track.js';
import { Race } from '../web/src/sim.js';

function runRace(track, style) {
  const race = new Race(track, CARS[0]);
  let nearby = 0, samples = 0, repasses = 0;
  while (!race.finished && race.time < race.totalDistance/20) {
    let boost = false;
    if (style === 'occasional') boost = race.time % 16 < 1.2;
    if (style === 'regular') boost = race.charge >= 16 && (race.time % 8 < 2.6 || race.progress > .95);
    const before = race.rank;
    race.step(1 / 30, { boost });
    if (race.time <= 4) continue;
    samples++;
    if (race.buddies.some(s => Math.abs(s - race.s) < 30)) nearby++;
    repasses += Math.max(0, race.rank - before);
  }
  assert.ok(race.finished, track.theme.name);
  return { rank: race.rank, closeFraction: nearby / samples, repasses };
}

test('rivals contest the lap and reachable victories reward well-timed boosts', () => {
  const results = { cruise: [], occasional: [], regular: [] };
  for (const theme of TRACKS) {
    const track = createTrack(theme);
    for (const style of Object.keys(results)) results[style].push(runRace(track, style));
  }
  const wins = laps => laps.filter(lap => lap.rank === 1).length;
  const meanRank = laps => laps.reduce((sum, lap) => sum + lap.rank, 0) / laps.length;
  assert.ok(wins(results.cruise) < TRACKS.length / 2, 'coasting should leave room to improve');
  assert.ok(meanRank(results.cruise) < 6, 'young players still race in the pack');
  assert.ok(meanRank(results.occasional) < meanRank(results.cruise));
  assert.ok(wins(results.occasional) > 0, 'some victories need only an occasional boost');
  assert.ok(wins(results.regular) >= TRACKS.length * .75);
  assert.ok(results.regular.reduce((sum, lap) => sum + lap.closeFraction, 0) / TRACKS.length > .55,
    'strong drivers should still see close competition');
  assert.ok(results.regular.filter(lap => lap.repasses > 0).length >= TRACKS.length / 2,
    'opponents should sometimes retake places even from a driver using nitro');
});

test('rivals earn road boosts only when their own wheels cross the pad', () => {
  const track = createTrack(TRACKS[0]);
  track.pads = [{ s: 375, lane: -4 }];
  const race = new Race(track, CARS[0]);
  race.buddies[0] = race.buddies[1] = 374.8;
  race.buddySpeeds.fill(38);
  race.step(1 / 30);
  assert.ok(Math.abs(race.buddyBoostTime[0] - 1.8) < .001, 'left-lane racer took the pad');
  assert.equal(race.buddyBoostTime[1], 0, 'right-lane racer missed it');
  for (let i = 0; i < 20; i++) race.step(1 / 30);
  assert.ok(race.buddySpeeds[0] > race.buddySpeeds[1] + 7);
});

test('passing rivals keep physical separation on narrow and wide tracks at 30 and 60 Hz', () => {
  for (const [index, theme] of TRACKS.entries()) {
    const race = new Race(createTrack(theme, 295), CARS[index % CARS.length]);
    const dt = 1 / (index % 2 === 0 ? 30 : 60);
    const limit = theme.width / 2 - 1.25;
    while (!race.finished && race.time < race.totalDistance/20) {
      const steer = Math.sin(race.time * 2) + Math.sin(race.time * .35) * .65;
      race.step(dt, { steer, boost: race.time % 13 > 8 });
      for (let i = 0; i < race.buddies.length; i++) {
        const lane = race.buddyLanes[i] + race.buddyOffsets[i];
        assert.ok(Math.abs(lane) <= limit + .001);
        for (let j = 0; j < i; j++) {
          const ds = Math.abs(race.buddies[i] - race.buddies[j]);
          const dl = Math.abs(lane - race.buddyLanes[j] - race.buddyOffsets[j]);
          assert.ok(ds >= 4 || dl >= 2.05, `${theme.id} overlapping rivals ${i} and ${j}`);
        }
      }
    }
    assert.ok(race.finished);
  }
});

test('a photo finish counts the first nose across the line inside a physics step', () => {
  const track = createTrack(TRACKS[0]);
  function finish(playerDistance) {
    const race = new Race(track, CARS[0]);
    race.time = 30;
    race.s = race.totalDistance - playerDistance;
    race.speed = 62;
    race.buddies.fill(track.length/2);
    race.buddySpeeds.fill(38);
    race.buddies[0] = race.totalDistance - .25;
    race.step(1 / 30, { boost: true });
    assert.ok(race.finished);
    assert.ok(race.time > 30 && race.time < 30 + 1 / 30);
    return race.rank;
  }
  assert.equal(finish(.9), 2, 'a last-frame overtake beyond the stripe is too late');
  assert.equal(finish(.1), 1, 'the faster player reached the stripe first');
});
