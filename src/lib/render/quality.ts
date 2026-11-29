export type Tier = 'low' | 'medium' | 'high';
export interface TierSettings {
  maxDpr: number;
  segmentsAhead: number;
  rain: number;
  stars: number;
}
export const TIERS: Record<Tier, TierSettings> = {
  low: { maxDpr: 1, segmentsAhead: 3, rain: 260, stars: 80 },
  medium: { maxDpr: 1.5, segmentsAhead: 4, rain: 700, stars: 160 },
  high: { maxDpr: 2, segmentsAhead: 4, rain: 1200, stars: 240 },
};
