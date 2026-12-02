import type { Level } from '../core/levels';
import { humpsFor } from '../core/humps';

/**
 * Road signs placed from the level data, drawn in the Ugandan style: Uganda's Traffic Signs Manual follows UK and
 * Vienna Convention shapes (red-bordered triangles warn, red rings prohibit and limit, blue discs instruct, red octagon
 * STOP, inverted triangle GIVE WAY, blue rectangles inform). Pure: no randomness, testable.
 */
export type SignKind =
  | 'bendLeft' | 'bendRight' | 'hairpinLeft' | 'hairpinRight' | 'slippery' | 'gravel' | 'uneven' | 'steepDown' | 'steepUp'
  | 'pedestrianCrossing' | 'children' | 'crossroad' | 'signals' | 'police' | 'stop' | 'giveWay' | 'speed30' | 'speed50'
  | 'filling' | 'animals' | 'roadworks' | 'hump' | 'roundabout';

export interface SignInfo {
  /** What the narrator says the first time the rider passes one. */
  name: string;
  advice: string;
}
export const SIGN_INFO: Record<SignKind, SignInfo> = {
  bendLeft: { name: 'Sharp bend to the left', advice: 'Slow before the bend, not in it.' },
  bendRight: { name: 'Sharp bend to the right', advice: 'Slow before the bend, not in it.' },
  hairpinLeft: { name: 'Hairpin bend to the left', advice: 'Walking pace through the turn.' },
  hairpinRight: { name: 'Hairpin bend to the right', advice: 'Walking pace through the turn.' },
  slippery: { name: 'Slippery road', advice: 'Gentle on the brakes.' },
  gravel: { name: 'Loose gravel', advice: 'Keep the bike upright.' },
  uneven: { name: 'Uneven road', advice: 'Potholes ahead. Ease off.' },
  steepDown: { name: 'Steep descent', advice: 'Use low gear. Do not coast.' },
  steepUp: { name: 'Steep ascent', advice: 'Keep a steady throttle.' },
  pedestrianCrossing: { name: 'Pedestrian crossing ahead', advice: 'Be ready to stop for people.' },
  children: { name: 'Children', advice: 'School nearby. Go slowly.' },
  crossroad: { name: 'Crossroads ahead', advice: 'Look both ways.' },
  signals: { name: 'Traffic signals ahead', advice: 'Red means stop.' },
  police: { name: 'Police control', advice: 'Slow down and stop if asked.' },
  stop: { name: 'Stop', advice: 'Come to a full stop.' },
  giveWay: { name: 'Give way', advice: 'Let the other traffic pass first.' },
  speed30: { name: 'Speed limit thirty', advice: 'Thirty kilometres an hour, at most.' },
  speed50: { name: 'Speed limit fifty', advice: 'Fifty, at most.' },
  filling: { name: 'Filling station', advice: 'Fuel and charge ahead.' },
  animals: { name: 'Animals on the road', advice: 'They cross without warning.' },
  roadworks: { name: 'Road works', advice: 'Slow down. Workers and loose ground.' },
  hump: { name: 'Road hump', advice: 'Slow right down before it.' },
  roundabout: { name: 'Roundabout ahead', advice: 'Slow to thirty. Give way to people and to traffic in the circle.' },
};

export interface PlacedSign {
  kind: SignKind;
  /** Distance along the road. */
  at: number;
  /** Lateral position (Uganda drives on the left: signs stand on the left verge, -x). */
  x: number;
}

const LEFT = -7.6;
const RIGHT = 7.6;

/** Every sign for a level, in order of distance. Signs on the same side are spread at least 14 m apart (no clutter). */
export function signsFor(level: Level): PlacedSign[] {
  const out: PlacedSign[] = [];
  const add = (kind: SignKind, at: number, x = LEFT) => { if (at > 20 && at < level.length) out.push({ kind, at, x }); };
  let prevSurface = '';
  for (const sec of level.sections) {
    const k = Math.abs(sec.curve);
    const newSurface = sec.surface !== prevSurface;
    prevSurface = sec.surface;
    if (k >= 0.015) add(sec.curve > 0 ? 'hairpinRight' : 'hairpinLeft', sec.from - 45);
    else if (k >= 0.006) add(sec.curve > 0 ? 'bendRight' : 'bendLeft', sec.from - 40);
    if (newSurface && (sec.surface === 'wet' || sec.surface === 'mud')) add('slippery', sec.from - 25);
    if (newSurface && (sec.surface === 'gravel' || sec.surface === 'murram')) add('gravel', sec.from - 25);
    if (newSurface && sec.surface === 'potholed') add('uneven', sec.from - 25);
    const g = sec.grade ?? 0;
    if (g <= -7) add('steepDown', sec.from - 10, RIGHT);
    if (g >= 7) add('steepUp', sec.from - 10, RIGHT);
  }
  for (const z of level.zones) {
    add(z.kind === 'school' ? 'children' : z.kind === 'zebra' ? 'pedestrianCrossing' : z.kind === 'roundabout' ? 'roundabout' : 'crossroad', z.at - 50);
    add(z.limit * 2 <= 30 ? 'speed30' : 'speed50', z.at - 8);
    if (z.kind === 'junction' || z.kind === 'roundabout') add('giveWay', z.at + 2, RIGHT);
  }
  for (const s of level.signals) add('signals', s.at - 60);
  for (const h of humpsFor(level)) add('hump', h - 35, RIGHT);
  for (const c of level.checkpoints) { add('police', c - 70); add('stop', c - 6); }
  for (const st of level.stations) if (st.kind !== 'police') add('filling', st.at - 60);
  if ((level.spawnWeights.animal ?? 0) > 0) add('animals', Math.min(level.length - 50, 180));
  out.sort((a, b) => a.at - b.at);
  const last = new Map<number, number>();
  for (const s of out) {
    const prev = last.get(s.x);
    if (prev !== undefined && s.at - prev < 14) s.at = prev + 14;
    last.set(s.x, s.at);
  }
  return out.filter((s) => s.at < level.length);
}
