export type Tier = 'low' | 'medium' | 'high';
export interface TierSettings {
  maxDpr: number;
  segmentsAhead: number;
  rain: number;
  stars: number;
}
export const TIERS: Record<Tier, TierSettings> = {
  low: { maxDpr: 1, segmentsAhead: 3, rain: 0, stars: 80 },
  medium: { maxDpr: 1.5, segmentsAhead: 4, rain: 220, stars: 160 },
  high: { maxDpr: 2, segmentsAhead: 4, rain: 420, stars: 240 },
};
