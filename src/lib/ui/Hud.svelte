<script lang="ts">
  import Lanterns from './Lanterns.svelte';
  import type { Snapshot } from '../../game';
  interface Props { snap: Snapshot; onmute: () => void; onpause: () => void }
  let { snap, onmute, onpause }: Props = $props();
  const pct = $derived(Math.min(100, (snap.z / snap.length) * 100));
</script>

<header class="hud">
  <div class="top">
    <Lanterns lives={snap.lives} />
    <div class="right">
      <button class="icon" onclick={onpause} aria-label="Pause">❚❚</button>
      <button class="icon" onclick={onmute} aria-label={snap.muted ? 'Unmute' : 'Mute'} aria-pressed={snap.muted}>{snap.muted ? '🔇' : '🔊'}</button>
    </div>
  </div>
  <div class="mid">
    <div class="speed" class:over={snap.inZone && snap.kmh > 33}><b>{snap.kmh}</b><small>km/h</small></div>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={snap.length} aria-valuenow={Math.round(snap.z)} aria-label="Distance to home">
      <span style="width:{pct}%"></span>
      <i style="left:{pct}%"></i>
    </div>
    <small class="dist">{Math.round(snap.z)} / {snap.length} m</small>
  </div>
  {#if snap.inZone}
    <div class="zone fadein flicker" role="status">Haunted junction: limit 30 km/h</div>
  {/if}
</header>

<style>
  .hud { position: absolute; inset: 0 0 auto 0; padding: calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 0 calc(12px + env(safe-area-inset-left)); pointer-events: none; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .right { display: flex; gap: 8px; pointer-events: auto; }
  .icon { width: 48px; height: 48px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--ghost) 50%, transparent); background: color-mix(in srgb, var(--ink) 70%, transparent); font-size: 1rem; }
  .mid { margin-top: 8px; display: flex; align-items: center; gap: 12px; }
  .speed { font-family: var(--font-display); display: flex; align-items: baseline; gap: 4px; min-width: 5.5em; color: var(--bone); text-shadow: 0 0 10px #000; }
  .speed b { font-size: 1.8rem; font-weight: 600; }
  .speed.over b { color: var(--ember); }
  small { font-size: .85rem; opacity: .85; }
  .bar { position: relative; flex: 1; height: 6px; border-radius: 4px; background: #ffffff22; }
  .bar span { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, var(--ghost), var(--lantern)); border-radius: 4px; }
  .bar i { position: absolute; top: -4px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--lantern); box-shadow: 0 0 10px var(--lantern); }
  .dist { min-width: 6.5em; text-align: right; }
  .zone { margin: 10px auto 0; width: fit-content; padding: 6px 16px; border-radius: 999px; background: color-mix(in srgb, var(--ghost) 20%, var(--ink)); border: 1px solid var(--ghost); color: var(--ghost); font: 600 .95rem var(--font-display); letter-spacing: .05em; }
</style>
