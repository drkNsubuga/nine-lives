import { getLevel } from './lib/core/levels';
import { gauge, type BikeType } from './lib/core/energy';
import type { Loadout } from './lib/core/loadout';
import { rideTotals } from './lib/core/score';
import { SWAP_TIME, animalOf } from './lib/core/sim';
import type { LogEntry } from './lib/core/penalty';
import { captionsVisible, type Settings } from './lib/core/settings';
import { FIXED_DT, init, step, type SimEvent, type State } from './lib/core/sim';
import { zoneIndexAt, zoneAt, stationAt } from './lib/core/zones';
import { surfaceAt } from './lib/core/surface';
import { dread, type DreadCause } from './lib/core/dread';
import { assets } from './lib/assets/loader';
import { AudioEngine } from './lib/audio/engine';
import type { Actor, ActorKind } from './lib/audio/actors';
import { loadTrack } from './lib/audio/custommusic';
import type { SfxName } from './lib/audio/synth';
import { Voice } from './lib/audio/voice';
import type { Line } from './lib/audio/voice-queue';
import { lessonForHit } from './lib/content/lessons';
import { energyLow, HIT_VOICE, RULE_VOICE, SIGN_VOICE, SURFACE_VOICE, VOICE } from './lib/content/voicelines';
import { signsFor } from './lib/world/signs';
import { bindKeyboard } from './lib/input/keyboard';
import { Controls } from './lib/input/controls';
import { bindSwipe } from './lib/input/touch';
import { DebugOverlay } from './lib/perf/debug';
import { governorStep, initGovernor, pickTier } from './lib/perf/governor';
import type { Tier } from './lib/render/quality';
import { chooseAssetTier, readDevice } from './lib/render/devicetier';
import { GameView } from './lib/render/view';

/** What a mirror shows: a vehicle behind the rider. */
/** How far back the mirrors see (units). */
export const MIRROR_RANGE = 120;

export interface BehindVehicle {
  id: number;
  kind: string;
  /** Lateral position relative to the rider (units). */
  dx: number;
  /** Distance behind (positive, units). */
  gap: number;
  /** Closing speed (positive = catching up). */
  closing: number;
  /** It sounded its horn in the last 1.5 s. */
  honking: boolean;
  /** Coming the other way (oncoming lane), moving away behind the rider. */
  oncoming: boolean;
}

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
  bike: BikeType;
  /** Fuel or battery gauge 0..1 (hybrid shows a blend). */
  energy: number;
  /** Battery and petrol separately, for the hybrid gauge. */
  fuel: number;
  charge: number;
  lowEnergy: boolean;
  coughing: boolean;
  sos: number;
  flashReady: boolean;
  sosReady: boolean;
  /** 0..1 progress of a roadblock or decoy robbery (0 = none). */
  ambush: number;
  snatcherNear: boolean;
  station: string | null;
  /** Refuel or battery swap progress 0..1 while stopped at a station, -1 otherwise. */
  swap: number;
  behind: BehindVehicle[];
  warnBehind: boolean;
  /** Seconds of sim time, for animation. */
  t: number;
  /** 0..1 how close the ride is to death right now (smoothed); drives every haunting effect. */
  dread: number;
  dreadCause: DreadCause;
  /** 0..1 nearness of a black spot, and whether the rider is under its limit inside it. */
  blackSpot: number;
  respected: boolean;
  /** Counters: the ghost at a black spot rushed the rider (too fast) or let the rider pass (under the limit). */
  scare: number;
  nod: number;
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
  score: number;
  bike: BikeType;
  helmets: number;
  remedies: number;
  robbed: number;
  refuels: number;
  daily: boolean;
  /** Points earned before penalties, points lost, and the balance change (may be negative). */
  earned: number;
  penalty: number;
  net: number;
  /** Every rule broken, crash and robbery, in order. */
  log: LogEntry[];
  /** Items robbers took (removed from the garage). */
  stolen: string[];
  /** Frames captured when a rule was broken (data URLs, kept in memory only). */
  evidence: { kind: string; t: number; image: string }[];
}
export interface GameOptions {
  canvas: HTMLCanvasElement;
  root: HTMLElement;
  levelId: number;
  seed: number;
  daily: boolean;
  loadout: Loadout;
  settings: Settings;
  sound: boolean;
  debug: boolean;
  skipTutorial: boolean;
  /** Learner ride: rules to remind the rider about, spoken every REMIND_EVERY seconds. */
  reminders?: string[];
  onSnapshot(s: Snapshot): void;
  /** A caption line (only called when captions are visible). */
  onWhisper(text: string): void;
  onCue(cue: SfxName | 'crash' | 'howl'): void;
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
  /** Re-apply settings (volumes, voice, captions) while playing. */
  applySettings(s: Settings): void;
  setCustomMusic(blob: Blob | null): Promise<boolean>;
  voices(): SpeechSynthesisVoice[];
  previewVoice(): void;
  /** Narrate the rule behind a penalty on the result screen. */
  announce(kind: string): void;
  dispose(): void;
}

export async function startGame(o: GameOptions): Promise<GameHandle> {
  const level = getLevel(o.levelId);
  // detailed PBR models and materials only on devices with the memory for them; everyone else gets the light set
  const assetTier = chooseAssetTier(readDevice(), o.settings.quality, o.settings.dataLight);
  const hq = assetTier === 'hq';
  await Promise.all([assets.loadModels((p) => o.onProgress?.(p), undefined, hq), assets.loadTextures(hq)]);
  let settings = o.settings;
  const reduced = settings.motion === 'reduced' || (settings.motion === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dataLight = settings.dataLight || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const fixedTier: Tier | null = settings.quality === 'auto' ? null : settings.quality;
  const tier0: Tier = fixedTier ?? (dataLight ? 'low' : 'medium');
  const view = new GameView({ canvas: o.canvas, level, tier: tier0, reducedMotion: reduced, antialias: false, brightLight: o.loadout.headlight, hq });
  const controls = new Controls();
  controls.haptics = !reduced && settings.haptics;
  const unbindKeys = bindKeyboard(controls);
  const unbindSwipe = bindSwipe(o.root, controls, () => settings.touch !== 'buttons' && !paused);
  const audio = new AudioEngine();
  // captions appear when the narrator actually starts the line, so text and voice stay together
  const voice = new Voice({ onStart: () => audio.duck(true), onEnd: () => audio.duck(false), onLine: (l) => { if (captionsVisible(settings, audio.soundOn, voice.available)) o.onWhisper(l.text); } });
  audio.onCue = o.onCue;
  audio.onLightning = () => view.lightning();
  audio.start(o.sound && !dataLight, level.theme === 'ridge');
  if (o.sound && dataLight) audio.toggleMute();
  const debug = o.debug ? new DebugOverlay(o.root) : null;

  const applySettings = (s: Settings) => {
    settings = s;
    audio.setVolumes({ master: s.master, music: dataLight ? 0 : s.music, sfx: s.sfx });
    voice.enabled = s.voiceOn && audio.soundOn;
    voice.volume = s.voice * s.master;
    voice.uri = s.voiceUri;
    controls.haptics = !reduced && s.haptics;
    view.setDay(s.theme === 'day');
  };
  applySettings(settings);

  let state = init(o.seed, level, o.loadout);
  let gov = initGovernor(tier0);
  let tier: Tier = tier0;
  let acc = 0;
  let last = performance.now();
  let raf = 0;
  let paused = false;
  let slowmo = 0;
  let lastRemind = 6;
  let remindIdx = 0;
  // evidence: one frame per kind of rule broken (and per crash), grabbed right after the frame that shows it
  const evidence: { kind: string; t: number; image: string }[] = [];
  let pendingEvidence: string | null = null;
  const captureEvidence = (kind: string): void => {
    if (evidence.length >= 6 || evidence.some((e) => e.kind === kind)) return;
    try {
      const c = document.createElement('canvas');
      const w = 320, h = Math.round((o.canvas.height / Math.max(1, o.canvas.width)) * w);
      c.width = w; c.height = h;
      c.getContext('2d')?.drawImage(o.canvas, 0, 0, w, h);
      evidence.push({ kind, t: state.t, image: c.toDataURL('image/jpeg', 0.7) });
    } catch { /* tainted or unsupported: no evidence frame */ }
  };
  const roadSigns = signsFor(level);
  let signNext = 0;
  const signSeen = new Set<string>();
  let disposed = false;
  let zonesPassed = 0;
  let prevLives = state.lives;
  let uiClock = 0;
  let whisperClock = 0;
  let tutorialDone = o.skipTutorial;
  let tutorialStep = 0;
  let benchMs = 0;
  let benchN = 0;
  let benching = fixedTier === null && !dataLight;
  let ended = false;
  let behind: BehindVehicle[] = [];
  let warnBehind = false;
  const warned = new Set<number>();

  if (settings.customMusic && settings.customMusicOn && !dataLight) {
    void loadTrack().then((b) => { if (b && !disposed) void audio.setCustomTrack(b); });
  }

  /** Speak a line; show its text as a caption when captions are on (forced when there is nothing to hear). */
  const say = (line: Line): void => {
    // with the narrator silent, captions follow the event directly
    if (!voice.enabled || !audio.soundOn) { if (captionsVisible(settings, audio.soundOn, voice.available)) o.onWhisper(line.text); return; }
    voice.say(line);
  };

  const tutorial: [number, Line][] = [
    [1.5, VOICE.tipLane],
    [8, VOICE.tipGo],
    [15, VOICE.tipJunction],
    [22, VOICE.tipMirror],
  ];

  // the black-spot moment: a ghost stands in the headlight at each haunted junction (render/ghosts.ts).
  // Pass it under the limit and it bows and lets you by; pass it fast and it rushes you, with a scream.
  let scareId = 0, nodId = 0;
  function blackSpotMoment(prevZ: number, s: State): void {
    if (s.phase !== 'playing') return;
    for (const zn of level.zones) {
      if (zn.kind !== 'junction' && zn.kind !== 'roundabout') continue;
      const at = zn.at + 6;
      if (!(prevZ < at && s.z >= at)) continue;
      if (s.speed > zn.limit + 0.5) {
        scareId++;
        audio.extra('scream', 0.9);
        audio.howl(1, 0);
        audio.cue('zoneSpeeding');
        view.hitShake();
        say(VOICE.ghostScare);
      } else {
        nodId++;
        say(VOICE.ghostNod);
      }
    }
  }
  let dreadNow = 0;
  let dreadInfo = dread(state, level);
  function snapshot(): Snapshot {
    const g = gauge({ fuel: state.fuel, charge: state.charge }, state.bike);
    const zone = zoneAt(state.z, level);
    const st = stationAt(state.z, level);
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
      zoneKind: zone?.kind ?? null,
      zoneLimitKmh: (zone?.limit ?? 15) * 2,
      sliding: state.sliding,
      bike: state.bike,
      energy: g,
      fuel: state.fuel,
      charge: state.charge,
      lowEnergy: g < 0.25,
      coughing: state.coughing,
      sos: state.sos,
      flashReady: state.flashCd <= 0,
      sosReady: state.sosCd <= 0 && state.sos > 0,
      ambush: state.ambush < 0 ? 0 : Math.min(1, state.ambush / 3),
      snatcherNear: state.hazards.some((h) => h.kind === 'snatcher' && !h.done && Math.abs(h.z - state.z) < 25),
      station: st ? st.kind : null,
      swap: state.swapT >= 0 ? Math.min(1, state.swapT / SWAP_TIME) : -1,
      behind,
      warnBehind,
      t: state.t,
      dread: dreadNow,
      dreadCause: dreadInfo.cause,
      blackSpot: dreadInfo.blackSpot,
      respected: dreadInfo.respected,
      scare: scareId,
      nod: nodId,
    };
  }

  // passing vehicles: Doppler pass-by and horns; the rear-view list for the mirrors
  const lastRel = new Map<number, number>();
  const honked = new Set<number>();
  const VEHICLES = new Set(['taxi', 'matatu', 'bus', 'truck', 'tractor', 'overloaded', 'wrongway', 'snatcher', 'police']);
  const ACTOR_KINDS = new Set<string>(['matatu', 'taxi', 'bus', 'truck', 'tractor', 'overloaded', 'wrongway', 'snatcher', 'police']);
  const cried = new Set<number>();
  const howled = new Set<number>();
  function trafficAudio(st: State): void {
    const list: BehindVehicle[] = [];
    const actors: Actor[] = [];
    let warn = false;
    let caller: (typeof st.hazards)[number] | null = null;
    for (const h of st.hazards) {
      // an animal calls when it is the one in the headlight: walking onto the road just ahead, the nearest such animal.
      // (Before, any animal within 30 m called, so a small dog off to the side could bark while a cow ahead was the one on screen.)
      if (h.kind === 'animal' && h.walking && !cried.has(h.id) && h.z - st.z > 2 && h.z - st.z < 28 && Math.abs(h.x) < 6.5 && (!caller || h.z < caller.z)) caller = h;
      if (!VEHICLES.has(h.kind)) continue;
      const rel = h.z - st.z;
      const prev = lastRel.get(h.id);
      lastRel.set(h.id, rel);
      if (ACTOR_KINDS.has(h.kind) && !(h.kind === 'snatcher' && h.done)) {
        actors.push({ id: h.id, kind: h.kind as ActorKind, dx: h.x - st.x, rel, closing: rel > 0 ? st.speed - h.vz : h.vz - st.speed, speed: Math.abs(h.vz) });
      }
      if (prev !== undefined && Math.sign(prev) !== Math.sign(rel) && Math.abs(h.x - st.x) < 8) audio.passBy(Math.abs(st.speed - h.vz), (h.x - st.x) / 6);
      if (rel < 0 && rel > -MIRROR_RANGE && !h.done) {
        const closing = h.vz - st.speed;
        list.push({ id: h.id, kind: h.kind, dx: h.x - st.x, gap: -rel, closing, honking: (h.honkAt ?? -1) >= 0 && st.t - h.honkAt! < 1.5, oncoming: h.vz < 0 });
        if (closing > 3 && -rel < 45 && h.kind !== 'wrongway') {
          warn = true;
          if (!warned.has(h.id) && h.kind !== 'snatcher') { warned.add(h.id); say(VOICE.taxiBehind); }
        }
      }
      if (h.kind === 'taxi' && (h.variant & 1) === 1 && rel < -6 && rel > -30 && !honked.has(h.id)) { honked.add(h.id); audio.cue('horn'); }
    }
    if (caller) {
      cried.add(caller.id);
      audio.creature(animalOf(caller.variant), Math.max(-1, Math.min(1, (caller.x - st.x) / 8)));
    }
    // black spots: the ghosts howl as you approach (twice: far, then close), from alternating sides
    level.zones.forEach((zn, zi) => {
      const rel = zn.at - st.z;
      for (const [i, d] of [[0, 90], [1, 35]] as const) {
        const key = zi * 2 + i;
        if (rel < d && rel > 0 && !howled.has(key)) { howled.add(key); audio.howl(1 - d / 100, i ? 0.6 : -0.6); }
      }
    });
    // ghosts hum at the roadside of each haunted zone that is close by
    level.zones.forEach((zn, zi) => {
      const mid = zn.at + zn.length / 2;
      const rel = mid - st.z;
      if (Math.abs(rel) < 70) for (const side of [-1, 1]) actors.push({ id: -(zi * 2 + (side > 0 ? 2 : 1)), kind: 'ghost', dx: side * 7.9 - st.x, rel, closing: 0, speed: 0 });
    });
    audio.updateActors(state.phase === 'playing' ? actors : []);
    behind = list.sort((a, b) => a.gap - b.gap).slice(0, 6);
    warnBehind = warn;
    if (lastRel.size > 200) lastRel.clear();
    if (warned.size > 200) warned.clear();
    if (cried.size > 200) cried.clear();
  }

  function onEvents(events: SimEvent[]): void {
    for (const e of events) {
      audio.handle(e);
      switch (e.type) {
        case 'hit':
        if (e.crash) {
          pendingEvidence = 'crash';
          // thrown off: a moment of slow motion while the bike cartwheels away
          view.crash(state.x >= 0 ? 1 : -1);
          if (!reduced) slowmo = 0.6;
          audio.crash();
        } else view.hitShake();
        say(HIT_VOICE[e.kind] ?? VOICE.hit);
        break;
        case 'helmet': say(VOICE.helmet); break;
        case 'helmet_saved': say(VOICE.helmetSaved); break;
        case 'zone_warning': {
          const k = level.zones[e.zone]?.kind;
          say(k === 'school' ? VOICE.zoneSchool : k === 'zebra' ? VOICE.zoneZebra : k === 'roundabout' ? VOICE.zoneRoundabout : VOICE.blackSpot);
          break;
        }
        case 'zone_speeding': pendingEvidence = e.rule; view.hitShake(); say(RULE_VOICE[e.rule] ?? { key: 'zs', text: lessonForHit(e.rule).whisper, pri: 7 }); break;
        case 'violation': pendingEvidence = e.rule; view.hitShake(); say(RULE_VOICE[e.rule]); break;
        case 'surface_warning': { const l = SURFACE_VOICE[e.surface]; if (l) say(l); break; }
        case 'signal_warning': say(e.red ? VOICE.redLight : VOICE.greenLight); break;
        case 'slide': say(VOICE.slide); break;
        case 'energy_low': say(energyLow(state.bike, e.critical)); break;
        case 'energy_empty': say(VOICE.empty); break;
        case 'reserve': say(VOICE.reserve); break;
        case 'refuel_done': say(VOICE.refuelDone); break;
        case 'snatcher_near': say(VOICE.snatcher); break;
        case 'ambush_warning': say(VOICE.ambush); break;
        case 'robbed': voice.cancel(VOICE.snatcher.key); voice.cancel(VOICE.ambush.key); view.hitShake(); say(e.took === 'permit' ? VOICE.permitStolen : VOICE.robbed); break;
        case 'remedy': voice.cancel(VOICE.snatcher.key); voice.cancel(VOICE.ambush.key); say(e.how === 'safe' ? VOICE.safe : VOICE.fled); break;
        case 'sos': say(VOICE.sosOn); break;
        case 'flash': view.flash(); break;
      case 'horn': if (!honked.has(e.id)) { honked.add(e.id); audio.cue('horn'); say(VOICE.taxiBehind); } break;
      case 'jam_ahead': say(VOICE.jam); break;
      case 'roadblock_ahead': audio.cue('alert'); say(VOICE.roadblock); break;
      case 'checkpoint_stop': say(VOICE.checkpointStop); break;
      case 'gate_open': audio.extra('gate'); say(VOICE.gateOpen); break;
      case 'hump': view.hitShake(); audio.cue('pothole'); if (e.hard) { pendingEvidence = 'hump'; say(VOICE.humpHard); } break;
      case 'papers': pendingEvidence = e.missing.includes('permit') ? 'no_permit' : 'no_insurance'; say(e.missing.includes('permit') ? VOICE.noPermit : VOICE.noInsurance); break;
      case 'swap_start': say(VOICE.swapStart); break;
        case 'win': say(VOICE.win); break;
        case 'over': say(VOICE.over); break;
      }
    }
  }

  function finish(): void {
    if (ended) return;
    ended = true;
    let worst: string | null = null;
    let max = 0;
    for (const [k, v] of Object.entries(state.hitCounts)) if (v > max) { max = v; worst = k; }
    const totals = rideTotals(state, level);
    const result: RideResult = {
      won: state.phase === 'win', lives: state.lives, hitCounts: { ...state.hitCounts }, zonesPassed, levelId: level.id, seed: o.seed, worst,
      violations: { ...state.violations }, score: totals.score, earned: totals.earned, penalty: totals.penalty, net: totals.net, log: [...state.log], stolen: [...state.stolen], evidence: [...evidence], bike: state.bike, helmets: state.stats.helmets,
      remedies: state.stats.remedies, robbed: state.stats.robbed, refuels: state.stats.refuels, daily: o.daily,
    };
    setTimeout(() => { if (!disposed) o.onEnd(result); }, state.phase === 'win' ? 2200 : 1400);
  }

  function frame(now: number): void {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    // the rAF timestamp can be a little older than a performance.now() taken at start or resume: never let time run backward
    // (a negative first frame threw the chase camera out to the wrong side of the road)
    const ms = Math.max(0, Math.min(now - last, 100));
    last = now;
    if (paused) return;
    const dt = ms / 1000;
    const scale = slowmo > 0 ? 0.3 : 1;
    slowmo = Math.max(0, slowmo - dt);
    acc += dt * scale;
    let guard = 0;
    while (acc >= FIXED_DT && guard++ < 6) {
      const r = step(state, controls.sample(), FIXED_DT, level);
      const wasInZone = zoneIndexAt(state.z, level) >= 0;
      const pz = state.z;
      state = r.state;
      blackSpotMoment(pz, state);
      if (wasInZone && zoneIndexAt(state.z, level) < 0) zonesPassed++;
      if (r.events.length) onEvents(r.events);
      trafficAudio(state);
      acc -= FIXED_DT;
    }
    if (guard >= 6) acc = 0;
    if (state.phase !== 'playing') finish();

    // road signs: the narrator names each kind the first time the rider reaches one
    while (signNext < roadSigns.length && state.z >= roadSigns[signNext]!.at - 32) {
      const k = roadSigns[signNext++]!.kind;
      if (!signSeen.has(k) && state.phase === 'playing') { signSeen.add(k); say(SIGN_VOICE[k]); }
    }
    // tutorial lines in the first 20 s (skippable)
    if (!tutorialDone && state.phase === 'playing') {
      const t = tutorial[tutorialStep];
      if (t && state.t >= t[0]) { say(t[1]); tutorialStep++; }
      if (state.t > 20) tutorialDone = true;
    }
    // learner ride: a spoken reminder of the rules the rider broke, on a slow loop
    if (o.reminders?.length && state.phase === 'playing' && state.t - lastRemind > 18) {
      lastRemind = state.t;
      const k = o.reminders[remindIdx++ % o.reminders.length]!;
      const l = (RULE_VOICE as Record<string, Line>)[k] ?? (k === 'no_permit' ? VOICE.noPermit : k === 'no_insurance' ? VOICE.noInsurance : null);
      if (l) say(l);
    }
    whisperClock += dt;
    if (state.phase === 'playing' && state.lives <= 3 && state.lives > 0 && whisperClock > 25) {
      whisperClock = 0;
      say(VOICE.lowLives);
    }

    audio.update(state, level);
    // dread rises fast and fades slowly, like a scare
    dreadInfo = dread(state, level);
    const target = paused ? 0 : dreadInfo.level;
    dreadNow += (target - dreadNow) * Math.min(1, dt * (target > dreadNow ? 6 : 1.2));
    audio.dread(dreadNow, dt);
    view.setDread(dreadNow, dreadInfo.blackSpot);
    view.render(state, dt * scale, state.phase === 'playing');
    if (pendingEvidence) { captureEvidence(pendingEvidence); pendingEvidence = null; }

    // ~2 s benchmark picks the tier; then the governor adapts scale and tier
    if (benching) {
      benchMs += ms; benchN++;
      if (benchMs > 2000) {
        benching = false;
        tier = pickTier(benchMs / benchN);
        gov = initGovernor(tier);
        view.setQuality(tier, 1);
      }
    } else if (fixedTier === null && !dataLight) {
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
    voice.stop();
    audio.setPaused(true);
    o.onSnapshot(snapshot());
  }
  function resume(): void {
    paused = false;
    audio.setPaused(false);
    last = performance.now();
    o.onSnapshot(snapshot());
  }

  if (o.debug) {
    (window as unknown as Record<string, unknown>).__nl = {
      view,
      state: () => state,
      jump: (z: number) => { state = { ...state, z, nextGroupZ: Math.max(state.nextGroupZ, z + 60) }; },
      invuln: () => { state = { ...state, invuln: 99 }; },
      set: (patch: Partial<State>) => { state = { ...state, ...patch }; },
    };
  }

  raf = requestAnimationFrame(frame);
  say(VOICE.start);
  o.onSnapshot(snapshot());

  return {
    controls,
    pause,
    resume,
    restart() {
      state = init(o.seed, level, o.loadout);
      howled.clear();
      acc = 0;
      ended = false;
      zonesPassed = 0;
      prevLives = state.lives;
      tutorialDone = true;
      signNext = 0;
      paused = false;
      audio.setPaused(false);
      behind = [];
      warnBehind = false;
      last = performance.now();
      controls.reset();
      voice.stop();
      o.onSnapshot(snapshot());
    },
    toggleMute() {
      const m = audio.toggleMute();
      voice.enabled = settings.voiceOn && !m;
      if (m) voice.stop();
      return m;
    },
    skipTutorial() { tutorialDone = true; },
    audioBlocked: () => audio.maybeBlocked,
    resumeAudio: () => audio.resumeIfBlocked(),
    applySettings,
    setCustomMusic: (b) => audio.setCustomTrack(b),
    voices: () => voice.list(),
    previewVoice: () => voice.preview(),
    announce: (kind) => { const l = (RULE_VOICE as Record<string, Line>)[kind] ?? (kind === 'crash' || kind === 'hit' ? VOICE.hit : kind === 'robbed' ? VOICE.robbed : kind === 'no_permit' ? VOICE.noPermit : kind === 'no_insurance' ? VOICE.noInsurance : null); if (l) { voice.stop(); say(l); } },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      unbindKeys();
      unbindSwipe();
      voice.dispose();
      audio.stop();
      debug?.dispose();
      view.dispose();
    },
  };
}
