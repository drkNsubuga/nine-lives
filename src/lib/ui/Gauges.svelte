<script lang="ts">
  import type { Snapshot } from '../../game';
  interface Props { snap: Snapshot }
  let { snap }: Props = $props();
  const label = $derived(snap.bike === 'fuel' ? 'Fuel' : snap.bike === 'electric' ? 'Battery' : 'Power');
  const pct = (v: number) => `${Math.round(v * 100)}%`;
</script>

<div class="gauges" aria-label="Bike status">
  {#if snap.bike === 'hybrid'}
    <div class="g" class:low={snap.charge < 0.15 && snap.fuel < 0.25}>
      <span class="ic" aria-hidden="true">⚡</span>
      <div class="bar" role="meter" aria-label="Battery" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(snap.charge * 100)}><i style="width:{pct(snap.charge)}"></i></div>
    </div>
    <div class="g" class:low={snap.fuel < 0.25 && snap.charge <= 0}>
      <span class="ic" aria-hidden="true">⛽</span>
      <div class="bar" role="meter" aria-label="Fuel" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(snap.fuel * 100)}><i style="width:{pct(snap.fuel)}"></i></div>
    </div>
  {:else}
    <div class="g" class:low={snap.lowEnergy}>
      <span class="ic" aria-hidden="true">{snap.bike === 'electric' ? '⚡' : '⛽'}</span>
      <div class="bar" role="meter" aria-label={label} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(snap.energy * 100)}><i style="width:{pct(snap.energy)}"></i></div>
    </div>
  {/if}
  {#if snap.coughing}<span class="state warn">engine coughing</span>
  {:else if snap.lowEnergy}<span class="state warn">{snap.bike === 'electric' ? 'limp mode' : 'low'}</span>{/if}
  {#if snap.swap >= 0}
    <div class="swap" role="progressbar" aria-label="Refuelling" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(snap.swap * 100)}>
      <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="bg" /><circle cx="18" cy="18" r="15" class="fg" stroke-dasharray="{snap.swap * 94.2} 94.2" /></svg>
      <span>{snap.bike === 'fuel' ? 'Filling up' : 'Swapping battery'} · {Math.ceil(10 - snap.swap * 10)} s</span>
    </div>
  {:else if snap.station && snap.station !== 'police'}<span class="state">{snap.kmh > 1 ? 'stop here to refuel (10 s)' : 'refuel'}</span>{/if}
  {#if snap.station === 'police'}<span class="state safe">safe zone</span>{/if}
</div>

<style>
  .gauges { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; width: 9.5rem; }
  .g { display: flex; align-items: center; gap: 6px; padding: 3px 8px; border-radius: 999px; background: #0b0d14b8; border: 1px solid #ffffff2a; }
  .ic { font-size: 1rem; }
  .bar { flex: 1; height: 8px; border-radius: 4px; background: #ffffff1c; overflow: hidden; }
  .bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--ghost), var(--lantern)); transition: width .3s linear; }
  .g.low { border-color: var(--ember); animation: slowpulse 1.4s ease-in-out infinite; }
  .g.low .bar i { background: var(--ember); }
  .state { font: italic .85rem var(--font-display); color: var(--bone); text-shadow: 0 0 6px #000; }
  .warn { color: var(--ember); }
  .safe { color: var(--ghost); }
  .swap { display: flex; align-items: center; gap: 8px; font: italic .9rem var(--font-display); color: var(--lantern); text-shadow: 0 0 6px #000; }
  .swap svg { width: 34px; height: 34px; transform: rotate(-90deg); }
  .swap .bg { fill: #0b0d14b8; stroke: #ffffff22; stroke-width: 4; }
  .swap .fg { fill: none; stroke: var(--lantern); stroke-width: 4; stroke-linecap: round; transition: stroke-dasharray .2s linear; }
  @keyframes slowpulse { 0%, 100% { box-shadow: 0 0 0 #ff5a3c00; } 50% { box-shadow: 0 0 12px #ff5a3c88; } }
</style>
