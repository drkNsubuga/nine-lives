import { Controls } from './controls';

/** Keyboard parity: arrows / WASD. */
export function bindKeyboard(c: Controls): () => void {
  const down = (e: KeyboardEvent) => {
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': c.queueLane(-1); break;
      case 'ArrowRight': case 'KeyD': c.queueLane(1); break;
      case 'ArrowUp': case 'KeyW': c.go = true; break;
      case 'ArrowDown': case 'KeyS': c.slow = true; break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyX': case 'KeyB': c.stop = true; break;
      case 'Space': case 'KeyF': c.flash(); break;
      case 'KeyE': case 'KeyH': c.sos(); break;
      default: return;
    }
    e.preventDefault();
  };
  const up = (e: KeyboardEvent) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') c.go = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') c.slow = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX' || e.code === 'KeyB') c.stop = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
