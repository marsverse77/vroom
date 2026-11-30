// Environmental calls are short acoustic gestures. The middle frequency is the
// turning point of a call, or the centre of the filter for a breath or impact.
const tone = (at, seconds, from, middle, to, level, wave = 'sine') =>
  ({ at, seconds, from, middle, to, level, wave });
const air = (at, seconds, from, middle, to, level, q = .8) =>
  ({ at, seconds, from, middle, to, level, wave: 'noise', q });
const tick = (at, pitch, level) => air(at, .07, pitch, pitch * .77, pitch * .45, level, 1.7);

const calls = {
  finch: [tone(0,.13,1920,2730,2270,.034),tone(.18,.11,2100,3060,2650,.028),tone(.33,.12,2380,1920,1860,.022)],
  mill: [tone(0,.32,270,405,260,.023,'triangle'),air(.08,.22,530,970,370,.11),tick(.39,680,.18)],
  kestrel: [tone(0,.54,1370,1760,1100,.031,'triangle'),tone(.78,.32,1410,1470,980,.015)],
  gravel: [tick(0,880,.29),tick(.08,1340,.21),air(.14,.23,530,1520,470,.18),tick(.24,1750,.22),tick(.34,950,.16)],
  echo: [air(0,.23,800,1250,535,.15),air(.26,.2,610,815,430,.086),air(.52,.18,510,625,360,.042)],
  dish: [tone(0,.16,533,533,528,.023),tone(.28,.18,800,800,793,.019),air(.5,.29,1400,2100,920,.055)],
  servo: [air(0,.58,440,1220,560,.16,1.8),tone(.04,.5,120,238,150,.025,'triangle'),tick(.62,560,.25)],
  sail: [tone(0,.69,345,540,715,.019),tone(.18,.7,511,765,993,.012),air(0,.86,660,1670,2440,.065)],
  neon: [tone(0,.2,920,950,890,.02,'triangle'),tone(.31,.27,680,700,653,.018,'triangle')],
  tram: [air(0,.84,405,1520,580,.21),tone(.09,.67,424,390,288,.032,'triangle'),tone(.1,.65,558,516,380,.016)],
  market: [tone(0,.26,1035,1030,1010,.027),tone(.04,.23,1668,1640,1590,.008),tone(.34,.32,1350,1345,1310,.019)],
  snowdrift: [air(0,1.02,1300,2720,1070,.127),tick(.59,2260,.10)],
  snowslide: [air(0,1.45,250,1050,210,.35),air(.24,.78,1020,2230,730,.14),tick(.76,630,.23)],
  gull: [tone(0,.45,880,1570,918,.045,'triangle'),tone(.5,.62,1150,1390,700,.036,'triangle')],
  breaker: [air(0,1.5,480,2420,840,.26),air(.58,1.23,980,3170,1430,.12)],
  falls: [air(0,1.45,360,2370,1070,.36),air(.48,1.2,780,3240,910,.21)],
  frog: [tone(0,.12,320,554,278,.036,'triangle'),tone(.17,.15,323,530,256,.032,'triangle')],
  toucan: [tone(0,.19,646,974,602,.039,'triangle'),tone(.24,.15,625,787,514,.033,'triangle'),tone(.58,.22,560,724,508,.024)],
  cicada: [air(0,.10,2820,3350,3020,.105,3),air(.16,.12,2860,3420,2950,.108,3),air(.35,.23,2720,3380,3090,.095,3)],
  ember: [tick(0,1900,.21),tick(.13,3100,.13),tick(.39,1630,.14)],
  magma: [air(0,.45,175,640,215,.34),tone(0,.31,104,159,74,.049,'triangle'),air(.53,.23,210,515,150,.27)],
  fizz: [air(0,.39,1260,3540,1890,.14),tick(.36,2810,.15),tone(.49,.08,520,780,1460,.028)],
  stretch: [tone(0,.58,314,844,410,.033,'triangle'),tone(.51,.34,442,248,649,.029)],
  crunch: [tick(0,1450,.27),tick(.055,2250,.22),tick(.14,1860,.16)],
  beacon: [tone(0,.19,475,475,475,.027),tone(.32,.19,706,706,706,.023)],
  rim: [air(0,.75,200,480,162,.14,2),tone(.1,.46,175,145,87,.018)],
  thruster: [air(0,.89,310,1290,390,.22),tone(0,.69,122,186,93,.022,'triangle')],
  leaves: [air(0,.32,1200,2640,1280,.16),air(.38,.49,780,2030,1050,.15),tick(.7,1700,.12)],
  kite: [air(0,.68,1150,2570,1500,.1,2),tone(.06,.52,1130,1690,1380,.021)],
  prism: [tone(0,.59,941,951,947,.023),tone(.22,.63,1412,1425,1420,.018),tone(.44,.58,1882,1901,1894,.012)],
  iceping: [tone(0,.53,1850,1230,1180,.028),tone(.08,.4,2180,1940,1910,.012),tick(0,3100,.18)],
  drip: [tone(0,.14,690,1300,1390,.034),tone(.27,.13,625,1180,1260,.015),tone(.54,.12,600,1120,1200,.008)],
  icefall: [air(0,1.2,740,2500,930,.21),tick(.26,2250,.26),tone(.36,.7,1890,1500,1420,.025)],
  harbor: [tone(0,.91,166,183,164,.045,'triangle'),tone(.03,.88,231,251,227,.029,'triangle')],
  buoy: [tone(0,.72,717,711,706,.032),tone(0,.45,1690,1662,1650,.011),tone(.75,.6,708,704,700,.019)],
  rope: [tone(0,.33,355,574,312,.03,'triangle'),air(.02,.27,610,1430,480,.11,2),tone(.44,.24,342,486,271,.024,'triangle')],
  sauropod: [tone(0,1.13,198,308,147,.044,'triangle'),tone(.15,.82,302,420,223,.019),air(.17,.64,390,760,320,.07)],
  fossil: [tone(0,.12,452,281,227,.052,'triangle'),tone(.16,.095,715,499,445,.035,'triangle'),tone(.4,.18,510,318,260,.042,'triangle')],
  cogs: [tick(0,1950,.24),tick(.13,760,.24),tick(.31,1960,.19),tick(.44,730,.23)],
  marbles: [tone(0,.16,731,495,453,.039),tone(.19,.11,865,628,560,.036),tone(.33,.083,1010,705,690,.031),tone(.44,.06,1190,840,760,.024)],
  cricket: [tone(0,.075,2910,3150,3020,.019,'triangle'),tone(.12,.084,2880,3180,3000,.018,'triangle'),tone(.25,.11,2920,3200,3020,.017,'triangle')],
  diner: [tone(0,.35,767,765,757,.027,'triangle'),tone(.27,.47,590,585,581,.024,'triangle')],
  train: [tone(0,.92,395,433,360,.033,'triangle'),tone(.03,.88,480,517,436,.023),air(0,.84,820,1340,740,.078)],
  geode: [tone(0,.77,1328,1314,1310,.029),tone(.015,.48,2370,2340,2330,.014),tone(.7,.58,1740,1717,1710,.017)],
  bubbles: [tone(0,.16,303,590,720,.047),tone(.21,.12,512,885,1140,.033),tone(.48,.18,346,659,775,.038)],
  hull: [tone(0,.8,180,285,142,.03,'triangle'),air(.1,.62,320,810,365,.14,2),tone(.63,.49,226,308,164,.021)],
  comet: [air(0,.61,2050,3170,1070,.11),tone(.02,.58,1740,1300,610,.023)],
  canalBell: [tone(0,.94,516,514,509,.027),tone(.01,.63,1286,1270,1260,.012),tone(.42,.73,771,767,762,.025)],
  hornbill: [tone(0,.17,449,756,523,.037,'triangle'),tone(.19,.15,375,610,474,.032,'triangle'),tone(.58,.39,427,671,398,.023)],
  fjordCreak: [tone(0,.68,292,356,246,.027,'triangle'),air(.15,.55,420,830,510,.09,1.8),tick(.7,720,.15)],
  bambooKnock: [tone(0,.13,734,577,513,.047,'triangle'),tone(.17,.11,948,805,721,.035),tone(.43,.17,649,543,431,.035,'triangle')],
  escapement: [tick(0,1590,.18),tick(.29,710,.23),tone(.59,.31,405,404,395,.021),tick(.60,1590,.17)],
  steamJet: [air(0,1.13,390,2410,1270,.275,1),air(.19,.78,1160,3180,1870,.115),tone(.06,.36,122,190,139,.019)],
  shear: [tick(0,2330,.18),tick(.09,1290,.19),air(.31,.28,1330,2150,1150,.092)],
  burner: [air(0,1.03,230,1730,405,.25),air(.23,.53,530,2260,790,.16),tick(.02,2080,.1)],
  spore: [tone(0,.59,881,889,870,.028),tone(.23,.69,1111,1090,1080,.022),tone(.51,.62,1480,1455,1442,.014)],
  cableHoist: [tone(0,.67,232,339,258,.027,'triangle'),air(.04,.59,480,1130,690,.158,2),tick(.69,640,.24)],
  sandFlute: [air(0,1.03,740,1740,905,.126,1.8),tone(.04,.61,600,788,620,.019),tone(.3,.39,880,1010,903,.011)],
  peeper: [tone(0,.19,1680,2170,2020,.032),tone(.31,.17,1580,1960,1830,.027),tone(.69,.11,1340,1800,1600,.019)],
  steamWhistle: [tone(0,.85,480,545,533,.034,'triangle'),tone(.02,.81,609,681,668,.024),air(0,.94,940,1740,1060,.114)],
  reedbird: [tone(0,.15,1540,2380,2050,.03),tone(.18,.15,1660,2490,2110,.028),tone(.54,.20,2100,2670,2190,.023)],
  domeRelay: [tone(0,.18,522,522,521,.028),tone(.29,.18,784,784,783,.018),tick(.59,970,.13)],
  camelBell: [tone(0,.37,978,970,962,.029,'triangle'),tone(.015,.34,1550,1533,1502,.013),tone(.43,.44,802,794,781,.025)],
  calliope: [tone(0,.25,659,667,657,.027,'triangle'),tone(.27,.24,784,791,783,.026),tone(.54,.36,988,997,983,.023,'triangle')],
  rootSplash: [air(0,.41,430,1820,810,.18),tone(.11,.14,394,733,870,.035),tone(.47,.09,590,810,970,.022)],
  stoneWedge: [tick(0,2320,.28),tone(.012,.30,613,534,497,.026,'triangle'),tick(.47,1980,.22),tone(.49,.28,540,490,449,.027)],
  farThunder: [air(0,1.48,160,383,120,.28),tone(.12,.71,88,108,74,.026),air(.55,.88,297,560,195,.13)],
  gardenBell: [tone(0,1.04,610,605,598,.034),tone(.01,.78,966,958,947,.015),tone(.04,.44,1617,1609,1580,.009)],
  mantaWash: [air(0,1.20,142,530,213,.175,.68),tone(.09,.84,199,286,193,.023),tone(.48,.54,281,360,268,.014)],
  sailcloth: [air(0,.31,1090,2370,1410,.17),air(.33,.22,1050,2080,1210,.12),tick(.56,1510,.13)],
  honeyBee: [tone(0,.73,265,317,244,.022,'triangle'),tone(.04,.61,528,630,486,.009,'triangle'),air(.08,.52,795,1195,780,.056,2)],
  padVent: [air(0,1.14,379,1580,708,.22),tone(.16,.59,127,152,115,.021,'triangle'),tick(.96,1340,.12)],
  clayClink: [tone(0,.21,992,939,912,.033),tone(.08,.16,1341,1250,1227,.023),tone(.38,.28,744,723,702,.032)],
  woodpecker: [tick(0,1180,.24),tick(.09,1290,.21),tick(.17,1320,.19),tick(.25,1350,.18),tick(.32,1400,.16)],
  bladeWash: [air(0,.69,340,1180,412,.162),air(.78,.60,375,1060,407,.118)],
  iceRadar: [tone(0,.16,717,733,744,.024),tone(.33,.21,1075,1100,1120,.022),air(.61,.52,1280,2670,1470,.094,2)],
  paperFold: [air(0,.14,1340,2960,1440,.175,1.4),tick(.09,2050,.15),air(.21,.29,1120,2430,1260,.159),tick(.51,1900,.093)],
  portal: [tone(0,1.03,135,320,810,.043,'triangle'),tone(.14,.92,205,476,1190,.025),air(.25,.89,380,1750,3260,.21)],
};

// Air colour (Hz), level and swell period distinguish quiet stretches between
// landmarks. Only the space, mechanical and subterranean worlds have a drone.
const bed = (color, level, swell, call, drone = 0) => ({color, level, swell, call, drone});
const worlds = {
  meadow: bed(1550,.086,6.3,'finch'),      canyon: bed(560,.135,4.9,'kestrel'),
  station: bed(460,.085,7.4,'dish',98),     city: bed(840,.106,5.7,'neon',123),
  snow: bed(1580,.102,8.1,'snowdrift'),    beach: bed(850,.225,4.2,'gull'),
  jungle: bed(2110,.117,7.2,'cicada'),     volcano: bed(315,.18,3.7,'ember',74),
  candy: bed(1770,.073,5.1,'fizz'),        moon: bed(365,.069,9.1,'beacon',143),
  autumn: bed(1710,.116,5.4,'leaves'),     rainbow: bed(2270,.085,7.8,'kite'),
  ice: bed(1170,.097,6.9,'iceping'),       pirate: bed(670,.154,4.8,'harbor'),
  dino: bed(1150,.115,6.1,'sauropod'),     toy: bed(1020,.077,3.6,'marbles'),
  sunset: bed(1290,.090,6.7,'cricket'),    crystal: bed(740,.071,8.4,'drip',196),
  reef: bed(355,.155,5.9,'bubbles'),       galaxy: bed(520,.083,8.8,'comet',110),
  lantern: bed(734,.107,6.2,'canalBell'),       safari: bed(1230,.123,5.2,'hornbill'),
  aurora: bed(1070,.094,8.6,'fjordCreak'),      bamboo: bed(1730,.099,6.7,'bambooKnock'),
  clockwork: bed(815,.074,4.3,'escapement',98), geyser: bed(989,.142,5.1,'steamJet'),
  vineyard: bed(1830,.087,6.8,'shear'),         balloon: bed(1470,.108,8.3,'burner'),
  mushroom: bed(603,.071,8.1,'spore',164),      harbor: bed(723,.147,5.4,'cableHoist'),
  pyramid: bed(915,.104,8.0,'sandFlute'),       bayou: bed(1410,.112,7.1,'peeper'),
  alpine: bed(1680,.099,7.7,'steamWhistle'),    tulip: bed(1880,.084,6.5,'reedbird'),
  observatory: bed(1170,.066,9.3,'domeRelay'),  oasis: bed(1140,.110,6.4,'camelBell'),
  carnival: bed(1270,.089,4.4,'calliope'),      mangrove: bed(915,.142,5.7,'rootSplash'),
  quarry: bed(658,.121,5.3,'stoneWedge'),       thunder: bed(525,.158,8.7,'farThunder'),
  sakura: bed(1640,.079,7.3,'gardenBell'),      kelp: bed(308,.148,7.9,'mantaWash'),
  salt: bed(1520,.122,8.2,'sailcloth'),         honey: bed(1590,.078,5.5,'honeyBee'),
  rocket: bed(675,.105,5.6,'padVent',88),       pottery: bed(1230,.089,5.8,'clayClink'),
  redwood: bed(1340,.120,7.5,'woodpecker'),     turbine: bed(898,.137,4.9,'bladeWash'),
  geysermoon: bed(430,.075,8.5,'iceRadar',127), paper: bed(1950,.077,4.8,'paperFold'),
};

// Air colour and gain multipliers are blended by position before each entrance.
// Distances are attached to the same passage objects as the rendered scenery.
const site = (call, color, gain, jumpCall) => ({call, color, gain, jumpCall});
const sites = {
  fair: site('mill',.8,1.08),             orchard: site('finch',.73,.83),
  redwall: site('echo',.66,1.16),         wash: site('gravel',1.95,1.47),
  gantry: site('servo',.72,1.30),         solarsail: site('sail',2.16,.94),
  lanterns: site('market',1.47,.96),      metrodeck: site('tram',.57,1.34),
  snowforest: site('snowdrift',.75,.8),   avalanche: site('snowslide',.54,1.53),
  surf: site('breaker',1.45,1.28),        cape: site('gull',1.68,1.5,'falls'),
  banyan: site('toucan',.49,.83),         cascade: site('frog',.81,1.9,'falls'),
  basalt: site('ember',1.71,1.12),        lavaflow: site('magma',.71,1.44),
  wafers: site('crunch',.85,1.10),        taffy: site('stretch',1.27,.82),
  craterrim: site('rim',.52,.86),         lander: site('thruster',1.84,1.31),
  goldcanopy: site('leaves',1.28,1.20),   kites: site('kite',.82,1.22),
  prism: site('prism',1.28,.80),          seracs: site('iceping',1.3,1.06),
  icevault: site('drip',.47,.71),         icefall: site('iceping',1.33,1.38,'icefall'),
  regatta: site('buoy',1.24,1.14),        rigging: site('rope',.84,1.18),
  fernvalley: site('sauropod',.64,1.14),  fossil: site('fossil',1.21,.91),
  gears: site('cogs',1.37,1.05),          marblerun: site('marbles',.78,1.14),
  motel: site('diner',.82,.78),           trestle: site('train',.64,1.26),
  geodes: site('geode',1.24,.86),         crystalvault: site('prism',.66,1.05),
  kelp: site('bubbles',.79,1.16),         wreck: site('hull',.57,.81),
  comets: site('comet',1.72,1.06),        vortex: site('sail',2.12,1.43,'portal'),
};

// The touring circuits reuse road construction types. Their local sound follows
// the named location (a bamboo nursery and a dinosaur valley share a canopy).
const tourSites = {
  lantern: ['canalBell','buoy','canalBell'], safari: ['hornbill','gravel','echo'],
  aurora: ['fjordCreak','iceping','snowdrift'], bamboo: ['bambooKnock','rope','reedbird'],
  clockwork: ['escapement','cogs','servo'], geyser: ['steamJet','ember','steamJet'],
  vineyard: ['shear','finch','leaves'], balloon: ['burner','kite','rope'],
  mushroom: ['spore','drip','spore'], harbor: ['harbor','cableHoist','tram'],
  pyramid: ['sandFlute','gravel','echo'], bayou: ['peeper','frog','rootSplash'],
  alpine: ['snowdrift','steamWhistle','icefall'], tulip: ['reedbird','mill','leaves'],
  observatory: ['domeRelay','servo','comet'], oasis: ['camelBell','rootSplash','sandFlute'],
  carnival: ['calliope','marbles','cogs'], mangrove: ['rootSplash','buoy','rope'],
  quarry: ['gravel','stoneWedge','cableHoist'], thunder: ['rope','farThunder','sailcloth'],
  sakura: ['finch','gardenBell','leaves'], kelp: ['mantaWash','bubbles','hull'],
  salt: ['sailcloth','gravel','kite'], honey: ['honeyBee','honeyBee','stretch'],
  rocket: ['padVent','servo','thruster'], pottery: ['clayClink','ember','clayClink'],
  redwood: ['woodpecker','leaves','echo'], turbine: ['bladeWash','mill','sailcloth'],
  geysermoon: ['iceRadar','icefall','steamJet'], paper: ['paperFold','kite','paperFold'],
};

const noiseCache = new WeakMap();
function sharedNoise(context) {
  if (noiseCache.has(context)) return noiseCache.get(context);
  const rate = 16000;
  const buffer = context.createBuffer(1, 2 * rate, rate);
  const data = buffer.getChannelData(0);
  let state = 2751631;
  for (let i = 0; i < data.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = state / 2147483648 - 1;
  }
  noiseCache.set(context, buffer);
  return buffer;
}

const silent = {update() {}, stop() {}};
const MAX_CALL_VOICES = 8;
export function createTrackAmbience(context, destination, track) {
  const world = worlds[track?.theme?.id];
  if (!world || !context || !destination) return silent;
  const output = context.createGain();
  const wind = context.createBufferSource();
  const color = context.createBiquadFilter();
  const airLevel = context.createGain();
  const noise = sharedNoise(context);
  const created = context.currentTime;
  output.gain.value = 0;
  output.gain.setTargetAtTime(1, created, .12);
  output.connect(destination);
  const roadside = context.createStereoPanner?.();
  roadside?.connect(output);
  wind.buffer = noise;
  wind.loop = true;
  color.type = 'bandpass';
  color.Q.value = .58;
  color.frequency.value = world.color;
  airLevel.gain.value = 0;
  wind.connect(color).connect(airLevel).connect(output);
  wind.start();
  const drone = world.drone ? context.createOscillator() : null;
  const droneLevel = drone && context.createGain();
  if (drone) {
    drone.type = 'sine';
    drone.frequency.value = world.drone;
    droneLevel.gain.value = .018;
    drone.connect(droneLevel).connect(output);
    drone.start();
  }

  const sections = track.passages.map((p, index) => {
    const structure = sites[p.kind] ?? site(world.call, 1, 1);
    const localCall = tourSites[track.theme.id]?.[index];
    const settings = localCall ? {...structure, call: localCall} : structure;
    const takeoff = settings.jumpCall && track.jumps.find(j => j.s >= p.start && j.s < p.end);
    return {...p, settings, trigger: takeoff ? takeoff.s - 8 : null};
  });
  const voices = new Set();
  let nextUpdate = 0, nextCall = 0, lastDistance = null, lastSection = null;
  let closed = false;
  function playCall(name, now, pitch, level, pan) {
    roadside?.pan.setTargetAtTime(pan, now, .065);
    for (const part of calls[name]) {
      if (voices.size >= MAX_CALL_VOICES) return;
      const isAir = part.wave === 'noise';
      const voice = isAir ? context.createBufferSource() : context.createOscillator();
      const filter = isAir && context.createBiquadFilter();
      const gain = context.createGain();
      const start = now + part.at + .006;
      const end = start + part.seconds;
      let frequency;
      if (isAir) {
        voice.buffer = noise;
        voice.loop = true;
        filter.type = 'bandpass';
        filter.Q.value = part.q;
        frequency = filter.frequency;
        voice.connect(filter).connect(gain);
      } else {
        voice.type = part.wave;
        frequency = voice.frequency;
        voice.connect(gain);
      }
      frequency.setValueAtTime(part.from * pitch, start);
      frequency.exponentialRampToValueAtTime(part.middle * pitch, start + part.seconds * .45);
      frequency.exponentialRampToValueAtTime(part.to * pitch, end);
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0, start);
      const attack = isAir ? Math.min(.22, part.seconds * .2) : Math.min(.09, part.seconds * .12);
      gain.gain.linearRampToValueAtTime(part.level * level, start + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, end);
      gain.connect(roadside ?? output);
      voices.add(voice);
      voice.onended = () => {
        voices.delete(voice);
        voice.disconnect();
        if (filter) filter.disconnect();
        gain.disconnect();
      };
      if (isAir) voice.start(start, (start * 1.37) % noise.duration);
      else voice.start(start);
      voice.stop(end + .01);
    }
  }

  function update(distance, speed) {
    const now = context.currentTime;
    if (closed || now < nextUpdate || !Number.isFinite(distance) || !Number.isFinite(speed)) return;
    nextUpdate = now + .14;
    const s = ((distance % track.length) + track.length) % track.length;
    const edge = 29;
    const section = sections.find(p => s >= p.start - edge && s < p.end + edge);
    const mix = section ? Math.max(0, Math.min(1, (s - section.start + edge) / edge, (section.end + edge - s) / edge)) : 0;
    const area = section?.settings;
    const zone = track.zone(s);
    const swell = (Math.sin((now - created) * 2 * Math.PI / world.swell) + 1) * .5;
    const terrainColor = zone.terrain === 'tunnel' ? .63 : 1;
    const ground = zone.surface === 'dirt' ? 1 + Math.min(.2, Math.max(0, speed) / 240) : 1;
    const colorRatio = 1 + mix * ((area?.color ?? 1) - 1);
    const volumeRatio = 1 + mix * ((area?.gain ?? 1) - 1);
    color.frequency.setTargetAtTime(world.color * colorRatio * terrainColor * (.79 + swell * .42), now, .2);
    airLevel.gain.setTargetAtTime(world.level * volumeRatio * ground * (.43 + swell * .57), now, .2);
    if (drone) {
      drone.frequency.setTargetAtTime(world.drone * (1 + .015 * swell + .03 * mix), now, .27);
    }

    // Calls belong to a position in the world. Reversing or parking at an
    // entrance cannot repeatedly retrigger the landmark. A seek skips missed cues.
    const inside = section && s >= section.start && s < section.end ? section : null;
    const moving = speed > 3;
    const pitch = .94 + .12 * Math.abs(Math.sin(s * .013));
    if (inside?.trigger != null && lastDistance != null && moving &&
        lastDistance < inside.trigger && s >= inside.trigger && s - lastDistance < 55) {
      playCall(inside.settings.jumpCall, now, 1, 1.17, 0);
      nextCall = now + 2.2;
    } else if (moving && ((inside && inside !== lastSection) || now >= nextCall)) {
      playCall(inside?.settings.call || world.call, now, pitch, 1, .46 * Math.sin(s * .043 + 1));
      const spacing = inside?.kind === 'wash' ? 44 : 130;
      nextCall = now + 1.05 + spacing / Math.max(19, speed) + .78 * Math.abs(Math.sin(s * .029));
    }
    lastSection = inside;
    lastDistance = s;
  }
  function stop() {
    if (closed) return;
    closed = true;
    const now = context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(0, now, .012);
    const end = now + .08;
    // The bed owns the bus. It finishes last, after the short release on all calls.
    wind.onended = () => {
      wind.disconnect();
      color.disconnect();
      airLevel.disconnect();
      drone?.disconnect();
      droneLevel?.disconnect();
      roadside?.disconnect();
      output.disconnect();
    };
    for (const source of voices) source.stop(end);
    drone?.stop(end);
    wind.stop(end + .01);
  }
  return {update, stop};
}
