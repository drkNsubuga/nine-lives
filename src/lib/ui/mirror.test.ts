import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { mirrorView, MIRROR_SIDE_LIMIT, type MirrorInput } from './mirror';

const v = (o: Partial<MirrorInput>): MirrorInput => ({ id: 1, kind: 'matatu', dx: 0, gap: 20, closing: 0, honking: false, oncoming: false, ...o });

describe('rear-view mirrors', () => {
  it('each mirror shows its own side and the centre, never the far side', () => {
    fc.assert(fc.property(fc.double({ min: -6, max: 6, noNaN: true }), fc.double({ min: 0.5, max: 120, noNaN: true }), (dx, gap) => {
      const l = mirrorView([v({ dx, gap })], 'left'), r = mirrorView([v({ dx, gap })], 'right');
      expect(l.length).toBe(dx < MIRROR_SIDE_LIMIT ? 1 : 0);
      expect(r.length).toBe(dx > -MIRROR_SIDE_LIMIT ? 1 : 0);
    }));
  });
  it('left stays left and right stays right in the image; nearer looks bigger and lower', () => {
    const [a, b] = [v({ id: 1, dx: -3, gap: 10 }), v({ id: 2, dx: 0, gap: 10 })];
    const m = mirrorView([a, b], 'left');
    expect(m.find((x) => x.id === 1)!.x).toBeLessThan(m.find((x) => x.id === 2)!.x);
    const [near, far] = mirrorView([v({ id: 3, gap: 5 }), v({ id: 4, gap: 60 })], 'right').sort((x, y) => x.gap - y.gap);
    expect(near!.scale).toBeGreaterThan(far!.scale);
    expect(near!.y).toBeGreaterThan(far!.y);
  });
  it('a honking or fast-closing vehicle is flagged; oncoming traffic moving away is not', () => {
    expect(mirrorView([v({ honking: true, gap: 70 })], 'left')[0]!.danger).toBe(true);
    expect(mirrorView([v({ closing: 8, gap: 20 })], 'left')[0]!.danger).toBe(true);
    expect(mirrorView([v({ closing: 8, gap: 20, oncoming: true })], 'left')[0]!.danger).toBe(false);
  });
});
