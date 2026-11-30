import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { DEFAULT_LEVEL, LEVELS, type Level } from './levels';
import { A_BRAKE, SURFACES, bendDrift, brakeDistance, safeBendSpeed, sectionAt, surfaceAt, topSpeed } from './surface';
import { CRASH_EDGE, FIXED_DT, MAX_HEADING_TAN, MIN_LATERAL, init, run, step, traction, type Input } from './sim';
import { buildPath, pathAt, toWorld } from '../world/path';
import { ride } from '../../../scripts/sim';

const inputArb: fc.Arbitrary<Input> = fc.record({
  lane: fc.constantFrom(-1, 0, 1) as fc.Arbitrary<-1 | 0 | 1>,
  throttle: fc.constantFrom('go', 'slow', 'none') as fc.Arbitrary<'go' | 'slow' | 'none'>,
});
const levelArb = fc.constantFrom(...LEVELS);
const surfaceIds = Object.keys(SURFACES) as (keyof typeof SURFACES)[];

describe('surfaces', () => {
  it('grip stays in (0, 1] and tarmac is the reference', () => {
    for (const s of Object.values(SURFACES)) {
      expect(s.grip).toBeGreaterThan(0);
      expect(s.grip).toBeLessThanOrEqual(1);
    }
    expect(SURFACES.tarmac.grip).toBe(1);
    expect(SURFACES.mud.grip).toBeLessThan(SURFACES.wet.grip);
  });

  it('braking distance rises with speed and falls with grip', () => {
    fc.assert(fc.property(
      fc.double({ min: 1, max: 30, noNaN: true }), fc.double({ min: 0.1, max: 30, noNaN: true }),
      fc.double({ min: 0.2, max: 1, noNaN: true }), fc.double({ min: 0.2, max: 1, noNaN: true }),
      (v, dv, g, dg) => {
        expect(brakeDistance(v + dv, g)).toBeGreaterThan(brakeDistance(v, g));
        expect(brakeDistance(v, Math.min(1, g + dg))).toBeLessThanOrEqual(brakeDistance(v, g) + 1e-9);
      }));
    expect(brakeDistance(30, SURFACES.mud.grip)).toBeGreaterThan(2 * brakeDistance(30, 1));
  });

  it('top speed drops on rough surfaces and stays positive', () => {
    for (const s of Object.values(SURFACES)) {
      expect(topSpeed(s)).toBeLessThanOrEqual(30);
      expect(topSpeed(s)).toBeGreaterThan(20);
    }
  });

  it('bends only push when they demand more than the grip allows', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 30, noNaN: true }), fc.double({ min: 0.2, max: 1, noNaN: true }), fc.double({ min: 0.001, max: 0.012, noNaN: true }), (v, g, k) => {
      const safe = safeBendSpeed(g, k);
      if (v <= safe) expect(bendDrift(v, g, k)).toBeCloseTo(0, 6);
      else expect(Math.abs(bendDrift(v, g, k))).toBeGreaterThan(0);
      expect(Math.sign(bendDrift(v, g, k)) * Math.sign(k)).toBeLessThanOrEqual(0); // pushes to the outside
      expect(traction(v, g, k)).toBeGreaterThanOrEqual(0.1);
      expect(traction(v, g, k)).toBeLessThanOrEqual(1);
    }));
    expect(A_BRAKE).toBeGreaterThan(0);
  });
});

describe('ride with surfaces, bends and rules', () => {
  it('keeps lives in [0,9], x on or near the road and speed in range for any input', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 31 }), levelArb, fc.array(inputArb, { minLength: 1, maxLength: 1200 }), (seed, level, log) => {
      let s = init(seed, level);
      for (const input of log) {
        s = step(s, input, FIXED_DT, level).state;
        expect(s.lives).toBeGreaterThanOrEqual(0);
        expect(s.lives).toBeLessThanOrEqual(9);
        expect(Math.abs(s.x)).toBeLessThanOrEqual(CRASH_EDGE + 1e-9);
        expect(s.speed).toBeLessThanOrEqual(topSpeed(surfaceAt(level, s.z)) + 1e-6 + 30);
        expect(Number.isFinite(s.x) && Number.isFinite(s.vx)).toBe(true);
      }
    }), { numRuns: 30 });
  });

  it('is deterministic with the new rules', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 31 }), levelArb, fc.array(inputArb, { minLength: 1, maxLength: 900 }), (seed, level, log) => {
      expect(run(seed, level, log)).toEqual(run(seed, level, log));
    }), { numRuns: 20 });
  });

  it('a lane change is steered (about 0.5 to 1 s at 54 km/h, never faster than the wheel allows) and overshoots on mud', () => {
    const tar: Level = { ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }], spawnWeights: { ...DEFAULT_LEVEL.spawnWeights, pothole: 0, overloaded: 0, wrongway: 0, pedestrian: 0, matatu: 0, bus: 0, truck: 0, tractor: 0, taxi: 0, animal: 0, helmet: 0 } };
    const mud: Level = { ...tar, sections: [{ from: 0, to: 5000, surface: 'mud', curve: 0 }] };
    const settle = (lv: Level) => {
      let s = init(1, lv);
      s = { ...s, speed: 15 };
      s = step(s, { lane: 1, throttle: 'none' }, FIXED_DT, lv).state;
      let maxX = s.x, t = 0;
      for (let i = 0; i < 120; i++) {
        s = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, lv).state;
        expect(Math.abs(s.vx)).toBeLessThanOrEqual(MIN_LATERAL + s.speed * MAX_HEADING_TAN + 1e-6);
        maxX = Math.max(maxX, s.x);
        t += FIXED_DT;
        if (Math.abs(s.x - 1.5) < 0.15) break;
      }
      return { t, overshoot: maxX - 1.5 };
    };
    expect(settle(tar).t).toBeGreaterThanOrEqual(0.4);
    expect(settle(tar).t).toBeLessThanOrEqual(1.0);
    expect(settle(mud).overshoot).toBeGreaterThan(settle(tar).overshoot);
  });

  it('a fast bend in mud pushes the rider to the outside', () => {
    const lv: Level = { ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], sections: [{ from: 0, to: 5000, surface: 'mud', curve: 0.012 }], spawnWeights: { ...DEFAULT_LEVEL.spawnWeights, pothole: 0, overloaded: 0, wrongway: 0, pedestrian: 0, matatu: 0, bus: 0, truck: 0, tractor: 0, taxi: 0, animal: 0, helmet: 0 } };
    let s = { ...init(1, lv), speed: 26, lane: 0, x: -4.5 };
    const xs: number[] = [];
    for (let i = 0; i < 180; i++) { s = step(s, { lane: 0, throttle: 'go' }, FIXED_DT, lv).state; xs.push(s.x); }
    expect(Math.min(...xs)).toBeLessThan(-4.8); // right bend: outside is left (negative x)
    let slow = { ...init(1, lv), speed: 8, lane: 0, x: -4.5 };
    for (let i = 0; i < 180; i++) slow = step(slow, { lane: 0, throttle: 'slow' }, FIXED_DT, lv).state;
    expect(Math.abs(slow.x + 4.5)).toBeLessThan(0.1);
  });

  it('running a red light or a checkpoint at speed costs a life and is recorded', () => {
    const lv: Level = { ...DEFAULT_LEVEL, zones: [], checkpoints: [], signals: [{ at: 100, cycle: 20, red: 19 }], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }], spawnWeights: { ...DEFAULT_LEVEL.spawnWeights, pothole: 0, overloaded: 0, wrongway: 0, pedestrian: 0, matatu: 0, bus: 0, truck: 0, tractor: 0, taxi: 0, animal: 0, helmet: 0 } };
    const r = run(3, lv, Array.from({ length: 900 }, () => ({ lane: 0, throttle: 'go' }) as Input));
    expect(r.events.some((e) => e.type === 'violation' && e.rule === 'redlight')).toBe(true);
    expect(r.state.violations.redlight).toBe(1);
    const cp: Level = { ...lv, signals: [], checkpoints: [150] };
    const r2 = run(3, cp, Array.from({ length: 900 }, () => ({ lane: 0, throttle: 'go' }) as Input));
    expect(r2.state.violations.checkpoint ?? 0).toBeGreaterThanOrEqual(1);
  });

  it('a cautious bot wins at least 80% of seeded rides on every level', () => {
    for (const l of LEVELS) {
      let wins = 0;
      const n = 30;
      for (let i = 0; i < n; i++) if (ride(500 + i, l.id, 'cautious').won) wins++;
      expect(wins / n).toBeGreaterThanOrEqual(0.8);
    }
  }, 120000);
});

describe('path', () => {
  it('is continuous, starts at the origin and keeps lateral offsets perpendicular', () => {
    for (const l of LEVELS) {
      const m = buildPath(l);
      expect(pathAt(m, 0)).toEqual({ x: 0, z: 0, heading: 0 });
      let prev = pathAt(m, 0);
      for (let s = 1; s <= l.length + 50; s += 1) {
        const p = pathAt(m, s);
        expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeCloseTo(1, 1);
        prev = p;
      }
      const c = pathAt(m, 400);
      const w = toWorld(m, 400, 3);
      expect(Math.hypot(w.x - c.x, w.z - c.z)).toBeCloseTo(3, 6);
      expect((w.x - c.x) * Math.sin(c.heading) + (w.z - c.z) * Math.cos(c.heading)).toBeCloseTo(0, 6);
    }
    expect(sectionAt(LEVELS[0]!, 1).surface).toBe('tarmac');
  });
});
