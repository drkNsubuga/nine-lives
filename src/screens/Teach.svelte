<script lang="ts">
  import { LESSONS } from '../lib/content/lessons';
  import LessonArt from '../lib/ui/LessonArt.svelte';
  import PageHeader from '../lib/ui/PageHeader.svelte';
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

<main class="screen">
  <PageHeader title="What the ride teaches" points={false} />
  <p class="intro">Swipe through {entries.length} short lessons from the game, each with its source.</p>

  <section class="carousel" aria-roledescription="carousel" aria-label="Lessons">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="track" bind:this={track} onscroll={onScroll} tabindex="0" role="group" aria-label="Lesson {index + 1} of {entries.length}">
      {#each entries as l, i}
        <article class="card" aria-roledescription="slide" aria-label="{i + 1} of {entries.length}: {l.title}" aria-hidden={i !== index}>
          <div class="art"><LessonArt kind={l.key} /></div>
          <div class="txt">
          <h2>{l.title}</h2>
          <p class="w">“{l.whisper}”</p>
          <p class="t">{l.endText}</p>
          <p class="s"><a href={l.source.url} target="_blank" rel="noopener noreferrer" tabindex={i === index ? 0 : -1}>{l.source.name}</a> (retrieved {l.source.retrieved}){#if l.also}; <a href={l.also.url} target="_blank" rel="noopener noreferrer" tabindex={i === index ? 0 : -1}>{l.also.name}</a>{/if}</p>
          </div>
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
  a { color: var(--ghost); }
  .intro { opacity: .85; margin: 0; font-size: .9rem; text-align: center; }
  .carousel { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; margin: 0 calc(-1 * max(14px, env(safe-area-inset-left))); }
  .track { flex: 1 1 auto; min-height: 0; display: flex; gap: 12px; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scroll-padding: 0 7%; padding: clamp(4px, 1.5dvh, 10px) 7%; scrollbar-width: none; outline: none; }
  .track::-webkit-scrollbar { display: none; }
  .track:focus-visible { box-shadow: inset 0 0 0 2px var(--ghost); border-radius: 16px; }
  /* the card fills the height left over: the picture shrinks first, the words keep their size */
  .card { flex: 0 0 86%; min-height: 0; display: flex; flex-direction: column; gap: 6px; scroll-snap-align: center; padding: 10px 12px; border: 1px solid #ffffff22; border-radius: 18px; background: color-mix(in srgb, var(--ink2) 82%, transparent); box-shadow: 0 10px 30px #0008; transition: opacity .3s, transform .3s; overflow: hidden; }
  .art { flex: 1 1 0; min-height: 56px; max-height: 42dvh; }
  .art :global(svg) { width: 100%; height: 100%; }
  .txt { flex: none; }
  .card[aria-hidden='true'] { opacity: .55; transform: scale(.97); }
  @media (min-width: 700px) { .card { flex-basis: 70%; } }
  /* wide and short (phones on their side): picture left, words right */
  @media (min-aspect-ratio: 4/3) { .card { flex-direction: row; } .art { flex: 0 0 42%; max-height: none; } .txt { flex: 1; min-width: 0; align-self: center; } }
  h2 { font-size: 1.15rem; margin: 0 0 2px; color: var(--bone); }
  .w { font: italic 1.02rem/1.3 var(--font-display); color: var(--ghost); margin: 2px 0; }
  .t { margin: 4px 0; line-height: 1.4; font-size: .95rem; }
  .s { font-size: .8rem; opacity: .85; margin: 0; line-height: 1.3; }
  .nav { flex: none; display: flex; align-items: center; justify-content: center; gap: 12px; padding: 0 12px; }
  .arrow { width: 44px; height: 44px; border-radius: 50%; border: 1px solid #ffffff33; background: #161a28; font-size: 1.6rem; line-height: 1; }
  .arrow:disabled { opacity: .3; }
  .dots { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; max-width: 60%; }
  .dots button { width: 10px; height: 10px; min-height: 0; padding: 0; border-radius: 50%; border: 0; background: #ffffff33; }
  .dots button.on { background: var(--lantern); box-shadow: 0 0 8px var(--lantern); }
  .count { flex: none; text-align: center; opacity: .7; font-size: .8rem; margin: 2px 0 0; }
  .real { font: italic 600 1rem var(--font-display); text-align: center; margin: 4px 0 0; }
  @media (max-height: 560px) { .intro, .real, .count { display: none; } }
  @media (prefers-reduced-motion: reduce) { .card { transition: none; } }
</style>
