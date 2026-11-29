import { noiseBuffer, ramp, type Mixer } from './mixer';
import type { SurfaceId } from '../core/levels';

/** A looping sample voice with gain and playback-rate control. */
export class LoopVoice {
  private src: AudioBufferSourceNode;
  readonly gain: GainNode;
  constructor(private m: Mixer, buffer: AudioBuffer, bus: GainNode, volume = 0) {
    this.src = m.ctx.createBufferSource();
    this.src.buffer = buffer;
    this.src.loop = true;
    this.gain = m.ctx.createGain();
    this.gain.gain.value = volume;
    this.src.connect(this.gain).connect(bus);
    this.src.start();
  }
  set(volume: number, rate = 1, tc = 0.1): void {
    ramp(this.gain.gain, volume, this.m.ctx, tc);
    ramp(this.src.playbackRate, rate, this.m.ctx, tc);
  }
  stop(): void {
    ramp(this.gain.gain, 0, this.m.ctx, 0.1);
    setTimeout(() => { try { this.src.stop(); } catch { /* already stopped */ } }, 500);
  }
}

/** Tyre-on-road noise by surface: hiss on tarmac, spray on wet, crunch on murram and gravel, squelch in mud. */
export class SurfaceNoise {
  private src: AudioBufferSourceNode;
  private bp: BiquadFilterNode;
  private gain: GainNode;
  constructor(private m: Mixer) {
    this.src = m.ctx.createBufferSource();
    this.src.buffer = noiseBuffer(m.ctx, 3);
    this.src.loop = true;
    this.bp = m.ctx.createBiquadFilter();
    this.bp.type = 'bandpass';
    this.bp.frequency.value = 1500;
    this.bp.Q.value = 0.6;
    this.gain = m.ctx.createGain();
    this.gain.gain.value = 0;
    this.src.connect(this.bp).connect(this.gain).connect(m.sfx);
    this.src.start();
  }
  update(surface: SurfaceId, speed: number, sliding: boolean): void {
    const k = Math.min(1, speed / 30);
    const p: Record<SurfaceId, { f: number; q: number; g: number }> = {
      tarmac: { f: 2200, q: 0.5, g: 0.05 },
      potholed: { f: 1400, q: 0.6, g: 0.09 },
      wet: { f: 3200, q: 0.5, g: 0.13 },
      murram: { f: 1800, q: 0.9, g: 0.16 },
      gravel: { f: 2600, q: 1.1, g: 0.2 },
      mud: { f: 420, q: 0.8, g: 0.22 },
    };
    const s = p[surface];
    ramp(this.bp.frequency, sliding ? s.f * 1.6 : s.f, this.m.ctx, 0.2);
    this.bp.Q.value = s.q;
    ramp(this.gain.gain, s.g * k * (sliding ? 1.8 : 1), this.m.ctx, 0.15);
  }
  stop(): void {
    ramp(this.gain.gain, 0, this.m.ctx, 0.1);
    setTimeout(() => { try { this.src.stop(); } catch { /* already stopped */ } }, 500);
  }
}
