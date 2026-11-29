# Master prompts for Kiro

> **Use `docs/KIRO_PROMPT_UGANDAN_WORLD.md` as the main prompt.** This file is the short generic version.

Steering files load automatically; specs live in `.kiro/specs/`. Paste these in order.

## 0. Before you start (5 min)
1. Check Kiro availability in Uganda at https://kiro.dev (Rules §4 puts regional limits on you).
2. Request credits: https://forms.gle/ykuadfNyNdWdbJfH9 (deadline Tue 1 Dec 12:00 PT = 23:00 EAT; redeem by 4 Dec).
3. Create a public GitHub repo, copy this folder in, confirm `LICENSE` shows in the About section and `.kiro/` is committed.

## 1. Scaffold (vibe, once)
> Read all steering files and `reference/prototype.html` (look and feel only). Scaffold SvelteKit 2 + Svelte 5 + TypeScript strict with adapter-static, three.js, Vitest, fast-check, the folder tree from structure.md, npm scripts (including `sim`), and `design/tokens.css` with Night and Dawn. Do not implement features yet.

## 2. Specs, in this order
1. `ride-engine` (pure core + 12 properties) — do this first and fully before any rendering
2. `haunted-world`
3. `spooky-ui` (switch to the `haunt-designer` agent)
4. `levels-and-lessons` (use `game-balancer` for tasks 7)

Prompt per spec:
> Implement tasks 1 to N of the `<spec>` spec. Keep core pure and cover every listed correctness property with fast-check. Run tests after each task and only mark it done if they pass.

## 3. Agents and MCP
- Before each milestone: run `grave-keeper` on the diff and fix blockers.
- Playwright MCP: "Open the dev server at 360x640, play the first 20 seconds, screenshot the HUD and whisper, and report any overlap or contrast issue."
- Fetch MCP: "Fetch the Uganda Police road safety report page I give you and extract the exact figures and URL for lessons.ts." Use only sources you may cite.

## 4. Polish
> Run a design pass against haunted-design.md in Night and Dawn, then a performance pass with `?debug=1` on a mid-range phone; fix the top 3 issues.

## 5. Finish
> Finish the README, verify `.gitignore` does not ignore `.kiro`, and draft `docs/KIRO_USAGE.md` from `docs/KIRO_USAGE_LOG.md`.
