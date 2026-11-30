<script lang="ts">
  import PageHeader from '../lib/ui/PageHeader.svelte';
  import Paged from '../lib/ui/Paged.svelte';
  import { LEVELS } from '../lib/core/levels';
  import { topEntries } from '../lib/core/progress';
  import { BIKES } from '../lib/core/energy';
  import { profile, todayUtc } from '../lib/settings.svelte';

  let tab = $state<'all' | 'daily' | number>('all');
  const rows = $derived(
    tab === 'all' ? topEntries(profile, { limit: 10 }) : tab === 'daily' ? topEntries(profile, { daily: todayUtc(), limit: 10 }) : topEntries(profile, { level: tab, limit: 10 }),
  );
  const lvlName = (id: number) => LEVELS.find((l) => l.id === id)?.name ?? '';
</script>

<main class="screen">
  <PageHeader title="Leaderboard" />
  <p class="note">Scores are kept on this device. Share a result card to show friends.</p>
  <div class="tabs" role="tablist">
    <button role="tab" aria-selected={tab === 'all'} class:on={tab === 'all'} onclick={() => (tab = 'all')}>All rides</button>
    <button role="tab" aria-selected={tab === 'daily'} class:on={tab === 'daily'} onclick={() => (tab = 'daily')}>Today's daily</button>
    {#each LEVELS as l}
      <button role="tab" aria-selected={tab === l.id} class:on={tab === l.id} onclick={() => (tab = l.id)}>{l.name}</button>
    {/each}
  </div>

  {#if rows.length === 0}
    <p class="empty">No rides here yet. <a href="#/ride">Start one.</a></p>
  {:else}
    <Paged label="Scores" col="22rem">
      <ol class="board">
        {#each rows as r, i}
          <li class:top={i === 0}>
            <span class="rank">{i + 1}</span>
            <span class="who"><b>{r.name}</b><small>{lvlName(r.level)} · {BIKES[r.bike].name} · {r.day}{r.daily ? ' · daily' : ''}</small></span>
            <span class="res">{r.won ? 'Delivered' : 'Lost'}<br />{r.lives}♥</span>
            <span class="score">{r.score}</span>
          </li>
        {/each}
      </ol>
    </Paged>
  {/if}
</main>

<style>
  .note { opacity: .8; text-align: center; font-size: .88rem; margin: 0 0 6px; }
  @media (max-height: 520px) { .note { display: none; } }
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin: 0 0 8px; }
  .tabs button { min-height: 44px; padding: 6px 14px; border-radius: 999px; border: 1px solid #ffffff33; background: #161a28; font-size: .88rem; }
  .tabs button.on { border-color: var(--lantern); color: var(--lantern); box-shadow: 0 0 14px #ffb54744; }
  .board { list-style: none; padding: 0; margin: 0; }
  .board li { display: grid; grid-template-columns: 2rem 1fr auto auto; align-items: center; gap: 10px; padding: 6px 12px; margin-bottom: 6px; border-radius: 12px; background: color-mix(in srgb, var(--ink2) 80%, transparent); border: 1px solid #ffffff1a; }
  .board li.top { border-color: var(--lantern); box-shadow: 0 0 22px #ffb54733; }
  .rank { font: 700 1.2rem var(--font-title); color: var(--lantern); text-align: center; }
  .who { display: grid; } .who small { opacity: .75; font-size: .8rem; }
  .res { opacity: .85; font-size: .9rem; }
  .score { font: 700 1.3rem var(--font-title); color: var(--bone); }
  .empty { text-align: center; opacity: .85; } .empty a { color: var(--ghost); }
</style>
