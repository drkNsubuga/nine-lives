import { describe, expect, it } from 'vitest';
import { pickVoice, type VoiceLike } from './voice';

const v = (name: string, lang: string, uri = name): VoiceLike => ({ name, lang, voiceURI: uri });

describe('pickVoice', () => {
  it('prefers a chosen voice, then neural English, then any English, then anything', () => {
    const list = [v('Microsoft David', 'en-US'), v('Microsoft Libby Online (Natural)', 'en-GB'), v('Amelie', 'fr-FR')];
    expect(pickVoice(list, 'Amelie')?.name).toBe('Amelie');
    expect(pickVoice(list, null)?.name).toBe('Microsoft Libby Online (Natural)');
    expect(pickVoice([v('Microsoft David', 'en-US'), v('Amelie', 'fr-FR')], null)?.name).toBe('Microsoft David');
    expect(pickVoice([v('Amelie', 'fr-FR')], null)?.name).toBe('Amelie');
    expect(pickVoice([], null)).toBeNull();
  });
});

describe('Voice: the voice chosen in Settings is the one heard', () => {
  it('plays the recording when no voice is chosen, and the chosen browser voice when one is', async () => {
    const played: string[] = [];
    const spoken: string[] = [];
    const g = globalThis as Record<string, unknown>;
    g.Audio = class { src: string; preload = ''; volume = 1; currentTime = 0; onended: (() => void) | null = null; onerror: (() => void) | null = null; constructor(s: string) { this.src = s; } play() { played.push(this.src); return Promise.resolve(); } pause() {} };
    g.SpeechSynthesisUtterance = class { voice: unknown = null; lang = ''; volume = 1; rate = 1; pitch = 1; onstart: (() => void) | null = null; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public text: string) {} };
    const voices = [{ name: 'Libby', lang: 'en-GB', voiceURI: 'libby' }];
    g.speechSynthesis = { getVoices: () => voices, speak: (u: { text: string; voice: { voiceURI: string } }) => spoken.push(`${u.voice?.voiceURI}:${u.text}`), cancel() {}, addEventListener() {}, removeEventListener() {} };
    const { Voice } = await import('./voice');
    const { VOICE } = await import('../content/voicelines');
    const a = new Voice();
    a.say(VOICE.helmet);
    expect(played.length).toBe(1);
    expect(spoken).toEqual([]);
    const b = new Voice();
    b.uri = 'libby';
    b.say(VOICE.helmet);
    expect(spoken).toEqual([`libby:${VOICE.helmet.text}`]);
    expect(played.length).toBe(1);
  });
});
