import type { Level } from './levels';

export const ZONE_WARN_DISTANCE = 75;
export const ZONE_GRACE = 1.5;
export const ZONE_DRAIN_SECONDS = 1.6;

export function zoneIndexAt(z: number, level: Level): number {
  return level.zones.findIndex((s) => z >= s && z <= s + level.zoneLength);
}

export function zoneWarningDue(z: number, level: Level, warned: readonly boolean[]): number {
  return level.zones.findIndex((s, i) => !warned[i] && s - z <= ZONE_WARN_DISTANCE && z <= s + level.zoneLength);
}

/** Accumulates time spent above limit + grace inside a zone; returns how many lives to drain. */
export function drainStep(
  timer: number,
  speed: number,
  inZone: boolean,
  dt: number,
  limit: number,
): { timer: number; drained: number } {
  if (!inZone || speed <= limit + ZONE_GRACE) return { timer: 0, drained: 0 };
  let t = timer + dt;
  let drained = 0;
  while (t >= ZONE_DRAIN_SECONDS - 1e-9) {
    t -= ZONE_DRAIN_SECONDS;
    drained++;
  }
  return { timer: Math.max(0, t), drained };
}
