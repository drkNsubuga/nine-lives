<script lang="ts">
  import type { BehindVehicle } from '../../game';
  import { mirrorView } from './mirror';
  interface Props { behind: BehindVehicle[]; warn: boolean; side: 'left' | 'right' }
  let { behind, warn, side }: Props = $props();
  const items = $derived(mirrorView(behind, side));
  const danger = $derived(items.some((v) => v.danger));
  // silhouettes by kind, in mirror units (width, height, body colour)
  const SHAPE: Record<string, [number, number, string]> = {
    bus: [26, 16, '#3a3428'], truck: [24, 15, '#3a2a22'], matatu: [19, 12, '#d8d4ca'], taxi: [17, 9, '#cfcfcf'], police: [17, 9, '#1d3a7a'],
    tractor: [14, 11, '#2b5a3a'], overloaded: [8, 10, '#5a4a32'], wrongway: [7, 9, '#2b3040'], snatcher: [7, 9, '#123a36'],
  };
  const shape = (k: string): [number, number, string] => SHAPE[k] ?? [17, 10, '#2b3040'];
</script>

<div class="mirror {side}" class:warn={warn && danger} role="img" aria-label="{side} mirror: {items.length === 0 ? 'clear' : items.length + ' behind'}{danger ? ', something is closing fast' : ''}">
  <svg viewBox="0 0 100 64" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="g-{side}" cx="50%" cy="60%" r="70%"><stop offset="0" stop-color="#1b2234" /><stop offset="1" stop-color="#07080d" /></radialGradient>
      <radialGradient id="glare-{side}"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9" /><stop offset="1" stop-color="#fff6d8" stop-opacity="0" /></radialGradient>
    </defs>
    <rect width="100" height="64" fill="url(#g-{side})" />
    <!-- the road behind, with the centre line, seen over the shoulder -->
    <polygon points="50,16 8,64 92,64" fill="#0d1018" />
    <polygon points="50,16 47,64 53,64" fill="#e8e1d055" />
    {#each items as v (v.id)}
      {@const [w, h, body] = shape(v.kind)}
      <g transform="translate({v.x} {v.y}) scale({v.scale})">
        <rect x={-w / 2} y={-h} width={w} height={h} rx="2" fill={body} opacity={v.kind === 'snatcher' ? 0.6 : 1} />
        <rect x={-w / 2 + 2} y={-h + 2} width={w - 4} height={h * 0.35} rx="1" fill="#8fb4c8" opacity=".35" />
        {#if v.oncoming}
          <!-- going away: red tail lights -->
          <circle cx={-w / 2 + 2.5} cy="-2" r="1.6" fill="#ff3a2a" /><circle cx={w / 2 - 2.5} cy="-2" r="1.6" fill="#ff3a2a" />
        {:else}
          <circle cx={-w / 2 + 3} cy="-2.5" r="5" fill="url(#glare-{side})" /><circle cx={w / 2 - 3} cy="-2.5" r="5" fill="url(#glare-{side})" />
          <circle cx={-w / 2 + 3} cy="-2.5" r="1.8" fill="#fff4c8" /><circle cx={w / 2 - 3} cy="-2.5" r="1.8" fill="#fff4c8" />
        {/if}
        {#if v.kind === 'police'}<rect x="-4" y={-h - 2} width="4" height="2" fill="#ff3b3b" class="blink" /><rect x="0" y={-h - 2} width="4" height="2" fill="#3b7bff" class="blink b" />{/if}
        {#if v.danger}<rect x={-w / 2 - 1.5} y={-h - 1.5} width={w + 3} height={h + 3} rx="3" fill="none" stroke="#ff5a3c" stroke-width="1.2" />{/if}
      </g>
      {#if v.danger && !v.oncoming}
        <!-- something rides with it: a faceless shape in the glass, gone when the danger is -->
        <g class="wraith" transform="translate({v.x + (side === 'left' ? 9 : -9)} {v.y - 2}) scale({0.6 + v.scale * 0.6})"><path d="M0 -22 c4 0 6 3 6 7 c0 3 -2 5 -3 6 l5 9 l-3 0 l-2 6 l-6 0 l-2 -6 l-3 0 l5 -9 c-1 -1 -3 -3 -3 -6 c0 -4 2 -7 6 -7 z" /></g>
      {/if}
      {#if v.honking}<text x={v.x} y={Math.max(9, v.y - 16 * v.scale - 3)} font-size="7" text-anchor="middle" fill="#ffb547">horn</text>{/if}
    {/each}
  </svg>
</div>

<style>
  /* tarnished antique mirrors in brass frames */
  .mirror { position: absolute; top: 40%; width: clamp(92px, 20vw, 140px); aspect-ratio: 100 / 64; border-radius: 46% / 40%; overflow: hidden; border: 2px solid #2a1d08; box-shadow: inset 0 0 18px #000, inset 0 0 30px #3a4a4a55, 0 0 0 3px #6b4f1e, 0 0 0 5px #c9a45c, 0 0 0 7px #3b2a10, 0 0 16px #000c; background: #07080d; pointer-events: none; }
  .left { left: calc(10px + env(safe-area-inset-left)); }
  .right { right: calc(10px + env(safe-area-inset-right)); }
  .warn { border-color: var(--ember); animation: slowpulse 1.2s ease-in-out infinite; }
  .wraith path { fill: #cfe9e3; opacity: .35; filter: blur(.4px); animation: wraith 1.6s ease-in-out infinite alternate; }
  @keyframes wraith { from { opacity: .15; } to { opacity: .45; } }
  .mirror::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 20%, #ffffff14, transparent 40%), radial-gradient(circle at 80% 85%, #6a5a3a33, transparent 30%); pointer-events: none; }
  .blink { animation: blink .5s steps(2) infinite; } .blink.b { animation-delay: .25s; }
  @keyframes blink { 50% { opacity: .15; } }
  @keyframes slowpulse { 0%, 100% { box-shadow: inset 0 0 18px #000, 0 0 0 3px #6b4f1e, 0 0 0 5px #c9a45c, 0 0 0 7px #3b2a10; } 50% { box-shadow: inset 0 0 18px #000, 0 0 0 3px #6b4f1e, 0 0 0 5px #ff5a3c, 0 0 0 7px #3b2a10, 0 0 22px #ff5a3caa; } }
  @media (prefers-reduced-motion: reduce) { .blink, .warn, .wraith path { animation: none; } }
</style>
