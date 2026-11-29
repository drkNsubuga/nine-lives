# Blog post draft (Bonus Blog Prize)
Publish on any third-party platform (dev.to, Medium, Hashnode) **during the submission period**. The post must be about Kiro and the project and say it is written as part of the Kiroween 2026 hackathon. Add the URL to the Devpost form.

---

**Title:** I let Kiro build a haunted boda game, and fast-check kept it honest
*Written as part of the Kiroween 2026 hackathon.*

Boda bodas (motorcycle taxis) carry people home every night in Uganda. The hazards riders face are not in any driving test: wet murram, mud in a bend, a matatu that stops without warning, a taxi that cuts in from behind, a stranger waving you down on a dark stretch. I wanted a game that teaches those lessons without gore or shame. The result is **Nine Lives: Night Boda**, a 3D night ride with nine lanterns for lives and one passenger to deliver.

**The haunting has a job.** Ghosts stand where you must slow down. Fog thickens inside those zones. A voice (the browser's own speech voice) tells you one thing at a time, so your eyes stay on the road. Dawn is the reward.

## What Kiro actually did
1. **Specs first.** Seven specs (EARS requirements, a design with correctness properties, tasks) described a pure ride engine, the world, the haunting, the UI, audio, performance and levels. Kiro wrote the engine as `step(state, input, dt)` with a seeded RNG and no DOM, so a bot could play thousands of rides headless.
2. **The bots found a design bug.** The spec said junction zones were 40 m long. The bots showed a rider at full speed crosses 40 m in 1.3 s, under the 1.6 s speeding timer, so speeding cost nothing. We changed the spec and the numbers, not the bots.
3. **Property tests as guard rails.** fast-check checks that lives stay between 0 and 9, that energy never goes negative or rises outside a station, that braking distance rises downhill, that spawns always leave a free lane, and that a voice line never plays twice at once. That last one failed on a real edge case (a line could be queued and current at the same time) and the shrunk counterexample pointed straight at the fix.
4. **Steering kept it consistent.** One rule, "the core is pure", survived dozens of new features. Another set of files (ethics and a Ugandan style guide) stopped faces, real brands and unsourced statistics from creeping in.
5. **Hooks keep the paperwork honest.** Saving a model, a sound or a font regenerates the credits table and fails the build on a bad licence. Changing specs or tests refreshes the project stats in the README.

## What I would tell another builder
- Put numbers in the spec, then let bots argue with them.
- Write properties for the rules you would otherwise forget to re-check.
- Say what did not work. Mine: no CC0 motorbike model exists, so the boda is hand-built; voices come from the browser, so quality depends on the device; I have not yet had a Ugandan reviewer check the visuals and music.

Play it: `<live url>` · Code (MIT): `<repo url>`

*Real riders don't get nine lives.*
