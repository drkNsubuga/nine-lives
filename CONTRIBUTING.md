# Contributing

## Branches
`main` is always deployable. Work on `feat/<spec>-<topic>`, `fix/<topic>` or `chore/<topic>`, then open a PR. Squash-merge.

## Commits (Conventional Commits)
`type(scope): summary`. Types: `feat fix docs style refactor perf test build ci chore`.
Scopes: `core world render perf audio input ui content deps`.

## Before a PR
```
npm run lint && npm run check && npm run test && npm run build
```
Core code (`src/lib/core`) stays pure: no `three`, DOM, `Math.random` or `Date.now`.
New assets: CC0, own work or CC-BY only, listed in `CREDITS.md`.

## Suggested branch protection on `main`
Require the `verify` check, require a PR, linear history.
