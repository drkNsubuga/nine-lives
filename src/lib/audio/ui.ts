
export type UiSound = 'hover' | 'select' | 'back' | 'tab' | 'buy' | 'equip' | 'open' | 'close' | 'start' | 'error' | 'whisper' | 'none';

export interface UiVolumes {
  /** UI effects 0..1. */
  sfx: number;
  /** Menu ambience 0..1. */
  music: number;
  enabled: boolean;
}

/** Menu sounds: a calm night ambience plus distinct, lantern-themed UI effects. Own AudioContext, created on the first tap. */
export class UiAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private amb: GainNode | null = null;
  private ambNodes: { stop(): void }[] = [];
  private chime = 0;
  private samples: Record<string, AudioBuffer> = {};
  private vol: UiVolumes = { sfx: 0.9, music: 0.7, enabled: true };
  private lastHover = 0;
  private lastLevel = 0;
  private wantAmbience = false;

  /** Call from a user gesture. Safe to call many times. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    const AC: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const lim = this.ctx.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.12;
    this.master = this.ctx.createGain();
    this.master.connect(lim).connect(this.ctx.destination);
    this.amb = this.ctx.createGain();
    this.amb.gain.value = 0;
    this.amb.connect(this.master);
    void this.ctx.resume();
    // the sample list (asset manifest) loads lazily so it stays out of the menu bundle
    const ctx = this.ctx;
    void import('./samples').then((m) => m.loadNamed(ctx, 'ui-')).then((s) => { this.samples = s; });
    if (this.wantAmbience) this.startAmbience();
  }

  setVolumes(v: UiVolumes): void {
    this.vol = v;
    if (this.amb && this.ctx) this.amb.gain.setTargetAtTime(this.wantAmbience && v.enabled ? 0.5 * v.music : 0, this.ctx.currentTime, 0.4);
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  private tone(type: OscillatorType, f: number, t: number, a: number, peak: number, d: number, f2?: number): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    this.env(g, t, a, peak * this.vol.sfx, d);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + a + d + 0.05);
  }

  private noise(t: number, dur: number, peak: number, f1: number, f2: number, q = 1): void {
    const c = this.ctx!;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * (dur + 0.05)), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f1, t);
    f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain();
    this.env(g, t, Math.min(0.06, dur / 3), peak * this.vol.sfx, dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
  }

  private sample(name: string, gain: number): boolean {
    const b = this.samples[name];
    if (!b || !this.ctx) return false;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    const g = this.ctx.createGain();
    g.gain.value = gain * this.vol.sfx;
    s.connect(g).connect(this.master!);
    s.start();
    return true;
  }

  play(name: UiSound): void {
    if (name === 'none' || !this.ctx || !this.master || !this.vol.enabled || this.vol.sfx <= 0) return;
    const now = performance.now();
    if (name === 'hover') { if (now - this.lastHover < 70) return; this.lastHover = now; }
    if (this.sample(name, name === 'hover' ? 0.35 : 0.8)) return;
    const t = this.ctx.currentTime + 0.005;
    switch (name) {
      case 'hover': this.tone('sine', 1320, t, 0.004, 0.05, 0.07, 1760); break;
      case 'tab': this.tone('triangle', 240, t, 0.002, 0.14, 0.05); this.noise(t, 0.04, 0.06, 2400, 1800); break;
      case 'select': this.tone('sine', 523, t, 0.005, 0.2, 0.3); this.tone('sine', 784, t + 0.03, 0.005, 0.12, 0.35); break;
      case 'back': this.tone('sine', 392, t, 0.005, 0.18, 0.18); this.tone('sine', 294, t + 0.09, 0.005, 0.18, 0.28); break;
      case 'buy': for (const [i, f] of [880, 1175, 1568].entries()) this.tone('sine', f, t + i * 0.08, 0.004, 0.16, 0.45); break;
      case 'equip': this.tone('sine', 150, t, 0.004, 0.3, 0.12, 90); this.noise(t, 0.05, 0.08, 3000, 2000); break;
      case 'open': this.noise(t, 0.4, 0.14, 400, 1400, 0.8); this.tone('sine', 196, t, 0.1, 0.12, 0.4); break;
      case 'close': this.noise(t, 0.3, 0.12, 1400, 400, 0.8); this.tone('sine', 165, t, 0.05, 0.1, 0.3); break;
      case 'error': this.tone('sine', 220, t, 0.005, 0.16, 0.1); this.tone('sine', 196, t + 0.12, 0.005, 0.16, 0.18); break;
      case 'start': {
        // a boda kick-start: a cough, then the engine catches
        this.tone('sawtooth', 52, t, 0.02, 0.24, 0.18, 70);
        this.tone('sawtooth', 58, t + 0.28, 0.02, 0.26, 0.2, 80);
        this.tone('sawtooth', 70, t + 0.58, 0.05, 0.3, 0.7, 120);
        this.noise(t + 0.6, 0.7, 0.07, 300, 900, 0.7);
        break;
      }
      case 'whisper': {
        // a breathy, airy exhale at a very low level — just unsettling enough
        this.noise(t, 0.9, 0.028, 2800, 800, 0.4);
        this.noise(t + 0.05, 0.6, 0.016, 1600, 500, 0.6);
        this.tone('sine', 98, t + 0.1, 0.12, 0.012, 0.6);
        break;
      }
    }
  }

  /**
   * Feedback while dragging a volume slider: a short bell whose pitch and loudness follow the level (0..1),
   * with one more partial per quarter, so the setting can be heard. Throttled; ignores the sfx volume on purpose.
   */
  level(v: number): void {
    if (!this.ctx || !this.master || !this.vol.enabled) return;
    const now = performance.now();
    if (now - this.lastLevel < 90) return;
    this.lastLevel = now;
    const x = Math.max(0, Math.min(1, v));
    const t = this.ctx.currentTime + 0.005;
    const f = 196 * 2 ** (x * 2.2); // about G3 up to A5
    const peak = 0.03 + 0.3 * x;
    for (let k = 0; k <= Math.floor(x * 4); k++) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * (k + 1) * (k ? 1.003 : 1);
      this.env(g, t, 0.004, (peak / (k + 1)) * (k ? 0.6 : 1), 0.22);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.3);
    }
  }

  /** Night wind and rare soft chimes. No crickets and no steady hum: the menu stays quiet and calm. */
  startAmbience(): void {
    this.wantAmbience = true;
    if (!this.ctx || !this.amb || this.ambNodes.length) { this.setVolumes(this.vol); return; }
    // Fire the whisper once, slightly delayed, the first time the menu ambience starts.
    window.setTimeout(() => { if (this.wantAmbience) this.play('whisper'); }, 800);
    const c = this.ctx;
    // wind: brown noise with a slow gain wobble
    const len = c.sampleRate * 4;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const wind = c.createBufferSource();
    wind.buffer = buf; wind.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const wg = c.createGain(); wg.gain.value = 0.55;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.11;
    const lg = c.createGain(); lg.gain.value = 0.25;
    lfo.connect(lg).connect(wg.gain);
    wind.connect(lp).connect(wg).connect(this.amb);
    wind.start(); lfo.start();
    this.ambNodes.push({ stop: () => { try { wind.stop(); lfo.stop(); } catch { /* stopped */ } } });
    this.chime = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || Math.random() > 0.4) return;
      const f = [587, 659, 784, 880, 1175][Math.floor(Math.random() * 5)]!;
      this.tone('sine', f, this.ctx.currentTime + 0.01, 0.01, 0.025, 1.8);
    }, 7000);
    this.setVolumes(this.vol);
  }

  stopAmbience(): void {
    this.wantAmbience = false;
    if (this.amb && this.ctx) this.amb.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    window.clearInterval(this.chime);
    const nodes = this.ambNodes.splice(0);
    window.setTimeout(() => nodes.forEach((n) => n.stop()), 1500);
  }
}

export const uiAudio = new UiAudio();

/** What a click on this element should sound like. */
export function soundFor(el: Element): UiSound {
  const own = (el.closest('[data-sound]') as HTMLElement | null)?.dataset.sound as UiSound | undefined;
  if (own) return own;
  const label = (el.closest('[aria-label]') as HTMLElement | null)?.getAttribute('aria-label') ?? '';
  if (/back|close/i.test(label) || el.closest('.back')) return 'back';
  if (el.closest('[role="tab"]')) return 'tab';
  return 'select';
}
