import { load, save, recordStars, settleRide, type Progress, type RideSettlement } from './core/progress';
import { loadSettings, saveSettings, type Settings } from './core/settings';
import { buy, type ItemId } from './core/shop';
import type { BikeType } from './core/energy';

/** Reactive profile (points, owned items, bike, leaderboard) and settings, both persisted tolerant of blocked storage. */
export const profile = $state<Progress>(load());
export const settings = $state<Settings>(loadSettings());

export function persistProfile(): void {
  save($state.snapshot(profile) as Progress);
}
export function persistSettings(): void {
  saveSettings($state.snapshot(settings) as Settings);
}

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addStars(levelId: number, stars: number): void {
  profile.stars = recordStars(profile, levelId, stars).stars;
}

export function setBike(b: BikeType): void {
  profile.bike = b;
  persistProfile();
}

export function toggleEquip(id: ItemId): void {
  profile.equipped = profile.equipped.includes(id) ? profile.equipped.filter((x) => x !== id) : [...profile.equipped, id];
  persistProfile();
}

export function purchase(id: ItemId): boolean {
  const r = buy(profile.points, profile.owned, id);
  if (!r.ok) return false;
  profile.points = r.points;
  profile.owned = r.owned;
  if (!profile.equipped.includes(id)) profile.equipped = [...profile.equipped, id];
  persistProfile();
  return true;
}

/** Rider school: passing the quiz earns points back and unlocks the learner ride. */
export function passQuiz(reward: number): void {
  profile.points += reward;
  profile.school = { ...profile.school, stage: 'learner' };
  persistProfile();
}

export function settle(r: RideSettlement): void {
  const next = settleRide($state.snapshot(profile) as Progress, r);
  profile.points = next.points;
  profile.owned = next.owned;
  profile.equipped = next.equipped;
  profile.school = next.school;
  profile.board = next.board;
  persistProfile();
}

export function reduceMotion(): boolean {
  return settings.motion === 'reduced' || (settings.motion === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function resetProfile(): void {
  localStorage.removeItem('nine-lives:progress');
  const fresh = load();
  Object.assign(profile, fresh);
}

/** Cross-screen UI state. */
export const ui = $state({ settingsOpen: false });

/** Set by the play screen so the settings dialog can reach the running game. */
export const hooks: { customTrack?: (b: Blob | null) => Promise<boolean>; voices?: () => SpeechSynthesisVoice[]; preview?: () => void } = {};

