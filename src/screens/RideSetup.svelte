<script lang="ts">
  import PageHeader from '../lib/ui/PageHeader.svelte';
  import { LEVELS } from '../lib/core/levels';
  import { BIKES, BIKE_TYPES } from '../lib/core/energy';
  import { ITEMS } from '../lib/core/shop';
  import { profile, settings, persistSettings, setBike, toggleEquip } from '../lib/settings.svelte';

  let selected = $state(settings.lastLevel);
  const THEME: Record<number, string> = { 1: 'Stage Night', 2: 'Rainy Ridge', 3: 'Dawn Highway' };
  const BLURB: Record<number, string> = { 1: 'Gentle hills. Learn the controls.', 2: 'Wet roads, murram and mud. Criminals on the dark stretches.', 3: 'Gravel, steep grades and sharp bends. The long way.' };
  const owned = $derived(ITEMS.filter((i) => profile.owned[i.id] > 0));
  function start(sound: boolean) {
    settings.sound = sound ? 'sound' : 'silent';
    settings.lastLevel = selected;
    persistSettings();
    location.hash = `#/play?level=${selected}`;
  }
</script>

<main class="page">
  <PageHeader title="Choose your ride" />

  <section aria-labelledby="h-road">
    <h2 id="h-road"><span>1</span> Road</h2>
    <fieldset class="row">
      <legend class="sr-only">Road</legend>
      {#each LEVELS as l}
        <label class="card" class:on={selected === l.id}>
          <input type="radio" name="lvl" value={l.id} bind:group={selected} />
          <b>{l.name}</b>
          <small>{THEME[l.id]} · {l.length} m</small>
          <em>{BLURB[l.id]}</em>
          <span class="st" aria-label="{profile.stars[l.id] ?? 0} of 3 stars">{'★'.repeat(profile.stars[l.id] ?? 0)}{'☆'.repeat(3 - (profile.stars[l.id] ?? 0))}</span>
        </label>
      {/each}
    </fieldset>
  </section>

  <section aria-labelledby="h-bike">
    <h2 id="h-bike"><span>2</span> Bike</h2>
    <fieldset class="row">
      <legend class="sr-only">Bike type</legend>
      {#each BIKE_TYPES as b}
        <label class="card" class:on={profile.bike === b}>
          <input type="radio" name="bike" value={b} checked={profile.bike === b} onchange={() => setBike(b)} />
          <b>{BIKES[b].name}</b>
          <small>{BIKES[b].blurb}</small>
          <em>Running low: {BIKES[b].lowNote}</em>
        </label>
      {/each}
    </fieldset>
  </section>

  <section aria-labelledby="h-kit">
    <h2 id="h-kit"><span>3</span> Safety kit</h2>
    {#if owned.length === 0}
      <p class="empty">Nothing yet. Earn points on a ride, then <a href="#/garage">visit the garage</a>.</p>
    {:else}
      <div class="kit">
        {#each owned as i}
          <button class="chip" class:on={profile.equipped.includes(i.id)} aria-pressed={profile.equipped.includes(i.id)} onclick={() => toggleEquip(i.id)}>
            {i.name}{#if !i.durable} ×{profile.owned[i.id]}{/if}
          </button>
        {/each}
      </div>
    {/if}
  </section>

  <div class="go">
    <button class="btn primary big" data-sound="start" onclick={() => start(true)}>Start with sound</button>
    <button class="btn ghost big" data-sound="start" onclick={() => start(false)}>Start silent</button>
  </div>
  <p class="tip">Voice guidance and sound can be changed any time in Settings.</p>
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 0 14px 40px; max-width: 56rem; margin: 0 auto; }
  section { margin: 14px 0; }
  h2 { font-size: 1.15rem; display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  h2 span { width: 28px; height: 28px; display: inline-grid; place-items: center; border-radius: 50%; background: var(--lantern); color: #1a0f02; font: 700 .95rem var(--font-title); }
  .row { border: 0; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 10px; }
  .card { position: relative; display: grid; gap: 4px; padding: 16px 14px 12px; min-height: 48px; text-align: center; border: 1px solid #ffffff22; border-radius: 50px 50px 10px 10px / 34px 34px 10px 10px; background: color-mix(in srgb, var(--ink2) 82%, transparent); cursor: pointer; transition: border-color .3s, box-shadow .3s; }
  .card input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .card:has(input:focus-visible) { outline: 2px solid var(--ghost); outline-offset: 3px; }
  .card.on { border-color: var(--lantern); box-shadow: 0 0 24px #ffb54755; }
  .card b { font-family: var(--font-title); color: var(--bone); letter-spacing: .05em; }
  .card small { opacity: .85; }
  .card em { color: var(--ghost); font-family: var(--font-display); font-size: .95rem; }
  .st { color: var(--lantern); letter-spacing: .2em; }
  .kit { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 44px; padding: 8px 16px; border-radius: 999px; border: 1px solid #ffffff33; background: #161a28; }
  .chip.on { border-color: var(--ghost); color: var(--ghost); box-shadow: 0 0 14px #7fe0d044; }
  .empty { opacity: .85; } .empty a { color: var(--ghost); }
  .go { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 18px; }
  .big { min-height: 56px; font-size: 1.1rem; padding: 14px 32px; }
  .tip { text-align: center; opacity: .75; font-size: .9rem; }
</style>
