export interface Line {
  /** Stable id for debouncing, e.g. "snatcher_near". */
  key: string;
  text: string;
  /** Higher is more urgent: 9 danger, 6 rules, 3 tips. */
  pri: number;
}

export type Decision = 'speak' | 'interrupt' | 'queued' | 'dropped';

/**
 * Pure priority queue for voice-overs. Never plays two lines at once, interrupts for something more urgent,
 * drops repeats inside a cooldown, keeps a short queue and lets stale low-priority lines expire.
 */
export class VoiceQueue {
  current: Line | null = null;
  readonly queue: { line: Line; at: number }[] = [];
  private lastSpoken = new Map<string, number>();

  constructor(private cooldownMs = 6000, private maxQueue = 3, private staleMs = 3000) {}

  /** How late a queued line may start and still match the screen: danger lines expire fastest. */
  maxLate(pri: number): number {
    return pri >= 9 ? 900 : pri >= 6 ? 1500 : this.staleMs;
  }

  push(line: Line, now: number): Decision {
    const last = this.lastSpoken.get(line.key);
    if (last !== undefined && now - last < (line.pri >= 9 ? 2000 : this.cooldownMs)) return 'dropped';
    if (this.current?.key === line.key) return 'dropped';
    if (!this.current) {
      this.start(line, now);
      return 'speak';
    }
    if (line.pri > this.current.pri) {
      this.start(line, now);
      return 'interrupt';
    }
    if (this.queue.some((q) => q.line.key === line.key)) return 'dropped';
    this.queue.push({ line, at: now });
    this.queue.sort((a, b) => b.line.pri - a.line.pri || a.at - b.at);
    if (this.queue.length > this.maxQueue) this.queue.pop();
    return 'queued';
  }

  private start(line: Line, now: number): void {
    for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i]!.line.key === line.key) this.queue.splice(i, 1);
    this.current = line;
    this.lastSpoken.set(line.key, now);
  }

  /** The current line finished. Returns the next line to speak, or null. */
  end(now: number): Line | null {
    this.current = null;
    while (this.queue.length) {
      const q = this.queue.shift()!;
      if (now - q.at > this.maxLate(q.line.pri)) continue; // the moment has passed: the screen moved on
      this.start(q.line, now);
      return q.line;
    }
    return null;
  }

  /** The situation a line describes is over (e.g. the snatcher fled). Removes it; true if it was being spoken. */
  cancel(key: string): boolean {
    for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i]!.line.key === key) this.queue.splice(i, 1);
    if (this.current?.key !== key) return false;
    this.current = null;
    return true;
  }

  clear(): void {
    this.current = null;
    this.queue.length = 0;
  }
}
