import type { Input, Throttle } from '../core/sim';

/** Input abstraction shared by keyboard, touch and bots. */
export class Controls {
  go = false;
  slow = false;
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
    const throttle: Throttle = this.slow ? 'slow' : this.go ? 'go' : 'none';
    const input: Input = { lane, throttle, flash: this.flashQ, sos: this.sosQ };
    this.flashQ = false;
    this.sosQ = false;
    return input;
  }

  reset(): void {
    this.go = false;
    this.slow = false;
    this.lanes = [];
    this.flashQ = false;
    this.sosQ = false;
  }
}
