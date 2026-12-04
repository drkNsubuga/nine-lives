<script lang="ts">
  /**
   * Shows a real in-game screenshot for each lesson key.
   * Falls back to the procedural SVG illustration when no screenshot is mapped.
   */
  interface Props { kind: string }
  let { kind }: Props = $props();

  /** Map every lesson key to a screenshot filename (no extension – we serve .webp). */
  const SHOTS: Record<string, string> = {
    pothole:              'pothole',
    overloaded:           'overloaded',
    wrongway:             'wrongway',
    pedestrian:           'pedestrian',
    helmet:               'helmet',
    matatu:               'matatu',
    bus:                  'bus',
    truck:                'truck',
    tractor:              'tractor',
    taxi:                 'taxi',
    police:               'police',
    checkpoint:           'police',
    animal:               'animal',
    snatcher:             'snatcher',
    roadblock:            'roadblock',
    decoy:                'roadblock',
    offroad:              'offroad',
    redlight:             'redlight',
    left_overtake:        'overtake',
    papers:               'papers',
    oncoming:             'wrongway',
    speeding:             'speeding',
    school_speeding:      'school',
    zebra_speeding:       'zebra',
    roundabout_speeding:  'roundabout',
    hump:                 'hump',
    zone:                 'zone',
  };

  const uid = Math.random().toString(36).slice(2, 7);
  const shot = SHOTS[kind];
</script>

{#if shot}
  <img
    src="/screenshots/{shot}.webp"
    alt=""
    aria-hidden="true"
    class="ss"
    loading="lazy"
    decoding="async"
    width="640"
    height="360"
  />
{:else}
  <!-- Procedural SVG fallback (should not be reached with the current lesson set) -->
  <svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="sky{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070d" /><stop offset="1" stop-color="#1a2232" /></linearGradient>
      <radialGradient id="lamp{uid}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd49a" stop-opacity=".9" /><stop offset="1" stop-color="#ff9a3c" stop-opacity="0" /></radialGradient>
      <radialGradient id="beam{uid}" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff1c9" stop-opacity=".55" /><stop offset="1" stop-color="#fff1c9" stop-opacity="0" /></radialGradient>
    </defs>
    <rect width="240" height="140" fill="url(#sky{uid})" />
    <path d="M0 88 Q40 70 80 82 T160 76 T240 84 V140 H0Z" fill="#0f1a18" />
    <path d="M96 84 L144 84 L230 140 L10 140Z" fill="#20232b" />
    <path d="M119 88 L121 88 L123 98 L117 98Z M116 106 L124 106 L127 122 L113 122Z" fill="#e8e1d0" opacity=".8" />
    <path d="M96 84 L10 140" stroke="#e8b931" stroke-width="2" /><path d="M144 84 L230 140" stroke="#e8b931" stroke-width="2" />
    <circle cx="200" cy="22" r="9" fill="#e9e6dc" opacity=".85" />
    <!-- ghost boda -->
    <g transform="translate(120 136) scale(0.9)">
      <path d="M-4 -10 L4 -10 L22 -46 L-22 -46Z" fill="url(#beam{uid})" opacity=".7" />
      <circle cx="-9" cy="0" r="6" fill="#0b0c10" stroke="#555b66" stroke-width="1.5" /><circle cx="9" cy="0" r="6" fill="#0b0c10" stroke="#555b66" stroke-width="1.5" />
      <path d="M-9 0 L-2 -8 L8 -8 L9 0" stroke="#7a2a24" stroke-width="3" fill="none" />
      <rect x="-6" y="-24" width="7" height="16" rx="3" fill="#1a1c2a" /><circle cx="-2.5" cy="-28" r="4" fill="#e8b931" />
    </g>
    <circle cx="34" cy="40" r="16" fill="url(#lamp{uid})" />
  </svg>
{/if}

<style>
  .ss {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 10px;
    display: block;
  }
  svg { width: 100%; height: auto; display: block; border-radius: 10px; }
</style>
