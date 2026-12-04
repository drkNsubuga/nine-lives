import type { Level } from './levels';
import { KIND_SPEC, type State } from './sim';
import { isOncomingLane, laneAt } from './spawn';
import { humpsFor } from './humps';
import { isRed } from './zones';
import { SURFACES, safeBendSpeed } from './surface';

/**
 * Dread: how close the ride is to death right now, 0 (calm) to 1 (about to die). Every haunting effect on screen
 * and in the speakers is driven by this one number, and every part of it is a real danger the rider can fix by riding
 * safely. Pure and deterministic, so it is tested like the rest of the core.
 */
export type DreadCause = 'none' | 'collision' | 'speed' | 'oncoming' | 'blackspot' | 'bend' | 'redlight' | 'hump' | 'lives';
export interface Dread {
  level: number;
  cause: DreadCause;
  /** 0..1 how near the next black spot is (ghosts gather). */
  blackSpot: number;
  /** In a black spot and under its limit: the ghosts let the rider pass. */
  respected: boolean;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const VEHICLE = new Set(['matatu', 'bus', 'truck', 'tractor', 'overloaded', 'wrongway', 'taxi', 'police', 'animal', 'pedestrian', 'roadblock', 'decoy']);

export function dread(s: State, level: Level): Dread {
  const parts: [DreadCause, number][] = [];
  // 1. time to contact with whatever is ahead in the rider's path
  let ttc = Infinity;
  for (const h of s.hazards) {
    if ((h.done && !h.wreck) || !VEHICLE.has(h.kind)) continue;
    const rel = h.z - s.z;
    if (rel < -1 || rel > 90) continue;
    const crossing = (h.kind === 'pedestrian' || h.kind === 'animal') && h.walking;
    if (Math.abs(h.x - s.x) > (crossing ? 3.2 : KIND_SPEC[h.kind].radius + 0.6)) continue;
    const closing = s.speed - h.vz;
    if (closing <= 0.5) continue;
    ttc = Math.min(ttc, Math.max(0, rel - KIND_SPEC[h.kind].halfLen) / closing);
  }
  parts.push(['collision', clamp((3 - ttc) / 2.6)]);
  // 2. speed over a zone limit, over the safe speed for the bend ahead, into a red light or a hump
  let over = 0;
  for (const z of level.zones) {
    const d = z.at - s.z;
    if (d < 60 && d > -z.length) over = Math.max(over, (s.speed - z.limit) / z.limit);
  }
  parts.push(['speed', clamp(over * 1.6)]);
  for (const sec of level.sections) {
    if (sec.to < s.z || sec.from > s.z + 45 || sec.curve === 0) continue;
    const safe = safeBendSpeed(SURFACES[sec.surface].grip, sec.curve);
    parts.push(['bend', clamp((s.speed - safe) / Math.max(4, safe * 0.4))]);
  }
  for (const sg of level.signals) {
    const d = sg.at - s.z;
    if (d > 0 && d < 50 && isRed(s.t + d / Math.max(4, s.speed), sg.cycle, sg.red)) parts.push(['redlight', clamp((s.speed - 6) / 10)]);
  }
  for (const hz of humpsFor(level)) {
    const d = hz - s.z;
    if (d > 0 && d < 35) parts.push(['hump', clamp((s.speed - 10) / 8)]);
  }
  // 3. wrong side of the road
  if (isOncomingLane(laneAt(s.x)) && s.speed > 2) parts.push(['oncoming', 0.45 + 0.4 * clamp(s.oncomingT / 4)]);
  // 4. few lanterns left: the dead come closer
  parts.push(['lives', s.lives <= 2 ? 0.35 : s.lives <= 4 ? 0.15 : 0]);
  // black spots: ghosts gather as the rider approaches, more when fast
  let spot = 0, respected = false;
  for (const z of level.zones) {
    if (z.kind !== 'junction' && z.kind !== 'roundabout') continue;
    const d = z.at - s.z;
    if (d < 120 && d > -z.length) {
      spot = Math.max(spot, d > 0 ? 1 - d / 120 : 1);
      if (d <= 0) respected = s.speed <= z.limit;
    }
  }
  parts.push(['blackspot', spot * (respected ? 0.15 : 0.25 + 0.5 * clamp((s.speed - 10) / 12))]);

  let best: [DreadCause, number] = ['none', 0];
  for (const p of parts) if (p[1] > best[1]) best = p;
  // several dangers at once add up a little
  const sum = parts.reduce((a, p) => a + p[1], 0);
  const lvl = clamp(best[1] + 0.25 * (sum - best[1]));
  return { level: s.phase === 'playing' ? lvl : 0, cause: lvl < 0.05 ? 'none' : best[0], blackSpot: spot, respected };
}
