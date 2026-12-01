<script lang="ts">
  /**
   * The nine lanterns. They flicker harder as danger rises (dread), and a lantern that goes out lets go a curl of
   * smoke that rises away: a life, leaving.
   */
  interface Props { lives: number; max?: number; dread?: number }
  let { lives, max = 9, dread = 0 }: Props = $props();
  let prev = $state(9);
  let started = false;
  let smoke = $state<{ i: number; id: number }[]>([]);
  let nid = 0;
  $effect(() => {
    const now = lives;
    if (!started) { started = true; prev = now; return; }
    if (now < prev) for (let i = now; i < prev; i++) { const id = ++nid; smoke = [...smoke, { i, id }]; setTimeout(() => (smoke = smoke.filter((s) => s.id !== id)), 2200); }
    prev = now;
  });
</script>

<div class="row" role="img" aria-label="{lives} of {max} lives left" style="--fl:{Math.max(0.6, 4 - dread * 3.4)}s">
  {#each Array(max) as _, i}
    <span class="slot">
      <svg class="lantern" class:lit={i < lives} viewBox="0 0 24 34" width="22" height="31" aria-hidden="true">
        <rect x="9" y="1" width="6" height="4" rx="1" class="cap" />
        <path d="M6 7h12l2 8v8l-2 5H6l-2-5v-8z" class="glass" />
        <path d="M12 12c3 3 3 7 0 10-3-3-3-7 0-10z" class="flame" />
        <rect x="7" y="28" width="10" height="3" rx="1" class="cap" />
      </svg>
      {#each smoke.filter((s) => s.i === i) as s (s.id)}
        <svg class="smoke" viewBox="0 0 20 60" aria-hidden="true"><path d="M10 58 C2 48 18 40 10 30 C2 20 16 12 10 2" /></svg>
      {/each}
    </span>
  {/each}
</div>

<style>
  .row { display: flex; gap: 3px; }
  .slot { position: relative; display: inline-block; }
  .lantern { transition: opacity 600ms ease, filter 600ms ease; opacity: .28; filter: grayscale(1) brightness(.6); display: block; }
  .lantern.lit { opacity: 1; filter: drop-shadow(0 0 5px var(--lantern)); animation: flicker var(--fl) infinite; }
  .slot:nth-child(3n) .lantern.lit { animation-delay: -1.3s; }
  .slot:nth-child(3n+1) .lantern.lit { animation-delay: -2.6s; }
  .cap { fill: #3a3228; }
  .glass { fill: color-mix(in srgb, var(--lantern) 22%, #1a1208); stroke: #5a4a30; stroke-width: 1; }
  .flame { fill: var(--lantern); }
  .lantern:not(.lit) .flame { fill: #4a3a28; }
  .smoke { position: absolute; left: 1px; bottom: 60%; width: 20px; height: 60px; overflow: visible; pointer-events: none; }
  .smoke path { fill: none; stroke: #cfd8d6; stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 70; stroke-dashoffset: 70; animation: smoke 2.2s ease-out forwards; }
  @keyframes smoke { 0% { stroke-dashoffset: 70; opacity: .9; transform: translateY(0); } 60% { stroke-dashoffset: 0; opacity: .5; } 100% { stroke-dashoffset: 0; opacity: 0; transform: translateY(-26px) scaleX(1.6); } }
  @media (prefers-reduced-motion: reduce) { .smoke { display: none; } .lantern.lit { animation: none; } }
</style>
