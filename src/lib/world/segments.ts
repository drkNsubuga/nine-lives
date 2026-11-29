import { mulberry32 } from '../core/rng';
import { CATALOG, ROAD_HALF_WIDTH, SEGMENT_LENGTH, SLOT_PROPS, WORLD_SEED, type PropId } from './catalog';
import type { ThemeId } from './themes';

export interface Placement {
  type: PropId;
  x: number;
  /** Offset inside the segment, 0 <= z < SEGMENT_LENGTH. */
  z: number;
  rotY: number;
  scale: number;
}

function segmentSeed(index: number, theme: ThemeId): number {
  let h = (WORLD_SEED ^ Math.imul(index + 1013, 2654435761)) >>> 0;
  for (let i = 0; i < theme.length; i++) h = Math.imul(h ^ theme.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** Pure decoration layout for one 40 m segment. Own RNG stream: never touches the simulation. */
export function segmentLayout(index: number, theme: ThemeId, seed = 0): Placement[] {
  const rng = mulberry32(segmentSeed(index, theme) ^ seed);
  const out: Placement[] = [];
  const at = (side: number, def: { minX: number; maxX: number }) => side * (def.minX + rng.next() * (def.maxX - def.minX));
  const face = (side: number) => (side > 0 ? -Math.PI / 2 : Math.PI / 2);

  // street furniture: lamps alternate sides; power poles every 40 m on both sides
  const lampSide = index % 2 === 0 ? -1 : 1;
  out.push({ type: 'lamp', x: lampSide * CATALOG.lamp.minX, z: 8, rotY: face(lampSide), scale: 1 });
  out.push({ type: 'pole', x: -CATALOG.pole.minX, z: 20.5, rotY: 0, scale: 1 });
  out.push({ type: 'pole', x: CATALOG.pole.minX, z: 0.5, rotY: 0, scale: 1 });

  const weights = SLOT_PROPS.map((id) => CATALOG[id].weight[theme]);
  const total = weights.reduce((a, b) => a + b, 0);
  const pick = (): PropId => {
    let r = rng.next() * total;
    for (let i = 0; i < SLOT_PROPS.length; i++) {
      r -= weights[i]!;
      if (r < 0) return SLOT_PROPS[i]!;
    }
    return 'banana';
  };

  for (const side of [-1, 1]) {
    for (let slot = 0; slot < 4; slot++) {
      if (rng.next() > 0.82) continue;
      const type = pick();
      const def = CATALOG[type];
      const z = slot * 10 + 2 + rng.next() * 6; // 2..8 inside the 10 m slot keeps props in-segment
      const s = def.scale[0] + rng.next() * (def.scale[1] - def.scale[0]);
      out.push({ type, x: at(side, def), z, rotY: face(side) + (rng.next() - 0.5) * 0.25, scale: s });
    }
  }

  // far hills (silhouettes)
  const hillChance = theme === 'ridge' ? 0.9 : 0.35;
  for (const side of [-1, 1]) {
    if (rng.next() < hillChance) {
      out.push({ type: 'hill', x: at(side, CATALOG.hill), z: rng.next() * (SEGMENT_LENGTH - 1), rotY: rng.next() * 6, scale: 1 + rng.next() * 0.6 });
    }
  }
  return out;
}

export const MIN_PROP_X = ROAD_HALF_WIDTH;
