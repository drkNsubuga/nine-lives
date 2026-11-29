import { noiseBuffer, ramp, type Mixer } from './mixer';

export type ActorKind = 'matatu' | 'taxi' | 'bus' | 'truck' | 'tractor' | 'overloaded' | 'wrongway' | 'snatcher' | 'police' | 'ghost';

export interface Actor {
  id: number;
  kind: ActorKind;
  /** Lateral offset from the rider (units, + right). */
  dx: number;
  /** Distance along the road relative to the rider (+ ahead). */
  rel: number;
  /** Closing speed: positive while the gap shrinks. */
  closing: number;
  /** The actor's own speed along the road (drives engine pitch). */
  speed: number;
}

export const MAX_VOICES = 5;
export const HEAR_RANGE = 75;

/** Loudness by kind (0..1) before distance fade. */
export const BASE_GAIN: Record<ActorKind, number> = {
  matatu: 0.34, taxi: 0.3, bus: 0.42, truck: 0.46, tractor: 0.34, overloaded: 0.26, wrongway: 0.32, snatcher: 0.3, police: 0.28, ghost: 0.22,
};

/** Distance fade: full loudness close by, quiet at the edge of hearing. Always in [0, 1]. */
export function distanceGain(distance: number): number {
  const d = Math.max(0, distance);
  if (d >= HEAR_RANGE) return 0;
  const k = 1 / (1 + d / 10);
  return k * k * (1 - d / HEAR_RANGE);
}

/** Stereo position from lateral offset and distance. Always in [-1, 1]. */
export function panFor(dx: number, rel: number): number {
  const spread = Math.max(1, Math.abs(rel) * 0.15);
  return Math.max(-1, Math.min(1, dx / (6 + spread)));
}

/** Doppler-style pitch ratio. Approaching sounds higher, receding lower, bounded so it never sounds broken. */
export function dopplerRate(closing: number): number {
  return Math.max(0.78, Math.min(1.28, 1 + 0.16 * Math.max(-1.5, Math.min(1.5, closing / 30))));
}

/** The N nearest audible actors, nearest first. Pure. */
export function pickActors(actors: readonly Actor[], max = MAX_VOICES): Actor[] {
  return actors
    .map((a) => ({ a, d: Math.hypot(a.rel, a.dx) }))
    .filter((x) => x.d < HEAR_RANGE)
    .sort((x, y) => x.d - y.d)
    .slice(0, max)
    .map((x) => x.a);
}

interface ProcSpec {
  osc: { type: OscillatorType; f: number; detune?: number; gain: number }[];
  lp: number;
  /** Amplitude modulation (engine pulses). */
  am: { f: number; depth: number };
  /** Noise layer: band-pass centre and gain. */
  noise?: { f: number; q: number; gain: number; pulse?: number };
}

const SPECS: Record<ActorKind, ProcSpec> = {
  taxi: { osc: [{ type: 'sawtooth', f: 62, gain: 0.5 }, { type: 'square', f: 124, detune: 6, gain: 0.22 }], lp: 520, am: { f: 17, depth: 0.25 }, noise: { f: 800, q: 0.7, gain: 0.05 } },
  matatu: { osc: [{ type: 'sawtooth', f: 52, gain: 0.55 }, { type: 'square', f: 104, detune: 8, gain: 0.24 }], lp: 460, am: { f: 15, depth: 0.28 }, noise: { f: 700, q: 0.7, gain: 0.06 } },
  bus: { osc: [{ type: 'sawtooth', f: 38, gain: 0.7 }, { type: 'sawtooth', f: 76, detune: 10, gain: 0.25 }], lp: 300, am: { f: 12, depth: 0.4 }, noise: { f: 400, q: 0.6, gain: 0.09 } },
  truck: { osc: [{ type: 'sawtooth', f: 32, gain: 0.8 }, { type: 'square', f: 64, detune: 9, gain: 0.3 }], lp: 260, am: { f: 10, depth: 0.45 }, noise: { f: 350, q: 0.6, gain: 0.1 } },
  tractor: { osc: [{ type: 'square', f: 28, gain: 0.7 }, { type: 'sawtooth', f: 56, gain: 0.25 }], lp: 220, am: { f: 7, depth: 0.6 }, noise: { f: 300, q: 0.8, gain: 0.07 } },
  overloaded: { osc: [{ type: 'sawtooth', f: 96, gain: 0.45 }, { type: 'square', f: 192, detune: 12, gain: 0.2 }], lp: 1100, am: { f: 26, depth: 0.3 }, noise: { f: 1800, q: 1, gain: 0.04 } },
  wrongway: { osc: [{ type: 'sawtooth', f: 110, gain: 0.5 }, { type: 'square', f: 220, detune: 14, gain: 0.22 }], lp: 1300, am: { f: 30, depth: 0.3 }, noise: { f: 2000, q: 1, gain: 0.05 } },
  snatcher: { osc: [{ type: 'sawtooth', f: 120, gain: 0.4 }, { type: 'square', f: 240, detune: 20, gain: 0.2 }], lp: 1500, am: { f: 22, depth: 0.5 }, noise: { f: 3200, q: 2, gain: 0.07, pulse: 13 } },
  police: { osc: [{ type: 'sawtooth', f: 58, gain: 0.5 }, { type: 'sine', f: 760, gain: 0.05 }], lp: 900, am: { f: 16, depth: 0.2 }, noise: { f: 900, q: 0.7, gain: 0.04 } },
  ghost: { osc: [{ type: 'sine', f: 196, gain: 0.3 }, { type: 'sine', f: 198.3, gain: 0.3 }, { type: 'triangle', f: 392.6, gain: 0.08 }], lp: 1400, am: { f: 0.35, depth: 0.7 }, noise: { f: 1100, q: 0.9, gain: 0.12, pulse: 0.5 } },
};

interface Voice {
  kind: ActorKind | null;
  id: number;
  out: GainNode;
  pan: StereoPannerNode;
  oscs: OscillatorNode[];
  base: number[];
  bp?: BiquadFilterNode;
  stop: () => void;
}

/** A small pool of positional loop voices for the nearest vehicles, snatchers, police and ghosts. */
export class ActorVoices {
  private voices: Voice[] = [];
  private bus: GainNode;
  /** Optional recorded loops by kind (from the sound generator); the procedural voices are the fallback. */
  samples: Partial<Record<ActorKind, AudioBuffer>> = {};

  constructor(private m: Mixer) {
    this.bus = m.ctx.createGain();
    this.bus.gain.value = 0.9;
    this.bus.connect(m.sfx);
  }

  private build(kind: ActorKind): Voice {
    const ctx = this.m.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    const pan = ctx.createStereoPanner();
    out.connect(pan).connect(this.bus);
    const oscs: OscillatorNode[] = [];
    const base: number[] = [];
    const stops: (() => void)[] = [];
    const buf = this.samples[kind];
    let bp: BiquadFilterNode | undefined;
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      src.connect(out);
      src.start();
      stops.push(() => { try { src.stop(); } catch { /* stopped */ } });
      const v: Voice = { kind, id: -1, out, pan, oscs: [], base: [], stop: () => stops.forEach((s) => s()) };
      (v as unknown as { src: AudioBufferSourceNode }).src = src;
      return v;
    }
    const spec = SPECS[kind];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = spec.lp;
    const am = ctx.createGain();
    am.gain.value = 1 - spec.am.depth / 2;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = spec.am.f;
    const lfoG = ctx.createGain();
    lfoG.gain.value = spec.am.depth / 2;
    lfo.connect(lfoG).connect(am.gain);
    lfo.start();
    stops.push(() => { try { lfo.stop(); } catch { /* stopped */ } });
    for (const o of spec.osc) {
      const osc = ctx.createOscillator();
      osc.type = o.type; osc.frequency.value = o.f; osc.detune.value = o.detune ?? 0;
      const g = ctx.createGain(); g.gain.value = o.gain;
      osc.connect(g).connect(lp);
      osc.start();
      oscs.push(osc); base.push(o.f);
      stops.push(() => { try { osc.stop(); } catch { /* stopped */ } });
    }
    lp.connect(am).connect(out);
    if (spec.noise) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx, 2); src.loop = true;
      bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = spec.noise.f; bp.Q.value = spec.noise.q;
      const ng = ctx.createGain(); ng.gain.value = spec.noise.gain;
      if (spec.noise.pulse) {
        const pl = ctx.createOscillator(); pl.frequency.value = spec.noise.pulse;
        const pg = ctx.createGain(); pg.gain.value = spec.noise.gain * 0.9;
        pl.connect(pg).connect(ng.gain); pl.start();
        stops.push(() => { try { pl.stop(); } catch { /* stopped */ } });
      }
      src.connect(bp).connect(ng).connect(out);
      src.start();
      stops.push(() => { try { src.stop(); } catch { /* stopped */ } });
    }
    return { kind, id: -1, out, pan, oscs, base, bp, stop: () => stops.forEach((s) => s()) };
  }

  /** Assigns the nearest actors to voices and sets gain, pan and pitch for this frame. */
  update(actors: readonly Actor[], muted: boolean): void {
    const ctx = this.m.ctx;
    const chosen = muted ? [] : pickActors(actors);
    // keep voices whose actor is still chosen; free the rest
    const free: Voice[] = [];
    const keep = new Map<number, Voice>();
    for (const v of this.voices) {
      const a = chosen.find((c) => c.id === v.id && c.kind === v.kind);
      if (a) keep.set(a.id, v); else free.push(v);
    }
    this.voices = [...keep.values()];
    for (const v of free) { ramp(v.out.gain, 0, ctx, 0.08); setTimeout(() => v.stop(), 400); }
    for (const a of chosen) {
      let v = keep.get(a.id);
      if (!v) {
        v = this.build(a.kind);
        v.id = a.id;
        this.voices.push(v);
      }
      const d = Math.hypot(a.rel, a.dx);
      const g = BASE_GAIN[a.kind] * distanceGain(d);
      ramp(v.out.gain, g, ctx, 0.06);
      ramp(v.pan.pan, panFor(a.dx, a.rel), ctx, 0.05);
      const pitch = (0.85 + Math.min(1, Math.abs(a.speed) / 30) * 0.5) * dopplerRate(a.closing);
      v.oscs.forEach((o, i) => ramp(o.frequency, v!.base[i]! * pitch, ctx, 0.08));
      const src = (v as unknown as { src?: AudioBufferSourceNode }).src;
      if (src) ramp(src.playbackRate, pitch, ctx, 0.08);
    }
  }

  stop(): void {
    for (const v of this.voices) { ramp(v.out.gain, 0, this.m.ctx, 0.1); setTimeout(() => v.stop(), 500); }
    this.voices = [];
  }

  get active(): number {
    return this.voices.length;
  }
}
