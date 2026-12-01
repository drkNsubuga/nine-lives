import { noiseBuffer, ramp, type Mixer } from './mixer';

export type SfxName = 'swish' | 'lifeLost' | 'hit' | 'pothole' | 'helmet' | 'zoneWarning' | 'zoneSpeeding' | 'whisper' | 'gameOver' | 'win' | 'tick' | 'horn' | 'skid' | 'violation' | 'thunder' | 'passby'
  | 'dog' | 'goat' | 'cow'
  | 'cough' | 'stall' | 'limp' | 'robbed' | 'flashclick' | 'sosdial' | 'charge' | 'alert';

function env(g: GainNode, ctx: AudioContext, t0: number, attack: number, peak: number, decay: number): void {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
}

function tone(m: Mixer, bus: GainNode, type: OscillatorType, freq: number, t0: number, attack: number, peak: number, decay: number, endFreq?: number): void {
  const o = m.ctx.createOscillator();
  const g = m.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t0 + attack + decay);
  env(g, m.ctx, t0, attack, peak, decay);
  o.connect(g).connect(bus);
  o.start(t0);
  o.stop(t0 + attack + decay + 0.05);
}

function noise(m: Mixer, bus: GainNode, t0: number, dur: number, peak: number, filter: { type: BiquadFilterType; from: number; to: number; q?: number }): void {
  const src = m.ctx.createBufferSource();
  src.buffer = noiseBuffer(m.ctx, dur + 0.1);
  const f = m.ctx.createBiquadFilter();
  f.type = filter.type;
  f.Q.value = filter.q ?? 1;
  f.frequency.setValueAtTime(filter.from, t0);
  f.frequency.exponentialRampToValueAtTime(filter.to, t0 + dur);
  const g = m.ctx.createGain();
  env(g, m.ctx, t0, Math.min(0.08, dur / 3), peak, dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t0);
  src.stop(t0 + dur + 0.1);
}

/** Procedural SFX recipes (0 KB). Calm by design: no stings, no screams. */
export function playSfx(m: Mixer, name: SfxName): void {
  const t = m.ctx.currentTime + 0.01;
  const s = m.sfx;
  switch (name) {
    case 'tick':
      tone(m, s, 'sine', 880, t, 0.005, 0.15, 0.06);
      break;
    case 'horn': // a matatu horn: two close tones, short, not shrill
      for (const f of [392, 494]) tone(m, s, 'sawtooth', f, t, 0.02, 0.1, 0.38);
      noise(m, s, t, 0.4, 0.03, { type: 'bandpass', from: 700, to: 700, q: 2 });
      break;
    case 'skid':
      noise(m, s, t, 0.7, 0.2, { type: 'bandpass', from: 1700, to: 900, q: 3 });
      tone(m, s, 'triangle', 640, t, 0.05, 0.05, 0.6, 420);
      break;
    case 'violation': // a soft low two-note chime
      tone(m, s, 'sine', 330, t, 0.01, 0.22, 0.9);
      tone(m, s, 'sine', 247, t + 0.2, 0.01, 0.22, 1.3);
      break;
    case 'thunder':
      noise(m, m.ambience, t, 3.2, 0.25, { type: 'lowpass', from: 420, to: 80 });
      tone(m, m.ambience, 'sine', 48, t + 0.1, 0.4, 0.2, 2.6, 34);
      break;
    case 'passby':
      noise(m, s, t, 0.9, 0.22, { type: 'bandpass', from: 1500, to: 300, q: 0.9 });
      break;
    case 'dog': // two short barks
      for (const dt of [0, 0.22]) { tone(m, s, 'sawtooth', 420, t + dt, 0.004, 0.2, 0.1, 260); noise(m, s, t + dt, 0.12, 0.14, { type: 'bandpass', from: 1100, to: 600, q: 1.5 }); }
      break;
    case 'goat': // a wobbling bleat
      for (const dt of [0, 0.09, 0.18, 0.27]) tone(m, s, 'sawtooth', 520 - dt * 120, t + dt, 0.01, 0.1, 0.1, 440);
      noise(m, s, t, 0.4, 0.05, { type: 'bandpass', from: 900, to: 700, q: 2 });
      break;
    case 'cow': // a long low moo
      tone(m, s, 'sawtooth', 135, t, 0.15, 0.2, 1.1, 96);
      tone(m, s, 'triangle', 270, t + 0.05, 0.15, 0.1, 1.0, 190);
      break;
    case 'cough': // petrol engine misfiring: a dull putter
      tone(m, s, 'sawtooth', 90, t, 0.005, 0.25, 0.09, 55);
      noise(m, s, t, 0.12, 0.12, { type: 'lowpass', from: 500, to: 120 });
      break;
    case 'stall':
      tone(m, s, 'sawtooth', 70, t, 0.01, 0.3, 0.7, 28);
      noise(m, s, t, 0.5, 0.1, { type: 'lowpass', from: 300, to: 60 });
      break;
    case 'limp': // electric limp-mode warning: two soft beeps
      tone(m, s, 'sine', 740, t, 0.005, 0.18, 0.12);
      tone(m, s, 'sine', 740, t + 0.22, 0.005, 0.18, 0.12);
      break;
    case 'alert': // a low-power chime
      tone(m, s, 'triangle', 520, t, 0.01, 0.2, 0.5);
      tone(m, s, 'triangle', 392, t + 0.18, 0.01, 0.2, 0.7);
      break;
    case 'robbed':
      tone(m, s, 'sine', 196, t, 0.02, 0.35, 1.4, 130);
      noise(m, s, t, 0.3, 0.12, { type: 'lowpass', from: 800, to: 150 });
      break;
    case 'flashclick':
      tone(m, s, 'square', 1800, t, 0.002, 0.06, 0.03);
      tone(m, s, 'sine', 600, t + 0.03, 0.002, 0.1, 0.12);
      break;
    case 'sosdial': // phone dial beeps
      for (let i = 0; i < 4; i++) tone(m, s, 'sine', i % 2 ? 940 : 770, t + i * 0.12, 0.003, 0.14, 0.08);
      break;
    case 'charge':
      tone(m, s, 'triangle', 440, t, 0.01, 0.2, 0.3);
      tone(m, s, 'triangle', 660, t + 0.12, 0.01, 0.2, 0.5);
      break;
    case 'swish':
      noise(m, s, t, 0.12, 0.25, { type: 'bandpass', from: 600, to: 2400, q: 1.2 });
      break;
    case 'lifeLost': // descending fifth bell, 3 partials
      for (const [f, p] of [[392, 0.3], [588, 0.16], [1176, 0.07]] as const) {
        tone(m, s, 'sine', f, t, 0.01, p, 1.4);
        tone(m, s, 'sine', f * 0.667, t + 0.28, 0.01, p * 0.9, 1.8);
      }
      break;
    case 'hit':
      tone(m, s, 'sine', 70, t, 0.005, 0.7, 0.18, 45);
      noise(m, s, t, 0.15, 0.3, { type: 'lowpass', from: 900, to: 200 });
      break;
    case 'pothole':
      tone(m, s, 'sine', 90, t, 0.005, 0.5, 0.12, 55);
      noise(m, s, t + 0.03, 0.2, 0.18, { type: 'bandpass', from: 500, to: 300, q: 4 });
      break;
    case 'helmet': // two-note rising chime, major third
      tone(m, s, 'triangle', 523, t, 0.01, 0.3, 0.5);
      tone(m, s, 'triangle', 659, t + 0.14, 0.01, 0.3, 0.9);
      break;
    case 'zoneWarning': // slow swell of detuned low drones + air
      for (const f of [55, 55.7, 82.4]) tone(m, s, 'sawtooth', f, t, 1.0, 0.07, 1.4);
      noise(m, s, t, 2, 0.08, { type: 'lowpass', from: 300, to: 900 });
      break;
    case 'zoneSpeeding': // heartbeat: two pulses
      for (const dt of [0, 0.22]) tone(m, s, 'sine', 62, t + dt, 0.01, 0.55, 0.16, 42);
      break;
    case 'whisper': // breath: band-passed noise swell 1-4 kHz
      noise(m, s, t, 0.8, 0.22, { type: 'bandpass', from: 1000, to: 3800, q: 0.8 });
      ramp(m.duck.gain, 0.5, m.ctx, 0.05); // -6 dB
      setTimeout(() => ramp(m.duck.gain, 1, m.ctx, 0.3), 1100);
      break;
    case 'gameOver': // muffled low tone, slow fade
      tone(m, s, 'sine', 110, t, 0.3, 0.3, 2.8, 82);
      noise(m, s, t, 1.6, 0.06, { type: 'lowpass', from: 400, to: 120 });
      break;
    case 'win': // warm open-fifth pad rising + synthetic birdsong
      for (const f of [196, 294, 392]) tone(m, s, 'triangle', f, t, 0.8, 0.14, 3);
      for (let i = 0; i < 5; i++) tone(m, s, 'sine', 2400 + Math.random() * 900, t + 0.6 + i * 0.28, 0.02, 0.05, 0.18, 3200 + Math.random() * 500);
      break;
  }
}

export interface EngineHum {
  /** level 0..1 scales the whole voice (0 = silent, e.g. when a real engine sample plays). */
  update(speed: number, level?: number): void;
  stop(): void;
}

/** Two detuned saws through a low-pass; frequency and gain follow speed; light tremolo. */
export function createEngineHum(m: Mixer): EngineHum {
  const { ctx } = m;
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = 'sawtooth';
  b.type = 'sawtooth';
  b.detune.value = 14;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 320;
  const g = ctx.createGain();
  g.gain.value = 0;
  const trem = ctx.createOscillator();
  trem.frequency.value = 9;
  const tremGain = ctx.createGain();
  tremGain.gain.value = 0.02;
  trem.connect(tremGain).connect(g.gain);
  a.connect(lp);
  b.connect(lp);
  lp.connect(g).connect(m.sfx);
  a.start();
  b.start();
  trem.start();
  return {
    update(speed, level = 1) {
      const k = Math.min(1, speed / 30);
      const f = 55 + k * 85;
      ramp(a.frequency, f, ctx, 0.1);
      ramp(b.frequency, f * 1.005, ctx, 0.1);
      ramp(lp.frequency, 240 + k * 380, ctx, 0.15);
      ramp(g.gain, level * (0.03 + k * 0.1), ctx, 0.15);
      ramp(trem.frequency, 7 + k * 24, ctx, 0.2);
      ramp(tremGain.gain, 0.012 + k * 0.03, ctx, 0.2);
    },
    stop() {
      ramp(g.gain, 0, ctx, 0.1);
      setTimeout(() => { a.stop(); b.stop(); trem.stop(); }, 400);
    },
  };
}

/** Wind (brown noise) + sparse insect chirps. */
export function createAmbience(m: Mixer): { stop(): void } {
  const { ctx } = m;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 6, 'brown');
  src.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 500;
  const g = ctx.createGain();
  g.gain.value = 0.5;
  src.connect(lp).connect(g).connect(m.ambience);
  src.start();
  const chirp = window.setInterval(() => {
    if (Math.random() < 0.6 && ctx.state === 'running') {
      const t = ctx.currentTime + 0.01;
      const f = 4200 + Math.random() * 1200;
      for (let i = 0; i < 3; i++) tone(m, m.ambience, 'sine', f, t + i * 0.07, 0.005, 0.03, 0.04);
    }
  }, 1500);
  return {
    stop() {
      window.clearInterval(chirp);
      ramp(g.gain, 0, ctx, 0.2);
      setTimeout(() => src.stop(), 800);
    },
  };
}

/** Electric motor: a rising whine plus a low hum. Gain 0 until `update`. */
export function createEvWhine(m: Mixer): EngineHum {
  const { ctx } = m;
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = 'sine';
  b.type = 'triangle';
  const g = ctx.createGain();
  g.gain.value = 0;
  a.connect(g);
  b.connect(g);
  g.connect(m.sfx);
  a.start();
  b.start();
  return {
    update(speed) {
      const k = Math.min(1, speed / 30);
      ramp(a.frequency, 320 + k * 1100, ctx, 0.12);
      ramp(b.frequency, 160 + k * 550, ctx, 0.12);
      ramp(g.gain, speed < 0.5 ? 0.0 : 0.02 + k * 0.045, ctx, 0.15);
    },
    stop() {
      ramp(g.gain, 0, ctx, 0.1);
      setTimeout(() => { a.stop(); b.stop(); }, 400);
    },
  };
}