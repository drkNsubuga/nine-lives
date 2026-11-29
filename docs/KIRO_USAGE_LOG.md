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

## 2026-11-29 (Sun), realism upgrade
- Plan agreed: licensed sources only (CC0 models and audio, OFL fonts), stylised-realistic physics, models first.
- Sourcing: Kenney packs through the site's own download endpoint (`scripts/fetch-kenney.ps1`), Gobkit CC0 rigs (licence stated in its `api/free` manifest), OpenGameArt CC0 audio and a CC0 bus. OpenGameArt "Engines - Startup, Idle & Rev" was rejected (CC-BY-SA), as were CC-BY items we did not need. No CC0 motorbike found, so the boda stays procedural.
- Spec change: `ride-engine` gained surfaces, grip, bends, 7 new hazard kinds, signals, checkpoints and rule violations (see `.kiro/specs/ride-engine/requirements.md` R6 to R9).
- Verified rules for lessons from primary sources: ULRC guide to the Traffic and Road Safety Act 1998 (helmets for rider and passenger, no drifting into another lane, no driving on shoulders, careless overtaking, stopping for pedestrians at zebra crossings, police may stop and ask for a licence, owners must control animals), S.I. 2023 No. 34 (wear and fasten helmets that meet UNBS standards), WHO fact sheet statistics. "Pass on the right" is a gameplay convention for driving on the left, not cited.
- Bugs found by screenshots (Playwright Chromium, software GL): TouchPad rendered before the game existed; quantized glTF vertices truncated when merged.
- Balance tuned with `scripts/balance.ts` (cautious bot wins 100/98/85%).
- Not done: real phone numbers, Safari, a Ugandan reviewer, horn samples (synthesised), hook runs.
