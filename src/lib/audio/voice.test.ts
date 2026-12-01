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
