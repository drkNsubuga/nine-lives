import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { dread } from './dread';
import { FIXED_DT, init, step, type Hazard } from './sim';
import { DEFAULT_LEVEL, LEVELS, type Level } from './levels';
import { makeBot } from '../input/bot';

const none = Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'];
const quiet: Level = { ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], stations: [], ambushes: [], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }], spawnWeights: none };
const bus = (z: number): Hazard => ({ id: 1, kind: 'bus', x: -1.5, z, vz: 0, dir: 0, walking: false, done: false, variant: 0, latch: true, timer: 0 });

describe('dread (the haunting follows real danger)', () => {
  it('is calm on an empty road and rises as a parked bus gets closer', () => {
    const base = { ...init(1, quiet), z: 100, speed: 20, x: -1.5, lane: 1 };
    expect(dread({ ...base, hazards: [] }, quiet).level).toBe(0);
    const far = dread({ ...base, hazards: [bus(170)] }, quiet).level;
    const near = dread({ ...base, hazards: [bus(130)] }, quiet);
    expect(near.level).toBeGreaterThan(far);
    expect(near.cause).toBe('collision');
  });
  it('slowing down or moving lane calms it', () => {
    const base = { ...init(1, quiet), z: 100, x: -1.5, lane: 1, hazards: [bus(130)] };
    expect(dread({ ...base, speed: 4 }, quiet).level).toBeLessThan(dread({ ...base, speed: 20 }, quiet).level);
    expect(dread({ ...base, speed: 20, x: -4.5, lane: 0 }, quiet).level).toBe(0);
  });
  it('riding against traffic and speeding into a black spot are dreadful; respecting the limit is not', () => {
    expect(dread({ ...init(1, quiet), speed: 12, x: 1.5, lane: 2 }, quiet).cause).toBe('oncoming');
    const spot: Level = { ...quiet, zones: [{ at: 200, length: 50, limit: 15, kind: 'junction' }] };
    const fast = dread({ ...init(1, spot), z: 210, speed: 26 }, spot);
    const slow = dread({ ...init(1, spot), z: 210, speed: 12 }, spot);
    expect(fast.level).toBeGreaterThan(slow.level);
    expect(slow.respected).toBe(true);
    expect(fast.respected).toBe(false);
  });
  it('stays within 0..1 on every road for any rider', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 2 ** 30 }), fc.constantFrom(...LEVELS), fc.constantFrom('cautious', 'reckless', 'random') as fc.Arbitrary<'cautious' | 'reckless' | 'random'>, (seed, level, name) => {
      const bot = makeBot(name, seed);
      let s = init(seed, level);
      for (let i = 0; i < 900 && s.phase === 'playing'; i++) {
        s = step(s, bot(s, level), FIXED_DT, level).state;
        const d = dread(s, level).level;
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(1);
      }
    }), { numRuns: 8 });
  }, 60000);
});
