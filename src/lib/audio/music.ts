import { layersFor, type MusicState } from './director';
import { ramp, type Mixer } from './mixer';

/** Procedural music: detuned triangle pad + sparse pentatonic plucks + soft pulse. 0 KB. 72 BPM feel. */
const SCALE = [0, 2, 4, 7, 9]; // major pentatonic
const ROOT = 146.83; // D3

export function createMusic(m: Mixer) {
  const { ctx } = m;
  const padGain = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 700;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(lp.frequency);
  lfo.start();
  padGain.gain.value = 0;
  lp.connect(padGain).connect(m.music);
  const oscs: OscillatorNode[] = [];
  for (const [ratio, det] of [[1, -6], [1, 7], [1.5, 0], [2, 3]] as const) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = ROOT * ratio;
    o.detune.value = det;
    const g = ctx.createGain();
    g.gain.value = ratio === 2 ? 0.05 : 0.12;
    o.connect(g).connect(lp);
    o.start();
    oscs.push(o);
  }
  const swell = ctx.createGain();
  swell.gain.value = 0;
  for (const f of [ROOT / 4, ROOT / 4 * 1.012]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0.1;
    o.connect(g).connect(swell);
    o.start();
    oscs.push(o);
  }
  const swellLp = ctx.createBiquadFilter();
  swellLp.type = 'lowpass';
  swellLp.frequency.value = 220;
  swell.connect(swellLp).connect(m.music);

  const pulseGain = ctx.createGain();
  pulseGain.gain.value = 0;
  pulseGain.connect(m.music);

  let layers = layersFor('calm');
  let enabled = true;
  let lastState: MusicState = 'calm';
  let timer = 0;
  let running = true;
  const beat = 60 / 72;

  function pluck(t: number): void {
    const deg = SCALE[Math.floor(Math.random() * SCALE.length)]!;
    const oct = Math.random() < 0.35 ? 4 : 2;
    const f = ROOT * oct * Math.pow(2, deg / 12);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22 * layers.melody, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    o.connect(g).connect(m.music);
    o.start(t);
    o.stop(t + 2.5);
  }
  function pulse(t: number): void {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(pulseGain);
    o.start(t);
    o.stop(t + 0.35);
  }
  let beatN = 0;
  function schedule(): void {
    if (!running || !enabled || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.05;
    if (layers.pulse > 0.1 && beatN % 2 === 0) pulse(t);
    if (layers.melody > 0.05 && beatN % 4 === 0 && Math.random() < 0.55 * layers.melody + 0.1) pluck(t);
    beatN++;
  }
  timer = window.setInterval(schedule, beat * 1000);

  function set(state: MusicState): void {
    lastState = state;
    layers = layersFor(state);
    if (!enabled) return;
    ramp(padGain.gain, 0.5 * layers.pad, ctx, 0.8);
    ramp(swell.gain, layers.swell * 0.8, ctx, 1.2);
    ramp(pulseGain.gain, layers.pulse * 0.5, ctx, 0.6);
    ramp(lp.frequency, layers.brightness, ctx, 1.5);
  }
  set('calm');
  return {
    set,
    /** Turn the built-in music off (a custom track is playing) or back on. */
    setEnabled(on: boolean) {
      enabled = on;
      if (!on) { ramp(padGain.gain, 0, ctx, 0.4); ramp(swell.gain, 0, ctx, 0.4); ramp(pulseGain.gain, 0, ctx, 0.4); }
      else set(lastState);
    },
    stop() {
      running = false;
      window.clearInterval(timer);
      ramp(padGain.gain, 0, ctx, 0.3);
      ramp(swell.gain, 0, ctx, 0.3);
      setTimeout(() => oscs.forEach((o) => o.stop()), 1200);
    },
  };
}
