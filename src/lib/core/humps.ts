import type { Level } from './levels';

/**
 * Speed humps, where Ugandan roads have them: before schools and zebra crossings, before traffic signals, at the
 * approach to fuel stations and police checkpoints. Pure and deterministic (derived from the level data).
 */
/** Above this speed (m/s, about 30 km/h, just over the SLOW button's pace) a hump jolts the bike and costs some speed. */
export const HUMP_SOFT = 8.5;
/** Above this (about 43 km/h) the rider is bounced off the seat: a lantern goes out and it costs points. */
export const HUMP_HARD = 12;
/** Depth of the hump along the road (m), for the renderer. */
export const HUMP_DEPTH = 1.6;

const cache = new WeakMap<Level, number[]>();
export function humpsFor(level: Level): number[] {
  const hit = cache.get(level);
  if (hit) return hit;
  const out: number[] = [];
  for (const z of level.zones) if (z.kind === 'school' || z.kind === 'zebra') out.push(z.at - 15);
  for (const sg of level.signals) out.push(sg.at - 45);
  for (const st of level.stations) if (st.kind !== 'police') out.push(st.at - 30);
  for (const cp of level.checkpoints) out.push(cp - 60);
  const sorted = out.filter((z) => z > 40 && z < level.length - 20).sort((a, b) => a - b);
  // never two within 25 m of each other
  const res = sorted.filter((z, i) => i === 0 || z - sorted[i - 1]! > 25);
  cache.set(level, res);
  return res;
}
