<script lang="ts">
  /**
   * One small night scene per lesson (own work, inline SVG, no download). Same palette as the game: dark road,
   * lantern orange, ghost teal. People are faceless silhouettes, as in the ride.
   */
  interface Props { kind: string }
  let { kind }: Props = $props();
  const uid = Math.random().toString(36).slice(2, 7);
</script>

<svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="sky{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070d" /><stop offset="1" stop-color="#1a2232" /></linearGradient>
    <radialGradient id="lamp{uid}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd49a" stop-opacity=".9" /><stop offset="1" stop-color="#ff9a3c" stop-opacity="0" /></radialGradient>
    <radialGradient id="beam{uid}" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff1c9" stop-opacity=".55" /><stop offset="1" stop-color="#fff1c9" stop-opacity="0" /></radialGradient>
  </defs>
  <rect width="240" height="140" fill="url(#sky{uid})" />
  <path d="M0 88 Q40 70 80 82 T160 76 T240 84 V140 H0Z" fill="#0f1a18" />
  <!-- road in perspective -->
  <path d="M96 84 L144 84 L230 140 L10 140Z" fill="#20232b" />
  <path d="M119 88 L121 88 L123 98 L117 98Z M116 106 L124 106 L127 122 L113 122Z" fill="#e8e1d0" opacity=".8" />
  <path d="M96 84 L10 140" stroke="#e8b931" stroke-width="2" /><path d="M144 84 L230 140" stroke="#e8b931" stroke-width="2" />
  <circle cx="200" cy="22" r="9" fill="#e9e6dc" opacity=".85" />

  {#snippet boda(x: number, y: number, s = 1)}
    <g transform="translate({x} {y}) scale({s})">
      <path d="M-4 -10 L4 -10 L22 -46 L-22 -46Z" fill="url(#beam{uid})" opacity=".7" />
      <circle cx="-9" cy="0" r="6" fill="#0b0c10" stroke="#555b66" stroke-width="1.5" /><circle cx="9" cy="0" r="6" fill="#0b0c10" stroke="#555b66" stroke-width="1.5" />
      <path d="M-9 0 L-2 -8 L8 -8 L9 0" stroke="#7a2a24" stroke-width="3" fill="none" />
      <rect x="-6" y="-24" width="7" height="16" rx="3" fill="#1a1c2a" /><circle cx="-2.5" cy="-28" r="4" fill="#e8b931" />
    </g>
  {/snippet}
  {#snippet person(x: number, y: number, s = 1, fill = '#cfeee8')}
    <g transform="translate({x} {y}) scale({s})" fill={fill}>
      <circle cx="0" cy="-26" r="4.5" /><rect x="-4" y="-21" width="8" height="13" rx="3" /><rect x="-4" y="-9" width="3" height="10" /><rect x="1" y="-9" width="3" height="10" />
    </g>
  {/snippet}
  {#snippet car(x: number, y: number, w: number, h: number, body: string, s = 1)}
    <g transform="translate({x} {y}) scale({s})">
      <rect x={-w / 2} y={-h} width={w} height={h - 4} rx="4" fill={body} />
      <rect x={-w / 2 + 5} y={-h + 4} width={w - 10} height={h * 0.3} rx="2" fill="#9fc7d6" opacity=".6" />
      <circle cx={-w / 3} cy="-3" r="5" fill="#0b0c10" /><circle cx={w / 3} cy="-3" r="5" fill="#0b0c10" />
      <rect x={-w / 2 + 2} y={-12} width="6" height="4" fill="#ff5a3c" /><rect x={w / 2 - 8} y={-12} width="6" height="4" fill="#ff5a3c" />
    </g>
  {/snippet}
  {#snippet ghost(x: number, y: number, s = 1)}
    <g transform="translate({x} {y}) scale({s})" opacity=".75">
      <path d="M-9 0 Q-11 -30 0 -34 Q11 -30 9 0 L5 -4 L2 0 L-2 -4 L-5 0Z" fill="#7fe0d0" opacity=".55" />
      <circle cx="0" cy="-30" r="5" fill="#7fe0d0" opacity=".7" />
    </g>
  {/snippet}
  {#snippet sign(x: number, y: number, inner: string)}
    <g transform="translate({x} {y})">
      <rect x="-1" y="0" width="2" height="26" fill="#9aa0a6" />
      <path d="M0 -24 L16 2 L-16 2Z" fill="#c8102e" /><path d="M0 -16 L10 -2 L-10 -2Z" fill="#fff" />
      <text x="0" y="-3" font-size="9" text-anchor="middle" fill="#111" font-weight="bold">{inner}</text>
    </g>
  {/snippet}

  {#if kind === 'pothole'}
    <ellipse cx="120" cy="112" rx="26" ry="7" fill="#07080b" /><ellipse cx="120" cy="110" rx="20" ry="4" fill="#1a2230" />
    {@render boda(120, 136, 0.9)}
  {:else if kind === 'overloaded'}
    {@render boda(118, 112, 1.1)}<rect x="96" y="66" width="40" height="22" rx="3" fill="#6a4a2a" /><rect x="100" y="56" width="32" height="12" rx="3" fill="#8a6a3a" /><rect x="106" y="48" width="20" height="9" rx="2" fill="#a07a42" />
    {@render boda(150, 134, 0.8)}
  {:else if kind === 'wrongway'}
    <g transform="translate(150 106) scale(-1 1)">{@render boda(0, 0, 1)}</g><path d="M60 104 L40 104 M46 98 L40 104 L46 110" stroke="#ff5a3c" stroke-width="3" fill="none" />
    {@render boda(100, 136, 0.9)}
  {:else if kind === 'pedestrian' || kind === 'zebra_speeding' || kind === 'roundabout_speeding'}
    {#each [0, 1, 2, 3, 4, 5] as i}<rect x={84 + i * 12} y="100" width="8" height="12" fill="#e8e1d0" opacity=".85" />{/each}
    {@render person(128, 104, 1.1)}{@render person(110, 102, 0.9, '#9fb4c0')}
    {@render boda(120, 138, 0.8)}
  {:else if kind === 'helmet'}
    <path d="M90 100 Q90 56 120 56 Q150 56 150 100 Z" fill="#c8102e" /><path d="M98 92 L144 92 L144 100 L98 100Z" fill="#20232b" /><path d="M126 70 L150 72 L150 88 L126 86Z" fill="#9fc7d6" opacity=".7" />
    <path d="M104 100 Q110 118 132 118" stroke="#e8b931" stroke-width="3" fill="none" /><text x="120" y="134" font-size="10" text-anchor="middle" fill="#e8b931">fastened, every ride</text>
  {:else if kind === 'matatu'}
    {@render car(120, 116, 64, 40, '#e8e1d0')}<rect x="92" y="96" width="56" height="5" fill="#2b8a5a" />
    {@render person(166, 112, 0.9)}{@render boda(120, 140, 0.7)}
  {:else if kind === 'bus'}
    {@render car(120, 118, 90, 52, '#c8a032')}{@render boda(70, 136, 0.8)}
  {:else if kind === 'truck'}
    {@render car(126, 118, 84, 50, '#7a3a22')}<rect x="80" y="96" width="14" height="22" fill="#20232b" opacity=".6" />{@render boda(70, 136, 0.8)}
  {:else if kind === 'tractor'}
    <circle cx="104" cy="108" r="14" fill="#0b0c10" stroke="#555b66" stroke-width="3" /><circle cx="138" cy="112" r="9" fill="#0b0c10" stroke="#555b66" stroke-width="3" /><rect x="100" y="80" width="40" height="24" rx="3" fill="#2b8a5a" />
    {@render boda(170, 138, 0.8)}
  {:else if kind === 'taxi'}
    {@render car(140, 126, 56, 30, '#f0f0f0')}<rect x="122" y="104" width="36" height="4" fill="#c8a032" /><path d="M110 120 Q100 112 92 112" stroke="#ff5a3c" stroke-width="3" fill="none" />
    {@render boda(92, 136, 0.9)}
  {:else if kind === 'police' || kind === 'checkpoint'}
    {@render car(150, 112, 56, 30, '#1d4f9c')}<rect x="144" y="80" width="12" height="4" fill="#ff3b3b" /><rect x="156" y="80" width="10" height="4" fill="#3b7bff" />
    {#each [0, 1, 2] as i}<path d="M{100 + i * 14} 116 L{106 + i * 14} 100 L{112 + i * 14} 116Z" fill="#ff7a2a" />{/each}
    {@render person(178, 110, 0.9, '#c8d4e0')}{@render boda(100, 140, 0.8)}
  {:else if kind === 'animal'}
    <ellipse cx="120" cy="100" rx="24" ry="11" fill="#c8c0b0" /><rect x="102" y="104" width="5" height="14" fill="#c8c0b0" /><rect x="132" y="104" width="5" height="14" fill="#c8c0b0" />
    <ellipse cx="148" cy="94" rx="9" ry="7" fill="#c8c0b0" /><path d="M150 88 L156 80 M146 88 L142 80" stroke="#c8c0b0" stroke-width="2" />
    {@render boda(110, 140, 0.8)}
  {:else if kind === 'snatcher'}
    {@render boda(100, 126, 1)}<g transform="translate(150 126)" fill="#0b0c10">{@render boda(0, 0, 1)}</g>
    <path d="M124 98 L136 96" stroke="#7fe0d0" stroke-width="2" /><path d="M60 80 L100 102" stroke="#fff1c9" stroke-width="5" opacity=".6" /><text x="60" y="72" font-size="9" fill="#e8b931">flash!</text>
  {:else if kind === 'roadblock'}
    {#each [0, 1, 2, 3] as i}<rect x={84 + i * 20} y="96" width="16" height="6" fill={i % 2 ? '#e8e1d0' : '#c8102e'} />{/each}<rect x="84" y="102" width="76" height="3" fill="#555b66" />
    {@render person(176, 104, 0.9, '#0b0c10')}{@render person(66, 106, 0.9, '#0b0c10')}<path d="M110 128 L150 112" stroke="#7fe0d0" stroke-width="3" /><path d="M144 110 L150 112 L146 118" stroke="#7fe0d0" stroke-width="3" fill="none" />
    {@render boda(110, 140, 0.8)}
  {:else if kind === 'decoy'}
    {@render car(160, 108, 50, 28, '#3a3a42')}<path d="M166 80 L170 70 L174 80" fill="#e8b931" />{@render person(132, 106, 0.9, '#0b0c10')}
    {@render boda(96, 136, 0.9)}<text x="54" y="70" font-size="9" fill="#e8b931">ride on</text>
  {:else if kind === 'offroad'}
    <path d="M200 140 L230 110 L240 112 L240 140Z" fill="#2a1e14" />{@render boda(214, 118, 0.8)}<path d="M180 120 L200 112" stroke="#ff5a3c" stroke-width="2" />
  {:else if kind === 'redlight'}
    <rect x="166" y="40" width="4" height="60" fill="#555b66" /><rect x="160" y="30" width="16" height="36" rx="3" fill="#111" /><circle cx="168" cy="38" r="5" fill="#ff3b3b" /><circle cx="168" cy="50" r="5" fill="#3a2a10" /><circle cx="168" cy="61" r="5" fill="#10301a" />
    <rect x="96" y="100" width="48" height="3" fill="#e8e1d0" />{@render boda(120, 136, 0.9)}
  {:else if kind === 'left_overtake'}
    {@render car(130, 114, 70, 42, '#c8a032')}{@render boda(76, 136, 0.8)}<path d="M76 108 L76 92" stroke="#ff5a3c" stroke-width="3" /><text x="44" y="88" font-size="9" fill="#ff5a3c">not here</text>
    <path d="M182 128 L182 96 M176 102 L182 96 L188 102" stroke="#7fe0d0" stroke-width="3" fill="none" />
  {:else if kind === 'speeding' || kind === 'zone'}
    {@render ghost(70, 100, 1.2)}{@render ghost(176, 102, 1.1)}<rect x="96" y="94" width="48" height="3" fill="#7fe0d0" opacity=".7" />
    {@render sign(40, 92, '30')}{@render boda(120, 138, 0.9)}
  {:else if kind === 'school_speeding'}
    {@render sign(40, 92, '')}{@render person(66, 106, 0.95)}{@render person(170, 104, 0.95, '#9fb4c0')}
    {@render boda(120, 138, 0.9)}
  {:else}
    {@render ghost(120, 110, 1.3)}{@render boda(120, 140, 0.8)}
  {/if}
  <circle cx="34" cy="40" r="16" fill="url(#lamp{uid})" />
</svg>

<style>
  svg { width: 100%; height: auto; display: block; border-radius: 12px; }
</style>
