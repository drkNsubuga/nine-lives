import { getLevel } from './lib/core/levels';
import { FIXED_DT, init, step, type SimEvent, type State } from './lib/core/sim';
import { zoneIndexAt, zoneAt } from './lib/core/zones';
import { SURFACES, surfaceAt } from './lib/core/surface';
import { assets } from './lib/assets/loader';
import { AudioEngine } from './lib/audio/engine';
import type { SfxName } from './lib/audio/synth';
import { WHISPERS } from './lib/content/whispers.en';
import { LESSONS, lessonForHit } from './lib/content/lessons';
import { bindKeyboard } from './lib/input/keyboard';
import { Controls } from './lib/input/controls';
import { bindSwipe } from './lib/input/touch';
import { DebugOverlay } from './lib/perf/debug';
import { governorStep, initGovernor, pickTier } from './lib/perf/governor';
import type { Tier } from './lib/render/quality';
import { GameView } from './lib/render/view';

export interface Snapshot {
  lives: number;
  prevLives: number;
  kmh: number;
  z: number;
  length: number;
  inZone: boolean;
  phase: State['phase'];
  zonesPassed: number;
  muted: boolean;
  paused: boolean;
  surface: string;
  zoneKind: string | null;
  zoneLimitKmh: number;
  sliding: boolean;
}
export interface RideResult {
  won: boolean;
  lives: number;
  hitCounts: Record<string, number>;
  zonesPassed: number;
  levelId: number;
  seed: number;
  worst: string | null;
  violations: Record<string, number>;
}
export interface GameOptions {
  canvas: HTMLCanvasElement;
  root: HTMLElement;
  levelId: number;
  seed: number;
  sound: boolean;
  dataLight: boolean;
  debug: boolean;
  skipTutorial: boolean;
  onSnapshot(s: Snapshot): void;
  onWhisper(text: string): void;
  onCue(cue: SfxName): void;
  onEnd(r: RideResult): void;
  /** 0..1 progress while models load. */
  onProgress?(p: number): void;
}
export interface GameHandle {
  controls: Controls;
  pause(): void;
  resume(): void;
  restart(): void;
  toggleMute(): boolean;
  skipTutorial(): void;
  audioBlocked(): boolean;
  resumeAudio(): void;
  dispose(): void;
}

export async function startGame(o: GameOptions): Promise<GameHandle> {
  const level = getLevel(o.levelId);
  await assets.loadModels((p) => o.onProgress?.(p));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tier0: Tier = o.dataLight ? 'low' : 'medium';
  const view = new GameView({ canvas: o.canvas, level, tier: tier0, reducedMotion: reduced, antialias: false });
  const controls = new Controls();
  controls.haptics = !reduced;
  const unbindKeys = bindKeyboard(controls);
  const unbindSwipe = bindSwipe(o.canvas, controls);
  const audio = new AudioEngine();
  audio.onCue = o.onCue;
  audio.start(o.sound && !o.dataLight ? true : false, level.theme === 'ridge');
  if (o.sound && o.dataLight) audio.toggleMute();
  const debug = o.debug ? new DebugOverlay(o.root) : null;
  if (o.debug) (window as unknown as Record<string, unknown>).__nl = { view, state: () => state, jump: (z: number) => { state = { ...state, z, nextGroupZ: Math.max(state.nextGroupZ, z + 60) }; }, invuln: () => { state = { ...state, invuln: 99 }; } };

  let state = init(o.seed, level);
  let gov = initGovernor(tier0);
  let tier: Tier = tier0;
  let acc = 0;
  let last = performance.now();
  let raf = 0;
  let paused = false;
  let disposed = false;
  let zonesPassed = 0;
  let prevLives = state.lives;
  let uiClock = 0;
  let whisperClock = 0;
  let tutorialDone = o.skipTutorial;
  let tutorialStep = 0;
  let benchMs = 0;
  let benchN = 0;
  let benching = !o.dataLight;
  let ended = false;

  const whisper = (text: string) => {
    audio.cue('whisper');
    o.onWhisper(text);
  };
  const tutorial: [number, string][] = [
    [1.5, 'Swipe or press left and right to change lanes.'],
    [8, 'Hold GO to speed up, SLOW to ease off.'],
    [15, 'At haunted junctions, slow to 30 km/h.'],
  ];

  const SURFACE_WHISPER: Record<string, string> = {
    tarmac: SURFACES.tarmac.warning, wet: SURFACES.wet.warning, murram: SURFACES.murram.warning, mud: SURFACES.mud.warning, gravel: SURFACES.gravel.warning, potholed: SURFACES.potholed.warning,
  };

  function snapshot(): Snapshot {
    return {
      lives: state.lives,
      prevLives,
      kmh: Math.round(state.speed * 2),
      z: state.z,
      length: level.length,
      inZone: zoneIndexAt(state.z, level) >= 0,
      phase: state.phase,
      zonesPassed,
      muted: audio.isMuted,
      paused,
      surface: surfaceAt(level, state.z).name,
      zoneKind: zoneAt(state.z, level)?.kind ?? null,
      zoneLimitKmh: (zoneAt(state.z, level)?.limit ?? 15) * 2,
      sliding: state.sliding,
    };
  }

  // passing vehicles: Doppler pass-by and horns (render-side, never changes rules)
  const lastRel = new Map<number, number>();
  const honked = new Set<number>();
  function trafficAudio(st: State): void {
    for (const h of st.hazards) {
      if (h.kind === 'pothole' || h.kind === 'helmet' || h.kind === 'pedestrian' || h.kind === 'animal') continue;
      const rel = h.z - st.z;
      const prev = lastRel.get(h.id);
      lastRel.set(h.id, rel);
      if (prev !== undefined && Math.sign(prev) !== Math.sign(rel) && Math.abs(h.x - st.x) < 8) audio.passBy(Math.abs(st.speed - h.vz), (h.x - st.x) / 6);
      if (h.kind === 'taxi' && (h.variant & 1) === 1 && rel < -6 && rel > -30 && !honked.has(h.id)) { honked.add(h.id); audio.cue('horn'); }
    }
    if (lastRel.size > 200) lastRel.clear();
  }

  function onEvents(events: SimEvent[]): void {
    for (const e of events) {
      audio.handle(e);
      switch (e.type) {
        case 'hit': view.hitShake(); whisper(e.kind === 'offroad' ? LESSONS.offroad.whisper : WHISPERS.hit); break;
        case 'helmet': whisper(WHISPERS.helmet); break;
        case 'zone_warning': whisper(WHISPERS.zoneWarning); break;
        case 'zone_speeding': view.hitShake(); whisper(lessonForHit(e.rule).whisper); break;
        case 'violation': view.hitShake(); whisper(lessonForHit(e.rule).whisper); break;
        case 'surface_warning': o.onWhisper(SURFACE_WHISPER[e.surface] ?? ''); break;
        case 'signal_warning': o.onWhisper(e.red ? 'Red light ahead. Slow and stop.' : 'Traffic light ahead. Watch the colour.'); break;
        case 'slide': o.onWhisper('The bike slides. Ease off, do not brake hard.'); break;
        case 'win': whisper(WHISPERS.win); break;
        case 'over': whisper(WHISPERS.over); break;
      }
    }
  }

  function finish(): void {
    if (ended) return;
    ended = true;
    let worst: string | null = null;
    let max = 0;
    for (const [k, v] of Object.entries(state.hitCounts)) if (v > max) { max = v; worst = k; }
    setTimeout(() => {
      if (!disposed) o.onEnd({ won: state.phase === 'win', lives: state.lives, hitCounts: { ...state.hitCounts }, zonesPassed, levelId: level.id, seed: o.seed, worst, violations: { ...state.violations } });
    }, state.phase === 'win' ? 2200 : 1400);
  }

  function frame(now: number): void {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const ms = Math.min(now - last, 100);
    last = now;
    if (paused) return;
    const dt = ms / 1000;
    acc += dt;
    let guard = 0;
    while (acc >= FIXED_DT && guard++ < 6) {
      const r = step(state, controls.sample(), FIXED_DT, level);
      const wasInZone = zoneIndexAt(state.z, level) >= 0;
      state = r.state;
      if (wasInZone && zoneIndexAt(state.z, level) < 0) zonesPassed++;
      if (r.events.length) onEvents(r.events);
      trafficAudio(state);
      acc -= FIXED_DT;
    }
    if (guard >= 6) acc = 0;
    if (state.phase !== 'playing') finish();

    // tutorial whispers in the first 20 s (skippable)
    if (!tutorialDone && state.phase === 'playing') {
      const t = tutorial[tutorialStep];
      if (t && state.t >= t[0]) { o.onWhisper(t[1]); tutorialStep++; }
      if (state.t > 20) tutorialDone = true;
    }
    whisperClock += dt;
    if (state.phase === 'playing' && state.lives <= 3 && state.lives > 0 && whisperClock > 25) {
      whisperClock = 0;
      whisper(WHISPERS.lowLives);
    }

    audio.update(state, level);
    view.render(state, dt, state.phase === 'playing');

    // ~2 s benchmark picks the tier; then the governor adapts scale and tier
    if (benching) {
      benchMs += ms; benchN++;
      if (benchMs > 2000) {
        benching = false;
        tier = pickTier(benchMs / benchN);
        gov = initGovernor(tier);
        view.setQuality(tier, 1);
      }
    } else if (!o.dataLight) {
      const prev = gov;
      gov = governorStep(gov, ms);
      if (gov.tier !== prev.tier || gov.scale !== prev.scale) { tier = gov.tier; view.setQuality(gov.tier, gov.scale); }
    }
    debug?.frame(ms, view.renderer, tier, gov.scale);

    uiClock += dt;
    if (uiClock > 0.066 || prevLives !== state.lives) {
      uiClock = 0;
      o.onSnapshot(snapshot());
      prevLives = state.lives;
    }
  }

  const onResize = () => view.resize();
  const onVis = () => { if (document.hidden) pause(); };
  const onBlur = () => pause();
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('blur', onBlur);

  function pause(): void {
    if (paused || state.phase !== 'playing') return;
    paused = true;
    controls.reset();
    o.onSnapshot(snapshot());
  }
  function resume(): void {
    paused = false;
    last = performance.now();
    o.onSnapshot(snapshot());
  }

  raf = requestAnimationFrame(frame);
  o.onWhisper(WHISPERS.start);
  o.onSnapshot(snapshot());

  return {
    controls,
    pause,
    resume,
    restart() {
      state = init(o.seed, level);
      acc = 0;
      ended = false;
      zonesPassed = 0;
      prevLives = state.lives;
      tutorialDone = true;
      paused = false;
      last = performance.now();
      controls.reset();
      o.onSnapshot(snapshot());
    },
    toggleMute: () => audio.toggleMute(),
    skipTutorial() { tutorialDone = true; },
    audioBlocked: () => audio.maybeBlocked,
    resumeAudio: () => audio.resumeIfBlocked(),
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      unbindKeys();
      unbindSwipe();
      audio.stop();
      debug?.dispose();
      view.dispose();
    },
  };
}
