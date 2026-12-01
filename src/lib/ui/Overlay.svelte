<script lang="ts">
  import { onMount } from 'svelte';
  import { getLevel, starsFor } from '../core/levels';
  import type { RideResult } from '../../game';
  import { shareCard } from './share-card';
  import RuleIcon from './RuleIcon.svelte';
  import Paged from './Paged.svelte';
  import Lanterns from './Lanterns.svelte';
  import { LESSONS, lessonForHit, lessonForRide } from '../content/lessons';
  import { penaltySummary, type PenaltyKind } from '../core/penalty';

  interface Props { result: RideResult & { points: number; best: boolean }; onagain: () => void; onannounce?: (kind: PenaltyKind) => void }
  let { result, onagain, onannounce }: Props = $props();
  const LABEL: Record<PenaltyKind, string> = {
    crash: 'Crashed into traffic', hit: 'Hit something on the road', robbed: 'Robbed', redlight: 'Ran a red light', checkpoint: 'Rode through a police checkpoint',
    left_overtake: 'Passed on the left', speeding: 'Speeding at a junction', school_speeding: 'Speeding near a school', zebra_speeding: 'Too fast at a zebra crossing',
    oncoming: 'Rode against traffic', hump: 'Too fast over a speed hump', no_permit: 'No driving permit', no_insurance: 'No insurance',
  };
  const lessonOf = (k: PenaltyKind) => (k === 'crash' || k === 'hit' ? lessonForHit(result.worst) : k === 'hump' ? LESSONS.hump : k === 'robbed' ? LESSONS.snatcher : k === 'no_permit' || k === 'no_insurance' ? LESSONS.papers : LESSONS[k]);
  const costs = $derived(penaltySummary(result.log));
  const shot = (k: string) => result.evidence.find((e) => e.kind === k)?.image;
  let zoom = $state<{ src: string; label: string } | null>(null);
  const level = $derived(getLevel(result.levelId));
  // the lesson follows the costliest mistake when there is one, so the screen tells one story
  const lesson = $derived(costs[0] ? lessonOf(costs[0].kind) : lessonForRide(result.hitCounts, result.violations));
  const stars = $derived(result.won ? Math.max(1, starsFor(result.lives)) : 0);
  const sign = (n: number) => (n >= 0 ? '+' : '−') + Math.abs(n);
  let btn: HTMLButtonElement | undefined = $state();
  onMount(() => {
    btn?.focus();
    // the narrator names the costliest mistake, so the lesson is heard as well as read
    const worst = costs[0];
    if (worst) setTimeout(() => onannounce?.(worst.kind), 900);
  });
  function key(e: KeyboardEvent) {
    if (zoom && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); zoom = null; return; }
    if (e.key === 'Enter' && document.activeElement?.tagName !== 'A') { e.preventDefault(); onagain(); }
  }
</script>

<svelte:window onkeydown={key} />
{#if zoom}
  <button class="zoom" onclick={() => (zoom = null)} aria-label="Close evidence">
    <img src={zoom.src} alt="The moment it happened: {zoom.label}" />
    <span><b>{zoom.label}</b> · captured when it happened. Tap to close.</span>
  </button>
{/if}
<section class="end fadein" class:win={result.won} aria-labelledby="t">
  {#if !result.won}
    <svg class="risen" viewBox="0 0 100 120" aria-hidden="true"><path d="M50 8 c14 0 22 11 22 25 c0 9 -4 15 -7 19 l12 26 c4 9 2 20 -2 30 l-6 -8 l-5 10 l-6 -9 l-4 10 l-4 -10 l-6 9 l-5 -10 l-6 8 c-4 -10 -6 -21 -2 -30 l12 -26 c-3 -4 -7 -10 -7 -19 c0 -14 8 -25 22 -25 z" /></svg>
  {/if}
  <div class="card">
    <header class="head">
      <p class="epitaph">{result.won ? 'Home before the last lantern' : 'Here the lanterns went out'}</p>
      <h2 id="t">{result.won ? 'Delivered' : 'You joined the ghosts'}</h2>
      <p class="score"><b>{result.score}</b> <span>pts</span>{#if result.best}<em class="best">new best</em>{/if}</p>
      {#if result.won}<p class="stars" aria-label="{stars} of 3 stars">{'★'.repeat(stars)}<span class="off">{'☆'.repeat(3 - stars)}</span></p>{/if}
      <div class="lanterns"><Lanterns lives={result.lives} /></div>
      <p class="meta">{level.name} · {result.zonesPassed} haunted junction{result.zonesPassed === 1 ? '' : 's'} passed{#if !result.won && result.worst} · most lanterns lost to <b>{result.worst}</b>{/if} · <span class="purse">◈ {result.points} to spend</span></p>
      <dl class="tally">
        <div><dt>Earned</dt><dd>+{result.earned}</dd></div>
        <div class="neg"><dt>Penalties</dt><dd>−{result.penalty}</dd></div>
        <div class="net" class:neg={result.net < 0}><dt>Net</dt><dd>{sign(result.net)}</dd></div>
      </dl>
    </header>

    <Paged label="Ride report" col="20rem" gap={16}>
      {#if costs.length}
        <h3 class="ch">What it cost you <span>−{result.penalty}</span></h3>
        <ul class="costs">
          {#each costs as c}
            {@const l = lessonOf(c.kind)}
            {@const ev = shot(c.kind)}
            <li>
              <RuleIcon kind={c.kind} size={38} />
              <div class="what">
                <b>{LABEL[c.kind]}{#if c.count > 1}<span class="x"> ×{c.count}</span>{/if}</b>
                <small>“{l.whisper}” <a href={l.source.url} target="_blank" rel="noopener noreferrer">source</a></small>
              </div>
              {#if ev}<button class="ev" onclick={() => (zoom = { src: ev, label: LABEL[c.kind] })} aria-label="Evidence: {LABEL[c.kind]}"><img src={ev} alt="" /></button>{/if}
              <span class="cost">−{c.cost}</span>
            </li>
          {/each}
        </ul>
        {#if result.stolen.length}<p class="note warn">Stolen: {result.stolen.join(', ')}. Replace {result.stolen.length > 1 ? 'them' : 'it'} in the garage.</p>{/if}
      {:else}
        <p class="note clean">Clean ride: no rules broken, nothing it cost you.</p>
      {/if}
      <div class="keep lessonbox">
        <h3>Lesson · {lesson.title}</h3>
        <p class="lesson">{lesson.endText}</p>
        <p class="src"><a href={lesson.source.url} target="_blank" rel="noopener noreferrer">{lesson.source.name}</a>{#if lesson.also}; <a href={lesson.also.url} target="_blank" rel="noopener noreferrer">{lesson.also.name}</a>{/if}</p>
      </div>
    </Paged>

    <footer class="foot">
      <div class="actions">
        <button class="btn primary" bind:this={btn} onclick={onagain}>Ride again</button>
        <a class="btn" href="#/garage">Garage</a>
        <button class="btn ghost" onclick={() => shareCard({ won: result.won, lives: result.lives, level: level.name, url: location.origin + location.pathname })}>Share</button>
        <a class="btn ghost" href="#/">Menu</a>
      </div>
      <p class="real">Real riders don't get nine lives.</p>
    </footer>
    <span class="candle l" aria-hidden="true"></span><span class="candle r" aria-hidden="true"></span>
  </div>
</section>

<style>
  /* Always fits the screen: the summary and the buttons stay put, the cost list and the lesson turn pages. */
  .end { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: radial-gradient(ellipse at center, #0b0d14cc, #0b0d14f2);
    padding: calc(clamp(6px, 2dvh, 16px) + env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) calc(clamp(6px, 2dvh, 16px) + env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left)); }
  .end.win { background: radial-gradient(ellipse at center, #3a2a1acc, #1a1428f2); }
  .card { position: relative; width: min(100%, 40rem); height: min(100%, 46rem); min-height: 0; display: flex; flex-direction: column; gap: clamp(6px, 1.4dvh, 12px); text-align: center;
    padding: clamp(24px, 5dvh, 40px) clamp(12px, 3vw, 24px) clamp(8px, 2dvh, 18px); border: 1px solid color-mix(in srgb, var(--bone) 28%, transparent);
    border-radius: 46% 46% 12px 12px / 16% 16% 12px 12px;
    /* a headstone: weathered granite, moss at the foot, lit from the side by a lantern */
    background: radial-gradient(ellipse at 20% 10%, #ffffff10, transparent 50%), radial-gradient(ellipse at 80% 100%, #2f4a3266, transparent 45%),
      repeating-radial-gradient(circle at 30% 40%, #ffffff05 0 1px, transparent 1px 3px), linear-gradient(180deg, #3a3d44, #24262c 55%, #18191d);
    box-shadow: 0 0 80px #000, inset 0 0 40px #000a, inset 0 -18px 30px #0d1a0f99; }
  .card::before { content: ''; position: absolute; left: 50%; top: 10px; width: 6px; height: 20px; margin-left: -3px; background: var(--lantern); border-radius: 3px; box-shadow: 0 0 18px var(--lantern); animation: flicker 4s infinite; }
  .win .card { background: radial-gradient(ellipse at 50% 0%, #ffb5472a, transparent 55%), repeating-radial-gradient(circle at 30% 40%, #ffffff05 0 1px, transparent 1px 3px), linear-gradient(180deg, #4a4038, #2a2420); }
  /* engraved lettering: cut into the stone, light catching the lower edge */
  h2, .score b, .epitaph { text-shadow: 0 -1px 0 #000c, 0 1px 0 #ffffff22; }
  .epitaph { font: italic .9rem var(--font-display); letter-spacing: .12em; text-transform: uppercase; opacity: .7; }
  .candle { position: absolute; bottom: -2px; width: 10px; height: 26px; border-radius: 2px; background: linear-gradient(#efe6cf, #b9ad90); box-shadow: 0 0 14px #ffb54766; }
  .candle::after { content: ''; position: absolute; left: 1px; top: -13px; width: 8px; height: 13px; border-radius: 50% 50% 40% 40%; background: radial-gradient(#fff6c8, #ffb547 60%, #ff7a2a00 72%); filter: drop-shadow(0 0 6px #ffb547); animation: flicker 3s infinite; }
  .candle.l { left: 14px; } .candle.r { right: 14px; height: 20px; }
  .risen { position: absolute; left: 50%; bottom: 12%; width: min(46vw, 40dvh); transform: translateX(-50%); pointer-events: none; animation: rise 5s ease-out forwards; }
  @media (min-aspect-ratio: 4/3) { .risen { left: 84%; width: min(22vw, 46dvh); } }
  .risen path { fill: #dff7f1; opacity: .4; filter: drop-shadow(0 0 22px #7fe0d0); }
  @keyframes rise { 0% { opacity: 0; transform: translate(-50%, 30%) scale(.8); } 40% { opacity: 1; } 100% { opacity: .55; transform: translate(-50%, -38%) scale(1.05); } }
  @media (prefers-reduced-motion: reduce) { .risen { animation: none; opacity: .4; transform: translate(-50%, -30%); } .candle::after { animation: none; } }
  .head, .foot { flex: none; }
  .card > :global(.paged) { flex: 1 1 auto; min-height: 5rem; }
  .card { z-index: 1; }

  h2 { font-size: clamp(1.4rem, min(6vw, 6.5dvh), 2.4rem); line-height: 1.1; color: var(--lantern); text-shadow: 0 0 22px #ffb54766; }
  p { margin: 0; }
  .score { margin-top: 2px; font-family: var(--font-title); color: var(--bone); display: flex; align-items: baseline; justify-content: center; gap: 6px; }
  .score b { font-size: clamp(1.8rem, 6dvh, 2.6rem); line-height: 1; }
  .score span { opacity: .8; }
  .best { font-size: .8rem; color: var(--ghost); border: 1px solid var(--ghost); border-radius: 999px; padding: 1px 8px; font-style: normal; align-self: center; }
  .stars { font-size: 1.4rem; letter-spacing: .25em; color: var(--lantern); line-height: 1.1; } .stars .off { opacity: .35; }
  .lanterns { display: flex; justify-content: center; margin: 2px 0; }
  .lanterns :global(svg) { width: 15px; height: 21px; }
  .meta { opacity: .85; font-size: .88rem; }
  .tally { display: flex; justify-content: center; gap: 8px; margin: 6px 0 0; }
  .tally div { min-width: 5.5rem; padding: 4px 10px; border-radius: 10px; background: #ffffff0d; border: 1px solid #ffffff1f; }
  .tally dt { font-size: .78rem; letter-spacing: .08em; text-transform: uppercase; opacity: .75; }
  .tally dd { margin: 0; font: 700 1.1rem var(--font-title); }
  .tally .neg dd { color: var(--ember); }
  .tally .net { border-color: color-mix(in srgb, var(--lantern) 55%, transparent); }
  .tally .net:not(.neg) dd { color: var(--lantern); }

  .ch, .lessonbox h3 { font-size: .85rem; letter-spacing: .1em; text-transform: uppercase; color: var(--ghost); margin: 0 0 6px; text-align: left; }
  .ch { display: flex; justify-content: space-between; } .ch span { color: var(--ember); letter-spacing: 0; }
  .costs { list-style: none; padding: 0; margin: 0; text-align: left; }
  .costs li { break-inside: avoid; display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: 8px; padding: 5px 8px; margin-bottom: 6px; border-radius: 8px; background: #0000002e; border: 1px solid #00000055; box-shadow: inset 0 1px 3px #000a, 0 1px 0 #ffffff14; }
  .ev img { filter: sepia(.55) contrast(1.1); } /* evidence like an old photograph */
  .what { min-width: 0; display: grid; gap: 1px; }
  .what b { font-size: .92rem; line-height: 1.2; }
  .what small { opacity: .8; font: italic .82rem/1.25 var(--font-display); } .what a { color: var(--ghost); }
  .x { color: var(--lantern); }
  .cost { font: 700 1rem var(--font-title); color: var(--ember); white-space: nowrap; min-width: 2.8em; text-align: right; }
  .ev { padding: 0; border: 1px solid #ffffff33; border-radius: 6px; overflow: hidden; width: 56px; height: 34px; background: #000; min-height: 0; }
  .ev img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .note { font-size: .9rem; margin: 2px 0 8px; } .warn { color: var(--ember); } .clean { color: var(--ghost); }
  .lessonbox { text-align: left; padding: 8px 10px; border-left: 3px solid var(--ghost); background: #7fe0d00d; border-radius: 0 10px 10px 0; }
  .lesson { font: italic 1rem/1.35 var(--font-display); color: var(--bone); }
  .src { margin-top: 4px; font-size: .82rem; } .src a { color: color-mix(in srgb, var(--bone) 70%, transparent); }

  .actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  .actions .btn { flex: 0 1 auto; min-height: 44px; padding: 8px 18px; white-space: nowrap; }
  /* phones: all four on one row */
  @media (max-width: 560px) { .actions { flex-wrap: nowrap; gap: 6px; } .actions .btn { flex: 1 1 0; min-width: 0; padding: 8px 4px; font-size: .9rem; letter-spacing: .02em; } .actions .btn.primary { flex-grow: 1.4; } }
  .purse { color: var(--lantern); }
  a.btn { text-decoration: none; display: inline-grid; place-items: center; }
  .real { margin-top: 6px; font: italic 600 .95rem var(--font-display); opacity: .85; }
  .zoom { position: fixed; inset: 0; z-index: 20; display: grid; place-content: center; gap: 8px; padding: 12px; background: #000e; border: 0; color: var(--bone); }
  .zoom img { width: min(92vw, 720px); max-height: 80dvh; object-fit: contain; border-radius: 10px; }

  /* short screens: tighter summary */
  @media (max-height: 700px) { .real { display: none; } .lanterns { display: none; } .epitaph { display: none; } }
  /* wide and short (phones on their side, small laptops): summary on the left, report on the right, buttons underneath */
  @media (min-aspect-ratio: 5/4) and (max-height: 640px) {
    .card { width: min(100%, 52rem); display: grid; grid-template-columns: minmax(13rem, 17rem) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; column-gap: 16px;
      border-radius: 28px 28px 12px 12px; padding-top: clamp(14px, 3dvh, 24px); }
    .card::before { display: none; } /* the lantern would sit on the report column */
    .head { grid-column: 1; grid-row: 1; align-self: center; }
    .card > :global(.paged) { grid-column: 2; grid-row: 1; min-height: 0; }
    .foot { grid-column: 1 / -1; grid-row: 2; }
    .tally { flex-wrap: wrap; } .tally div { min-width: 4.6rem; }
  }
  @media (max-height: 420px) { .meta { display: none; } .card::before { top: 4px; height: 12px; } }
</style>
