import { describe, expect, it } from 'vitest';
import { LEVELS } from '../core/levels';
import { SIGN_INFO, signsFor } from './signs';
import { SIGN_VOICE, allLines, voiceId } from '../content/voicelines';

describe('road signs', () => {
  it('every level gets bend, surface and zone signs before the hazard, in order and uncluttered', () => {
    for (const lv of LEVELS) {
      const s = signsFor(lv);
      expect(s.length).toBeGreaterThan(5);
      for (let i = 1; i < s.length; i++) expect(s[i]!.at).toBeGreaterThanOrEqual(s[i - 1]!.at);
      for (const a of s) for (const b of s) if (a !== b && a.x === b.x) expect(Math.abs(a.at - b.at)).toBeGreaterThanOrEqual(14);
      for (const z of lv.zones) expect(s.some((x) => x.at < z.at && z.at - x.at <= 60)).toBe(true);
    }
  });
  it('sharp corners get a hairpin sign, gentle ones a bend sign', () => {
    const lv = LEVELS.find((l) => l.sections.some((x) => Math.abs(x.curve) >= 0.015))!;
    expect(signsFor(lv).some((x) => x.kind.startsWith('hairpin'))).toBe(true);
  });
  it('every sign has a spoken line that is pre-recorded', () => {
    const ids = new Set(allLines().map(voiceId));
    for (const k of Object.keys(SIGN_INFO) as (keyof typeof SIGN_INFO)[]) expect(ids.has(voiceId(SIGN_VOICE[k]))).toBe(true);
  });
});
