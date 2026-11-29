import type { Input, Throttle } from '../core/sim';

/** Input abstraction shared by keyboard, touch and bots. */
export class Controls {
  go = false;
  slow = false;
  private lanes: (-1 | 1)[] = [];
  haptics = false;

  queueLane(d: -1 | 1): void {
    if (this.lanes.length < 3) this.lanes.push(d);
    if (this.haptics && 'vibrate' in navigator) navigator.vibrate(8);
  }

  sample(): Input {
    const lane = this.lanes.shift() ?? 0;
    const throttle: Throttle = this.slow ? 'slow' : this.go ? 'go' : 'none';
    return { lane, throttle };
  }

  reset(): void {
    this.go = false;
    this.slow = false;
    this.lanes = [];
  }
}
