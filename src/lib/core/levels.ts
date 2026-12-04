export type SpawnKind =
  | 'pothole' | 'overloaded' | 'wrongway' | 'pedestrian' | 'helmet'
  | 'matatu' | 'bus' | 'truck' | 'tractor' | 'taxi' | 'police' | 'animal'
  | 'snatcher' | 'roadblock' | 'decoy';
export const SPAWN_KINDS: readonly SpawnKind[] = [
  'pothole', 'overloaded', 'wrongway', 'pedestrian', 'helmet', 'matatu', 'bus', 'truck', 'tractor', 'taxi', 'police', 'animal',
  'snatcher', 'roadblock', 'decoy',
];

export type SurfaceId = 'tarmac' | 'wet' | 'murram' | 'mud' | 'gravel' | 'potholed';
/** A roundabout is a signal-controlled circle: people and slow vehicles cross it, and the limit is thirty. */
export type ZoneKind = 'junction' | 'school' | 'zebra' | 'roundabout';

export interface Zone {
  at: number;
  length: number;
  /** Speed limit inside the zone (units/s; km/h = 2x). */
  limit: number;
  kind: ZoneKind;
}
export interface Section {
  from: number;
  to: number;
  surface: SurfaceId;
  /** Signed curvature (1/units). Positive bends right. 0 = straight. */
  curve: number;
  /** Road grade in percent. Positive climbs. Default 0. */
  grade?: number;
}

export type StationKind = 'fuel' | 'charge' | 'both' | 'police';
/** Refuel, recharge or police post. All are safe zones (criminals will not strike here). */
export interface Station {
  at: number;
  length: number;
  kind: StationKind;
}
export type AmbushKind = 'snatcher' | 'roadblock' | 'decoy';
export interface Ambush {
  at: number;
  kind: AmbushKind;
}
export interface Signal {
  /** Stop line distance. */
  at: number;
  /** Full cycle seconds; red for the first `red` seconds of each cycle. */
  cycle: number;
  red: number;
}

export interface Level {
  id: number;
  name: string;
  theme: 'stage' | 'ridge' | 'dawnhwy';
  length: number;
  zones: Zone[];
  sections: Section[];
  signals: Signal[];
  /** Distances of police checkpoints (a police car is placed in the road; slow to pass). */
  checkpoints: number[];
  stations: Station[];
  ambushes: Ambush[];
  spawnWeights: Record<SpawnKind, number>;
  groupChance: number;
  handling: number;
  cruise: number;
}

const w = (o: Partial<Record<SpawnKind, number>>): Record<SpawnKind, number> => ({
  pothole: 0, overloaded: 0, wrongway: 0, pedestrian: 0, helmet: 0, matatu: 0, bus: 0, truck: 0, tractor: 0, taxi: 0, police: 0, animal: 0, snatcher: 0, roadblock: 0, decoy: 0, ...o,
});
const z = (at: number, kind: ZoneKind, length = 60, limit = 15): Zone => ({ at, length, limit: kind === 'school' ? 11 : limit, kind });

export const LEVELS: readonly Level[] = [
  {
    id: 1, name: 'First Light', theme: 'stage', length: 1000,
    zones: [z(250, 'junction', 50), z(350, 'roundabout', 60), z(560, 'zebra', 50), z(850, 'junction', 50)],
    sections: [
      { from: 0, to: 300, surface: 'tarmac', curve: 0 },
      { from: 300, to: 420, surface: 'tarmac', curve: 0.004, grade: 4 },
      { from: 420, to: 700, surface: 'potholed', curve: 0 },
      { from: 700, to: 820, surface: 'wet', curve: -0.005, grade: -4 },
      { from: 820, to: 1000, surface: 'tarmac', curve: 0 },
    ],
    signals: [{ at: 380, cycle: 14, red: 6 }, { at: 480, cycle: 14, red: 6 }],
    checkpoints: [],
    stations: [{ at: 480, length: 30, kind: 'both' }, { at: 900, length: 30, kind: 'police' }],
    ambushes: [{ at: 620, kind: 'snatcher' }],
    spawnWeights: w({ pothole: 5, overloaded: 2, wrongway: 1, pedestrian: 2, helmet: 2, matatu: 2, taxi: 1, animal: 1 }),
    groupChance: 0.2, handling: 1, cruise: 20,
  },
  {
    id: 2, name: 'Nine Lanterns', theme: 'ridge', length: 1500,
    zones: [z(300, 'junction'), z(700, 'school'), z(1000, 'zebra'), z(1150, 'roundabout', 60), z(1300, 'junction')],
    sections: [
      { from: 0, to: 250, surface: 'wet', curve: 0 },
      { from: 250, to: 330, surface: 'wet', curve: 0.004, grade: 6 },
      { from: 330, to: 420, surface: 'wet', curve: 0.016, grade: 8 },
      { from: 420, to: 600, surface: 'murram', curve: -0.006, grade: -6 },
      { from: 600, to: 780, surface: 'murram', curve: 0 },
      { from: 780, to: 960, surface: 'mud', curve: 0.007, grade: 7 },
      { from: 960, to: 1050, surface: 'mud', curve: -0.019, grade: -9 },
      { from: 1050, to: 1150, surface: 'mud', curve: -0.006, grade: -6 },
      { from: 1150, to: 1300, surface: 'wet', curve: 0 },
      { from: 1300, to: 1500, surface: 'tarmac', curve: 0.004 },
    ],
    signals: [{ at: 1100, cycle: 16, red: 7 }, { at: 1180, cycle: 16, red: 7 }],
    checkpoints: [520],
    stations: [{ at: 640, length: 30, kind: 'both' }, { at: 1230, length: 30, kind: 'police' }],
    ambushes: [{ at: 380, kind: 'snatcher' }, { at: 1050, kind: 'roadblock' }, { at: 1400, kind: 'decoy' }],
    spawnWeights: w({ pothole: 3, overloaded: 2, wrongway: 2, pedestrian: 3, helmet: 3, matatu: 3, bus: 2, truck: 2, tractor: 1, taxi: 1, animal: 2 }),
    groupChance: 0.3, handling: 1, cruise: 20,
  },
  {
    id: 3, name: 'Long Road Home', theme: 'dawnhwy', length: 1800,
    zones: [z(300, 'junction', 70), z(650, 'school', 70), z(1000, 'zebra', 70), z(1350, 'junction', 70), z(1480, 'roundabout', 70), z(1600, 'school', 70)],
    sections: [
      { from: 0, to: 200, surface: 'tarmac', curve: 0 },
      { from: 200, to: 400, surface: 'gravel', curve: 0.007, grade: 6 },
      { from: 400, to: 480, surface: 'murram', curve: -0.018, grade: -10 },
      { from: 480, to: 600, surface: 'murram', curve: -0.004, grade: -6 },
      { from: 600, to: 800, surface: 'potholed', curve: 0 },
      { from: 800, to: 1000, surface: 'mud', curve: 0.009, grade: 9 },
      { from: 1000, to: 1200, surface: 'wet', curve: -0.006, grade: -9 },
      { from: 1200, to: 1300, surface: 'gravel', curve: 0.022, grade: 8 },
      { from: 1300, to: 1340, surface: 'gravel', curve: 0, grade: 6 },
      { from: 1340, to: 1450, surface: 'gravel', curve: -0.024, grade: -10 },
      { from: 1450, to: 1800, surface: 'tarmac', curve: -0.004 },
    ],
    signals: [{ at: 900, cycle: 16, red: 8 }, { at: 1250, cycle: 18, red: 8 }, { at: 1515, cycle: 18, red: 8 }],
    checkpoints: [480, 1150],
    stations: [{ at: 560, length: 30, kind: 'both' }, { at: 1000, length: 30, kind: 'police' }, { at: 1260, length: 30, kind: 'both' }],
    ambushes: [{ at: 300, kind: 'snatcher' }, { at: 820, kind: 'roadblock' }, { at: 1450, kind: 'snatcher' }, { at: 1650, kind: 'decoy' }],
    spawnWeights: w({ pothole: 3, overloaded: 2, wrongway: 2, pedestrian: 3, helmet: 3, matatu: 3, bus: 3, truck: 3, tractor: 1, taxi: 2, animal: 3 }),
    groupChance: 0.4, handling: 1, cruise: 20,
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

