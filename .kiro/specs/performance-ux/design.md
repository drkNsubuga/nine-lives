# Design: Performance and UX
- `perf/governor.ts` (pure): `nextQuality(state, frameMsWindow, now): { tier, scale }` with thresholds (e.g. p95 > 22 ms degrade, p95 < 14 ms for 6 s upgrade), cooldown 3 s, tier in {low, medium, high}, scale in [0.5, 1].
- `render/quality.ts`: applies tier (pixel ratio, AA, prop density multiplier, texture size, particles).
- `screens/Play.svelte`: dynamic `import()` of the game, progress via loader callbacks.
- `perf/debug.ts`: overlay reading `renderer.info`.
- Service worker via `vite-plugin-pwa` (precache `public/` and build output; no third-party hosts).
- Touch: pointer events, 64 px buttons, swipe threshold 24 px, `touch-action: none` on the canvas.

## Correctness properties (fast-check)
- **P1 Bounds**: tier always in the allowed set and scale in [0.5, 1] for any frame-time sequence.
- **P2 Hysteresis**: any two quality changes are >= 3 s apart.
- **P3 Convergence down**: sustained p95 > threshold reaches the lowest tier within N seconds.
- **P4 Convergence up**: sustained fast frames with headroom never skip more than one tier per change.
- **P5 Data-light**: with data-light on, the governor never returns a tier above low.
- **P6 Swipe**: `swipeDirection(dx, dy)` returns left/right only for |dx| >= threshold and |dx| > |dy|.
