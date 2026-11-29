# Kiro usage log
Evidence for `KIRO_USAGE.md`. Newest first.

## 2026-11-29 (Sun)
- Read steering (`tech`, `structure`, `ugandan-style-guide`, `haunted-design`) and all seven specs. Plan agreed with the user: full scope, standard git workflow, deploy to GitHub Pages.
- Vibe: scaffold (Vite + Svelte 5 + strict TS), CI, templates, tokens.
- Spec `ride-engine`: implemented `rng`, `levels`, `lives`, `collision`, `spawn`, `zones`, `sim`. Properties P1-P12 are in `ride-engine.prop.test.ts`. Headless `sim` bots added.
- Balance finding from `npm run sim`: with 40 m zones a rider at full speed (30 u/s) crosses in 1.33 s, below the 1.6 s drain timer, so speeding cost nothing. Zone lengths are now 50/60/70 m per level (R4 allows per-level configuration). Spec R4.1 should say "length per level; default 60".
- Specs `ugandan-world`, `haunted-world`, `performance-ux`, `audio-system`, `spooky-ui`, `levels-and-lessons`: implemented procedural props, ghosts, fog, governor, procedural audio, HUD, end screens, share card, progress.
- Decision: no CC0 kits bundled. Everything is procedural, so assets are 0 KB and licence risk is zero. `CREDITS.md` says so.
- Not done yet: real-phone `?debug=1` numbers, Ugandan reviewer feedback (visuals, signs, music, "Mpola"), native Luganda review, demo video, hook run results.
