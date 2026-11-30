// Original toy-racer Foley. Layers are mixed once at 24 kHz; replaying a cue
// schedules one short sample regardless of the number of notes or fragments.
const sampleRate = 24000;
const tableSize = 2048;
const sine = Float32Array.from({length: tableSize}, (_, i) => Math.sin(2 * Math.PI * i / tableSize));
const wave = phase => sine[Math.floor(phase) & (tableSize - 1)];

const materials = {
  rubber: ['tire', 'harborBuoy', 'polarBuoy', 'coneCluster'],
  wood: ['supplyCrate', 'appleCrate', 'coconutCrate', 'rumCask', 'treasureChest', 'toyBlocks'],
  stone: ['sandstone', 'mossRock', 'fossilRock', 'moonRock', 'cometRock', 'lavaRock'],
  glass: ['iceCrystal', 'amethyst', 'emberCrystal', 'caveLantern', 'pearlShell'],
  soft: ['hayBale', 'pumpkins', 'snowBuddy'],
  shell: ['speckledEggs', 'clayJar'],
  metal: ['slalomSign', 'windmillSign', 'dinerSign', 'surveySign', 'satelliteDish'],
  electric: ['powerCell', 'neonSign', 'starBeacon'],
  sweet: ['gumdrops', 'wrappedSweet', 'peppermint'],
  toy: ['pinwheel', 'rainbowDrum'],
};
const materialFor = new Map(Object.entries(materials).flatMap(([surface, kinds]) => kinds.map(kind => [kind, surface])));

// at, duration, starting and ending frequency, amplitude. Relative layer
// amplitudes control the texture. Each finished sample has its own mix level.
const cues = {
  select(s) {
    s.tone('wood', 0, .07, 735, 580, .8);
    s.tone('bell', .019, .064, 1050, 1250, .25);
  },
  confirm(s) {
    s.tone('wood', 0, .095, 540, 580, .7);
    s.tone('bell', .052, .14, 865, 880, .76);
  },
  back(s) {
    s.tone('wood', 0, .075, 700, 585, .63);
    s.tone('body', .043, .09, 435, 325, .7);
  },
  paint(s) {
    s.air(0, .095, 3100, 1000, .99, .012);
    s.tone('body', .039, .09, 340, 520, .61);
    s.tone('bell', .087, .079, 1090, 1270, .32);
  },
  launch(s) {
    s.air(0, .19, 490, 2100, .68, .054);
    s.tone('reed', 0, .16, 155, 365, .72);
    s.tone('wood', .089, .105, 585, 640, .45);
    s.tone('bell', .16, .18, 890, 930, .55);
  },
  count(s) {
    s.tone('reed', 0, .14, 434, 440, .70);
    s.tone('body', .004, .12, 870, 880, .33);
    s.tone('wood', 0, .047, 183, 118, .54);
  },
  go(s) {
    s.tone('reed', 0, .32, 778, 784, .81);
    s.tone('reed', .015, .31, 584, 588, .40);
    s.tone('body', 0, .17, 160, 68, .67);
    s.air(.006, .21, 1100, 3100, .37, .035);
  },
  star(s) {
    s.tone('bell', 0, .115, 1108, 1108, .71);
    s.tone('bell', .042, .22, 1661, 1661, .67);
    s.tone('body', .047, .13, 831, 831, .23);
  },
  pad(s) {
    s.air(0, .28, 650, 3600, .88, .077);
    s.tone('reed', 0, .14, 148, 470, .70);
    s.tone('wood', .062, .14, 475, 705, .55);
    s.tone('bell', .128, .18, 820, 1130, .34);
  },
  boost(s) {
    s.tone('body', 0, .23, 180, 63, .92);
    s.air(0, .12, 1900, 460, .94);
    s.air(.055, .48, 510, 3500, 1.20, .11);
    s.tone('reed', .042, .29, 114, 390, .36);
  },
  bump(s) {
    s.tone('body', .002, .19, 250, 76, 1);
    s.air(0, .13, 2600, 520, 1.05);
    s.tone('reed', .045, .16, 720, 320, .29);
    s.tone('wood', .108, .105, 260, 115, .34);
  },
  jump(s) {
    s.air(0, .37, 700, 3250, .95, .082);
    s.tone('body', 0, .17, 210, 94, .66);
    s.tone('bell', .051, .23, 405, 780, .35);
  },
  snapshot(s) {
    // The camera blades, spring return and tiny foil glint have separate attacks.
    s.air(0, .024, 5200, 2000, 1.45);
    s.tone('wood', .003, .052, 1120, 510, .58);
    s.air(.053, .038, 3300, 1000, 1.22);
    s.tone('body', .055, .064, 360, 250, .64);
    s.tone('bell', .094, .19, 1480, 1480, .22);
  },
  spin(s) {
    s.air(0, .18, 980, 3820, .95, .058);
    s.air(.17, .26, 3400, 900, .85, .052);
    s.tone('bell', 0, .18, 715, 1250, .37);
    s.tone('body', .16, .22, 1090, 555, .39);
  },
  land(s) {
    s.tone('body', 0, .16, 147, 56, .96);
    s.air(.003, .09, 2100, 380, .88);
    s.tone('wood', .065, .086, 238, 142, .33);
  },
  win(s) {
    // Syncopated two-bar finish sting, with a horn answer above the bass drum.
    for (const [at, hz, span] of [[0, 523, .14], [.118, 659, .17], [.297, 784, .11],
      [.399, 1047, .27], [.699, 880, .12], [.817, 1175, .17], [1.008, 1047, .46]]) {
      s.tone('reed', at, span, hz * .979, hz, .48);
      s.tone('bell', at + .007, span + .035, hz * 2, hz * 2, .20);
    }
    for (const [at, hz] of [[0, 131], [.30, 196], [.60, 175], [.82, 196], [1.008, 131]]) {
      s.tone('body', at, .27, hz * 1.13, hz, .67);
    }
    s.tone('reed', 1.013, .39, 652, 659, .31);
    s.air(.26, .047, 3500, 1550, .56);
    s.air(.77, .055, 3400, 1570, .61);
    s.air(1.01, .27, 4500, 2500, .53);
  },
};
const impacts = {
  rubber(s) {
    s.tone('body', 0, .19, 214, 79, .94);
    s.tone('reed', .062, .107, 635, 918, .39);
    s.tone('body', .146, .145, 167, 87, .45);
    s.air(0, .055, 1570, 700, .63);
  },
  wood(s) {
    for (const [at, hz, level] of [[0, 540, .96], [.033, 980, .56], [.079, 665, .47], [.153, 810, .32]]) {
      s.tone('wood', at, .10, hz, hz * .61, level);
      s.air(at, .041, 2900, 950, level);
    }
  },
  stone(s) {
    s.tone('body', 0, .17, 192, 71, .99);
    s.air(0, .14, 1300, 570, 1.3);
    for (const [at, hz] of [[.043, 490], [.084, 307], [.151, 560], [.215, 395]]) {
      s.tone('wood', at, .063, hz, hz * .80, .40 - at);
      s.air(at, .044, 2250, 700, .73 - 2 * at);
    }
  },
  glass(s) {
    s.air(0, .064, 4300, 2100, 1.1);
    for (const [at, hz] of [[0, 1050], [.014, 1710], [.048, 2240], [.092, 1410], [.16, 1880]]) {
      s.tone('bell', at, .18, hz, hz * .987, .63 - 2 * at);
    }
  },
  soft(s) {
    s.tone('body', 0, .174, 170, 70, .90);
    s.air(0, .18, 1400, 435, 1.25);
    s.air(.08, .12, 2350, 710, .62);
  },
  shell(s) {
    s.tone('wood', 0, .14, 645, 508, .86);
    s.air(0, .055, 3820, 1090, 1.03);
    s.tone('bell', .021, .079, 1110, 940, .48);
    s.tone('wood', .079, .095, 730, 665, .43);
    s.tone('wood', .143, .061, 1170, 945, .26);
  },
  metal(s) {
    s.air(0, .083, 3420, 980, .92);
    s.tone('bell', 0, .27, 490, 455, .81);
    s.tone('reed', .005, .125, 793, 720, .43);
    s.tone('bell', .114, .16, 658, 613, .36);
  },
  electric(s) {
    s.air(0, .083, 4300, 1100, 1.24);
    s.tone('reed', 0, .126, 1110, 185, .72);
    s.tone('bell', .069, .088, 1000, 720, .46);
    s.tone('bell', .15, .15, 1360, 410, .31);
  },
  sweet(s) {
    for (const [at, hz, level] of [[0, 510, .82], [.051, 675, .67], [.106, 830, .49]]) {
      s.tone('body', at, .092, hz, hz * .43, level);
      s.tone('bell', at + .005, .043, hz * 2, hz * 1.6, .18);
    }
  },
  toy(s) {
    s.tone('body', 0, .18, 356, 128, .9);
    s.tone('wood', .052, .12, 625, 513, .67);
    s.tone('wood', .125, .15, 880, 740, .49);
    s.air(0, .049, 2100, 1090, .49);
  },
};

const peaks = {select:.14, confirm:.16, back:.14, paint:.15, launch:.21, count:.23,
  go:.28, star:.20, pad:.24, boost:.28, bump:.27, jump:.20, snapshot:.23, spin:.19, land:.21, win:.29};
const priority = {win:3, go:2, snapshot:2, boost:2, pad:2, break:2, bump:2};
const minInterval = {select:.042, back:.042, confirm:.055, paint:.045, boost:.22, bump:.085, break:.055, land:.12};

function renderCue(context, key) {
  const draw = cues[key] || impacts[key];
  if (!draw) return;
  const layers = [];
  const pen = {
    tone: (type, ...params) => layers.push([type, ...params]),
    air: (...params) => layers.push(['air', ...params]),
  };
  draw(pen);
  const duration = Math.max(...layers.map(([, at, span]) => at + span));
  const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate) + 1, sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 497;
  for (const [type, at, span, start, end, amp, fadeIn] of layers) {
    const offset = Math.round(at * sampleRate);
    const length = Math.round(span * sampleRate);
    const attack = Math.max(1, Math.round((fadeIn ?? (type === 'reed' ? .011 : .002)) * sampleRate));
    let hz = start, phase = 0, low = 0, high = 0;
    const hzStep = (end - start) / length;
    for (let i = 0; i < length; i++, hz += hzStep) {
      const tail = 1 - i / length;
      const envelope = Math.min(1, i / attack) * tail * tail;
      let signal;
      if (type === 'air') {
        // Subtract two low-passes for a moving band of rush or debris.
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        const random = seed / 2147483648;
        const cutoff = hz / (hz + sampleRate / (2 * Math.PI));
        high += cutoff * (random - high);
        low += cutoff * .23 * (random - low);
        signal = (high - low) * 1.8;
      } else {
        phase += hz * tableSize / sampleRate;
        signal = wave(phase);
        if (type === 'wood') signal += .53 * tail * tail * wave(phase * 2.74);
        if (type === 'bell') signal += .32 * tail * wave(phase * 2.01) + .19 * tail * tail * wave(phase * 3.84);
        if (type === 'reed') signal += .38 * wave(phase * 2) + .20 * tail * wave(phase * 3);
        if (type === 'body') signal += .22 * tail * wave(phase * 2);
      }
      data[offset + i] += signal * envelope * amp;
    }
  }
  let peak = .001;
  for (const value of data) peak = Math.max(peak, Math.abs(value));
  const scale = (peaks[key] ?? .25) / peak;
  for (let i = 0; i < data.length; i++) data[i] *= scale;
  return buffer;
}

export function createArcadeSfx(context, output) {
  const samples = new Map(), lastPlay = new Map(), voices = new Set();
  let variation = 0, consecutiveStars = 0;
  const timers = globalThis;
  let idleJob = null;

  function sample(key) {
    if (!samples.has(key)) samples.set(key, renderCue(context, key));
    return samples.get(key);
  }
  // Spend spare menu frames baking the racetrack sounds. A cue can also play
  // immediately on the first tap or in browsers without idle callbacks.
  const warm = [...Object.keys(cues).filter(key => key !== 'win'), ...Object.keys(impacts), 'win'];
  function warmNext(deadline) {
    idleJob = null;
    while (warm.length && samples.has(warm[0])) warm.shift();
    if (!warm.length) return;
    if (deadline.timeRemaining() >= 5) sample(warm.shift());
    idleJob = timers.requestIdleCallback(warmNext);
  }
  function stopVoice(voice, cancel) {
    if (!voices.delete(voice)) return;
    voice.source.onended = null;
    if (cancel) voice.source.stop();
    voice.source.disconnect();
    voice.pan?.disconnect();
  }
  function play(cue, {kind, pan = 0} = {}) {
    const key = cue === 'break' ? materialFor.get(kind) ?? 'wood' : cue;
    if (!Object.hasOwn(cues, key) && !Object.hasOwn(impacts, key)) return;
    const now = context.currentTime;
    const previous = lastPlay.get(cue) ?? -Infinity;
    if (now - previous < (minInterval[cue] ?? 0)) return;
    const importance = priority[cue] ?? 1;
    if (voices.size >= 6) {
      let quietest;
      for (const voice of voices) {
        if (!quietest || voice.importance < quietest.importance) quietest = voice;
      }
      if (quietest.importance > importance) return;
      stopVoice(quietest, true);
    }
    if (warm.length && idleJob === null && timers.requestIdleCallback) idleJob = timers.requestIdleCallback(warmNext);
    const source = context.createBufferSource();
    source.buffer = sample(key);
    if (cue === 'star') {
      consecutiveStars = now - previous < .77 ? (consecutiveStars + 1) % 4 : 0;
      source.playbackRate.value = [1, 1.1225, 1.2599, 1.4983][consecutiveStars];
    } else if (['break', 'bump', 'land', 'paint'].includes(cue)) {
      source.playbackRate.value = [1, .95, 1.07, .98][variation++ % 4];
    }
    const panner = Number.isFinite(pan) && Math.abs(pan) > .015 && context.createStereoPanner ? context.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-.8, Math.min(.8, pan));
      source.connect(panner).connect(output);
    } else source.connect(output);
    const voice = {source, pan:panner, importance};
    voices.add(voice);
    source.onended = () => stopVoice(voice, false);
    lastPlay.set(cue, now);
    source.start();
  }
  function stop() {
    for (const voice of voices) stopVoice(voice, true);
    lastPlay.clear();
    if (idleJob !== null) timers.cancelIdleCallback(idleJob);
    idleJob = null;
  }
  return {play, stop};
}
