// Decode the real shipped tracks and render transport transitions in Chromium.
// An isolated local asset origin mirrors the Android WebView's directory layout.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { TRACKS } from '../web/src/content.js';

const ids = ['garage', ...TRACKS.map(track => track.id)];
const origin = 'https://appassets.androidplatform.net/assets/game/';
const executablePath = process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined;
const browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-gpu'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(origin + '**', async route => {
    const path = route.request().url().slice(origin.length);
    if (path === 'index.html') return route.fulfill({ contentType: 'text/html', body: '<title>Music</title>' });
    const source = path === 'race-music.js' ? '../web/src/race-music.js' : '../web/public/' + path;
    return route.fulfill({
      body: await readFile(new URL(source, import.meta.url)),
      contentType: path.endsWith('.ogg') ? 'audio/ogg' : 'text/javascript',
    });
  });
  await page.goto(origin + 'index.html');
  const results = await page.evaluate(async ids => {
    const { RaceMusic } = await import('./race-music.js');
    const sampleRate = 48000;
    const ctx = new OfflineAudioContext(2, sampleRate * 4, sampleRate);
    const player = new RaceMusic(ctx, ctx.destination);
    const list = [];
    for (const id of ids) {
      if (!await player.play(id)) throw Error('Unable to decode ' + id);
      const { buffer } = player;
      let sum = 0, peak = 0, seamDelta = 0, fingerprint = 0;
      for (let channel = 0; channel < 2; channel++) {
        const a = buffer.getChannelData(channel);
        const edge = Math.abs(a[0] - a[a.length-1]);
        seamDelta = Math.max(seamDelta, edge);
        for (let i = 0; i < a.length; i++) {
          sum += a[i] ** 2;
          peak = Math.max(peak, Math.abs(a[i]));
          if (i % 157 === 0) fingerprint = Math.imul(fingerprint ^ Math.round(a[i]*8192), 16777619);
        }
      }
      list.push({ id, seconds: player.duration, bytes: player.decodedBytes, peak,
        rms: Math.sqrt(sum/(buffer.numberOfChannels * buffer.length)), seamDelta, fingerprint });
    }
    player.stop();
    // Rapid track changes and pause while fetching may not resurrect a previous song.
    const superseded = player.play('city');
    const winner = player.play('beach');
    player.pause();
    if (!await winner || await superseded || player.voice || player.duration < 25) throw Error('Stale selection or pause guard');
    player.resume();
    const pauses = [];
    const actions = [
      ctx.suspend(.50).then(() => { player.pause(); pauses.push(player.offset); return ctx.resume(); }),
      ctx.suspend(.80).then(() => { player.resume(); return ctx.resume(); }),
      ctx.suspend(1.35).then(() => { player.pause(); pauses.push(player.offset); return ctx.resume(); }),
      ctx.suspend(1.55).then(() => { player.resume(); return ctx.resume(); }),
      ctx.suspend(2.1).then(() => { player.stop(); return ctx.resume(); }),
    ];
    const buffer = await ctx.startRendering();
    await Promise.all(actions);
    const out = buffer.getChannelData(0);
    const energy = seconds => {
      let sum = 0;
      const first = Math.round(seconds * sampleRate), count = Math.round(.12 * sampleRate);
      for (let i = first; i < first+count; i++) sum += out[i]**2;
      return Math.sqrt(sum/count);
    };
    player.dispose();
    const seconds = list.find(song => song.id === 'city').seconds;
    const loopCtx = new OfflineAudioContext(2, Math.ceil((seconds + .30) * sampleRate), sampleRate);
    const loop = new RaceMusic(loopCtx, loopCtx.destination);
    if (!await loop.play('city')) throw Error('Could not prepare rendered loop');
    const channels = (await loopCtx.startRendering()).getChannelData(0);
    const secondLapStart = Math.round(seconds * sampleRate);
    let worstDifference = 0;
    for (let i = Math.round(.05 * sampleRate); i < Math.round(.25 * sampleRate); i++) {
      worstDifference = Math.max(worstDifference, Math.abs(channels[i] - channels[secondLapStart + i]));
    }
    loop.dispose();
    return { list, pauses, worstDifference, audible: [.18, .96, 1.7].map(energy), silent: [.57,1.41,2.18].map(energy),
      finalBytes: player.decodedBytes, replay: await player.play('city') };
  }, ids);
  assert.equal(new Set(results.list.map(entry => entry.fingerprint)).size, ids.length);
  for (const song of results.list) {
    assert.ok(song.seconds > 25 && song.seconds < 38, song.id + ' unexpected duration');
    assert.ok(song.peak < .98 && song.rms > .10 && song.rms < .20, song.id + ' mix outside target');
    assert.ok(song.seamDelta < .03, song.id + ' loop boundary transient ' + song.seamDelta);
  }
  assert.ok(Math.abs(results.pauses[0] - .50) < .01 && Math.abs(results.pauses[1] - 1.05) < .01);
  assert.ok(results.silent.every(value => value === 0), JSON.stringify(results.silent));
  assert.ok(results.audible.every(value => value > .05), JSON.stringify(results.audible));
  assert.equal(results.finalBytes, 0);
  assert.equal(results.replay, false);
  assert.ok(results.worstDifference < .001, 'Rendered second lap does not match the score: ' + results.worstDifference);
  assert.deepEqual(errors, []);
  const measure = key => results.list.map(entry => entry[key]);
  const span = key => [Math.min(...measure(key)), Math.max(...measure(key))].map(n => n.toFixed(3)).join('–');
  console.log('Decoded ' + ids.length + ' distinct stereo tracks at 48 kHz. RMS ' + span('rms')
    + ', peak ' + span('peak') + ', loop edge delta ' + span('seamDelta') + ', largest decoded track '
    + (Math.max(...measure('bytes'))/1048576).toFixed(2) + ' MiB.');
  console.log('Verified switching, pausing an in-flight decode, playhead continuity, silence and disposal.');
} finally {
  await browser.close();
}
