import type { Line } from '../audio/voice-queue';
import type { BikeType } from '../core/energy';
import type { RuleId } from '../core/sim';
import { SIGN_INFO, type SignKind } from '../world/signs';

const L = (key: string, text: string, pri: number): Line => ({ key, text, pri });

/** Short lines written to be heard, not read. 9 = danger, 6 = rules and road, 3 = tips. */
export const VOICE = {
  start: L('start', 'Nine lanterns. One passenger. Take the long way home.', 3),
  tipLane: L('tip_lane', 'Swipe left or right to change lane.', 2),
  tipGo: L('tip_go', 'Hold go to speed up, slow to ease off.', 2),
  tipMirror: L('tip_mirror', 'Watch the mirrors. Red means something fast is behind you. Hold S or Shift to stop.', 2),
  tipJunction: L('tip_junction', 'At haunted junctions, slow to thirty.', 2),
  hit: L('hit', 'A lantern goes out.', 6),
  helmet: L('helmet', 'A helmet. A lantern relights.', 3),
  helmetSaved: L('helmet_saved', 'Your helmet took that one.', 5),
  zoneJunction: L('zone_junction', 'Ghosts ahead. Slow to thirty.', 6),
  ghostScare: L('ghost_scare', 'Too fast for a black spot. Lives were lost here. Slow down.', 9),
  ghostNod: L('ghost_nod', 'You slowed for them. They let you pass.', 6),
  blackSpot: L('black_spot', 'Black spot. People have died here. Slow to thirty.', 7),
  zoneSchool: L('zone_school', 'School zone. Go slowly.', 6),
  zoneZebra: L('zone_zebra', 'Zebra crossing. Stop for people.', 6),
  zoneRoundabout: L('zone_roundabout', 'Roundabout. People and traffic cross. Slow to thirty.', 6),
  slide: L('slide', 'You are sliding. Ease off. Do not brake hard.', 9),
  redLight: L('red_light', 'Red light ahead. Slow and stop.', 6),
  greenLight: L('green_light', 'Traffic light ahead. Watch the colour.', 3),
  taxiBehind: L('taxi_behind', 'Vehicle behind you. Check your mirror.', 8),
  snatcher: L('snatcher', 'Snatcher behind you! Flash your light!', 9),
  ambush: L('ambush', 'Do not stop here. Ride on!', 9),
  robbed: L('robbed', 'They got your phone. Stay on the main road.', 8),
  fled: L('fled', 'He backed off. Good.', 5),
  safe: L('safe', 'Safe stop. Lights and people.', 4),
  sosOn: L('sos', 'Calling for help.', 5),
  noSos: L('no_sos', 'No calls left.', 4),
  lowLives: L('low_lives', 'Few lanterns left. Breathe. Ease off.', 6),
  win: L('win', 'Home. The sky is turning gold.', 7),
  over: L('over', 'The road is quiet now.', 7),
  empty: L('empty', 'Out of power. Push to the next station.', 9),
  refuelDone: L('refuel_done', 'Full. Ride safe.', 3),
  swapStart: L('swap_start', 'Stay stopped. Ten seconds to fill up.', 5),
  noPermit: L('no_permit', 'No driving permit. That is a fine.', 7),
  noInsurance: L('no_insurance', 'No insurance. That is a fine.', 7),
  permitStolen: L('permit_stolen', 'They took your permit. You must replace it.', 8),
  roadblock: L('roadblock', 'Roadblock ahead across your lanes. Move right and keep your speed up.', 9),
  jam: L('jam', 'Brake lights ahead. Slow down, traffic is stopping.', 8),
  checkpointStop: L('checkpoint_stop', 'Police check. Wait at the barrier while they look at your papers.', 7),
  humpHard: L('hump_hard', 'Too fast over the hump. Slow right down for them.', 7),
  gateOpen: L('gate_open', 'Papers checked. The barrier is up. Ride on.', 6),
  reserve: L('reserve', 'Spare power. Find a station soon.', 7),
} as const;

export const SURFACE_VOICE: Record<string, Line> = {
  wet: L('surf_wet', 'Wet road. Brake early.', 6),
  murram: L('surf_murram', 'Murram ahead. Dust hides the road.', 5),
  mud: L('surf_mud', 'Mud ahead. Slow before the bend.', 7),
  gravel: L('surf_gravel', 'Loose gravel. Keep upright.', 6),
  potholed: L('surf_pot', 'Broken tarmac. Watch for holes.', 5),
  tarmac: L('surf_tarmac', 'Smooth tarmac. Stay alert.', 2),
};

export const RULE_VOICE: Record<RuleId, Line> = {
  redlight: L('rule_red', 'You ran the red light.', 7),
  checkpoint: L('rule_cp', 'Slow for the police.', 7),
  left_overtake: L('rule_left', 'Pass on the right, never the left.', 7),
  oncoming: L('rule_oncoming', 'Wrong side! Get back to the left lane.', 9),
  speeding: L('rule_speed', 'Too fast. Slow down.', 7),
  school_speeding: L('rule_school', 'School zone. Slower.', 7),
  zebra_speeding: L('rule_zebra', 'Slow for the crossing.', 7),
  roundabout_speeding: L('rule_roundabout', 'Too fast for the circle. Slow down.', 7),
};

export function energyLow(bike: BikeType, critical: boolean): Line {
  const noun = bike === 'electric' ? 'Battery' : bike === 'hybrid' ? 'Power' : 'Fuel';
  return critical ? L('energy_crit', `${noun} almost gone! Find a station!`, 9) : L('energy_low', `${noun} low. Look for a station.`, 7);
}

export const HIT_VOICE: Record<string, Line> = {
  pothole: L('hit_pot', 'Pothole. Watch the road.', 6),
  pedestrian: L('hit_ped', 'You hit someone. Slow near people.', 8),
  animal: L('hit_animal', 'Animals cross without warning.', 6),
  offroad: L('hit_off', 'Stay on the road.', 6),
};

/** Spoken the first time the rider reaches each kind of road sign, so players learn them. */
export const SIGN_VOICE = Object.fromEntries(Object.entries(SIGN_INFO).map(([k, v]) => [k, L(`sign_${k}`, `Sign. ${v.name}. ${v.advice}`, 4)])) as Record<SignKind, Line>;

/** Every line the narrator can say, for pre-recording (scripts/gen-voice.ts). */
export function allLines(): Line[] {
  const out: Line[] = [...Object.values(VOICE), ...Object.values(SURFACE_VOICE), ...Object.values(RULE_VOICE), ...Object.values(HIT_VOICE), ...Object.values(SIGN_VOICE)];
  for (const b of ['fuel', 'electric', 'hybrid'] as const) out.push(energyLow(b, false), energyLow(b, true));
  const seen = new Set<string>();
  return out.filter((l) => { const id = voiceId(l); if (seen.has(id)) return false; seen.add(id); return true; });
}

/** Stable id for a recorded line: key plus a hash of the exact text, so edited lines are re-recorded. */
export function voiceId(l: Line): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < l.text.length; i++) { h ^= l.text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `voice-${l.key.replace(/[^a-z0-9_]/gi, '')}-${h.toString(36)}`;
}
