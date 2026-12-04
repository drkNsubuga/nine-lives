import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { FIXED_DT, init, step } from './sim';
import { signsFor } from '../world/signs';
describe('roundabouts', () => {
  it('every level has one, with a signal and a sign', () => {
    for (const lv of LEVELS) {
      const z = lv.zones.find((x) => x.kind === 'roundabout');
      expect(z).toBeDefined();
      expect(lv.signals.some((s) => s.at > z!.at && s.at < z!.at + z!.length)).toBe(true);
      expect(signsFor(lv).some((s) => s.kind === 'roundabout')).toBe(true);
    }
  });
  it('people and slow vehicles appear on the approach, once', () => {
    const lv = LEVELS[0]!;
    const z = lv.zones.find((x) => x.kind === 'roundabout')!;
    let s = { ...init(3, lv), z: z.at - 80, speed: 8 };
    const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, lv);
    s = r.state;
    const near = s.hazards.filter((h) => h.z > z.at && h.z < z.at + z.length);
    expect(near.filter((h) => h.kind === 'pedestrian').length).toBeGreaterThanOrEqual(2);
    expect(near.filter((h) => h.kind === 'tractor').length).toBeGreaterThanOrEqual(1);
    const n = s.hazards.length;
    s = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, lv).state;
    expect(s.hazards.length).toBeLessThanOrEqual(n + 3);
    expect(s.zoneCrowd[lv.zones.indexOf(z)]).toBe(true);
  });
  it('speeding through one costs a roundabout_speeding rule', () => {
    const lv = LEVELS[0]!;
    const z = lv.zones.find((x) => x.kind === 'roundabout')!;
    let s = { ...init(3, lv), z: z.at + 5, speed: 25, hazards: [] };
    const rules = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const r = step(s, { lane: 0, throttle: 'none' }, FIXED_DT, lv);
      s = { ...r.state, hazards: [], z: z.at + 5 };
      for (const e of r.events) if (e.type === 'zone_speeding') rules.add(e.rule);
    }
    expect(rules.has('roundabout_speeding')).toBe(true);
  });
});
