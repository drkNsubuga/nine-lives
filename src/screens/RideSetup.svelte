<script lang="ts">
  import PageHeader from '../lib/ui/PageHeader.svelte';
  import Paged from '../lib/ui/Paged.svelte';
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

<main class="screen">
  <PageHeader title="Choose your ride" />

  <Paged label="Ride choices" col="26rem">
  <section class="keep" aria-labelledby="h-road">
    <h2 id="h-road"><span>1</span> Road</h2>
    <fieldset class="row">
      <legend class="sr-only">Road</legend>
      {#each LEVELS as l}
        <label class="card" class:on={selected === l.id}>
          <input type="radio" name="lvl" value={l.id} bind:group={selected} />
          <b>{l.name}</b>
          <small>{THEME[l.id]} · {l.length} m</small>
          <span class="st" aria-label="{profile.stars[l.id] ?? 0} of 3 stars">{'★'.repeat(profile.stars[l.id] ?? 0)}{'☆'.repeat(3 - (profile.stars[l.id] ?? 0))}</span>
        </label>
      {/each}
    </fieldset>
    <p class="detail">{BLURB[selected]}</p>
  </section>

  <section class="keep" aria-labelledby="h-bike">
    <h2 id="h-bike"><span>2</span> Bike</h2>
    <fieldset class="row">
      <legend class="sr-only">Bike type</legend>
      {#each BIKE_TYPES as b}
        <label class="card" class:on={profile.bike === b}>
          <input type="radio" name="bike" value={b} checked={profile.bike === b} onchange={() => setBike(b)} />
          <b>{BIKES[b].name}</b>
        </label>
      {/each}
    </fieldset>
    <p class="detail">{BIKES[profile.bike].blurb} <em>Running low: {BIKES[profile.bike].lowNote}</em></p>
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
  </Paged>

  <div class="go">
    <button class="btn primary big" data-sound="start" onclick={() => start(true)}>Start with sound</button>
    <button class="btn ghost big" data-sound="start" onclick={() => start(false)}>Start silent</button>
  </div>
  <p class="tip">Voice guidance and sound can be changed any time in Settings.</p>
</main>

<style>
  section { margin: 0 0 clamp(6px, 2dvh, 14px); }
  h2 { font-size: 1.1rem; display: flex; align-items: center; gap: 10px; margin-bottom: clamp(4px, 1dvh, 8px); }
  h2 span { width: 26px; height: 26px; display: inline-grid; place-items: center; border-radius: 50%; background: var(--lantern); color: #1a0f02; font: 700 .9rem var(--font-title); }
  .row { border: 0; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .detail { margin: 6px 2px 0; font-size: .92rem; opacity: .9; }
  .detail em { color: var(--ghost); font-family: var(--font-display); }
  .card { position: relative; display: grid; align-content: center; gap: 2px; padding: clamp(6px, 1.6dvh, 14px) 6px; min-height: 48px; text-align: center; border: 1px solid #ffffff22; border-radius: 50px 50px 10px 10px / 34px 34px 10px 10px; background: color-mix(in srgb, var(--ink2) 82%, transparent); cursor: pointer; transition: border-color .3s, box-shadow .3s; }
  .card input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .card:has(input:focus-visible) { outline: 2px solid var(--ghost); outline-offset: 3px; }
  .card.on { border-color: var(--lantern); box-shadow: 0 0 24px #ffb54755; }
  .card b { font-family: var(--font-title); color: var(--bone); letter-spacing: .05em; }
  .card small { opacity: .85; }
  .card b { font-size: .95rem; line-height: 1.2; }
  .card small { font-size: .78rem; line-height: 1.25; }
  .st { color: var(--lantern); letter-spacing: .2em; font-size: .85rem; }
  .kit { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { min-height: 44px; padding: 6px 14px; border-radius: 999px; border: 1px solid #ffffff33; background: #161a28; font-size: .9rem; }
  .chip.on { border-color: var(--ghost); color: var(--ghost); box-shadow: 0 0 14px #7fe0d044; }
  .empty { opacity: .85; } .empty a { color: var(--ghost); }
  .go { display: flex; gap: 10px; justify-content: center; padding-top: clamp(6px, 1.5dvh, 12px); }
  .big { min-height: 52px; font-size: 1.05rem; padding: 10px clamp(14px, 4vw, 32px); flex: 0 1 16rem; }
  .tip { text-align: center; opacity: .75; font-size: .85rem; margin: 4px 0 0; }
  @media (max-height: 700px) { .tip { display: none; } }
  @media (max-height: 520px) { .big { min-height: 44px; } .card small { display: none; } }
</style>
