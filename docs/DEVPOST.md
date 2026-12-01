# Devpost submission text (Kiroween 2026)
Copy each block into the matching Devpost field. Replace the `<...>` placeholders. Everything here is true of the code in this repo; keep it that way when you edit.

## Name and tagline
**Nine Lives: Night Boda**
A haunted 3D boda ride that teaches the rules of the road by letting you break them, gently.

## Category
Costume Contest (a haunting interface that carries function).

## Description (paste into "What it does")
Bodas (motorcycle taxis) are everyday transport in Uganda, and riders face hazards that no driving test covers: potholes, mud, overloaded bikes, matatus that stop without warning, bag snatchers, fake roadblocks. Nine Lives turns a night ride into a lesson. You get nine lanterns (lives) and one passenger to deliver home.

**Why it is haunted, and why that helps.** Nothing spooky is decoration. Nine lanterns show your lives. Ghosts stand where you must slow down (junctions, schools, zebra crossings). Fog thickens inside those zones. A whisper line, now a spoken voice, teaches one rule at a time. Dawn is the reward. The ghosts are memorials, never mockery. There is no gore.

**The haunting teaches.** Every scare in the ride is driven by one measure of real danger (time to contact, speed over the limit or the bend, red lights, humps, the wrong side of the road, black spots). As it rises the fog closes in and turns ghost-teal, the colour drains, a heartbeat quickens and pale hands reach in from the dark, while a carved line names the danger and the fix. Ride safely and the dead fall quiet. At each black spot a ghost steps into your headlight: slow down and it bows and lets you pass; ride in fast and it rushes you.

**What you can do**
- Ride three four-lane roads (Stage Night, Rainy Ridge, Dawn Highway): two lanes your way, two of oncoming traffic, speed humps, and police checkpoints that close the road until your papers are checked. Expect hills, bridges, bends, tarmac, wet tarmac, murram, mud and gravel. Grip and braking change with the surface and the grade. Go too fast into a bend on mud and the bike slides to the outside.
- Choose a **petrol, electric or hybrid** boda. Each runs low differently: petrol coughs then stalls, electric drops into limp mode then cuts out silently (and regains charge braking and downhill), hybrid uses its battery first then petrol. Refuel or swap the battery at stations (stop for 10 seconds), which are also safe zones. Ghosts of the dead stand at black spots and howl as you come near.
- Handle the traffic Ugandan riders know: matatus, buses, trucks, tractors, taxis that cut in from behind, goats, cattle and dogs, police checkpoints, traffic lights, school and zebra zones. Check the **rear-view mirrors** before you move: they show every vehicle behind, and a vehicle closing from behind always sounds its horn first. Queues with brake lights form at random. Ride into the oncoming lane and the ride goes on, but the traffic coming at you thickens.
- Pay for mistakes: every rule broken and every crash costs points, and the result screen lists each one with its road sign, cost, source and an evidence frame. Score very low and you go to a short rules quiz, then a slow learner ride with reminders.
- Carry your papers: buy a riding permit and insurance in the garage (checkpoints fine you without them, insurance halves a crash cost). Snatchers can steal the permit too.
- Face **highway criminals** with real remedies: flash your headlight at a snatcher, ride on instead of stopping at a fake roadblock or a "broken-down" decoy, reach a lit safe zone, or call for help (SOS, limited by your phone battery). They are shown as silhouettes only.
- Earn points, spend them in the **garage** on safety gear (good helmet, reflective vest, grippy tyres, brighter headlight, spare power, power bank), and climb the on-device **leaderboard** (all rides, per road, daily ride).
- Learn **real road signs**: bends and hairpins, slippery road, loose gravel, crossings, children, police, STOP, GIVE WAY and speed limits stand at the roadside in the shapes Uganda's Traffic Signs Manual uses, and the narrator names each one the first time you reach it.
- Feel the road: the bike **steers** into lanes and leans into hairpin bends; wet tarmac and mud shine under the lamps; heavy rain, lightning and water on the visor on Rainy Ridge. Hit a vehicle and you are **thrown off**: the bike cartwheels away in slow motion and you restart from a standstill.
- Hear a narrator that stays **in sync with the screen** (pre-recorded ElevenLabs voice lines, or your browser's own voice as fallback), positional engine, ghost and snatcher sounds, and sound effects generated with ElevenLabs. Bring your **own background music**. A full **settings dialog** controls sound, voice, captions, graphics, motion and theme.

**Facts it teaches (each cited in the game)**: riders and passengers must wear and fasten helmets (Uganda S.I. 2023 No. 34 and the Traffic and Road Safety Act guide), careless overtaking and driving on shoulders are prohibited, stop for people at zebra crossings, and WHO statistics on speed and helmets.

## Built with
TypeScript (strict), Svelte 5, Vite, three.js, Web Audio, Web Speech, IndexedDB, fast-check, Vitest, gltfpack. Kiro (specs, steering, hooks, custom agents, MCP).

## How we used Kiro (short answer for "Explain how your project meets the main technology requirement")
Kiro IDE built and extended this project with spec-driven development: seven specs (requirements, design with correctness properties, tasks) cover the pure ride engine, world, haunting, UI, audio, performance, and levels. Eight steering files fix the architecture (pure deterministic core), the Ugandan style guide, the haunted design system and the ethics rules. Twelve agent hooks automate docs, licence checks, tests and design review. Three custom agents (haunt-designer, game-balancer, grave-keeper) handle UI, balance and tone review. Property-based tests (fast-check) check determinism, fairness, energy bounds, the voice queue and more. MCP servers (Devpost, fetch, Playwright, OKF, agentmemory) supported research and checks. Full write-up: `docs/KIRO_USAGE.md`.

## Links
- Live app: `<https://drknsubuga.github.io/nine-lives/>` (confirm after the Pages deploy)
- Public repo: `<https://github.com/drkNsubuga/nine-lives>` (License: MIT, visible in About; `.kiro/` committed)
- Demo video (YouTube, public, under 3 minutes): `<url>`
- Blog post (bonus): `<url>` ; Social post starting #KiroweenHackathon26 (bonus): `<url>`

## Field answers
| Devpost field | Answer |
|---|---|
| Category | Costume Contest |
| Public GitHub repo | `<repo url>` |
| Working demo URL | `<live url>` |
| Testing instructions | Open the live URL, press Ride (it starts at once; the link under it changes road, bike or kit). Keys: arrows or WASD, Shift brakes to a stop, Space flashes the headlight, E calls SOS, P pauses, M mutes. No login needed. |
| Pre-existing code | `reference/prototype.html` is a single-file look-and-feel prototype made before the Kiro build. Standard libraries only (three.js, Svelte, Vite). CC0 models and sounds, one CC-BY 4.0 Sketchfab bike, and sound effects generated with ElevenLabs (elevenlabs.io, free plan, attribution) are listed in CREDITS.md. |
| Bonus prizes | Social Blitz, Blog Prize (add URLs). Others only if true for you. |
| Registered for Kiroween 2025 | `<yes or no>` |
| Submitter type | `<individual or team>` |

## Honest limits (say them before judges find them)
- The boda model is our own procedural work, because no suitable CC0 motorbike was found.
- Voice uses the browser's built-in voices, so quality depends on the device.
- The leaderboard is local to the device (no server).
- Measured frame rates are from a software renderer; real-phone numbers are in `docs/REVIEW.md` once measured.
