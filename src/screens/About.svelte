<script lang="ts">
  import { MANIFEST } from '../lib/assets/manifest';
  import PageHeader from '../lib/ui/PageHeader.svelte';
  import Paged from '../lib/ui/Paged.svelte';

  // group the shipped assets by author and licence so the list stays short; the full per-file list is CREDITS.md
  interface Row { what: string; author: string; license: string; url: string; count: number }
  const KIND: Record<string, string> = { model: 'models', texture: 'textures', audio: 'sounds', font: 'fonts' };
  const rows: Row[] = [];
  for (const e of MANIFEST) {
    const r = rows.find((x) => `${x.author}|${x.license}|${x.what}` === `${e.author}|${e.license}|${KIND[e.kind]}`);
    if (r) r.count++;
    else rows.push({ what: KIND[e.kind] ?? e.kind, author: e.author, license: e.license, url: e.url, count: 1 });
  }
  const code = [
    ['Code, procedural world, music', 'Project author, built with Kiro', 'MIT'],
    ['three.js, Svelte', 'three.js and Svelte contributors', 'MIT'],
    ['Road safety figures', 'World Health Organization, Road traffic injuries fact sheet', 'Cited, not redistributed'],
  ];
</script>

<main class="screen">
  <PageHeader title="About & credits" points={false} />
  <Paged label="About and credits" col="22rem">
  <p>Nine Lives: Night Boda is a haunted boda safety game made for Kiroween 2026 with Kiro. The ghosts are memorials, not mockery.</p>
  <p>It is inspired by Ugandan boda stages, kiosks, rolex stands, mabati roofs and banana groves. All names and places are fictional. Pedestrians are 3D adults (free CC0 and CC-BY models); riders and criminals appear only as faceless silhouettes. There are no children.</p>
  <p class="eleven">Sound effects generated with <a href="https://elevenlabs.io" target="_blank" rel="noopener">ElevenLabs (elevenlabs.io)</a>.</p>
  <h2>Credits</h2>
  <ul class="credits">
    {#each rows as r}
      <li><b>{r.count} {r.what}</b> · {#if r.url.startsWith('http')}<a href={r.url} target="_blank" rel="noopener">{r.author}</a>{:else}{r.author}{/if}<small>{r.license === 'generated-elevenlabs' ? 'ElevenLabs free plan, with attribution' : r.license}</small></li>
    {/each}
    {#each code as c}<li><b>{c[0]}</b> · {c[1]}<small>{c[2]}</small></li>{/each}
  </ul>
  <p class="note">Every file, with its source link and licence, is listed in CREDITS.md in the repository.</p>
  <p class="note">A Ugandan reviewer has not yet checked the Luganda phrases ("Mpola"), signs and music. Feedback is welcome via the project's issues.</p>
  <p class="real">This is a game, not a driving test. Real riders don't get nine lives.</p>
  </Paged>
</main>

<style>
  a { color: var(--ghost); }
  p { margin: 0 0 10px; }
  h2 { font-size: 1.05rem; color: var(--ghost); margin: 4px 0 6px; }
  .eleven { color: var(--lantern); }
  .credits { list-style: none; padding: 0; margin: 0 0 10px; font-size: .9rem; }
  .credits li { padding: 5px 0; border-bottom: 1px solid #ffffff22; line-height: 1.35; }
  .credits small { display: block; opacity: .75; }
  .note { opacity: .85; font-size: .88rem; }
  .real { font: italic 600 1.05rem var(--font-display); }
</style>
