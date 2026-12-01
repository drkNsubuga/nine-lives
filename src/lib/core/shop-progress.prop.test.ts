import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { BIKE_TYPES } from './energy';
import { LEVELS } from './levels';
import { BOARD_LIMIT, fresh, parse, serialize, settleRide, topEntries, type Progress } from './progress';
import { ITEMS, ITEM_IDS, buildLoadout, buy, EMPTY_OWNED, spend, type ItemId } from './shop';
import { DEFAULT_SETTINGS, captionsVisible, parseSettings } from './settings';

describe('shop', () => {
  it('prices are positive; buying never overspends; durables are bought once', () => {
    for (const i of ITEMS) expect(i.price).toBeGreaterThan(0);
    fc.assert(fc.property(fc.integer({ min: 0, max: 2000 }), fc.constantFrom(...ITEM_IDS), (points, id) => {
      const r = buy(points, { ...EMPTY_OWNED }, id);
      expect(r.points).toBeGreaterThanOrEqual(0);
      expect(r.points).toBeLessThanOrEqual(points);
      if (r.ok) expect(r.owned[id]).toBe(1);
    }));
    const vest = buy(10_000, { ...EMPTY_OWNED }, 'vest');
    expect(buy(vest.points, vest.owned, 'vest').ok).toBe(false);
  });

  it('only owned, equipped items reach the loadout; consumables are used up and never go below zero', () => {
    const owned = { ...EMPTY_OWNED, helmet: 1, vest: 1 };
    const { loadout, consumed } = buildLoadout('hybrid', owned, ['helmet', 'vest', 'tyres']);
    expect(loadout).toMatchObject({ bike: 'hybrid', helmet: true, vest: true, tyres: false });
    expect(consumed).toEqual(['helmet']);
    expect(spend(owned, ['helmet', 'helmet']).helmet).toBe(0);
  });
});

describe('progress and leaderboard', () => {
  const settle = (p: Progress, score: number, level = 2) => settleRide(p, { score, level, lives: 5, won: true, daily: false, day: '2026-12-01', consumed: [] });

  it('round-trips, migrates v1, and survives any corrupt input', () => {
    const p = settle({ ...fresh(), points: 50, bike: 'electric', stars: { 1: 3 } }, 400);
    expect(parse(serialize(p))).toEqual(p);
    expect(parse(JSON.stringify({ v: 1, stars: { 2: 2 } })).stars[2]).toBe(2);
    expect(parse(null)).toEqual(fresh());
    fc.assert(fc.property(fc.string(), (s) => { expect(parse(s).v).toBe(2); }));
    fc.assert(fc.property(fc.jsonValue(), (j) => { expect(() => parse(JSON.stringify(j))).not.toThrow(); }));
  });

  it('settling adds points, keeps the board sorted and capped', () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 5000 }), { minLength: 1, maxLength: 80 }), (scores) => {
      let p = fresh();
      for (const s of scores) p = settle(p, s);
      expect(p.points).toBe(scores.reduce((a, b) => a + b, 0));
      expect(p.board.length).toBeLessThanOrEqual(BOARD_LIMIT);
      for (let i = 1; i < p.board.length; i++) expect(p.board[i - 1]!.score).toBeGreaterThanOrEqual(p.board[i]!.score);
      const top = topEntries(p, { limit: 3 });
      expect(top.length).toBeLessThanOrEqual(3);
    }));
  });

  it('filters by level and by daily ride', () => {
    let p = fresh();
    p = settle(p, 100, 1);
    p = settle(p, 300, 2);
    p = settleRide(p, { score: 200, level: 2, lives: 3, won: false, daily: true, day: '2026-12-02', consumed: [] });
    expect(topEntries(p, { level: 1 }).map((e) => e.score)).toEqual([100]);
    expect(topEntries(p, { daily: '2026-12-02' }).map((e) => e.score)).toEqual([200]);
    expect(topEntries(p, { daily: '2026-12-03' })).toEqual([]);
    expect(BIKE_TYPES.includes(p.board[0]!.bike)).toBe(true);
    expect(LEVELS.some((l) => l.id === p.board[0]!.level)).toBe(true);
  });

  it('uses up consumables when a ride settles', () => {
    const p = { ...fresh(), owned: { ...EMPTY_OWNED, helmet: 2 } };
    expect(settleRide(p, { score: 10, level: 1, lives: 1, won: false, daily: false, day: '2026-12-01', consumed: ['helmet' as ItemId] }).owned.helmet).toBe(1);
  });
});

describe('settings', () => {
  it('defaults, clamps and ignores junk', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{"master":7,"music":-3,"theme":"x","quality":"high"}')).toMatchObject({ master: 1, music: 0, theme: 'night', quality: 'high' });
    fc.assert(fc.property(fc.string(), (s) => { const r = parseSettings(s); expect(r.master).toBeGreaterThanOrEqual(0); expect(r.master).toBeLessThanOrEqual(1); }));
  });

  it('captions are forced on when there is nothing to hear', () => {
    const s = { ...DEFAULT_SETTINGS };
    expect(captionsVisible(s, true, true)).toBe(false);
    expect(captionsVisible(s, false, true)).toBe(true);
    expect(captionsVisible(s, true, false)).toBe(true);
    expect(captionsVisible({ ...s, captions: 'off' }, false, false)).toBe(false);
    expect(captionsVisible({ ...s, captions: 'on' }, true, true)).toBe(true);
  });
});
