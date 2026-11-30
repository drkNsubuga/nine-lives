<script lang="ts">
  import { MANIFEST } from '../lib/assets/manifest';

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

<main class="page">
  <a class="back" href="#/">← Menu</a>
  <h1>About &amp; credits</h1>
  <p>Nine Lives: Night Boda is a haunted boda safety game made for Kiroween 2026 with Kiro. The ghosts are memorials, not mockery.</p>
  <p>It is inspired by Ugandan boda stages, kiosks, rolex stands, mabati roofs and banana groves. All names and places are fictional. Pedestrians are 3D adults (free CC0 and CC-BY models); riders and criminals appear only as faceless silhouettes. There are no children.</p>
  <p class="eleven">Sound effects generated with <a href="https://elevenlabs.io" target="_blank" rel="noopener">ElevenLabs (elevenlabs.io)</a>.</p>
  <table>
    <thead><tr><th>Assets</th><th>Author</th><th>License</th></tr></thead>
    <tbody>
      {#each rows as r}
        <tr><td>{r.count} {r.what}</td><td>{#if r.url.startsWith('http')}<a href={r.url} target="_blank" rel="noopener">{r.author}</a>{:else}{r.author}{/if}</td><td>{r.license === 'generated-elevenlabs' ? 'ElevenLabs free plan, with attribution' : r.license}</td></tr>
      {/each}
      {#each code as c}<tr><td>{c[0]}</td><td>{c[1]}</td><td>{c[2]}</td></tr>{/each}
    </tbody>
  </table>
  <p class="note">Every file, with its source link and licence, is listed in CREDITS.md in the repository.</p>
  <p class="note">A Ugandan reviewer has not yet checked the Luganda phrases ("Mpola"), signs and music. Feedback is welcome via the project's issues.</p>
  <p class="real">This is a game, not a driving test. Real riders don't get nine lives.</p>
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 24px 18px 48px; max-width: 42rem; margin: 0 auto; }
  .back, a { color: var(--ghost); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
  h1 { color: var(--lantern); margin: 8px 0 12px; }
  .eleven { color: var(--lantern); }
  table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: .95rem; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #ffffff22; vertical-align: top; }
  .note { opacity: .85; font-size: .9rem; }
  .real { font: italic 600 1.05rem var(--font-display); margin-top: 24px; }
</style>
