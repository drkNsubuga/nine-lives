import { sweptHit } from './collision';
import { DEFAULT_LEVEL, type Level, type SpawnKind } from './levels';
import { applyHelmet, applyHit, clampLives, tickInvuln } from './lives';
import { mulberry32 } from './rng';
import { LANE_X, planSpawn } from './spawn';
import { drainStep, zoneIndexAt, zoneWarningDue } from './zones';

export const FIXED_DT = 1 / 60;
export const SPEED_GO = 30;
export const SPEED_SLOW = 8;
export const A_MAX = 24;
export const LANE_SPEED = 20;
export const SPAWN_AHEAD = 140;
export const WALK_TRIGGER = 45;
export const WALK_SPEED = 2.2;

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
  /** Pedestrian lateral direction (+1 / -1), 0 otherwise. */
  dir: number;
  walking: boolean;
  /** Already collided or collected; renderers may fade it. */
  done: boolean;
}

export type Phase = 'playing' | 'win' | 'over';

export interface State {
  seed: number;
  levelId: number;
  rng: number;
  t: number;
  phase: Phase;
  z: number;
  x: number;
  lane: number;
  speed: number;
  lives: number;
  invuln: number;
  hazards: Hazard[];
  nextHazardId: number;
  nextGroupZ: number;
  zoneWarned: boolean[];
  zoneTimer: number;
  hitCounts: Record<string, number>;
}

export type SimEvent =
  | { type: 'hit'; kind: SpawnKind; lives: number; t: number }
  | { type: 'helmet'; lives: number; t: number }
  | { type: 'zone_warning'; zone: number; t: number }
  | { type: 'zone_speeding'; lives: number; t: number }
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
};

export function init(seed: number, level: Level = DEFAULT_LEVEL): State {
  return {
    seed,
    levelId: level.id,
    rng: seed >>> 0,
    t: 0,
    phase: 'playing',
    z: 0,
    x: LANE_X[1],
    lane: 1,
    speed: 0,
    lives: 9,
    invuln: 0,
    hazards: [],
    nextHazardId: 1,
    nextGroupZ: 60,
    zoneWarned: level.zones.map(() => false),
    zoneTimer: 0,
    hitCounts: {},
  };
}

function cloneState(s: State): State {
  return { ...s, hazards: s.hazards.map((h) => ({ ...h })), zoneWarned: [...s.zoneWarned], hitCounts: { ...s.hitCounts } };
}

export function targetSpeed(throttle: Throttle, level: Level): number {
  return throttle === 'go' ? SPEED_GO : throttle === 'slow' ? SPEED_SLOW : level.cruise;
}

function easeSpeed(speed: number, target: number, accel: number, dt: number): number {
  const maxDelta = accel * dt;
  const d = target - speed;
  const next = Math.abs(d) <= maxDelta ? target : speed + Math.sign(d) * maxDelta;
  return Math.max(0, Math.min(SPEED_GO, next));
}

/** Pure fixed-step update. `dt` may exceed 1/60 (swept collisions keep it safe). */
export function step(prev: State, input: Input, dt: number, level: Level = DEFAULT_LEVEL): { state: State; events: SimEvent[] } {
  const s = cloneState(prev);
  const events: SimEvent[] = [];

  if (s.phase !== 'playing') {
    s.speed = easeSpeed(s.speed, 0, A_MAX * level.handling, dt);
    return { state: s, events };
  }

  s.t += dt;
  s.invuln = tickInvuln(s.invuln, dt);

  // lane (clamped) and lateral easing
  if (input.lane !== 0) s.lane = Math.max(0, Math.min(2, s.lane + input.lane));
  const tx = LANE_X[s.lane]!;
  const dx = tx - s.x;
  const maxDx = LANE_SPEED * dt;
  s.x = Math.abs(dx) <= maxDx ? tx : s.x + Math.sign(dx) * maxDx;

  // speed
  s.speed = easeSpeed(s.speed, targetSpeed(input.throttle, level), A_MAX * level.handling, dt);
  const prevZ = s.z;
  s.z += s.speed * dt;

  const rng = mulberry32(s.rng);
  // spawning
  while (s.nextGroupZ < s.z + SPAWN_AHEAD) {
    const group = planSpawn(rng, s.nextGroupZ, level);
    s.nextGroupZ = group.z;
    for (const item of group.items) {
      const spec = KIND_SPEC[item.kind];
      const ped = item.kind === 'pedestrian';
      const dir = ped ? (rng.next() < 0.5 ? 1 : -1) : 0;
      s.hazards.push({
        id: s.nextHazardId++,
        kind: item.kind,
        x: ped ? -dir * 5 : LANE_X[item.lane]!,
        z: group.z,
        vz: spec.vz,
        dir,
        walking: false,
        done: false,
      });
    }
  }
  s.rng = rng.state();

  // hazards move, then swept collisions
  for (const h of s.hazards) {
    const prevRel = h.z - prevZ;
    if (h.kind === 'pedestrian' && !h.walking && h.z - s.z < WALK_TRIGGER) h.walking = true;
    if (h.walking && Math.abs(h.x) < 5.5) h.x += h.dir * WALK_SPEED * dt;
    h.z += h.vz * dt;
    if (h.done) continue;
    const spec = KIND_SPEC[h.kind];
    const curRel = h.z - s.z;
    if (!sweptHit(prevRel, curRel, spec.halfLen, h.x, s.x, spec.radius)) continue;
    h.done = true;
    if (h.kind === 'helmet') {
      s.lives = applyHelmet(s.lives);
      events.push({ type: 'helmet', lives: s.lives, t: s.t });
    } else if (s.invuln <= 0) {
      const r = applyHit(s.lives, spec.damage);
      s.lives = r.lives;
      s.invuln = r.invuln;
      s.hitCounts[h.kind] = (s.hitCounts[h.kind] ?? 0) + 1;
      events.push({ type: 'hit', kind: h.kind, lives: s.lives, t: s.t });
    }
  }
  s.hazards = s.hazards.filter((h) => h.z - s.z > -30);

  // zones
  const warnIdx = zoneWarningDue(s.z, level, s.zoneWarned);
  if (warnIdx >= 0) {
    s.zoneWarned[warnIdx] = true;
    events.push({ type: 'zone_warning', zone: warnIdx, t: s.t });
  }
  const inZone = zoneIndexAt(s.z, level) >= 0;
  const d = drainStep(s.zoneTimer, s.speed, inZone, dt, level.zoneLimit);
  s.zoneTimer = d.timer;
  for (let i = 0; i < d.drained && s.lives > 0; i++) {
    s.lives = clampLives(s.lives - 1);
    events.push({ type: 'zone_speeding', lives: s.lives, t: s.t });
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
