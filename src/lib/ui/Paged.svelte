<script lang="ts">
  import type { Snippet } from 'svelte';
  /**
   * Fits any content to the space it is given, without scrolling: the content flows into screen-wide CSS columns
   * (several side by side on wide screens) and the reader turns pages with the arrows, the dots, a swipe or
   * PageUp/PageDown. Blocks marked `.keep` (and list items) never split across pages.
   */
  interface Props { children: Snippet; label: string; col?: string; gap?: number }
  let { children, label, col = '24rem', gap = 24 }: Props = $props();
  let flow: HTMLElement;
  let page = $state(0);
  let pages = $state(1);

  function step(): number { return (flow?.clientWidth ?? 0) + gap; }
  function measure() {
    if (!flow) return;
    const n = Math.max(1, Math.round((flow.scrollWidth + gap) / step()));
    pages = n;
    go(Math.min(page, n - 1), false);
  }
  function go(i: number, smooth = true) {
    page = Math.max(0, Math.min(pages - 1, i));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    flow?.scrollTo({ left: page * step(), behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  // focus moving into a hidden page scrolls the flow; follow it
  function onScroll() { const i = Math.round(flow.scrollLeft / step()); if (i !== page) page = i; }

  $effect(() => {
    if (!flow) return;
    const ro = new ResizeObserver(measure);
    ro.observe(flow);
    const mo = new MutationObserver(() => requestAnimationFrame(measure));
    mo.observe(flow, { childList: true, subtree: true, characterData: true });
    document.fonts?.ready.then(measure);
    measure();
    return () => { ro.disconnect(); mo.disconnect(); };
  });

  let x0 = 0, y0 = 0, down = false;
  function pd(e: PointerEvent) {
    if ((e.target as HTMLElement).closest('input, select, textarea')) return; // sliders drag sideways
    down = true; x0 = e.clientX; y0 = e.clientY;
  }
  function pu(e: PointerEvent) {
    if (!down) return;
    down = false;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1));
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'PageDown') { go(page + 1); e.preventDefault(); }
    else if (e.key === 'PageUp') { go(page - 1); e.preventDefault(); }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="paged" role="region" aria-label={label} onkeydown={key} onpointerdown={pd} onpointerup={pu} onpointercancel={() => (down = false)}>
  <div class="flow" bind:this={flow} onscroll={onScroll} style="column-width:{col};column-gap:{gap}px">
    {@render children()}
  </div>
  {#if pages > 1}
    <div class="nav">
      <button type="button" class="arrow" onclick={() => go(page - 1)} disabled={page === 0} aria-label="Previous page" data-sound="tab">‹</button>
      <div class="dots" aria-hidden="true">{#each Array(pages) as _, i}<i class:on={i === page}></i>{/each}</div>
      <span class="n" aria-live="polite">Page {page + 1} of {pages}</span>
      <button type="button" class="arrow" onclick={() => go(page + 1)} disabled={page === pages - 1} aria-label="Next page" data-sound="tab">›</button>
    </div>
  {/if}
</div>

<style>
  .paged { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; touch-action: pan-y; }
  .flow { flex: 1 1 auto; min-height: 0; overflow: hidden; column-fill: auto; }
  .flow > :global(*:first-child) { margin-top: 0; }
  .flow :global(.keep), .flow :global(li), .flow :global(label), .flow :global(h2), .flow :global(h3) { break-inside: avoid; }
  .flow :global(h2), .flow :global(h3), .flow :global(h4) { break-after: avoid; }
  .nav { flex: none; display: flex; align-items: center; justify-content: center; gap: 10px; padding-top: 6px; }
  .arrow { width: 44px; height: 44px; border-radius: 50%; border: 1px solid #ffffff33; background: #161a28; font-size: 1.5rem; line-height: 1; color: var(--bone); }
  .arrow:disabled { opacity: .3; }
  .dots { display: flex; gap: 6px; }
  .dots i { width: 8px; height: 8px; border-radius: 50%; background: #ffffff33; }
  .dots i.on { background: var(--lantern); box-shadow: 0 0 8px var(--lantern); }
  .n { font-size: .85rem; opacity: .75; min-width: 6.5em; text-align: center; }
</style>
