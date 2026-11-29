import { mulberry32 } from '../core/rng';
import { LANE_X } from '../core/spawn';
import type { Level } from '../core/levels';
import type { Input, State, Throttle } from '../core/sim';
import { zoneIndexAt } from '../core/zones';

export type Bot = (s: State, level: Level) => Input;
export type BotName = 'cautious' | 'reckless' | 'random';

/** Lane-level danger score: small = safe. Considers time-to-contact for moving hazards. */
function laneDanger(s: State, lane: number): number {
  let best = Infinity;
  for (const h of s.hazards) {
    if (h.done || h.kind === 'helmet') continue;
    const rel = h.z - s.z;
    if (rel < -1) continue;
    const crossing = h.kind === 'pedestrian' && h.walking && Math.abs(h.x - LANE_X[lane]!) < 3.2;
    const sameLane = Math.abs(h.x - LANE_X[lane]!) < 2;
    if (!sameLane && !crossing) continue;
    const relSpeed = Math.max(1, s.speed - h.vz);
    best = Math.min(best, rel / relSpeed);
  }
  return best;
}

export function cautiousBot(s: State, level: Level): Input {
  const inZoneSoon = level.zones.some((z) => s.z >= z - 25 && s.z <= z + level.zoneLength + 2);
  let throttle: Throttle = 'none';
  if (inZoneSoon || zoneIndexAt(s.z, level) >= 0) throttle = s.speed > 13.5 ? 'slow' : 'none';
  const danger = [0, 1, 2].map((l) => laneDanger(s, l));
  const here = danger[s.lane]!;
  let lane: -1 | 0 | 1 = 0;
  if (here < 2.6) {
    const options = [s.lane - 1, s.lane + 1].filter((l) => l >= 0 && l <= 2);
    // prefer adjacent lane with the larger gap; only step one lane at a time
    options.sort((a, b) => danger[b]! - danger[a]!);
    const pick = options[0];
    if (pick !== undefined && danger[pick]! > here + 0.3) lane = pick > s.lane ? 1 : -1;
    else if (here < 1.2) throttle = 'slow';
  }
  return { lane, throttle };
}

export function recklessBot(s: State, _level: Level): Input {
  const here = laneDanger(s, s.lane);
  let lane: -1 | 0 | 1 = 0;
  if (here < 0.8) lane = s.lane === 0 ? 1 : s.lane === 2 ? -1 : 1;
  return { lane, throttle: 'go' };
}

export function randomBot(seed: number): Bot {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  return () => {
    const r = rng.next();
    const lane: -1 | 0 | 1 = r < 0.04 ? -1 : r < 0.08 ? 1 : 0;
    const t = rng.next();
    return { lane, throttle: t < 0.5 ? 'go' : t < 0.8 ? 'none' : 'slow' };
  };
}

export function makeBot(name: BotName, seed: number): Bot {
  if (name === 'reckless') return recklessBot;
  if (name === 'random') return randomBot(seed);
  return cautiousBot;
}
