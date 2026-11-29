import type { Level } from './levels';
import type { State } from './sim';

export interface ScoreInput {
  won: boolean;
  lives: number;
  /** Distance reached (units). */
  distance: number;
  helmets: number;
  remedies: number;
  violations: number;
  robbed: number;
  refuels: number;
}

/** Points for a ride. Pure. Never negative, never decreases when more distance is ridden with everything else equal. */
export function scoreRide(r: ScoreInput): number {
  const base = Math.floor(Math.max(0, r.distance));
  const bonus =
    (r.won ? 500 : 0) +
    Math.max(0, r.lives) * 40 +
    r.helmets * 25 +
    r.remedies * 60 +
    r.refuels * 20 +
    (r.violations === 0 && r.robbed === 0 ? 200 : 0);
  const penalty = r.violations * 30 + r.robbed * 40;
  return Math.max(0, base + bonus - penalty);
}

export function scoreFromState(s: State, level: Level): number {
  const violations = Object.values(s.violations).reduce((a, b) => a + b, 0);
  return scoreRide({
    won: s.phase === 'win',
    lives: s.lives,
    distance: Math.min(s.z, level.length),
    helmets: s.stats.helmets,
    remedies: s.stats.remedies,
    violations,
    robbed: s.stats.robbed,
    refuels: s.stats.refuels,
  });
}
