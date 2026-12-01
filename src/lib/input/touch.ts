import { Controls } from './controls';

/**
 * Touch gestures anywhere on the ride screen (buttons and links keep their own taps):
 *  - hold a finger down: ride (GO); lift it: coast;
 *  - swipe left / right: change lane (works while holding, one lane per swipe);
 *  - swipe down and keep holding: brake (SLOW), held on it brakes to a stop; swipe back up to ride again.
 * Bound on the whole ride screen (not only the canvas), so the overlays above the canvas do not swallow the touches.
 */
export const SWIPE_X = 34;
export const SWIPE_Y = 38;

export function bindSwipe(el: HTMLElement, c: Controls, enabled: () => boolean = () => true): () => void {
  let sx = 0, sy = 0, active = -1;
  const ignore = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('button, a, input, select, label, dialog, [data-no-gesture]');
  const start = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || active >= 0 || !enabled() || ignore(e.target)) return;
    active = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
    c.go = true;
    c.slow = false;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > SWIPE_X && Math.abs(dx) > Math.abs(dy)) {
      c.queueLane(dx > 0 ? 1 : -1);
      sx = e.clientX;
      sy = e.clientY;
    } else if (dy > SWIPE_Y && dy > Math.abs(dx)) {
      c.go = false;
      c.slow = true;
      sy = e.clientY;
    } else if (dy < -SWIPE_Y && -dy > Math.abs(dx)) {
      c.slow = false;
      c.go = true;
      sy = e.clientY;
    }
  };
  const end = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    active = -1;
    c.go = false;
    c.slow = false;
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return () => {
    el.removeEventListener('pointerdown', start);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
  };
}
