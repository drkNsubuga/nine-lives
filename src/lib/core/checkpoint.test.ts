import { describe, expect, it } from 'vitest';
import { CHECK_TIME, FIXED_DT, GATE_BEFORE, init, step, type Hazard, type State } from './sim';
import { DEFAULT_LEVEL, type Level } from './levels';
import { DEFAULT_LOADOUT } from './loadout';

const none = Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'];
none.helmet = 1; // an all-zero table falls back to potholes
const lv: Level = { ...DEFAULT_LEVEL, zones: [], signals: [], stations: [], ambushes: [], checkpoints: [200], spawnWeights: none };
const boom = 200 - GATE_BEFORE;
const ride = (s: State, secs: number, throttle: 'go' | 'stop' | 'none') => {
  const ev: string[] = [];
  for (let i = 0; i < Math.round(secs / FIXED_DT); i++) { const r = step(s, { lane: 0, throttle }, FIXED_DT, lv); s = r.state; ev.push(...r.events.map((e) => e.type)); }
  return { s, ev };
};

describe('police checkpoint boom', () => {
  it('cannot be ridden through: riding into it fast breaks the rule, stops the bike and keeps it in front', () => {
    const { s, ev } = ride({ ...init(1, lv), z: boom - 40, speed: 20 }, 5, 'go');
    expect(s.z).toBeLessThan(boom);
    expect(ev).toContain('violation');
    expect(s.violations.checkpoint).toBe(1);
  });
  it('opens after the rider waits; the papers are checked then', () => {
    let { s, ev } = ride({ ...init(1, lv, { ...DEFAULT_LOADOUT, permit: true }), z: boom - 15, speed: 6 }, 3, 'stop');
    expect(ev).toContain('checkpoint_stop');
    expect(ev).not.toContain('gate_open');
    ({ s, ev } = ride(s, CHECK_TIME, 'stop'));
    expect(ev).toContain('gate_open');
    expect(s.log.map((e) => e.kind)).toEqual(['no_insurance']);
    ({ s } = ride(s, 6, 'go'));
    expect(s.z).toBeGreaterThan(200);
    expect(s.violations.checkpoint ?? 0).toBe(0);
  });
  it('traffic in both directions waits at the closed boom and moves on when it opens', () => {
    const v = (id: number, x: number, z: number, vz: number, dir: number): Hazard => ({ id, kind: 'matatu', x, z, vz, dir, walking: false, done: false, variant: 0, latch: true, timer: 0 });
    let s: State = { ...init(1, lv), z: boom - 60, speed: 0, hazards: [...init(1, lv).hazards, v(90, -1.5, boom - 20, 12, 0), v(91, 4.5, boom + 30, -12, -1)] };
    ({ s } = ride(s, 4, 'stop'));
    const fwd = s.hazards.find((h) => h.id === 90)!, onc = s.hazards.find((h) => h.id === 91)!;
    expect(fwd.z).toBeLessThan(boom);
    expect(onc.z).toBeGreaterThan(boom);
    expect(fwd.held && onc.held).toBe(true);
  });
});
