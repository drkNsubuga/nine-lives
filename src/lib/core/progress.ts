import { LEVELS } from './levels';

export interface Progress {
  v: 1;
  /** Best stars per level id. */
  stars: Record<number, number>;
  soundChoice: 'sound' | 'silent' | null;
  dataLight: boolean;
}

export const DEFAULT_PROGRESS: Progress = { v: 1, stars: {}, soundChoice: null, dataLight: false };
const KEY = 'nine-lives:progress';

export function serialize(p: Progress): string {
  return JSON.stringify(p);
}

/** Tolerant: any corrupt or foreign JSON gives the default progress. Never throws. */
export function parse(raw: string | null): Progress {
  if (!raw) return { ...DEFAULT_PROGRESS, stars: {} };
  try {
    const o = JSON.parse(raw) as Partial<Progress> | null;
    if (!o || typeof o !== 'object' || o.v !== 1) return { ...DEFAULT_PROGRESS, stars: {} };
    const stars: Record<number, number> = {};
    for (const l of LEVELS) {
      const s = (o.stars as Record<number, unknown> | undefined)?.[l.id];
      if (typeof s === 'number' && s >= 0 && s <= 3) stars[l.id] = Math.floor(s);
    }
    return {
      v: 1,
      stars,
      soundChoice: o.soundChoice === 'sound' || o.soundChoice === 'silent' ? o.soundChoice : null,
      dataLight: o.dataLight === true,
    };
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} };
  }
}

export function load(): Progress {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} };
  }
}

export function save(p: Progress): void {
  try {
    localStorage.setItem(KEY, serialize(p));
  } catch {
    /* storage may be blocked; ignore */
  }
}

export function recordStars(p: Progress, levelId: number, stars: number): Progress {
  return { ...p, stars: { ...p.stars, [levelId]: Math.max(p.stars[levelId] ?? 0, stars) } };
}
