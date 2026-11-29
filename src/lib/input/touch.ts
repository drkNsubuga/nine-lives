import { Controls } from './controls';

/** Swipe left/right on the canvas for lanes. Buttons (TouchPad) set go/slow directly. */
export function bindSwipe(el: HTMLElement, c: Controls): () => void {
  let sx = 0, sy = 0, active = -1;
  const start = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    active = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - sy)) {
      c.queueLane(dx > 0 ? 1 : -1);
      sx = e.clientX;
    }
  };
  const end = (e: PointerEvent) => {
    if (e.pointerId === active) active = -1;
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
