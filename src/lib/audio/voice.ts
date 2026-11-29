import { VoiceQueue, type Line } from './voice-queue';

export interface VoiceLike {
  voiceURI: string;
  name: string;
  lang: string;
  default?: boolean;
}

const NEURAL = /natural|neural|online|enhanced|premium|aria|jenny|libby|sonia|ryan|guy|google uk|google us/i;
const REGION = ['en-GB', 'en-ZA', 'en-KE', 'en-NG', 'en-IN', 'en-AU', 'en-US'];

/** Prefer the chosen voice, then neural-sounding English voices (Edge "Natural", Google), then any English voice. */
export function pickVoice<T extends VoiceLike>(voices: readonly T[], uri: string | null): T | null {
  if (uri) {
    const chosen = voices.find((v) => v.voiceURI === uri);
    if (chosen) return chosen;
  }
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (en.length === 0) return voices[0] ?? null;
  const score = (v: T) => (NEURAL.test(v.name) ? 10 : 0) + Math.max(0, 6 - (REGION.indexOf(v.lang.replace('_', '-')) + 1 || 7)) + (v.default ? 1 : 0);
  return [...en].sort((a, b) => score(b) - score(a))[0] ?? null;
}

export interface VoiceOptions {
  onStart?: () => void;
  onEnd?: () => void;
}

/** Browser speech synthesis (the device's own voices, 0 KB). Falls back silently when none exists. */
export class Voice {
  private queue = new VoiceQueue();
  private synth: SpeechSynthesis | null = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  private voices: SpeechSynthesisVoice[] = [];
  enabled = true;
  volume = 1;
  uri: string | null = null;
  private onVoices = () => { this.voices = this.synth?.getVoices() ?? []; };

  constructor(private opts: VoiceOptions = {}) {
    if (this.synth) {
      this.onVoices();
      this.synth.addEventListener?.('voiceschanged', this.onVoices);
    }
  }

  get available(): boolean {
    return !!this.synth && (this.voices.length > 0 || (this.synth.getVoices()?.length ?? 0) > 0);
  }

  list(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0) this.onVoices();
    return this.voices.filter((v) => v.lang.toLowerCase().startsWith('en')).concat(this.voices.filter((v) => !v.lang.toLowerCase().startsWith('en')));
  }

  /** The voice that will be used, for the settings screen. */
  current(): SpeechSynthesisVoice | null {
    return pickVoice(this.voices, this.uri);
  }

  say(line: Line): void {
    if (!this.synth || !this.enabled || this.volume <= 0) return;
    const d = this.queue.push(line, performance.now());
    if (d === 'speak') this.speak(line);
    else if (d === 'interrupt') { this.synth.cancel(); this.speak(line); }
  }

  private speak(line: Line): void {
    if (!this.synth) return;
    const u = new SpeechSynthesisUtterance(line.text);
    const v = pickVoice(this.voices, this.uri);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.volume = this.volume;
    u.rate = line.pri >= 9 ? 1.12 : 1.02;
    u.pitch = 0.95;
    u.onstart = () => this.opts.onStart?.();
    u.onend = u.onerror = () => {
      const next = this.queue.end(performance.now());
      this.opts.onEnd?.();
      if (next) this.speak(next);
    };
    this.synth.speak(u);
  }

  /** Speak a sample (settings screen). */
  preview(text = 'Slow down. Nine lanterns, one passenger.'): void {
    if (!this.synth) return;
    this.synth.cancel();
    this.queue.clear();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(this.voices, this.uri);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.volume = this.volume;
    this.synth.speak(u);
  }

  stop(): void {
    this.queue.clear();
    this.synth?.cancel();
  }

  dispose(): void {
    this.stop();
    this.synth?.removeEventListener?.('voiceschanged', this.onVoices);
  }
}
