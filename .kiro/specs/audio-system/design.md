# Design: Audio System
- `audio/engine.ts`: context, buses (`music`, `sfx`, `ambience` -> `master` -> `DynamicsCompressor` limiter), unlock, suspend/resume, volumes, mute.
- `audio/synth.ts`: voice builders using oscillators, filtered noise and envelopes (engine, bell, chime, thud, swell, breath, tick). One-shot functions return nothing and clean up nodes on end.
- `audio/director.ts` (pure mapping): `cueFor(event)`, `engineParams(speed)`, `musicLayers(state)`, `duck(level, whisperActive)`.
- `audio/mixer.ts`: applies layer gains with linear ramps (`setTargetAtTime`).
- `audio/assets.ts`: manifest + lazy loader with `fetch` + `decodeAudioData`; failures are silent.
Music direction and recipes: `docs/AUDIO_GUIDE.md`.

## Correctness properties (fast-check)
- **P1 Engine pitch**: `engineParams(speed).freq` is monotone non-decreasing in speed and within [fMin, fMax]; gain within [0, 1].
- **P2 Gain bounds**: every computed bus/layer gain is in [0, 1].
- **P3 Event coverage**: every simulation event kind maps to at least one cue; unknown kinds map to none and never throw.
- **P4 Layers**: layer gains for any state sum to <= 1; ramping from state A to B changes each gain by at most delta per tick (no jumps).
- **P5 Ducking**: `duck(level, true) < level` and `duck(duck(level,true), false)` restores the original level.
- **P6 Manifest**: licenses allowed; total bytes <= 600 KB.
- **P7 Mute**: with mute on, effective output gain is 0 for any state.
