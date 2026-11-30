import { flightDuration } from './jump-physics.js';

export const activities = {
  flags: { cue: 'Weave the flags', toast: 'Flag ace!', stars: 4 },
  rings: { cue: 'Catch the rings', toast: 'Ring streak!', stars: 4 },
  sprint: { cue: 'Boost through the gate', toast: 'Speed star!', stars: 3 }
};
const kinds = Object.keys(activities);
const sectors = [.17, .48, .79];

export function planRoadGames(theme, length, ramps, obstacles) {
  const flights = ramps.map(r => [r.start - 50, r.s + Math.max(r.gapEnd-r.s, flightDuration(r, theme.gravity)*69) + 22]);
  return [0, 1, 2].map(lap => sectors.map((fraction, slot) => {
    const kind = kinds[(slot + lap + theme.index) % kinds.length];
    const spacing = kind === 'flags' ? 44 : 35;
    const count = kind === 'sprint' ? 1 : 3;
    const span = (count - 1) * spacing;
    const ideal = length * (fraction + ((theme.index % 5) - 2)*.009 + (lap-1)*.024);
    const lane = Math.min(3.1, theme.width*.19);
    const sign = (theme.index + slot + lap) % 2 ? 1 : -1;
    const lanes = kind === 'flags' ? [-lane*sign, lane*sign, -lane*sign] : [-lane*sign, 0, lane*sign];
    // Walk outward from the preferred spot, keeping both the gate and its approach on open road.
    let start = ideal;
    for (let i = 0; i < 150; i++) {
      const candidate = ideal + Math.ceil(i/2)*9*(i%2 ? 1 : -1);
      if (candidate < 160 || candidate+span > length-100) continue;
      if (flights.some(([a,b]) => candidate-16 < b && candidate+span+12 > a)) continue;
      if (obstacles.some(o => Math.abs(o.s - candidate - Math.round((o.s-candidate)/spacing)*spacing)<12
          && o.s >= candidate-12 && o.s <= candidate+span+12)) continue;
      start = candidate;
      break;
    }
    const markers = Array.from({length: count}, (_,i) => ({s:start+i*spacing, lane:kind==='sprint'?0:lanes[i]}));
    return {kind, start, end:start+span, markers, ...activities[kind]};
  }));
}

export function advanceRoadGame(race, previous, current) {
  const stages = race.track.roadGames?.[race.lap-1];
  if (!stages) return;
  const offset = (race.lap-1)*race.track.length;
  const from = previous-offset, to = current-offset;
  for (const stage of stages) {
    if (to < stage.start || from >= stage.end) continue;
    if (race.currentGame !== stage) {
      race.currentGame = stage;
      race.gameHits = 0;
    }
    for (const marker of stage.markers) {
      if (from >= marker.s || to < marker.s) continue;
      const hit = stage.kind==='sprint' ? race.speed >= 45 : Math.abs(race.lateral-marker.lane)<=2.8;
      if (!hit || race.jump > .8) continue;
      race.gameHits++;
      race.charge = Math.min(100, race.charge+5);
      if (race.gameHits === stage.markers.length) {
        race.bonusStars += stage.stars;
        race.roadAwards = (race.roadAwards||0)+1;
        race.events.push('road-bonus');
      } else race.events.push('road-hit');
    }
  }
}
