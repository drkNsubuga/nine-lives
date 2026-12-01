<script lang="ts">
  /**
   * The haunting that teaches: fog creeps in from the edges, pale hands reach for the rider, the screen pulses with the
   * heartbeat, all in proportion to real danger (core/dread.ts). A carved line says what the danger is and how to end it,
   * so the fear always points at the fix. Calm riding clears the screen.
   */
  import type { DreadCause } from '../core/dread';
  import GhostFigure from './GhostFigure.svelte';
  interface Props { level: number; cause: DreadCause; blackSpot: number; respected: boolean; reduced: boolean; scare?: number; nod?: number; day?: boolean }
  let { level, cause, blackSpot, respected, reduced, scare = 0, nod = 0, day = false }: Props = $props();
  const WHY: Record<DreadCause, [string, string]> = {
    none: ['', ''],
    collision: ['Something in your path', 'Brake, or change lane'],
    speed: ['Too fast for this place', 'Slow to the limit'],
    bend: ['Too fast for the bend', 'Brake before it, not in it'],
    redlight: ['Red light ahead', 'Stop at the line'],
    hump: ['Speed hump ahead', 'Walking pace over it'],
    oncoming: ['Wrong side of the road', 'Keep left'],
    blackspot: ['People died here', 'Slow down. Let them rest'],
    lives: ['Few lanterns left', 'Ride gently'],
  };
  const HANDS: [number, number][] = [[-1, 70], [1, 64], [-1, 30], [1, 26]];
  const why = $derived(WHY[cause]);
  const period = $derived(1.0 - 0.58 * level);
  const show = $derived(level > 0.28 && cause !== 'none');
</script>

<div class="veil" class:day aria-hidden="true" style="--d:{level}; --s:{blackSpot}; --p:{period}s">
  <div class="fog"></div>
  {#if !reduced && level > 0.22}<div class="beat"></div>{/if}
  {#if level > 0.5}
    <!-- faceless pale hands, reaching in from the dark at both sides -->
    {#each HANDS as [side, y], i}
      <svg class="hand-wrap" class:r={side > 0} style="top:{y}%; opacity:{Math.min(1, (level - 0.5) * 2.4) * (i < 2 ? 0.9 : 0.55)}" viewBox="-8 -8 32 16" aria-hidden="true">
        <path class="hand" style="animation-delay:{i * -0.7}s" d="M-6 0 C2 -2 8 -3 12 -2 L18 -5 C19 -5.5 20 -4.5 19 -4 L14 -1 L21 -2 C22 -2 22 -1 21 -0.6 L14 0.4 L20 1.6 C21 2 20.6 3 19.6 2.8 L13 1.8 L17 4 C18 4.6 17 5.4 16 5 L10 2.4 C6 3 2 3 -6 2.4 Z" />
      </svg>
    {/each}
  {/if}
  {#if blackSpot > 0.05}<div class="drain" class:calm={respected}></div>{/if}
</div>
{#key scare}{#if scare > 0}
  <!-- rode through a black spot too fast: the ghost fills the screen for a moment -->
  <div class="scare" class:still={reduced} aria-hidden="true">
    <div class="fig"><GhostFigure /></div>
  </div>
  <p class="verdict bad" role="alert"><b>Too fast</b><span>lives were lost here</span></p>
{/if}{/key}
{#key nod}{#if nod > 0}<p class="verdict good" role="status"><b>They let you pass</b><span>you slowed for them</span></p>{/if}{/key}
{#if show}
  <p class="why" role="status" style="--d:{level}"><span>{why[0]}</span><b>{why[1]}</b></p>
{/if}

<style>
  .veil { position: absolute; inset: 0; pointer-events: none; }
  .fog { position: absolute; inset: 0; opacity: calc(var(--d) * 0.95 + var(--s) * 0.25);
    background: radial-gradient(ellipse 70% 62% at 50% 52%, transparent calc(70% - var(--d) * 32%), #0a1716cc calc(92% - var(--d) * 20%), #020606f2 100%); transition: opacity .4s; }
  /* the heartbeat: a dark crimson edge that throbs, never a red wash over the road */
  .day .fog { opacity: calc(var(--d) * 0.55 + var(--s) * 0.15); background: radial-gradient(ellipse 70% 62% at 50% 52%, transparent calc(70% - var(--d) * 32%), #dfe8ebb0 calc(92% - var(--d) * 20%), #eef3f4e0 100%); }
  .day .drain { opacity: calc(var(--s) * .2); }
  .beat { position: absolute; inset: 0; box-shadow: inset 0 0 calc(40px + var(--d) * 70px) calc(var(--d) * 8px) #4a0606; opacity: 0; animation: beat var(--p) infinite; }
  @keyframes beat { 0% { opacity: calc(var(--d) * .75); } 16% { opacity: calc(var(--d) * .15); } 28% { opacity: calc(var(--d) * .55); } 55%, 100% { opacity: 0; } }
  .hand-wrap { position: absolute; left: 0; width: clamp(90px, 16vw, 200px); height: auto; aspect-ratio: 2; transform: translateY(-50%); filter: blur(.6px); }
  .hand-wrap.r { left: auto; right: 0; transform: translateY(-50%) scaleX(-1); }
  .hand { fill: #cfe9e3; opacity: .55; filter: drop-shadow(0 0 1.5px #7fe0d0); animation: reach 3.2s ease-in-out infinite alternate; transform-box: fill-box; }
  @keyframes reach { from { transform: translateX(-4px); } to { transform: translateX(3px); } }
  /* black spot: the night loses its colour and turns ghost-teal */
  .drain { position: absolute; inset: 0; opacity: calc(var(--s) * .55); background: linear-gradient(#0d2a2a66, #0d2a2a22 40%, #0d2a2a88); mix-blend-mode: color; transition: opacity .6s; }
  .drain.calm { opacity: calc(var(--s) * .3); }
  .why { position: absolute; left: 50%; top: 20%; transform: translateX(-50%); margin: 0; display: grid; gap: 2px; text-align: center; pointer-events: none;
    font-family: var(--font-display); color: #e6f6f2; text-shadow: 0 0 12px #7fe0d0, 0 2px 4px #000; opacity: calc(0.4 + var(--d) * 0.6); letter-spacing: .04em; }
  .why span { font-size: clamp(.9rem, 2.4vmin, 1.1rem); font-style: italic; opacity: .85; }
  @media (max-aspect-ratio: 3/4) { .why { top: 52%; } }
  .why b { font: 600 clamp(1.15rem, 4vmin, 1.7rem) var(--font-title); letter-spacing: .12em; text-transform: uppercase; color: #fff; }
  .scare { position: absolute; inset: 0; pointer-events: none; display: grid; place-items: end center; background: radial-gradient(ellipse at 50% 60%, #cfe9e355, #02060600 60%); animation: scare 1.1s ease-out forwards; }
  .scare .fig { height: 96%; aspect-ratio: 1 / 2; opacity: .9; }
  .scare .fig :global(svg) { width: 100%; height: 100%; }
  @keyframes scare { 0% { opacity: 0; transform: scale(.6) translateY(20%); } 12% { opacity: 1; transform: scale(1.15); } 70% { opacity: .7; } 100% { opacity: 0; transform: scale(1.4); } }
  .scare.still { animation: scareStill 1.1s ease-out forwards; } @keyframes scareStill { 0%, 60% { opacity: .5; } 100% { opacity: 0; } }
  .verdict { position: absolute; left: 50%; top: 44%; transform: translateX(-50%); margin: 0; display: grid; gap: 2px; text-align: center; pointer-events: none; animation: verdict 3.4s ease-out forwards; }
  .verdict b { font: 700 clamp(1.4rem, 6vmin, 2.6rem) var(--font-title); letter-spacing: .14em; text-transform: uppercase; }
  .verdict span { font: italic clamp(1rem, 3vmin, 1.3rem) var(--font-display); }
  .verdict.bad { color: #fff; text-shadow: 0 0 16px #c8102e, 0 2px 4px #000; }
  .verdict.good { color: #dffaf3; text-shadow: 0 0 18px #7fe0d0, 0 2px 4px #000; }
  @keyframes verdict { 0% { opacity: 0; } 10%, 70% { opacity: 1; } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .hand { animation: none; } }
</style>
