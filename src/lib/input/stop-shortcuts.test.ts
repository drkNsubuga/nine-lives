import { describe, expect, it } from 'vitest';
import { DEFAULT_LEVEL, type Level } from '../core/levels';
import { FIXED_DT, init, step } from '../core/sim';
import { GAME_KEYS, RIDING_KEYS, shortcutAction } from './shortcuts';

const quiet: Level = {
  ...DEFAULT_LEVEL, zones: [], signals: [], checkpoints: [], stations: [], sections: [{ from: 0, to: 5000, surface: 'tarmac', curve: 0 }],
  spawnWeights: Object.fromEntries(Object.keys(DEFAULT_LEVEL.spawnWeights).map((k) => [k, 0])) as Level['spawnWeights'],
};

describe('braking to a stop', () => {
  it('the stop throttle brings the bike to exactly 0 and it stays there', () => {
    let s = { ...init(1, quiet), speed: 26 };
    for (let i = 0; i < 600; i++) s = step(s, { lane: 0, throttle: 'stop' }, FIXED_DT, quiet).state;
    expect(s.speed).toBe(0);
    const z = s.z;
    for (let i = 0; i < 60; i++) s = step(s, { lane: 0, throttle: 'stop' }, FIXED_DT, quiet).state;
    expect(s.z).toBe(z);
  });
  it('slow still only crawls, and go pulls away again from a standstill', () => {
    let s = { ...init(1, quiet), speed: 20 };
    for (let i = 0; i < 400; i++) s = step(s, { lane: 0, throttle: 'slow' }, FIXED_DT, quiet).state;
    expect(s.speed).toBeGreaterThan(3);
    for (let i = 0; i < 600; i++) s = step(s, { lane: 0, throttle: 'stop' }, FIXED_DT, quiet).state;
    for (let i = 0; i < 120; i++) s = step(s, { lane: 0, throttle: 'go' }, FIXED_DT, quiet).state;
    expect(s.speed).toBeGreaterThan(5);
  });
});

describe('shortcuts', () => {
  it('maps game keys and ignores riding keys', () => {
    expect(shortcutAction('KeyP')).toBe('pause');
    expect(shortcutAction('Escape')).toBe('pause');
    expect(shortcutAction('KeyM')).toBe('mute');
    expect(shortcutAction('Comma')).toBe('volDown');
    expect(shortcutAction('Period')).toBe('volUp');
    expect(shortcutAction('ArrowUp')).toBeNull();
    expect(shortcutAction('Space')).toBeNull();
  });
  it('lists every binding with text', () => {
    for (const k of [...RIDING_KEYS, ...GAME_KEYS]) { expect(k.keys.length).toBeGreaterThan(0); expect(k.does.length).toBeGreaterThan(5); }
  });
});
