<script lang="ts">
  import { LEVELS } from '../lib/core/levels';
  import { persist, settings } from '../lib/settings.svelte';

  let selected = $state(2);
  let installEvent = $state<(Event & { prompt?: () => Promise<void> }) | null>(null);
  $effect(() => {
    const on = (e: Event) => { e.preventDefault(); installEvent = e as Event & { prompt?: () => Promise<void> }; };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  });
  function start(sound: boolean) {
    settings.soundChoice = sound ? 'sound' : 'silent';
    persist();
    location.hash = `#/play?level=${selected}`;
  }
  const THEME: Record<number, string> = { 1: 'Stage Night', 2: 'Rainy Ridge', 3: 'Dawn Highway' };
</script>

<main class="menu">
  <div class="mist m1" aria-hidden="true"></div>
  <div class="mist m2" aria-hidden="true"></div>
  <div class="lamps" aria-hidden="true">{#each Array(9) as _, i}<span style="animation-delay:{-i * 0.7}s"></span>{/each}</div>
  <h1 class="flicker">Nine Lives</h1>
  <p class="sub">Night Boda</p>
  <p class="tag">Nine lanterns. One passenger. Take the long way home.</p>

  <fieldset class="levels">
    <legend class="sr-only">Choose a ride</legend>
    {#each LEVELS as l}
      <label class="lvl" class:on={selected === l.id}>
        <input type="radio" name="lvl" value={l.id} bind:group={selected} />
        <b>{l.name}</b>
        <small>{THEME[l.id]} · {l.length} m</small>
        <span class="st" aria-label="{settings.stars[l.id] ?? 0} of 3 stars">{'★'.repeat(settings.stars[l.id] ?? 0)}{'☆'.repeat(3 - (settings.stars[l.id] ?? 0))}</span>
      </label>
    {/each}
  </fieldset>

  <div class="start">
    <button class="btn primary" onclick={() => start(true)}>Start with sound</button>
    <button class="btn ghost" onclick={() => start(false)}>Start silent</button>
  </div>
  <label class="dl"><input type="checkbox" bind:checked={settings.dataLight} onchange={persist} /> Data-light mode (low quality, no music)</label>
  <nav class="links">
    <a href="#/daily">Daily ride</a>
    <a href="#/teach">Lessons</a>
    <a href="#/about">About &amp; credits</a>
    {#if installEvent}<button class="link" onclick={() => installEvent?.prompt?.()}>Install</button>{/if}
  </nav>
  <p class="real">Real riders don't get nine lives.</p>
</main>

<style>
  .menu { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px; text-align: center; overflow-y: auto;
    background: radial-gradient(ellipse 80% 60% at 50% 100%, #3a1d12 0%, transparent 70%), radial-gradient(ellipse at 50% 0%, #1b2140 0%, var(--ink) 70%); }
  h1 { font-size: clamp(3rem, 14vw, 6.5rem); color: var(--bone); text-shadow: 0 0 30px #ffb54788, 0 0 6px #ffb547; letter-spacing: .08em; }
  .sub { margin: -6px 0 0; font: italic 600 clamp(1.2rem, 4vw, 1.8rem) var(--font-display); color: var(--ghost); letter-spacing: .3em; text-transform: uppercase; }
  .tag { max-width: 26em; margin: 4px 0 8px; opacity: .9; font-style: italic; }
  .mist { position: absolute; left: -10%; right: -10%; height: 40%; filter: blur(40px); opacity: .35; pointer-events: none; animation: drift 18s ease-in-out infinite alternate; background: radial-gradient(ellipse, #7fe0d055, transparent 70%); }
  .m1 { top: 10%; } .m2 { bottom: 5%; animation-duration: 26s; animation-direction: alternate-reverse; }
  .lamps { position: absolute; top: 14px; display: flex; gap: 14px; }
  .lamps span { width: 8px; height: 12px; border-radius: 3px 3px 5px 5px; background: var(--lantern); box-shadow: 0 0 12px var(--lantern); animation: flicker 4s infinite; }
  .levels { border: 0; padding: 0; margin: 6px 0; display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; position: relative; }
  .lvl { position: relative; display: grid; gap: 2px; padding: 16px 18px 12px; min-width: 9.5em; min-height: 48px; border: 1px solid #ffffff22; border-radius: 60px 60px 10px 10px / 40px 40px 10px 10px; background: color-mix(in srgb, var(--ink2) 80%, transparent); cursor: pointer; transition: border-color .3s, box-shadow .3s; }
  .lvl input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
  .lvl:has(input:focus-visible) { outline: 2px solid var(--ghost); outline-offset: 3px; }
  .lvl.on { border-color: var(--lantern); box-shadow: 0 0 22px #ffb54755; }
  .lvl b { font-family: var(--font-display); }
  .lvl small { opacity: .8; }
  .st { color: var(--lantern); letter-spacing: .2em; }
  .start { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; margin-top: 6px; position: relative; }
  .dl { font-size: .9rem; opacity: .85; display: flex; align-items: center; gap: 8px; min-height: 44px; position: relative; }
  .links { display: flex; gap: 18px; flex-wrap: wrap; justify-content: center; position: relative; }
  .links a, .link { color: var(--ghost); background: none; border: none; text-decoration: underline; min-height: 44px; display: inline-flex; align-items: center; }
  .real { margin: 4px 0 0; font: italic 600 1rem var(--font-display); opacity: .8; position: relative; }
</style>
