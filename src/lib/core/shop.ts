import type { BikeType } from './energy';
import { DEFAULT_LOADOUT, type Loadout } from './loadout';

export type ItemId = 'reserve' | 'helmet' | 'vest' | 'tyres' | 'headlight' | 'powerbank' | 'permit' | 'insurance';

export interface Item {
  id: ItemId;
  name: string;
  price: number;
  blurb: string;
  /** Durable items are kept; consumables are used up by one ride. */
  durable: boolean;
}

export const ITEMS: readonly Item[] = [
  { id: 'permit', name: 'Driving permit', price: 350, durable: true, blurb: 'The law requires a valid licence. Police check it at checkpoints. Keep it safe: snatchers take it.' },
  { id: 'insurance', name: 'Motor insurance (one ride)', price: 120, durable: false, blurb: 'Required by law. Shown at checkpoints, and halves what a crash costs you.' },
  { id: 'helmet', name: 'Good helmet', price: 150, durable: false, blurb: 'Absorbs one hit. A helmet, correctly fastened, is your best protection.' },
  { id: 'reserve', name: 'Spare can or battery pack', price: 120, durable: false, blurb: 'A quarter tank the first time you run dry.' },
  { id: 'tyres', name: 'Good tyres', price: 400, durable: true, blurb: 'More grip on wet, muddy and loose roads.' },
  { id: 'headlight', name: 'Bright headlight', price: 300, durable: true, blurb: 'Your flash reaches further and recharges faster.' },
  { id: 'vest', name: 'Reflective vest', price: 250, durable: true, blurb: 'Criminals take longer to strike at night.' },
  { id: 'powerbank', name: 'Phone power bank', price: 100, durable: false, blurb: 'Two more SOS calls.' },
];

export const ITEM_IDS: readonly ItemId[] = ITEMS.map((i) => i.id);
export type Owned = Record<ItemId, number>;
export const EMPTY_OWNED: Owned = { reserve: 0, helmet: 0, vest: 0, tyres: 0, headlight: 0, powerbank: 0, permit: 0, insurance: 0 };

/** Remove stolen items (they must be bought again) and unequip them. */
export function removeStolen(owned: Owned, equipped: readonly ItemId[], stolen: readonly string[]): { owned: Owned; equipped: ItemId[] } {
  const next = { ...owned };
  for (const id of stolen) if (id in next) next[id as ItemId] = Math.max(0, next[id as ItemId] - 1);
  return { owned: next, equipped: equipped.filter((id) => next[id] > 0) };
}

export function itemById(id: ItemId): Item {
  return ITEMS.find((i) => i.id === id)!;
}

/** Buy one item. Durables can only be bought once. Never goes below 0 points. */
export function buy(points: number, owned: Owned, id: ItemId): { ok: boolean; points: number; owned: Owned } {
  const item = itemById(id);
  if (points < item.price || (item.durable && owned[id] > 0)) return { ok: false, points, owned };
  return { ok: true, points: points - item.price, owned: { ...owned, [id]: owned[id] + 1 } };
}

/** The loadout for a ride, and the consumables it uses up. Only items that are owned and equipped count. */
export function buildLoadout(bike: BikeType, owned: Owned, equipped: readonly ItemId[]): { loadout: Loadout; consumed: ItemId[] } {
  const loadout: Loadout = { ...DEFAULT_LOADOUT, bike };
  const consumed: ItemId[] = [];
  for (const id of equipped) {
    if (owned[id] <= 0) continue;
    loadout[id] = true;
    if (!itemById(id).durable) consumed.push(id);
  }
  return { loadout, consumed };
}

export function spend(owned: Owned, consumed: readonly ItemId[]): Owned {
  const next = { ...owned };
  for (const id of consumed) next[id] = Math.max(0, next[id] - 1);
  return next;
}
