import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { HEAR_RANGE, MAX_VOICES, distanceGain, dopplerRate, panFor, pickActors, type Actor } from './actors';

const actor = (id: number, rel: number, dx = 0): Actor => ({ id, kind: 'matatu', dx, rel, closing: 0, speed: 10 });

describe('positional actor audio', () => {
  it('distance gain is bounded, falls with distance and is silent out of range', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 300, noNaN: true }), fc.double({ min: 0.1, max: 50, noNaN: true }), (d, extra) => {
      const g = distanceGain(d);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      expect(distanceGain(d + extra)).toBeLessThanOrEqual(g + 1e-12);
    }));
    expect(distanceGain(HEAR_RANGE)).toBe(0);
    expect(distanceGain(0)).toBe(1);
  });

  it('pan stays in [-1, 1] and follows the side', () => {
    fc.assert(fc.property(fc.double({ min: -40, max: 40, noNaN: true }), fc.double({ min: -100, max: 100, noNaN: true }), (dx, rel) => {
      const p = panFor(dx, rel);
      expect(p).toBeGreaterThanOrEqual(-1);
      expect(p).toBeLessThanOrEqual(1);
      expect(Math.sign(p) * Math.sign(dx)).toBeGreaterThanOrEqual(0);
    }));
  });

  it('doppler rises when approaching, falls when receding, and is always bounded', () => {
    fc.assert(fc.property(fc.double({ min: -200, max: 200, noNaN: true }), (c) => {
      const r = dopplerRate(c);
      expect(r).toBeGreaterThanOrEqual(0.78);
      expect(r).toBeLessThanOrEqual(1.28);
    }));
    expect(dopplerRate(30)).toBeGreaterThan(1);
    expect(dopplerRate(-30)).toBeLessThan(1);
  });

  it('picks at most the voice cap, nearest first, and ignores far actors', () => {
    const list = [actor(1, 60), actor(2, 5), actor(3, 20), actor(4, 40), actor(5, 10), actor(6, 30), actor(7, 200)];
    const picked = pickActors(list);
    expect(picked.length).toBeLessThanOrEqual(MAX_VOICES);
    expect(picked.map((a) => a.id)).toEqual([2, 5, 3, 6, 4]);
    expect(picked.some((a) => a.id === 7)).toBe(false);
    fc.assert(fc.property(fc.array(fc.record({ id: fc.integer({ min: 0, max: 50 }), rel: fc.double({ min: -300, max: 300, noNaN: true }), dx: fc.double({ min: -10, max: 10, noNaN: true }) }), { maxLength: 40 }), (xs) => {
      const p = pickActors(xs.map((x) => actor(x.id, x.rel, x.dx)));
      expect(p.length).toBeLessThanOrEqual(MAX_VOICES);
      for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i - 1]!.rel, p[i - 1]!.dx)).toBeLessThanOrEqual(Math.hypot(p[i]!.rel, p[i]!.dx) + 1e-9);
    }));
  });
});
