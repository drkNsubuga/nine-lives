# How we used Kiro (submission write-up)

> Replace every `[ ]` with real evidence from `KIRO_USAGE_LOG.md`. Judges reward depth and honesty. Aim for ~900 words on Devpost and link here for the rest. Delete these guidance lines.

## Summary
[ ] What we built, how much came through specs vs vibe prompts, and the one Kiro feature that changed our approach most.

## Kiro surfaces: IDE, CLI, Web, Crew
[ ] Which we tried, how they differed for this project, what we used each for.

## Spec-driven development
Seven specs: `ride-engine`, `ugandan-world`, `haunted-world`, `spooky-ui`, `audio-system`, `performance-ux`, `levels-and-lessons` (EARS requirements, design with correctness properties, tasks).
- [ ] Why we did the pure core first and rendering second.
- [ ] Spec vs vibe: where each won (vibe was used only for the scaffold).
- [ ] A requirement that changed mid-build and how the spec-sync hook handled it.

## Steering docs
Seven files: `product`, `tech`, `structure`, `ugandan-style-guide`, `content-and-ethics`, `haunted-design` (fileMatch), `audio-guide` (fileMatch).
- [ ] The steering strategy with the biggest effect (hypothesis: the "pure core, no Math.random" rule plus design tokens).
- [ ] Before/after example with and without a steering file.

## Agent hooks
| Hook | Trigger | Automated | Outcome |
|---|---|---|---|
| Test on core change | core file edited | tests + purity check | [ ] |
| Keep .kiro committed | .gitignore edited | disqualification guard | [ ] |
| Spec sync | requirements edited | design/tasks update | [ ] |
| Haunted design lint | svelte/css edited | tokens, a11y, tone | [ ] |
| Content and tone check | content/ui edited | sources, tone, whisper length | [ ] |
| Kiro usage log | task completed | evidence capture | [ ] |
| Asset license guard | asset file created | credits + license check | [ ] |

## Custom agents
`haunt-designer`, `grave-keeper`, `game-balancer`. [ ] Which Kiro app, concrete impact (e.g. balance numbers before/after).

## MCP
Playwright MCP and Fetch MCP. [ ] What they enabled (visual playtests, pulling cited figures), friction.

## Property-based testing
About 45 properties across the specs (determinism, fair spawns, swept collision, zone drain, bounds, replay, whisper length, stars, daily seed, progress round-trip).
- [ ] Bugs PBT caught that example tests missed, with the shrunk counterexample.
- [ ] Why we enabled PBT for these requirements.

## Kiro powers
[ ] Powers installed from the Powers panel and what they bundled; say plainly if none fit.

## What Kiro got wrong
[ ] Two or three misses and how we corrected them.

## Time and credits
[ ] Credits used vs the 4,000 allotment; what we'd do with more time.
