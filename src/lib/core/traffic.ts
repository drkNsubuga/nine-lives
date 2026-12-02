import type { SpawnKind } from './levels';
import type { Hazard } from './sim';

/**
 * Traffic never hits traffic. Only the rider can crash into a vehicle.
 * The rules are pure and deterministic (no randomness):
 *  - same direction: a follower is held a gap behind the vehicle ahead (it never passes through it);
 *  - taxis that catch a slower vehicle change lane (to the right first) when the lane beside them is free;
 *  - wrong-way vehicles steer into a free lane before they reach oncoming traffic, and stop if none is free;
 *  - lane changes and new spawns are refused when they would overlap another vehicle.
 */
export interface Body { halfLen: number; radius: number }
export type SpecOf = (kind: SpawnKind) => Body;

export const VEHICLE_KINDS: readonly SpawnKind[] = ['overloaded', 'wrongway', 'matatu', 'bus', 'truck', 'tractor', 'taxi', 'police'];
/** Lane centres, repeated here so this file stays free of spawn imports. Right-hand side is +x. */
const LANES = [-4.5, -1.5, 1.5, 4.5] as const;
/** Forward lanes (x < 0): taxis change lanes only within the rider's side of the road. */
const FWD_LANES = [-4.5, -1.5] as const;
const VERGE = [-6.2, 6.2] as const;
/** Bodies are a little narrower than their hit circles for traffic-to-traffic tests (lanes are 3 apart). */
const LAT = 0.9;
const GAP = 0.8;
const LANE_CHANGE_SPEED = 3.5;
const DODGE_SPEED = 6;

export const isVehicle = (h: Hazard): boolean => (VEHICLE_KINDS as readonly string[]).includes(h.kind);
const dirOf = (h: Hazard): 1 | -1 => (h.kind === 'wrongway' || h.dir === -1 || h.vz < 0 ? -1 : 1);

const sideBySide = (a: Hazard, ax: number, b: Hazard, spec: SpecOf): boolean => Math.abs(ax - b.x) < LAT * (spec(a.kind).radius + spec(b.kind).radius);

/** Would this vehicle overlap (or be about to overlap) another one if it stood at lateral position x? */
export function blockedAt(h: Hazard, x: number, all: readonly Hazard[], spec: SpecOf, pad = 2.5): boolean {
  const bh = spec(h.kind);
  for (const v of all) {
    if (v === h || !isVehicle(v)) continue;
    if (!sideBySide(h, x, v, spec)) continue;
    const reach = bh.halfLen + spec(v.kind).halfLen + pad + Math.abs(h.vz - v.vz) * 0.5;
    if (Math.abs(h.z - v.z) < reach) return true;
  }
  return false;
}

/** True when a new vehicle can appear here without touching anything. */
export function spawnClear(kind: SpawnKind, x: number, z: number, vz: number, all: readonly Hazard[], spec: SpecOf): boolean {
  const probe = { kind, x, z, vz } as Hazard;
  return !blockedAt(probe, x, all, spec, 4);
}

function moveX(h: Hazard, to: number, maxStep: number, all: readonly Hazard[], spec: SpecOf): void {
  const nx = h.x + Math.sign(to - h.x) * Math.min(Math.abs(to - h.x), maxStep);
  if (nx !== h.x && !blockedAt(h, nx, all, spec, 1)) h.x = nx;
}

/**
 * A body that is not a traffic vehicle (the snatcher's bike) is solid against vehicles and wrecks too:
 * it keeps the side of a vehicle it was on, and an overlapping sideways move is undone.
 */
export function keepOutOfVehicles(h: Hazard, prevX: number, prevZ: number, all: readonly Hazard[], spec: SpecOf): void {
  const me = spec(h.kind);
  for (const v of all) {
    if (v === h || !isVehicle(v)) continue;
    const sv = spec(v.kind);
    const sumZ = me.halfLen + sv.halfLen + 0.3;
    if (Math.abs(h.x - v.x) >= me.radius + sv.radius - 0.4 || Math.abs(h.z - v.z) >= sumZ) continue;
    if (Math.abs(prevX - v.x) >= me.radius + sv.radius - 0.4) { h.x = prevX; continue; } // slid into its side
    h.z = prevZ <= v.z ? v.z - sumZ : v.z + sumZ;
    if (h.vz > v.vz && prevZ <= v.z) h.vz = v.vz;
  }
}

/** Call once per step after every hazard has moved. Mutates the hazards. */
export function separateTraffic(hazards: readonly Hazard[], dt: number, spec: SpecOf): void {
  const veh = hazards.filter(isVehicle);
  if (veh.length < 2) return;
  const fwd = veh.filter((v) => dirOf(v) === 1).sort((a, b) => b.z - a.z);
  const back = veh.filter((v) => dirOf(v) === -1).sort((a, b) => a.z - b.z);

  // wrong-way vehicles dodge oncoming traffic early
  for (const w of back) {
    const hw = spec(w.kind).halfLen;
    const threatened = (x: number): boolean => fwd.some((v) => sideBySide(w, x, v, spec) && w.z - v.z > -(hw + spec(v.kind).halfLen) && w.z - v.z < 30 + (v.vz - w.vz) * 1.6);
    if (!threatened(w.x)) continue;
    const options = [...LANES, ...VERGE].filter((x) => !threatened(x)).sort((a, b) => Math.abs(a - w.x) - Math.abs(b - w.x));
    const pick = options[0];
    const before = w.x;
    if (pick !== undefined) moveX(w, pick, DODGE_SPEED * dt, hazards, spec);
    if (w.x === before && fwd.some((v) => sideBySide(w, w.x, v, spec) && w.z - v.z > -(hw + spec(v.kind).halfLen) && w.z - v.z < 14)) w.vz = 0; // nowhere to go: stop
  }

  // taxis stuck behind a slower vehicle pull out to the right (then the left)
  for (const t of fwd) {
    if (t.kind !== 'taxi' || ((t.variant & 1) === 1 && !t.latch)) continue;
    const ht = spec(t.kind).halfLen;
    const lead = fwd.find((v) => v !== t && v.z > t.z && sideBySide(t, t.x, v, spec) && v.z - t.z - ht - spec(v.kind).halfLen < 14 && v.vz < t.vz - 1);
    if (!lead) continue;
    const here = FWD_LANES.reduce((best, x) => (Math.abs(x - t.x) < Math.abs(best - t.x) ? x : best), FWD_LANES[1]);
    const i = FWD_LANES.indexOf(here);
    for (const j of [i + 1, i - 1]) {
      const x = FWD_LANES[j];
      if (x !== undefined && !blockedAt(t, x, hazards, spec, 6)) { moveX(t, x, LANE_CHANGE_SPEED * dt, hazards, spec); break; }
    }
  }

  // hold followers a gap behind their leader, in each direction
  for (let i = 1; i < fwd.length; i++) {
    const a = fwd[i]!;
    for (let j = 0; j < i; j++) {
      const b = fwd[j]!;
      if (!sideBySide(a, a.x, b, spec)) continue;
      const lim = b.z - (spec(a.kind).halfLen + spec(b.kind).halfLen + GAP);
      if (a.z > lim) a.z = lim;
    }
  }
  for (let i = 1; i < back.length; i++) {
    const a = back[i]!;
    for (let j = 0; j < i; j++) {
      const b = back[j]!;
      if (!sideBySide(a, a.x, b, spec)) continue;
      const lim = b.z + (spec(a.kind).halfLen + spec(b.kind).halfLen + GAP);
      if (a.z < lim) a.z = lim;
    }
  }

  // last resort, after every other rule: oncoming vehicles that would pass through each other stop at the contact point.
  // A parked one (police checkpoint, stopped matatu) never moves; the other one is held back instead.
  for (const w of back) {
    for (const v of fwd) {
      if (!sideBySide(w, w.x, v, spec)) continue;
      const sum = spec(w.kind).halfLen + spec(v.kind).halfLen + GAP;
      if (Math.abs(w.z - v.z) >= sum) continue;
      const sg = w.z >= v.z ? 1 : -1; // keep their order: never teleport one through the other
      if (v.vz === 0) { w.z = v.z + sg * sum; w.vz = 0; continue; }
      if (w.vz === 0) { v.z = w.z - sg * sum; continue; }
      const mid = (w.z + v.z) / 2;
      v.z = mid - sg * sum / 2;
      w.z = mid + sg * sum / 2;
    }
  }
}