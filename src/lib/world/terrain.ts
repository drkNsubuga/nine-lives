import type { PathModel } from './path';
import { roadElevation } from './path';

export type TerrainKind = 'plain' | 'hills' | 'valley' | 'escarpment' | 'terraces' | 'swamp' | 'village';

export interface TerrainZone {
  from: number;
  to: number;
  kind: TerrainKind;
  /** Height scale in metres. */
  amp: number;
  /** For escarpments: which side drops away (-1 left, 1 right). */
  side?: -1 | 1;
}

export const TERRAIN: Record<number, TerrainZone[]> = {
  1: [
    { from: 0, to: 200, kind: 'plain', amp: 1 },
    { from: 200, to: 450, kind: 'hills', amp: 13 },
    { from: 450, to: 600, kind: 'village', amp: 1 },
    { from: 600, to: 760, kind: 'terraces', amp: 11 },
    { from: 760, to: 1000, kind: 'hills', amp: 10 },
  ],
  2: [
    { from: 0, to: 250, kind: 'hills', amp: 13 },
    { from: 250, to: 420, kind: 'escarpment', amp: 22, side: -1 },
    { from: 420, to: 600, kind: 'hills', amp: 18 },
    { from: 600, to: 700, kind: 'village', amp: 1 },
    { from: 700, to: 780, kind: 'plain', amp: 1 },
    { from: 780, to: 960, kind: 'swamp', amp: 1 },
    { from: 960, to: 1150, kind: 'valley', amp: 14 },
    { from: 1150, to: 1300, kind: 'terraces', amp: 13 },
    { from: 1300, to: 1500, kind: 'hills', amp: 14 },
  ],
  3: [
    { from: 0, to: 200, kind: 'plain', amp: 1 },
    { from: 200, to: 400, kind: 'escarpment', amp: 26, side: 1 },
    { from: 400, to: 600, kind: 'hills', amp: 22 },
    { from: 600, to: 800, kind: 'village', amp: 1 },
    { from: 800, to: 1000, kind: 'valley', amp: 18 },
    { from: 1000, to: 1200, kind: 'terraces', amp: 14 },
    { from: 1200, to: 1450, kind: 'escarpment', amp: 21, side: -1 },
    { from: 1450, to: 1800, kind: 'hills', amp: 16 },
  ],
};

/** Cheap deterministic value noise in [0, 1). */
function hash(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fade = (t: number) => t * t * (3 - 2 * t);
export function noise2(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = fade(x - ix), fy = fade(y - iy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const smooth = (t: number) => fade(Math.max(0, Math.min(1, t)));

export function zoneAt(levelId: number, s: number): TerrainZone | null {
  return TERRAIN[levelId]?.find((z) => s >= z.from && s < z.to) ?? null;
}

/** Lateral distance (m) within which the ground stays level with the road shoulder. */
export const FLAT_HALF = 6.7;

function offsetIn(z: TerrainZone, levelId: number, s: number, lat: number): number {
  const a = Math.abs(lat);
  const n = noise2(s / 38 + levelId * 7.3, lat / 26) * 0.6 + noise2(s / 14, lat / 9) * 0.4;
  const rise = smooth((a - FLAT_HALF) / 26);
  switch (z.kind) {
    case 'plain': return smooth((a - FLAT_HALF) / 8) * (n - 0.5) * 1.2;
    case 'village': return 0;
    case 'hills': return z.amp * rise * (0.35 + 0.65 * n);
    case 'terraces': {
      const h = z.amp * rise * (0.4 + 0.6 * n);
      return Math.round(h / 1.5) * 1.5;
    }
    case 'swamp': return -0.5 * smooth((a - FLAT_HALF) / 4) + (n - 0.5) * 0.25 * smooth((a - FLAT_HALF) / 6);
    case 'escarpment': {
      const dropSide = (z.side ?? -1) * Math.sign(lat || 1) > 0;
      if (dropSide) return -z.amp * smooth((a - FLAT_HALF) / 7) - 0.4 * n * smooth((a - FLAT_HALF) / 7);
      return z.amp * 0.8 * rise * (0.4 + 0.6 * n);
    }
    case 'valley': {
      const mid = (z.from + z.to) / 2, half = (z.to - z.from) / 2;
      const dip = Math.exp(-(((s - mid) / (half * 0.62)) ** 2));
      return -z.amp * dip * smooth((a - FLAT_HALF) / 6) + z.amp * 0.5 * rise * n * (1 - dip * 0.7);
    }
  }
}

/** Ground height relative to the road at distance s and lateral offset lat. Zero on the road shoulder. Blends between zones. */
export function terrainOffset(levelId: number, s: number, lat: number): number {
  const z = zoneAt(levelId, s);
  if (!z) return 0;
  const base = offsetIn(z, levelId, s, lat);
  // blend across 40 m near zone borders so there are no cliffs between kinds
  const edge = Math.min(s - z.from, z.to - s);
  if (edge >= 40) return base;
  const other = zoneAt(levelId, s - z.from < z.to - s ? z.from - 1 : z.to + 0.001);
  if (!other) return base * smooth(edge / 40);
  const o = offsetIn(other, levelId, s, lat);
  const w = 0.5 + 0.5 * smooth(edge / 40);
  return o + (base - o) * w;
}

/** Absolute ground height (m) at road coordinates. */
export function terrainY(m: PathModel, levelId: number, s: number, lat: number): number {
  return roadElevation(m, s) + terrainOffset(levelId, s, lat);
}

export interface River {
  from: number;
  to: number;
  /** Water surface below the road (m). */
  depth: number;
}

/** Rivers sit in valleys; the road crosses on a bridge. */
export function riversFor(levelId: number): River[] {
  return (TERRAIN[levelId] ?? []).filter((z) => z.kind === 'valley').map((z) => {
    const mid = (z.from + z.to) / 2;
    return { from: mid - 26, to: mid + 26, depth: z.amp * 0.78 };
  });
}

export function terrainColor(kind: TerrainKind, height: number, a: number): [number, number, number] {
  // night palette, tinted by height and distance from the road
  const lerp = (c1: number[], c2: number[], t: number) => c1.map((v, i) => v + (c2[i]! - v) * t) as [number, number, number];
  const clamp = (t: number) => Math.max(0, Math.min(1, t));
  const grass = [0.08, 0.16, 0.1], dry = [0.2, 0.15, 0.09], rock = [0.2, 0.2, 0.23], murram = [0.26, 0.11, 0.07], swamp = [0.06, 0.15, 0.14], terrace = [0.1, 0.2, 0.09];
  const edge = clamp((a - FLAT_HALF) / 4);
  let c: [number, number, number];
  switch (kind) {
    case 'swamp': c = lerp(murram, swamp, edge); break;
    case 'village': c = lerp(murram, dry, clamp((a - 6) / 10)); break;
    case 'terraces': c = lerp(murram, terrace, edge); break;
    case 'plain': c = lerp(murram, grass, edge); break;
    default: c = lerp(lerp(murram, grass, edge), rock, clamp((height - 6) / 12));
  }
  return c;
}
