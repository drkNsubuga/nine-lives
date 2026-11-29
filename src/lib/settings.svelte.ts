import { load, save, recordStars, type Progress } from './core/progress';

/** Reactive settings and progress, persisted tolerant of blocked storage. */
const initial = load();
export const settings = $state<Progress & { theme: 'night' | 'dawn' }>({ ...initial, theme: 'night' });

export function persist(): void {
  save({ v: 1, stars: { ...settings.stars }, soundChoice: settings.soundChoice, dataLight: settings.dataLight });
}
export function addStars(levelId: number, stars: number): void {
  const next = recordStars(settings, levelId, stars);
  settings.stars = next.stars;
  persist();
}
export function saveDataDefault(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return settings.dataLight || c?.saveData === true;
}
