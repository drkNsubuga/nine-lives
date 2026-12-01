import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { VoiceQueue, type Line } from './voice-queue';

const line = (key: string, pri: number): Line => ({ key, text: key, pri });

describe('voice queue', () => {
  it('speaks when idle, drops repeats in the cooldown, and interrupts for something more urgent', () => {
    const q = new VoiceQueue();
    expect(q.push(line('tip', 3), 0)).toBe('speak');
    expect(q.push(line('tip', 3), 100)).toBe('dropped');
    expect(q.push(line('rule', 6), 200)).toBe('interrupt');
    expect(q.current?.key).toBe('rule');
    expect(q.push(line('tip2', 3), 300)).toBe('queued');
    expect(q.end(400)?.key).toBe('tip2');
  });

  it('serves the most urgent queued line first and lets stale tips expire', () => {
    const q = new VoiceQueue(6000, 3, 4000);
    q.push(line('a', 6), 0);
    q.push(line('b', 3), 10);
    q.push(line('c', 5), 20);
    expect(q.end(30)?.key).toBe('c');
    const q2 = new VoiceQueue(6000, 3, 4000);
    q2.push(line('a', 6), 0);
    q2.push(line('b', 3), 10);
    expect(q2.end(9000)).toBeNull();
  });

  it('never has two current lines, keeps a short queue and orders it by priority', () => {
    fc.assert(fc.property(fc.array(fc.record({ k: fc.integer({ min: 0, max: 8 }), p: fc.integer({ min: 1, max: 10 }), dt: fc.integer({ min: 0, max: 3000 }), end: fc.boolean() }), { maxLength: 80 }), (ops) => {
      const q = new VoiceQueue();
      let now = 0;
      for (const o of ops) {
        now += o.dt;
        if (o.end) q.end(now); else q.push(line(`k${o.k}`, o.p), now);
        expect(q.queue.length).toBeLessThanOrEqual(3);
        for (let i = 1; i < q.queue.length; i++) expect(q.queue[i - 1]!.line.pri).toBeGreaterThanOrEqual(q.queue[i]!.line.pri);
        if (q.current) expect(q.queue.some((x) => x.line.key === q.current!.key)).toBe(false);
      }
    }));
  });
  it('drops queued lines that would play too late for what is on screen', () => {
    const q = new VoiceQueue();
    q.push(line('tip', 3), 0);
    q.push(line('danger', 9), 100); // interrupts
    q.push(line('rule', 6), 200);
    expect(q.end(2000)).toBeNull(); // rule waited 1.8 s > 1.5 s
    const q2 = new VoiceQueue();
    q2.push(line('a', 9), 0);
    q2.push(line('b', 9), 100);
    expect(q2.end(800)?.key).toBe('b');
  });
  it('cancels a line whose situation is over', () => {
    const q = new VoiceQueue();
    q.push(line('snatcher', 9), 0);
    q.push(line('tip', 3), 10);
    expect(q.cancel('snatcher')).toBe(true);
    expect(q.current).toBeNull();
    expect(q.cancel('tip')).toBe(false);
    expect(q.queue.length).toBe(0);
  });
});
