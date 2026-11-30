// Start/end are lap fractions. Each installation follows the road spline, so a
// curved tunnel, gorge or viaduct keeps its opening centred on the drivable lane.
import { TOUR_EXPANSION } from './tour-expansion.js';
export const PASSAGES = {
  ...Object.fromEntries(TOUR_EXPANSION.map(course=>[course.id,course.passages])),
  meadow: [['fair', .016,.13], ['orchard', .23,.36], ['fair', .86,.94]],
  canyon: [['redwall', .014,.14], ['wash', .39,.53], ['redwall', .78,.9]],
  station: [['gantry', .014,.13], ['solarsail', .34,.47], ['gantry', .57,.66], ['solarsail', .83,.92]],
  city: [['lanterns', .013,.15], ['metrodeck', .39,.50], ['metrodeck', .60,.71]],
  snow: [['snowforest', .016,.14], ['avalanche', .37,.47], ['snowforest', .69,.80]],
  beach: [['surf', .014,.15], ['cape', .455,.53], ['surf', .70,.83]],
  jungle: [['banyan', .013,.16], ['cascade', .495,.59], ['banyan', .78,.90]],
  volcano: [['basalt', .018,.14], ['lavaflow', .34,.46], ['basalt', .64,.77]],
  candy: [['wafers', .016,.14], ['taffy', .42,.53], ['wafers', .72,.81]],
  moon: [['craterrim', .017,.13], ['lander', .39,.48], ['craterrim', .62,.74]],
  autumn: [['orchard', .013,.14], ['goldcanopy', .28,.43], ['goldcanopy', .76,.87]],
  rainbow: [['kites', .016,.15], ['prism', .49,.58], ['kites', .73,.83]],
  ice: [['seracs', .015,.13], ['icevault', .25,.40], ['icefall', .53,.63], ['seracs', .82,.90]],
  pirate: [['regatta', .018,.14], ['rigging', .45,.57], ['regatta', .79,.90]],
  dino: [['fernvalley', .015,.14], ['fossil', .40,.53], ['fernvalley', .72,.82]],
  toy: [['gears', .014,.13], ['marblerun', .39,.52], ['gears', .76,.86]],
  sunset: [['motel', .018,.14], ['trestle', .55,.67], ['motel', .80,.9]],
  crystal: [['geodes', .015,.14], ['crystalvault', .27,.41], ['geodes', .53,.65], ['crystalvault', .82,.92]],
  reef: [['kelp', .017,.14], ['wreck', .27,.40], ['kelp', .65,.80]],
  galaxy: [['comets', .013,.14], ['vortex', .51,.60], ['comets', .73,.84]],
};

// Each motif uses a world-fixed spacing. Chunk ownership is assigned by the
// centre of a module: moving the streaming window never doubles a structure.
export function routePassages(id, length) {
  return PASSAGES[id].map(([kind, from, to, name]) => ({kind, name:name??PASSAGE_NAMES[kind], start:from*length, end:to*length}));
}

// Vertical relief is applied to track frames before rendering and physics use
// them. Smooth endcaps return to the original profile at both ends.
export function routeRelief(id, s, length) {
  const u=s/length;
  if(id==='canyon' && u>.39 && u<.53){
    const envelope=Math.sin(Math.PI*(u-.39)/.14)**2;
    return envelope*(1.55*Math.sin(s/13)+.62*Math.sin(s/8));
  }
  return 0;
}

const PASSAGE_NAMES={
  fair:'Windmill Fair', orchard:'Orchard Arcade', redwall:'Sandstone Narrows', wash:'Red Rock Rally',
  gantry:'Docking Bay', solarsail:'Solar Sail Run', lanterns:'Lantern Alley', metrodeck:'Metro Underpass',
  snowforest:'Snowpine Valley', avalanche:'Avalanche Gallery', surf:'Breaker Bay', cape:'Tropical Falls Leap',
  banyan:'Banyan Tunnel', cascade:'Waterfall Leap', basalt:'Basalt Narrows', lavaflow:'Lava River Run',
  wafers:'Wafer Canyon', taffy:'Taffy Arches', craterrim:'Crater Rim', lander:'Moon Lander Valley',
  goldcanopy:'Golden Canopy', kites:'Kite Parade', prism:'Prism Passage', seracs:'Glacier Spires',
  icevault:'Blue Ice Grotto', icefall:'Frozen Falls', regatta:'Treasure Regatta', rigging:'Galleon Crossing',
  fernvalley:'Giant Fern Valley', fossil:'Fossil Rib Run', gears:'Clockwork Alley', marblerun:'Marble Run',
  motel:'Motel Strip', trestle:'Sunset Trestle', geodes:'Geode Garden', crystalvault:'Amethyst Vault',
  kelp:'Kelp Forest', wreck:'Shipwreck Passage', comets:'Comet Tail Chase', vortex:'Wormhole Jump',
};
// The picker and the in-race location label use the same names.
const highlight={
  meadow:'fair', canyon:'wash', station:'solarsail', city:'lanterns', snow:'avalanche', beach:'cape',
  jungle:'banyan', volcano:'lavaflow', candy:'taffy', moon:'lander', autumn:'goldcanopy', rainbow:'kites',
  ice:'icevault', pirate:'rigging', dino:'fossil', toy:'marblerun', sunset:'trestle',
  crystal:'crystalvault', reef:'wreck', galaxy:'vortex',
};
export const SIGNATURES=Object.fromEntries([...Object.entries(highlight).map(([id,kind])=>[id,PASSAGE_NAMES[kind]]), ...TOUR_EXPANSION.map(course=>[course.id,course.signature])]);
