<script lang="ts">
  import { onMount } from 'svelte';
  let el: HTMLDivElement;
  onMount(() => {
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, raf = 0;
    // The loop only runs while the light is still catching up with the pointer, so an idle page costs nothing.
    const tick = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      el.style.transform = `translate3d(${x - 90}px, ${y - 90}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  });
</script>

<div class="light" bind:this={el} aria-hidden="true"></div>

<style>
  .light { position: fixed; left: 0; top: 0; width: 180px; height: 180px; border-radius: 50%; pointer-events: none; z-index: 40;
    background: radial-gradient(circle, #7fe0d033 0%, #7fe0d014 40%, transparent 70%); will-change: transform; }
  @media (pointer: coarse) { .light { display: none; } }
</style>
