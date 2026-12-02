import type { SimEvent, State } from '../core/sim';
import { zoneIndexAt } from '../core/zones';
import { surfaceAt } from '../core/surface';
import type { Level } from '../core/levels';
import { musicState } from './director';
import { ActorVoices, type Actor, type ActorKind } from './actors';
import { LoopVoice, SurfaceNoise } from './layers';
import { BUS_GAINS, createMixer, ramp, type Mixer } from './mixer';
import { createMusic } from './music';
import { loadNamed, loadSamples, type Samples } from './samples';
import { createAmbience, createEngineHum, createEvWhine, playSfx, type EngineHum, type SfxName } from './synth';

export interface CueListener {
  (cue: SfxName | 'crash' | 'howl'): void;
}

export interface Volumes {
  master: number;
  music: number;
  sfx: number;
}

/** Thin façade: the game never touches Web Audio directly. Works with zero samples; CC0 samples layer on top. */
const ElevenRecorded = (name: string): string => ({ zoneSpeeding: 'heartbeat', lifeLost: 'bell', pothole: 'bump', flashclick: 'flash', sosdial: 'sos', zoneWarning: 'drone' } as Record<string, string>)[name] ?? name;
export class AudioEngine {
  private mixer: Mixer | null = null;
  private hum: EngineHum | null = null;
  private whine: EngineHum | null = null;
  private ambience: { stop(): void } | null = null;
  private music: ReturnType<typeof createMusic> | null = null;
  private surfaceNoise: SurfaceNoise | null = null;
  private actorVoices: ActorVoices | null = null;
  private samples: Samples = {};
  private engineLoop: LoopVoice | null = null;
  private rainLoop: LoopVoice | null = null;
  private bedLoop: LoopVoice | null = null;
  private custom: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private thunderTimer = 0;
  private rainy = false;
  private muted = false;
  private paused = false;
  private lastMusic = '';
  private wasCoughing = false;
  private volumes: Volumes = { master: 1, music: 0.7, sfx: 0.9 };
  /** Called for every audible cue so the UI can show a visual twin. */
  onCue: CueListener = () => {};
  /** Called just before thunder so the view can flash lightning. */
  onLightning: () => void = () => {};
  private onVis = () => {
    if (!this.mixer) return;
    if (document.hidden) void this.mixer.ctx.suspend();
    else if (!this.muted && !this.paused) void this.mixer.ctx.resume();
  };

  /** Pause: fade everything out, then suspend the context so no loop or hum keeps playing. */
  setPaused(on: boolean): void {
    this.paused = on;
    const m = this.mixer;
    if (!m) return;
    if (on) {
      ramp(m.master.gain, 0, m.ctx, 0.08);
      window.setTimeout(() => { if (this.paused && this.mixer === m) void m.ctx.suspend(); }, 300);
    } else {
      void m.ctx.resume();
      this.applyMute();
    }
  }

  /** Must be called from a user gesture. `rainy` adds rain and distant thunder. */
  start(withSound: boolean, rainy = false): void {
    this.muted = !withSound;
    this.rainy = rainy;
    this.mixer = createMixer();
    if (!this.mixer) return;
    void this.mixer.ctx.resume();
    this.hum = createEngineHum(this.mixer);
    this.whine = createEvWhine(this.mixer);
    this.ambience = createAmbience(this.mixer);
    this.music = createMusic(this.mixer);
    this.surfaceNoise = new SurfaceNoise(this.mixer);
    this.actorVoices = new ActorVoices(this.mixer);
    document.addEventListener('visibilitychange', this.onVis);
    this.setVolumes(this.volumes);
    this.applyMute();
    // samples load after the first frame; the procedural layers play meanwhile
    const ctx = this.mixer.ctx;
    void loadSamples(ctx).then((s) => {
      if (!this.mixer || this.mixer.ctx !== ctx) return;
      this.samples = s;
      const m = this.mixer;
      if (s.engine && !this.el.engine) this.engineLoop = new LoopVoice(m, s.engine, m.sfx, 0);
      if (s.ambience && !this.el.night) this.bedLoop = new LoopVoice(m, s.ambience, m.ambience, 0.25);
      if (s.rain && this.rainy && !this.el.rain) this.rainLoop = new LoopVoice(m, s.rain, m.ambience, 0.5);
    });
    void loadNamed(ctx, 'el-').then((el) => {
      if (!this.mixer || this.mixer.ctx !== ctx) return;
      this.el = el;
      const m = this.mixer;
      if (el.engine) { this.engineLoop?.set(0, 1, 0.05); this.engineLoop = new LoopVoice(m, el.engine, m.sfx, 0); }
      if (el.night) this.bedLoop = new LoopVoice(m, el.night, m.ambience, 0.25);
      if (el.rain && this.rainy) this.rainLoop = new LoopVoice(m, el.rain, m.ambience, 0.5);
    });
    void loadNamed(ctx, 'actor-').then((s) => { if (this.actorVoices) this.actorVoices.samples = s as Partial<Record<ActorKind, AudioBuffer>>; });
    if (this.rainy) this.scheduleThunder();
  }

  /** Positional engine, snatcher, police and ghost voices for the nearest actors. */
  updateActors(list: readonly Actor[]): void {
    this.actorVoices?.update(list, this.muted);
  }

  /** An animal call as it crosses. pan -1..1. */
  creature(kind: 'dog' | 'goat' | 'cow', pan: number): void {
    const m = this.mixer;
    if (!m || this.muted) return;
    this.onCue(kind);
    if (this.samples[kind as keyof Samples]) this.oneShot(this.samples[kind as keyof Samples], 0.6, 1, pan);
    else playSfx(m, kind);
  }

  /** Applies the three player volumes (0..1) on top of the built-in bus levels. */
  setVolumes(v: Volumes): void {
    this.volumes = v;
    const m = this.mixer;
    if (!m) return;
    ramp(m.music.gain, BUS_GAINS.music * (v.music / 0.7), m.ctx, 0.05);
    ramp(m.sfx.gain, BUS_GAINS.sfx * (v.sfx / 0.9), m.ctx, 0.05);
    if (!this.muted && !this.paused) ramp(m.master.gain, v.master, m.ctx, 0.05);
  }

  /** Lower the music while a voice line is spoken. */
  duck(on: boolean): void {
    const m = this.mixer;
    if (m) ramp(m.duck.gain, on ? 0.35 : 1, m.ctx, 0.1);
  }

  /** Plays the player's own track on the music bus instead of the built-in music. Pass null to go back. */
  async setCustomTrack(blob: Blob | null): Promise<boolean> {
    const m = this.mixer;
    if (!m) return false;
    if (this.custom) {
      const old = this.custom;
      ramp(old.gain.gain, 0, m.ctx, 0.2);
      setTimeout(() => { try { old.src.stop(); } catch { /* already stopped */ } }, 600);
      this.custom = null;
    }
    if (!blob) { this.music?.setEnabled(true); return true; }
    const { decodeTrack } = await import('./custommusic');
    const buf = await decodeTrack(m.ctx, blob);
    if (!buf || this.mixer !== m) return false;
    const src = m.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = m.ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(m.music);
    src.start();
    ramp(gain.gain, 0.9, m.ctx, 0.5);
    this.custom = { src, gain };
    this.music?.setEnabled(false);
    return true;
  }

  private scheduleThunder(): void {
    window.clearTimeout(this.thunderTimer);
    this.thunderTimer = window.setTimeout(() => {
      // the flash comes first; thunder rolls in a moment later, like a storm a few hundred metres away
      if (!this.paused) this.onLightning();
      const delay = 500 + Math.random() * 1800;
      window.setTimeout(() => { if (this.mixer && !this.muted && !this.paused && this.mixer.ctx.state === 'running') this.cue('thunder'); }, delay);
      this.scheduleThunder();
    }, 14000 + Math.random() * 18000);
  }

  get isMuted(): boolean {
    return this.muted;
  }
  /** True if the context exists but is not running (e.g. iOS silent switch / autoplay block). */
  get maybeBlocked(): boolean {
    return !!this.mixer && this.mixer.ctx.state !== 'running' && !this.muted;
  }
  get soundOn(): boolean {
    return !!this.mixer && !this.muted;
  }

  resumeIfBlocked(): void {
    if (this.mixer && this.mixer.ctx.state !== 'running' && !this.muted && !this.paused) void this.mixer.ctx.resume();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyMute();
    return this.muted;
  }
  private applyMute(): void {
    if (!this.mixer) return;
    ramp(this.mixer.master.gain, this.muted || this.paused ? 0 : this.volumes.master, this.mixer.ctx, 0.05);
    if (!this.muted && !this.paused) void this.mixer.ctx.resume();
  }

  /** ElevenLabs recordings by sound name (public/audio/el-*.mp3, generated with npm run gen:sfx). */
  private el: Record<string, AudioBuffer> = {};
  /** Plays the ElevenLabs recording for a sound if there is one. */
  private recorded(name: string, gain = 0.8, pan = 0): boolean {
    const buf = this.el[ElevenRecorded(name)];
    if (!buf) return false;
    this.oneShot(buf, gain, 1, pan);
    return true;
  }

  /** A recording with no synthesised stand-in (ghost shriek, barrier). Silent until gen:sfx has made it. */
  extra(name: 'scream' | 'gate', gain = 0.8): void { this.recorded(name, gain); }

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
    if (this.recorded(name)) return;
    playSfx(this.mixer, name);
    if (name === 'hit') this.oneShot(this.samples.hit, 0.7, 0.85);
    if (name === 'pothole') this.oneShot(this.samples.hit, 0.45, 0.6);
    if (name === 'thunder') this.oneShot(this.samples.thunder, 0.8, 0.9);
    if (name === 'skid') this.oneShot(this.samples.crunch, 0.5, 0.7);
  }

  /**
   * A ghost's howl at a black spot: a falling, wavering voice-like tone over cold wind, panned to one side,
   * plus the recorded ghost voice when it exists. 
ear 0..1 makes it louder as the rider closes in.
   */
  howl(near: number, pan: number): void {
    const m = this.mixer;
    if (!m || this.muted) return;
    this.onCue('howl');
    if (this.recorded('howl', 0.35 + 0.55 * Math.max(0, Math.min(1, near)), pan)) return;
    const t = m.ctx.currentTime + 0.02, dur = 2.8, g0 = 0.06 + 0.16 * Math.max(0, Math.min(1, near));
    const p = m.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
    const lp = m.ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 900; lp.Q.value = 1.4;
    const g = m.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const o = m.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(560, t + 0.7); o.frequency.exponentialRampToValueAtTime(190, t + dur);
    const vib = m.ctx.createOscillator(); vib.frequency.value = 5.5; const vg = m.ctx.createGain(); vg.gain.value = 14; vib.connect(vg).connect(o.frequency);
    o.connect(lp).connect(g).connect(p).connect(m.ambience);
    o.start(t); vib.start(t); o.stop(t + dur + 0.1); vib.stop(t + dur + 0.1);
    const ghost = this.actorVoices?.samples.ghost;
    if (ghost) this.oneShot(ghost, 0.5 + near * 0.5, 0.8, pan);
  }

  /** Thrown off the bike: a heavy impact, metal scraping along the road, glass, then the heartbeat. */
  crash(): void {
    this.onCue('crash');
    const m = this.mixer;
    if (!m || this.muted) return;
    if (this.recorded('crash', 1)) {
      window.setTimeout(() => { if (this.mixer === m && !this.muted) this.recorded('heartbeat', 0.8); }, 900);
      ramp(m.duck.gain, 0.15, m.ctx, 0.05);
      window.setTimeout(() => { if (this.mixer === m) ramp(m.duck.gain, 1, m.ctx, 0.6); }, 1600);
      return;
    }
    this.oneShot(this.samples.hit, 1, 0.7);
    this.oneShot(this.samples.crunch, 0.9, 0.8);
    playSfx(m, 'hit');
    window.setTimeout(() => { if (this.mixer === m && !this.muted) { playSfx(m, 'skid'); this.oneShot(this.samples.crunch, 0.6, 1.25); } }, 140);
    window.setTimeout(() => { if (this.mixer === m && !this.muted) playSfx(m, 'zoneSpeeding'); }, 900);
    ramp(m.duck.gain, 0.15, m.ctx, 0.05);
    window.setTimeout(() => { if (this.mixer === m) ramp(m.duck.gain, 1, m.ctx, 0.6); }, 1600);
  }

  /** A vehicle passes the rider. Doppler glide down as it goes by; louder for a larger closing speed. */
  passBy(closingSpeed: number, pan: number): void {
    const m = this.mixer;
    if (!m || this.muted) return;
    const v = Math.min(1, closingSpeed / 40);
    this.onCue('passby');
    if (this.recorded('passby', 0.25 + 0.5 * v, pan)) return;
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
      case 'hit': if (!e.crash) this.cue(e.kind === 'pothole' ? 'pothole' : 'hit'); setTimeout(() => this.cue('lifeLost'), e.crash ? 700 : 180); break;
      case 'helmet': this.cue('helmet'); break;
      case 'helmet_saved': this.cue('helmet'); break;
      case 'zone_warning': this.cue('zoneWarning'); break;
      case 'zone_speeding': this.cue('zoneSpeeding'); break;
      case 'violation': this.cue('violation'); break;
      case 'slide': this.cue('skid'); break;
      case 'energy_low': this.cue(this.bikeIsElectric ? 'limp' : 'alert'); break;
      case 'energy_empty': this.cue('stall'); break;
      case 'refuel_done': this.cue('charge'); break;
      case 'reserve': this.cue('alert'); break;
      case 'flash': this.cue('flashclick'); break;
      case 'sos': this.cue('sosdial'); break;
      case 'snatcher_near': this.cue('alert'); break;
      case 'ambush_warning': this.cue('alert'); break;
      case 'roadblock_ahead': break; // game.ts plays the alert with the voice line
      case 'robbed': this.cue('robbed'); break;
      case 'win': this.cue('win'); break;
      case 'over': this.cue('gameOver'); break;
    }
  }

  private bikeIsElectric = false;
  private wasPlaying = true;
  private beatT = 0;
  private breathT = 0;

  /**
   * Dread in the speakers: a heartbeat that quickens with real danger (from about 60 to 140 beats a minute) and, when
   * death is very close, a breath of whispers. Calm riding is quiet. dt in seconds.
   */
  dread(level: number, dt: number): void {
    const m = this.mixer;
    if (!m || this.muted || this.paused) return;
    if (level < 0.22) { this.beatT = 0; return; }
    this.beatT += dt;
    const period = 1.0 - 0.58 * level;
    if (this.beatT >= period) { this.beatT = 0; if (!this.recorded('heartbeat', 0.35 + 0.5 * level)) playSfx(m, 'zoneSpeeding'); this.onCue('zoneSpeeding'); }
    this.breathT += dt;
    if (level > 0.75 && this.breathT > 5) { this.breathT = 0; if (!this.recorded('whisper', 0.6, Math.sin(this.breathT) )) playSfx(m, 'whisper'); }
  }

  update(s: State, level: Level): void {
    const playing = s.phase === 'playing';
    const speed = playing ? s.speed : 0;
    this.bikeIsElectric = s.bike === 'electric';
    // which motor is working: petrol engine, or the electric whine
    const electricActive = s.bike === 'electric' || (s.bike === 'hybrid' && s.charge > 0);
    const empty = s.phase === 'playing' && ((s.bike === 'fuel' && s.fuel <= 0) || (s.bike === 'electric' && s.charge <= 0) || (s.bike === 'hybrid' && s.charge <= 0 && s.fuel <= 0));
    const petrolSpeed = electricActive || empty ? 0 : speed;
    // the synthesised hum only stands in until the recorded engine loop has loaded; silent once the ride ends
    this.hum?.update(petrolSpeed, playing && !this.engineLoop && !electricActive && !empty ? 1 : 0);
    this.whine?.update(electricActive && !empty ? speed : 0);
    const k = Math.min(1, speed / 30);
    const cut = s.coughing ? 0.15 : 1;
    this.engineLoop?.set(!playing || electricActive || empty ? 0 : (0.12 + k * 0.32) * cut, 0.65 + k * 1.15, 0.08);
    if (s.coughing && !this.wasCoughing) this.cue('cough');
    this.wasCoughing = s.coughing;
    // when the ride ends the world goes quiet: ambience and rain fade, only the result music stays
    if (this.mixer && playing !== this.wasPlaying) ramp(this.mixer.ambience.gain, playing ? BUS_GAINS.ambience : 0, this.mixer.ctx, playing ? 0.3 : 1.5);
    this.wasPlaying = playing;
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
    this.whine?.stop();
    this.ambience?.stop();
    this.music?.stop();
    this.surfaceNoise?.stop();
    this.actorVoices?.stop();
    this.engineLoop?.stop();
    this.rainLoop?.stop();
    this.bedLoop?.stop();
    if (this.custom) { const c = this.custom; ramp(c.gain.gain, 0, this.mixer!.ctx, 0.2); setTimeout(() => { try { c.src.stop(); } catch { /* done */ } }, 600); }
    const m = this.mixer;
    this.mixer = null;
    if (m) setTimeout(() => void m.ctx.close(), 1500);
  }
}
