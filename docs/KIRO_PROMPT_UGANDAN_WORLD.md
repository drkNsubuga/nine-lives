# Kiro prompt: Nine Lives with an open-asset Ugandan 3D world

Paste everything under **PROMPT** into Kiro (IDE chat). Steering loads automatically (`product`, `tech`, `structure`, `ugandan-style-guide`, `content-and-ethics`, `haunted-design`, `audio-guide`).

**Dates (today Sun 29 Nov 2026):** credits request due **Tue 1 Dec 12:00 PT = 23:00 EAT**; submit by **Thu 3 Dec 18:00 EAT** (hard deadline Sat 5 Dec 01:00 EAT).
| Day | Focus |
|---|---|
| Sun 29 | Scaffold, `ride-engine` core + properties, pick and download CC0 kits, `CREDITS.md` |
| Mon 30 | `ugandan-world` + `haunted-world` rendering, first playable on a phone |
| Tue 1 | `performance-ux`, `audio-system` (procedural first), request credits before 23:00 EAT |
| Wed 2 | `spooky-ui`, `levels-and-lessons`, cultural review, deploy, phone tests |
| Thu 3 | Video, blog/social post, submit by 18:00 |

---
## PROMPT

You are helping me build **Nine Lives: Night Boda**, a spooky 3D boda safety game, for Kiroween 2026 (Costume Contest). Read ALL steering files and the specs in `.kiro/specs/` (`ride-engine`, `ugandan-world`, `haunted-world`, `spooky-ui`, `audio-system`, `performance-ux`, `levels-and-lessons`) and `reference/prototype.html` (look and feel only). Use the Kiro spec workflow: review and tighten requirements first, wait for my approval, then design, then tasks. Do not skip straight to code.

### Goal
A browser game that loads fast and runs smoothly on a mid-range Android phone, set in a stylised, warm, slightly haunted Ugandan night street, with calm adaptive audio. Best UX and polish for the least weight.

### Stack (already decided in tech.md; challenge it only with evidence)
Vite + Svelte 5 + TypeScript strict (no SvelteKit), three.js with modular imports, own pure simulation core, raw Web Audio API, glTF + Meshopt (gltfpack), one texture atlas, `vite-plugin-pwa`, Vitest + fast-check. No physics engine, no post-processing library, no real-time shadows, at most 2 real lights, instanced props, 40 m recycled segments, fog as the draw-distance and spooky look.
Budgets: menu < 60 KB gzip and interactive < 1.5 s on 4G; game chunk <= 350 KB gzip; 3D assets <= 2.5 MB; audio <= 600 KB; <= 150 draw calls; 60 fps medium tier, >= 30 fps low.

### Order of work
1. **Scaffold** (vibe, once): project, folder tree from structure.md, scripts (`test`, `check`, `sim`, `assets`, `build` with budget check), tokens (Night and Dawn plus the Ugandan palette), empty menu screen.
2. **`ride-engine`** first and fully (pure core + all properties + headless `sim` bots). No rendering until it passes.
3. **`ugandan-world` + `haunted-world`**: segments, props catalogue, procedural props, CC0 kits, three themes, bike and hazards, ghosts and fog, camera. Get a playable build on my phone early, then iterate.
4. **`performance-ux`**: lazy load with lantern progress, governor and tiers, swipe and touch controls, PWA, `?debug=1`.
5. **`audio-system`**: procedural SFX and director first (zero KB), then ambience loops and adaptive music. Follow `docs/AUDIO_GUIDE.md`.
6. **`spooky-ui`** and **`levels-and-lessons`** (use `haunt-designer` and `game-balancer` agents).
7. Compliance and finish: `CREDITS.md`, About screen, README, `docs/KIRO_USAGE.md`, cultural review notes.

### Asset rules
- Prefer CC0 (Kenney City Kit Roads/Suburban/Commercial, Car Kit; Quaternius modular street) and our own procedural props. Verify each pack's license on its page when downloading and record it in `CREDITS.md` and `assets/manifest.ts` (the build must fail on unknown, NC or GPL licenses).
- Follow `ugandan-style-guide.md` strictly: no real brands, no faces, no flags, no stereotypes; Luganda only for short phrases and flagged for native-speaker review.
- Generic CC0 kits do not look Ugandan by themselves. The identity comes from our props, palette, signage and lighting. Build the kiosk, rolex stand, mabati shop, boda-stage signboard, banana plants, power poles and market stalls procedurally.

### Audio rules
Procedural SFX first; samples only for ambience and music stems (<= 600 KB, MP3 or AAC). Calm, no stings, limiter at about -3 dBFS, "Start with sound / Start silent" choice, mute always visible, every cue has a visual twin, ducking under whispers. All files licensed CC0 or our own recordings; none copyrighted.

### Quality gates (every task)
- `npm run test`, `npm run check` pass; properties from the specs implemented with fast-check.
- Hooks fire and results are logged in `docs/KIRO_USAGE_LOG.md`.
- Budget check passes; `?debug=1` numbers recorded for the final build on a real phone.

### First actions (do these in order)
1. Summarise tech.md, ugandan-style-guide.md and audio-guide.md in 10 bullets and list anything you think is wrong or missing.
2. Propose any changes to the seven specs' requirements (EARS) and wait for my approval.
3. Scaffold, then start `ride-engine` task 1. Ask me only when blocked.
