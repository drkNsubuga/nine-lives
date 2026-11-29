/** Short, calm whispers (<= 12 words). Memorial tone: no shaming. */
export const WHISPERS = {
  start: 'Nine lanterns. One passenger. Take the long way home.',
  zoneWarning: 'Ghosts ahead. Slow to thirty.',
  zoneSpeeding: 'Too fast. The lanterns flicker.',
  hit: 'A lantern goes out.',
  helmet: 'A helmet. A lantern relights.',
  lowLives: 'Only a few lanterns left. Breathe. Ease off.',
  win: 'Home. The sky is turning gold.',
  over: 'The road is quiet now.',
} as const;
export type WhisperKey = keyof typeof WHISPERS;
