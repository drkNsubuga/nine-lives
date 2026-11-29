export type MusicState = 'calm' | 'zone' | 'danger' | 'dawn';

export interface MusicInput {
  lives: number;
  inZone: boolean;
  phase: 'playing' | 'win' | 'over';
}

/** Pure mapping from game state to music state. */
export function musicState({ lives, inZone, phase }: MusicInput): MusicState {
  if (phase === 'win') return 'dawn';
  if (phase === 'over') return 'calm';
  if (lives <= 3) return 'danger';
  if (inZone) return 'zone';
  return 'calm';
}

/** Per-state layer targets (0..1): pad, melody, pulse, swell, and pad brightness (Hz). */
export interface Layers {
  pad: number;
  melody: number;
  pulse: number;
  swell: number;
  brightness: number;
}
export function layersFor(state: MusicState): Layers {
  switch (state) {
    case 'calm': return { pad: 1, melody: 1, pulse: 0, swell: 0, brightness: 700 };
    case 'zone': return { pad: 1, melody: 0.3, pulse: 0, swell: 1, brightness: 500 };
    case 'danger': return { pad: 1, melody: 0.5, pulse: 1, swell: 0, brightness: 600 };
    case 'dawn': return { pad: 1, melody: 1, pulse: 0, swell: 0, brightness: 1800 };
  }
}
