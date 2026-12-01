import type { Level, Section } from '../core/levels';

export interface PathPoint {
  /** World x/z in road units (three: world z = -z). */
  x: number;
  z: number;
  /** Heading (rad) measured from the +z direction; positive turns right (+x). */
  heading: number;
}

export interface PathModel {
  /** Distance of each knot (section starts) plus end. */
  knots: number[];
  pts: PathPoint[];
  sections: Section[];
  length: number;
}

function arc(p: PathPoint, curve: number, ds: number): PathPoint {
  if (Math.abs(curve) < 1e-9) {
    return { x: p.x + Math.sin(p.heading) * ds, z: p.z + Math.cos(p.heading) * ds, heading: p.heading };
  }
  const h2 = p.heading + curve * ds;
  return {
    x: p.x + (Math.cos(p.heading) - Math.cos(h2)) / curve,
    z: p.z + (Math.sin(h2) - Math.sin(p.heading)) / curve,
    heading: h2,
  };
}

/** Builds the centre line of a level from its sections (circular arcs, exact). Pure. */
export function buildPath(level: Level): PathModel {
  const knots: number[] = [];
  const pts: PathPoint[] = [];
  let p: PathPoint = { x: 0, z: 0, heading: 0 };
  for (const s of level.sections) {
    knots.push(s.from);
    pts.push(p);
    p = arc(p, s.curve, s.to - s.from);
  }
  knots.push(level.sections.at(-1)?.to ?? level.length);
  pts.push(p);
  return { knots, pts, sections: [...level.sections], length: level.length };
}

/** Straight run-out past the end of the level so scenery and the camera never run out of road. */
export function pathAt(m: PathModel, s: number): PathPoint {
  if (m.sections.length === 0) return { x: 0, z: s, heading: 0 };
  if (s <= 0) return { x: 0, z: s, heading: 0 };
  const end = m.knots.at(-1)!;
  if (s >= end) {
    const last = m.pts.at(-1)!;
    const d = s - end;
    return { x: last.x + Math.sin(last.heading) * d, z: last.z + Math.cos(last.heading) * d, heading: last.heading };
  }
  let i = 0;
  while (i < m.sections.length - 1 && s >= m.knots[i + 1]!) i++;
  return arc(m.pts[i]!, m.sections[i]!.curve, s - m.knots[i]!);
}

/** Road coordinates (s along the road, lateral offset x to the right) to world x/z and heading. */
export function toWorld(m: PathModel, s: number, lateral: number): PathPoint {
  const c = pathAt(m, s);
  return { x: c.x + Math.cos(c.heading) * lateral, z: c.z - Math.sin(c.heading) * lateral, heading: c.heading };
}

/** Height of the road centre above its start at distance s (grade percent integrated across sections). Pure. */
export function roadElevation(m: PathModel, s: number): number {
  let y = 0;
  for (const sec of m.sections) {
    if (s <= sec.from) break;
    y += ((sec.grade ?? 0) / 100) * (Math.min(s, sec.to) - sec.from);
  }
  return y;
}