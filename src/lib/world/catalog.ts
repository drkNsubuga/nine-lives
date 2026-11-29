import type { ThemeId } from './themes';

export type PropId =
  | 'pole' | 'lamp' | 'kiosk' | 'shop' | 'rolex' | 'stall' | 'banana' | 'tree' | 'sign' | 'matatu' | 'parkedBoda' | 'hill'
  | 'houseA' | 'houseB' | 'shopA' | 'shopB' | 'shopC' | 'palm' | 'oak' | 'bush' | 'maize' | 'rock' | 'log';

export interface PropDef {
  id: PropId;
  /** Instance budget across the whole recycled window. */
  cap: number;
  /** Selection weight per theme (0 = not used). Fixed props (pole, lamp, hill) use 0 here. */
  weight: Record<ThemeId, number>;
  /** Distance range from road centre (|x|). Roads half-width is 4.5. */
  minX: number;
  maxX: number;
  scale: [number, number];
  emissive: boolean;
  /** CC0 model (assets manifest id) used when loaded; the procedural builder is the fallback. */
  model?: { id: string; fit: { length?: number; height?: number } };
}

export const ROAD_HALF_WIDTH = 4.5;
export const SEGMENT_LENGTH = 40;
export const WORLD_SEED = 20261129;

export const CATALOG: Record<PropId, PropDef> = {
  pole: { id: 'pole', cap: 24, weight: { stage: 0, ridge: 0, dawnhwy: 0 }, minX: 6.2, maxX: 6.2, scale: [1, 1], emissive: false },
  lamp: { id: 'lamp', cap: 24, weight: { stage: 0, ridge: 0, dawnhwy: 0 }, minX: 5.6, maxX: 5.6, scale: [1, 1], emissive: true },
  kiosk: { id: 'kiosk', cap: 40, weight: { stage: 5, ridge: 3, dawnhwy: 3 }, minX: 7, maxX: 11, scale: [0.9, 1.2], emissive: true },
  shop: { id: 'shop', cap: 40, weight: { stage: 4, ridge: 3, dawnhwy: 4 }, minX: 8, maxX: 13, scale: [0.9, 1.3], emissive: true },
  rolex: { id: 'rolex', cap: 16, weight: { stage: 3, ridge: 1, dawnhwy: 1 }, minX: 6.8, maxX: 9, scale: [0.9, 1.1], emissive: true },
  stall: { id: 'stall', cap: 30, weight: { stage: 4, ridge: 1, dawnhwy: 3 }, minX: 6.8, maxX: 10, scale: [0.9, 1.2], emissive: false },
  banana: { id: 'banana', cap: 60, weight: { stage: 2, ridge: 6, dawnhwy: 2 }, minX: 7, maxX: 16, scale: [0.9, 1.5], emissive: false },
  tree: { id: 'tree', cap: 40, weight: { stage: 2, ridge: 4, dawnhwy: 3 }, minX: 8, maxX: 18, scale: [0.9, 1.6], emissive: false },
  sign: { id: 'sign', cap: 10, weight: { stage: 3, ridge: 0, dawnhwy: 1 }, minX: 5.8, maxX: 6.4, scale: [1, 1], emissive: true },
  matatu: { id: 'matatu', cap: 12, weight: { stage: 2, ridge: 0, dawnhwy: 3 }, minX: 8, maxX: 10, scale: [1, 1], emissive: true },
  parkedBoda: { id: 'parkedBoda', cap: 24, weight: { stage: 3, ridge: 0, dawnhwy: 1 }, minX: 6, maxX: 7, scale: [1, 1], emissive: true },
  houseA: { id: 'houseA', cap: 30, weight: { stage: 2, ridge: 1, dawnhwy: 2 }, minX: 10, maxX: 15, scale: [0.9, 1.2], emissive: false, model: { id: 'houseA', fit: { length: 7 } } },
  houseB: { id: 'houseB', cap: 30, weight: { stage: 2, ridge: 1, dawnhwy: 2 }, minX: 10, maxX: 15, scale: [0.9, 1.2], emissive: false, model: { id: 'houseB', fit: { length: 7 } } },
  shopA: { id: 'shopA', cap: 24, weight: { stage: 3, ridge: 1, dawnhwy: 3 }, minX: 9, maxX: 13, scale: [0.9, 1.1], emissive: false, model: { id: 'shopA', fit: { height: 6 } } },
  shopB: { id: 'shopB', cap: 24, weight: { stage: 3, ridge: 1, dawnhwy: 3 }, minX: 9, maxX: 13, scale: [0.9, 1.1], emissive: false, model: { id: 'shopB', fit: { height: 6 } } },
  shopC: { id: 'shopC', cap: 20, weight: { stage: 2, ridge: 0, dawnhwy: 3 }, minX: 10, maxX: 14, scale: [0.9, 1.1], emissive: false, model: { id: 'shopC', fit: { height: 6.5 } } },
  palm: { id: 'palm', cap: 40, weight: { stage: 2, ridge: 3, dawnhwy: 2 }, minX: 7.5, maxX: 16, scale: [0.9, 1.4], emissive: false, model: { id: 'palm', fit: { height: 7 } } },
  oak: { id: 'oak', cap: 40, weight: { stage: 2, ridge: 3, dawnhwy: 2 }, minX: 8, maxX: 18, scale: [0.9, 1.5], emissive: false, model: { id: 'oak', fit: { height: 4.6 } } },
  bush: { id: 'bush', cap: 60, weight: { stage: 2, ridge: 4, dawnhwy: 2 }, minX: 6.5, maxX: 14, scale: [0.8, 1.5], emissive: false, model: { id: 'bush', fit: { height: 1.6 } } },
  maize: { id: 'maize', cap: 60, weight: { stage: 0, ridge: 5, dawnhwy: 1 }, minX: 6.8, maxX: 12, scale: [0.9, 1.3], emissive: false, model: { id: 'maize', fit: { height: 2.2 } } },
  rock: { id: 'rock', cap: 30, weight: { stage: 0, ridge: 2, dawnhwy: 1 }, minX: 6.2, maxX: 10, scale: [0.8, 1.6], emissive: false, model: { id: 'rock', fit: { height: 1.4 } } },
  log: { id: 'log', cap: 20, weight: { stage: 0, ridge: 1, dawnhwy: 1 }, minX: 6.2, maxX: 9, scale: [0.9, 1.3], emissive: false, model: { id: 'log', fit: { length: 3 } } },  hill: { id: 'hill', cap: 16, weight: { stage: 0, ridge: 0, dawnhwy: 0 }, minX: 50, maxX: 80, scale: [1, 1.6], emissive: false },
};

export const SLOT_PROPS: readonly PropId[] = ['kiosk', 'shop', 'rolex', 'stall', 'banana', 'tree', 'sign', 'matatu', 'parkedBoda', 'houseA', 'houseB', 'shopA', 'shopB', 'shopC', 'palm', 'oak', 'bush', 'maize', 'rock', 'log'];
