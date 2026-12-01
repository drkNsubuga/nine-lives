import type { BikeType } from './energy';

/** What the rider takes on a ride. Pure data; built from the garage selection. */
export interface Loadout {
  bike: BikeType;
  /** A spare can or battery pack: adds a quarter tank the first time the tank runs dry. */
  reserve: boolean;
  /** A good helmet absorbs one hit (reduces its damage by 1). */
  helmet: boolean;
  /** Reflective vest: criminals take longer to strike. */
  vest: boolean;
  /** Good tyres: more grip on wet, muddy and loose roads. */
  tyres: boolean;
  /** Brighter headlight: a flash reaches further and recharges faster. */
  headlight: boolean;
  /** Power bank: two more SOS calls. */
  powerbank: boolean;
  /** Driving permit (licence): required at police checkpoints. Snatchers can steal it. */
  permit: boolean;
  /** Motor insurance for this ride: required at checkpoints; halves what a crash costs. */
  insurance: boolean;
  /** Learner ride (rider school): top speed capped, frequent spoken reminders. */
  learner?: boolean;
}

export const DEFAULT_LOADOUT: Loadout = { bike: 'fuel', reserve: false, helmet: false, vest: false, tyres: false, headlight: false, powerbank: false, permit: false, insurance: false };

export const BASE_SOS = 2;
export const POWERBANK_SOS = 2;
export const TYRE_GRIP = 0.12;
