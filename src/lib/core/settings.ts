export type SoundChoice = 'ask' | 'sound' | 'silent';
export type CaptionMode = 'auto' | 'on' | 'off';
export type Quality = 'auto' | 'low' | 'medium' | 'high';
export type MotionMode = 'system' | 'reduced' | 'full';
/** Time of day for the ride: the haunted night (default) or daylight. ('dawn' from older saves reads as day.) */
export type ThemeChoice = 'night' | 'day';
/** Phone controls: gestures (hold to ride, swipe to steer and brake) or on-screen buttons. */
export type TouchChoice = 'swipe' | 'buttons';

export interface Settings {
  v: 1;
  sound: SoundChoice;
  /** Volumes 0..1. */
  master: number;
  music: number;
  sfx: number;
  voice: number;
  voiceOn: boolean;
  /** Preferred speech voice (voiceURI), or null for the best available English voice. */
  voiceUri: string | null;
  /** auto = captions appear only when sound is off or no voice is available. */
  captions: CaptionMode;
  quality: Quality;
  dataLight: boolean;
  haptics: boolean;
  motion: MotionMode;
  theme: ThemeChoice;
  touch: TouchChoice;
  /** Name of the player's own background track, if one is loaded. */
  customMusic: string | null;
  customMusicOn: boolean;
  /** Road the RIDE button starts (1..3). */
  lastLevel: number;
}

export const DEFAULT_SETTINGS: Settings = {
  v: 1, sound: 'ask', master: 1, music: 0.7, sfx: 0.9, voice: 1, voiceOn: true, voiceUri: null,
  captions: 'auto', quality: 'auto', dataLight: false, haptics: true, motion: 'system', theme: 'night', touch: 'swipe', customMusic: null, customMusicOn: true, lastLevel: 2,
};

const KEY = 'nine-lives:settings';
const vol = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);

/** Tolerant parse: unknown, corrupt or out-of-range values fall back to defaults. Never throws. */
export function parseSettings(raw: string | null): Settings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const o = JSON.parse(raw) as Record<string, unknown> | null;
    if (!o || typeof o !== 'object') return { ...DEFAULT_SETTINGS };
    const d = DEFAULT_SETTINGS;
    return {
      v: 1,
      sound: pick(o.sound, ['ask', 'sound', 'silent'], d.sound),
      master: vol(o.master, d.master),
      music: vol(o.music, d.music),
      sfx: vol(o.sfx, d.sfx),
      voice: vol(o.voice, d.voice),
      voiceOn: typeof o.voiceOn === 'boolean' ? o.voiceOn : d.voiceOn,
      voiceUri: typeof o.voiceUri === 'string' ? o.voiceUri.slice(0, 300) : null,
      captions: pick(o.captions, ['auto', 'on', 'off'], d.captions),
      quality: pick(o.quality, ['auto', 'low', 'medium', 'high'], d.quality),
      dataLight: o.dataLight === true,
      haptics: typeof o.haptics === 'boolean' ? o.haptics : d.haptics,
      motion: pick(o.motion, ['system', 'reduced', 'full'], d.motion),
      theme: o.theme === 'dawn' ? 'day' : pick(o.theme, ['night', 'day'], d.theme),
    touch: pick(o.touch, ['swipe', 'buttons'], d.touch),
      customMusic: typeof o.customMusic === 'string' ? o.customMusic.slice(0, 120) : null,
      customMusicOn: typeof o.customMusicOn === 'boolean' ? o.customMusicOn : d.customMusicOn,
      lastLevel: typeof o.lastLevel === 'number' && [1, 2, 3].includes(o.lastLevel) ? o.lastLevel : d.lastLevel,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/** Whether on-screen captions should show. They are forced on when there is nothing to hear. */
export function captionsVisible(s: Pick<Settings, 'captions' | 'sound' | 'voiceOn'>, soundOn: boolean, voiceAvailable: boolean): boolean {
  if (s.captions === 'on') return true;
  if (s.captions === 'off') return false;
  return !soundOn || !s.voiceOn || !voiceAvailable;
}
