<script lang="ts">
  /**
   * The haunting that teaches: fog creeps in from the edges, pale hands reach for the rider, the screen pulses with the
   * heartbeat, all in proportion to real danger (core/dread.ts). A carved line says what the danger is and how to end it,
   * so the fear always points at the fix. Calm riding clears the screen.
   */
  import type { DreadCause } from '../core/dread';
  interface Props { level: number; cause: DreadCause; blackSpot: number; respected: boolean; reduced: boolean }
  let { level, cause, blackSpot, respected, reduced }: Props = $props();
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

<div class="veil" aria-hidden="true" style="--d:{level}; --s:{blackSpot}; --p:{period}s">
  <div class="fog"></div>
  {#if !reduced && level > 0.22}<div class="beat"></div>{/if}
  {#if level > 0.5}
    <svg class="hands" viewBox="0 0 100 100" preserveAspectRatio="none">
      <!-- faceless pale hands, reaching in from the dark at both sides -->
      {#each HANDS as [side, y], i}
        <g transform="translate({side < 0 ? 0 : 100} {y}) scale({side} 1)" opacity={Math.min(1, (level - 0.5) * 2.4) * (i < 2 ? 1 : 0.6)}>
          <path class="hand" style="animation-delay:{i * -0.7}s" d="M-6 0 C2 -2 8 -3 12 -2 L18 -5 C19 -5.5 20 -4.5 19 -4 L14 -1 L21 -2 C22 -2 22 -1 21 -0.6 L14 0.4 L20 1.6 C21 2 20.6 3 19.6 2.8 L13 1.8 L17 4 C18 4.6 17 5.4 16 5 L10 2.4 C6 3 2 3 -6 2.4 Z" />
        </g>
      {/each}
    </svg>
  {/if}
  {#if blackSpot > 0.05}<div class="drain" class:calm={respected}></div>{/if}
</div>
{#if show}
  <p class="why" role="status" style="--d:{level}"><span>{why[0]}</span><b>{why[1]}</b></p>
{/if}

<style>
  .veil { position: absolute; inset: 0; pointer-events: none; }
  .fog { position: absolute; inset: 0; opacity: calc(var(--d) * 0.95 + var(--s) * 0.25);
    background: radial-gradient(ellipse 70% 62% at 50% 52%, transparent calc(70% - var(--d) * 32%), #0a1716cc calc(92% - var(--d) * 20%), #020606f2 100%); transition: opacity .4s; }
  /* the heartbeat: a dark crimson edge that throbs, never a red wash over the road */
  .beat { position: absolute; inset: 0; box-shadow: inset 0 0 calc(40px + var(--d) * 70px) calc(var(--d) * 8px) #4a0606; opacity: 0; animation: beat var(--p) infinite; }
  @keyframes beat { 0% { opacity: calc(var(--d) * .75); } 16% { opacity: calc(var(--d) * .15); } 28% { opacity: calc(var(--d) * .55); } 55%, 100% { opacity: 0; } }
  .hands { position: absolute; inset: 0; width: 100%; height: 100%; }
  .hand { fill: #cfe9e3; opacity: .55; filter: drop-shadow(0 0 1.5px #7fe0d0); animation: reach 3.2s ease-in-out infinite alternate; transform-box: fill-box; }
  @keyframes reach { from { transform: translateX(-4px); } to { transform: translateX(3px); } }
  /* black spot: the night loses its colour and turns ghost-teal */
  .drain { position: absolute; inset: 0; opacity: calc(var(--s) * .55); background: linear-gradient(#0d2a2a66, #0d2a2a22 40%, #0d2a2a88); mix-blend-mode: color; transition: opacity .6s; }
  .drain.calm { opacity: calc(var(--s) * .3); }
  .why { position: absolute; left: 50%; top: 31%; transform: translateX(-50%); margin: 0; display: grid; gap: 2px; text-align: center; pointer-events: none;
    font-family: var(--font-display); color: #e6f6f2; text-shadow: 0 0 12px #7fe0d0, 0 2px 4px #000; opacity: calc(0.4 + var(--d) * 0.6); letter-spacing: .04em; }
  .why span { font-size: clamp(.9rem, 2.4vmin, 1.1rem); font-style: italic; opacity: .85; }
  .why b { font: 600 clamp(1.15rem, 4vmin, 1.7rem) var(--font-title); letter-spacing: .12em; text-transform: uppercase; color: #fff; }
  @media (prefers-reduced-motion: reduce) { .hand { animation: none; } }
</style>
