import type { Tier } from '../render/quality';

export interface GovState {
  tier: Tier;
  /** Resolution scale 0.5..1. */
  scale: number;
  /** Smoothed frame time (ms). */
  avgMs: number;
  /** Time (ms) since the last change; a change is allowed only once per 3 s. */
  since: number;
  slowFor: number;
  fastFor: number;
}

export const SLOW_MS = 24; // below ~42 fps
export const FAST_MS = 15; // above ~66 fps
export const HYSTERESIS_MS = 3000;
export const MIN_SCALE = 0.5;

export function initGovernor(tier: Tier = 'medium'): GovState {
  return { tier, scale: 1, avgMs: 16.7, since: HYSTERESIS_MS, slowFor: 0, fastFor: 0 };
}

/** Initial tier from an average frame time measured during the ~2 s benchmark. */
export function pickTier(avgMs: number): Tier {
  return avgMs < 10 ? 'high' : avgMs < 20 ? 'medium' : 'low';
}

const ORDER: Tier[] = ['low', 'medium', 'high'];

/** Pure governor: feed each frame's duration; returns the next state. */
export function governorStep(g: GovState, frameMs: number): GovState {
  const ms = Math.min(frameMs, 100);
  const avg = g.avgMs * 0.9 + ms * 0.1;
  const slowFor = avg > SLOW_MS ? g.slowFor + ms : 0;
  const fastFor = avg < FAST_MS ? g.fastFor + ms : 0;
  const since = g.since + ms;
  const next: GovState = { ...g, avgMs: avg, slowFor, fastFor, since };
  if (since < HYSTERESIS_MS) return next;
  if (slowFor >= 1000) {
    if (g.scale > MIN_SCALE + 1e-9) return { ...next, scale: Math.max(MIN_SCALE, +(g.scale - 0.1).toFixed(2)), since: 0, slowFor: 0 };
    const i = ORDER.indexOf(g.tier);
    if (i > 0) return { ...next, tier: ORDER[i - 1]!, scale: 0.8, since: 0, slowFor: 0 };
  } else if (fastFor >= 3000) {
    if (g.scale < 1 - 1e-9) return { ...next, scale: Math.min(1, +(g.scale + 0.1).toFixed(2)), since: 0, fastFor: 0 };
  }
  return next;
}
