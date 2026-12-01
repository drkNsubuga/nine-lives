import { MANIFEST } from '../assets/manifest';

export type SampleId = 'engine' | 'rain' | 'thunder' | 'highway' | 'hit' | 'crunch' | 'ambience' | 'dog' | 'goat' | 'cow';
export type Samples = Partial<Record<SampleId, AudioBuffer>>;

/** Loads the small CC0 samples after the first frame. Anything that fails to load or decode is simply missing: the procedural audio covers it. */
export async function loadSamples(ctx: AudioContext): Promise<Samples> {
  const out: Samples = {};
  const base = import.meta.env.BASE_URL ?? './';
  await Promise.all(
    MANIFEST.filter((e) => e.kind === 'audio' && !/^(ui|actor|el)-/.test(e.id)).map(async (e) => {
      try {
        const res = await fetch(`${base}${e.file}`);
        if (!res.ok) return;
        const buf = await ctx.decodeAudioData(await res.arrayBuffer());
        out[e.id.replace(/^sfx-/, '') as SampleId] = buf;
      } catch {
        /* ignore: procedural fallback */
      }
    }),
  );
  return out;
}

/** Loads manifest audio whose id starts with `prefix` (e.g. "ui-"). Missing or undecodable files are skipped. */
export async function loadNamed(ctx: AudioContext, prefix: string): Promise<Record<string, AudioBuffer>> {
  const out: Record<string, AudioBuffer> = {};
  const base = import.meta.env.BASE_URL ?? './';
  await Promise.all(
    MANIFEST.filter((e) => e.kind === 'audio' && e.id.startsWith(prefix)).map(async (e) => {
      try {
        const res = await fetch(`${base}${e.file}`);
        if (!res.ok) return;
        out[e.id.slice(prefix.length)] = await ctx.decodeAudioData(await res.arrayBuffer());
      } catch {
        /* procedural fallback */
      }
    }),
  );
  return out;
}