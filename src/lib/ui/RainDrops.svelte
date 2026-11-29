<script lang="ts">
  /** Water on the visor: drops that bead, run down and get blown sideways at speed. Pure CSS, no WebGL cost. */
  interface Props { speed: number }
  let { speed }: Props = $props();
  // fixed layout (no Math.random in render paths that re-run): spread over the screen edges, clearer in the middle
  const DROPS = Array.from({ length: 18 }, (_, i) => {
    const x = (i * 37 + 11) % 100;
    const edge = x < 30 || x > 70;
    return { x, y: (i * 53 + 7) % 70, size: edge ? 10 + ((i * 7) % 14) : 6 + ((i * 5) % 6), dur: 2.6 + ((i * 13) % 30) / 10, delay: -((i * 17) % 40) / 10 };
  });
  const k = $derived(Math.min(1, speed / 25));
</script>

<div class="visor" style="--k:{k}" aria-hidden="true">
  {#each DROPS as d}
    <i style="left:{d.x}%; top:{d.y}%; width:{d.size}px; height:{d.size * 1.25}px; animation-duration:{d.dur / (1 + k)}s; animation-delay:{d.delay}s"></i>
  {/each}
</div>

<style>
  .visor { position: absolute; inset: 0; pointer-events: none; overflow: hidden; opacity: calc(0.55 + var(--k) * 0.35); }
  i {
    position: absolute; border-radius: 50% 50% 48% 52% / 60% 60% 40% 40%;
    background: radial-gradient(circle at 35% 30%, #ffffffcc 0 8%, #cfe6f022 30%, #0b142000 70%);
    box-shadow: inset -1px -2px 3px #ffffff33, 0 1px 2px #0006;
    backdrop-filter: blur(1.5px) brightness(1.15);
    animation: run linear infinite;
  }
  @keyframes run {
    0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
    10% { opacity: 1; }
    60% { transform: translate(calc(var(--k) * 30px), 18vh) scale(1); opacity: 0.9; }
    100% { transform: translate(calc(var(--k) * 70px), 42vh) scale(0.7); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) { i { animation: none; opacity: 0.6; } }
</style>
