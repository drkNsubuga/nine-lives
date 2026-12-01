<script lang="ts">
  /** An old brass dial, lit by a lantern. The zone limit is a red mark on the rim; past it the needle and glass turn ember. */
  interface Props { kmh: number; limit: number | null; dread: number }
  let { kmh, limit, dread }: Props = $props();
  const MAX = 80;
  const ang = (v: number) => -120 + (Math.min(MAX, Math.max(0, v)) / MAX) * 240;
  const over = $derived(limit !== null && kmh > limit + 1);
  const xy = (a: number, r: number): [number, number] => { const t = ((a - 90) * Math.PI) / 180; return [50 + Math.cos(t) * r, 50 + Math.sin(t) * r]; };
  const pt = (a: number, r: number) => xy(a, r).join(' ');
  const ticks = Array.from({ length: 9 }, (_, i) => i * 10);
</script>

<div class="dial" class:over style="--d:{dread}" role="img" aria-label="{kmh} km/h{limit !== null ? `, limit ${limit}` : ''}">
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <radialGradient id="brass" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#d9b46a" /><stop offset=".55" stop-color="#8a6526" /><stop offset="1" stop-color="#3b2a10" /></radialGradient>
      <radialGradient id="face" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#2a2418" /><stop offset="1" stop-color="#0c0a06" /></radialGradient>
    </defs>
    <circle cx="50" cy="50" r="48" fill="url(#brass)" />
    <circle cx="50" cy="50" r="41" fill="url(#face)" />
    {#each ticks as v}
      {@const a = xy(ang(v), 39)}{@const b = xy(ang(v), v % 20 ? 35 : 32)}
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#e8d7a8" stroke-width={v % 20 ? 1 : 1.8} opacity=".8" />
    {/each}
    {#if limit !== null}
      <path d="M {pt(ang(limit), 40)} A 40 40 0 0 1 {pt(ang(MAX), 40)}" fill="none" stroke="#c8102e" stroke-width="4" opacity=".85" />
    {/if}
    <g class="needle" style="transform: rotate({ang(kmh)}deg)">
      <path d="M50 54 L48.6 50 L50 14 L51.4 50 Z" />
    </g>
    <circle cx="50" cy="50" r="4.5" fill="#3b2a10" stroke="#d9b46a" stroke-width="1.2" />
    <text x="50" y="74" text-anchor="middle" class="num">{kmh}</text>
    <text x="50" y="84" text-anchor="middle" class="unit">km/h</text>
  </svg>
</div>

<style>
  .dial { width: clamp(76px, 15vmin, 112px); aspect-ratio: 1; filter: drop-shadow(0 0 calc(4px + var(--d) * 14px) color-mix(in srgb, var(--lantern) calc(60% - var(--d) * 40%), #c8102e)); }
  svg { width: 100%; height: 100%; display: block; }
  .needle { transform-origin: 50px 50px; transition: transform .15s linear; fill: #f2e6c4; }
  .over .needle { fill: #ff5a3c; }
  .over { animation: shiver .18s steps(2) infinite; }
  @keyframes shiver { 50% { transform: translateX(.6px); } }
  .num { font: 700 17px var(--font-title); fill: #f2e6c4; }
  .over .num { fill: #ff5a3c; }
  .unit { font: italic 7px var(--font-display); fill: #d9c79a; opacity: .8; }
  @media (prefers-reduced-motion: reduce) { .over { animation: none; } .needle { transition: none; } }
</style>
