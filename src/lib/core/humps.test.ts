import { describe, expect, it } from 'vitest';
import { FIXED_DT, init, step, type State } from './sim';
import { DEFAULT_LEVEL, type Level } from './levels';
import { HUMP_SOFT, humpsFor } from './humps';
import { signsFor } from '../world/signs';

const none = Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'];
none.helmet = 1; // an all-zero table falls back to potholes
const lv: Level = { ...DEFAULT_LEVEL, zones: [], signals: [{ at: 300, cycle: 1000, red: 0 }], stations: [], ambushes: [], checkpoints: [], spawnWeights: none };

describe('speed humps', () => {
  it('stand before signals, crossings, stations and checkpoints, each with a sign', () => {
    expect(humpsFor(lv)).toEqual([255]);
    expect(signsFor(lv).some((s) => s.kind === 'hump' && s.at < 255)).toBe(true);
  });
  it('fast over a hump: a lantern goes out and it costs points; at walking pace nothing happens', () => {
    let s: State = { ...init(1, lv), z: 230, speed: 20 };
    const ev: string[] = [];
    for (let i = 0; i < 120; i++) { const r = step(s, { lane: 0, throttle: 'go' }, FIXED_DT, lv); s = r.state; ev.push(...r.events.map((e) => e.type)); }
    expect(ev).toContain('hump');
    expect(s.lives).toBe(8);
    expect(s.log.map((e) => e.kind)).toContain('hump');
    let slow: State = { ...init(1, lv), z: 245, speed: HUMP_SOFT - 2 };
    for (let i = 0; i < 300; i++) slow = step(slow, { lane: 0, throttle: 'slow' }, FIXED_DT, lv).state;
    expect(slow.z).toBeGreaterThan(255);
    expect(slow.lives).toBe(9);
    expect(slow.log).toEqual([]);
  });
});
