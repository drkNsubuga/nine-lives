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

## 2026-11-29 (Sun), v3.1 realism pass
- Plan agreed: models and textures budget 12 MB (2K/1K compressed instead of 4K), narrator pre-recorded with ElevenLabs TTS by the user (`npm run gen:voice`), order: sound, narrator, turning, crash, light and rain, signs and terrain, ghosts, docs.
- Licensing checked: ElevenLabs sound-effect pages state the free plan needs attribution to elevenlabs.io (added to About, README, Devpost); Sketchfab model filtered to plain CC-BY by its licence label; Gobkit humans are CC0 per its `api/free` manifest. The licence guard now also rejects ND and SA.
- Road signs follow Wikipedia "Road signs in Uganda": the Traffic Signs Manual uses UK and Vienna Convention shapes, Uganda drives on the left. Signs are drawn by code (own work).
- Physics change: lateral speed is capped by forward speed (steering), lane change about 1 s; a lane-change test was updated on purpose. Crashes set speed to 0.
- Bugs found by tests and screenshots: a wrong-way vehicle could push a parked police car (property test seed 50767299, fixed and kept as a regression test); GLTFLoader names gltfpack meshes `mesh_N`, which broke the bike part lookup; the menu budget counted lazy chunks.
- Balance (`scripts/balance.ts`, cautious bot): 100%, 100%, 88% wins on the three roads after hairpins and crash stops.
- Not done: real phone numbers, Safari, a Ugandan reviewer for signs and lines, narrator recordings (needs the user's key).
## 2026-11-29 (Sun), v3.3 rules, costs and school
- User asked for point costs per rule and crash, wrong-way riding that keeps the ride going, horns before hits from behind, queues, swap stations, permit and insurance (stealable), a result screen with sign icons and evidence, a lesson path for very low scores, correct mirrors, howling ghosts at black spots, real adult pedestrians and HQ roadside. Choices agreed: lane 2 is oncoming (1=a), quiz then learner ride (2=c), the penalty table (3=ok).
- One branch per item: feat/penalties, feat/horn-queues-swap, feat/permit-insurance, feat/final-screen, feat/rider-school, feat/mirrors-ghosts-people, feat/hq-roadside, chore/v33-docs.
- Bug found by a property test: the first horn gate teleported the closing vehicle behind the rider and made overlaps (seed 146160445); replaced by holding the vehicle until 0.8 s after its horn, kept as a regression test.
- Rejected assets: Gobkit chibi figures on HQ (look childlike), a re-uploaded scanned walker (unclear licence), Poly Haven trees (300k+ polygons).
- Balance (cautious bot): 100%, 95%, 93% wins. 101 tests.
- Not done: real phone numbers; new narrator lines (oncoming, swap, jam, permit, insurance, black spot) use the browser voice until `npm run gen:voice` is re-run.
## 2026-11-30 (Mon), v3.4 fit, four lanes, checkpoints, humps
- User asked: every screen fits without scrolling on any device; a four-lane road (two each way) with all rules applying; police checkpoints that really block and open after a wait; speed humps; animal calls that match the animal shown; what SOS does; what is missing to win.
- Fit: a Playwright script visits 10 screens at 8 sizes (360x640 to 1366x768, both orientations) and fails on any scroll, off-screen control or text under 11 px. Long content now turns pages (CSS columns) instead of scrolling.
- Lanes are 3 m: centres at -4.5, -1.5 (forward) and 1.5, 4.5 (oncoming). Every prop, sign, lamp and the terrain's flat band moved out 1.5 m.
- Checkpoint boom: the sim holds the rider and all vehicles at it until the rider has stood within 40 m for 5 s. Three new tests (cannot ride through, opens after the wait and checks papers, traffic waits both ways).
- Bugs found: the first frame's time step could be negative (rAF timestamp older than performance.now()), which threw the chase camera to the wrong side of the road; the old animal-call trigger (any animal within 30 m) let an off-screen dog bark while a cow crossed in front.
- Balance (cautious bot): 100%, 98%, 85% wins. 106 tests.
## 2026-11-30 (Mon), v3.5 the haunting teaches
- Used the Devpost MCP server to read the Kiroween 2026 judging criteria (Potential Impact, Technological Implementation, Design, Innovation/Idea, Presentation) and dates (submissions close 2026-12-04 22:00 UTC) before planning.
- Design rule: every haunting effect must come from real danger. One pure function (core/dread.ts) scores the danger; fog, colour drain, heartbeat, hands, whispers and the carved warning all read from it. Four tests, including a property test that it stays in 0..1 on every road for every bot.
- Screenshots drove the tuning: the first heartbeat pulse washed the screen red (toned to a dark crimson edge); the hands were stretched into white bars by a non-uniform SVG (one fixed-aspect SVG per hand); the warning overlapped the surface badge (moved up); the results report was clipped (now a headstone with paged lines).
- Budget: the first-load menu reached 60.0 KB; the settings dialog now loads on first open (57.1 KB).
- Lesson: run headless browser checks one at a time; parallel Chromium instances on SwiftShader time out.
