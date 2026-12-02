<script lang="ts">
  import Lanterns from './Lanterns.svelte';
  import Gauges from './Gauges.svelte';
  import SpeedDial from './SpeedDial.svelte';
  import type { Snapshot } from '../../game';
  interface Props { snap: Snapshot; onmute: () => void; onpause: () => void; hurt?: number }
  let { snap, onmute, onpause, hurt = 0 }: Props = $props();
  const slippery = $derived(['Wet tarmac', 'Mud', 'Gravel'].includes(snap.surface));
  const pct = $derived(Math.min(100, (snap.z / snap.length) * 100));
</script>

{#key hurt}<header class="hud" class:glitch={hurt > 0}>
  <div class="top">
    <Lanterns lives={snap.lives} dread={snap.dread} />
    <div class="right">
      <button class="icon" onclick={onpause} aria-label="Pause">❚❚</button>
      <button class="icon" onclick={onmute} aria-label={snap.muted ? 'Unmute' : 'Mute'} aria-pressed={snap.muted}>{snap.muted ? '🔇' : '🔊'}</button>
    </div>
  </div>
  <div class="mid">
    <SpeedDial kmh={snap.kmh} limit={snap.inZone ? snap.zoneLimitKmh : null} dread={snap.dread} />
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={snap.length} aria-valuenow={Math.round(snap.z)} aria-label="Distance to home">
      <span style="width:{pct}%"></span>
      <i style="left:{pct}%"></i>
    </div>
    <small class="dist">{Math.round(snap.z)} / {snap.length} m</small>
  </div>
  <Gauges {snap} />
  <div class="badges">
    <span class="badge" class:warn={slippery}>{snap.surface}{#if slippery} · slippery{/if}</span>
    {#if snap.sliding}<span class="badge warn">sliding</span>{/if}
  </div>
  {#if snap.inZone}
    <div class="zone fadein flicker" role="status">{snap.zoneKind === 'school' ? 'School zone' : snap.zoneKind === 'zebra' ? 'Zebra crossing' : snap.zoneKind === 'roundabout' ? 'Roundabout' : 'Haunted junction'}: limit {snap.zoneLimitKmh} km/h</div>
  {/if}
</header>{/key}

<style>
  .hud { position: absolute; inset: 0 0 auto 0; padding: calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 0 calc(12px + env(safe-area-inset-left)); pointer-events: none; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .right { display: flex; gap: 8px; pointer-events: auto; }
  .icon { width: 48px; height: 48px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--ghost) 50%, transparent); background: color-mix(in srgb, var(--ink) 70%, transparent); font-size: 1rem; }
  .mid { margin-top: 8px; display: flex; align-items: center; gap: 12px; }
  small { font-size: .85rem; opacity: .85; }
  /* the road home: a dark rope, the lit part behind you glows */
  .bar { position: relative; flex: 1; height: 4px; border-radius: 4px; background: repeating-linear-gradient(90deg, #ffffff30 0 6px, #ffffff10 6px 10px); }
  .bar span { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #7fe0d055, var(--lantern)); border-radius: 4px; box-shadow: 0 0 8px #ffb54766; }
  .bar i { position: absolute; top: -4px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--lantern); box-shadow: 0 0 10px var(--lantern); }
  .dist { min-width: 6.5em; text-align: right; }
  .badges { display: flex; gap: 8px; justify-content: center; margin-top: 8px; }
  .badge { padding: 3px 12px; border-radius: 999px; font: italic 1rem var(--font-display); background: #0b0d14b0; border: 1px solid #ffffff30; color: var(--bone); }
  .badge.warn { border-color: var(--lantern); color: var(--lantern); }
  .hud { -webkit-mask-image: linear-gradient(#000 70%, transparent); mask-image: linear-gradient(#000 70%, transparent); padding-bottom: 28px; }
  .glitch { animation: glitch .45s steps(6) 1; }
  @keyframes glitch { 0% { transform: translateX(0); filter: none } 20% { transform: translateX(-3px); filter: drop-shadow(2px 0 var(--ember)) drop-shadow(-2px 0 var(--ghost)) } 40% { transform: translateX(3px) } 60% { transform: translateX(-2px); filter: drop-shadow(1px 0 var(--ember)) } 100% { transform: none; filter: none } }
  .zone { margin: 10px auto 0; width: fit-content; padding: 6px 16px; border-radius: 999px; background: color-mix(in srgb, var(--ghost) 20%, var(--ink)); border: 1px solid var(--ghost); color: var(--ghost); font: 600 .95rem var(--font-display); letter-spacing: .05em; }
</style>
