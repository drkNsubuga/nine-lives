# Design: Levels and Lessons
- `core/levels.ts`: `Level` type `{ id, length, zones[], spawnWeights, handling, cruise }`, three definitions, `starsFor(lives)`, `dailySeed(date)`.
- `content/lessons.ts`: `{ hazard, whisper, endText, source: { name, url, retrieved } }` per hazard.
- `progress.ts`: `load()`, `save()`, tolerant of corrupt JSON, versioned schema.
- Screens (hash routes): `#/play?level=1`, `#/daily`, `#/teach`.
- Stretch: Supabase table `daily_scores(date, nickname, lives, created_at)` with RLS insert-only plus a view for the top 20; rate limit by device hash.

## Correctness properties (fast-check)
- **P1 Stars**: `starsFor` is monotone non-decreasing in lives and returns 0 for lives = 0 and 3 for lives >= 8.
- **P2 Daily seed**: same UTC date => same seed; different dates => different seed (over 3 years of dates).
- **P3 Progress round-trip**: `load(save(p))` equals `p`; any corrupt string loads the default progress without throwing.
- **P4 Level validity**: for every level, zone positions are inside the length, zones do not overlap, and spawn weights are non-negative and sum > 0.
- **P5 Winnable**: for each level, a simple `cautious` bot wins on >= 80% of 200 seeds (balance test run by the sim script).
