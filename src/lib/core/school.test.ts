import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { buildQuiz, markQuiz, QUIZ_LENGTH, schoolAfterRide, SCHOOL_POINTS } from './school';
import { PENALTY, type PenaltyKind } from './penalty';

const kinds = Object.keys(PENALTY) as PenaltyKind[];

describe('rider school', () => {
  it('very low points or more than 5 rules broken sends the rider to the quiz, topics first by count', () => {
    expect(schoolAfterRide(500, []).stage).toBe('none');
    expect(schoolAfterRide(SCHOOL_POINTS - 1, []).stage).toBe('quiz');
    const log = Array.from({ length: 6 }, (_, i) => ({ t: i, z: i, kind: (i < 4 ? 'redlight' : 'oncoming') as PenaltyKind }));
    const s = schoolAfterRide(5000, log);
    expect(s.stage).toBe('quiz');
    expect(s.topics[0]).toBe('redlight');
  });
  it('every quiz has the right length, valid answers, and asks about what went wrong first', () => {
    fc.assert(fc.property(fc.subarray(kinds), fc.integer({ min: 0, max: 1000 }), (topics, seed) => {
      const q = buildQuiz(topics, seed);
      expect(q).toHaveLength(QUIZ_LENGTH);
      for (const x of q) { expect(x.answer).toBeGreaterThanOrEqual(0); expect(x.answer).toBeLessThan(x.options.length); }
      if (topics.length) expect(q[0]!.topic).toBe(topics[0]);
    }));
  });
  it('two of three right passes and earns points back', () => {
    const q = buildQuiz(['redlight', 'oncoming'], 3);
    expect(markQuiz(q, q.map((x) => x.answer))).toEqual({ correct: 3, passed: true, reward: 150 });
    expect(markQuiz(q, [q[0]!.answer, -1, -1]).passed).toBe(false);
  });
});
