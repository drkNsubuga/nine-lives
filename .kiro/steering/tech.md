---
inclusion: always
---
# Tech stack and conventions (lightest and fastest that still gives great UX)

## Stack decision
| Layer | Choice | Why |
|---|---|---|
| Build / UI | **Vite + Svelte 5 + TypeScript (strict), no SvelteKit** | Smallest runtime, instant menu, hash routes for 3 screens (`#/`, `#/play`, `#/teach`) |
| 3D | **three.js** (modular imports only) | Lean, huge ecosystem, WebGL2 everywhere. No physics engine, no post-processing library |
| Simulation | Own pure TS core (`src/lib/core`) | Deterministic, testable, engine-independent |
| Audio | **Raw Web Audio API** wrapper (+ a few small compressed samples) | Zero library weight; procedural SFX cost 0 KB |
| Assets | glTF/GLB, **Meshopt** compression (`gltfpack`), one texture atlas, **KTX2** textures if time allows | Small downloads, fast GPU upload |
| Offline | `vite-plugin-pwa` precache of our own assets | Works after first load |
| Tests | Vitest + fast-check, Playwright smoke (stretch) | |
| Host | Cloudflare Pages / Netlify / Vercel static | |
Rejected for weight or risk: Unity WebGL, Godot web export, Babylon.js, CesiumJS, Google 3D tiles (see `docs/optional/`).

## Budgets (enforced by a build check and the `?debug=1` overlay)
- Menu interactive < 1.5 s on simulated 4G; game start < 5 s.
- Initial JS (menu) <= 60 KB gzip; game chunk (lazy) <= 350 KB gzip including three.js tree-shaken (models and audio load separately).
- 3D assets (models + textures) <= 6 MB total and audio <= 1.5 MB total, both lazy-loaded after the first frame, any single texture <= 1024 px (512 on low tier).
- 60 fps on mid-range Android (medium tier), >= 30 fps on low tier. <= 150 draw calls, <= 150k triangles on screen.

## Rendering rules
1. WebGL2, `antialias` only on high tier. Pixel ratio starts at min(dpr, 1.5) and adapts (dynamic resolution 0.5-1.0).
2. Materials: `MeshLambertMaterial`/`MeshBasicMaterial` with vertex colours and the shared atlas. **No real-time shadows** (use blob-shadow decals). **At most 2 real lights** (headlight, hemisphere); street lamps and windows are emissive.
3. **Instancing and chunking**: the world is 40 m segments recycled around the player; props are `InstancedMesh` per type; merge static geometry.
4. Fog hides draw distance and pop-in (it is also the spooky look). Draw distance <= 160 m.
5. Pause rendering and audio when the tab is hidden; handle WebGL context loss.

## Architecture rules
1. `core/` is pure: no `three`, no DOM, no `Math.random`, no `Date.now`. `step(state, input, dt) -> state` at fixed 1/60 s. Seeded RNG. Same seed + inputs = same result.
2. World decoration uses its **own** seeded RNG stream, never the simulation's.
3. `render/` and `audio/` only read state and events; they never change rules.
4. Input is abstracted (keyboard, touch, bot) so tests and bots can drive the sim headlessly.
5. Lazy-load: menu first; `import('./game')` on Start; audio and non-critical assets after the first frame.
6. Every core function: one example test + at least one property test. `npm run test` must pass before a task is marked done.
7. Never commit secrets. Never add `.kiro/` to `.gitignore`.

Commands: `npm run dev`, `npm run test`, `npm run check`, `npm run lint`, `npm run build` (runs the budget check), `npm run sim -- --seed 7 --bot cautious`, `npm run assets` (gltfpack + manifest validation).
