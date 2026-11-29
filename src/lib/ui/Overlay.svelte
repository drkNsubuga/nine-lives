<script lang="ts">
  import { onMount } from 'svelte';
  import { lessonForRide } from '../content/lessons';
  import { getLevel, starsFor } from '../core/levels';
  import type { RideResult } from '../../game';
  import { shareCard } from './share-card';

  interface Props { result: RideResult & { points: number; best: boolean }; onagain: () => void }
  let { result, onagain }: Props = $props();
  const level = $derived(getLevel(result.levelId));
  const lesson = $derived(lessonForRide(result.hitCounts, result.violations));
  const rules = $derived(Object.entries(result.violations).filter(([, n]) => n > 0));
  const stars = $derived(result.won ? Math.max(1, starsFor(result.lives)) : 0);
  let btn: HTMLButtonElement | undefined = $state();
  onMount(() => btn?.focus());
  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' && document.activeElement?.tagName !== 'A') { e.preventDefault(); onagain(); }
  }
</script>

<svelte:window onkeydown={key} />
<section class="end fadein" class:win={result.won} aria-labelledby="t">
  <div class="card">
    <h2 id="t">{result.won ? 'Delivered' : 'You joined the ghosts'}</h2>
    <p class="score"><b>{result.score}</b> pts{#if result.best} · <span class="best">new best</span>{/if}</p>
    <p class="meta">You now have ◈ {result.points}. <a href="#/garage">Spend them in the garage</a>.</p>
    <p class="stars" aria-label="{stars} of 3 stars">{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</p>
    <p class="meta">{level.name} · {result.lives} of 9 lanterns left · {result.zonesPassed} haunted junctions passed</p>
    {#if !result.won && result.worst}<p class="meta">Most lives lost to: <b>{result.worst}</b></p>{/if}
    {#if rules.length}<p class="meta">Rules broken: {rules.map(([k, n]) => k.replace(/_/g, ' ') + ' x' + n).join(', ')}</p>{/if}
    <p class="meta"><b>{lesson.title}</b></p>
    <p class="lesson">{lesson.endText}</p>
    <p class="src"><a href={lesson.source.url} target="_blank" rel="noopener noreferrer">{lesson.source.name}</a>{#if lesson.also}; <a href={lesson.also.url} target="_blank" rel="noopener noreferrer">{lesson.also.name}</a>{/if}</p>
    <p class="real">Real riders don't get nine lives.</p>
    <div class="actions">
      <button class="btn primary" bind:this={btn} onclick={onagain}>Ride again</button>
      <button class="btn ghost" onclick={() => shareCard({ won: result.won, lives: result.lives, level: level.name, url: location.origin + location.pathname })}>Share card</button>
      <a class="btn" href="#/">Menu</a>
    </div>
  </div>
</section>

<style>
  .end { position: absolute; inset: 0; display: grid; place-items: center; background: radial-gradient(ellipse at center, #0b0d14cc, #0b0d14f0); padding: 16px; overflow-y: auto; }
  .end.win { background: radial-gradient(ellipse at center, #3a2a1acc, #1a1428f0); }
  .card { max-width: 32rem; text-align: center; padding: 44px 26px 28px; border: 1px solid color-mix(in srgb, var(--bone) 30%, transparent); border-radius: 46% 46% 10px 10px / 18% 18% 10px 10px; background: linear-gradient(180deg, #232738, #12141f); box-shadow: 0 0 80px #000, inset 0 0 40px #0008; position: relative; }
  .card::before { content: ''; position: absolute; left: 50%; top: 12px; width: 6px; height: 22px; margin-left: -3px; background: var(--lantern); border-radius: 3px; box-shadow: 0 0 18px var(--lantern); animation: flicker 4s infinite; }
  .win .card { background: linear-gradient(180deg, #4a3a2e, #241a2a); }
  h2 { font-size: clamp(1.8rem, 6vw, 2.6rem); color: var(--lantern); text-shadow: 0 0 22px #ffb54766; }
  .score { margin: 4px 0; font: 600 1.4rem var(--font-title); color: var(--bone); }
  .best { color: var(--ghost); font-style: italic; }
  .meta a { color: var(--ghost); }
  .stars { font-size: 1.8rem; letter-spacing: .3em; color: var(--lantern); margin: 6px 0; }
  .meta { margin: 4px 0; opacity: .9; }
  .lesson { margin: 16px 0 4px; font-style: italic; color: var(--ghost); font-family: var(--font-display); font-size: 1.1rem; }
  .src { margin: 0 0 12px; font-size: .85rem; } .src a { color: color-mix(in srgb, var(--bone) 75%, transparent); }
  .real { margin: 14px 0 18px; font: italic 600 1.05rem var(--font-display); color: var(--bone); }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
  a.btn { text-decoration: none; display: inline-grid; place-items: center; }
</style>
