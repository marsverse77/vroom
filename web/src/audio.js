import { RaceMusic } from './race-music.js';
import { createTrackAmbience } from './track-ambience.js';
import { createArcadeSfx } from './arcade-sfx.js';

function makeBus(context, destination, level) {
  const gain = context.createGain();
  gain.gain.value = level;
  gain.connect(destination);
  return gain;
}

function makeMotor(context, destination) {
  const engine = context.createOscillator();
  engine.type = 'triangle';
  const motor = makeBus(context, destination, 0);
  engine.connect(motor);
  engine.start();
  const air = context.createBufferSource();
  const buffer = context.createBuffer(1, 12000, 12000);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  air.buffer = buffer;
  air.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = .65;
  const wind = makeBus(context, destination, 0);
  air.connect(filter).connect(wind);
  air.start();
  let nextUpdate = 0, wasBoosting = false;
  return {
    update(speed, boost) {
      const now = context.currentTime;
      if (now < nextUpdate && boost === wasBoosting) return;
      nextUpdate = now + .065;
      wasBoosting = boost;
      const gearDrop = (speed >= 17 ? 17 : 0) + (speed >= 30 ? 17 : 0) + (speed >= 48 ? 16 : 0);
      engine.frequency.setTargetAtTime(45 + speed * 2.6 - gearDrop + (boost ? 17 : 0), now, .075);
      motor.gain.setTargetAtTime(.028 + Math.min(speed,60)*.00017, now, .07);
      filter.frequency.setTargetAtTime(510 + speed * 21, now, .1);
      wind.gain.setTargetAtTime(Math.max(0, speed - 12)*.0009 + (boost ? .085 : 0), now, .075);
    },
    stop() {
      for (const voice of [engine, air]) voice.stop();
      for (const node of [engine, motor, air, filter, wind]) node.disconnect();
    },
  };
}

export class Sound {
  constructor(settings) {
    this.settings = {...settings};
    this.scene = 'garage';
    this.track = null;
    this.paused = false;
    this.background = false;
    this.ctx = null;
    this.musicId = null;
  }

  // Called from a player gesture, including the gesture that enables sound.
  start() {
    if (!this.settings.sound || this.background) return;
    if (!this.ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        this.ctx = new Audio({latencyHint:'interactive'});
      } catch {
        return;
      }
      this.master = makeBus(this.ctx, this.ctx.destination, .80);
      this.scoreBus = makeBus(this.ctx, this.master, .50);
      this.ambienceBus = makeBus(this.ctx, this.master, .82);
      this.effectsBus = makeBus(this.ctx, this.master, .90);
      this.music = new RaceMusic(this.ctx, this.scoreBus);
      this.sfx = createArcadeSfx(this.ctx, this.effectsBus);
      this.sync();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(()=>{});
  }

  setScene(next, track) {
    const scene = ['home','cars','paint','tracks','error'].includes(next) ? 'garage' : next;
    if (this.scene === scene && scene !== 'race') return;
    this.releaseRace();
    this.scene = scene;
    this.track = scene === 'race' ? track : null;
    this.paused = false;
    this.sync();
  }

  releaseRace() {
    this.ambience?.stop();
    this.ambience = null;
    this.motor?.stop();
    this.motor = null;
    this.boosting = false;
  }

  setPaused(value) {
    if (this.paused === value) return;
    this.paused = value;
    if (value) this.sfx?.stop();
    this.sync();
  }

  setBackground(value) {
    if (this.background === value) return;
    this.background = value;
    this.sync();
    if (this.ctx && this.settings.sound) {
      (value ? this.ctx.suspend() : this.ctx.resume()).catch(()=>{});
    }
  }

  configure(settings) {
    const masterChanged = settings.sound !== this.settings.sound;
    this.settings = {...settings};
    if (settings.sound && !this.ctx) this.start();
    this.sync();
    if (masterChanged && this.ctx && !this.background) {
      (settings.sound ? this.ctx.resume() : this.ctx.suspend()).catch(()=>{});
    }
  }

  sync() {
    if (!this.ctx) return;
    const audible = this.settings.sound && !this.background;
    this.master.gain.value = audible ? .8 : 0;
    if (!audible || !this.settings.effects) this.sfx.stop();
    const raceActive = audible && this.scene === 'race' && !this.paused;
    if (!raceActive) this.releaseRace();
    else {
      if (this.settings.ambience && !this.ambience) this.ambience = createTrackAmbience(this.ctx, this.ambienceBus, this.track);
      if (!this.settings.ambience && this.ambience) { this.ambience.stop(); this.ambience = null; }
      if (!this.settings.effects && this.motor) { this.motor.stop(); this.motor = null; }
    }
    const id = this.scene === 'garage' ? 'garage' : this.track?.theme.id;
    if (!id) {
      this.music.stop();
      this.musicId = null;
      return;
    }
    if (!audible || !this.settings.music || this.paused) {
      this.music.pause();
      return;
    }
    if (id !== this.musicId) {
      this.musicId = id;
      this.music.play(id).then(loaded=>{
        if (!loaded && this.musicId === id && this.music.id !== id) this.musicId = null;
      });
    } else this.music.resume();
  }

  cue(name, options) {
    if (this.settings.sound && this.settings.effects && !this.background) this.sfx?.play(name, options);
  }

  drive(distance, speed, boost, active, onPad) {
    if (!this.ctx || !this.settings.sound || this.background || this.scene !== 'race' || this.paused) return;
    this.ambience?.update(distance, speed);
    if (!active || !this.settings.effects) return;
    this.motor ??= makeMotor(this.ctx, this.effectsBus);
    if (boost && !this.boosting && !onPad) this.cue('boost');
    this.boosting = boost;
    this.motor.update(speed, boost);
  }

  diagnostics() {
    return {
      context:this.ctx?.state || 'locked', music:this.music?.playingId || null,
      ambience:!!this.ambience, motor:!!this.motor, background:this.background,
      musicBytes:this.music?.decodedBytes || 0, master:this.master?.gain.value || 0,
    };
  }
}
