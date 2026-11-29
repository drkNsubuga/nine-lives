import type { Rng } from './rng';
import { rngInt, rngRange } from './rng';
import { SPAWN_KINDS, type Level, type SpawnKind, type SurfaceId } from './levels';

export const LANE_X = [-3, 0, 3] as const;
export const GAP_MIN = 20;
export const GAP_MAX = 38;

export interface Spawn {
  kind: SpawnKind;
  lane: number;
}
export interface SpawnGroup {
  z: number;
  items: Spawn[];
}

/** Kinds that move along the road in the player's direction (overtaking rules apply). */
export const SLOW_VEHICLES: readonly SpawnKind[] = ['matatu', 'bus', 'truck', 'tractor', 'overloaded'];
export const BIG_VEHICLES: readonly SpawnKind[] = ['bus', 'truck', 'tractor', 'matatu'];

function weight(level: Level, kind: SpawnKind, surface?: SurfaceId): number {
  const base = Math.max(0, level.spawnWeights[kind]);
  if (surface === 'potholed' && kind === 'pothole') return base * 3;
  if ((surface === 'mud' || surface === 'gravel') && kind === 'pothole') return base * 0.5;
  return base;
}

function pickKind(rng: Rng, level: Level, surface?: SurfaceId): SpawnKind {
  const total = SPAWN_KINDS.reduce((s, k) => s + weight(level, k, surface), 0);
  if (total <= 0) return 'pothole';
  let r = rng.next() * total;
  for (const k of SPAWN_KINDS) {
    r -= weight(level, k, surface);
    if (r < 0) return k;
  }
  return 'pothole';
}

/** Plans the next spawn group after `fromZ`. Never fills all three lanes (at most 2 items). */
export function planSpawn(rng: Rng, fromZ: number, level: Level, surface?: SurfaceId): SpawnGroup {
  const z = fromZ + rngRange(rng, GAP_MIN, GAP_MAX);
  const first: Spawn = { kind: pickKind(rng, level, surface), lane: rngInt(rng, 0, 2) };
  // slow big vehicles keep to the left so they can be overtaken on the right (drive on the left in Uganda)
  if (BIG_VEHICLES.includes(first.kind) && first.lane === 2 && rng.next() < 0.7) first.lane = rngInt(rng, 0, 1);
  const items = [first];
  if (rng.next() < level.groupChance) {
    let lane = rngInt(rng, 0, 2);
    if (lane === first.lane) lane = (lane + 1 + rngInt(rng, 0, 1)) % 3;
    let kind = pickKind(rng, level, surface);
    // two crossings or two big vehicles together would close the road
    if ((kind === 'pedestrian' || kind === 'animal') && (first.kind === 'pedestrian' || first.kind === 'animal')) kind = 'pothole';
    if (BIG_VEHICLES.includes(kind) && BIG_VEHICLES.includes(first.kind)) kind = 'pothole';
    if (kind === 'police' || first.kind === 'police') kind = 'helmet';
    items.push({ kind, lane });
  }
  return { z, items };
}

/** Lanes blocked by a group (helmets do not block). */
export function blockedLanes(group: SpawnGroup): Set<number> {
  return new Set(group.items.filter((i) => i.kind !== 'helmet').map((i) => i.lane));
}
