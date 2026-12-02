import type { LogEntry, PenaltyKind } from './penalty';

/**
 * Rider school: when the points run very low, or a ride breaks too many rules, the next ride is a short quiz on
 * exactly those rules (passing earns points back), then a learner ride on First Light with a speed cap.
 * Pure: no randomness beyond the seed passed in.
 */
export const SCHOOL_POINTS = 100;
export const SCHOOL_RULES = 5;
export const QUIZ_LENGTH = 3;
export const QUIZ_PASS = 2;
export const QUIZ_REWARD = 50; // per correct answer
/** Learner rides are capped at this speed (units/s; 36 km/h on the gauge). */
export const LEARNER_TOP = 18;

export type SchoolStage = 'none' | 'quiz' | 'learner';
export interface School {
  stage: SchoolStage;
  /** What the rider got wrong, most costly first: the quiz is built from these. */
  topics: PenaltyKind[];
}
export const NO_SCHOOL: School = { stage: 'none', topics: [] };

/** Whether a finished ride sends the rider to school, and on what. */
export function schoolAfterRide(pointsAfter: number, log: readonly LogEntry[]): School {
  const rules = log.filter((e) => e.kind !== 'crash' && e.kind !== 'hit' && e.kind !== 'robbed');
  if (pointsAfter >= SCHOOL_POINTS && rules.length <= SCHOOL_RULES) return NO_SCHOOL;
  const counts = new Map<PenaltyKind, number>();
  for (const e of log) counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
  const topics = [...counts].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return { stage: 'quiz', topics };
}

export interface Question {
  topic: PenaltyKind | 'general';
  q: string;
  options: string[];
  answer: number;
  /** Shown after answering: why. */
  why: string;
}

const BANK: Record<PenaltyKind | 'general', Omit<Question, 'topic'>[]> = {
  redlight: [{ q: 'The light ahead turns red as you reach the stop line. What do you do?', options: ['Speed up to clear it', 'Stop at the line and wait for green', 'Slow down and roll through'], answer: 1, why: 'Red means stop at the line, every time.' }],
  checkpoint: [{ q: 'A police officer waves you down at a checkpoint.', options: ['Stop and show your permit and insurance', 'Ride past slowly', 'Turn back'], answer: 0, why: 'Police may stop you and ask for your licence and insurance.' }],
  left_overtake: [{ q: 'A slow truck is ahead in your lane. Where may you pass it?', options: ['On its left, along the shoulder', 'On its right, when the other lane is clear', 'Anywhere there is a gap'], answer: 1, why: 'Overtaking carelessly and riding on the shoulder are prohibited. Pass on the right, with room.' }],
  speeding: [{ q: 'A haunted junction sign shows 30. How fast do you ride through?', options: ['30 km/h or slower', 'As fast as traffic allows', '50 km/h'], answer: 0, why: 'Speed limits are maximums. Junctions are where crashes happen.' }],
  school_speeding: [{ q: 'You see the "Children" sign near a school. What changes?', options: ['Nothing, it is a warning only', 'Slow right down and watch for people crossing', 'Use the horn and keep your speed'], answer: 1, why: 'Near schools people cross without warning. Slow down.' }],
  roundabout_speeding: [{ q: 'You reach a roundabout with traffic already circling and people on the crossings. What do you do?', options: ['Enter fast to beat the gap', 'Slow to thirty, give way to people and to traffic in the circle', 'Hoot and keep your line'], answer: 1, why: 'People and vehicles already in the circle go first. Slow early and wait for a safe gap.' }],
  zebra_speeding: [{ q: 'Someone is waiting at a zebra crossing.', options: ['Stop and let them cross', 'Hoot so they wait', 'Pass quickly before they step out'], answer: 0, why: 'Drivers must stop for people at zebra crossings.' }],
  oncoming: [{ q: 'The road has four lanes. Which two may you ride in?', options: ['Any lane that is free', 'The two left-hand lanes; overtake in the inner one', 'The right-hand lanes when it is faster'], answer: 1, why: 'Uganda drives on the left. The two right-hand lanes carry oncoming traffic; never cross the centre line.' }],
  hump: [{ q: 'A road hump sign stands ahead near a trading centre.', options: ['Keep your speed, the bike can take it', 'Slow right down before the hump and watch for people', 'Swerve round it on the verge'], answer: 1, why: 'Humps mark places where people cross. Hit one fast and you lose control.' }],
  no_permit: [{ q: 'What must you carry when you ride?', options: ['Nothing if you ride slowly', 'A valid driving permit', 'Only your phone'], answer: 1, why: 'Every driver must hold a valid licence and carry a copy.' }],
  no_insurance: [{ q: 'Is motor insurance optional for a boda?', options: ['Yes', 'No, valid motor insurance is required', 'Only for passengers'], answer: 1, why: 'Every driver must have valid motor insurance.' }],
  crash: [{ q: 'Traffic ahead shows bright red brake lights. What do you do?', options: ['Keep your speed and swerve late', 'Slow down early and be ready to stop', 'Overtake on the left'], answer: 1, why: 'Brake lights mean the traffic is stopping. Slow early.' }],
  hit: [{ q: 'The road ahead is dark and broken. How do you ride it?', options: ['Faster, to get through it', 'Slower, watching for holes and animals', 'In the middle of the oncoming lane'], answer: 1, why: 'Slower speeds give you time to see and react.' }],
  robbed: [{ q: 'A rider pulls alongside on a dark stretch.', options: ['Stop to talk', 'Flash your light, keep moving, head for a lit place', 'Hand over your phone'], answer: 1, why: 'Keep moving toward lights and people; call for help if needed.' }],
  general: [
    { q: 'When must you and your passenger wear helmets?', options: ['Only on highways', 'On every ride, fastened', 'Only at night'], answer: 1, why: 'Helmets must be worn and fastened by rider and passenger.' },
    { q: 'A vehicle behind you hoots. What does it mean?', options: ['Speed up', 'Check your mirror and keep your line', 'Brake hard'], answer: 1, why: 'Check the mirror before you move. Sudden braking causes crashes.' },
    { q: 'Your fuel or battery is low. What is the safe plan?', options: ['Keep riding and hope', 'Stop at the next station and wait the full refill', 'Ride faster to get home sooner'], answer: 1, why: 'Running dry on a dark road leaves you stranded. Refill in time.' },
  ],
};

/** QUIZ_LENGTH questions, rules the rider broke first, then general ones. Deterministic for a seed. */
export function buildQuiz(topics: readonly PenaltyKind[], seed: number): Question[] {
  const picked: Question[] = [];
  for (const t of topics) for (const q of BANK[t] ?? []) if (picked.length < QUIZ_LENGTH) picked.push({ topic: t, ...q });
  for (const q of BANK.general) if (picked.length < QUIZ_LENGTH) picked.push({ topic: 'general', ...q });
  // rotate the options so the right answer is not always in the same place
  return picked.map((q, i) => {
    const r = (seed + i * 7) % q.options.length;
    const options = [...q.options.slice(r), ...q.options.slice(0, r)];
    return { ...q, options, answer: (q.answer - r + q.options.length) % q.options.length };
  });
}

/** Points earned back and whether the quiz is passed. */
export function markQuiz(qs: readonly Question[], answers: readonly number[]): { correct: number; passed: boolean; reward: number } {
  const correct = qs.filter((q, i) => answers[i] === q.answer).length;
  return { correct, passed: correct >= QUIZ_PASS, reward: correct * QUIZ_REWARD };
}
