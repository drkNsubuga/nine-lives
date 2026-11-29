<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { GameHandle, RideResult, Snapshot } from '../game';
  import { getLevel, dailySeed, starsFor } from '../lib/core/levels';
  import { addStars, saveDataDefault, settings } from '../lib/settings.svelte';
  import { isDebug } from '../lib/perf/debug';
  import Hud from '../lib/ui/Hud.svelte';
  import Loading from '../lib/ui/Loading.svelte';
  import Overlay from '../lib/ui/Overlay.svelte';
  import PauseOverlay from '../lib/ui/PauseOverlay.svelte';
  import TouchPad from '../lib/ui/TouchPad.svelte';
  import Whisper from '../lib/ui/Whisper.svelte';

  interface Props { levelId: number; daily?: boolean }
  let { levelId, daily = false }: Props = $props();

  const CUE_LABEL: Record<string, string> = {
    hit: '[ thud ]', lifeLost: '[ a bell, falling ]', pothole: '[ bump ]', helmet: '[ chime ]', zoneWarning: '[ low drone ]',
    zoneSpeeding: '[ heartbeat ]', gameOver: '[ a quiet tone ]', win: '[ birdsong ]', horn: '[ a horn ]', skid: '[ tyres slide ]', violation: '[ a low chime ]', thunder: '[ distant thunder ]', passby: '[ a vehicle passes ]',
  };

  let canvas: HTMLCanvasElement;
  let root: HTMLDivElement;
  let game = $state.raw<GameHandle | null>(null);
  let loading = $state(0.05);
  let failed = $state(false);
  let snap = $state<Snapshot | null>(null);
  let whisper = $state({ text: '', id: 0 });
  let cue = $state('');
  let result = $state<RideResult | null>(null);
  let hurt = $state(0);
  let hint = $state(false);
  let ready = $state(false);

  // the route is keyed, so these are fixed for the life of the screen
  const seed = untrack(() => (daily ? dailySeed(new Date()) : (Math.random() * 2 ** 31) >>> 0));
  const level = untrack(() => getLevel(daily ? 2 : levelId));

  function hasWebGL(): boolean {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  }

  onMount(() => {
    if (!hasWebGL()) { failed = true; return; }
    let alive = true;
    const unlock = () => game?.resumeAudio();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    (async () => {
      loading = 0.2;
      const mod = await import('../game');
      if (!alive) return;
      loading = 0.7;
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      game = await mod.startGame({
        canvas,
        root,
        levelId: level.id,
        seed,
        sound: settings.soundChoice === 'sound',
        dataLight: saveDataDefault(),
        debug: isDebug(),
        skipTutorial: false,
        onSnapshot: (s) => {
          if (snap && s.lives < snap.lives) hurt++;
          snap = s;
          ready = true;
        },
        onProgress: (p) => (loading = 0.3 + p * 0.65),
        onWhisper: (text) => { if (text) whisper = { text, id: whisper.id + 1 }; },
        onCue: (c) => { const l = CUE_LABEL[c]; if (l) cue = l; },
        onEnd: (r) => {
          result = r;
          if (r.won) addStars(r.levelId, Math.max(1, starsFor(r.lives)));
        },
      });
      loading = 1;
      setTimeout(() => (hint = !!game && game.audioBlocked() && settings.soundChoice === 'sound'), 1200);
    })().catch(() => (failed = true));
    return () => {
      alive = false;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      game?.dispose();
    };
  });

  function again() {
    result = null;
    game?.restart();
  }
  function toggleMute() {
    game?.toggleMute();
    if (snap) snap = { ...snap, muted: !snap.muted };
  }
</script>

<div class="play" bind:this={root} data-phase={snap?.phase ?? 'loading'}>
  <canvas bind:this={canvas} aria-label="Night road, boda ride"></canvas>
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
      {#key hurt}<div class="vignette" class:pulse={hurt > 0} aria-hidden="true"></div>{/key}
      <Hud {snap} {hurt} onmute={toggleMute} onpause={() => game?.pause()} />
      <Whisper text={whisper.text} id={whisper.id} {cue} />
      <button class="skip" onclick={() => game?.skipTutorial()}>Skip tips</button>
      {#if hint}<p class="hint" role="status">No sound? Check your phone's silent switch, then tap the screen.</p>{/if}
      <TouchPad controls={game!.controls} />
      {#if snap.paused && !result}<PauseOverlay onresume={() => game?.resume()} onrestart={again} />{/if}
    {/if}
    {#if result}<Overlay {result} onagain={again} />{/if}
  {/if}
</div>

<style>
  .play { position: fixed; inset: 0; background: var(--ink); }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .vignette { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at center, transparent 55%, #000a 100%); }
  .vignette.pulse { animation: ember .9s ease-out 1; }
  @keyframes ember { 0% { box-shadow: inset 0 0 140px 30px #ff5a3caa; } 100% { box-shadow: inset 0 0 140px 30px #ff5a3c00; } }
  .skip { position: absolute; left: 12px; bottom: calc(116px + env(safe-area-inset-bottom)); background: none; border: none; color: color-mix(in srgb, var(--bone) 70%, transparent); text-decoration: underline; min-height: 44px; display: none; }
  @media (min-width: 700px) { .skip { display: block; bottom: 14px; } }
  .hint { position: absolute; top: 90px; left: 0; right: 0; text-align: center; color: var(--lantern); margin: 0; font-size: .9rem; }
  .fail { position: absolute; inset: 0; display: grid; place-content: center; gap: 12px; text-align: center; padding: 20px; }
  .fail a { text-decoration: none; display: inline-grid; place-items: center; }
</style>
