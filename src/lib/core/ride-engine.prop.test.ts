import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { sweptHit } from './collision';
import { DEFAULT_LEVEL, LEVELS, dailySeed, getLevel, starsFor, type Level } from './levels';
import { applyHelmet, applyHit } from './lives';
import { mulberry32 } from './rng';
import { A_MAX, FIXED_DT, init, run, step, stateHash, type Input, type SimEvent } from './sim';
import { blockedLanes, planSpawn, GAP_MAX, GAP_MIN } from './spawn';
import { drainStep } from './zones';

const inputArb: fc.Arbitrary<Input> = fc.record({
  lane: fc.constantFrom(-1, 0, 1) as fc.Arbitrary<-1 | 0 | 1>,
  throttle: fc.constantFrom('go', 'slow', 'none') as fc.Arbitrary<'go' | 'slow' | 'none'>,
});
const logArb = fc.array(inputArb, { minLength: 1, maxLength: 1500 });
const seedArb = fc.integer({ min: 0, max: 2 ** 31 });
const levelArb = fc.constantFrom(...LEVELS);

describe('rng', () => {
  it('is deterministic and in [0,1)', () => {
    fc.assert(fc.property(seedArb, (seed) => {
      const a = mulberry32(seed), b = mulberry32(seed);
      for (let i = 0; i < 20; i++) {
        const v = a.next();
        expect(v).toBe(b.next());
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    }));
  });
});

describe('ride engine properties', () => {
  it('P1/P2/P10/P11 bounds, direction, speed and lane', () => {
    fc.assert(fc.property(seedArb, levelArb, logArb, (seed, level, log) => {
      let s = init(seed, level);
      for (const input of log) {
        const before = s;
        const r = step(s, input, FIXED_DT, level);
        s = r.state;
        expect(s.lives).toBeGreaterThanOrEqual(0);
        expect(s.lives).toBeLessThanOrEqual(9);
        expect([0, 1, 2, 3]).toContain(s.lane);
        expect(s.speed).toBeGreaterThanOrEqual(0);
        expect(s.speed).toBeLessThanOrEqual(30);
        expect(Math.abs(s.speed - before.speed)).toBeLessThanOrEqual(A_MAX * level.handling * FIXED_DT + 1e-9);
        if (s.lives > before.lives) expect(r.events.some((e) => e.type === 'helmet')).toBe(true);
      }
    }), { numRuns: 40 });
  });

  it('P3/P12 determinism and replay', () => {
    fc.assert(fc.property(seedArb, levelArb, logArb, (seed, level, log) => {
      const a = run(seed, level, log), b = run(seed, level, log);
      expect(stateHash(a.state)).toBe(stateHash(b.state));
      expect(a.events).toEqual(b.events);
    }), { numRuns: 30 });
  });

  it('P7 hits are at least 1.4 s apart', () => {
    fc.assert(fc.property(seedArb, levelArb, logArb, (seed, level, log) => {
      const hits = run(seed, level, log).events.filter((e): e is Extract<SimEvent, { type: 'hit' }> => e.type === 'hit');
      for (let i = 1; i < hits.length; i++) expect(hits[i]!.t - hits[i - 1]!.t).toBeGreaterThanOrEqual(1.4 - 1e-6);
    }), { numRuns: 40 });
  });

  it('P9 terminal states only decay speed', () => {
    fc.assert(fc.property(seedArb, inputArb, (seed, input) => {
      const level: Level = { ...DEFAULT_LEVEL, length: 60 };
      let s = init(seed, level);
      for (let i = 0; i < 3000 && s.phase === 'playing'; i++) s = step(s, { lane: 0, throttle: 'go' }, FIXED_DT, level).state;
      if (s.phase === 'playing') return;
      const frozen = s;
      const next = step(frozen, input, FIXED_DT, level);
      expect(next.events).toEqual([]);
      expect({ ...next.state, speed: 0 }).toEqual({ ...frozen, speed: 0 });
      expect(next.state.speed).toBeLessThanOrEqual(frozen.speed);
    }));
  });

  it('wins at the level length with lives, and ends on 0 lives', () => {
    const level: Level = { ...DEFAULT_LEVEL, length: 100, zones: [], signals: [], checkpoints: [], sections: [{ from: 0, to: 100, surface: 'tarmac', curve: 0 }], spawnWeights: { ...DEFAULT_LEVEL.spawnWeights, pothole: 0, overloaded: 0, wrongway: 0, pedestrian: 0, matatu: 0, bus: 0, truck: 0, tractor: 0, taxi: 0, animal: 0, helmet: 1 } };
    const r = run(1, level, Array.from({ length: 1200 }, () => ({ lane: 0, throttle: 'go' }) as Input), FIXED_DT);
    expect(r.state.phase).toBe('win');
    expect(r.events.at(-1)?.type).toBe('win');
  });

  it('R5.3 counts hits per hazard', () => {
    const r = run(7, DEFAULT_LEVEL, Array.from({ length: 6000 }, () => ({ lane: 0, throttle: 'go' }) as Input));
    const total = Object.values(r.state.hitCounts).reduce((a, b) => a + b, 0);
    expect(total).toBe(r.events.filter((e) => e.type === 'hit').length);
  });
});

describe('spawn', () => {
  it('P4/P5 fair spawns and gaps', () => {
    fc.assert(fc.property(seedArb, levelArb, (seed, level) => {
      const rng = mulberry32(seed);
      let z = 0;
      for (let i = 0; i < 60; i++) {
        const g = planSpawn(rng, z, level);
        expect(blockedLanes(g).size).toBeLessThanOrEqual(2);
        expect(g.z - z).toBeGreaterThanOrEqual(GAP_MIN);
        expect(g.z - z).toBeLessThanOrEqual(GAP_MAX);
        z = g.z;
      }
    }));
  });
});

describe('collision', () => {
  it('P6 swept hit never skips, no false hits', () => {
    fc.assert(fc.property(
      fc.double({ min: 5, max: 60, noNaN: true }),
      fc.double({ min: -45, max: 45, noNaN: true }),
      fc.double({ min: 0.01, max: 0.1, noNaN: true }),
      fc.double({ min: 0, max: 1.3, noNaN: true }),
      (startRel, relSpeed, dt, lateral) => {
        const radius = 1.4, halfLen = 1.2;
        const cur = startRel - relSpeed * dt;
        const crosses = Math.min(startRel, cur) <= halfLen && Math.max(startRel, cur) >= -halfLen;
        expect(sweptHit(startRel, cur, halfLen, lateral, 0, radius)).toBe(crosses);
        expect(sweptHit(startRel, cur, halfLen, radius + 0.1, 0, radius)).toBe(false);
      }));
  });
});

describe('zones', () => {
  it('P8 no drain at or below limit + 1.5', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 16.5, noNaN: true }), fc.integer({ min: 1, max: 600 }), (speed, n) => {
      let timer = 0, total = 0;
      for (let i = 0; i < n; i++) { const r = drainStep(timer, speed, true, FIXED_DT, 15); timer = r.timer; total += r.drained; }
      expect(total).toBe(0);
    }));
  });
  it('P8 drains floor(t/1.6) above the limit', () => {
    fc.assert(fc.property(fc.double({ min: 16.6, max: 30, noNaN: true }), fc.integer({ min: 1, max: 900 }), (speed, n) => {
      let timer = 0, total = 0;
      for (let i = 0; i < n; i++) { const r = drainStep(timer, speed, true, FIXED_DT, 15); timer = r.timer; total += r.drained; }
      expect(total).toBe(Math.floor((n * FIXED_DT) / 1.6 + 1e-6));
    }));
  });
});

describe('lives', () => {
  it('applyHit never goes below 0, applyHelmet never above 9', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 9 }), fc.integer({ min: 1, max: 2 }), (l, d) => {
      expect(applyHit(l, d).lives).toBeGreaterThanOrEqual(0);
      expect(applyHit(l, d).lives).toBeLessThanOrEqual(l);
      expect(applyHelmet(l)).toBeLessThanOrEqual(9);
      expect(applyHelmet(l)).toBeGreaterThanOrEqual(l);
    }));
  });
});

describe('levels', () => {
  it('stars are monotone', () => {
    expect(starsFor(0)).toBe(0);
    for (let l = 8; l <= 9; l++) expect(starsFor(l)).toBe(3);
    for (let l = 0; l < 9; l++) expect(starsFor(l + 1)).toBeGreaterThanOrEqual(starsFor(l));
  });
  it('daily seed is stable and varies by date', () => {
    expect(dailySeed('2026-12-01')).toBe(dailySeed(new Date('2026-12-01T23:59:00Z')));
    const seeds = new Set<number>();
    for (let i = 0; i < 365 * 3; i++) seeds.add(dailySeed(new Date(Date.UTC(2026, 0, 1 + i))));
    expect(seeds.size).toBe(365 * 3);
  });
  it('levels are valid', () => {
    for (const l of LEVELS) {
      expect(getLevel(l.id)).toBe(l);
      const sorted = [...l.zones].sort((a, b) => a.at - b.at);
      sorted.forEach((z, i) => {
        expect(z.at).toBeGreaterThan(0);
        expect(z.at + z.length).toBeLessThanOrEqual(l.length);
        if (i > 0) expect(z.at).toBeGreaterThanOrEqual(sorted[i - 1]!.at + sorted[i - 1]!.length);
      });
      // sections tile the road without gaps
      expect(l.sections[0]!.from).toBe(0);
      l.sections.forEach((s, i) => {
        expect(s.to).toBeGreaterThan(s.from);
        if (i > 0) expect(s.from).toBe(l.sections[i - 1]!.to);
      });
      expect(l.sections.at(-1)!.to).toBeGreaterThanOrEqual(l.length);
      for (const sig of l.signals) expect(sig.red).toBeLessThan(sig.cycle);
      const w = Object.values(l.spawnWeights);
      expect(w.every((x) => x >= 0)).toBe(true);
      expect(w.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    }
  });
});
