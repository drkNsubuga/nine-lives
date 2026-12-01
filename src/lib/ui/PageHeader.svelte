<script lang="ts">
  import { profile, ui } from '../settings.svelte';
  interface Props { title: string; back?: string; points?: boolean }
  let { title, back = '#/', points = true }: Props = $props();
</script>

<header class="ph">
  <a class="back" href={back} aria-label="Back">←</a>
  <h1>{title}</h1>
  <div class="right">
    {#if points}<span class="pts" aria-label="{profile.points} points">◈ {profile.points}</span>{/if}
    <button class="gear" data-sound="open" onclick={() => (ui.settingsOpen = true)} aria-label="Settings">⚙</button>
  </div>
</header>

<style>
  .ph { flex: none; z-index: 5; display: grid; grid-template-columns: 52px 1fr auto; align-items: center; gap: 8px; padding: calc(clamp(4px, 1.2dvh, 8px) + env(safe-area-inset-top)) 0 clamp(4px, 1.2dvh, 8px); }
  h1 { font-size: clamp(1.2rem, 4vw, 1.7rem); color: var(--lantern); text-align: center; text-shadow: 0 0 18px #ffb54755, 0 -1px 0 #000, 0 1px 0 #ffffff1a; animation: flicker 6s infinite; }
  h1::before, h1::after { content: '✦'; font-size: .6em; opacity: .5; margin: 0 .6em; vertical-align: middle; color: var(--ghost); }
  .back, .gear { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; border: 1px solid #ffffff2a; background: #161a28aa; color: var(--bone); text-decoration: none; font-size: 1.3rem; }
  .right { display: flex; align-items: center; gap: 8px; justify-content: flex-end; }
  .pts { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--lantern); color: var(--lantern); font: 600 .95rem var(--font-title); }
  .back:focus-visible, .gear:focus-visible { outline: 2px solid var(--ghost); }
  @media (max-height: 520px) { .back, .gear { width: 44px; height: 44px; } }
</style>
