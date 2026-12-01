import { VoiceQueue, type Line } from './voice-queue';
import { MANIFEST } from '../assets/manifest';
import { voiceId } from '../content/voicelines';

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
  /** Fires when a line actually starts, so captions appear in sync with the voice. */
  onLine?: (line: Line) => void;
}

/**
 * The narrator. With no voice chosen (uri null) it plays the pre-recorded ElevenLabs lines (exact timing, real voice) and
 * falls back to the browser's speech for any line not recorded. When the rider picks a browser voice in Settings, every
 * line uses that voice (before, the recordings always won, so the choice did nothing). One line at a time, through a priority queue that drops lines that would come too late.
 */
export class Voice {
  private queue = new VoiceQueue();
  private synth: SpeechSynthesis | null = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  private voices: SpeechSynthesisVoice[] = [];
  enabled = true;
  volume = 1;
  uri: string | null = null;
  private onVoices = () => { this.voices = this.synth?.getVoices() ?? []; };
  private recorded = new Map<string, HTMLAudioElement>();
  private playing: HTMLAudioElement | null = null;

  constructor(private opts: VoiceOptions = {}) {
    if (typeof Audio !== 'undefined') {
      const base = import.meta.env?.BASE_URL ?? './';
      for (const e of MANIFEST) if (e.id.startsWith('voice-')) { const a = new Audio(`${base}${e.file}`); a.preload = 'auto'; this.recorded.set(e.id, a); }
    }
    if (this.synth) {
      this.onVoices();
      this.synth.addEventListener?.('voiceschanged', this.onVoices);
    }
  }

  get available(): boolean {
    return this.recorded.size > 0 || !!this.synth && (this.voices.length > 0 || (this.synth.getVoices()?.length ?? 0) > 0);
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
    if (!this.available || !this.enabled || this.volume <= 0) return;
    const d = this.queue.push(line, performance.now());
    if (d === 'speak') this.speak(line);
    else if (d === 'interrupt') { this.halt(); this.speak(line); }
  }

  /** The situation is over (snatcher fled, ambush escaped): stop that line now. */
  cancel(key: string): void {
    if (!this.queue.cancel(key)) return;
    this.halt();
    this.opts.onEnd?.();
    const next = this.queue.end(performance.now());
    if (next) this.speak(next);
  }

  private halt(): void {
    if (this.playing) { const p = this.playing; this.playing = null; p.onended = p.onerror = null; p.pause(); p.currentTime = 0; }
    this.synth?.cancel();
  }

  private finished(): void {
    this.playing = null;
    const next = this.queue.end(performance.now());
    this.opts.onEnd?.();
    if (next) this.speak(next);
  }

  private speak(line: Line): void {
    this.opts.onLine?.(line);
    const rec = this.uri ? undefined : this.recorded.get(voiceId(line));
    if (rec) {
      this.playing = rec;
      rec.volume = Math.max(0, Math.min(1, this.volume));
      rec.currentTime = 0;
      rec.onended = rec.onerror = () => { if (this.playing === rec) this.finished(); };
      this.opts.onStart?.();
      rec.play().catch(() => { if (this.playing === rec) this.finished(); });
      return;
    }
    if (!this.synth) { this.finished(); return; }
    const u = new SpeechSynthesisUtterance(line.text);
    const v = pickVoice(this.voices, this.uri);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.volume = this.volume;
    u.rate = line.pri >= 9 ? 1.12 : 1.02;
    u.pitch = 0.95;
    u.onstart = () => this.opts.onStart?.();
    u.onend = u.onerror = () => this.finished();
    this.synth.speak(u);
  }

  /** Speak a sample (settings screen). */
  preview(text = 'Slow down. Nine lanterns, one passenger.'): void {
    const rec = this.uri ? undefined : [...this.recorded.values()][0];
    if (rec) { this.halt(); this.queue.clear(); rec.volume = this.volume; rec.currentTime = 0; void rec.play().catch(() => {}); return; }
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
    this.halt();
  }

  dispose(): void {
    this.stop();
    this.synth?.removeEventListener?.('voiceschanged', this.onVoices);
  }
}
