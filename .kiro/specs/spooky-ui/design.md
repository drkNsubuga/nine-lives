# Design: Spooky UI
Components: `Hud`, `Lanterns`, `Whisper`, `ZoneBadge`, `Overlay` (menu/over/win), `TouchPad`, `ShareCard`, `ThemeToggle`, `SoundToggle`.
State bridge: a Svelte rune store `game.svelte.ts` mirrors `{ lives, speed, distance, zone, whisper, phase }` from the sim each frame (throttled to 30 Hz for DOM updates).
Share card: draw to an offscreen canvas (1080x1080), `toBlob`, then Web Share API with download fallback.
Tokens in `design/tokens.css`; follow `haunted-design.md`.

## Properties / checks
- **P1 Whisper length**: every string in `lessons.ts` and `whispers.*.ts` has <= 12 words (property over all entries).
- **P2 Whisper coverage**: every engine event kind maps to at least one whisper.
- **P3 Lantern count**: `litLanterns(lives)` equals lives for all 0..9 and clamps outside.
- **P4 km/h conversion**: displayed km/h = round(2 x speed) for any speed in [0, 30].
- Manual: contrast checks, reduced-motion, 360 px width, keyboard-only play.
