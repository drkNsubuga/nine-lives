<script lang="ts">
  import type { Controls } from '../input/controls';
  interface Props { controls: Controls; ready?: boolean; sosLeft?: number }
  let { controls, ready = true, sosLeft = 0 }: Props = $props();
  const hold = (k: 'go' | 'slow') => ({
    onpointerdown: (e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); controls[k] = true; },
    onpointerup: () => { controls[k] = false; },
    onpointercancel: () => { controls[k] = false; },
  });
</script>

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

<style>
  .pad { position: absolute; left: 0; right: 0; bottom: 0; display: none; justify-content: space-between; padding: 12px calc(14px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left)); touch-action: none; user-select: none; }
  @media (pointer: coarse) { .pad { display: flex; } }
  .lr, .gs, .ex { display: flex; gap: 12px; }
  .ex { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(100px + env(safe-area-inset-bottom)); gap: 10px; }
  .tool { width: 64px; height: 64px; font-size: .75rem; }
  .tool:disabled { opacity: .4; }
  .sos { border-color: var(--ember); }
  .pb { width: 76px; height: 76px; min-width: 64px; min-height: 64px; border-radius: 50%; border: 1.5px solid color-mix(in srgb, var(--lantern) 70%, transparent); background: color-mix(in srgb, var(--ink2) 80%, transparent); font: 600 .9rem var(--font-display); letter-spacing: .08em; touch-action: none; }
  .pb:active { background: color-mix(in srgb, var(--lantern) 30%, var(--ink2)); box-shadow: 0 0 18px var(--lantern); }
  .go { border-color: var(--ghost); }
</style>
