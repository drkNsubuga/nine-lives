<script lang="ts">
  import { LEVELS } from '../lib/core/levels';
  import { BIKES } from '../lib/core/energy';
  import { profile, settings, persistSettings, ui } from '../lib/settings.svelte';

  let installEvent = $state<(Event & { prompt?: () => Promise<void> }) | null>(null);
  $effect(() => {
    const on = (e: Event) => { e.preventDefault(); installEvent = e as Event & { prompt?: () => Promise<void> }; };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  });
  const best = $derived(profile.board[0]?.score ?? 0);
  const stars = $derived(LEVELS.reduce((a, l) => a + (profile.stars[l.id] ?? 0), 0));
  /** RIDE always starts a ride: the last road and bike, sound on unless the rider chose silent. */
  function ride() {
    if (settings.sound === 'ask') settings.sound = 'sound';
    persistSettings();
    location.hash = `#/play?level=${settings.lastLevel}`;
  }
</script>

<main class="menu">
  <div class="mist m1" aria-hidden="true"></div>
  <div class="mist m2" aria-hidden="true"></div>
  <div class="eyes" aria-hidden="true"><i></i><i></i></div>
  <svg class="web" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width=".8">
      <path d="M0 0 L100 0 M0 0 L0 100 M0 0 L82 82 M0 0 L100 45 M0 0 L45 100" />
      <path d="M26 0 Q22 22 0 26 M50 0 Q42 42 0 50 M76 0 Q62 62 0 76" />
    </g>
  </svg>

  <header class="top">
    <span class="pts"><span aria-label="{profile.points} points">◈ {profile.points} pts</span> <span class="stars" aria-label="{stars} of {LEVELS.length * 3} stars">★ {stars}/{LEVELS.length * 3}</span></span>
    <button class="gear" data-sound="open" onclick={() => (ui.settingsOpen = true)} aria-label="Settings">⚙</button>
  </header>

  <div class="stage">
    <div class="lamps" aria-hidden="true">{#each Array(9) as _, i}<span style="animation-delay:{-i * 0.7}s"></span>{/each}</div>

    <h1 class="flicker">Nine Lives</h1>
    <p class="sub">Night Boda</p>
    <p class="tag">Nine lanterns. One passenger. Take the long way home.</p>

    <button class="ride" data-sound="start" onclick={ride}><span>Ride</span><small>{BIKES[profile.bike].name} · {LEVELS.find((l) => l.id === settings.lastLevel)?.name ?? 'Rainy Ridge'}</small></button>
    <a class="change" href="#/ride">Change road, bike or kit</a>

    <nav class="tiles" aria-label="Main menu">
      <a href="#/garage"><b>Garage</b><small>Bike type and safety kit</small></a>
      <a href="#/board"><b>Leaderboard</b><small>Best: {best} pts</small></a>
      <a href="#/daily"><b>Daily ride</b><small>Same road for everyone today</small></a>
      <a href="#/teach"><b>Lessons</b><small>What the road teaches</small></a>
      <button data-sound="open" onclick={() => (ui.settingsOpen = true)}><b>Settings</b><small>Sound, voice, music, graphics</small></button>
      <a href="#/about"><b>About</b><small>Credits and licences</small></a>
    </nav>

    {#if installEvent}<p class="foot"><button class="link" onclick={() => installEvent?.prompt?.()}>Install app</button></p>{/if}
    <p class="real">Real riders don't get nine lives.</p>
  </div>
</main>

<style>
  .menu { position: fixed; inset: 0; height: 100dvh; display: flex; flex-direction: column; overflow: hidden; text-align: center;
    padding: calc(clamp(52px, 9dvh, 64px) + env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) calc(clamp(8px, 2dvh, 20px) + env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
    background: radial-gradient(ellipse 80% 50% at 50% 100%, #3a1d12 0%, transparent 70%), radial-gradient(ellipse at 50% 0%, #1b2140 0%, var(--ink) 70%); }
  /* margin:auto centres the stage when it fits and lets it scroll from the top when it does not (justify-content:center would clip the title). */
  .stage { position: relative; z-index: 1; margin: auto; width: 100%; max-width: 46rem; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .top { position: absolute; top: calc(10px + env(safe-area-inset-top)); left: 12px; right: 12px; display: flex; justify-content: space-between; align-items: center; z-index: 3; }
  .pts { padding: 6px 14px; border-radius: 999px; border: 1px solid var(--lantern); color: var(--lantern); font: 600 .95rem var(--font-title); background: #161a28cc; }
  .gear { width: 48px; height: 48px; border-radius: 50%; border: 1px solid #ffffff2a; background: #161a28cc; font-size: 1.3rem; }
  h1 { font-size: clamp(2.2rem, min(13vw, 10dvh), 6rem); line-height: 1.05; color: var(--bone); text-shadow: 0 0 30px #ffb54788, 0 0 6px #ffb547; letter-spacing: .08em; margin-top: 4px; }
  .sub { margin: 0; font: italic clamp(1.1rem, 4vw, 1.7rem) var(--font-display); color: var(--ghost); letter-spacing: .3em; text-transform: uppercase; text-shadow: 0 0 14px #7fe0d066; }
  .tag { max-width: 24em; margin: 2px 0 14px; opacity: .9; font-style: italic; font-family: var(--font-display); text-wrap: balance; }
  /* Mist: gradient only, no blur filter, and only transform animates, so it stays on the GPU compositor. */
  .mist { position: absolute; left: -15%; right: -15%; height: 45%; opacity: .3; pointer-events: none; will-change: transform; animation: drift 22s ease-in-out infinite alternate; background: radial-gradient(ellipse at center, #7fe0d066 0%, transparent 65%); }
  .m1 { top: 8%; } .m2 { bottom: 0; animation-duration: 30s; animation-direction: alternate-reverse; background: radial-gradient(ellipse at center, #ff9a6a44 0%, transparent 65%); }
  .eyes { position: absolute; top: 24%; right: 9%; display: flex; gap: 10px; pointer-events: none; animation: blink 9s infinite; }
  .eyes i { width: 9px; height: 5px; border-radius: 50%; background: var(--ghost); box-shadow: 0 0 10px 2px #7fe0d0aa; }
  .web { position: absolute; top: 0; left: 0; width: clamp(90px, 22vw, 190px); color: #ece6d833; pointer-events: none; }
  .lamps { display: flex; gap: clamp(8px, 3vw, 16px); margin-bottom: 8px; }
  .lamps span { width: 9px; height: 14px; border-radius: 3px 3px 6px 6px; background: var(--lantern); box-shadow: 0 0 12px var(--lantern); animation: flicker 4s infinite; }
  .ride { position: relative; display: grid; gap: 2px; padding: 16px 48px; width: min(100%, 22rem); border-radius: 999px; color: #1a0f02; border: 0; font: inherit; background: linear-gradient(180deg, #ffd27a, #ff9a3c); box-shadow: 0 0 40px #ffb54766, inset 0 -4px 0 #0003; transition: transform .15s, box-shadow .3s; }
  .ride span { font: 700 clamp(1.8rem, 6vw, 2.4rem) var(--font-title); letter-spacing: .2em; }
  .ride small { opacity: .75; font-size: .9rem; }
  /* Ride button: a slow amber pulse that mimics a flame catching in the wind. */
  @keyframes ride-glow {
    0%, 100% { box-shadow: 0 0 32px #ffb54755, inset 0 -4px 0 #0003; }
    40%       { box-shadow: 0 0 64px #ffb547cc, inset 0 -4px 0 #0003; }
    55%       { box-shadow: 0 0 24px #ff9a3c55, inset 0 -4px 0 #0003; }
    70%       { box-shadow: 0 0 70px #ffb547dd, inset 0 -4px 0 #0003; }
  }
  .ride { animation: ride-glow 5s ease-in-out infinite; }
  .ride:hover, .ride:focus-visible { animation: none; transform: translateY(-2px) scale(1.02); box-shadow: 0 0 60px #ffb547aa; outline: none; }
  .ride:active { animation: none; transform: scale(.98); }
  .change { color: var(--ghost); font-size: .95rem; min-height: 44px; display: inline-grid; place-items: center; }
  .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; width: 100%; margin-top: 6px; }
  .tiles a, .tiles button { display: grid; align-content: center; gap: 2px; padding: 12px 10px; min-height: 76px; text-align: center; text-decoration: none; color: var(--bone); border: 1px solid #ffffff22; border-radius: 40px 40px 10px 10px / 28px 28px 10px 10px; background: color-mix(in srgb, var(--ink2) 88%, transparent); transition: border-color .3s, box-shadow .3s, transform .15s; }
  .tiles b { font-family: var(--font-title); letter-spacing: .08em; color: var(--lantern); }
  .tiles small { opacity: .8; font-size: .82rem; line-height: 1.3; }
  .tiles a:hover, .tiles button:hover, .tiles a:focus-visible, .tiles button:focus-visible { border-color: var(--ghost); box-shadow: 0 0 22px #7fe0d044; transform: translateY(-2px); outline: none; }
  .foot { margin: 4px 0 0; opacity: .85; font-size: .9rem; }
  .link { background: none; border: none; color: var(--ghost); text-decoration: underline; min-height: 32px; }
  .real { margin: 0; font: italic 1rem var(--font-display); opacity: .8; }
  @keyframes blink { 0%, 62%, 100% { opacity: 0; } 66%, 72% { opacity: .9; } 76% { opacity: 0; } 82% { opacity: .9; } 86% { opacity: 0; } }
  @media (max-width: 560px) {
    .menu { padding-top: calc(60px + env(safe-area-inset-top)); }
    .tiles { grid-template-columns: repeat(2, 1fr); }
    .tiles a, .tiles button { min-height: 68px; }
    .eyes { top: 30%; right: 6%; }
  }
  .stars { opacity: .85; margin-left: 6px; }
  /* shorter phones: drop the decoration first, then shrink the tiles */
  @media (max-height: 760px) {
    .lamps { display: none; }
    .tag { margin-bottom: 6px; }
    .tiles a, .tiles button { min-height: 60px; padding: 8px 6px; }
    .tiles small { font-size: .78rem; }
  }
  @media (max-height: 660px) { .tag { display: none; } .tiles small { display: none; } .tiles a, .tiles button { min-height: 50px; } }
  /* short landscape phones: two columns of content would be ideal, but shrinking is enough */
  @media (max-height: 520px) {
    .menu { padding-top: calc(56px + env(safe-area-inset-top)); }
    h1 { font-size: clamp(2rem, 9vh, 3.4rem); }
    .tag, .real, .lamps { display: none; }
    .tiles { grid-template-columns: repeat(6, 1fr); }
    .tiles small { display: none; }
    .tiles a, .tiles button { min-height: 52px; padding: 8px 4px; border-radius: 22px 22px 8px 8px / 16px 16px 8px 8px; }
    .tiles b { font-size: .8rem; letter-spacing: .02em; }
  }
  @media (prefers-reduced-motion: reduce) { .eyes { display: none; } .mist { animation: none; } .ride { animation: none; } }
</style>
