# Design: Ride Engine
Modules in `src/lib/core`:
- `rng.ts`: `mulberry32(seed)` returning `{ next(): number }`, serialisable state.
- `sim.ts`: `init(seed, level): State`, `step(state, input, dt): { state, events }`, fixed 1/60 s substeps.
- `spawn.ts`: `planSpawn(rng, distance, level): Spawn[]` (group, lane-safe).
- `collision.ts`: `sweptHit(prevZ, z, hitZ, objX, playerX, radius): boolean`.
- `zones.ts`: `zoneState(objects, level)`, `drainStep(timer, speed, inZone, dt, limit)`.
- `lives.ts`: `applyHit`, `applyHelmet`, `tickInvuln`.
State is plain JSON (serialisable, hashable).

## Correctness properties (fast-check)
- **P1 Bounds**: lives in [0, 9] after every step for any input sequence.
- **P2 Direction**: lives increase only on a helmet event and never above 9.
- **P3 Determinism**: same seed + inputs => identical final state hash and event list.
- **P4 Fair spawns**: every group returned by `planSpawn` leaves >= 1 free lane.
- **P5 Spawn gaps**: distance between consecutive groups is within [20, 38].
- **P6 Swept collision**: for relative speeds up to 45 u/s and dt up to 0.1 s, a path crossing the hit window with lateral overlap is always detected; no false hit when lateral gap > radius.
- **P7 Invulnerability**: two `hit` events are never < 1.4 s apart.
- **P8 Zone drain**: staying at or below limit + 1.5 never causes `zone_speeding`; staying above it loses exactly floor(t / 1.6) lives over t seconds (before the floor of 0).
- **P9 Terminal states**: after `win` or `over`, further steps change nothing except decaying speed.
- **P10 Speed bounds**: speed stays within [0, 30] and changes by at most a_max x dt per step.
- **P11 Lane clamp**: lane index always in {0, 1, 2}.
- **P12 Replay**: re-running a recorded input log from the seed reproduces the same outcome.
