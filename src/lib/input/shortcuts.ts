/** Keyboard shortcuts shown in Settings. The bindings live in keyboard.ts (riding) and shortcutAction (game screen). */
export interface Shortcut {
  keys: string;
  does: string;
}
export const RIDING_KEYS: readonly Shortcut[] = [
  { keys: '← →  or  A D', does: 'Change lane' },
  { keys: '↑  or  W', does: 'Go faster' },
  { keys: '↓  or  S', does: 'Slow to a crawl. Keep holding to stop' },
  { keys: 'Shift  or  X  or  B', does: 'Brake to a full stop' },
  { keys: 'Space  or  F', does: 'Flash headlight (scares off snatchers)' },
  { keys: 'E  or  H', does: 'SOS call for help' },
];
export const GAME_KEYS: readonly Shortcut[] = [
  { keys: 'P  or  Esc', does: 'Pause and resume' },
  { keys: 'M', does: 'Mute and unmute' },
  { keys: 'V', does: 'Spoken warnings on and off' },
  { keys: 'R', does: 'Restart the ride (when paused or finished)' },
  { keys: 'Enter', does: 'Ride again (when finished) or resume (when paused)' },
  { keys: ',  and  .', does: 'Master volume down and up' },
];

export type ShortcutAction = 'pause' | 'mute' | 'voice' | 'restart' | 'enter' | 'volDown' | 'volUp' | null;
/** Maps a key press on the game screen to an action. Pure, so it can be tested. */
export function shortcutAction(code: string): ShortcutAction {
  switch (code) {
    case 'KeyP': case 'Escape': return 'pause';
    case 'KeyM': return 'mute';
    case 'KeyV': return 'voice';
    case 'KeyR': return 'restart';
    case 'Enter': case 'NumpadEnter': return 'enter';
    case 'Comma': return 'volDown';
    case 'Period': return 'volUp';
    default: return null;
  }
}
