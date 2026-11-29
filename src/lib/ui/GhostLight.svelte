<script lang="ts">
  import { onMount } from 'svelte';
  let el: HTMLDivElement;
  onMount(() => {
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, raf = 0;
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; };
    const tick = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      el.style.transform = `translate3d(${x - 90}px, ${y - 90}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move);
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  });
</script>

<div class="light" bind:this={el} aria-hidden="true"></div>

<style>
  .light { position: fixed; left: 0; top: 0; width: 180px; height: 180px; border-radius: 50%; pointer-events: none; z-index: 40;
    background: radial-gradient(circle, #7fe0d033 0%, #7fe0d014 40%, transparent 70%); mix-blend-mode: screen; }
  @media (pointer: coarse) { .light { display: none; } }
</style>
