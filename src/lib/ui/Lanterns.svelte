<script lang="ts">
  interface Props { lives: number; max?: number }
  let { lives, max = 9 }: Props = $props();
</script>

<div class="row" role="img" aria-label="{lives} of {max} lives left">
  {#each Array(max) as _, i}
    <svg class="lantern" class:lit={i < lives} viewBox="0 0 24 34" width="22" height="31" aria-hidden="true">
      <rect x="9" y="1" width="6" height="4" rx="1" class="cap" />
      <path d="M6 7h12l2 8v8l-2 5H6l-2-5v-8z" class="glass" />
      <path d="M12 12c3 3 3 7 0 10-3-3-3-7 0-10z" class="flame" />
      <rect x="7" y="28" width="10" height="3" rx="1" class="cap" />
    </svg>
  {/each}
</div>

<style>
  .row { display: flex; gap: 3px; }
  .lantern { transition: opacity 600ms ease, filter 600ms ease; opacity: .28; filter: grayscale(1) brightness(.6); }
  .lantern.lit { opacity: 1; filter: drop-shadow(0 0 5px var(--lantern)); animation: flicker 4s infinite; }
  .lantern:nth-child(3n).lit { animation-delay: -1.3s; }
  .lantern:nth-child(3n+1).lit { animation-delay: -2.6s; }
  .cap { fill: #3a3228; }
  .glass { fill: color-mix(in srgb, var(--lantern) 22%, #1a1208); stroke: #5a4a30; stroke-width: 1; }
  .flame { fill: var(--lantern); }
  .lantern:not(.lit) .flame { fill: #4a3a28; }
</style>
