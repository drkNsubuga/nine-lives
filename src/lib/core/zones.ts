import type { Level, Station, Zone } from './levels';

export const ZONE_WARN_DISTANCE = 75;
export const ZONE_GRACE = 1.5;
export const ZONE_DRAIN_SECONDS = 1.6;

export function zoneIndexAt(z: number, level: Level): number {
  return level.zones.findIndex((s) => z >= s.at && z <= s.at + s.length);
}

export function zoneAt(z: number, level: Level): Zone | null {
  const i = zoneIndexAt(z, level);
  return i < 0 ? null : level.zones[i]!;
}

export function zoneWarningDue(z: number, level: Level, warned: readonly boolean[]): number {
  return level.zones.findIndex((s, i) => !warned[i] && s.at - z <= ZONE_WARN_DISTANCE && z <= s.at + s.length);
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

/** Traffic signal: true while red. Deterministic in sim time. */
export function isRed(t: number, cycle: number, red: number): boolean {
  return t % cycle < red;
}

/** The station (fuel, charger or police post) the rider is inside, if any. Stations are safe zones. */
export function stationAt(z: number, level: Level): Station | null {
  return level.stations.find((s) => z >= s.at && z <= s.at + s.length) ?? null;
}