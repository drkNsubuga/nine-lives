# Architecture
Small pieces with one direction of flow: **input -> pure core -> events and state -> render, audio, voice, UI**. Render, audio and UI only read; they never change rules.

```
src/
  main.ts, App.svelte        hash router, global dialogs
  game.ts                    lazy-loaded controller: loop, input, audio, voice, snapshots
  screens/                   Menu, RideSetup, Garage, Board, Play, Teach, About
  lib/
    core/        PURE. rng, levels, surface, energy, loadout, shop, score, spawn, zones, sim,
                 progress, settings, collision, lives (+ property tests)
    world/       path (bends), terrain (hills, valleys, rivers), segments, catalog, themes
    render/      view, road, terrain, props, hazards, vehicles, creatures, bike, ghosts, furniture,
                 atmosphere (sky, halos, headlight cone), spray, geo (vertex AO), models
    audio/       engine, mixer, synth, music, layers, samples, voice, voice-queue, custommusic, director
    input/       keyboard, touch, controls, bot (headless players)
    perf/        governor (pure), debug overlay
    ui/          Hud, Gauges, Mirrors, Lanterns, Whisper, TouchPad, overlays, SettingsDialog
    content/     lessons (cited), voicelines, whispers
    assets/      manifest (+ models, audio, fonts), licence guard, GLB loader
public/          models (GLB, Meshopt), audio (MP3), fonts (woff2)
scripts/         sim, balance, assets, credits, docs-sync, pack-models, pack-audio, fetch-fonts, budget-check
.kiro/           steering, specs, hooks, agents, MCP settings
```

## The core (the part that matters)
`step(state, input, dt)` returns a new state and a list of typed events. State is plain JSON. Same seed, level, loadout and inputs give the same result, so a ride can be replayed and a bot can play it headless.

- **Road:** sections have a surface (grip, drag), a curvature and a grade. Grip scales acceleration and braking. A bend demands `curve x speed^2` lateral grip; beyond `grip x 14` the rider drifts to the outside.
- **Energy:** `energy.ts` models petrol, electric and hybrid bikes (consumption by speed and grade, regeneration, refill, and how each behaves when low).
- **Hazards:** data-driven kinds with swept collisions (no tunnelling). Matatus brake, taxis overtake and cut in, snatchers pull alongside, roadblocks and decoys arm a robbery when you slow near them.
- **Rules:** red lights, police checkpoints, passing on the left, speeding in school and zebra zones become `violation` events and cost a life.
- **Remedies:** `flash`, `sos`, safe zones and riding on defuse threats.

## The world
`world/path.ts` builds the centre line from circular arcs and the road height from grades. Every object is placed by road coordinates `(s, lateral)` and mapped to world space, so bends and hills work for the road, props, hazards, ghosts and camera alike. `world/terrain.ts` is a pure height function (hills, terraces, escarpment, swamp, valley with river and bridge). Props are instanced; each model or vehicle falls back to a procedural shape if its GLB fails to load.

## Performance
A pure governor picks the quality tier from a 2 s benchmark and then adapts resolution scale with hysteresis. Budgets are checked in the build (`scripts/budget-check.ts`, `scripts/assets.ts`).

## Voice, sound and music
`voice-queue.ts` is a pure priority queue (danger over rules over tips). `voice.ts` speaks it through the browser's speech voices, preferring neural voices, and ducks the music. Procedural sound always works; CC0 samples layer on top after the first frame. A player's own track is stored in IndexedDB on the device only.

## Assets and licences
Every model, sound and font is in `src/lib/assets/manifest*.ts`. `npm run credits` regenerates `CREDITS.md`; `npm run assets` fails on an unknown, NC, GPL or ShareAlike licence, a missing file, or a missing credit.
