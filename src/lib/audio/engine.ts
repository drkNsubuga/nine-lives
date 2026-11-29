import type { SimEvent, State } from '../core/sim';
import { zoneIndexAt } from '../core/zones';
import type { Level } from '../core/levels';
import { musicState } from './director';
import { createMixer, ramp, type Mixer } from './mixer';
import { createMusic } from './music';
import { createAmbience, createEngineHum, playSfx, type EngineHum, type SfxName } from './synth';

export interface CueListener {
  (cue: SfxName): void;
}

/** Thin façade: the game never touches Web Audio directly. Works with zero samples. */
export class AudioEngine {
  private mixer: Mixer | null = null;
  private hum: EngineHum | null = null;
  private ambience: { stop(): void } | null = null;
  private music: ReturnType<typeof createMusic> | null = null;
  private muted = false;
  private lastMusic = '';
  /** Called for every audible cue so the UI can show a visual twin. */
  onCue: CueListener = () => {};
  private onVis = () => {
    if (!this.mixer) return;
    if (document.hidden) void this.mixer.ctx.suspend();
    else if (!this.muted) void this.mixer.ctx.resume();
  };

  /** Must be called from a user gesture. */
  start(withSound: boolean): void {
    this.muted = !withSound;
    this.mixer = createMixer();
    if (!this.mixer) return;
    void this.mixer.ctx.resume();
    this.hum = createEngineHum(this.mixer);
    this.ambience = createAmbience(this.mixer);
    this.music = createMusic(this.mixer);
    document.addEventListener('visibilitychange', this.onVis);
    this.applyMute();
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

  cue(name: SfxName): void {
    this.onCue(name);
    if (this.mixer && !this.muted) playSfx(this.mixer, name);
  }

  handle(e: SimEvent): void {
    switch (e.type) {
      case 'hit': this.cue(e.kind === 'pothole' ? 'pothole' : 'hit'); setTimeout(() => this.cue('lifeLost'), 180); break;
      case 'helmet': this.cue('helmet'); break;
      case 'zone_warning': this.cue('zoneWarning'); break;
      case 'zone_speeding': this.cue('zoneSpeeding'); break;
      case 'win': this.cue('win'); break;
      case 'over': this.cue('gameOver'); break;
    }
  }

  update(s: State, level: Level): void {
    this.hum?.update(s.phase === 'playing' ? s.speed : 0);
    const ms = musicState({ lives: s.lives, inZone: zoneIndexAt(s.z, level) >= 0, phase: s.phase });
    if (ms !== this.lastMusic) {
      this.lastMusic = ms;
      this.music?.set(ms);
    }
  }

  stop(): void {
    document.removeEventListener('visibilitychange', this.onVis);
    this.hum?.stop();
    this.ambience?.stop();
    this.music?.stop();
    const m = this.mixer;
    this.mixer = null;
    if (m) setTimeout(() => void m.ctx.close(), 1500);
  }
}
