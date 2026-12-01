<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { GameHandle, RideResult, Snapshot } from '../game';
  import { getLevel, dailySeed, starsFor } from '../lib/core/levels';
  import { buildLoadout } from '../lib/core/shop';
  import { settle, addStars, hooks, profile, settings, todayUtc, ui, persistProfile, persistSettings } from '../lib/settings.svelte';
  import { isDebug } from '../lib/perf/debug';
  import { shortcutAction } from '../lib/input/shortcuts';
  import { uiAudio } from '../lib/audio/ui';
  import Hud from '../lib/ui/Hud.svelte';
  import Loading from '../lib/ui/Loading.svelte';
  import Mirrors from '../lib/ui/Mirrors.svelte';
  import Overlay from '../lib/ui/Overlay.svelte';
  import PauseOverlay from '../lib/ui/PauseOverlay.svelte';
  import TouchPad from '../lib/ui/TouchPad.svelte';
  import Whisper from '../lib/ui/Whisper.svelte';
  import RainDrops from '../lib/ui/RainDrops.svelte';
  import DreadVeil from '../lib/ui/DreadVeil.svelte';

  interface Props { levelId: number; daily?: boolean; learner?: boolean }
  let { levelId, daily = false, learner = false }: Props = $props();

  const CUE_LABEL: Record<string, string> = {
    hit: '[ thud ]', crash: '[ metal crashes and scrapes ]', howl: '[ a ghost howls ]', lifeLost: '[ a bell, falling ]', pothole: '[ bump ]', helmet: '[ chime ]', zoneWarning: '[ low drone ]',
    zoneSpeeding: '[ heartbeat ]', gameOver: '[ a quiet tone ]', win: '[ birdsong ]', horn: '[ a horn ]', skid: '[ tyres slide ]',
    violation: '[ a low chime ]', thunder: '[ distant thunder ]', passby: '[ a vehicle passes ]', cough: '[ engine coughs ]', stall: '[ engine stalls ]',
    limp: '[ two soft beeps ]', alert: '[ a warning chime ]', robbed: '[ a low tone ]', flashclick: '[ click ]', sosdial: '[ dialling ]', charge: '[ a rising chime ]', dog: '[ a dog barks ]', goat: '[ a goat bleats ]', cow: '[ a cow lows ]',
  };

  let canvas: HTMLCanvasElement;
  let root: HTMLDivElement;
  let game = $state.raw<GameHandle | null>(null);
  let loading = $state(0.05);
  let failed = $state(false);
  let snap = $state<Snapshot | null>(null);
  let whisper = $state({ text: '', id: 0 });
  let cue = $state('');
  let result = $state<(RideResult & { points: number; best: boolean }) | null>(null);
  let hurt = $state(0);
  let hint = $state(false);
  let ready = $state(false);
  const reduced = $derived(settings.motion === 'reduced' || (settings.motion === 'system' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  // black spots and real danger drain the colour from the night (skipped on Low quality: a filter costs a little GPU)
  const drain = $derived(snap && settings.quality !== 'low' ? Math.min(0.75, Math.max(snap.blackSpot * (snap.respected ? 0.35 : 0.7), snap.dread * 0.45)) * (settings.theme === 'day' ? 0.35 : 1) : 0);

  // the route is keyed, so these are fixed for the life of the screen
  const seed = untrack(() => (daily ? dailySeed(new Date()) : (Math.random() * 2 ** 31) >>> 0));
  const level = untrack(() => getLevel(learner ? 1 : daily ? 2 : levelId));
  const kit = untrack(() => { const k = buildLoadout(profile.bike, profile.owned, profile.equipped); if (learner) k.loadout.learner = true; return k; });
  const reminders = untrack(() => (learner ? [...profile.school.topics] : []));

  function hasWebGL(): boolean {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  }

  // live settings changes reach the running game
  $effect(() => {
    const s = $state.snapshot(settings);
    game?.applySettings(s);
  });

  onMount(() => {
    if (!hasWebGL()) { failed = true; return; }
    let alive = true;
    const unlock = () => game?.resumeAudio();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', hotkey);
    (async () => {
      loading = 0.2;
      const mod = await import('../game');
      if (!alive) return;
      loading = 0.3;
      game = await mod.startGame({
        canvas,
        root,
        levelId: level.id,
        seed,
        daily,
        reminders,
        loadout: kit.loadout,
        settings: $state.snapshot(settings),
        sound: settings.sound === 'sound',
        debug: isDebug(),
        skipTutorial: false,
        onProgress: (p) => (loading = 0.3 + p * 0.65),
        onSnapshot: (s) => {
          if (snap && s.lives < snap.lives) hurt++;
          snap = s;
          ready = true;
        },
        onWhisper: (text) => { if (text) whisper = { text, id: whisper.id + 1 }; },
        onCue: (c) => { const l = CUE_LABEL[c]; if (l) cue = l; },
        onEnd: (r) => {
          const stars = r.won ? Math.max(1, starsFor(r.lives)) : 0;
          if (stars) addStars(r.levelId, stars);
          const prevBest = profile.board.filter((e) => e.level === r.levelId).reduce((m, e) => Math.max(m, e.score), 0);
          settle({ score: r.score, net: r.net, level: r.levelId, lives: r.lives, won: r.won, daily: r.daily, day: todayUtc(), consumed: kit.consumed, stolen: r.stolen, log: r.log, learner });
          persistProfile();
          result = { ...r, points: profile.points, best: r.score > prevBest };
        },
      });
      hooks.customTrack = (b) => game!.setCustomMusic(b);
      hooks.preview = () => game?.previewVoice();
      loading = 1;
      setTimeout(() => (hint = !!game && game.audioBlocked() && settings.sound === 'sound'), 1200);
      setTimeout(() => (hint = false), 9000);
    })().catch(() => (failed = true));
    return () => {
      alive = false;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('keydown', hotkey);
      hooks.customTrack = undefined;
      hooks.preview = undefined;
      game?.dispose();
    };
  });

  function hotkey(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ui.settingsOpen || !game || !snap) return;
    const t = e.target as HTMLElement | null;
    if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    const a = shortcutAction(e.code);
    if (!a || (a === 'enter' && t && /^(BUTTON|A)$/.test(t.tagName))) return;
    if (a === 'pause') { if (result) return; if (snap.paused) game.resume(); else game.pause(); }
    else if (a === 'mute') toggleMute();
    else if (a === 'voice') settings.voiceOn = !settings.voiceOn;
    else if (a === 'restart') { if (snap.paused || result) again(); else return; }
    else if (a === 'enter') { if (result) again(); else if (snap.paused) game.resume(); else return; }
    else { settings.master = Math.max(0, Math.min(1, Math.round((settings.master + (a === 'volUp' ? 0.1 : -0.1)) * 10) / 10)); persistSettings(); uiAudio.level(settings.master); }
    e.preventDefault();
  }

  function again() {
    // rider school owed after this ride: the quiz comes before the next ride
    if (profile.school.stage !== 'none' && !learner) { location.hash = '#/school'; return; }
    result = null;
    game?.restart();
  }
  function toggleMute() {
    game?.toggleMute();
    if (snap) snap = { ...snap, muted: !snap.muted };
  }
  function openSettings() {
    game?.pause();
    ui.settingsOpen = true;
  }
</script>

<div class="play" bind:this={root} data-phase={snap?.phase ?? 'loading'}>
  <canvas bind:this={canvas} aria-label="Night road, boda ride" style:filter={drain > 0.02 ? `saturate(${1 - drain}) contrast(${1 + drain * 0.15})` : null}></canvas>
  {#if failed}
    <section class="fail">
      <h2>The road needs WebGL</h2>
      <p>Your browser can't draw the 3D night. You can still read what the ride teaches.</p>
      <a class="btn primary" href="#/teach">Read the lessons</a>
      <a class="btn" href="#/">Back</a>
    </section>
  {:else}
    {#if !ready}<Loading progress={loading} />{/if}
    {#if snap && ready && game}
      {#if snap.kmh > 50 && !snap.paused}<div class="streaks" style="opacity:{Math.min(0.5, (snap.kmh - 50) / 40)}" aria-hidden="true"></div>{/if}
      {#if level.theme === 'ridge' && settings.quality !== 'low'}<RainDrops speed={snap.paused ? 0 : snap.kmh / 3.6} />{/if}
      {#key hurt}<div class="vignette" class:pulse={hurt > 0} aria-hidden="true"></div>{/key}
      {#if !snap.paused}<DreadVeil level={snap.dread} cause={snap.dreadCause} blackSpot={snap.blackSpot} respected={snap.respected} {reduced} scare={snap.scare} nod={snap.nod} day={settings.theme === 'day'} />{/if}
      <Hud {snap} {hurt} onmute={toggleMute} onpause={() => game?.pause()} />
      <Mirrors behind={snap.behind} warn={snap.warnBehind} side="left" />
      <Mirrors behind={snap.behind} warn={snap.warnBehind} side="right" />
      {#if snap.ambush > 0}
        <div class="alert" role="alert"><b>Do not stop here. Ride on!</b><div class="meter"><i style="width:{snap.ambush * 100}%"></i></div></div>
      {:else if snap.snatcherNear}
        <div class="alert" role="alert"><b>Snatcher close. Flash your light!</b></div>
      {/if}
      <Whisper text={whisper.text} id={whisper.id} {cue} />
      <button class="skip" onclick={() => game?.skipTutorial()}>Skip tips</button>
      {#if hint}<button class="hint" onclick={() => { game?.resumeAudio(); hint = false; }} aria-label="Turn sound on">🔈 Tap for sound</button>{/if}
      <TouchPad controls={game.controls} ready={snap.flashReady} sosLeft={snap.sos} mode={settings.touch} braking={snap.kmh > 0 && game.controls.slow} />
      {#if snap.paused && !result}<PauseOverlay onresume={() => game?.resume()} onrestart={again} onsettings={openSettings} />{/if}
    {/if}
    {#if result}<Overlay {result} onagain={again} onannounce={(k) => game?.announce(k)} />{/if}
  {/if}
</div>

<style>
  .play { position: fixed; inset: 0; background: var(--ink); }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .streaks { position: absolute; inset: 0; pointer-events: none; background: repeating-conic-gradient(from 0deg at 50% 46%, #ffffff00 0deg 5deg, #ffffff14 5deg 6deg); mask-image: radial-gradient(ellipse at 50% 46%, transparent 38%, #000 82%); -webkit-mask-image: radial-gradient(ellipse at 50% 46%, transparent 38%, #000 82%); }
  @media (prefers-reduced-motion: reduce) { .streaks { display: none; } }
  .vignette { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at center, transparent 55%, #000a 100%); }
  .vignette.pulse { animation: ember .9s ease-out 1; }
  @keyframes ember { 0% { box-shadow: inset 0 0 140px 30px #ff5a3caa; } 100% { box-shadow: inset 0 0 140px 30px #ff5a3c00; } }
  .alert { position: absolute; left: 50%; top: 38%; transform: translateX(-50%); padding: 10px 20px; border-radius: 14px; background: #1a0b0be0; border: 1px solid var(--ember); color: #ffd7cf; text-align: center; font: 600 1.05rem var(--font-display); pointer-events: none; }
  .meter { margin-top: 6px; height: 6px; border-radius: 3px; background: #ffffff22; overflow: hidden; }
  .meter i { display: block; height: 100%; background: var(--ember); }
  .skip { position: absolute; left: 12px; bottom: calc(116px + env(safe-area-inset-bottom)); background: none; border: none; color: color-mix(in srgb, var(--bone) 70%, transparent); text-decoration: underline; min-height: 44px; display: none; }
  @media (min-width: 700px) { .skip { display: block; bottom: 14px; } }
  /* only when the browser blocked audio: a small chip under the mute button, gone after one tap */
  .hint { position: absolute; top: calc(66px + env(safe-area-inset-top)); right: calc(12px + env(safe-area-inset-right)); min-height: 36px; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--lantern); background: #0b0d14cc; color: var(--lantern); font-size: .85rem; animation: fadein .4s ease both; }
  .fail { position: absolute; inset: 0; display: grid; place-content: center; gap: 12px; text-align: center; padding: 20px; }
  .fail a { text-decoration: none; display: inline-grid; place-items: center; }
</style>
