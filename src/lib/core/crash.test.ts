import { describe, expect, it } from 'vitest';
import { DEFAULT_LEVEL, type Level } from './levels';
import { CRASH_KINDS, FIXED_DT, init, step, type Hazard } from './sim';

const quiet: Level = {
  ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], stations: [], ambushes: [], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }],
  spawnWeights: Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'],
};
const parked = (kind: Hazard['kind'], z: number): Hazard => ({ id: 1, kind, x: -1.5, z, vz: 0, dir: 0, walking: false, done: false, variant: 0, latch: true, timer: 0 });

describe('crashes', () => {
  it('hitting a vehicle throws the rider off: a crash event and a dead stop', () => {
    let s = { ...init(1, quiet), speed: 20, lane: 1, x: -1.5, hazards: [parked('bus', 30)] };
    let crash = false;
    for (let i = 0; i < 240 && !crash; i++) {
      const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet);
      s = r.state;
      crash = r.events.some((e) => e.type === 'hit' && e.crash === true);
    }
    expect(crash).toBe(true);
    expect(s.speed).toBe(0);
    expect(CRASH_KINDS).toContain('bus');
  });
  it('a pothole is a jolt, not a crash', () => {
    let s = { ...init(1, quiet), speed: 20, lane: 1, x: -1.5, hazards: [parked('pothole', 20)] };
    let ev: { crash?: boolean } | undefined;
    for (let i = 0; i < 240 && !ev; i++) {
      const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet);
      s = r.state;
      ev = r.events.find((e) => e.type === 'hit') as { crash?: boolean } | undefined;
    }
    expect(ev?.crash).toBe(false);
    expect(s.speed).toBeGreaterThan(5);
  });
  it('a vehicle still throws the rider while the last-hit shield is up', () => {
    let s = { ...init(1, quiet), speed: 20, lane: 1, x: -1.5, invuln: 5, hazards: [parked('bus', 30)] };
    let ev: { crash?: boolean } | undefined;
    const lives = s.lives;
    for (let i = 0; i < 240 && !ev; i++) {
      const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet);
      s = r.state;
      ev = r.events.find((e) => e.type === 'hit') as { crash?: boolean } | undefined;
    }
    expect(ev?.crash).toBe(true);
    expect(s.speed).toBe(0);
    expect(s.lives).toBe(lives);
  });
  it('leaving the road throws the rider off', () => {
    let s = { ...init(1, quiet), speed: 20, x: 7 };
    const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, quiet);
    s = r.state;
    expect(r.events.some((e) => e.type === 'hit' && e.kind === 'offroad' && e.crash === true)).toBe(true);
    expect(s.speed).toBe(0);
  });
});
