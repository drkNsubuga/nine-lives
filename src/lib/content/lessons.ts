import type { SpawnKind } from '../core/levels';
import type { HitKind, RuleId } from '../core/sim';

export interface Source {
  name: string;
  url: string;
  retrieved: string;
}
export type LessonKey = SpawnKind | HitKind | RuleId | 'zone' | 'papers' | 'hump';
export interface Lesson {
  key: LessonKey;
  /** One short line (<= 12 words) shown during the ride. */
  whisper: string;
  /** What the end screen teaches. */
  endText: string;
  /** Short label for the end screen. */
  title: string;
  source: Source;
  /** Second source when a lesson mixes a law and a statistic. */
  also?: Source;
}

const RETRIEVED = '2026-11-29';
/** World Health Organization fact sheet (statistics verified on retrieval). */
const WHO: Source = {
  name: 'WHO, Road traffic injuries fact sheet',
  url: 'https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries',
  retrieved: RETRIEVED,
};
/** Uganda Law Reform Commission plain-language guide to the Traffic and Road Safety Act, 1998. */
const ULRC: Source = {
  name: 'ULRC, A Guide to Road Use and Control of Traffic (Traffic and Road Safety Act, 1998)',
  url: 'https://ulrc-publications.s3.amazonaws.com/A+Guide+to+Road+Use+and+Control+of+Traffic+(Pocket+Siz)+E.pdf',
  retrieved: RETRIEVED,
};
/** Statutory Instrument 2023 No. 34, Motorcycles and Motorised Tricycles (Amendment) Regulations. */
const SI34: Source = {
  name: 'Uganda S.I. 2023 No. 34, Motorcycles and Motorised Tricycles (Amendment) Regulations',
  url: 'https://works.go.ug/wp-content/uploads/2026/04/Traffic-and-Road-Safety-Motorcycles-and-Motorised-Tricycles-Amendment-Regulations-2023.pdf',
  retrieved: RETRIEVED,
};

/** Police emergency numbers in Uganda (free), as published by MTN Uganda. */
const POLICE: Source = { name: 'MTN Uganda, emergency numbers (Police 999 and 112, free)', url: 'https://www.mtn.com/country/uganda/', retrieved: RETRIEVED };

const L = (key: LessonKey, title: string, whisper: string, endText: string, source: Source, also?: Source): Lesson => ({ key, title, whisper, endText, source, ...(also ? { also } : {}) });

export const LESSONS: Record<LessonKey, Lesson> = {
  pothole: L('pothole', 'Potholes', 'Watch the road ahead. Slow before the dark patches.',
    'The condition of the road shapes how safe it is for riders. Scan ahead, and ease off early on broken tarmac.', WHO),
  overloaded: L('overloaded', 'Overloaded bodas', 'Give crowded bodas room. They sway and stop slowly.',
    'A rider and a passenger must each wear a helmet at all times. Higher speed raises both the chance and the severity of a crash.', ULRC, WHO),
  wrongway: L('wrongway', 'Wrong-way riders', 'Stay in your lane. Expect riders coming the wrong way.',
    'Drifting into another lane is prohibited. Slower speeds give everyone more time to react.', ULRC),
  pedestrian: L('pedestrian', 'People on the road', 'Slow near crossings. People step out without warning.',
    'The risk of death for a pedestrian rises sharply with speed: 4.5 times from 50 to 65 km/h.', WHO),
  helmet: L('helmet', 'Helmets', 'A helmet, correctly fastened, is your best protection.',
    'Riders and passengers must wear and fasten a helmet that meets national standards. Correct use can cut the risk of death by more than 6 times and brain injury by up to 74%.', SI34, WHO),
  matatu: L('matatu', 'Stopping matatus', 'Matatus stop without warning. Keep your distance.',
    'Keep enough distance to stop. Every 1% rise in average speed raises fatal crash risk by about 4%.', WHO),
  bus: L('bus', 'Buses', 'Buses are wide and stop often. Be patient behind them.',
    'Overtaking carelessly is prohibited. Wait for room instead of squeezing past.', ULRC),
  truck: L('truck', 'Trucks', 'Trucks need a long way to stop. Never squeeze past.',
    'Overtaking carelessly is prohibited, and so is driving on the road shoulders. Pass with room, on the right.', ULRC),
  tractor: L('tractor', 'Slow tractors', 'Slow tractor ahead. Wait, then pass with room.',
    'Overtaking carelessly is prohibited. Check the road is clear before you pull out.', ULRC),
  taxi: L('taxi', 'Cutting-in taxis', 'Check behind before you change lane.',
    'Drifting into another lane and overtaking carelessly are both prohibited. Look before you move.', ULRC),
  police: L('police', 'Police checkpoints', 'Police ahead. Slow down and stop when signalled.',
    'A police officer can stop you and ask for your driving licence. Slow down early and follow instructions.', ULRC),
  animal: L('animal', 'Animals on the road', 'Animals cross without warning. Slow and watch.',
    'People responsible for cattle, dogs and other animals must keep them under control on the road (Section 134).', ULRC),
  snatcher: L('snatcher', 'Bag snatchers', 'Snatcher behind you. Flash your light. Ride to a lit place.',
    'If someone follows you, flash your headlight and ride on to a lit, busy place. You can call the police free on 999 or 112.', POLICE),
  roadblock: L('roadblock', 'Fake roadblocks', 'Do not stop at a block you do not trust. Ride on.',
    'If something feels wrong, ride on to a lit, busy place and call the police free on 999 or 112.', POLICE),
  decoy: L('decoy', 'Stranded decoys', 'A waving stranger at night? Do not stop. Ride on.',
    'If something feels wrong, ride on to a lit, busy place and call the police free on 999 or 112.', POLICE),
  offroad: L('offroad', 'Leaving the road', 'Stay on the road. The verge is not a lane.',
    'Driving on the road shoulders is prohibited. Slow before bends, especially on wet or muddy roads.', ULRC),
  redlight: L('redlight', 'Red lights', 'Red light. Stop and wait for green.',
    'Disobeying traffic signs is prohibited. A red light is not a suggestion.', ULRC),
  checkpoint: L('checkpoint', 'Police checkpoints', 'Police ahead. Slow down and stop when signalled.',
    'A police officer can stop you and ask for your driving licence. Slow down early and follow instructions.', ULRC),
  left_overtake: L('left_overtake', 'Passing on the left', 'Pass on the right. Never squeeze up the left.',
    'Overtaking carelessly is prohibited, and so is driving along the road shoulders. Pass with room, on the right.', ULRC),
  papers: L('papers', 'Permit and insurance', 'Carry your permit. Keep your insurance valid.',
    'Every driver must hold a valid driving licence and valid motor insurance, and carry a copy of the licence. A police officer may stop you and ask for both.', ULRC),
  oncoming: L('oncoming', 'Riding against traffic', 'Keep left. The two right lanes carry oncoming traffic.',
    'Uganda drives on the left. Drifting into another lane and overtaking carelessly are prohibited: pass in the right-hand lane of your own side, and never cross the centre line into oncoming traffic.', ULRC),
  speeding: L('speeding', 'Speeding at junctions', 'Mpola. Slow down at the junction.', // TODO(review-lg)
    'Driving beyond the speed limit is a crime. Every 1% rise in average speed raises fatal crash risk by about 4%.', WHO),
  school_speeding: L('school_speeding', 'Speeding near schools', 'School ahead. Go slowly. Watch for people.',
    'Speed decides how badly people are hurt. Fatal crash risk climbs about 4% for every 1% rise in average speed.', WHO),
  zebra_speeding: L('zebra_speeding', 'Zebra crossings', 'Stop for people on the crossing.',
    'Driving without stopping for pedestrians at a zebra crossing is prohibited.', ULRC),
  roundabout_speeding: L('roundabout_speeding', 'Roundabouts', 'Roundabout ahead. Slow to thirty. Give way.',
    'At a roundabout people cross every arm and traffic already in the circle has priority. Slow down, look right, give way. Every 1% rise in average speed raises fatal crash risk by about 4%.', WHO),
  hump: L('hump', 'Speed humps', 'Hump ahead. Walking pace over it.',
    'Humps stand where people cross: schools, crossings, trading centres. Hit one fast and you lose control. Every 1% rise in average speed raises fatal crash risk by about 4%.', WHO),
  zone: L('zone', 'Haunted junctions', 'Ghosts ahead. Slow to thirty.',
    'Every 1% rise in average speed raises fatal crash risk by about 4%.', WHO),
};

export function lessonForHit(kind: string | null | undefined): Lesson {
  if (kind && kind in LESSONS) return LESSONS[kind as LessonKey];
  return LESSONS.helmet;
}

/** The lesson to teach at the end of a ride: the rule broken most often, else the hazard that cost the most lives. */
export function lessonForRide(hitCounts: Record<string, number>, violations: Record<string, number>): Lesson {
  const top = (rec: Record<string, number>) => Object.entries(rec).sort((a, b) => b[1] - a[1])[0];
  const v = top(violations);
  const h = top(hitCounts);
  if (v && (!h || v[1] >= h[1])) return lessonForHit(v[0]);
  if (h) return lessonForHit(h[0]);
  return LESSONS.zone;
}
