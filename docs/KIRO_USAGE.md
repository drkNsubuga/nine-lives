# How we used Kiro (submission write-up)
Evidence lives in `docs/KIRO_USAGE_LOG.md`, `docs/STATS.md` (auto-generated) and the `.kiro/` folder. Where something did not work or was not used, this file says so.

## Summary
Nine Lives is a haunted 3D boda safety game. Kiro IDE planned and wrote almost all of it: the repo scaffold and CI, a pure deterministic ride engine, a three.js world, procedural and sampled audio, a Svelte UI, a shop and leaderboard, and the submission docs. The work followed the specs in `.kiro/specs`; only the first scaffold was "vibe" prompting. The feature that changed our approach most was **correctness properties in the design docs**: they turned vague rules ("fair spawns", "energy never goes negative") into fast-check tests the agent could run on every change.

## Kiro surfaces: IDE, CLI, Web, Crew
We used **Kiro IDE** only (agent chat with specs, steering, hooks, MCP, and the shell tool). We did not use CLI, Web or Crew for this project, so we make no claims about how they differ.

## Spec-driven development
Seven specs: `ride-engine`, `ugandan-world`, `haunted-world`, `spooky-ui`, `audio-system`, `performance-ux`, `levels-and-lessons` (EARS requirements, design with correctness properties, tasks).
- **Pure core first, rendering second.** The ride engine is `step(state, input, dt) -> state` with a seeded RNG and no DOM, three.js, `Math.random` or `Date.now`. That let headless bots play thousands of rides (`npm run sim`), and every new rule (surfaces, bends, energy, criminals) was tuned there before any rendering existed.
- **A requirement that changed mid-build.** The first spec set the junction zone length to 40 m. The balance bots showed that at full speed a rider crosses 40 m in 1.3 s, under the 1.6 s drain timer, so speeding cost nothing. We changed zone length per level and rewrote `ride-engine/requirements.md` R4, then added R6 to R9 (surfaces, bends, hazard vehicles, traffic rules). Later we added bike types, stations and criminals the same way.
- **Spec versus vibe.** Specs won wherever rules had to be exact (physics, energy, scoring, queue ordering). Vibe prompting was fine for scaffolding and CSS, and worse for anything with numbers in it.

## Steering docs
Eight files: `product`, `tech`, `structure`, `ugandan-style-guide`, `content-and-ethics`, `google-maps-compliance`, `haunted-design` (matches `.svelte` and `.css`), `audio-guide`.
- Biggest effect: the architecture rule "core is pure" plus the budget table in `tech.md`. The agent kept to both while adding a lot of features, and the build fails when a budget is broken.
- The style guide and ethics files steered content: no faces (people and criminals are silhouettes), no real brands, no gore, only cited statistics. When a statistic could not be verified it was cut.

## Agent hooks
Twelve hooks in `.kiro/hooks`. Seven were written at the start; five were added to keep documents current.

| Hook | Trigger | What it automates |
|---|---|---|
| Test on core change | core file edited | run related tests and the purity check |
| Keep .kiro committed | `.gitignore` edited | guard against the disqualification rule |
| Spec sync | requirements edited | update design and tasks |
| Haunted design lint | svelte or css edited | tokens, accessibility, motion |
| Content and tone check | content or ui edited | sources, tone, whisper length |
| Kiro usage log | task completed | evidence for this write-up |
| Asset license guard | asset created | credits and licence check |
| Credits and asset guard sync (new) | model, sound, font or manifest saved | `scripts/credits.ts` rewrites `CREDITS.md`, `scripts/assets.ts` checks licences and budgets, stats refresh |
| Credits sync on new asset (new) | same files created | same chain |
| Refresh docs stats (new) | specs, steering, hooks, agents or tests saved | `scripts/docs-sync.ts` rewrites `docs/STATS.md` and the README table |
| Keep submission docs current (new) | task completed | agent updates changelog, usage log, architecture, Devpost text, demo script and specs |
| Verify and log on stop (new) | agent turn ends | strict `tsc`, all tests, docs stats |

Honest note: the five new hooks were created late in the build, so their value is mostly ahead of us. The credits generator and the stats script were run by hand many times and produce the committed files.

## Custom agents
`haunt-designer` (UI in the haunted design system), `game-balancer` (bot simulations and constants), `grave-keeper` (read-only tone and ethics review). We used the balance workflow heavily: `scripts/balance.ts` showed the cautious bot winning 100/98/85% of seeded rides on levels 1/2/3 and the reckless bot rarely finishing, which is the difficulty curve we wanted. We did not run `grave-keeper` as a separate agent in this build; its rules are applied through the content-and-ethics steering file.

## MCP
Configured: Playwright and Fetch (`.kiro/settings/mcp.json`). Also available in the IDE: Devpost (used to read the rules, judging criteria and key dates), OKF knowledge, and agentmemory. For visual checks we drove Chromium with `playwright-core` scripts (a dev-only helper that is not committed), which found real bugs: a touch pad rendered before the game existed, and quantized glTF vertices being truncated when merged (a giant block filled the screen). We did not use the Playwright MCP server itself.

## Property-based testing
27 property tests in 8 test files (see `docs/STATS.md`). They cover determinism and replay, bounds on lives, speed, lane and energy, fair spawns, swept collisions, zone drain, braking distance versus grip and grade, energy rules for petrol, electric and hybrid bikes, shop and score rules, progress and settings parsing, and the voice queue. fast-check found a real bug in the voice queue: a line could sit in the queue and also be the current line after an interrupt. The shrunk counterexample led to the fix in `voice-queue.ts`. Several of our own assumptions were also corrected by properties (for example, that an idle bike always ends below 40% energy).

## Kiro powers
The ElevenLabs power is installed, but we chose the browser's built-in voices (free, 0 KB, no key), so we did not use it. We make no claims about powers.

## What we would do next
Real-phone measurements, a Ugandan reviewer pass over visuals, signs, music and the Luganda phrase, a CC0 motorbike model, and a server for a global leaderboard.
