import type { Level, Section, SurfaceId } from './levels';

export interface Surface {
  id: SurfaceId;
  name: string;
  /** Friction coefficient 0..1 (tarmac = 1). */
  grip: number;
  /** Extra drag (lowers top speed). */
  rolling: number;
  dust: boolean;
  splash: boolean;
  /** Short warning whisper. */
  warning: string;
}

export const SURFACES: Record<SurfaceId, Surface> = {
  tarmac: { id: 'tarmac', name: 'Tarmac', grip: 1, rolling: 0, dust: false, splash: false, warning: 'Smooth tarmac. Do not be fooled by it.' },
  wet: { id: 'wet', name: 'Wet tarmac', grip: 0.62, rolling: 0.2, dust: false, splash: true, warning: 'Wet road. Brake early. It slides.' },
  murram: { id: 'murram', name: 'Murram', grip: 0.72, rolling: 0.6, dust: true, splash: false, warning: 'Murram. Dust hides the road.' },
  mud: { id: 'mud', name: 'Mud', grip: 0.36, rolling: 1.4, dust: false, splash: true, warning: 'Mud ahead. Slow down before the bend.' },
  gravel: { id: 'gravel', name: 'Gravel', grip: 0.55, rolling: 0.5, dust: true, splash: false, warning: 'Loose gravel. Keep upright.' },
  potholed: { id: 'potholed', name: 'Broken tarmac', grip: 0.85, rolling: 0.3, dust: false, splash: false, warning: 'Broken tarmac. Watch for holes.' },
};

/** Lateral acceleration budget (units/s^2) a grip of 1 provides. */
export const G_LAT = 14;
/** Braking deceleration (units/s^2) at grip 1. */
export const A_BRAKE = 24;

export const TARMAC_SECTION: Section = { from: 0, to: Infinity, surface: 'tarmac', curve: 0 };

export function sectionAt(level: Level, z: number): Section {
  for (const s of level.sections) if (z >= s.from && z < s.to) return s;
  return level.sections[level.sections.length - 1] ?? TARMAC_SECTION;
}

export function surfaceAt(level: Level, z: number): Surface {
  return SURFACES[sectionAt(level, z).surface];
}

/** Friction-circle limit: speed above which a bend of curvature k exceeds the available lateral grip. */
export function safeBendSpeed(grip: number, curve: number): number {
  const k = Math.abs(curve);
  return k < 1e-9 ? Infinity : Math.sqrt((grip * G_LAT) / k);
}

/** Outward lateral acceleration (units/s^2) when a bend demands more lateral grip than is available. Signed: negative pushes left. */
export function bendDrift(speed: number, grip: number, curve: number): number {
  const required = Math.abs(curve) * speed * speed;
  const excess = Math.max(0, required - grip * G_LAT);
  return -Math.sign(curve) * excess;
}

export function brakeDistance(speed: number, grip: number): number {
  return (speed * speed) / (2 * A_BRAKE * Math.max(0.05, grip));
}

/** Top speed when holding GO on this surface. */
export function topSpeed(surface: Surface, max = 30): number {
  return max - surface.rolling * 3;
}

/** Road grade (percent, positive climbs) at distance z. */
export function gradeAt(level: Level, z: number): number {
  return sectionAt(level, z).grade ?? 0;
}

/** Height of the road above its start (metres per metre of grade/100), integrated across sections. Pure. */
export function elevationAt(level: Level, z: number): number {
  let y = 0;
  for (const s of level.sections) {
    const g = (s.grade ?? 0) / 100;
    if (z <= s.from) break;
    y += g * (Math.min(z, s.to) - s.from);
  }
  return y;
}

/** Acceleration multiplier: climbs slow you down, descents help a little. Always in [0.3, 1.15]. */
export function gradeAccel(grade: number): number {
  return Math.max(0.3, Math.min(1.15, 1 - 0.04 * grade));
}

/** Braking multiplier: braking downhill needs more distance. Always in [0.5, 1.3]. */
export function gradeBrake(grade: number): number {
  return Math.max(0.5, Math.min(1.3, 1 + 0.035 * grade));
}

/** Braking distance with grip and grade (positive grade = uphill = shorter). */
export function brakeDistanceOnGrade(speed: number, grip: number, grade: number): number {
  return (speed * speed) / (2 * A_BRAKE * Math.max(0.05, grip) * gradeBrake(grade));
}