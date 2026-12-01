import { describe, expect, it } from 'vitest';
import { Controls } from './controls';
import { bindSwipe } from './touch';

/** A tiny stand-in for the ride screen element: records listeners, lets the test fire pointer events. */
function surface() {
  const ls: Record<string, (e: unknown) => void> = {};
  const el = { addEventListener: (t: string, f: (e: unknown) => void) => { ls[t] = f; }, removeEventListener: () => {} } as unknown as HTMLElement;
  const fire = (t: string, x: number, y: number, target: unknown = { closest: () => null }) => ls[t]!({ pointerType: 'touch', pointerId: 1, clientX: x, clientY: y, target });
  return { el, fire };
}

describe('touch gestures', () => {
  it('hold rides, a sideways swipe changes lane, a downward swipe brakes, lifting coasts', () => {
    const c = new Controls();
    const { el, fire } = surface();
    bindSwipe(el, c);
    fire('pointerdown', 200, 500);
    expect(c.go).toBe(true);
    fire('pointermove', 250, 505);
    expect(c.sample().lane).toBe(1);
    fire('pointermove', 250, 560);
    expect(c.slow && !c.go).toBe(true);
    fire('pointermove', 250, 500);
    expect(c.go && !c.slow).toBe(true);
    fire('pointerup', 250, 500);
    expect(c.go || c.slow).toBe(false);
  });
  it('taps on buttons are left to the buttons, and gestures can be turned off', () => {
    const c = new Controls();
    const { el, fire } = surface();
    let on = true;
    bindSwipe(el, c, () => on);
    fire('pointerdown', 10, 10, { closest: () => ({}) });
    expect(c.go).toBe(false);
    on = false;
    fire('pointerdown', 10, 10);
    expect(c.go).toBe(false);
  });
});
