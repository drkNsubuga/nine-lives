<script lang="ts">
  interface Props { text: string; id: number; cue: string }
  let { text, id, cue }: Props = $props();
  let visible = $state(false);
  let shown = $state('');
  let cueShown = $state('');
  let timer = 0;
  let cueTimer = 0;
  $effect(() => {
    void id;
    if (!text) return;
    shown = text;
    visible = true;
    clearTimeout(timer);
    timer = window.setTimeout(() => (visible = false), 2600);
  });
  $effect(() => {
    if (!cue) return;
    cueShown = cue;
    clearTimeout(cueTimer);
    cueTimer = window.setTimeout(() => (cueShown = ''), 1500);
  });
</script>

<div class="wrap">
  <p class="whisper" class:on={visible} aria-live="polite" role="status">{#key id}<span class="ink">{shown}</span>{/key}</p>
  {#if cueShown}<p class="cue" aria-hidden="true">{cueShown}</p>{/if}
</div>

<style>
  .wrap { position: absolute; left: 0; right: 0; bottom: calc(180px + env(safe-area-inset-bottom)); text-align: center; pointer-events: none; padding: 0 16px; }
  .whisper { margin: 0 auto; max-width: 28em; font: italic 600 clamp(1.05rem, 2.6vw, 1.35rem)/1.35 var(--font-display); color: var(--ghost); text-shadow: 0 0 14px #000, 0 0 6px #000; opacity: 0; transition: opacity 500ms ease; min-height: 1.4em; }
  .whisper.on { opacity: 1; }
  .ink { display: inline-block; animation: ink .7s ease-out both; }
  @keyframes ink { from { clip-path: inset(0 100% 0 0); filter: blur(3px); } to { clip-path: inset(0 0 0 0); filter: blur(0); } }
  .cue { margin: 6px 0 0; font: 500 .85rem var(--font-body); letter-spacing: .16em; text-transform: lowercase; color: color-mix(in srgb, var(--bone) 75%, transparent); text-shadow: 0 0 6px #000; animation: fadein .3s ease both; }
</style>
