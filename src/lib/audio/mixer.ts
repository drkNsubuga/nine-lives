export interface Mixer {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  sfx: GainNode;
  ambience: GainNode;
  /** Extra gain used for ducking music under whispers. */
  duck: GainNode;
}

export const BUS_GAINS = { music: 0.35, sfx: 0.8, ambience: 0.4 } as const;

/** buses -> master -> limiter (~ -3 dBFS) -> destination */
export function createMixer(): Mixer | null {
  const AC: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.12;
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(limiter).connect(ctx.destination);
  const make = (v: number) => {
    const g = ctx.createGain();
    g.gain.value = v;
    return g;
  };
  const music = make(BUS_GAINS.music);
  const duck = make(1);
  const sfx = make(BUS_GAINS.sfx);
  const ambience = make(BUS_GAINS.ambience);
  music.connect(duck).connect(master);
  sfx.connect(master);
  ambience.connect(master);
  return { ctx, master, music, sfx, ambience, duck };
}

export function ramp(param: AudioParam, value: number, ctx: AudioContext, timeConstant = 0.08): void {
  param.setTargetAtTime(value, ctx.currentTime, timeConstant);
}

export function noiseBuffer(ctx: AudioContext, seconds: number, kind: 'white' | 'brown' = 'white'): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}
