import { NO_SCHOOL, schoolAfterRide, type School } from './school';
import { PENALTY, type LogEntry, type PenaltyKind } from './penalty';
import type { BikeType } from './energy';
import { BIKE_TYPES } from './energy';
import { LEVELS } from './levels';
import { EMPTY_OWNED, ITEM_IDS, removeStolen, spend, type ItemId, type Owned } from './shop';

export interface BoardEntry {
  score: number;
  level: number;
  bike: BikeType;
  lives: number;
  won: boolean;
  name: string;
  /** UTC date yyyy-mm-dd. */
  day: string;
  daily: boolean;
}

export interface Progress {
  v: 2;
  /** Best stars per level id. */
  stars: Record<number, number>;
  points: number;
  owned: Owned;
  equipped: ItemId[];
  bike: BikeType;
  name: string;
  board: BoardEntry[];
  /** Rider school owed after a bad ride (quiz, then a learner ride). */
  school: School;
}

export const BOARD_LIMIT = 50;
export const DEFAULT_PROGRESS: Progress = {
  v: 2, stars: {}, points: 0, owned: { ...EMPTY_OWNED }, equipped: [], bike: 'fuel', name: 'Rider', board: [], school: NO_SCHOOL,
};
const KEY = 'nine-lives:progress';

export const fresh = (): Progress => ({ ...DEFAULT_PROGRESS, stars: {}, owned: { ...EMPTY_OWNED }, equipped: [], board: [], school: { stage: 'none', topics: [] } });

export function serialize(p: Progress): string {
  return JSON.stringify(p);
}

const num = (v: unknown, min: number, max: number, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : fallback;

function parseEntry(e: unknown): BoardEntry | null {
  if (!e || typeof e !== 'object') return null;
  const o = e as Record<string, unknown>;
  const bike = BIKE_TYPES.find((b) => b === o.bike);
  const level = LEVELS.find((l) => l.id === o.level);
  if (!bike || !level || typeof o.day !== 'string') return null;
  return {
    score: num(o.score, 0, 1_000_000),
    level: level.id,
    bike,
    lives: num(o.lives, 0, 9),
    won: o.won === true,
    name: typeof o.name === 'string' ? o.name.slice(0, 16) : 'Rider',
    day: o.day.slice(0, 10),
    daily: o.daily === true,
  };
}

/** Tolerant: any corrupt or foreign JSON gives default progress; v1 data is migrated. Never throws. */
export function parse(raw: string | null): Progress {
  if (!raw) return fresh();
  try {
    const o = JSON.parse(raw) as Record<string, unknown> | null;
    if (!o || typeof o !== 'object' || (o.v !== 1 && o.v !== 2)) return fresh();
    const p = fresh();
    for (const l of LEVELS) {
      const s = (o.stars as Record<number, unknown> | undefined)?.[l.id];
      if (typeof s === 'number' && s >= 0 && s <= 3) p.stars[l.id] = Math.floor(s);
    }
    if (o.v === 2) {
      p.points = num(o.points, 0, 10_000_000);
      const owned = (o.owned ?? {}) as Record<string, unknown>;
      for (const id of ITEM_IDS) p.owned[id] = num(owned[id], 0, 99);
      p.equipped = Array.isArray(o.equipped) ? (o.equipped.filter((x) => ITEM_IDS.includes(x as ItemId)) as ItemId[]) : [];
      p.bike = BIKE_TYPES.find((b) => b === o.bike) ?? 'fuel';
      p.name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 16) : 'Rider';
      const sc = (o.school ?? {}) as Record<string, unknown>;
      const stage = sc.stage === 'quiz' || sc.stage === 'learner' ? sc.stage : 'none';
      p.school = { stage, topics: Array.isArray(sc.topics) ? (sc.topics.filter((k) => typeof k === 'string' && k in PENALTY) as PenaltyKind[]).slice(0, 12) : [] };
      p.board = Array.isArray(o.board) ? (o.board.map(parseEntry).filter(Boolean) as BoardEntry[]).slice(0, BOARD_LIMIT) : [];
    }
    return p;
  } catch {
    return fresh();
  }
}

export function load(): Progress {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return fresh();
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

export interface RideSettlement {
  score: number;
  level: number;
  lives: number;
  won: boolean;
  daily: boolean;
  day: string;
  consumed: ItemId[];
  /** Balance change: earned minus penalties, may be negative. Defaults to score. */
  net?: number;
  /** Items stolen on the ride: gone from the garage until bought again. */
  stolen?: string[];
  /** The ride's penalty log (decides whether rider school is owed). */
  log?: LogEntry[];
  /** This was the learner ride that completes rider school. */
  learner?: boolean;
}

/** Adds the ride's points, uses up consumables and records a leaderboard entry. Pure. */
export function settleRide(p: Progress, r: RideSettlement): Progress {
  const entry: BoardEntry = { score: r.score, level: r.level, bike: p.bike, lives: r.lives, won: r.won, name: p.name, day: r.day, daily: r.daily };
  const board = [...p.board, entry].sort((a, b) => b.score - a.score).slice(0, BOARD_LIMIT);
  const kept = removeStolen(spend(p.owned, r.consumed), p.equipped, r.stolen ?? []);
  const points = Math.max(0, p.points + (r.net ?? r.score));
  const school = r.learner ? NO_SCHOOL : p.school.stage !== 'none' ? p.school : schoolAfterRide(points, r.log ?? []);
  return { ...p, points, owned: kept.owned, equipped: kept.equipped, board, school };
}

/** Top entries, optionally for one level or one day's daily ride. */
export function topEntries(p: Progress, opts: { level?: number; daily?: string; limit?: number } = {}): BoardEntry[] {
  return p.board
    .filter((e) => (opts.level === undefined || e.level === opts.level) && (opts.daily === undefined || (e.daily && e.day === opts.daily)))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 10);
}
