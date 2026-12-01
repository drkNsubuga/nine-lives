<script lang="ts">
  import PageHeader from '../lib/ui/PageHeader.svelte';
  import ItemPreview from '../lib/ui/ItemPreview.svelte';
  import Paged from '../lib/ui/Paged.svelte';
  import { BIKES, BIKE_TYPES } from '../lib/core/energy';
  import { ITEMS } from '../lib/core/shop';
  import { profile, purchase, setBike, toggleEquip } from '../lib/settings.svelte';
  import { uiAudio } from '../lib/audio/ui';
  let msg = $state('');
  function buy(id: (typeof ITEMS)[number]['id']) {
    const ok = purchase(id);
    uiAudio.play(ok ? 'buy' : 'error');
    msg = ok ? 'Bought. It is in your kit.' : 'Not enough points, or you already own it.';
  }
</script>

<main class="screen">
  <PageHeader title="Garage" />

  <Paged label="Garage" col="24rem">
    <section class="keep" aria-labelledby="gb">
      <h2 id="gb">Your bike</h2>
      <div class="row">
        {#each BIKE_TYPES as b}
          <button class="card" class:on={profile.bike === b} aria-pressed={profile.bike === b} onclick={() => setBike(b)}><b>{BIKES[b].name}</b></button>
        {/each}
      </div>
      <p class="detail">{BIKES[profile.bike].blurb} <em>{BIKES[profile.bike].lowNote}</em></p>
    </section>

    <h2 id="gs">Safety shop</h2>
    <p class="note">Points come from every ride: distance, a clean ride, helmets, remedies and winning.</p>
    <ul class="shop" aria-labelledby="gs">
      {#each ITEMS as i}
        <li>
          <ItemPreview id={i.id} />
          <div class="info">
            <b>{i.name}</b> <span class="tag">{i.durable ? 'keeps' : 'single use'}</span>
            <p>{i.blurb}</p>
            <div class="act">
              <span class="own">Owned: {profile.owned[i.id]}</span>
              {#if profile.owned[i.id] > 0}
                <button class="btn ghost" data-sound="equip" aria-pressed={profile.equipped.includes(i.id)} onclick={() => toggleEquip(i.id)}>{profile.equipped.includes(i.id) ? 'Equipped' : 'Equip'}</button>
              {/if}
              <button class="btn primary" data-sound="none" disabled={profile.points < i.price || (i.durable && profile.owned[i.id] > 0)} onclick={() => buy(i.id)}>◈ {i.price}</button>
            </div>
          </div>
        </li>
      {/each}
    </ul>
  </Paged>
  <p class="msg" role="status">{msg}</p>
</main>

<style>
  h2 { font-size: 1.1rem; margin: 0 0 6px; }
  section { margin-bottom: 12px; }
  .row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .card { display: grid; place-items: center; min-height: 48px; padding: 8px 6px; text-align: center; border: 1px solid #ffffff22; border-radius: 40px 40px 10px 10px / 26px 26px 10px 10px; background: color-mix(in srgb, var(--ink2) 82%, transparent); color: var(--bone); }
  .card.on { border-color: var(--lantern); box-shadow: 0 0 24px #ffb54755; }
  .card b { font-family: var(--font-title); font-size: .92rem; line-height: 1.2; }
  .detail { margin: 6px 2px 0; font-size: .9rem; opacity: .9; }
  .detail em { color: var(--ghost); font-family: var(--font-display); }
  .note { opacity: .85; font-size: .88rem; margin: 0 0 8px; }
  .shop { list-style: none; padding: 0; margin: 0; }
  .shop li { display: flex; align-items: flex-start; gap: 10px; padding: 8px 10px; margin-bottom: 8px; border-left: 3px solid var(--ghost); background: color-mix(in srgb, var(--ink2) 75%, transparent); border-radius: 0 12px 12px 0; }
  .info { min-width: 0; flex: 1; }
  .shop p { margin: 2px 0 4px; opacity: .85; font-size: .88rem; line-height: 1.35; }
  .tag { font-size: .8rem; padding: 1px 8px; border-radius: 999px; border: 1px solid #ffffff33; opacity: .85; white-space: nowrap; }
  .act { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .act .btn { min-height: 44px; padding: 6px 16px; }
  .own { opacity: .85; font-size: .85rem; margin-right: auto; }
  button:disabled { opacity: .45; cursor: not-allowed; }
  .msg { min-height: 1.3em; margin: 4px 0 0; color: var(--lantern); text-align: center; font-size: .9rem; }
</style>
