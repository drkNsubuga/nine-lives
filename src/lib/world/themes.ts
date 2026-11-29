import type { Level } from '../core/levels';

export type ThemeId = 'stage' | 'ridge' | 'dawnhwy';

export interface Theme {
  id: ThemeId;
  name: string;
  fogColor: number;
  fogDensity: number;
  ground: number;
  tarmac: number;
  tarmacSheen: number;
  rain: boolean;
  starAlpha: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
}

export const THEMES: Record<ThemeId, Theme> = {
  stage: { id: 'stage', name: 'Stage Night', fogColor: 0x0d1020, fogDensity: 0.016, ground: 0x4a2418, tarmac: 0x23262f, tarmacSheen: 0, rain: false, starAlpha: 0.9, hemiSky: 0x5a6aa8, hemiGround: 0x2a1810, hemiIntensity: 0.9 },
  ridge: { id: 'ridge', name: 'Rainy Ridge', fogColor: 0x0b1518, fogDensity: 0.019, ground: 0x3a1f16, tarmac: 0x1a2229, tarmacSheen: 0.35, rain: true, starAlpha: 0.15, hemiSky: 0x4f8a8a, hemiGround: 0x1b2a20, hemiIntensity: 0.85 },
  dawnhwy: { id: 'dawnhwy', name: 'Dawn Highway', fogColor: 0x1a1428, fogDensity: 0.014, ground: 0x55301f, tarmac: 0x2a2c34, tarmacSheen: 0.1, rain: false, starAlpha: 0.6, hemiSky: 0x7a6ab0, hemiGround: 0x3a2418, hemiIntensity: 1.0 },
};

export function themeFor(level: Level): Theme {
  return level.id === 1 ? THEMES.stage : level.id === 2 ? THEMES.ridge : THEMES.dawnhwy;
}

export const DAWN = { fogColor: 0xf3b27a, sky: 0xffcf9a, hemiSky: 0xffe2b8, hemiGround: 0x8a5a3a, hemiIntensity: 1.2 } as const;
