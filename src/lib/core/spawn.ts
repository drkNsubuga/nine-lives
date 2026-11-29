import type { Rng } from './rng';
import { rngInt, rngRange } from './rng';
import { SPAWN_KINDS, type Level, type SpawnKind } from './levels';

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

function pickKind(rng: Rng, level: Level): SpawnKind {
  const total = SPAWN_KINDS.reduce((s, k) => s + Math.max(0, level.spawnWeights[k]), 0);
  let r = rng.next() * total;
  for (const k of SPAWN_KINDS) {
    r -= Math.max(0, level.spawnWeights[k]);
    if (r < 0) return k;
  }
  return 'pothole';
}

/** Plans the next spawn group after `fromZ`. Never fills all three lanes (at most 2 items). */
export function planSpawn(rng: Rng, fromZ: number, level: Level): SpawnGroup {
  const z = fromZ + rngRange(rng, GAP_MIN, GAP_MAX);
  const first: Spawn = { kind: pickKind(rng, level), lane: rngInt(rng, 0, 2) };
  const items = [first];
  if (rng.next() < level.groupChance) {
    let lane = rngInt(rng, 0, 2);
    if (lane === first.lane) lane = (lane + 1 + rngInt(rng, 0, 1)) % 3;
    const kind = pickKind(rng, level);
    // two crossing pedestrians in one group would close the road; keep one
    items.push({ kind: kind === 'pedestrian' && first.kind === 'pedestrian' ? 'pothole' : kind, lane });
  }
  return { z, items };
}

/** Lanes blocked by a group (helmets do not block). */
export function blockedLanes(group: SpawnGroup): Set<number> {
  return new Set(group.items.filter((i) => i.kind !== 'helmet').map((i) => i.lane));
}
