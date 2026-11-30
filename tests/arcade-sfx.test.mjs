import test from 'node:test';
import assert from 'node:assert/strict';
import { createArcadeSfx } from '../web/src/arcade-sfx.js';
import { ROAD_PROPS } from '../web/src/obstacle-layout.js';

function recordingContext() {
  const sources = [], panners = [], buffers = [];
  const node = () => ({
    disconnected:false,
    connect(destination) {return destination;},
    disconnect() {this.disconnected = true;},
  });
  return {
    sources, panners, buffers, currentTime:0,
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1);
      assert.equal(rate, 24000);
      const data = new Float32Array(length);
      const buffer = {getChannelData: () => data};
      buffers.push(buffer);
      return buffer;
    },
    createBufferSource() {
      const source = {...node(), playbackRate:{value:1}, start() {}, stop() {this.stopped = true;}};
      sources.push(source);
      return source;
    },
    createStereoPanner() {
      const panner = {...node(), pan:{value:0}};
      panners.push(panner);
      return panner;
    },
  };
}

test('road props share ten bounded material samples across the tour', () => {
  const context = recordingContext();
  const effects = createArcadeSfx(context, {});
  for (const kind of new Set(Object.values(ROAD_PROPS).flat())) {
    effects.play('break', {kind, pan:-.6});
    assert.equal(context.panners.at(-1).pan.value, -.6);
    context.sources.at(-1).onended();
    assert.ok(context.panners.at(-1).disconnected && context.sources.at(-1).disconnected);
    context.currentTime += .2;
  }
  assert.equal(context.buffers.length, 10);
  for (const sample of context.buffers) {
    const data = sample.getChannelData(0);
    let peak = 0;
    for (const value of data) peak = Math.max(peak, Math.abs(value));
    assert.ok(peak > .24 && peak < .26);
    assert.equal(data[0], 0);
    assert.equal(data.at(-1), 0);
  }
});

test('a burst of inputs limits active sounds and clears them on stop', () => {
  const context = recordingContext();
  const effects = createArcadeSfx(context, {});
  for (const cue of ['win', 'select', 'confirm', 'jump', 'paint', 'spin', 'boost', 'bump', 'go']) {
    effects.play(cue);
  }
  assert.equal(context.sources.filter(source => !source.stopped).length, 6);
  assert.ok(!context.sources[0].stopped, 'the victory fanfare survives lower-priority effects');
  effects.stop();
  assert.ok(context.sources.every(source => source.stopped && source.disconnected && !source.onended));
  const cached = context.buffers.length;
  effects.play('boost');
  effects.play('boost');
  assert.equal(context.buffers.length, cached);
  assert.equal(context.sources.filter(source => !source.stopped).length, 1);
});
