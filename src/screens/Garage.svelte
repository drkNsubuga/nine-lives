<script lang="ts">
  import PageHeader from '../lib/ui/PageHeader.svelte';
  import ItemPreview from '../lib/ui/ItemPreview.svelte';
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

<main class="page">
  <PageHeader title="Garage" />

  <section aria-labelledby="gb">
    <h2 id="gb">Your bike</h2>
    <div class="row">
      {#each BIKE_TYPES as b}
        <button class="card" class:on={profile.bike === b} aria-pressed={profile.bike === b} onclick={() => setBike(b)}>
          <b>{BIKES[b].name}</b>
          <small>{BIKES[b].blurb}</small>
          <em>{BIKES[b].lowNote}</em>
        </button>
      {/each}
    </div>
  </section>

  <section aria-labelledby="gs">
    <h2 id="gs">Safety shop</h2>
    <p class="note">Points come from every ride: distance, a clean ride, helmets, remedies and winning.</p>
    <ul class="shop">
      {#each ITEMS as i}
        <li>
          <div class="info">
            <ItemPreview id={i.id} />
            <div>
            <b>{i.name}</b> <span class="tag">{i.durable ? 'keeps' : 'single use'}</span>
            <p>{i.blurb}</p>
            </div>
          </div>
          <div class="act">
            <span class="own" aria-label="owned">Owned: {profile.owned[i.id]}</span>
            {#if profile.owned[i.id] > 0}
              <button class="btn ghost" data-sound="equip" aria-pressed={profile.equipped.includes(i.id)} onclick={() => toggleEquip(i.id)}>{profile.equipped.includes(i.id) ? 'Equipped' : 'Equip'}</button>
            {/if}
            <button class="btn primary" data-sound="none" disabled={profile.points < i.price || (i.durable && profile.owned[i.id] > 0)} onclick={() => buy(i.id)}>◈ {i.price}</button>
          </div>
        </li>
      {/each}
    </ul>
    <p class="msg" role="status">{msg}</p>
  </section>
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 0 14px 40px; max-width: 56rem; margin: 0 auto; }
  h2 { font-size: 1.15rem; margin: 14px 0 8px; }
  .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 10px; }
  .card { display: grid; gap: 4px; padding: 16px 14px 12px; text-align: center; border: 1px solid #ffffff22; border-radius: 50px 50px 10px 10px / 34px 34px 10px 10px; background: color-mix(in srgb, var(--ink2) 82%, transparent); color: var(--bone); }
  .card.on { border-color: var(--lantern); box-shadow: 0 0 24px #ffb54755; }
  .card b { font-family: var(--font-title); }
  .card em { color: var(--ghost); font-family: var(--font-display); font-size: .95rem; }
  .note { opacity: .85; }
  .shop { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .shop li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-left: 3px solid var(--ghost); background: color-mix(in srgb, var(--ink2) 75%, transparent); border-radius: 0 12px 12px 0; }
  .info { display: flex; align-items: center; gap: 12px; }
  .shop p { margin: 2px 0 0; opacity: .85; font-size: .92rem; }
  .tag { font-size: .75rem; padding: 2px 8px; border-radius: 999px; border: 1px solid #ffffff33; opacity: .85; }
  .act { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .own { opacity: .85; font-size: .9rem; }
  button:disabled { opacity: .45; cursor: not-allowed; }
  .msg { min-height: 1.4em; color: var(--lantern); }
</style>
