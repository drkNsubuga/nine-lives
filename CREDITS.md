# Credits
Every asset in the game is listed here and in the in-game About screen. Allowed licences: CC0, our own work, CC-BY (with credit). Forbidden: CC-BY-NC, GPL/LGPL, unlicensed. `npm run assets` fails on a bad licence.

| Asset | Author | License | URL | Used for |
|---|---|---|---|---|
| Procedural 3D world (props, bike, hazards, ghosts) | Nine Lives contributors | own work (MIT) | this repo, `src/lib/render` | World and characters |
| Synthesised sound effects, ambience and music | Nine Lives contributors | own work (MIT) | this repo, `src/lib/audio` | All audio (Web Audio, 0 KB of samples) |
| three.js | mrdoob and contributors | MIT | https://threejs.org | 3D rendering |
| Svelte | Svelte contributors | MIT | https://svelte.dev | UI |

## Data and references
- Road safety figures in `src/lib/content/lessons.ts`: World Health Organization, [Road traffic injuries fact sheet](https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries), retrieved 2026-11-29. Cited, not redistributed.

## Not used (by design)
No CC0 model kits or audio samples are bundled. The world is generated in code, which keeps the download small and removes licence risk. If kits are added later, list each pack here with its licence and URL.
