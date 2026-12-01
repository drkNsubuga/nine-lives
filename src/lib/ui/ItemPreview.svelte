<script lang="ts">
  import type { ItemId } from '../core/shop';
  let { id }: { id: ItemId } = $props();
</script>

<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" focusable="false" class="pv">
  {#if id === 'helmet'}
    <path d="M10 38 C10 20 22 12 34 12 C48 12 56 24 54 38 L54 44 L36 44 L36 38 L10 38 Z" fill="#e8a33d" stroke="#fff5" stroke-width="1.5" />
    <path d="M36 38 L54 38 L54 44 L36 44 Z" fill="#1b2233" />
    <path d="M38 22 C44 22 50 26 51 33 L38 33 Z" fill="#9fe3ff" opacity=".8" />
    <path d="M10 38 L10 46 L26 46 L26 38" fill="none" stroke="#fff8" stroke-width="2" />
  {:else if id === 'reserve'}
    <rect x="14" y="20" width="30" height="34" rx="4" fill="#c0392b" stroke="#fff5" stroke-width="1.5" />
    <path d="M20 20 L20 12 L34 12 L38 20" fill="none" stroke="#ddd" stroke-width="3" stroke-linejoin="round" />
    <rect x="22" y="30" width="14" height="12" rx="2" fill="#fff" opacity=".85" />
    <rect x="46" y="28" width="10" height="20" rx="2" fill="#3ddc97" stroke="#fff5" />
    <path d="M52 32 L49 40 H52 L50 46 L55 37 H52 Z" fill="#102" />
  {:else if id === 'powerbank'}
    <rect x="18" y="8" width="28" height="48" rx="6" fill="#2b3550" stroke="#fff5" stroke-width="1.5" />
    <rect x="22" y="14" width="20" height="8" rx="2" fill="#3ddc97" />
    <g fill="#9fe3ff"><rect x="23" y="28" width="4" height="4" /><rect x="30" y="28" width="4" height="4" /><rect x="37" y="28" width="4" height="4" /></g>
    <path d="M34 36 L27 46 H32 L30 54 L38 43 H33 Z" fill="#ffb547" />
  {:else if id === 'vest'}
    <path d="M18 8 L28 8 L32 16 L36 8 L46 8 L54 20 L48 26 L48 56 L16 56 L16 26 L10 20 Z" fill="#ff8a1f" stroke="#fff5" stroke-width="1.5" />
    <rect x="16" y="32" width="32" height="5" fill="#e9f2e0" />
    <rect x="16" y="44" width="32" height="5" fill="#e9f2e0" />
    <path d="M32 16 L32 56" stroke="#0006" stroke-width="2" />
  {:else if id === 'tyres'}
    <circle cx="32" cy="32" r="24" fill="#1a1a1f" stroke="#fff5" stroke-width="1.5" />
    <circle cx="32" cy="32" r="14" fill="#2b3550" stroke="#aab" stroke-width="2" />
    <circle cx="32" cy="32" r="4" fill="#ccd" />
    <g stroke="#888" stroke-width="3" stroke-linecap="round">
      <path d="M32 8 V12" /><path d="M32 52 V56" /><path d="M8 32 H12" /><path d="M52 32 H56" />
      <path d="M15 15 L18 18" /><path d="M46 46 L49 49" /><path d="M49 15 L46 18" /><path d="M18 46 L15 49" />
    </g>
  {:else if id === 'permit'}
    <rect x="8" y="16" width="48" height="32" rx="4" fill="#e9e2cf" stroke="#fff5" stroke-width="1.5" />
    <rect x="8" y="16" width="48" height="7" rx="3" fill="#1d4f9c" />
    <rect x="13" y="27" width="12" height="15" rx="2" fill="#7a8494" />
    <circle cx="19" cy="32" r="3" fill="#cfd5dd" />
    <g fill="#5a6070"><rect x="29" y="28" width="22" height="3" /><rect x="29" y="34" width="18" height="3" /><rect x="29" y="40" width="14" height="3" /></g>
  {:else if id === 'insurance'}
    <path d="M32 8 L52 16 V30 C52 44 42 52 32 56 C22 52 12 44 12 30 V16 Z" fill="#2b8a5a" stroke="#fff5" stroke-width="1.5" />
    <path d="M23 32 L30 39 L42 25" fill="none" stroke="#e9f2e0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  {:else if id === 'headlight'}
    <path d="M30 14 C20 14 14 22 14 32 C14 42 20 50 30 50 Z" fill="#555e75" stroke="#fff5" stroke-width="1.5" />
    <ellipse cx="30" cy="32" rx="8" ry="14" fill="#fff3b0" />
    <path d="M38 24 L60 12 M38 32 L62 32 M38 40 L60 52" stroke="#ffe27a" stroke-width="2.5" stroke-linecap="round" opacity=".75" />
  {/if}
</svg>

<style>
  .pv { flex: none; padding: 4px; border-radius: 10px; background: #ffffff0d; border: 1px solid #ffffff1f; }
</style>
