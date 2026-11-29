import type { SimEvent, State } from '../core/sim';
import { zoneIndexAt } from '../core/zones';
import { surfaceAt } from '../core/surface';
import type { Level } from '../core/levels';
import { musicState } from './director';
import { LoopVoice, SurfaceNoise } from './layers';
import { createMixer, ramp, type Mixer } from './mixer';
import { createMusic } from './music';
import { loadSamples, type Samples } from './samples';
import { createAmbience, createEngineHum, playSfx, type EngineHum, type SfxName } from './synth';

export interface CueListener {
  (cue: SfxName): void;
}

/** Thin façade: the game never touches Web Audio directly. Works with zero samples; CC0 samples layer on top. */
export class AudioEngine {
  private mixer: Mixer | null = null;
  private hum: EngineHum | null = null;
  private ambience: { stop(): void } | null = null;
  private music: ReturnType<typeof createMusic> | null = null;
  private surfaceNoise: SurfaceNoise | null = null;
  private samples: Samples = {};
  private engineLoop: LoopVoice | null = null;
  private rainLoop: LoopVoice | null = null;
  private bedLoop: LoopVoice | null = null;
  private thunderTimer = 0;
  private rainy = false;
  private muted = false;
  private lastMusic = '';
  /** Called for every audible cue so the UI can show a visual twin. */
  onCue: CueListener = () => {};
  private onVis = () => {
    if (!this.mixer) return;
    if (document.hidden) void this.mixer.ctx.suspend();
    else if (!this.muted) void this.mixer.ctx.resume();
  };

  /** Must be called from a user gesture. `rainy` adds rain and distant thunder. */
  start(withSound: boolean, rainy = false): void {
    this.muted = !withSound;
    this.rainy = rainy;
    this.mixer = createMixer();
    if (!this.mixer) return;
    void this.mixer.ctx.resume();
    this.hum = createEngineHum(this.mixer);
    this.ambience = createAmbience(this.mixer);
    this.music = createMusic(this.mixer);
    this.surfaceNoise = new SurfaceNoise(this.mixer);
    document.addEventListener('visibilitychange', this.onVis);
    this.applyMute();
    // samples load after the first frame; the procedural layers play meanwhile
    const ctx = this.mixer.ctx;
    void loadSamples(ctx).then((s) => {
      if (!this.mixer || this.mixer.ctx !== ctx) return;
      this.samples = s;
      const m = this.mixer;
      if (s.engine) {
        this.engineLoop = new LoopVoice(m, s.engine, m.sfx, 0);
        this.hum?.stop(); // the recorded engine replaces the synthetic hum
        this.hum = null;
      }
      if (s.ambience) this.bedLoop = new LoopVoice(m, s.ambience, m.ambience, 0.25);
      if (s.rain && this.rainy) this.rainLoop = new LoopVoice(m, s.rain, m.ambience, 0.5);
    });
    if (this.rainy) this.scheduleThunder();
  }

  private scheduleThunder(): void {
    window.clearTimeout(this.thunderTimer);
    this.thunderTimer = window.setTimeout(() => {
      if (this.mixer && !this.muted && this.mixer.ctx.state === 'running') this.cue('thunder');
      this.scheduleThunder();
    }, 18000 + Math.random() * 22000);
  }

  get isMuted(): boolean {
    return this.muted;
  }
  /** True if the context exists but is not running (e.g. iOS silent switch / autoplay block). */
  get maybeBlocked(): boolean {
    return !!this.mixer && this.mixer.ctx.state !== 'running' && !this.muted;
  }

  resumeIfBlocked(): void {
    if (this.mixer && this.mixer.ctx.state !== 'running' && !this.muted) void this.mixer.ctx.resume();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyMute();
    return this.muted;
  }
  private applyMute(): void {
    if (!this.mixer) return;
    ramp(this.mixer.master.gain, this.muted ? 0 : 1, this.mixer.ctx, 0.05);
    if (!this.muted) void this.mixer.ctx.resume();
  }

  private oneShot(buf: AudioBuffer | undefined, gain: number, rate = 1, pan = 0): void {
    const m = this.mixer;
    if (!m || !buf || this.muted) return;
    const src = m.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = m.ctx.createGain();
    g.gain.value = gain;
    const p = m.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(g).connect(p).connect(m.sfx);
    src.start();
  }

  cue(name: SfxName): void {
    this.onCue(name);
    if (!this.mixer || this.muted) return;
    playSfx(this.mixer, name);
    if (name === 'hit') this.oneShot(this.samples.hit, 0.7, 0.85);
    if (name === 'pothole') this.oneShot(this.samples.hit, 0.45, 0.6);
    if (name === 'thunder') this.oneShot(this.samples.thunder, 0.8, 0.9);
    if (name === 'skid') this.oneShot(this.samples.crunch, 0.5, 0.7);
  }

  /** A vehicle passes the rider. Doppler glide down as it goes by; louder for a larger closing speed. */
  passBy(closingSpeed: number, pan: number): void {
    const m = this.mixer;
    if (!m || this.muted) return;
    const v = Math.min(1, closingSpeed / 40);
    this.onCue('passby');
    if (this.samples.highway) {
      const src = m.ctx.createBufferSource();
      src.buffer = this.samples.highway;
      src.loop = false;
      const g = m.ctx.createGain();
      const t = m.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18 + 0.4 * v, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      src.playbackRate.setValueAtTime(1 + 0.18 * v, t); // Doppler: pitch falls as it passes
      src.playbackRate.linearRampToValueAtTime(1 - 0.16 * v, t + 1.3);
      const p = m.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(g).connect(p).connect(m.sfx);
      src.start(t, 0, 1.5);
    } else {
      playSfx(m, 'passby');
    }
  }

  handle(e: SimEvent): void {
    switch (e.type) {
      case 'hit': this.cue(e.kind === 'pothole' ? 'pothole' : 'hit'); setTimeout(() => this.cue('lifeLost'), 180); break;
      case 'helmet': this.cue('helmet'); break;
      case 'zone_warning': this.cue('zoneWarning'); break;
      case 'zone_speeding': this.cue('zoneSpeeding'); break;
      case 'violation': this.cue('violation'); break;
      case 'slide': this.cue('skid'); break;
      case 'win': this.cue('win'); break;
      case 'over': this.cue('gameOver'); break;
    }
  }

  update(s: State, level: Level): void {
    const speed = s.phase === 'playing' ? s.speed : 0;
    this.hum?.update(speed);
    const k = Math.min(1, speed / 30);
    this.engineLoop?.set(0.12 + k * 0.32, 0.65 + k * 1.15, 0.12);
    const surface = surfaceAt(level, s.z);
    this.surfaceNoise?.update(surface.id, speed, s.sliding);
    const ms = musicState({ lives: s.lives, inZone: zoneIndexAt(s.z, level) >= 0, phase: s.phase });
    if (ms !== this.lastMusic) {
      this.lastMusic = ms;
      this.music?.set(ms);
    }
  }

  stop(): void {
    document.removeEventListener('visibilitychange', this.onVis);
    window.clearTimeout(this.thunderTimer);
    this.hum?.stop();
    this.ambience?.stop();
    this.music?.stop();
    this.surfaceNoise?.stop();
    this.engineLoop?.stop();
    this.rainLoop?.stop();
    this.bedLoop?.stop();
    const m = this.mixer;
    this.mixer = null;
    if (m) setTimeout(() => void m.ctx.close(), 1500);
  }
}
