import { flightDuration } from './jump-physics.js';

// Each list cycles through cargo and loose objects that belong to this circuit.
import { TOUR_EXPANSION } from './tour-expansion.js';
export const ROAD_PROPS = {
  ...Object.fromEntries(TOUR_EXPANSION.map(course=>[course.id,course.cargo])),
  meadow: ['hayBale', 'appleCrate', 'windmillSign'],
  canyon: ['sandstone', 'surveySign', 'supplyCrate'],
  station: ['powerCell', 'satelliteDish', 'supplyCrate'],
  city: ['neonSign', 'coneCluster', 'tire'],
  snow: ['snowBuddy', 'slalomSign', 'iceCrystal'],
  beach: ['tire', 'harborBuoy', 'coconutCrate'],
  jungle: ['clayJar', 'coconutCrate', 'mossRock'],
  volcano: ['lavaRock', 'emberCrystal', 'surveySign'],
  candy: ['wrappedSweet', 'peppermint', 'gumdrops'],
  moon: ['moonRock', 'satelliteDish', 'powerCell'],
  autumn: ['pumpkins', 'appleCrate', 'hayBale'],
  rainbow: ['pinwheel', 'rainbowDrum', 'wrappedSweet'],
  ice: ['iceCrystal', 'polarBuoy', 'slalomSign'],
  pirate: ['rumCask', 'treasureChest', 'harborBuoy'],
  dino: ['speckledEggs', 'fossilRock', 'mossRock'],
  toy: ['toyBlocks', 'rainbowDrum', 'pinwheel'],
  sunset: ['dinerSign', 'tire', 'coneCluster'],
  crystal: ['amethyst', 'caveLantern', 'fossilRock'],
  reef: ['pearlShell', 'polarBuoy', 'treasureChest'],
  galaxy: ['cometRock', 'starBeacon', 'powerCell']
};

export function placeObstacles(theme, length, jumps, pads, stars, seed = 0) {
  const kinds = ROAD_PROPS[theme.id];
  const obstacles = [];
  let state = (theme.index + 1) * 65537 + seed;
  const roll = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  // Protect the takeoff and the full landing run, including low gravity.
  const jumpWindows = jumps.map(ramp => {
    const flight = flightDuration(ramp, theme.gravity);
    return [Math.min(ramp.start - 4, ramp.s - 30), ramp.s + flight * 66 + 18];
  });
  function place(s, lane) {
    if (s > length - 50 || jumpWindows.some(([a, b]) => s >= a && s <= b)) return;
    if (pads.some(p => Math.abs(p.s - s) < 22)) return;
    if (stars.some(p => Math.abs(p.s - s) < 8 && Math.abs(p.lane - lane) < 3)) return;
    const index = obstacles.length;
    obstacles.push({s, lane, index, kind: kinds[index % kinds.length], yaw: (roll() - .5) * .24});
  }
  let side = -1;
  for (let s = 86; s < length - 50; s += 118 + roll() * 60) {
    // A small run of objects can be smashed in succession on one side.
    // The center lane is always clear, including the car's collision width.
    const lane = side * (3.2 + roll() * (theme.width * .32 - 3.2));
    place(s, lane);
    if (roll() < .45) place(s + 35 + roll() * 14, lane + side * .25);
    side *= -1;
  }
  return obstacles;
}
