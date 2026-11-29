# Nine Lives: Night Boda 🏮🏍️

A haunted 3D boda boda safety game. Nine lanterns, nine lives, one passenger to get home. Kiroween 2026 · Category: **Costume Contest**.

## Stack
Vite + Svelte 5 + TypeScript, three.js, own pure simulation core, raw Web Audio, glTF (Meshopt), PWA. Stylised Ugandan night world from CC0 kits and procedural props. See `.kiro/steering/tech.md` for budgets.

## Play
`npm install && npm run dev`, then open the printed URL. Choose "Start with sound" or "Start silent". Keyboard: ← → lane, ↑ ↓ speed. Touch: on-screen pad.
`npm run test` runs unit and property-based tests. `npm run sim -- --seed 7 --bot cautious` runs headless balance simulations.

## Built with Kiro
See [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) and [`.kiro/`](.kiro) (steering, specs, hooks, agents, MCP).

## Credits
All third-party assets are listed in [`CREDITS.md`](CREDITS.md) and the in-game About screen. Audio guide: [`docs/AUDIO_GUIDE.md`](docs/AUDIO_GUIDE.md).

## Disclosure
`reference/prototype.html` is a single-file visual prototype written before the Kiro build; it is a look-and-feel reference only. The shipped game is generated and tested through the Kiro specs. Real-world statistics are cited in `src/lib/content/lessons.ts`.
This is a game, not a driving test. Real riders don't get nine lives.

## License
MIT. See `LICENSE`.
