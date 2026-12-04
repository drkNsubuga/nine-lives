import type { RuleId } from './sim';

/** Everything that costs points: each broken rule, each crash, each other hit, each robbery. */
export type PenaltyKind = RuleId | 'crash' | 'hit' | 'hump' | 'robbed' | 'no_permit' | 'no_insurance';

/** Points lost per event (agreed with the project owner). */
export const PENALTY: Record<PenaltyKind, number> = {
  crash: 150,
  hit: 60,
  hump: 60,
  redlight: 100,
  checkpoint: 120,
  left_overtake: 60,
  speeding: 80,
  school_speeding: 120,
  zebra_speeding: 100,
  roundabout_speeding: 100,
  oncoming: 120,
  robbed: 100,
  no_permit: 150,
  no_insurance: 100,
};

export interface LogEntry {
  /** Ride time (s) and distance when it happened. */
  t: number;
  z: number;
  kind: PenaltyKind;
  /** Crash covered by insurance (costs half). */
  insured?: boolean;
}

export function penaltyTotal(log: readonly LogEntry[]): number {
  return log.reduce((a, e) => a + costOf(e), 0);
}

/** What one entry costs; an insured crash costs half. */
export const costOf = (e: LogEntry): number => (e.kind === 'crash' && e.insured ? Math.round(PENALTY.crash / 2) : PENALTY[e.kind]);

/** Per kind: how many times and the points lost, most costly first. */
export function penaltySummary(log: readonly LogEntry[]): { kind: PenaltyKind; count: number; cost: number }[] {
  const m = new Map<PenaltyKind, number>();
  const cost = new Map<PenaltyKind, number>();
  for (const e of log) { m.set(e.kind, (m.get(e.kind) ?? 0) + 1); cost.set(e.kind, (cost.get(e.kind) ?? 0) + costOf(e)); }
  return [...m].map(([kind, count]) => ({ kind, count, cost: cost.get(kind)! })).sort((a, b) => b.cost - a.cost);
}

/** Rules (not crashes or robberies) broken in a ride. */
export const isRule = (k: PenaltyKind): boolean => k !== 'crash' && k !== 'hit' && k !== 'hump' && k !== 'robbed';
