export type SpawnKind = 'pothole' | 'overloaded' | 'wrongway' | 'pedestrian' | 'helmet';
export const SPAWN_KINDS: readonly SpawnKind[] = ['pothole', 'overloaded', 'wrongway', 'pedestrian', 'helmet'];

export interface Level {
  id: number;
  name: string;
  length: number;
  /** Start distance (m) of each junction zone. */
  zones: number[];
  zoneLength: number;
  /** Speed limit inside zones (units/s). */
  zoneLimit: number;
  spawnWeights: Record<SpawnKind, number>;
  /** Probability that a spawn group has two items. */
  groupChance: number;
  /** Acceleration multiplier (handling). */
  handling: number;
  /** Target speed when neither GO nor SLOW is held. */
  cruise: number;
}

export const LEVELS: readonly Level[] = [
  {
    id: 1, name: 'First Light', length: 1000, zones: [250, 550, 850], zoneLength: 50, zoneLimit: 15,
    spawnWeights: { pothole: 5, overloaded: 2, wrongway: 1, pedestrian: 2, helmet: 2 },
    groupChance: 0.2, handling: 1, cruise: 20,
  },
  {
    id: 2, name: 'Nine Lanterns', length: 1500, zones: [300, 750, 1150], zoneLength: 60, zoneLimit: 15,
    spawnWeights: { pothole: 4, overloaded: 3, wrongway: 2, pedestrian: 3, helmet: 2 },
    groupChance: 0.35, handling: 1, cruise: 20,
  },
  {
    id: 3, name: 'Long Road Home', length: 1800, zones: [300, 700, 1100, 1500], zoneLength: 70, zoneLimit: 15,
    spawnWeights: { pothole: 3, overloaded: 4, wrongway: 3, pedestrian: 4, helmet: 2 },
    groupChance: 0.5, handling: 1, cruise: 20,
  },
];

export const DEFAULT_LEVEL: Level = LEVELS[1]!;

export function getLevel(id: number): Level {
  return LEVELS.find((l) => l.id === id) ?? DEFAULT_LEVEL;
}

/** 0 stars when lives = 0, 3 stars when lives >= 8; monotone in between. */
export function starsFor(lives: number): number {
  if (lives <= 0) return 0;
  if (lives >= 8) return 3;
  return lives >= 5 ? 2 : 1;
}

/** Same UTC date => same seed. `date` is a Date or an ISO yyyy-mm-dd string. */
export function dailySeed(date: Date | string): number {
  const key = typeof date === 'string' ? date.slice(0, 10) : date.toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
