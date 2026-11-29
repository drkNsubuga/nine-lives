import type { SpawnKind } from '../core/levels';

export interface Source {
  name: string;
  url: string;
  retrieved: string;
}
export interface Lesson {
  hazard: SpawnKind | 'zone';
  whisper: string;
  endText: string;
  source: Source;
}

const WHO: Source = {
  name: 'WHO, Road traffic injuries fact sheet',
  url: 'https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries',
  retrieved: '2026-11-29',
};

export const LESSONS: Record<Lesson['hazard'], Lesson> = {
  pothole: {
    hazard: 'pothole',
    whisper: 'Watch the road ahead. Slow down before the dark patches.',
    endText: 'Unsafe road surfaces raise injury risk for motorcyclists. Scan ahead and ease off early.',
    source: WHO,
  },
  overloaded: {
    hazard: 'overloaded',
    whisper: 'Give heavy loads room. They sway and stop slowly.',
    endText: 'Keep a safe gap behind loaded vehicles. Higher speeds raise both crash chance and severity.',
    source: WHO,
  },
  wrongway: {
    hazard: 'wrongway',
    whisper: 'Keep left of the lane. Expect riders coming the wrong way.',
    endText: 'Head-on closing speeds add up. Slower speeds give everyone time to react.',
    source: WHO,
  },
  pedestrian: {
    hazard: 'pedestrian',
    whisper: 'Slow near crossings. People step out without warning.',
    endText: 'Pedestrian risk of death rises sharply with speed: 4.5 times from 50 to 65 km/h.',
    source: WHO,
  },
  helmet: {
    hazard: 'helmet',
    whisper: 'A helmet worn correctly is the best protection you have.',
    endText: 'Correct helmet use can cut the risk of death by more than 6 times and brain injury by up to 74%.',
    source: WHO,
  },
  zone: {
    hazard: 'zone',
    whisper: 'Mpola. Slow down at the junction.', // TODO(review-lg)
    endText: 'Every 1% rise in average speed raises fatal crash risk by about 4%.',
    source: WHO,
  },
};
