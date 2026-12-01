<script lang="ts">
  /**
   * A translucent human ghost: head, shoulders, arms hanging, legs fading into mist. Faceless (the project never draws
   * faces), with a cold rim light and a soft inner glow so it reads as a person, not a shape.
   */
  let { cls = '' }: { cls?: string } = $props();
  const uid = Math.random().toString(36).slice(2, 7);
</script>

<svg class="ghost {cls}" viewBox="0 0 100 200" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="gb{uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f2fffb" stop-opacity=".95" />
      <stop offset=".45" stop-color="#cdeee6" stop-opacity=".75" />
      <stop offset=".8" stop-color="#9fd8cc" stop-opacity=".3" />
      <stop offset="1" stop-color="#7fe0d0" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="gc{uid}" cx="50%" cy="30%" r="55%"><stop offset="0" stop-color="#ffffff" stop-opacity=".55" /><stop offset="1" stop-color="#ffffff" stop-opacity="0" /></radialGradient>
    <filter id="gf{uid}" x="-30%" y="-10%" width="160%" height="130%"><feGaussianBlur stdDeviation="1.2" /></filter>
  </defs>
  <g filter="url(#gf{uid})">
    <path fill="url(#gb{uid})" stroke="#e8fffa" stroke-opacity=".5" stroke-width=".8"
      d="M50 8 C58 8 63 15 63 23 C63 30 59 35 55 37 L56 40 C66 42 74 46 77 54 L82 84 C83 90 84 100 82 108 L78 109 L74 86 L71 72 L70 104 L72 150 L68 196 L60 196 L56 150 L52 112 L48 112 L44 150 L40 196 L32 196 L28 150 L30 104 L29 72 L26 86 L22 109 L18 108 C16 100 17 90 18 84 L23 54 C26 46 34 42 44 40 L45 37 C41 35 37 30 37 23 C37 15 42 8 50 8 Z" />
    <ellipse cx="50" cy="60" rx="22" ry="34" fill="url(#gc{uid})" />
  </g>
</svg>

<style>
  .ghost { display: block; filter: drop-shadow(0 0 14px #7fe0d0aa); }
</style>
