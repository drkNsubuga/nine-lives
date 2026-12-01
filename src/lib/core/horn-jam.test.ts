import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { DEFAULT_LEVEL, LEVELS, type Level } from './levels';
import { FIXED_DT, HORN_LEAD, init, step, type Hazard, type SimEvent } from './sim';
import { laneAt } from './spawn';
import { makeBot } from '../input/bot';

const quiet: Level = {
  ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], stations: [], ambushes: [], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }],
  spawnWeights: Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'],
};

describe('no hit from behind', () => {
  it('in the rider\'s own lanes a fast truck behind honks, follows and never hits; it passes in the other lane', () => {
    const truck: Hazard = { id: 1, kind: 'truck', x: -1.5, z: 60, vz: 25, dir: 0, walking: false, done: false, variant: 0, latch: false, timer: 0 };
    let s = { ...init(1, quiet), z: 100, speed: 3, lane: 1, x: -1.5, hazards: [truck] };
    let horn = false, hit = false;
    for (let i = 0; i < 900; i++) {
      const r = step(s, { lane: 0, throttle: 'slow' }, FIXED_DT, quiet);
      s = r.state;
      for (const e of r.events) { if (e.type === 'horn') horn = true; if (e.type === 'hit' && e.kind === 'truck') hit = true; } // (an all-zero spawn table still lays potholes)
    }
    expect(horn).toBe(true);
    expect(hit).toBe(false);
    expect(s.hazards.find((h) => h.id === 1)!.z).toBeGreaterThan(s.z); // it got past
  });
  it('in an oncoming lane a vehicle from behind can hit, but only HORN_LEAD after its horn', () => {
    const truck: Hazard = { id: 1, kind: 'truck', x: 1.5, z: 60, vz: 25, dir: 0, walking: false, done: false, variant: 0, latch: false, timer: 0 };
    let s = { ...init(1, quiet), z: 100, speed: 3, lane: 2, x: 1.5, hazards: [truck] };
    let horn = -1, hit = -1;
    for (let i = 0; i < 600; i++) {
      const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet);
      s = r.state;
      for (const e of r.events) { if (e.type === 'horn' && horn < 0) horn = e.t; if (e.type === 'hit' && hit < 0) hit = e.t; }
    }
    expect(horn).toBeGreaterThanOrEqual(0);
    if (hit >= 0) expect(hit - horn).toBeGreaterThanOrEqual(HORN_LEAD - 1e-9);
  });
  it('on every level and for any rider, a vehicle only hits from behind when the rider is in an oncoming lane, after its horn', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 2 ** 30 }), fc.constantFrom(...LEVELS), fc.constantFrom('cautious', 'reckless', 'random') as fc.Arbitrary<'cautious' | 'reckless' | 'random'>, (seed, level, name) => {
      const bot = makeBot(name, seed);
      let s = init(seed, level);
      const horns = new Map<number, number>();
      for (let i = 0; i < 2000 && s.phase === 'playing'; i++) {
        const before = new Map(s.hazards.map((h) => [h.id, h.z - s.z] as const));
        const r = step(s, bot(s, level), FIXED_DT, level);
        for (const e of r.events as SimEvent[]) if (e.type === 'horn') horns.set(e.id, e.t);
        for (const h of r.state.hazards) {
          const wasBehind = (before.get(h.id) ?? 1) < 0;
          const justHit = h.done && !s.hazards.find((x) => x.id === h.id)?.done && wasBehind && h.kind !== 'snatcher';
          if (justHit && ['matatu', 'taxi', 'bus', 'truck', 'tractor', 'overloaded', 'police'].includes(h.kind)) {
            expect(laneAt(r.state.x)).toBeGreaterThanOrEqual(2);
            const at = horns.get(h.id);
            expect(at).toBeDefined();
            expect(r.state.t - at!).toBeGreaterThanOrEqual(HORN_LEAD - 1e-6);
          }
        }
        s = r.state;
      }
    }), { numRuns: 20 });
  }, 60000);
});

describe('traffic queues', () => {
  it('some rides meet a stop-and-go queue (vehicles marked dir 2) and get a warning', () => {
    let found = false;
    for (let seed = 1; seed < 40 && !found; seed++) {
      let s = init(seed, LEVELS[2]!);
      const bot = makeBot('cautious', seed);
      for (let i = 0; i < 4000 && s.phase === 'playing' && !found; i++) {
        const r = step(s, bot(s, LEVELS[2]!), FIXED_DT, LEVELS[2]!);
        s = r.state;
        if (r.events.some((e) => e.type === 'jam_ahead')) found = s.hazards.some((h) => h.dir === 2);
      }
    }
    expect(found).toBe(true);
  }, 60000);
});
