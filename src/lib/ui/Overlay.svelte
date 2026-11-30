<script lang="ts">
  import { onMount } from 'svelte';
  import { getLevel, starsFor } from '../core/levels';
  import type { RideResult } from '../../game';
  import { shareCard } from './share-card';
  import RuleIcon from './RuleIcon.svelte';
  import Paged from './Paged.svelte';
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
  let zoom = $state<string | null>(null);
  const level = $derived(getLevel(result.levelId));
  const lesson = $derived(lessonForRide(result.hitCounts, result.violations));
  const rules = $derived(Object.entries(result.violations).filter(([, n]) => n > 0));
  const stars = $derived(result.won ? Math.max(1, starsFor(result.lives)) : 0);
  let btn: HTMLButtonElement | undefined = $state();
  onMount(() => {
    btn?.focus();
    // the narrator names the costliest mistake, so the lesson is heard as well as read
    const worst = costs[0];
    if (worst) setTimeout(() => onannounce?.(worst.kind), 900);
  });
  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' && document.activeElement?.tagName !== 'A') { e.preventDefault(); onagain(); }
  }
</script>

<svelte:window onkeydown={key} />
{#if zoom}<button class="zoom" onclick={() => (zoom = null)} aria-label="Close evidence"><img src={zoom} alt="The moment the rule was broken" /><span>Evidence, captured when it happened. Tap to close.</span></button>{/if}
<section class="end fadein" class:win={result.won} aria-labelledby="t">
  <div class="card">
    <h2 id="t">{result.won ? 'Delivered' : 'You joined the ghosts'}</h2>
    <p class="score"><b>{result.score}</b> pts{#if result.best} · <span class="best">new best</span>{/if}</p>
    <p class="meta"><span class="stars" aria-label="{stars} of 3 stars">{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</span> You now have ◈ {result.points}. <a href="#/garage">Spend them in the garage</a>.</p>
    <p class="meta">{level.name} · {result.lives} of 9 lanterns left · {result.zonesPassed} haunted junctions passed</p>
    {#if !result.won && result.worst}<p class="meta">Most lives lost to: <b>{result.worst}</b></p>{/if}
    <div class="tally" aria-label="Points">
      <span>Earned <b>+{result.earned}</b></span><span class="neg">Penalties <b>−{result.penalty}</b></span><span>Net <b class:neg={result.net < 0}>{result.net >= 0 ? '+' : '−'}{Math.abs(result.net)}</b></span>
    </div>
    <Paged label="Ride report" col="19rem" gap={18}>
    {#if costs.length}
      <h3 class="ch">What it cost you</h3>
      <ul class="costs">
        {#each costs as c}
          {@const l = lessonOf(c.kind)}
          <li>
            <RuleIcon kind={c.kind} />
            <div class="what">
              <b>{LABEL[c.kind]}</b>{#if c.count > 1} <span class="x">×{c.count}</span>{/if}
              <small>“{l.whisper}” <a href={l.source.url} target="_blank" rel="noopener noreferrer">source</a></small>
            </div>
            {#if shot(c.kind)}<button class="ev" onclick={() => (zoom = shot(c.kind) ?? null)} aria-label="Evidence: {LABEL[c.kind]}"><img src={shot(c.kind)} alt="" /></button>{/if}
            <span class="cost">−{c.cost}</span>
          </li>
        {/each}
      </ul>
      {#if result.stolen.length}<p class="meta warn">Stolen: {result.stolen.join(', ')}. Replace {result.stolen.length > 1 ? 'them' : 'it'} in the garage.</p>{/if}
    {:else if rules.length === 0}<p class="meta clean">Clean ride: no rules broken.</p>{/if}
    <div class="keep"><p class="meta"><b>{lesson.title}</b></p>
    <p class="lesson">{lesson.endText}</p>
    <p class="src"><a href={lesson.source.url} target="_blank" rel="noopener noreferrer">{lesson.source.name}</a>{#if lesson.also}; <a href={lesson.also.url} target="_blank" rel="noopener noreferrer">{lesson.also.name}</a>{/if}</p></div>
    <p class="real">Real riders don't get nine lives.</p>
    </Paged>
    <div class="actions">
      <button class="btn primary" bind:this={btn} onclick={onagain}>Ride again</button>
      <button class="btn ghost" onclick={() => shareCard({ won: result.won, lives: result.lives, level: level.name, url: location.origin + location.pathname })}>Share card</button>
      <a class="btn" href="#/">Menu</a>
    </div>
  </div>
</section>

<style>
  /* the report always fits the screen: summary on top, the cost list and lesson turn pages, the buttons stay at the bottom */
  .end { position: absolute; inset: 0; display: grid; place-items: center; background: radial-gradient(ellipse at center, #0b0d14cc, #0b0d14f0); overflow: hidden;
    padding: calc(clamp(6px, 2dvh, 16px) + env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) calc(clamp(6px, 2dvh, 16px) + env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left)); }
  .end.win { background: radial-gradient(ellipse at center, #3a2a1acc, #1a1428f0); }
  .card { width: min(100%, 44rem); max-height: 100%; display: flex; flex-direction: column; text-align: center; padding: clamp(26px, 6dvh, 44px) clamp(12px, 3vw, 26px) clamp(10px, 2.5dvh, 24px); border: 1px solid color-mix(in srgb, var(--bone) 30%, transparent); border-radius: 46% 46% 10px 10px / 18% 18% 10px 10px; background: linear-gradient(180deg, #232738, #12141f); box-shadow: 0 0 80px #000, inset 0 0 40px #0008; position: relative; }
  .card::before { content: ''; position: absolute; left: 50%; top: 12px; width: 6px; height: 22px; margin-left: -3px; background: var(--lantern); border-radius: 3px; box-shadow: 0 0 18px var(--lantern); animation: flicker 4s infinite; }
  .win .card { background: linear-gradient(180deg, #4a3a2e, #241a2a); }
  h2 { font-size: clamp(1.4rem, min(6vw, 7dvh), 2.6rem); color: var(--lantern); text-shadow: 0 0 22px #ffb54766; }
  .score { margin: 4px 0; font: 600 1.4rem var(--font-title); color: var(--bone); }
  .best { color: var(--ghost); font-style: italic; }
  .meta a { color: var(--ghost); }
  .stars { font-size: 1.8rem; letter-spacing: .3em; color: var(--lantern); margin: 6px 0; }
  .meta { margin: 4px 0; opacity: .9; }
  .lesson { margin: 6px 0 4px; font-style: italic; color: var(--ghost); font-family: var(--font-display); font-size: 1.1rem; }
  .src { margin: 0 0 12px; font-size: .85rem; } .src a { color: color-mix(in srgb, var(--bone) 75%, transparent); }
  .real { margin: 8px 0 0; font: italic 600 1.05rem var(--font-display); color: var(--bone); }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
  a.btn { text-decoration: none; display: inline-grid; place-items: center; }
  .tally { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; margin: 6px 0; font-size: .95rem; }
  .tally .neg, .tally b.neg { color: var(--ember); }
  .ch { font-size: .95rem; letter-spacing: .1em; text-transform: uppercase; color: var(--ghost); margin: 0 0 6px; }
  .costs { list-style: none; padding: 0; margin: 0; text-align: left; }
  .costs li { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 12px; background: #ffffff0b; border: 1px solid #ff5a3c33; }
  .what { flex: 1; display: grid; gap: 2px; }
  .what small { opacity: .85; font-family: var(--font-display); font-style: italic; } .what a { color: var(--ghost); }
  .x { color: var(--lantern); }
  .cost { font: 600 1.05rem var(--font-title); color: var(--ember); white-space: nowrap; }
  .ev { padding: 0; border: 1px solid #ffffff33; border-radius: 6px; overflow: hidden; width: 64px; height: 40px; background: #000; min-height: 0; }
  .ev img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .zoom { position: fixed; inset: 0; z-index: 20; display: grid; place-content: center; gap: 8px; background: #000d; border: 0; color: var(--bone); }
  .zoom img { width: min(92vw, 720px); border-radius: 10px; image-rendering: auto; }
  .warn { color: var(--ember); } .clean { color: var(--ghost); }
  .card > :global(*:not(.paged)) { flex: none; }
  .card > :global(.paged) { min-height: 6rem; }
  .costs li { break-inside: avoid; margin-bottom: 6px; }
  .actions { padding-top: clamp(6px, 1.5dvh, 12px); }
  @media (max-height: 520px) {
    .card::before { top: 6px; height: 14px; }
    .meta { font-size: .88rem; margin: 2px 0; }
    .score { font-size: 1.15rem; margin: 0; }
    .stars { font-size: 1.1rem; }
  }
</style>
