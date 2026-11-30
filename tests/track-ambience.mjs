// Exercise actual Web Audio rendering, including the audio automation clock,
// without needing GPU acceleration, a sound device or a running development server.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {TRACKS} from '../web/src/content.js';
import {createTrack} from '../web/src/track.js';

const source = await readFile(new URL('../web/src/track-ambience.js', import.meta.url), 'utf8');
const moduleURL = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const executablePath = process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined;
const browser = await chromium.launch({headless: true, executablePath});
try {
  const page = await browser.newPage();
  const sampleRate = 24000;
  const traces = new Set();
  const takeoffs = new Set(['cape', 'cascade', 'icefall', 'vortex']);
  for (const theme of TRACKS) {
    const {length, passages, jumps, zones} = createTrack(theme);
    const events = [{s: 0, at: 0}];
    const launchEvents = [];
    for (const passage of passages) {
      events.push({s: passage.start + 2, at: events.length * 2.2});
      const jump = jumps.find(j => j.s >= passage.start && j.s < passage.end);
      if (takeoffs.has(passage.kind) && jump) {
        events.push({s: jump.s - 10, at: events.length * 2.2});
        launchEvents.push(events.length);
        events.push({s: jump.s, at: events.at(-1).at + .25});
      }
    }
    const render = async (activeJumps) => page.evaluate(async (args) => {
      const {createTrackAmbience} = await import(args.moduleURL);
      const {length, zones, events, sampleRate} = args;
      const track = {
        theme: {id: args.id}, length, jumps: args.jumps, passages: args.passages,
        zone: s => zones.find(zone => s >= zone.start && s < zone.end) || zones[0],
      };
      const stopAt = events.at(-1).at + 1.85;
      const ctx = new OfflineAudioContext(1, Math.ceil((stopAt + .42) * sampleRate), sampleRate);
      const sound = createTrackAmbience(ctx, ctx.destination, track);
      const actions = events.slice(1).map(event =>
        ctx.suspend(event.at).then(() => { sound.update(event.s, 35); return ctx.resume(); }));
      actions.push(ctx.suspend(stopAt).then(() => {
        sound.stop();
        sound.stop();
        sound.update(0, 35);
        return ctx.resume();
      }));
      sound.update(0, 35);
      const data = (await ctx.startRendering()).getChannelData(0);
      await Promise.all(actions);
      function windowStats(start, duration) {
        let peak = 0, energy = 0, hash = 2166136261;
        const first = Math.ceil(start * sampleRate);
        const end = Math.min(data.length, first + Math.floor(duration * sampleRate));
        for (let i = first; i < end; i++) {
          peak = Math.max(peak, Math.abs(data[i]));
          energy += data[i] * data[i];
          hash = Math.imul(hash ^ Math.round(data[i] * 32768), 16777619) >>> 0;
        }
        return {peak, rms: Math.sqrt(energy / (end - first)), hash};
      }
      return {
        intro: windowStats(.03, 1.5), all: windowStats(0, stopAt),
        tail: windowStats(stopAt + .21, .16),
        events: events.map(event => windowStats(event.at + .03, 1.45)),
      };
    }, {moduleURL, sampleRate, id: theme.id, length, zones, jumps: activeJumps, passages, events});
    const rendered = await render(jumps);
    assert.ok(rendered.all.peak < .95, theme.id + ' exceeded mix headroom');
    assert.equal(rendered.tail.peak, 0, theme.id + ' was audible after release');
    for (const event of rendered.events) assert.ok(event.rms > .0007, theme.id + ' silent landmark');
    traces.add(rendered.intro.hash);
    if (launchEvents.length) {
      const noTakeoffs = await render([]);
      for (const i of launchEvents) {
        assert.notEqual(rendered.events[i].hash, noTakeoffs.events[i].hash, theme.id + ' missing takeoff cue');
        assert.ok(rendered.events[i].peak > noTakeoffs.events[i].peak * 1.03, theme.id + ' takeoff inaudible');
      }
    }
    console.log(theme.id, 'RMS', rendered.all.rms.toFixed(4), 'peak', rendered.all.peak.toFixed(3));
  }
  assert.equal(traces.size, TRACKS.length);
} finally {
  await browser.close();
}
