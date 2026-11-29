<script lang="ts">
  import type { BehindVehicle } from '../../game';
  interface Props { behind: BehindVehicle[]; warn: boolean; side: 'left' | 'right' }
  let { behind, warn, side }: Props = $props();
  // each mirror shows its own side plus the centre of the road
  const seen = $derived(behind.filter((v) => (side === 'left' ? v.dx < 2.6 : v.dx > -2.6)));
  const proj = (v: BehindVehicle) => {
    const s = 1 / (1 + v.gap / 9);
    return { s, x: 50 + (v.dx - (side === 'left' ? -1.2 : 1.2)) * 12 * s, y: 18 + 40 * s };
  };
  const closing = $derived(seen.some((v) => v.closing > 3));
</script>

<div class="mirror {side}" class:warn={warn && closing} role="img" aria-label="{side} mirror: {seen.length === 0 ? 'clear' : seen.length + ' vehicle' + (seen.length > 1 ? 's' : '') + ' behind'}">
  <svg viewBox="0 0 100 64" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="g-{side}" cx="50%" cy="60%" r="70%"><stop offset="0" stop-color="#1b2234" /><stop offset="1" stop-color="#07080d" /></radialGradient>
    </defs>
    <rect width="100" height="64" fill="url(#g-{side})" />
    <polygon points="50,16 38,64 62,64" fill="#10131c" />
    <polygon points="50,16 8,64 92,64" fill="#0d1018" opacity=".7" />
    {#each seen as v (v.id)}
      {@const p = proj(v)}
      {@const big = v.kind === 'bus' || v.kind === 'truck'}
      {@const bad = v.kind === 'snatcher'}
      <g transform="translate({p.x} {p.y}) scale({p.s * (big ? 1.5 : v.kind === 'overloaded' || v.kind === 'snatcher' ? 0.55 : 1)})">
        <rect x="-9" y="-7" width="18" height="9" rx="2" fill={bad ? '#7fe0d0' : '#2b3040'} opacity={bad ? 0.55 : 1} />
        <circle cx="-6" cy="-1" r="2.2" fill={bad ? '#ff5a3c' : '#fff4c8'} />
        <circle cx="6" cy="-1" r="2.2" fill={bad ? '#ff5a3c' : '#fff4c8'} />
        {#if v.closing > 3}<rect x="-10" y="-8" width="20" height="11" rx="3" fill="none" stroke="#ff5a3c" stroke-width="1" opacity=".8" />{/if}
      </g>
    {/each}
  </svg>
</div>

<style>
  .mirror { position: absolute; top: 132px; width: clamp(92px, 20vw, 140px); aspect-ratio: 100 / 64; border-radius: 46% / 40%; overflow: hidden; border: 3px solid #3a3d4a; box-shadow: inset 0 0 14px #000, 0 0 12px #0008; background: #07080d; pointer-events: none; }
  .left { left: calc(10px + env(safe-area-inset-left)); }
  .right { right: calc(10px + env(safe-area-inset-right)); }
  .warn { border-color: var(--ember); animation: slowpulse 1.2s ease-in-out infinite; }
  @keyframes slowpulse { 0%, 100% { box-shadow: inset 0 0 14px #000, 0 0 0 #ff5a3c00; } 50% { box-shadow: inset 0 0 14px #000, 0 0 16px #ff5a3caa; } }
</style>
