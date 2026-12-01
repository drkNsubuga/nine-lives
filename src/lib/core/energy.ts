export type BikeType = 'fuel' | 'electric' | 'hybrid';
export type StationKindLite = 'fuel' | 'charge' | 'both' | 'police';

export interface Energy {
  /** Petrol, 0..1. Unused by electric bikes. */
  fuel: number;
  /** Battery, 0..1. Unused by fuel bikes. */
  charge: number;
}

export interface BikeSpec {
  id: BikeType;
  name: string;
  blurb: string;
  /** What running low feels like, for the garage screen and voice lines. */
  lowNote: string;
}

export const BIKES: Record<BikeType, BikeSpec> = {
  fuel: { id: 'fuel', name: 'Petrol boda', blurb: 'Long range. Refuel at any fuel station.', lowNote: 'The engine coughs and loses power in pulses, then stalls.' },
  electric: { id: 'electric', name: 'Electric boda', blurb: 'Quiet and cheap. Shorter range. Regains charge when braking and on descents.', lowNote: 'Power is limited in limp mode, then the motor cuts out silently.' },
  hybrid: { id: 'hybrid', name: 'Hybrid boda', blurb: 'Battery first, then petrol. The longest range and the gentlest fade.', lowNote: 'Switches to petrol when the battery is flat; the engine coughs only softly.' },
};

export const BIKE_TYPES: readonly BikeType[] = ['fuel', 'electric', 'hybrid'];

const FUEL_RATE = 0.0125;
const CHARGE_RATE = 0.017;
export const LOW_LEVEL = 0.25;
export const CRITICAL_LEVEL = 0.1;
export const PUSH_SPEED = 3;

export function initEnergy(bike: BikeType): Energy {
  return { fuel: bike === 'electric' ? 0 : 1, charge: bike === 'fuel' ? 0 : 1 };
}

/** Load factor: faster and uphill costs more, coasting downhill costs less. Always >= 0.25. */
export function load(speed: number, grade: number): number {
  const v = Math.min(1, Math.max(0, speed) / 30);
  return Math.max(0.25, 0.55 + 0.45 * v * v + 0.06 * Math.max(0, grade) - 0.03 * Math.max(0, -grade));
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Energy after `dt` seconds of riding. Never increases (see `regenerate`). */
export function consume(e: Energy, bike: BikeType, speed: number, grade: number, dt: number): Energy {
  const l = load(speed, grade);
  if (bike === 'fuel') return { ...e, fuel: clamp01(e.fuel - FUEL_RATE * l * dt) };
  if (bike === 'electric') return { ...e, charge: clamp01(e.charge - CHARGE_RATE * l * dt) };
  // hybrid: battery first (it drains fast), then petrol
  if (e.charge > 0) return { ...e, charge: clamp01(e.charge - CHARGE_RATE * 1.9 * l * dt) };
  return { ...e, fuel: clamp01(e.fuel - FUEL_RATE * l * dt) };
}

/** Charge recovered while braking or descending (electric and hybrid only). Never more than the battery holds. */
export function regenerate(e: Energy, bike: BikeType, speed: number, grade: number, braking: boolean, dt: number): Energy {
  if (bike === 'fuel') return e;
  const scale = bike === 'electric' ? 1 : 0.5;
  let gain = 0;
  if (braking) gain += 0.02 * (Math.min(30, speed) / 30);
  if (grade < -2) gain += 0.006 * Math.min(2, -grade / 5);
  return { ...e, charge: clamp01(e.charge + gain * scale * dt) };
}

/** Refill while stopped in a station. Returns the new energy. */
export function refill(e: Energy, bike: BikeType, station: StationKindLite, dt: number): Energy {
  let { fuel, charge } = e;
  if ((station === 'fuel' || station === 'both') && bike !== 'electric') fuel = clamp01(fuel + 0.33 * dt);
  if ((station === 'charge' || station === 'both') && bike !== 'fuel') charge = clamp01(charge + 0.12 * dt);
  return { fuel, charge };
}

/** The level the rider sees on the gauge and that drives the low-energy behaviour. */
export function gauge(e: Energy, bike: BikeType): number {
  if (bike === 'fuel') return e.fuel;
  if (bike === 'electric') return e.charge;
  return e.charge * 0.35 + e.fuel * 0.65;
}

export interface Limit {
  /** Top speed allowed right now (units/s). */
  cap: number;
  /** True during a petrol-engine cough. */
  coughing: boolean;
  /** True when there is nothing left and the rider must push. */
  empty: boolean;
  /** True below the warning level. */
  low: boolean;
}

/** How the bike behaves at this energy level. Deterministic in sim time `t`. */
export function limit(e: Energy, bike: BikeType, t: number, top = 30): Limit {
  const cough = (lvl: number, soft: number): boolean => lvl < 0.15 && lvl > 0 && (t * 3) % 1 < (1 - lvl / 0.15) * 0.6 * soft;
  if (bike === 'electric') {
    const c = e.charge;
    if (c <= 0) return { cap: PUSH_SPEED, coughing: false, empty: true, low: true };
    if (c < 0.2) return { cap: Math.min(top, 14 + (c / 0.2) * (top - 14)), coughing: false, empty: false, low: true };
    return { cap: top, coughing: false, empty: false, low: c < LOW_LEVEL };
  }
  if (bike === 'hybrid' && e.charge > 0) return { cap: top, coughing: false, empty: false, low: e.charge < 0.1 && e.fuel < LOW_LEVEL };
  const f = e.fuel;
  const soft = bike === 'hybrid' ? 0.7 : 1;
  if (f <= 0) return { cap: PUSH_SPEED, coughing: false, empty: true, low: true };
  const coughing = cough(f, soft);
  return { cap: coughing ? top * 0.3 : top, coughing, empty: false, low: f < LOW_LEVEL };
}
