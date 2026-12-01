<div align="center">

# Nine Lives: Night Boda 🏮🏍️

**A haunted 3D boda safety game. Nine lanterns, nine lives, one passenger to get home.**

[![CI](https://github.com/drkNsubuga/nine-lives/actions/workflows/ci.yml/badge.svg)](https://github.com/drkNsubuga/nine-lives/actions/workflows/ci.yml)
[![Deploy](https://github.com/drkNsubuga/nine-lives/actions/workflows/deploy.yml/badge.svg)](https://github.com/drkNsubuga/nine-lives/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Kiroween 2026](https://img.shields.io/badge/Kiroween-2026%20Costume%20Contest-ff7a18)](https://kiroween.devpost.com)
[![Built with Kiro](https://img.shields.io/badge/built%20with-Kiro-7c3aed)](docs/KIRO_USAGE.md)
[![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white)](https://svelte.dev)
[![three.js](https://img.shields.io/badge/three.js-WebGL2-000000?logo=threedotjs&logoColor=white)](https://threejs.org)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Conventional Commits](https://img.shields.io/badge/commits-conventional-fe5196)](CONTRIBUTING.md)

[**Play**](https://drknsubuga.github.io/nine-lives/) · [Docs](docs/) · [Credits](CREDITS.md) · [Kiro usage](docs/KIRO_USAGE.md) · [Architecture](docs/ARCHITECTURE.md) · [Ethics](docs/ETHICS.md) · [Changelog](docs/CHANGELOG.md)

</div>

## What it is
Ride a boda through a stylised, warm, slightly haunted Ugandan night on tarmac, wet roads, murram, mud and gravel, through real bends. Dodge potholes, overloaded bodas, wrong-way riders, matatus that stop without warning, buses, trucks, tractors, cutting-in taxis, goats and cattle, and people crossing. Obey the lights, slow for police checkpoints, school zones and zebra crossings, and pass on the right. Slow to 30 km/h at haunted junctions, where the ghosts stand. Collect helmets to relight a lantern. Pick a petrol, electric or hybrid bike and watch the gauge: each runs low in its own way. Watch your mirrors, spot snatchers and fake roadblocks, and use the remedies the game teaches. Earn points, spend them on safety gear, and climb the leaderboard. Reach home before the nine lanterns go out and the sky turns to dawn.

The ghosts are memorials, not mockery. Every end screen teaches one cited lesson. *Real riders don't get nine lives.*

## Play
```
npm install
npm run dev
```
Open the printed URL. Choose **Start with sound** or **Start silent**.

| Input | Keyboard | Touch |
|---|---|---|
| Change lane | ← → or A D | Swipe left/right, or ◀ ▶ |
| Flash headlight / call SOS | Space or F / E | FLASH and SOS buttons |
| Brake to a full stop | Shift, X or B (or hold S / Down) | Hold SLOW |
| Pause, mute, restart | P or Esc, M, R | Pause button |
| Speed up / slow down | ↑ ↓ or W S | Hold GO / SLOW |

Add `?debug=1` to see fps, draw calls, triangles, quality tier and resolution scale.

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run test` | Vitest unit and fast-check property tests |
| `npm run check` | `svelte-check` (types for TS and Svelte) |
| `npm run lint` | Strict `tsc` on the pure core and scripts |
| `npm run build` | Production build, then the budget check |
| `npm run sim -- --seed 7 --bot cautious --level 2 --runs 200` | Headless balance simulation (bots: `cautious`, `reckless`, `random`) |
| `npm run assets` | Licence guard for `CREDITS.md` |

## How it is built
- **Pure core** (`src/lib/core`): deterministic simulation, seeded RNG, swept collisions, junction zones. No `three`, DOM, `Math.random` or `Date.now`. Correctness properties tested with fast-check.
- **Render** (`src/lib/render`): three.js with instanced procedural props on recycled 40 m segments, exponential fog as the draw distance and the spooky look, at most 2 lights, no real-time shadows.
- **Audio** (`src/lib/audio`): raw Web Audio. CC0 engine, rain, thunder and traffic samples (184 KB) over procedural SFX, horns, tyre noise per surface and adaptive pad/pluck/pulse music; limiter near -3 dBFS. The game still plays with zero samples. Every cue has a caption.
- **Performance** (`src/lib/perf`): a 2 s benchmark picks the quality tier, then a pure governor adapts resolution scale and tier with 3 s hysteresis.
- **UI** (`src/lib/ui`, `src/screens`): Svelte 5, design tokens, calm motion, `prefers-reduced-motion`, 48 px+ touch targets.

Budgets (checked by `npm run build`): first-load menu JS ≤ 60 KB gzip, game chunk ≤ 350 KB gzip, models + textures ≤ 12 MB, audio ≤ 1.5 MB, ≤ 150 draw calls.

## Assets and licences
Every model, texture, sound and font is listed in [CREDITS.md](CREDITS.md) (generated from `src/lib/assets/manifest*.ts`). `npm run assets` fails on unknown, NC, ND, GPL or ShareAlike licences and on generated assets without provenance.

- Models: CC0 (Kenney, OpenGameArt, Gobkit) and one CC-BY 4.0 Sketchfab model (the player boda, "LowPoly-Bike" by hamzasaghir098).
- Textures: CC0 (ambientCG) and own procedural backdrops.
- Sounds: CC0 samples plus **sound effects generated with [ElevenLabs](https://elevenlabs.io)** (free plan, attribution required).
- Fonts: OFL (IM Fell English, Cinzel).

Rebuild from the source downloads in `.assets-cache/`: `node scripts/pack-models.mjs`, `node scripts/pack-sketchfab.mjs`, `node scripts/pack-textures.mjs`, `node scripts/pack-audio.mjs` (needs ffmpeg), `node scripts/fetch-fonts.mjs`, then `npm run credits`. Generated assets: `npm run gen:sfx` (needs `ELEVENLABS_API_KEY`), `node scripts/fetch-sketchfab.mjs` (needs `SKETCHFAB_TOKEN`). Review notes: [docs/REVIEW.md](docs/REVIEW.md).
## Project layout
```
.kiro/      steering, specs (7), hooks, agents
docs/       concept, Kiro prompt, audio guide, usage write-up, checklist
src/        app, screens, lib/{core,world,render,perf,audio,input,ui,design,content}
scripts/    sim.ts, assets.ts, budget-check.ts
```

## Built with Kiro
<!-- stats:start -->
| Measure | Value |
|---|---|
| Specs (requirements, design, tasks) | 7 |
| Steering files | 8 |
| Agent hooks | 12 |
| Custom agents | 3 |
| Test files / tests / property tests | 20 / 106 / 35 |
| Source files / lines (TS + Svelte) | 113 / 12532 |
| 3D models | 40 (4724 KB) |
| Audio files | 108 (1262 KB) |
| Fonts | 3 (130 KB) |
<!-- stats:end -->

Seven specs (`ride-engine`, `ugandan-world`, `haunted-world`, `spooky-ui`, `audio-system`, `performance-ux`, `levels-and-lessons`), steering, hooks and agents. See [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) and [`docs/KIRO_USAGE_LOG.md`](docs/KIRO_USAGE_LOG.md).

## Contributing
Branch from `main` as `feat/*` or `fix/*`, use Conventional Commits, and open a PR. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Disclosure
`reference/prototype.html` is a single-file visual prototype written before the Kiro build; it is a look-and-feel reference only. Real-world statistics are cited in `src/lib/content/lessons.ts`. This is a game, not a driving test.

## License
MIT. See [LICENSE](LICENSE).
