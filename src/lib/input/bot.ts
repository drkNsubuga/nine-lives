import { mulberry32 } from '../core/rng';
import { LANE_COUNT, LANE_X, SLOW_VEHICLES, isOncomingLane, laneAt } from '../core/spawn';
import type { Level } from '../core/levels';
import { CHECK_TIME, GATE_BEFORE, KIND_SPEC, REFILL_SPEED, STOP_SPEED, TRAP_ESCAPE, type Input, type State, type Throttle } from '../core/sim';
import { gauge } from '../core/energy';
import { HUMP_SOFT, humpsFor } from '../core/humps';
import { stationAt } from '../core/zones';
import { SURFACES, safeBendSpeed } from '../core/surface';
import { isRed, zoneAt } from '../core/zones';

export type Bot = (s: State, level: Level) => Input;
export type BotName = 'cautious' | 'reckless' | 'random' | 'human';

const laneOf = laneAt;

/** Time until contact with the nearest hazard in a lane (small = dangerous). */
function laneDanger(s: State, lane: number): number {
  let best = Infinity;
  for (const h of s.hazards) {
    if ((h.done && !h.wreck) || h.kind === 'helmet') continue;
    const rel = h.z - s.z;
    const cutting = h.kind === 'taxi' && rel > -8 && rel < 0;
    if (rel < -1 && !cutting) continue;
    const walking = (h.kind === 'pedestrian' || h.kind === 'animal') && h.walking;
    const crossing = walking && Math.abs(h.x - LANE_X[lane]!) < 3.2;
    const sameLane = Math.abs(h.x - LANE_X[lane]!) < 2;
    if (!sameLane && !crossing) continue;
    const relSpeed = Math.max(1, s.speed - h.vz);
    best = Math.min(best, Math.max(0, rel - KIND_SPEC[h.kind].halfLen - 1.2) / relSpeed);
  }
  return best;
}

/** Would moving to `lane` make the bot pass a slow vehicle on its left? (Overtake on the right in Uganda.) */
function leftOvertakeRisk(s: State, lane: number): boolean {
  return s.hazards.some((h) => SLOW_VEHICLES.includes(h.kind) && !h.done && h.z - s.z > -3 && h.z - s.z < 28 && h.vz < s.speed && laneOf(h.x) > lane);
}

function speedCap(s: State, level: Level): number {
  let cap = Infinity;
  const zone = zoneAt(s.z + 20, level) ?? zoneAt(s.z, level);
  if (zone) cap = Math.min(cap, zone.limit - 2);
  for (const sec of level.sections) {
    if (s.z + 55 < sec.from || s.z > sec.to) continue;
    const grip = SURFACES[sec.surface].grip;
    cap = Math.min(cap, safeBendSpeed(grip, sec.curve) * 0.88);
  }
  for (const sig of level.signals) {
    if (sig.at - s.z > 0 && sig.at - s.z < 45 && isRed(s.t + (sig.at - s.z) / Math.max(8, s.speed), sig.cycle, sig.red)) cap = Math.min(cap, STOP_SPEED - 3);
  }
  for (const hz of humpsFor(level)) if (hz - s.z > -1 && hz - s.z < 30) cap = Math.min(cap, HUMP_SOFT - 1.5);
  level.checkpoints.forEach((cp, i) => {
    const gap = cp - GATE_BEFORE - s.z;
    if ((s.gateT[i] ?? 0) < CHECK_TIME && gap > -2 && gap < 80) cap = Math.min(cap, gap < 35 ? 4 : STOP_SPEED - 3); // brake early for the boom
  });
  return cap;
}

/** The next station this bike can use that the rider has not left yet. */
function usefulStation(s: State, level: Level) {
  return level.stations.find((st) => st.at + st.length > s.z && (st.kind === 'both' || (s.bike === 'fuel' ? st.kind === 'fuel' : s.bike === 'electric' ? st.kind === 'charge' : st.kind === 'fuel' || st.kind === 'charge')));
}

export function cautiousBot(s: State, level: Level): Input {
  let cap = speedCap(s, level);
  let throttle: Throttle = 'none';
  const g = gauge({ fuel: s.fuel, charge: s.charge }, s.bike);
  const st = usefulStation(s, level);
  const inStation = stationAt(s.z, level);
  let refilling = false;
  if (st && g < 0.6) {
    if (inStation && inStation.kind !== 'police' && g < 0.98) refilling = true;
    else if (st.at - s.z < 60 && st.at - s.z > -2) cap = Math.min(cap, REFILL_SPEED + 3);
  }
  // near a roadblock or decoy: keep moving, never crawl
  const trap = s.hazards.some((h) => (h.kind === 'roadblock' || h.kind === 'decoy') && !h.done && h.z - s.z > -16 && h.z - s.z < 40);
  if (trap) cap = Math.max(cap, TRAP_ESCAPE);
  if (s.speed > cap) throttle = 'slow';
  else if (cap < 20 && s.speed > cap - 1) throttle = 'none';
  if (refilling) throttle = 'stop'; // stop and wait for the pump or battery swap
  if (trap && throttle === 'slow' && s.speed < TRAP_ESCAPE + 1) throttle = 'none';
  // a closed checkpoint boom: stop in front of it and wait for the officer
  level.checkpoints.forEach((cp, i) => {
    const gap = cp - GATE_BEFORE - s.z;
    if ((s.gateT[i] ?? 0) < CHECK_TIME && gap > -1 && gap < 30) throttle = 'stop';
  });
  // never pass a slow vehicle on its left: wait behind until there is room on the right
  if (s.hazards.some((h) => SLOW_VEHICLES.includes(h.kind) && !h.done && h.z - s.z > 0 && h.z - s.z < 55 && h.vz + 3 < s.speed && laneOf(h.x) > s.lane)) throttle = 'slow';
  const danger = LANE_X.map((_, l) => laneDanger(s, l));
  const here = danger[s.lane]!;
  let lane: -1 | 0 | 1 = 0;
  if (here < 2.8) {
    const options = [s.lane - 1, s.lane + 1].filter((l) => l >= 0 && l < LANE_COUNT && !leftOvertakeRisk(s, l));
    // the oncoming lanes only as a last resort (they break a rule after a few seconds and fill with traffic)
    const score = (l: number) => (isOncomingLane(l) ? Math.min(danger[l]!, 3) * 0.3 : danger[l]!);
    options.sort((a, b) => score(b) - score(a));
    const pick = options[0];
    if (pick !== undefined && score(pick) > here + 0.3) lane = pick > s.lane ? 1 : -1;
    else if (here < 1.6) throttle = 'slow';
  }
  // back to the left as soon as the own lane is clear
  if (isOncomingLane(s.lane) && lane === 0 && danger[s.lane - 1]! > 0.9) lane = -1;
  const snatcher = s.hazards.some((h) => h.kind === 'snatcher' && !h.done && Math.abs(h.z - s.z) < 12);
  const flash = snatcher && s.flashCd <= 0;
  const sos = s.ambush >= 1.5 && s.sos > 0 && s.sosCd <= 0;
  return { lane, throttle: refilling && !trap ? 'stop' : throttle, flash, sos };
}

export function recklessBot(s: State, _level: Level): Input {
  const here = laneDanger(s, s.lane);
  let lane: -1 | 0 | 1 = 0;
  if (here < 0.8) lane = s.lane === 0 ? 1 : s.lane === LANE_COUNT - 1 ? -1 : 1;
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

/** Reaction time of the "human" bot, in fixed steps (about 0.45 s at 60 Hz). */
export const HUMAN_REACTION_STEPS = 27;

/**
 * An average new player: plays like the cautious bot but acts on what it saw ~0.45 s ago,
 * and mostly misses the lane-change it needed when it is that late. Used to check difficulty.
 */
export function humanBot(): Bot {
  const seen: State[] = [];
  return (s, level) => {
    seen.push(s);
    if (seen.length > HUMAN_REACTION_STEPS + 1) seen.shift();
    const old = seen[0]!;
    const want = cautiousBot(old, level);
    // the throttle is held continuously; a lane change is a one-shot, so only send it from a fresh decision
    return { ...want, lane: want.lane !== 0 && s.lane === old.lane ? want.lane : 0 };
  };
}

export function makeBot(name: BotName, seed: number): Bot {
  if (name === 'human') return humanBot();
  if (name === 'reckless') return recklessBot;
  if (name === 'random') return randomBot(seed);
  return cautiousBot;
}
