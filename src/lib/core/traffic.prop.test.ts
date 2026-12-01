import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { LEVELS } from './levels';
import { FIXED_DT, KIND_SPEC, init, step, type Input, type State } from './sim';
import { isVehicle } from './traffic';
import { makeBot } from '../input/bot';

/** Pairs of traffic vehicles that overlap (bodies are narrower than hit circles: lanes are 3 apart). */
function overlaps(s: State): string[] {
  const v = s.hazards.filter(isVehicle);
  const out: string[] = [];
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const a = v[i]!, b = v[j]!, sa = KIND_SPEC[a.kind], sb = KIND_SPEC[b.kind];
    if (Math.abs(a.x - b.x) < 0.9 * (sa.radius + sb.radius) - 0.01 && Math.abs(a.z - b.z) < sa.halfLen + sb.halfLen - 0.01) out.push(`${a.kind}@${a.z.toFixed(1)},${a.x.toFixed(1)} x ${b.kind}@${b.z.toFixed(1)},${b.x.toFixed(1)}`);
  }
  return out;
}

describe('traffic never collides with traffic', () => {
  it('no two vehicles overlap on any level, for any rider behaviour', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 2 ** 30 }), fc.constantFrom(...LEVELS), fc.constantFrom('cautious', 'reckless', 'random') as fc.Arbitrary<'cautious' | 'reckless' | 'random'>,
      (seed, level, botName) => {
        const bot = makeBot(botName, seed);
        let s = init(seed, level);
        for (let i = 0; i < 2400 && s.phase === 'playing'; i++) {
          const input: Input = bot(s, level);
          s = step(s, input, FIXED_DT, level).state;
          const bad = overlaps(s);
          if (bad.length) throw new Error(`${level.name} seed ${seed} step ${i}: ${bad[0]}`);
        }
      },
    ), { numRuns: 150 });
  }, 60000);

  it('a stopped rider with fast traffic behind: followers queue, none passes through', () => {
    for (const level of LEVELS) {
      let s = init(7, level);
      for (let i = 0; i < 3000; i++) {
        s = step(s, { lane: 0, throttle: i < 200 ? 'go' : 'stop' }, FIXED_DT, level).state;
        if (s.phase !== 'playing') break;
        expect(overlaps(s)).toEqual([]);
      }
    }
  });
  it('regression: a wrong-way vehicle meeting a police checkpoint (Nine Lanterns seed 50767299)', () => {
    const level = LEVELS[1]!;
    for (const [seed, name] of [[50767299, 'cautious'], [50767299, 'reckless'], [50767299, 'random'], [146160445, 'reckless']] as const) {
      const bot = makeBot(name, seed);
      let s = init(seed, level);
      for (let i = 0; i < 2400 && s.phase === 'playing'; i++) {
        s = step(s, bot(s, level), FIXED_DT, level).state;
        expect(overlaps(s)).toEqual([]);
      }
    }
  }, 60000);
});