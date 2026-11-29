<script lang="ts">
  import { LESSONS } from '../lib/content/lessons';
  // one entry per distinct title (checkpoint repeats the police lesson)
  const entries = [...new Map(Object.values(LESSONS).map((l) => [l.title, l])).values()];
</script>

<main class="page">
  <a class="back" href="#/">← Menu</a>
  <h1>What the ride teaches</h1>
  <p class="intro">Short lessons from the game, with sources. No 3D needed.</p>
  {#each entries as l}
    <article>
      <h2>{l.title}</h2>
      <p class="w">“{l.whisper}”</p>
      <p>{l.endText}</p>
      <p class="s"><a href={l.source.url} target="_blank" rel="noopener noreferrer">{l.source.name}</a> (retrieved {l.source.retrieved}){#if l.also}; <a href={l.also.url} target="_blank" rel="noopener noreferrer">{l.also.name}</a>{/if}</p>
    </article>
  {/each}
  <p class="real">Real riders don't get nine lives.</p>
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 24px 18px 48px; max-width: 40rem; margin: 0 auto; }
  .back, a { color: var(--ghost); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
  h1 { margin: 8px 0; color: var(--lantern); }
  article { margin: 18px 0; padding: 14px 16px; border-left: 2px solid var(--ghost); background: color-mix(in srgb, var(--ink2) 70%, transparent); border-radius: 0 12px 12px 0; }
  h2 { font-size: 1.2rem; margin-bottom: 4px; }
  .w { font: italic 1.05rem var(--font-display); color: var(--ghost); margin: 4px 0; }
  .s { font-size: .85rem; opacity: .85; }
  .real { font: italic 600 1.05rem var(--font-display); text-align: center; margin-top: 28px; }
</style>
