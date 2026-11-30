import { penaltyTotal } from './penalty';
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
  /** Points lost to broken rules, crashes and robberies (see penalty.ts). Overrides the old flat penalty. */
  penalty?: number;
}

/** Points for a ride. Pure. Never negative, never decreases when more distance is ridden with everything else equal. */
export function scoreRide(r: ScoreInput): number {
  return Math.max(0, earnedPoints(r) - (r.penalty ?? r.violations * 30 + r.robbed * 40));
}

/** Points earned before any penalty. */
export function earnedPoints(r: ScoreInput): number {
  const base = Math.floor(Math.max(0, r.distance));
  return base + (r.won ? 500 : 0) + Math.max(0, r.lives) * 40 + r.helmets * 25 + r.remedies * 60 + r.refuels * 20 + (r.violations === 0 && r.robbed === 0 ? 200 : 0);
}

/** Earned, lost and net points for a ride. 
et can be negative: it is what the rider's balance changes by. */
export function rideTotals(s: State, level: Level): { earned: number; penalty: number; net: number; score: number } {
  const violations = Object.values(s.violations).reduce((a, b) => a + b, 0);
  const input: ScoreInput = { won: s.phase === 'win', lives: s.lives, distance: Math.min(s.z, level.length), helmets: s.stats.helmets, remedies: s.stats.remedies, violations, robbed: s.stats.robbed, refuels: s.stats.refuels };
  const earned = earnedPoints(input);
  const penalty = penaltyTotal(s.log);
  return { earned, penalty, net: earned - penalty, score: Math.max(0, earned - penalty) };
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
    penalty: penaltyTotal(s.log),
  });
}
