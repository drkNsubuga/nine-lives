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
  <div class="lamps" aria-hidden="true">{#each Array(9) as _, i}<span style="animation-delay:{-i * 0.7}s"></span>{/each}</div>

  <div class="top">
    <span class="pts" aria-label="{profile.points} points">◈ {profile.points} pts</span>
    <button class="gear" data-sound="open" onclick={() => (ui.settingsOpen = true)} aria-label="Settings">⚙</button>
  </div>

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

  <p class="foot">★ {stars} of {LEVELS.length * 3} stars{#if installEvent} · <button class="link" onclick={() => installEvent?.prompt?.()}>Install app</button>{/if}</p>
  <p class="real">Real riders don't get nine lives.</p>
</main>

<style>
  .menu { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 16px; text-align: center; overflow-y: auto;
    background: radial-gradient(ellipse 80% 60% at 50% 100%, #3a1d12 0%, transparent 70%), radial-gradient(ellipse at 50% 0%, #1b2140 0%, var(--ink) 70%); }
  .top { position: absolute; top: calc(10px + env(safe-area-inset-top)); left: 12px; right: 12px; display: flex; justify-content: space-between; align-items: center; z-index: 2; }
  .pts { padding: 6px 14px; border-radius: 999px; border: 1px solid var(--lantern); color: var(--lantern); font: 600 .95rem var(--font-title); background: #161a28aa; }
  .gear { width: 48px; height: 48px; border-radius: 50%; border: 1px solid #ffffff2a; background: #161a28aa; font-size: 1.3rem; }
  h1 { font-size: clamp(3rem, 14vw, 6.5rem); color: var(--bone); text-shadow: 0 0 30px #ffb54788, 0 0 6px #ffb547; letter-spacing: .08em; margin-top: 28px; }
  .sub { margin: -6px 0 0; font: italic clamp(1.2rem, 4vw, 1.8rem) var(--font-display); color: var(--ghost); letter-spacing: .3em; text-transform: uppercase; }
  .tag { max-width: 26em; margin: 4px 0 10px; opacity: .9; font-style: italic; font-family: var(--font-display); }
  .mist { position: absolute; left: -10%; right: -10%; height: 40%; filter: blur(40px); opacity: .35; pointer-events: none; animation: drift 18s ease-in-out infinite alternate; background: radial-gradient(ellipse, #7fe0d055, transparent 70%); }
  .m1 { top: 10%; } .m2 { bottom: 5%; animation-duration: 26s; animation-direction: alternate-reverse; }
  .lamps { position: absolute; top: 14px; display: flex; gap: 14px; }
  .lamps span { width: 8px; height: 12px; border-radius: 3px 3px 5px 5px; background: var(--lantern); box-shadow: 0 0 12px var(--lantern); animation: flicker 4s infinite; }
  .ride { position: relative; display: grid; gap: 2px; padding: 16px 64px; min-width: min(86vw, 22rem); border-radius: 999px; text-decoration: none; color: #1a0f02; border: 0; cursor: pointer; font: inherit; background: linear-gradient(180deg, #ffd27a, #ff9a3c); box-shadow: 0 0 40px #ffb54766, inset 0 -4px 0 #0003; transition: transform .15s, box-shadow .3s; }
  .ride span { font: 700 clamp(1.8rem, 6vw, 2.4rem) var(--font-title); letter-spacing: .2em; }
  .ride small { opacity: .75; font-size: .9rem; }
  .ride:hover, .ride:focus-visible { transform: translateY(-2px) scale(1.02); box-shadow: 0 0 60px #ffb547aa; outline: none; }
  .change { color: var(--ghost); font-size: .95rem; min-height: 44px; display: inline-grid; place-items: center; }
  .tiles { position: relative; display: grid; grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr)); gap: 10px; width: min(92vw, 44rem); margin-top: 10px; }
  .tiles a, .tiles button { display: grid; gap: 2px; padding: 14px 12px 12px; min-height: 76px; text-align: center; text-decoration: none; color: var(--bone); border: 1px solid #ffffff22; border-radius: 40px 40px 10px 10px / 28px 28px 10px 10px; background: color-mix(in srgb, var(--ink2) 80%, transparent); transition: border-color .3s, box-shadow .3s, transform .15s; }
  .tiles b { font-family: var(--font-title); letter-spacing: .08em; color: var(--lantern); }
  .tiles small { opacity: .8; font-size: .82rem; }
  .tiles a:hover, .tiles button:hover, .tiles a:focus-visible, .tiles button:focus-visible { border-color: var(--ghost); box-shadow: 0 0 22px #7fe0d044; transform: translateY(-2px); outline: none; }
  .foot { margin: 8px 0 0; opacity: .85; font-size: .9rem; position: relative; }
  .link { background: none; border: none; color: var(--ghost); text-decoration: underline; min-height: 32px; }
  .real { margin: 2px 0 0; font: italic 1rem var(--font-display); opacity: .8; position: relative; }
</style>
