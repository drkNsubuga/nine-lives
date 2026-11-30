import { describe, expect, it } from 'vitest';
import { DEFAULT_LEVEL, type Level } from './levels';
import { FIXED_DT, ONCOMING_GRACE, init, step, type Hazard } from './sim';
import { PENALTY, penaltySummary, penaltyTotal } from './penalty';
import { rideTotals } from './score';
import { settleRide } from './progress';

const quiet: Level = {
  ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], stations: [], ambushes: [], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }],
  spawnWeights: Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'],
};

describe('penalties', () => {
  it('a crash is logged and costs 150 points', () => {
    const bus: Hazard = { id: 1, kind: 'bus', x: 0, z: 30, vz: 0, dir: 0, walking: false, done: false, variant: 0, latch: true, timer: 0 };
    let s = { ...init(1, quiet), speed: 20, lane: 1, x: 0, hazards: [bus] };
    for (let i = 0; i < 200; i++) s = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet).state;
    expect(s.log.map((e) => e.kind)).toContain('crash');
    expect(penaltyTotal(s.log)).toBe(PENALTY.crash);
  });
  it('riding in the oncoming lane breaks a rule after the grace time and fills the lane with traffic', () => {
    let s = { ...init(1, quiet), speed: 15 };
    s = step(s, { lane: 1, throttle: 'none' }, FIXED_DT, quiet).state; // lane 2 = oncoming
    for (let i = 0; i < Math.ceil((ONCOMING_GRACE + 0.5) / FIXED_DT); i++) s = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet).state;
    expect(s.violations.oncoming ?? 0).toBeGreaterThanOrEqual(1);
    expect(s.hazards.some((h) => h.vz < 0)).toBe(true);
  });
  it('net points can go below the earnings, the balance never below 0', () => {
    let s = init(1, quiet);
    s = { ...s, log: [{ t: 1, z: 10, kind: 'crash' }, { t: 2, z: 20, kind: 'redlight' }, { t: 3, z: 30, kind: 'redlight' }] };
    const t = rideTotals(s, quiet);
    expect(t.penalty).toBe(350);
    expect(t.net).toBe(t.earned - 350);
    expect(t.score).toBe(Math.max(0, t.net));
    expect(penaltySummary(s.log)[0]).toEqual({ kind: 'redlight', count: 2, cost: 200 });
    const p = settleRide({ v: 2, stars: {}, points: 50, owned: { reserve: 0, helmet: 0, vest: 0, tyres: 0, headlight: 0, powerbank: 0 }, equipped: [], bike: 'fuel', name: 'R', board: [] } as never, { score: 0, net: -300, level: 1, lives: 0, won: false, daily: false, day: '2026-11-30', consumed: [] });
    expect(p.points).toBe(0);
  });
});
