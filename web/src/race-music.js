// One offline instrumental loop at a time. The mix is already arranged and
// mastered, leaving the race thread free of note scheduling and synthesis.
export class RaceMusic {
  constructor(context, output) {
    this.context = context;
    this.output = output;
    this.id = null;
    this.buffer = null;
    this.voice = null;
    this.offset = 0;
    this.startedAt = 0;
    this.paused = false;
    this.disposed = false;
    this.request = null;
    this.ready = null;
    this.decodeTail = Promise.resolve();
  }

  get playingId() { return this.voice && this.context.state === 'running' ? this.id : null; }
  get duration() { return this.buffer?.duration ?? 0; }
  get decodedBytes() { return this.buffer ? this.buffer.length * this.buffer.numberOfChannels * 4 : 0; }

  // Resolves true once decoded, even when paused during the load. Resolves
  // false on a superseded selection or unavailable file. Safe to retry.
  play(id) {
    if (this.disposed || typeof id !== 'string' || !/^[a-z]+$/.test(id)) return Promise.resolve(false);
    if (this.id === id) {
      this.resume();
      return this.ready;
    }
    this.stop();
    this.id = id;
    this.request = new AbortController();
    this.ready = this.load(id, this.request.signal);
    return this.ready;
  }

  async load(id, signal) {
    try {
      // Resolves against both a hosted subdirectory and Android's local asset origin.
      const response = await fetch(new URL('audio/music/' + id + '.ogg', document.baseURI), { signal });
      if (!response.ok) throw new Error('Music file unavailable');
      const bytes = await response.arrayBuffer();
      // decodeAudioData itself cannot be aborted. A quick succession of menu
      // selections must never start multiple native decoders simultaneously.
      const decoding = this.decodeTail.then(() => signal.aborted ? null : this.context.decodeAudioData(bytes));
      this.decodeTail = decoding.then(() => {}, () => {});
      const buffer = await decoding;
      if (signal.aborted || !buffer) return false;
      this.buffer = buffer;
      this.startVoice();
      return true;
    } catch {
      if (!signal.aborted) this.stop();
      return false;
    }
  }

  startVoice() {
    if (this.paused || this.voice || !this.buffer) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const envelope = this.context.createGain();
    source.buffer = this.buffer;
    source.loop = true;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(1, now + .038);
    source.connect(envelope).connect(this.output);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      source.buffer = null;
    };
    source.start(now, this.offset);
    this.startedAt = now;
    this.voice = { source, envelope };
  }

  stopVoice() {
    if (!this.voice) return;
    const { source, envelope } = this.voice;
    const now = this.context.currentTime;
    const level = Math.min(1, Math.max(0, (now - this.startedAt) / .038));
    envelope.gain.cancelScheduledValues(now);
    envelope.gain.setValueAtTime(level, now);
    if (this.context.state === 'running') {
      envelope.gain.linearRampToValueAtTime(0, now + .025);
      source.stop(now + .028);
    } else {
      envelope.gain.setValueAtTime(0, now);
      source.stop(now);
      source.disconnect();
    }
    this.voice = null;
  }

  pause() {
    if (this.voice) {
      this.offset = (this.offset + this.context.currentTime - this.startedAt) % this.duration;
      this.stopVoice();
    }
    this.paused = true;
  }

  resume() {
    this.paused = false;
    this.startVoice();
  }

  stop() {
    this.request?.abort();
    this.stopVoice();
    this.request = null;
    this.buffer = null;
    this.ready = null;
    this.id = null;
    this.offset = 0;
    this.paused = false;
  }

  dispose() {
    this.stop();
    this.disposed = true;
  }
}
