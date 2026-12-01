<div align="center">

# Nine Lives: Night Boda 🏮🏍️

**A haunted 3D boda safety game where the haunting teaches. Nine lanterns, nine lives, one passenger to get home.**

[![CI](https://github.com/drkNsubuga/nine-lives/actions/workflows/ci.yml/badge.svg)](https://github.com/drkNsubuga/nine-lives/actions/workflows/ci.yml)
[![Deploy](https://github.com/drkNsubuga/nine-lives/actions/workflows/deploy.yml/badge.svg)](https://github.com/drkNsubuga/nine-lives/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Kiroween 2026](https://img.shields.io/badge/Kiroween-2026%20Costume%20Contest-ff7a18)](https://kiroween.devpost.com)
[![Built with Kiro](https://img.shields.io/badge/built%20with-Kiro-7c3aed)](docs/KIRO_USAGE.md)
[![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white)](https://svelte.dev)
[![three.js](https://img.shields.io/badge/three.js-WebGL2-000000?logo=threedotjs&logoColor=white)](https://threejs.org)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

### [▶ Play in the browser](https://drknsubuga.github.io/nine-lives/)

[Kiro usage](docs/KIRO_USAGE.md) · [Architecture](docs/ARCHITECTURE.md) · [Ethics](docs/ETHICS.md) · [Credits](CREDITS.md) · [Changelog](docs/CHANGELOG.md)

<img src="docs/media/preview.gif" alt="A night ride on a boda: fog closes in, the heartbeat edge pulses and a carved line names the danger" width="640">

</div>

## The idea
Boda bodas (motorcycle taxis) are how millions of Ugandans get around, and among the most dangerous ways to travel. Nine Lives turns road-safety rules into a ride you feel. **Every scare comes from a real danger**: one pure function scores how close the ride is to death right now (time to contact, speed over the limit or the bend, red lights, humps, the wrong side of the road, black spots), and the fog, the colour, the heartbeat, the reaching hands and the whispers all follow it. A carved line names the danger and the fix. Ride safely and the dead fall quiet.

The ghosts are memorials, not mockery. *Real riders don't get nine lives.*

<table>
<tr>
<td width="50%"><img src="docs/media/dread.webp" alt="Riding on the wrong side: teal fog, a crimson heartbeat edge, pale hands and the line Wrong side of the road, Keep left"><br><sub><b>Dread.</b> Wrong side of the road: the fog closes in, the heartbeat quickens, the line says what to do.</sub></td>
<td width="50%"><img src="docs/media/night-ride.webp" alt="A four-lane road at night under a photographed starry sky, with the brass speed dial and antique mirrors"><br><sub><b>The haunted dashboard.</b> Brass speed dial with the limit on the rim, candle fuel gauge, antique mirrors.</sub></td>
</tr>
<tr>
<td><img src="docs/media/headstone.webp" alt="The result screen as a headstone listing each rule broken with its road sign, cost and evidence photo"><br><sub><b>The headstone.</b> Every rule broken, with its road sign, cost, source and an evidence photo.</sub></td>
<td><img src="docs/media/day-ride.webp" alt="A daylight ride with a sun, blue sky and textured green hills"><br><sub><b>Day mode.</b> Settings, Time of day: sun, sky and textured hills.</sub></td>
</tr>
<tr>
<td><img src="docs/media/menu.webp" alt="The menu: flickering title, lanterns and mist"><br><sub><b>Menu.</b> Fits every screen, phone to desktop, without scrolling.</sub></td>
<td><img src="docs/media/garage.webp" alt="The garage with safety gear, a driving permit and insurance"><br><sub><b>Garage.</b> Helmet, vest, tyres, headlight, permit and insurance, bought with points.</sub></td>
</tr>
</table>

## What you do
- **Ride three four-lane roads** (Stage Night, Rainy Ridge, Dawn Highway): two lanes your way, two of oncoming traffic, hills, bridges, hairpins, tarmac, wet roads, murram, mud and gravel. Grip and braking change with the surface.
- **Obey the road as Ugandan law asks:** keep left and overtake on the right, stop at red lights and zebra crossings, slow near schools, walk the bike over **speed humps**, and stop at **police checkpoints**: a boom closes the road until your permit and insurance are checked (riding into it throws you off).
- **Meet the traffic Ugandan riders know:** matatus that stop without warning, buses, trucks, tractors, cutting-in taxis, wrong-way riders, queues with brake lights, goats, cattle and dogs. Nothing hits you from behind in your own lanes: vehicles honk, wait and pass.
- **Face highway crime with real remedies:** flash your headlight at a snatcher, ride on past fake roadblocks, reach a lit safe zone or call SOS.
- **Slow down at black spots.** A ghost steps into your headlight. Under the limit it bows and lets you pass; too fast and it rushes you.
- **Pay for every mistake.** Each rule broken and each crash costs points, shown on the headstone with its road sign and an evidence frame. Score too low and a short rider-school quiz and a slow learner ride come next.
- **Choose petrol, electric or hybrid** (each runs low differently) and refuel or swap batteries at stations (10 s stop).

## How it looks and sounds
- **Real skies**: photographed panoramas (a starry bushveld night with the Milky Way, a partly cloudy day), a textured moon, a sun in day mode.
- **Real hills**: uneven grassy mounds with rock on the steep slopes; far ridges with grass and rock texture, lit by the moon or the sun.
- **Haunting effects** from CC0 sprites on three.js points (no particle library): rolling ground mist, will-o'-the-wisps at black spots, fireflies, dust, spray, rain splashes, heavy rain and lightning on Rainy Ridge.
- **Sound**: ElevenLabs recordings first (narrator and effects), CC0 recordings next, the Web Audio synthesiser only as a last fallback. Pick any browser voice in Settings and the narrator uses it.
- **Accessible**: captions for every line and sound, reduced motion, 44 px touch targets, keyboard shortcuts, fluid type, every screen fits without scrolling.

## Play
Open **[the live game](https://drknsubuga.github.io/nine-lives/)** (desktop or phone), or run it locally:
```
npm install
npm run dev
```

| Input | Keyboard | Touch |
|---|---|---|
| Change lane | ← → or A D | Swipe, or ◀ ▶ |
| Speed up / slow down | ↑ ↓ or W S | Hold GO / SLOW |
| Brake to a stop | Shift, X or B | Hold SLOW |
| Flash headlight / SOS | Space or F / E | FLASH and SOS |
| Pause, mute, restart | P or Esc, M, R | Pause button |

Add `?debug=1` for fps, draw calls, triangles and the quality tier.

## How it is built
- **Pure core** (`src/lib/core`): a deterministic simulation (seeded RNG, swept collisions, traffic, rules, penalties, dread). No three.js, DOM, `Math.random` or `Date.now`, so it is tested like a library: unit tests and fast-check property tests (for example, "nothing hits the rider from behind in their own lanes, on any road, for any rider").
- **Render** (`src/lib/render`): three.js with instanced props on recycled 40 m segments, a tiered quality system and a frame-time governor; at most 150 draw calls.
- **UI** (`src/lib/ui`, `src/screens`): Svelte 5, design tokens, a paging layout so nothing scrolls, a checker script that visits every screen at 8 sizes.
- **Budgets** (checked on build): first-load menu JS ≤ 60 KB gzip, game chunk ≤ 350 KB, models and textures ≤ 12 MB, audio ≤ 1.5 MB.

| Command | What it does |
|---|---|
| `npm run test` | Unit and property tests |
| `npm run check` | Type check (TS and Svelte) |
| `npm run build` | Production build, then the budget check |
| `npm run sim -- --seed 7 --bot cautious --level 2 --runs 200` | Headless balance simulation |
| `npm run assets` | Licence guard for every asset |
| `npm run gen:voice` / `npm run gen:sfx` | Record the narrator and sound effects with ElevenLabs (needs `ELEVENLABS_API_KEY`) |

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

Specs, steering, hooks, custom agents, MCP (Devpost, Playwright) and property-based testing: see [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md) and the day-by-day [log](docs/KIRO_USAGE_LOG.md).

## Assets and licences
Every file is listed with its source and licence in [CREDITS.md](CREDITS.md); `npm run assets` rejects unknown, NC, ND or ShareAlike licences.
- Models: CC0 (Kenney, Gobkit, OpenGameArt) and CC-BY 4.0 (the boda, HQ vehicles, Renderpeople pedestrians).
- Textures: CC0 (ambientCG, Poly Haven skies, Kenney particles), the moon from Solar System Scope (CC-BY 4.0), own procedural backdrops.
- Sound: CC0 samples and **voice and sound effects generated with [ElevenLabs](https://elevenlabs.io)**.
- Fonts: OFL (IM Fell English, Cinzel).

## Disclosure
`reference/prototype.html` is a visual prototype written before the Kiro build. Real-world facts are cited in `src/lib/content/lessons.ts`. This is a game, not a driving test.

## License
MIT. See [LICENSE](LICENSE).
