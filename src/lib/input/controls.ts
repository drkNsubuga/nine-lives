import type { Input, Throttle } from '../core/sim';

/** Hold SLOW this long and the bike keeps braking to a standstill. */
export const STOP_HOLD_MS = 600;
/** Input abstraction shared by keyboard, touch and bots. */
export class Controls {
  go = false;
  slow = false;
  /** Brake key: straight to a full stop. */
  stop = false;
  private slowSince = 0;
  private lanes: (-1 | 1)[] = [];
  private flashQ = false;
  private sosQ = false;
  haptics = false;

  queueLane(d: -1 | 1): void {
    if (this.lanes.length < 3) this.lanes.push(d);
    if (this.haptics && 'vibrate' in navigator) navigator.vibrate(8);
  }

  flash(): void {
    this.flashQ = true;
  }

  sos(): void {
    this.sosQ = true;
    if (this.haptics && 'vibrate' in navigator) navigator.vibrate([20, 40, 20]);
  }

  sample(): Input {
    const lane = this.lanes.shift() ?? 0;
    // holding SLOW first crawls, then (after STOP_HOLD_MS) keeps braking to a full stop
    const now = performance.now();
    if (this.slow) this.slowSince ||= now; else this.slowSince = 0;
    const heldLong = this.slowSince > 0 && now - this.slowSince > STOP_HOLD_MS;
    const throttle: Throttle = this.stop || heldLong ? 'stop' : this.slow ? 'slow' : this.go ? 'go' : 'none';
    const input: Input = { lane, throttle, flash: this.flashQ, sos: this.sosQ };
    this.flashQ = false;
    this.sosQ = false;
    return input;
  }

  reset(): void {
    this.go = false;
    this.slow = false;
    this.stop = false;
    this.slowSince = 0;
    this.lanes = [];
    this.flashQ = false;
    this.sosQ = false;
  }
}
