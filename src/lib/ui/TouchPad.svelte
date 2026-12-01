<script lang="ts">
  /**
   * Phone controls. Gestures (default): hold anywhere to ride, swipe to steer and brake (input/touch.ts); only the special
   * actions stay as buttons, FLASH bottom-left and SOS bottom-right, in thumb reach. A one-time card shows the gestures.
   * Buttons mode keeps the classic ◀ ▶ SLOW GO pad.
   */
  import { onMount } from 'svelte';
  import type { Controls } from '../input/controls';
  import type { TouchChoice } from '../core/settings';
  interface Props { controls: Controls; ready?: boolean; sosLeft?: number; mode?: TouchChoice; braking?: boolean }
  let { controls, ready = true, sosLeft = 0, mode = 'swipe', braking = false }: Props = $props();
  const KEY = 'nine-lives:gestures-seen';
  let help = $state(false);
  onMount(() => {
    if (mode !== 'swipe') return;
    try { if (localStorage.getItem(KEY)) return; } catch { /* private mode: show it */ }
    help = true;
    const t = setTimeout(close, 7000);
    return () => clearTimeout(t);
  });
  function close() {
    help = false;
    try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  }
  const hold = (k: 'go' | 'slow') => ({
    onpointerdown: (e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); controls[k] = true; },
    onpointerup: () => { controls[k] = false; },
    onpointercancel: () => { controls[k] = false; },
  });
</script>

{#if mode === 'swipe'}
  <div class="pad swipe" role="group" aria-label="Special actions">
    <button class="pb tool" aria-label="Flash headlight" disabled={!ready} onpointerdown={() => controls.flash()}><span class="ic">✦</span>FLASH</button>
    {#if braking}<span class="brake" aria-hidden="true">braking</span>{/if}
    <button class="pb tool sos" aria-label="Call for help" disabled={sosLeft <= 0} onpointerdown={() => controls.sos()}><span class="ic">☎</span>SOS{sosLeft > 0 ? ' ' + sosLeft : ''}</button>
  </div>
  {#if help}
    <button class="help" onclick={close} aria-label="Got it: gestures">
      <b>Ride with one thumb</b>
      <span><i>☝</i> Hold anywhere to ride · lift to coast</span>
      <span><i>⇆</i> Swipe left or right to change lane</span>
      <span><i>⇩</i> Swipe down and hold to brake</span>
      <small>Tap to start</small>
    </button>
  {/if}
{:else}
  <div class="pad" role="group" aria-label="Controls">
    <div class="lr">
      <button class="pb" aria-label="Move left" onpointerdown={() => controls.queueLane(-1)}>◀</button>
      <button class="pb" aria-label="Move right" onpointerdown={() => controls.queueLane(1)}>▶</button>
    </div>
    <div class="ex">
      <button class="pb tool" aria-label="Flash headlight" disabled={!ready} onpointerdown={() => controls.flash()}>FLASH</button>
      <button class="pb tool sos" aria-label="Call for help" disabled={sosLeft <= 0} onpointerdown={() => controls.sos()}>SOS{sosLeft > 0 ? ' ' + sosLeft : ''}</button>
    </div>
    <div class="gs">
      <button class="pb slow" aria-label="Slow" {...hold('slow')}>SLOW</button>
      <button class="pb go" aria-label="Go" {...hold('go')}>GO</button>
    </div>
  </div>
{/if}

<style>
  .pad { position: absolute; left: 0; right: 0; bottom: 0; display: none; justify-content: space-between; align-items: flex-end; padding: 12px calc(14px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left)); touch-action: none; user-select: none; pointer-events: none; }
  .pad :is(button) { pointer-events: auto; }
  @media (pointer: coarse) { .pad { display: flex; } }
  .lr, .gs, .ex { display: flex; gap: 12px; }
  .ex { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(100px + env(safe-area-inset-bottom)); gap: 10px; }
  .tool { width: 64px; height: 64px; font-size: .75rem; }
  .tool:disabled { opacity: .4; }
  .sos { border-color: var(--ember); }
  .pb { width: 76px; height: 76px; min-width: 64px; min-height: 64px; border-radius: 50%; border: 1.5px solid color-mix(in srgb, var(--lantern) 70%, transparent); background: color-mix(in srgb, var(--ink2) 72%, transparent); font: 600 .9rem var(--font-display); letter-spacing: .08em; touch-action: none; }
  .pb:active { background: color-mix(in srgb, var(--lantern) 30%, var(--ink2)); box-shadow: 0 0 18px var(--lantern); }
  .go { border-color: var(--ghost); }
  /* gestures: two small round buttons in the bottom corners, the road between them is free for the thumb */
  .swipe .tool { width: 62px; height: 62px; display: grid; place-content: center; gap: 1px; font-size: .68rem; }
  .swipe .ic { font-size: 1.1rem; line-height: 1; }
  .brake { align-self: center; padding: 3px 12px; border-radius: 999px; border: 1px solid var(--ember); color: #ffd7cf; background: #1a0b0bcc; font: italic .85rem var(--font-display); }
  .help { position: absolute; left: 0; right: 0; top: 34%; margin: 0 auto; width: min(86vw, 22rem); display: grid; gap: 10px; padding: 18px 20px; text-align: left; border-radius: 18px; border: 1px solid var(--lantern); background: #0b0d14ec; color: var(--bone); box-shadow: 0 0 40px #000; animation: fadein .4s ease both; }
  .help b { font: 600 1.15rem var(--font-title); color: var(--lantern); text-align: center; }
  .help span { font-size: .95rem; display: flex; gap: 10px; align-items: center; }
  .help i { font-style: normal; width: 1.6em; text-align: center; color: var(--ghost); font-size: 1.2rem; }
  .help small { text-align: center; opacity: .7; }
  @media (pointer: fine) { .help { display: none; } }
</style>
