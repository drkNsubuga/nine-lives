import { LEARNER_TOP } from './school';
import { HUMP_HARD, HUMP_SOFT, humpsFor } from './humps';
import type { LogEntry } from './penalty';
import { blockedAt, isVehicle, keepOutOfVehicles, separateTraffic, spawnClear } from './traffic';
import { sweptHit } from './collision';
import { BASE_SOS, DEFAULT_LOADOUT, POWERBANK_SOS, TYRE_GRIP, type Loadout } from './loadout';
import { consume, gauge, initEnergy, limit as energyLimit, PUSH_SPEED, refill, regenerate, type BikeType } from './energy';
import { DEFAULT_LEVEL, type Level, type SpawnKind, type SurfaceId } from './levels';
import { applyHelmet, applyHit, clampLives, tickInvuln } from './lives';
import { mulberry32, rngInt } from './rng';
import { LANE_COUNT, LANE_X, SLOW_VEHICLES, isOncomingLane, laneAt, planSpawn } from './spawn';
import { A_BRAKE, G_LAT, bendDrift, gradeAccel, gradeAt, gradeBrake, sectionAt, surfaceAt, topSpeed } from './surface';
import { drainStep, isRed, stationAt, zoneAt, zoneIndexAt, zoneWarningDue } from './zones';

export const FIXED_DT = 1 / 60;
export const SPEED_GO = 30;
export const SPEED_SLOW = 8;
/** Max speed change per second (acceleration at grip 1). */
export const A_MAX = 24;
export const A_ACCEL = 14;
export const SPAWN_AHEAD = 140;
export const WALK_TRIGGER = 65;
/** Seconds a crashed vehicle, animal or barrier stays in the road before it is cleared away. */
export const WRECK_LIFE = 9;
export const ROAD_EDGE = 6;
export const CRASH_EDGE = 6.8;
export const STOP_SPEED = 10;
/** Lanes 2 and 3 (x > 0) carry oncoming traffic; ONCOMING_LANE is the first of them. Riding there for longer than ONCOMING_GRACE seconds breaks a rule. */
export const ONCOMING_LANE = 2;
export const ONCOMING_GRACE = 4;
export const ONCOMING_KINDS: readonly SpawnKind[] = ['matatu', 'bus', 'truck', 'overloaded', 'tractor'];
/** Collisions that throw the rider off the bike. Potholes and people do not (no one is shown being thrown into). */
/** Animal variants, one list for the model, the call and the crossing speed: 0 dog, 1 goat, 2 cow. */
export const ANIMAL_KINDS = ['dog', 'goat', 'cow'] as const;
export type AnimalKind = (typeof ANIMAL_KINDS)[number];
export const animalOf = (variant: number): AnimalKind => ANIMAL_KINDS[variant] ?? 'goat';
export const CRASH_KINDS: readonly SpawnKind[] = ['overloaded', 'wrongway', 'matatu', 'bus', 'truck', 'tractor', 'taxi', 'police', 'animal', 'roadblock', 'decoy'];
/** Refuelling and charging need a crawl (the SLOW button holds 8 u/s). */
export const REFILL_SPEED = 8.5;
/** At a station the rider stops (below SWAP_SPEED) and waits SWAP_TIME seconds for the pump or the battery swap. */
export const SWAP_SPEED = 0.6;
export const SWAP_TIME = 10;
/** A vehicle behind honks when it is HORN_TTC s from contact, and cannot hit until HORN_LEAD s after the horn. */
export const HORN_TTC = 2.2;
/** Traffic queues (dir = 2): chance per spawn group, and the kinds in them. */
export const JAM_CHANCE = 0.07;
export const JAM_KINDS: readonly SpawnKind[] = ['matatu', 'taxi', 'truck', 'bus'];
export const HORN_LEAD = 0.8;
/** A roadblock or decoy arms when you slow below this near it; speed above ESCAPE cancels it. */
export const TRAP_SLOW = 9;
export const TRAP_ESCAPE = 15;
/**
 * Police checkpoints: a boom across the whole road GATE_BEFORE m before the police car. It stays down until the rider has
 * stood still (below CHECK_SPEED) within CHECK_RANGE m of it for CHECK_TIME s while the officer checks the papers. Every
 * vehicle in both directions waits at the boom too. Riding into it fast breaks the checkpoint rule and throws the rider off.
 */
export const GATE_BEFORE = 6;
export const CHECK_TIME = 5;
export const CHECK_SPEED = 1;
export const CHECK_RANGE = 40;
export const TRAP_RANGE = 14;
/** Lane spring. A bike steers into a lane over about a second, it does not slide sideways. */
const OMEGA = 7;
/** A bike can only move sideways by pointing its wheel that way: lateral speed <= speed * tan(max heading) (~19 deg) plus a walking-pace minimum. */
export const MAX_HEADING_TAN = 0.34;
export const MIN_LATERAL = 0.8;
const DRIFT_SCALE = 45;
const LATERAL_SUBSTEP = 1 / 120;
const SNATCH_SECONDS = 2.2;
const SNATCH_SECONDS_VEST = 3.4;
const TRAP_SECONDS = 3;
const TRAP_SECONDS_VEST = 4.2;

/** stop = brake all the way to a standstill (slow only crawls at SPEED_SLOW). */
export type Throttle = 'go' | 'slow' | 'none' | 'stop';
export interface Input {
  /** One-shot lane change request: -1 left, +1 right, 0 none. */
  lane: -1 | 0 | 1;
  throttle: Throttle;
  /** One-shot headlight flash. Scares off a snatcher that is close. */
  flash?: boolean;
  /** One-shot emergency call. Uses one SOS charge. */
  sos?: boolean;
}
export const NO_INPUT: Input = { lane: 0, throttle: 'none' };

export interface Hazard {
  id: number;
  kind: SpawnKind;
  x: number;
  z: number;
  /** Absolute velocity along the road. */
  vz: number;
  /** Crossing direction (+1 / -1) for pedestrians and animals, else 0. A snatcher uses it as its side. */
  dir: number;
  walking: boolean;
  /** Already collided or collected; renderers may fade it. */
  done: boolean;
  /** Animal: 0 dog, 1 goat, 2 cow. Taxi: bit 0 = cuts in. */
  variant: number;
  /** Behaviour latch: matatu stopped / taxi cut in done / snatcher alongside. */
  latch: boolean;
  /** Seconds spent alongside (snatcher). */
  timer: number;
  /** Ride time when this vehicle sounded its horn at the rider (-1 = not yet). */
  honkAt?: number;
  /** Crashed into by the rider: stopped for good and still solid, so nothing rides through it. */
  wreck?: boolean;
  /** The rider has been warned about this roadblock. */
  warned?: boolean;
  /** Waiting at a closed checkpoint boom. */
  held?: boolean;
  /** Caught up with the rider from behind: it follows at the rider's pace and passes in the other lane when it can. */
  tail?: boolean;
  /** Its own speed before it had to slow behind the rider. */
  tailVz?: number;
}

export type Phase = 'playing' | 'win' | 'over';
export type HitKind = SpawnKind | 'offroad';
export type RuleId = 'redlight' | 'checkpoint' | 'left_overtake' | 'speeding' | 'school_speeding' | 'zebra_speeding' | 'roundabout_speeding' | 'oncoming';
export type RemedyKind = 'flash' | 'sos' | 'escape' | 'safe';

export interface Stats {
  helmets: number;
  remedies: number;
  robbed: number;
  refuels: number;
}

export interface State {
  seed: number;
  levelId: number;
  rng: number;
  t: number;
  phase: Phase;
  z: number;
  x: number;
  /** Lateral velocity (units/s). */
  vx: number;
  lane: number;
  speed: number;
  lives: number;
  invuln: number;
  hazards: Hazard[];
  nextHazardId: number;
  nextGroupZ: number;
  zoneWarned: boolean[];
  /** Per zone: roundabout traffic and people already placed. */
  zoneCrowd: boolean[];
  sectionWarned: boolean[];
  signalWarned: boolean[];
  zoneTimer: number;
  sliding: boolean;
  hitCounts: Record<string, number>;
  violations: Record<string, number>;
  /** Every point-costing event, in order (rule, crash, hit, robbery). */
  log: LogEntry[];
  /** Time spent in the oncoming lane since entering it (s); -1 when not in it. */
  oncomingT: number;
  // v2: bike, energy, kit and threats
  bike: BikeType;
  fuel: number;
  charge: number;
  coughing: boolean;
  sos: number;
  flashCd: number;
  sosCd: number;
  /** Seconds a roadblock or decoy has held the rider (-1 = none). */
  ambush: number;
  ambushSpawned: boolean[];
  /** Seconds the rider has waited at each checkpoint boom; at CHECK_TIME or more the boom is up. */
  gateT: number[];
  helmetCharges: number;
  reserveLeft: boolean;
  vest: boolean;
  tyres: boolean;
  headlight: boolean;
  /** Papers carried: driving permit and insurance (checked at police checkpoints). */
  permit: boolean;
  insurance: boolean;
  /** Kit taken by robbers this ride (removed from the garage afterwards). */
  powerbank: boolean;
  stolen: string[];
  learner: boolean;
  lowWarned: [boolean, boolean];
  /** True once the gauge has been below 0.9 since the last refill, so a refill announces itself once. */
  needsRefill: boolean;
  /** Seconds stopped at a station so far (-1 when not refuelling). */
  swapT: number;
  /** Distance up to which a queue ahead has already been announced. */
  jamWarnedZ: number;
  stats: Stats;
}

export type SimEvent =
  | { type: 'hit'; kind: HitKind; lives: number; t: number; crash?: boolean }
  | { type: 'helmet'; lives: number; t: number }
  | { type: 'helmet_saved'; t: number }
  | { type: 'zone_warning'; zone: number; t: number }
  | { type: 'zone_speeding'; lives: number; rule: RuleId; t: number }
  | { type: 'violation'; rule: RuleId; lives: number; t: number }
  | { type: 'surface_warning'; surface: SurfaceId; t: number }
  | { type: 'signal_warning'; red: boolean; t: number }
  | { type: 'slide'; surface: SurfaceId; t: number }
  | { type: 'energy_low'; critical: boolean; t: number }
  | { type: 'energy_empty'; t: number }
  | { type: 'reserve'; t: number }
  | { type: 'refuel_done'; t: number }
  | { type: 'swap_start'; t: number }
  | { type: 'horn'; id: number; kind: SpawnKind; x: number; t: number }
  | { type: 'jam_ahead'; t: number }
  | { type: 'roadblock_ahead'; t: number }
  | { type: 'checkpoint_stop'; t: number }
  | { type: 'gate_open'; t: number }
  | { type: 'hump'; hard: boolean; lives: number; t: number }
  | { type: 'swap_cancel'; t: number }
  | { type: 'flash'; t: number }
  | { type: 'sos'; left: number; t: number }
  | { type: 'snatcher_near'; t: number }
  | { type: 'ambush_warning'; t: number }
  | { type: 'robbed'; by: 'snatcher' | 'trap'; lives: number; t: number; took: string | null }
  | { type: 'papers'; missing: ('permit' | 'insurance')[]; t: number }
  | { type: 'remedy'; how: RemedyKind; t: number }
  | { type: 'win'; lives: number; t: number }
  | { type: 'over'; t: number };

interface KindSpec {
  halfLen: number;
  radius: number;
  vz: number;
  damage: number;
}
export const KIND_SPEC: Record<SpawnKind, KindSpec> = {
  pothole: { halfLen: 1.2, radius: 1.3, vz: 0, damage: 1 },
  overloaded: { halfLen: 1.6, radius: 1.4, vz: 9, damage: 1 },
  wrongway: { halfLen: 1.6, radius: 1.4, vz: -13, damage: 1 },
  pedestrian: { halfLen: 0.9, radius: 0.9, vz: 0, damage: 2 },
  helmet: { halfLen: 1.2, radius: 1.5, vz: 0, damage: 0 },
  matatu: { halfLen: 2.4, radius: 1.45, vz: 14, damage: 1 },
  bus: { halfLen: 3.4, radius: 1.5, vz: 12, damage: 2 },
  truck: { halfLen: 3.6, radius: 1.5, vz: 8, damage: 2 },
  tractor: { halfLen: 2.0, radius: 1.4, vz: 5, damage: 1 },
  taxi: { halfLen: 2.2, radius: 1.4, vz: 34, damage: 1 },
  police: { halfLen: 2.3, radius: 1.4, vz: 0, damage: 1 },
  animal: { halfLen: 0.9, radius: 0.9, vz: 0, damage: 1 },
  snatcher: { halfLen: 1.4, radius: 1.1, vz: 36, damage: 1 },
  roadblock: { halfLen: 1.0, radius: 1.6, vz: 0, damage: 1 },
  decoy: { halfLen: 1.5, radius: 1.4, vz: 0, damage: 1 },
};
/** Crossing speed (units/s) per animal variant: dog, goat, cow. */
const ANIMAL_WALK = [3.2, 1.8, 1.0] as const;
const PED_WALK = 2.2;

function newHazard(s: State, kind: SpawnKind, x: number, z: number, variant = 0, dir = 0): Hazard {
  return { id: s.nextHazardId++, kind, x, z, vz: KIND_SPEC[kind].vz, dir, walking: false, done: false, variant, latch: false, timer: 0 };
}

export function init(seed: number, level: Level = DEFAULT_LEVEL, loadout: Loadout = DEFAULT_LOADOUT): State {
  const e = initEnergy(loadout.bike);
  const s: State = {
    seed,
    levelId: level.id,
    rng: seed >>> 0,
    t: 0,
    phase: 'playing',
    z: 0,
    x: LANE_X[1],
    vx: 0,
    lane: 1,
    speed: 0,
    lives: 9,
    invuln: 0,
    hazards: [],
    nextHazardId: 1,
    nextGroupZ: 60,
    zoneWarned: level.zones.map(() => false),
    zoneCrowd: level.zones.map(() => false),
    sectionWarned: level.sections.map((_, i) => i === 0),
    signalWarned: level.signals.map(() => false),
    zoneTimer: 0,
    sliding: false,
    hitCounts: {},
    violations: {},
    log: [],
    oncomingT: -1,
    bike: loadout.bike,
    fuel: e.fuel,
    charge: e.charge,
    coughing: false,
    sos: BASE_SOS + (loadout.powerbank ? POWERBANK_SOS : 0),
    flashCd: 0,
    sosCd: 0,
    ambush: -1,
    ambushSpawned: level.ambushes.map(() => false),
    helmetCharges: loadout.helmet ? 1 : 0,
    reserveLeft: loadout.reserve,
    vest: loadout.vest,
    tyres: loadout.tyres,
    headlight: loadout.headlight,
    permit: loadout.permit,
    insurance: loadout.insurance,
    powerbank: loadout.powerbank,
    stolen: [],
    learner: !!loadout.learner,
    lowWarned: [false, false],
    needsRefill: false,
    swapT: -1,
    jamWarnedZ: -1e9,
    gateT: level.checkpoints.map(() => 0),
    stats: { helmets: 0, remedies: 0, robbed: 0, refuels: 0 },
  };
  for (const cp of level.checkpoints) s.hazards.push(newHazard(s, 'police', -7.4, cp)); // parked on the left verge past the boom
  level.ambushes.forEach((a, i) => {
    if (a.kind === 'roadblock') {
      s.hazards.push(newHazard(s, 'roadblock', LANE_X[0], a.at), newHazard(s, 'roadblock', LANE_X[1], a.at));
      s.ambushSpawned[i] = true;
    } else if (a.kind === 'decoy') {
      s.hazards.push(newHazard(s, 'decoy', -7.2, a.at)); // pulled over on the left verge
      s.ambushSpawned[i] = true;
    }
  });
  return s;
}

function cloneState(s: State): State {
  return {
    ...s,
    hazards: s.hazards.map((h) => ({ ...h })),
    zoneWarned: [...s.zoneWarned],
    zoneCrowd: [...s.zoneCrowd],
    sectionWarned: [...s.sectionWarned],
    signalWarned: [...s.signalWarned],
    ambushSpawned: [...s.ambushSpawned],
    gateT: [...s.gateT],
    lowWarned: [...s.lowWarned],
    hitCounts: { ...s.hitCounts },
    violations: { ...s.violations },
    log: [...s.log],
    stolen: [...s.stolen],
    stats: { ...s.stats },
  };
}

const specOf = (k: SpawnKind) => KIND_SPEC[k];
export function targetSpeed(throttle: Throttle, level: Level, surfaceTop = SPEED_GO): number {
  if (throttle === 'stop') return 0;
  return throttle === 'go' ? surfaceTop : throttle === 'slow' ? Math.min(SPEED_SLOW, surfaceTop) : Math.min(level.cruise, surfaceTop);
}

function easeSpeed(speed: number, target: number, accel: number, brake: number, dt: number): number {
  const d = target - speed;
  const rate = d >= 0 ? accel : brake;
  const maxDelta = rate * dt;
  const next = Math.abs(d) <= maxDelta ? target : speed + Math.sign(d) * maxDelta;
  return Math.max(0, Math.min(SPEED_GO, next));
}

/** Tractive grip left after a bend demands lateral grip. 1 = fully gripping, lower = sliding. */
export function traction(speed: number, grip: number, curve: number): number {
  const need = Math.abs(curve) * speed * speed;
  const have = grip * G_LAT;
  const excess = Math.max(0, need - have);
  return Math.max(0.1, Math.min(1, 1 - excess / have));
}

function violate(s: State, events: SimEvent[], rule: RuleId): void {
  s.lives = clampLives(s.lives - 1);
  s.violations[rule] = (s.violations[rule] ?? 0) + 1;
  s.log.push({ t: s.t, z: s.z, kind: rule });
  events.push({ type: 'violation', rule, lives: s.lives, t: s.t });
}

/** The officer checks the papers: no permit or no insurance costs points (a fine), not a lantern. */
function checkPapers(s: State, events: SimEvent[]): void {
  const missing: ('permit' | 'insurance')[] = [];
  if (!s.permit) { missing.push('permit'); s.log.push({ t: s.t, z: s.z, kind: 'no_permit' }); }
  if (!s.insurance) { missing.push('insurance'); s.log.push({ t: s.t, z: s.z, kind: 'no_insurance' }); }
  if (missing.length) events.push({ type: 'papers', missing, t: s.t });
}

/** Checkpoint booms: hold the rider and all traffic at a closed boom; open it after the rider has waited CHECK_TIME s. */
function gates(s: State, level: Level, prevZ: number, dt: number, events: SimEvent[]): void {
  level.checkpoints.forEach((cp, i) => {
    if ((s.gateT[i] ?? 0) >= CHECK_TIME) return;
    const boom = cp - GATE_BEFORE;
    const stopAt = boom - 0.8;
    if (prevZ <= stopAt + 1e-6 && s.z > stopAt) {
      s.z = stopAt;
      if (s.speed > STOP_SPEED) {
        // rode into the barrier: the rule is broken and the rider is thrown off
        violate(s, events, 'checkpoint');
        s.hitCounts.police = (s.hitCounts.police ?? 0) + 1;
        events.push({ type: 'hit', kind: 'police', lives: s.lives, t: s.t, crash: true });
      }
      s.speed = 0;
      s.vx = 0;
    }
    const gap = boom - s.z;
    if (gap >= 0 && gap < CHECK_RANGE && s.speed <= CHECK_SPEED) {
      if ((s.gateT[i] ?? 0) === 0) events.push({ type: 'checkpoint_stop', t: s.t });
      s.gateT[i] = (s.gateT[i] ?? 0) + dt;
      if (s.gateT[i]! >= CHECK_TIME) {
        checkPapers(s, events);
        events.push({ type: 'gate_open', t: s.t });
        for (const h of s.hazards) if (h.held) { h.held = false; h.vz = h.dir === -1 ? -Math.max(10, KIND_SPEC[h.kind].vz) : KIND_SPEC[h.kind].vz; }
        return;
      }
    }
    // everyone else waits at the boom: forward traffic before it, oncoming traffic beyond it
    for (const h of s.hazards) {
      if (h.done || !isVehicle(h) || Math.abs(h.z - cp) < 1) continue; // the police car itself is parked past the boom
      const hl = KIND_SPEC[h.kind].halfLen;
      if (h.vz >= 0 && h.dir !== -1 && h.z < boom && h.z + hl > boom - 0.5) { h.z = boom - 0.5 - hl; h.vz = 0; h.held = true; }
      else if (h.vz <= 0 && h.dir === -1 && h.z > boom && h.z - hl < boom + 0.5) { h.z = boom + 0.5 + hl; h.vz = 0; h.held = true; }
    }
  });
}

const laneOf = laneAt;

function rob(s: State, events: SimEvent[], by: 'snatcher' | 'trap'): void {
  s.lives = clampLives(s.lives - 1);
  s.sos = 0;
  s.stats.robbed++;
  s.log.push({ t: s.t, z: s.z, kind: 'robbed' });
  // they take what they can grab: the permit first, then the phone's power bank, then the headlight
  const took = s.permit ? 'permit' : s.powerbank ? 'powerbank' : s.headlight ? 'headlight' : null;
  if (took === 'permit') s.permit = false;
  if (took === 'powerbank') s.powerbank = false;
  if (took === 'headlight') s.headlight = false;
  if (took) s.stolen.push(took);
  events.push({ type: 'robbed', by, lives: s.lives, t: s.t, took });
}

function flee(h: Hazard): void {
  h.done = true;
  h.vz = 42;
}

/** Pure fixed-step update. `dt` may exceed 1/60 (swept collisions keep it safe). */
export function step(prev: State, input: Input, dt: number, level: Level = DEFAULT_LEVEL): { state: State; events: SimEvent[] } {
  const s = cloneState(prev);
  const events: SimEvent[] = [];

  if (s.phase !== 'playing') {
    s.speed = easeSpeed(s.speed, 0, A_MAX * level.handling, A_MAX * level.handling, dt);
    return { state: s, events };
  }

  s.t += dt;
  s.invuln = tickInvuln(s.invuln, dt);
  s.flashCd = Math.max(0, s.flashCd - dt);
  s.sosCd = Math.max(0, s.sosCd - dt);

  const section = sectionAt(level, s.z);
  const surface = surfaceAt(level, s.z);
  const grade = gradeAt(level, s.z);
  const grip = Math.min(1, surface.grip + (s.tyres && surface.grip < 1 ? TYRE_GRIP : 0));
  const station = stationAt(s.z, level);
  const inSafe = station !== null;

  // surface warnings (once per section, 60 units ahead)
  level.sections.forEach((sec, i) => {
    if (!s.sectionWarned[i] && sec.from - s.z <= 60 && s.z < sec.to) {
      s.sectionWarned[i] = true;
      events.push({ type: 'surface_warning', surface: sec.surface, t: s.t });
    }
  });
  level.signals.forEach((sig, i) => {
    if (!s.signalWarned[i] && sig.at - s.z <= 70 && s.z < sig.at) {
      s.signalWarned[i] = true;
      events.push({ type: 'signal_warning', red: isRed(s.t, sig.cycle, sig.red), t: s.t });
    }
  });

  // lane request (target lane clamped)
  if (input.lane !== 0) s.lane = Math.max(0, Math.min(LANE_COUNT - 1, s.lane + input.lane));

  // lateral dynamics: spring toward the lane, weakened by low grip, pushed outward by bends that exceed grip
  const tr = traction(s.speed, grip, section.curve);
  const omega = OMEGA * Math.sqrt(grip * tr);
  const kp = omega * omega;
  const zeta = 0.35 + 0.65 * grip;
  const kd = 2 * zeta * omega;
  const drift = bendDrift(s.speed, grip, section.curve) * DRIFT_SCALE;
  const tx = LANE_X[s.lane]!;
  let remaining = dt;
  while (remaining > 1e-9) {
    const h = Math.min(LATERAL_SUBSTEP, remaining);
    const ax = kp * (tx - s.x) - kd * s.vx + drift;
    s.vx += ax * h;
    const vmax = MIN_LATERAL + s.speed * MAX_HEADING_TAN + Math.abs(drift) * 0.6; // drift: the slide can exceed steering
    if (s.vx > vmax) s.vx = vmax; else if (s.vx < -vmax) s.vx = -vmax;
    s.x += s.vx * h;
    remaining -= h;
  }
  if (Math.abs(s.x - tx) < 0.002 && Math.abs(s.vx) < 0.02 && drift === 0) { s.x = tx; s.vx = 0; }
  const sliding = tr < 0.7;
  if (sliding && !s.sliding) events.push({ type: 'slide', surface: surface.id, t: s.t });
  s.sliding = sliding;

  // energy: how the bike behaves at this level
  const lim = energyLimit({ fuel: s.fuel, charge: s.charge }, s.bike, s.t, SPEED_GO);
  s.coughing = lim.coughing;

  // speed (braking and acceleration scale with grip and grade; verge drags)
  const top = Math.max(PUSH_SPEED, Math.min(topSpeed(surface, SPEED_GO) - Math.max(0, grade) * 0.25, lim.cap, s.learner ? LEARNER_TOP : Infinity));
  const onVerge = Math.abs(s.x) > ROAD_EDGE;
  let target = onVerge ? Math.min(6, targetSpeed(input.throttle, level, top)) : targetSpeed(input.throttle, level, top);
  if (lim.empty) target = Math.min(target, PUSH_SPEED);
  const braking = target < s.speed - 0.5;
  s.speed = easeSpeed(
    s.speed, target,
    A_ACCEL * grip * level.handling * gradeAccel(grade),
    Math.min(A_MAX * level.handling, A_BRAKE * grip * level.handling * gradeBrake(grade) + (onVerge ? 6 : 0)),
    dt,
  );
  const prevZ = s.z;
  s.z += s.speed * dt;

  // energy use, regeneration, refilling
  let e = consume({ fuel: s.fuel, charge: s.charge }, s.bike, s.speed, grade, dt);
  e = regenerate(e, s.bike, s.speed, grade, braking, dt);
  // fuel and battery-swap stations: stop, then the pump runs (or the battery is swapped) for SWAP_TIME seconds
  const canUse = station && station.kind !== 'police' && refill({ fuel: 0, charge: 0 }, s.bike, station.kind, 1).fuel + refill({ fuel: 0, charge: 0 }, s.bike, station.kind, 1).charge > 0;
  if (canUse && s.speed <= SWAP_SPEED && (s.swapT >= 0 || gauge(e, s.bike) < 0.98)) {
    if (s.swapT < 0) events.push({ type: 'swap_start', t: s.t });
    s.swapT = Math.max(0, s.swapT) + dt;
    const k = Math.min(1, dt / SWAP_TIME);
    e = { fuel: s.bike !== 'electric' && station!.kind !== 'charge' ? Math.min(1, e.fuel + k) : e.fuel, charge: e.charge };
    if (s.swapT >= SWAP_TIME) {
      e = refill(e, s.bike, station!.kind, 1000); // done: tank full, fresh battery
      s.swapT = -1;
      s.needsRefill = false;
      s.stats.refuels++;
      events.push({ type: 'refuel_done', t: s.t });
    }
  } else if (s.swapT >= 0) { s.swapT = -1; events.push({ type: 'swap_cancel', t: s.t }); }
  s.fuel = e.fuel;
  s.charge = e.charge;
  const g = gauge(e, s.bike);
  if (g < 0.9) s.needsRefill = true;
  if (g >= 0.4) s.lowWarned = [false, false];
  if (g < 0.25 && !s.lowWarned[0]) { s.lowWarned[0] = true; events.push({ type: 'energy_low', critical: false, t: s.t }); }
  if (g < 0.1 && !s.lowWarned[1]) { s.lowWarned[1] = true; events.push({ type: 'energy_low', critical: true, t: s.t }); }
  const nowEmpty = energyLimit({ fuel: s.fuel, charge: s.charge }, s.bike, s.t, SPEED_GO).empty;
  if (nowEmpty) {
    if (s.reserveLeft) {
      s.reserveLeft = false;
      if (s.bike === 'electric') s.charge = 0.25; else s.fuel = 0.25;
      events.push({ type: 'reserve', t: s.t });
    } else if (!lim.empty) {
      events.push({ type: 'energy_empty', t: s.t });
    }
  }

  // off-road crash
  if (Math.abs(s.x) > CRASH_EDGE && s.invuln <= 0) {
    const r = applyHit(s.lives, 1);
    s.lives = r.lives;
    s.invuln = r.invuln;
    s.hitCounts.offroad = (s.hitCounts.offroad ?? 0) + 1;
    s.x = Math.sign(s.x) * LANE_X[3];
    s.vx = 0;
    s.lane = laneOf(s.x);
    s.speed = 0; // thrown off the bike
    s.log.push({ t: s.t, z: s.z, kind: 'hit' });
    events.push({ type: 'hit', kind: 'offroad', lives: s.lives, t: s.t, crash: true });
  } else if (Math.abs(s.x) > CRASH_EDGE) {
    s.x = Math.sign(s.x) * CRASH_EDGE;
    s.vx = 0;
  }

  const rng = mulberry32(s.rng);
  // snatchers spawn behind the rider shortly before their ambush point (never inside a safe zone)
  level.ambushes.forEach((a, i) => {
    if (a.kind !== 'snatcher' || s.ambushSpawned[i] || s.z < a.at - 20 || inSafe) return;
    s.ambushSpawned[i] = true;
    const side = rng.next() < 0.5 ? -1 : 1;
    const h = newHazard(s, 'snatcher', s.x + side * 3, s.z - 55, 0, side);
    s.hazards.push(h);
    events.push({ type: 'snatcher_near', t: s.t });
  });
  // random traffic spawning
  while (s.nextGroupZ < s.z + SPAWN_AHEAD) {
    const group = planSpawn(rng, s.nextGroupZ, level, sectionAt(level, s.nextGroupZ).surface);
    s.nextGroupZ = group.z;
    const nearStation = level.stations.some((st) => group.z > st.at - 40 && group.z < st.at + st.length + 10);
    if (nearStation) continue;
    // now and then a queue: vehicles stopped nose to tail with brake lights on, stop-and-go
    const nearRule = level.zones.some((zn) => Math.abs(group.z - zn.at) < 80) || level.signals.some((sg) => Math.abs(group.z - sg.at) < 60) || level.checkpoints.some((cp) => Math.abs(group.z - cp) < 80);
    if (group.z > 180 && group.z < level.length - 120 && !nearRule && rng.next() < JAM_CHANCE) {
      const n = 3 + rngInt(rng, 0, 2);
      for (let i = 0; i < n; i++) {
        const k = JAM_KINDS[rngInt(rng, 0, JAM_KINDS.length - 1)]!;
        // the kerb lane queues; the overtaking lane stays open so the rider can pass on the right
        for (const lane of [0]) {
          const z = group.z + i * 9 + lane * 3;
          if (!spawnClear(k, LANE_X[lane]!, z, 0, s.hazards, specOf)) continue;
          const h = newHazard(s, k, LANE_X[lane]!, z);
          h.vz = 0; h.dir = 2; h.latch = true;
          s.hazards.push(h);
        }
      }
      s.nextGroupZ = group.z + n * 9 + 20;
      continue;
    }
    for (const item of group.items) {
      const k = item.kind;
      if (k === 'pedestrian' || k === 'animal') {
        const dir = rng.next() < 0.5 ? 1 : -1;
        const variant = k === 'animal' ? rngInt(rng, 0, 2) : 0;
        s.hazards.push(newHazard(s, k, -dir * 7.5, group.z, variant, dir));
      } else if (k === 'taxi') {
        // overtakes from behind; half of them cut into the player's lane
        // taxis use the two forward lanes only
        let lane = item.lane % 2;
        if (lane === s.lane) lane = 1 - lane;
        const variant = rng.next() < 0.5 ? 1 : 0;
        const tz = s.z - 70 - rng.next() * 20;
        if (spawnClear('taxi', LANE_X[lane]!, tz, KIND_SPEC.taxi.vz, s.hazards, specOf)) s.hazards.push(newHazard(s, 'taxi', LANE_X[lane]!, tz, variant));
      } else {
        // the two right-hand lanes carry oncoming traffic (Uganda drives on the left): vehicles there come toward the rider.
        // Vehicle kinds that only make sense in the rider's direction (police, wrong-way riders) move to the forward lanes.
        if (isVehicle({ kind: k } as Hazard) && isOncomingLane(item.lane) && !ONCOMING_KINDS.includes(k)) item.lane -= 2;
        const oncoming = isOncomingLane(item.lane) && ONCOMING_KINDS.includes(k);
        const vz = oncoming ? -Math.max(10, KIND_SPEC[k].vz) : KIND_SPEC[k].vz;
        if (!isVehicle({ kind: k } as Hazard) || spawnClear(k, LANE_X[item.lane]!, group.z, vz, s.hazards, specOf)) {
          const h = newHazard(s, k, LANE_X[item.lane]!, group.z);
          if (oncoming) { h.vz = vz; h.dir = -1; }
          s.hazards.push(h);
        }
      }
    }
  }
  // a roundabout fills with life as the rider nears it: people crossing the arms and slow vehicles circling (placed once, deterministic)
  level.zones.forEach((zn, i) => {
    if (zn.kind !== 'roundabout' || s.zoneCrowd[i] || s.z < zn.at - 85) return;
    s.zoneCrowd[i] = true;
    const mid = zn.at + zn.length * 0.5;
    for (const [dz, dir] of [[-10, 1], [12, -1]] as const) s.hazards.push(newHazard(s, 'pedestrian', -dir * 7.5, mid + dz, 0, dir));
    for (const [kind, lane, dz] of [['tractor', 0, 4]] as const) {
      const x = LANE_X[lane]!, z = mid + dz;
      if (!spawnClear(kind, x, z, 3, s.hazards, specOf)) continue;
      const h = newHazard(s, kind, x, z);
      h.vz = 3; // circling at walking pace, slower than any rider should arrive
      s.hazards.push(h);
    }
  });
  s.rng = rng.state();

  // hazards behave, move, then swept collisions and rule checks
  const snatchLimit = s.vest ? SNATCH_SECONDS_VEST : SNATCH_SECONDS;
  for (const h of s.hazards) {
    const startX = h.x, startZ = h.z;
    const prevRel = h.z - prevZ;
    const relNow = h.z - s.z;
    if ((h.kind === 'pedestrian' || h.kind === 'animal') && !h.walking && !h.done && relNow < WALK_TRIGGER) h.walking = true;
    if (h.walking && Math.abs(h.x) < 7.8) h.x += h.dir * (h.kind === 'animal' ? ANIMAL_WALK[h.variant] ?? 1.8 : PED_WALK) * dt;
    if (h.kind === 'roadblock' && !h.warned && !h.done && relNow > 0 && relNow < 120) {
      // warn once, early enough to change lane; every block of the same ambush counts as one warning
      for (const o of s.hazards) if (o.kind === 'roadblock' && Math.abs(o.z - h.z) < 20) o.warned = true;
      events.push({ type: 'roadblock_ahead', t: s.t });
    }
    if (h.dir === 2) {
      h.vz = Math.max(0, 2.4 * Math.sin(s.t * 0.45 + h.z * 0.01)); // stop-and-go, the whole queue together
      if (relNow > 0 && relNow < 90 && h.z > s.jamWarnedZ + 60) { s.jamWarnedZ = h.z + 60; events.push({ type: 'jam_ahead', t: s.t }); }
    }
    if (h.kind === 'matatu' && h.dir !== -1 && h.dir !== 2 && !h.latch && relNow < 55 && relNow > 0) {
      h.vz = Math.max(0, h.vz - 22 * dt);
      if (h.vz === 0) h.latch = true;
    }
    if (h.kind === 'taxi' && (h.variant & 1) === 1 && !h.latch && relNow > -28 && relNow < 10) {
      const d = s.x - h.x;
      if (Math.abs(d) < 0.15) h.latch = true;
      else {
        const nx = h.x + Math.sign(d) * Math.min(Math.abs(d), 4 * dt);
        if (!blockedAt(h, nx, s.hazards, specOf, 1)) h.x = nx;
      }
    }
    if (h.kind === 'snatcher') {
      if (h.done) {
        h.x += h.dir * 2.5 * dt; // peels away to its side
      } else if (inSafe) {
        flee(h);
        s.stats.remedies++;
        events.push({ type: 'remedy', how: 'safe', t: s.t });
      } else {
        const wantX = Math.max(-6, Math.min(6, s.x + h.dir * 2.7));
        h.x += Math.sign(wantX - h.x) * Math.min(Math.abs(wantX - h.x), 5 * dt);
        const aligned = Math.abs(wantX - h.x) < 0.4;
        if (!h.latch) {
          h.vz = relNow < -4 ? s.speed + 12 : s.speed;
          if (relNow > -4 && relNow < 4 && aligned) h.latch = true;
        } else {
          h.vz = s.speed;
          if (Math.abs(relNow) > 6) h.latch = false;
          h.timer += dt;
          if (h.timer >= snatchLimit) {
            rob(s, events, 'snatcher');
            flee(h);
          }
        }
      }
    }
    if (h.tail && h.dir !== -1 && h.dir !== 2) {
      const cruise = h.tailVz ?? KIND_SPEC[h.kind].vz;
      if (relNow > 0) h.tail = false; // passed
      else if (relNow < -12) h.vz = cruise; // dropped back: back to its own pace (it slows again if it catches up)
      else {
        // close behind: pull out into the other forward lane if it is free, then pass once it is fully across
        const other = LANE_X[laneOf(s.x) === 0 ? 1 : 0]!;
        if (Math.abs(h.x - other) < 0.05) h.vz = cruise;
        else if (!blockedAt(h, other, s.hazards, specOf, 4)) h.x += Math.sign(other - h.x) * Math.min(Math.abs(other - h.x), 2.5 * dt);
      }
    }
    if (h.wreck) h.vz = 0;
    h.z += h.vz * dt;
    if (h.kind === 'snatcher') keepOutOfVehicles(h, startX, startZ, s.hazards, specOf);
    const curRel = h.z - s.z;

    // rules
    if (SLOW_VEHICLES.includes(h.kind) && h.vz >= 0 && prevRel > 0 && curRel <= 0 && s.speed > h.vz + 4 && Math.abs(h.x - s.x) < 4.2 && s.x < h.x - 1) {
      violate(s, events, 'left_overtake');
    }
    if (h.kind === 'police' && prevRel > 0 && curRel <= 0 && !level.checkpoints.some((cp) => Math.abs(cp - h.z) < 1)) {
      if (s.speed > STOP_SPEED) violate(s, events, 'checkpoint');
      checkPapers(s, events);
    }

    const spec = KIND_SPEC[h.kind];
    if (h.wreck) {
      h.timer += dt; // wreck age: it is towed away after WRECK_LIFE seconds
      // a crashed vehicle / animal / barrier stays solid: the rider is stopped against it, never ridden through
      if (sweptHit(prevRel, curRel, spec.halfLen + 0.8, h.x, s.x, spec.radius + 0.4)) {
        s.z = prevRel > 0 || curRel > 0 ? Math.min(s.z, h.z - spec.halfLen - 1) : Math.max(s.z, h.z + spec.halfLen + 1);
        s.speed = 0;
        s.vx = 0;
      }
      continue;
    }
    if (h.done) continue;
    if (h.kind === 'snatcher') continue; // snatchers never collide; they grab
    // anything closing from behind sounds its horn first; until HORN_LEAD has passed it brakes instead of hitting
    const fromBehind = isVehicle(h) && curRel < 0 && h.vz > s.speed + 0.5;
    if (fromBehind && (h.honkAt ?? -1) < 0 && Math.abs(h.x - s.x) < spec.radius + 1.2 && (-curRel - spec.halfLen) / (h.vz - s.speed) < HORN_TTC) {
      h.honkAt = s.t;
      events.push({ type: 'horn', id: h.id, kind: h.kind, x: h.x, t: s.t });
    }
    if (!sweptHit(prevRel, curRel, spec.halfLen, h.x, s.x, spec.radius)) continue;
    // Nothing hits a rider from behind in the rider's own lanes: it stays back, at the rider's pace, and overtakes when it can.
    // Only a rider in the oncoming lanes can be hit from behind, and then only HORN_LEAD s after the horn.
    if (prevRel < 0 && isVehicle(h) && (!isOncomingLane(laneOf(s.x)) || (h.honkAt ?? -1) < 0 || s.t - h.honkAt! < HORN_LEAD)) {
      h.z = prevZ + prevRel; // it does not advance this step and slows to the rider's pace
      if (!h.tail) h.tailVz = h.vz;
      h.vz = Math.min(h.vz, s.speed);
      h.tail = true;
      continue;
    }
    h.done = true;
    h.walking = false; // a knocked person or animal stops where it fell
    if (CRASH_KINDS.includes(h.kind)) {
      // the thing that was hit stops dead and stays solid; the rider is stopped against it, not inside it
      h.wreck = true;
      h.vz = 0;
      s.z = prevRel > 0 ? Math.min(s.z, h.z - spec.halfLen - 1) : Math.max(s.z, h.z + spec.halfLen + 1);
    }
    if (h.kind === 'helmet') {
      s.lives = applyHelmet(s.lives);
      s.stats.helmets++;
      events.push({ type: 'helmet', lives: s.lives, t: s.t });
    } else if (s.invuln <= 0) {
      let dmg = h.kind === 'animal' && h.variant === 2 ? 2 : spec.damage;
      if (s.helmetCharges > 0) {
        s.helmetCharges--;
        dmg = Math.max(0, dmg - 1);
        events.push({ type: 'helmet_saved', t: s.t });
      }
      const r = applyHit(s.lives, dmg);
      s.lives = r.lives;
      s.invuln = r.invuln;
      s.hitCounts[h.kind] = (s.hitCounts[h.kind] ?? 0) + 1;
      // hitting a vehicle, an animal or a barrier throws the rider off: the ride restarts from a standstill
      const crash = CRASH_KINDS.includes(h.kind);
      if (crash) { s.speed = 0; s.vx = 0; }
      s.log.push({ t: s.t, z: s.z, kind: crash ? 'crash' : 'hit', ...(crash && s.insurance ? { insured: true } : {}) });
      events.push({ type: 'hit', kind: h.kind, lives: s.lives, t: s.t, crash });
    } else if (CRASH_KINDS.includes(h.kind)) {
      // still shielded from the last hit: no life or points lost, but the rider is thrown off all the same (never ride through a vehicle)
      s.hitCounts[h.kind] = (s.hitCounts[h.kind] ?? 0) + 1;
      s.speed = 0;
      s.vx = 0;
      events.push({ type: 'hit', kind: h.kind, lives: s.lives, t: s.t, crash: true });
    }
  }

  // roadblocks and decoys: slowing down near one arms a robbery; speeding away, a safe zone or SOS defuses it
  const trapNear = s.hazards.some((h) => (h.kind === 'roadblock' || h.kind === 'decoy') && !h.done && Math.abs(h.z - s.z) < TRAP_RANGE);
  if (s.ambush < 0) {
    if (trapNear && s.speed <= TRAP_SLOW && !inSafe) {
      s.ambush = 0;
      events.push({ type: 'ambush_warning', t: s.t });
    }
  } else {
    s.ambush += dt;
    if (inSafe) {
      s.ambush = -1;
      s.stats.remedies++;
      events.push({ type: 'remedy', how: 'safe', t: s.t });
    } else if (s.speed >= TRAP_ESCAPE) {
      s.ambush = -1;
      s.stats.remedies++;
      events.push({ type: 'remedy', how: 'escape', t: s.t });
    } else if (!trapNear) {
      s.ambush = -1;
    } else if (s.ambush >= (s.vest ? TRAP_SECONDS_VEST : TRAP_SECONDS)) {
      rob(s, events, 'trap');
      s.ambush = -1;
      for (const h of s.hazards) if ((h.kind === 'roadblock' || h.kind === 'decoy') && Math.abs(h.z - s.z) < 40) h.done = true;
    }
  }

  // remedies the rider triggers
  if (input.flash && s.flashCd <= 0) {
    s.flashCd = s.headlight ? 2.5 : 3.5;
    events.push({ type: 'flash', t: s.t });
    const reach = s.headlight ? 26 : 16;
    for (const h of s.hazards) {
      if (h.kind === 'snatcher' && !h.done && Math.abs(h.z - s.z) < reach) {
        flee(h);
        s.stats.remedies++;
        events.push({ type: 'remedy', how: 'flash', t: s.t });
      }
    }
  }
  if (input.sos && s.sosCd <= 0 && s.sos > 0) {
    s.sos--;
    s.sosCd = 6;
    events.push({ type: 'sos', left: s.sos, t: s.t });
    let used = false;
    for (const h of s.hazards) {
      if ((h.kind === 'snatcher' || h.kind === 'roadblock' || h.kind === 'decoy') && !h.done && Math.abs(h.z - s.z) < 90) {
        if (h.kind === 'snatcher') flee(h); else h.done = true;
        used = true;
      }
    }
    if (s.ambush >= 0) { s.ambush = -1; used = true; }
    if (used) {
      s.stats.remedies++;
      events.push({ type: 'remedy', how: 'sos', t: s.t });
    }
  }
  // riding against the traffic: a rule broken every ONCOMING_GRACE s, and the oncoming lane fills up while you are in it
  const myLane = laneOf(s.x);
  if (isOncomingLane(myLane) && s.speed > 2) {
    s.oncomingT = Math.max(0, s.oncomingT) + dt;
    if (s.oncomingT >= ONCOMING_GRACE) { s.oncomingT = 0; violate(s, events, 'oncoming'); }
    const ahead = s.hazards.some((h) => h.dir === -1 && isVehicle(h) && h.z - s.z > 20 && h.z - s.z < 140);
    if (!ahead && s.oncomingT > 0.8) {
      const k = ONCOMING_KINDS[Math.floor(s.t * 7) % ONCOMING_KINDS.length]!;
      const z = s.z + 120;
      const vz = -Math.max(10, KIND_SPEC[k].vz);
      if (spawnClear(k, LANE_X[myLane]!, z, vz, s.hazards, specOf)) { const h = newHazard(s, k, LANE_X[myLane]!, z); h.vz = vz; h.dir = -1; s.hazards.push(h); }
    }
  } else s.oncomingT = -1;
  gates(s, level, prevZ, dt, events);
  // speed humps: slow right down; too fast and the bike is thrown up, too fast by far and the rider is bounced off the seat
  for (const hz of humpsFor(level)) {
    if (!(prevZ < hz && s.z >= hz) || s.speed <= HUMP_SOFT) continue;
    const hard = s.speed > HUMP_HARD;
    s.speed *= hard ? 0.55 : 0.8;
    if (hard && s.invuln <= 0) {
      const r = applyHit(s.lives, 1);
      s.lives = r.lives;
      s.invuln = r.invuln;
      s.log.push({ t: s.t, z: s.z, kind: 'hump' });
    }
    events.push({ type: 'hump', hard, lives: s.lives, t: s.t });
  }
  separateTraffic(s.hazards, dt, specOf);
  s.hazards = s.hazards.filter((h) => h.z - s.z > -95 && !(h.wreck && h.timer >= WRECK_LIFE));

  // traffic signals
  for (const sig of level.signals) {
    if (prevZ < sig.at && s.z >= sig.at && isRed(s.t, sig.cycle, sig.red) && s.speed > STOP_SPEED) violate(s, events, 'redlight');
  }

  // zones
  const warnIdx = zoneWarningDue(s.z, level, s.zoneWarned);
  if (warnIdx >= 0) {
    s.zoneWarned[warnIdx] = true;
    events.push({ type: 'zone_warning', zone: warnIdx, t: s.t });
  }
  const zone = zoneAt(s.z, level);
  const d = drainStep(s.zoneTimer, s.speed, zone !== null, dt, zone?.limit ?? 15);
  s.zoneTimer = d.timer;
  for (let i = 0; i < d.drained && s.lives > 0; i++) {
    s.lives = clampLives(s.lives - 1);
    const rule: RuleId = zone?.kind === 'school' ? 'school_speeding' : zone?.kind === 'zebra' ? 'zebra_speeding' : zone?.kind === 'roundabout' ? 'roundabout_speeding' : 'speeding';
    s.violations[rule] = (s.violations[rule] ?? 0) + 1;
    s.log.push({ t: s.t, z: s.z, kind: rule });
    events.push({ type: 'zone_speeding', lives: s.lives, rule, t: s.t });
  }

  // terminal states
  if (s.lives <= 0) {
    s.phase = 'over';
    events.push({ type: 'over', t: s.t });
  } else if (s.z >= level.length) {
    s.phase = 'win';
    events.push({ type: 'win', lives: s.lives, t: s.t });
  }
  return { state: s, events };
}

/** FNV-1a hash of the JSON state, for determinism checks. */
export function stateHash(s: State): number {
  const str = JSON.stringify(s);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Runs an input log headlessly; used by tests, replays and the sim script. */
export function run(seed: number, level: Level, inputs: readonly Input[], dt = FIXED_DT, loadout: Loadout = DEFAULT_LOADOUT) {
  let state = init(seed, level, loadout);
  const events: SimEvent[] = [];
  for (const input of inputs) {
    const r = step(state, input, dt, level);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

export { zoneIndexAt };

