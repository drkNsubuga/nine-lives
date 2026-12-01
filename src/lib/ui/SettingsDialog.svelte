<script lang="ts">
  import { settings, persistSettings, ui, hooks, resetProfile, persistProfile } from '../settings.svelte';
  import { clearTrack, loadTrack, saveTrack } from '../audio/custommusic';
  import type { Voice } from '../audio/voice';
  import { uiAudio } from '../audio/ui';
  import { GAME_KEYS, RIDING_KEYS } from '../input/shortcuts';
  import Paged from './Paged.svelte';
  type Tab = 'sound' | 'voice' | 'music' | 'graphics' | 'keys' | 'data';
  const TABS: [Tab, string][] = [['sound', 'Sound'], ['voice', 'Voice'], ['music', 'Music'], ['graphics', 'Graphics'], ['keys', 'Keys'], ['data', 'Data']];
  let tab = $state<Tab>('sound');
  const beep = (e: Event) => uiAudio.level(Number((e.currentTarget as HTMLInputElement).value));

  let dlg: HTMLDialogElement;
  let note = $state('');
  let voiceList = $state<SpeechSynthesisVoice[]>([]);
  let previewer: Voice | null = null;

  $effect(() => {
    if (!dlg) return;
    if (ui.settingsOpen && !dlg.open) {
      dlg.showModal();
      refreshVoices();
    } else if (!ui.settingsOpen && dlg.open) dlg.close();
  });
  $effect(() => {
    // persist whenever any setting changes
    JSON.stringify($state.snapshot(settings));
    persistSettings();
  });

  function refreshVoices() {
    if (typeof speechSynthesis === 'undefined') return;
    const all = speechSynthesis.getVoices();
    voiceList = [...all.filter((v) => v.lang.toLowerCase().startsWith('en')), ...all.filter((v) => !v.lang.toLowerCase().startsWith('en'))];
  }
  async function preview() {
    // after the new choice reaches the running game (settings apply in an effect)
    if (hooks.preview) { const p = hooks.preview; setTimeout(() => p(), 30); return; }
    previewer ??= new (await import('../audio/voice')).Voice();
    previewer.uri = settings.voiceUri;
    previewer.volume = settings.voice * settings.master;
    previewer.preview();
  }
  async function pickTrack(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const r = await saveTrack(file);
    if (!r.ok) { note = r.reason; input.value = ''; return; }
    settings.customMusic = r.name;
    settings.customMusicOn = true;
    const ok = hooks.customTrack ? await hooks.customTrack(file) : true;
    note = ok ? `Playing your track: ${r.name}` : 'Saved, but this browser could not decode it. The built-in music stays on.';
    input.value = '';
  }
  async function removeTrack() {
    await clearTrack();
    settings.customMusic = null;
    await hooks.customTrack?.(null);
    note = 'Your track was removed.';
  }
  async function toggleCustom() {
    if (hooks.customTrack) await hooks.customTrack(settings.customMusicOn ? await loadTrack() : null);
  }
  function reset() {
    if (!confirm('Reset points, items and the leaderboard on this device?')) return;
    resetProfile();
    persistProfile();
    note = 'Progress reset.';
  }
  function onClose() {
    ui.settingsOpen = false;
  }
</script>

<dialog bind:this={dlg} onclose={onClose} aria-labelledby="st">
  <form method="dialog" class="wrap" onsubmit={(e) => e.preventDefault()}>
    <header>
      <h2 id="st">Settings</h2>
      <button type="button" class="x" data-sound="close" onclick={() => (ui.settingsOpen = false)} aria-label="Close settings">✕</button>
    </header>

    <div class="tabs" role="tablist" aria-label="Settings sections">
      {#each TABS as [id, name]}
        <button type="button" role="tab" id="tab-{id}" aria-controls="set-{id}" aria-selected={tab === id} class:on={tab === id} data-sound="tab" onclick={() => (tab = id)}>{name}</button>
      {/each}
    </div>

    <Paged label="Settings" col="20rem">
    {#if tab === 'sound'}
    <div id="set-sound" role="tabpanel" aria-labelledby="tab-sound">
      <h3>Sound</h3>
      <label class="row"><span>Sound on start</span>
        <select bind:value={settings.sound}><option value="ask">Ask me</option><option value="sound">Always on</option><option value="silent">Always silent</option></select>
      </label>
      <label class="row"><span>Master volume</span><input type="range" min="0" max="1" step="0.05" bind:value={settings.master} oninput={beep} /></label>
      <label class="row"><span>Music</span><input type="range" min="0" max="1" step="0.05" bind:value={settings.music} oninput={beep} /></label>
      <label class="row"><span>Effects</span><input type="range" min="0" max="1" step="0.05" bind:value={settings.sfx} oninput={beep} /></label>
    </div>
    {/if}

    {#if tab === 'voice'}
    <div id="set-voice" role="tabpanel" aria-labelledby="tab-voice">
      <h3>Voice guidance</h3>
      <label class="row"><span>Spoken warnings</span><input type="checkbox" bind:checked={settings.voiceOn} /></label>
      <label class="row"><span>Voice volume</span><input type="range" min="0" max="1" step="0.05" bind:value={settings.voice} oninput={beep} onchange={preview} /></label>
      <label class="row"><span>Voice</span>
        <select bind:value={settings.voiceUri} onfocus={refreshVoices} onchange={preview}>
          <option value={null}>Recorded narrator (ElevenLabs)</option>
          {#each voiceList as v}<option value={v.voiceURI}>{v.name} ({v.lang})</option>{/each}
        </select>
      </label>
      <p class="hint">The recorded narrator is the default. Any other voice comes from your browser and reads every line; "Natural" or "Neural" voices (Edge, Chrome) sound best.</p>
      <button type="button" class="btn ghost" onclick={preview}>Test voice</button>
      <label class="row"><span>On-screen captions</span>
        <select bind:value={settings.captions}><option value="auto">Auto (when sound is off)</option><option value="on">Always</option><option value="off">Never</option></select>
      </label>
    </div>
    {/if}

    {#if tab === 'music'}
    <div id="set-music" role="tabpanel" aria-labelledby="tab-music">
      <h3>Your music</h3>
      <p class="hint">Play your own track in the background. It stays on this device and is never uploaded.</p>
      <label class="file btn ghost">Choose a song<input type="file" accept="audio/*" onchange={pickTrack} /></label>
      {#if settings.customMusic}
        <p class="track">♪ {settings.customMusic}</p>
        <label class="row"><span>Use my track</span><input type="checkbox" bind:checked={settings.customMusicOn} onchange={toggleCustom} /></label>
        <button type="button" class="btn ghost" onclick={removeTrack}>Remove</button>
      {/if}
    </div>
    {/if}

    {#if tab === 'graphics'}
    <div id="set-graphics" role="tabpanel" aria-labelledby="tab-graphics">
      <h3>Graphics and comfort</h3>
      <label class="row"><span>Quality</span>
        <select bind:value={settings.quality}><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
      </label>
      <label class="row"><span>Data-light mode</span><input type="checkbox" bind:checked={settings.dataLight} /></label>
      <label class="row"><span>Vibration</span><input type="checkbox" bind:checked={settings.haptics} /></label>
      <label class="row"><span>Motion</span>
        <select bind:value={settings.motion}><option value="system">Follow device</option><option value="reduced">Reduced</option><option value="full">Full</option></select>
      </label>
      <label class="row"><span>Phone controls</span>
        <select bind:value={settings.touch}><option value="swipe">Gestures (hold, swipe)</option><option value="buttons">Buttons</option></select>
      </label>
      <label class="row"><span>Time of day</span>
        <select bind:value={settings.theme}><option value="night">Night (haunted)</option><option value="day">Day</option></select>
      </label>
    </div>
    {/if}

    {#if tab === 'keys'}
    <div id="set-keys" role="tabpanel" aria-labelledby="tab-keys">
      <h3>Keyboard shortcuts</h3>
      <p class="hint">Touch (gestures): hold anywhere to ride, lift to coast, swipe left or right to change lane, swipe down and hold to brake. FLASH and SOS are buttons. Buttons mode: ◀ ▶, SLOW and GO.</p>
      <h4>Riding</h4>
      <dl class="keys">{#each RIDING_KEYS as k}<dt>{k.keys}</dt><dd>{k.does}</dd>{/each}</dl>
      <h4>Game</h4>
      <dl class="keys">{#each GAME_KEYS as k}<dt>{k.keys}</dt><dd>{k.does}</dd>{/each}</dl>
    </div>
    {/if}

    {#if tab === 'data'}
    <div id="set-data" role="tabpanel" aria-labelledby="tab-data">
      <h3>Data</h3>
      <button type="button" class="btn ghost" onclick={reset}>Reset progress</button>
    </div>
    {/if}
    </Paged>

    <p class="note" role="status">{note}</p>
    <button type="button" class="btn primary done" data-sound="close" onclick={() => (ui.settingsOpen = false)}>Done</button>
  </form>
</dialog>

<style>
  /* fixed size (no jumping between tabs), never taller than the screen, never scrolls: overflow turns pages */
  dialog { border: 1px solid color-mix(in srgb, var(--lantern) 45%, transparent); border-radius: 18px; padding: 0; width: min(94vw, 40rem); height: min(92dvh, 34rem); max-height: none; max-width: none; background: linear-gradient(180deg, #1b1f31, #0f111b); color: var(--bone); box-shadow: 0 0 80px #000; overflow: hidden; }
  dialog::backdrop { background: #05060acc; backdrop-filter: blur(3px); }
  .wrap { height: 100%; display: flex; flex-direction: column; padding: 4px clamp(10px, 3vw, 18px) clamp(8px, 2dvh, 16px); }
  header, .tabs, .note, .done { flex: none; }
  header { display: flex; justify-content: space-between; align-items: center; padding: clamp(4px, 1.5dvh, 10px) 0 4px; }
  h2 { color: var(--lantern); font-size: 1.3rem; }
  .tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
  .tabs button { flex: 1 0 auto; min-height: 40px; padding: 4px 10px; border-radius: 999px; border: 1px solid #ffffff2a; background: #12141f; font-size: .88rem; }
  .tabs button.on { border-color: var(--lantern); color: var(--lantern); box-shadow: 0 0 12px #ffb54744; }
  h3 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .x { width: 44px; height: 44px; border-radius: 50%; border: 1px solid #ffffff33; background: transparent; }
  .row { display: grid; grid-template-columns: 1fr minmax(0, 1.2fr); align-items: center; gap: 10px; min-height: 44px; }
  .row input[type='range'] { width: 100%; accent-color: var(--lantern); }
  .row input[type='checkbox'] { width: 24px; height: 24px; justify-self: end; accent-color: var(--lantern); }
  select { min-height: 44px; border-radius: 10px; border: 1px solid #ffffff33; background: #12141f; color: var(--bone); padding: 0 8px; width: 100%; }
  h4 { font-size: .9rem; margin: 10px 0 4px; opacity: .9; }
  .keys { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; margin: 0; font-size: .9rem; }
  .keys dt { color: var(--lantern); font-family: var(--font-title); white-space: nowrap; }
  .keys dd { margin: 0; opacity: .9; }
  .hint { opacity: .8; font-size: .88rem; margin: 4px 0 8px; }
  .track { color: var(--lantern); margin: 6px 0; word-break: break-all; }
  .file { position: relative; display: inline-grid; place-items: center; overflow: hidden; cursor: pointer; }
  .file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .note { min-height: 1.3em; margin: 4px 0; color: var(--lantern); font-size: .9rem; }
  .done { width: 100%; }
  @media (max-height: 520px) { .done { min-height: 40px; } }
</style>
