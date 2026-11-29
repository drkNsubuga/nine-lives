import { MANIFEST } from '../assets/manifest';

export type SampleId = 'engine' | 'rain' | 'thunder' | 'highway' | 'hit' | 'crunch' | 'ambience';
export type Samples = Partial<Record<SampleId, AudioBuffer>>;

/** Loads the small CC0 samples after the first frame. Anything that fails to load or decode is simply missing: the procedural audio covers it. */
export async function loadSamples(ctx: AudioContext): Promise<Samples> {
  const out: Samples = {};
  const base = import.meta.env.BASE_URL ?? './';
  await Promise.all(
    MANIFEST.filter((e) => e.kind === 'audio').map(async (e) => {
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
