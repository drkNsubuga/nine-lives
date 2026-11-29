import { sweptHit } from './collision';
import { DEFAULT_LEVEL, type Level, type SpawnKind, type SurfaceId } from './levels';
import { applyHelmet, applyHit, clampLives, tickInvuln } from './lives';
import { mulberry32, rngInt } from './rng';
import { LANE_X, SLOW_VEHICLES, planSpawn } from './spawn';
import { A_BRAKE, G_LAT, bendDrift, sectionAt, surfaceAt, topSpeed } from './surface';
import { drainStep, isRed, zoneAt, zoneIndexAt, zoneWarningDue } from './zones';

export const FIXED_DT = 1 / 60;
export const SPEED_GO = 30;
export const SPEED_SLOW = 8;
/** Max speed change per second (acceleration at grip 1). */
export const A_MAX = 24;
export const A_ACCEL = 14;
export const SPAWN_AHEAD = 140;
export const WALK_TRIGGER = 45;
export const ROAD_EDGE = 4.5;
export const CRASH_EDGE = 5.3;
export const STOP_SPEED = 10;
const OMEGA = 28;
const DRIFT_SCALE = 45;
const LATERAL_SUBSTEP = 1 / 120;

export type Throttle = 'go' | 'slow' | 'none';
export interface Input {
  /** One-shot lane change request: -1 left, +1 right, 0 none. */
  lane: -1 | 0 | 1;
  throttle: Throttle;
}
export const NO_INPUT: Input = { lane: 0, throttle: 'none' };

export interface Hazard {
  id: number;
  kind: SpawnKind;
  x: number;
  z: number;
  /** Absolute velocity along the road. */
  vz: number;
  /** Crossing direction (+1 / -1) for pedestrians and animals, else 0. */
  dir: number;
  walking: boolean;
  /** Already collided or collected; renderers may fade it. */
  done: boolean;
  /** Animal: 0 dog, 1 goat, 2 cow. Taxi: bit 0 = cuts in. */
  variant: number;
  /** Behaviour latch: matatu stopped / taxi cut in done. */
  latch: boolean;
}

export type Phase = 'playing' | 'win' | 'over';
export type HitKind = SpawnKind | 'offroad';
export type RuleId = 'redlight' | 'checkpoint' | 'left_overtake' | 'speeding' | 'school_speeding' | 'zebra_speeding';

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
  sectionWarned: boolean[];
  signalWarned: boolean[];
  zoneTimer: number;
  sliding: boolean;
  hitCounts: Record<string, number>;
  violations: Record<string, number>;
}

export type SimEvent =
  | { type: 'hit'; kind: HitKind; lives: number; t: number }
  | { type: 'helmet'; lives: number; t: number }
  | { type: 'zone_warning'; zone: number; t: number }
  | { type: 'zone_speeding'; lives: number; rule: RuleId; t: number }
  | { type: 'violation'; rule: RuleId; lives: number; t: number }
  | { type: 'surface_warning'; surface: SurfaceId; t: number }
  | { type: 'signal_warning'; red: boolean; t: number }
  | { type: 'slide'; surface: SurfaceId; t: number }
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
};
/** Crossing speed (units/s) per animal variant: dog, goat, cow. */
const ANIMAL_WALK = [3.2, 1.8, 1.0] as const;
const PED_WALK = 2.2;

function newHazard(s: State, kind: SpawnKind, x: number, z: number, variant = 0, dir = 0): Hazard {
  return { id: s.nextHazardId++, kind, x, z, vz: KIND_SPEC[kind].vz, dir, walking: false, done: false, variant, latch: false };
}

export function init(seed: number, level: Level = DEFAULT_LEVEL): State {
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
    sectionWarned: level.sections.map((_, i) => i === 0),
    signalWarned: level.signals.map(() => false),
    zoneTimer: 0,
    sliding: false,
    hitCounts: {},
    violations: {},
  };
  for (const cp of level.checkpoints) s.hazards.push(newHazard(s, 'police', LANE_X[0], cp));
  return s;
}

function cloneState(s: State): State {
  return {
    ...s,
    hazards: s.hazards.map((h) => ({ ...h })),
    zoneWarned: [...s.zoneWarned],
    sectionWarned: [...s.sectionWarned],
    signalWarned: [...s.signalWarned],
    hitCounts: { ...s.hitCounts },
    violations: { ...s.violations },
  };
}

export function targetSpeed(throttle: Throttle, level: Level, surfaceTop = SPEED_GO): number {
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
  events.push({ type: 'violation', rule, lives: s.lives, t: s.t });
}

function laneOf(x: number): number {
  return x < -1.5 ? 0 : x > 1.5 ? 2 : 1;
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

  const section = sectionAt(level, s.z);
  const surface = surfaceAt(level, s.z);
  const grip = surface.grip;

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
  if (input.lane !== 0) s.lane = Math.max(0, Math.min(2, s.lane + input.lane));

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
    s.x += s.vx * h;
    remaining -= h;
  }
  if (Math.abs(s.x - tx) < 0.002 && Math.abs(s.vx) < 0.02 && drift === 0) { s.x = tx; s.vx = 0; }
  const sliding = tr < 0.7;
  if (sliding && !s.sliding) events.push({ type: 'slide', surface: surface.id, t: s.t });
  s.sliding = sliding;

  // speed (braking and acceleration scale with grip; verge drags)
  const top = topSpeed(surface, SPEED_GO);
  const onVerge = Math.abs(s.x) > ROAD_EDGE;
  const target = onVerge ? Math.min(6, targetSpeed(input.throttle, level, top)) : targetSpeed(input.throttle, level, top);
  s.speed = easeSpeed(s.speed, target, A_ACCEL * grip * level.handling, Math.min(A_MAX * level.handling, A_BRAKE * grip * level.handling + (onVerge ? 6 : 0)), dt);
  const prevZ = s.z;
  s.z += s.speed * dt;

  // off-road crash
  if (Math.abs(s.x) > CRASH_EDGE && s.invuln <= 0) {
    const r = applyHit(s.lives, 1);
    s.lives = r.lives;
    s.invuln = r.invuln;
    s.hitCounts.offroad = (s.hitCounts.offroad ?? 0) + 1;
    s.x = Math.sign(s.x) * 3.6;
    s.vx = 0;
    s.lane = laneOf(s.x);
    s.speed *= 0.6;
    events.push({ type: 'hit', kind: 'offroad', lives: s.lives, t: s.t });
  } else if (Math.abs(s.x) > CRASH_EDGE) {
    s.x = Math.sign(s.x) * CRASH_EDGE;
    s.vx = 0;
  }

  const rng = mulberry32(s.rng);
  // spawning
  while (s.nextGroupZ < s.z + SPAWN_AHEAD) {
    const group = planSpawn(rng, s.nextGroupZ, level, sectionAt(level, s.nextGroupZ).surface);
    s.nextGroupZ = group.z;
    for (const item of group.items) {
      const k = item.kind;
      if (k === 'pedestrian' || k === 'animal') {
        const dir = rng.next() < 0.5 ? 1 : -1;
        const variant = k === 'animal' ? rngInt(rng, 0, 2) : 0;
        s.hazards.push(newHazard(s, k, -dir * 5, group.z, variant, dir));
      } else if (k === 'taxi') {
        // overtakes from behind; half of them cut into the player's lane
        let lane = item.lane;
        if (lane === s.lane) lane = (lane + 1 + rngInt(rng, 0, 1)) % 3;
        const variant = rng.next() < 0.5 ? 1 : 0;
        s.hazards.push(newHazard(s, 'taxi', LANE_X[lane]!, s.z - 70 - rng.next() * 20, variant));
      } else {
        s.hazards.push(newHazard(s, k, LANE_X[item.lane]!, group.z));
      }
    }
  }
  s.rng = rng.state();

  // hazards behave, move, then swept collisions and rule checks
  for (const h of s.hazards) {
    const prevRel = h.z - prevZ;
    const relNow = h.z - s.z;
    if ((h.kind === 'pedestrian' || h.kind === 'animal') && !h.walking && relNow < WALK_TRIGGER) h.walking = true;
    if (h.walking && Math.abs(h.x) < 5.5) h.x += h.dir * (h.kind === 'animal' ? ANIMAL_WALK[h.variant] ?? 1.8 : PED_WALK) * dt;
    if (h.kind === 'matatu' && !h.latch && relNow < 55 && relNow > 0) {
      h.vz = Math.max(0, h.vz - 22 * dt);
      if (h.vz === 0) h.latch = true;
    }
    if (h.kind === 'taxi' && (h.variant & 1) === 1 && !h.latch && relNow > -28 && relNow < 10) {
      const d = s.x - h.x;
      if (Math.abs(d) < 0.15) h.latch = true;
      else h.x += Math.sign(d) * Math.min(Math.abs(d), 4 * dt);
    }
    h.z += h.vz * dt;
    const curRel = h.z - s.z;

    // rules
    if (SLOW_VEHICLES.includes(h.kind) && prevRel > 0 && curRel <= 0 && s.speed > h.vz + 4 && Math.abs(h.x - s.x) < 4.2 && s.x < h.x - 1) {
      violate(s, events, 'left_overtake');
    }
    if (h.kind === 'police' && prevRel > 0 && curRel <= 0 && s.speed > STOP_SPEED) violate(s, events, 'checkpoint');

    if (h.done) continue;
    const spec = KIND_SPEC[h.kind];
    if (!sweptHit(prevRel, curRel, spec.halfLen, h.x, s.x, spec.radius)) continue;
    h.done = true;
    if (h.kind === 'helmet') {
      s.lives = applyHelmet(s.lives);
      events.push({ type: 'helmet', lives: s.lives, t: s.t });
    } else if (s.invuln <= 0) {
      const dmg = h.kind === 'animal' && h.variant === 2 ? 2 : spec.damage;
      const r = applyHit(s.lives, dmg);
      s.lives = r.lives;
      s.invuln = r.invuln;
      s.hitCounts[h.kind] = (s.hitCounts[h.kind] ?? 0) + 1;
      events.push({ type: 'hit', kind: h.kind, lives: s.lives, t: s.t });
    }
  }
  s.hazards = s.hazards.filter((h) => h.z - s.z > -95);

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
    const rule: RuleId = zone?.kind === 'school' ? 'school_speeding' : zone?.kind === 'zebra' ? 'zebra_speeding' : 'speeding';
    s.violations[rule] = (s.violations[rule] ?? 0) + 1;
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
export function run(seed: number, level: Level, inputs: readonly Input[], dt = FIXED_DT) {
  let state = init(seed, level);
  const events: SimEvent[] = [];
  for (const input of inputs) {
    const r = step(state, input, dt, level);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

export { zoneIndexAt };
