<script lang="ts">
  import { LESSONS } from '../lib/content/lessons';
  import LessonArt from '../lib/ui/LessonArt.svelte';
  // one entry per distinct title (checkpoint repeats the police lesson)
  const entries = [...new Map(Object.values(LESSONS).map((l) => [l.title, l])).values()];
  let track: HTMLElement;
  let index = $state(0);

  /** Swipe (native scroll-snap), arrow buttons, dots and the keyboard all move one card at a time. */
  function go(i: number) {
    const n = Math.max(0, Math.min(entries.length - 1, i));
    const card = track?.children[n] as HTMLElement | undefined;
    card?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }
  function onScroll() {
    if (!track) return;
    const w = track.clientWidth;
    index = Math.round(track.scrollLeft / Math.max(1, (track.children[0] as HTMLElement | undefined)?.offsetWidth ?? w));
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') { go(index + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { go(index - 1); e.preventDefault(); }
    else if (e.key === 'Home') { go(0); e.preventDefault(); }
    else if (e.key === 'End') { go(entries.length - 1); e.preventDefault(); }
  }
</script>

<svelte:window onkeydown={onKey} />

<main class="page">
  <a class="back" href="#/">← Menu</a>
  <h1>What the ride teaches</h1>
  <p class="intro">Swipe through {entries.length} short lessons from the game, each with its source.</p>

  <section class="carousel" aria-roledescription="carousel" aria-label="Lessons">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="track" bind:this={track} onscroll={onScroll} tabindex="0" role="group" aria-label="Lesson {index + 1} of {entries.length}">
      {#each entries as l, i}
        <article class="card" aria-roledescription="slide" aria-label="{i + 1} of {entries.length}: {l.title}" aria-hidden={i !== index}>
          <LessonArt kind={l.key} />
          <h2>{l.title}</h2>
          <p class="w">“{l.whisper}”</p>
          <p class="t">{l.endText}</p>
          <p class="s"><a href={l.source.url} target="_blank" rel="noopener noreferrer" tabindex={i === index ? 0 : -1}>{l.source.name}</a> (retrieved {l.source.retrieved}){#if l.also}; <a href={l.also.url} target="_blank" rel="noopener noreferrer" tabindex={i === index ? 0 : -1}>{l.also.name}</a>{/if}</p>
        </article>
      {/each}
    </div>
    <div class="nav">
      <button class="arrow" onclick={() => go(index - 1)} disabled={index === 0} aria-label="Previous lesson" data-sound="tab">‹</button>
      <div class="dots" role="tablist" aria-label="Choose a lesson">
        {#each entries as l, i}<button role="tab" class:on={i === index} aria-selected={i === index} aria-label={l.title} onclick={() => go(i)}></button>{/each}
      </div>
      <button class="arrow" onclick={() => go(index + 1)} disabled={index === entries.length - 1} aria-label="Next lesson" data-sound="tab">›</button>
    </div>
    <p class="count" aria-live="polite">{index + 1} / {entries.length}</p>
  </section>
  <p class="real">Real riders don't get nine lives.</p>
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 20px 0 40px; max-width: 46rem; margin: 0 auto; }
  .back, .intro, h1, .real { margin-left: 18px; margin-right: 18px; }
  .back, a { color: var(--ghost); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
  h1 { margin-top: 8px; margin-bottom: 4px; color: var(--lantern); }
  .intro { opacity: .85; margin-top: 0; }
  .track { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 7%; padding: 10px 7% 14px; scrollbar-width: none; outline: none; }
  .track::-webkit-scrollbar { display: none; }
  .track:focus-visible { box-shadow: inset 0 0 0 2px var(--ghost); border-radius: 16px; }
  .card { flex: 0 0 86%; scroll-snap-align: center; padding: 12px 14px 14px; border: 1px solid #ffffff22; border-radius: 18px; background: color-mix(in srgb, var(--ink2) 82%, transparent); box-shadow: 0 10px 30px #0008; transition: opacity .3s, transform .3s; }
  .card[aria-hidden='true'] { opacity: .55; transform: scale(.97); }
  @media (min-width: 700px) { .card { flex-basis: 70%; } }
  h2 { font-size: 1.25rem; margin: 12px 0 4px; color: var(--bone); }
  .w { font: italic 1.08rem var(--font-display); color: var(--ghost); margin: 4px 0; }
  .t { margin: 6px 0; line-height: 1.45; }
  .s { font-size: .85rem; opacity: .85; margin-bottom: 0; }
  .nav { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 0 12px; }
  .arrow { width: 48px; height: 48px; border-radius: 50%; border: 1px solid #ffffff33; background: #161a28; font-size: 1.6rem; line-height: 1; }
  .arrow:disabled { opacity: .3; }
  .dots { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; max-width: 60%; }
  .dots button { width: 10px; height: 10px; min-height: 0; padding: 0; border-radius: 50%; border: 0; background: #ffffff33; }
  .dots button.on { background: var(--lantern); box-shadow: 0 0 8px var(--lantern); }
  .count { text-align: center; opacity: .7; font-size: .85rem; margin: 6px 0 0; }
  .real { font: italic 600 1.05rem var(--font-display); text-align: center; margin-top: 22px; }
  @media (prefers-reduced-motion: reduce) { .card { transition: none; } }
</style>
