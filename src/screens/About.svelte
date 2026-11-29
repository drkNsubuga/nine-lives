<script lang="ts">
  const credits = [
    ['3D world, props, bike, ghosts', 'Own work, procedural (this repo)', 'MIT'],
    ['Sound effects, ambience, music', 'Own work, synthesised in the browser with Web Audio', 'MIT'],
    ['three.js', 'three.js authors', 'MIT'],
    ['Svelte', 'Svelte contributors', 'MIT'],
    ['Road safety figures', 'World Health Organization, Road traffic injuries fact sheet', 'Cited, not redistributed'],
  ];
</script>

<main class="page">
  <a class="back" href="#/">← Menu</a>
  <h1>About &amp; credits</h1>
  <p>Nine Lives: Night Boda is a haunted boda safety game made for Kiroween 2026 with Kiro. The ghosts are memorials, not mockery.</p>
  <p>It is inspired by Ugandan boda stages, kiosks, rolex stands, mabati roofs and banana groves. All names, signs and places are fictional. People appear only as silhouettes.</p>
  <table>
    <thead><tr><th>Asset</th><th>Author</th><th>License</th></tr></thead>
    <tbody>{#each credits as c}<tr><td>{c[0]}</td><td>{c[1]}</td><td>{c[2]}</td></tr>{/each}</tbody>
  </table>
  <p class="note">A Ugandan reviewer has not yet checked the Luganda phrases ("Mpola"), signs and music. Feedback is welcome via the project's issues.</p>
  <p class="real">This is a game, not a driving test. Real riders don't get nine lives.</p>
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 24px 18px 48px; max-width: 42rem; margin: 0 auto; }
  .back, a { color: var(--ghost); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
  h1 { color: var(--lantern); margin: 8px 0 12px; }
  table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: .95rem; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #ffffff22; vertical-align: top; }
  .note { opacity: .85; font-size: .9rem; }
  .real { font: italic 600 1.05rem var(--font-display); margin-top: 24px; }
</style>
