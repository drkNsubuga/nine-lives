<script lang="ts">
  /** Road-sign style icon for each thing that costs points (own work; Vienna/UK sign shapes as used in Uganda). */
  import type { PenaltyKind } from '../core/penalty';
  let { kind, size = 44 }: { kind: PenaltyKind; size?: number } = $props();
  const R = '#c8102e', B = '#1d4f9c', K = '#111';
</script>

<svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
  {#if kind === 'redlight'}
    <rect x="22" y="4" width="20" height="56" rx="6" fill="#151515" stroke="#fff5" />
    <circle cx="32" cy="16" r="6.5" fill="#ff3b3b" /><circle cx="32" cy="32" r="6.5" fill="#3a2a10" /><circle cx="32" cy="48" r="6.5" fill="#10301a" />
  {:else if kind === 'checkpoint'}
    <rect x="4" y="10" width="56" height="44" rx="5" fill={B} stroke="#fff" stroke-width="2" />
    <text x="32" y="37" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">POLICE</text>
  {:else if kind === 'left_overtake'}
    <circle cx="32" cy="32" r="29" fill={R} /><circle cx="32" cy="32" r="22" fill="#fff" />
    <rect x="18" y="22" width="11" height="20" rx="3" fill={R} /><rect x="35" y="22" width="11" height="20" rx="3" fill={K} />
  {:else if kind === 'speeding'}
    <circle cx="32" cy="32" r="29" fill={R} /><circle cx="32" cy="32" r="22" fill="#fff" />
    <text x="32" y="41" font-size="24" font-weight="bold" fill={K} text-anchor="middle">30</text>
  {:else if kind === 'school_speeding' || kind === 'zebra_speeding' || kind === 'roundabout_speeding'}
    <path d="M32 4 L61 56 L3 56Z" fill={R} /><path d="M32 16 L51 50 L13 50Z" fill="#fff" />
    <g fill={K}>
      <circle cx="30" cy="27" r="3" /><rect x="27.5" y="30" width="5" height="10" rx="2" /><rect x="27.5" y="39" width="2" height="7" /><rect x="30.5" y="39" width="2" height="7" />
      {#if kind === 'zebra_speeding' || kind === 'roundabout_speeding'}{#each [0, 1, 2, 3] as i}<rect x={19 + i * 7} y="47" width="4" height="2" />{/each}{:else}<circle cx="39" cy="33" r="2.4" /><rect x="37" y="35.5" width="4" height="8" rx="1.5" />{/if}
    </g>
  {:else if kind === 'hump'}
    <path d="M32 5 L60 56 H4 Z" fill={R} stroke-linejoin="round" /><path d="M32 17 L50 50 H14 Z" fill="#fff" /><path d="M18 46 H24 C26 36 38 36 40 46 H46" fill="none" stroke={K} stroke-width="3.5" /><path d="M24 46 C26 38 38 38 40 46 Z" fill={K} />
  {:else if kind === 'oncoming'}
    <circle cx="32" cy="32" r="29" fill={R} /><rect x="12" y="27" width="40" height="10" fill="#fff" />
  {:else if kind === 'crash'}
    <path d="M32 4 L38 22 L58 16 L44 32 L60 46 L39 42 L32 60 L25 42 L4 46 L20 32 L6 16 L26 22Z" fill="#ff7a2a" stroke="#ffd27a" stroke-width="1.5" />
    <circle cx="32" cy="32" r="7" fill="#fff3b0" />
  {:else if kind === 'hit'}
    <path d="M32 4 L61 56 L3 56Z" fill={R} /><path d="M32 16 L51 50 L13 50Z" fill="#fff" />
    <rect x="30" y="24" width="4" height="15" rx="2" fill={K} /><circle cx="32" cy="45" r="2.6" fill={K} />
  {:else if kind === 'robbed'}
    <circle cx="32" cy="32" r="29" fill="#2a1414" stroke={R} stroke-width="3" />
    <rect x="20" y="26" width="24" height="20" rx="4" fill="#8a6a3a" /><path d="M26 26 Q32 16 38 26" fill="none" stroke="#c8a96a" stroke-width="3" />
    <path d="M12 18 L22 24 M16 12 L24 22" stroke="#ff5a3c" stroke-width="3" stroke-linecap="round" />
  {:else if kind === 'no_permit' || kind === 'no_insurance'}
    {#if kind === 'no_permit'}
      <rect x="6" y="14" width="52" height="36" rx="4" fill="#e9e2cf" /><rect x="6" y="14" width="52" height="8" rx="3" fill={B} /><rect x="11" y="26" width="13" height="16" rx="2" fill="#7a8494" />
    {:else}
      <path d="M32 6 L54 14 V30 C54 46 44 54 32 58 C20 54 10 46 10 30 V14 Z" fill="#2b8a5a" />
    {/if}
    <path d="M14 12 L50 52 M50 12 L14 52" stroke={R} stroke-width="6" stroke-linecap="round" />
  {/if}
</svg>
