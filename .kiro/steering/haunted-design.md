---
inclusion: fileMatch
fileMatchPattern: "**/*.{svelte,css}"
---
# Haunted design system (Costume Contest)
The haunting must **carry function**.

| Spooky element | Information it carries |
|---|---|
| Nine lanterns (HUD) | Lives left; a lost life dims over 600 ms |
| Ghosts at a junction | A speed-limit zone; teal glow strips mark its ends |
| Fog | Thickens inside a zone: slow down, see less |
| Whisper line | One short lesson, <= 12 words, italic teal, fades in 500 ms |
| Ember vignette | Damage taken (never flashing above 1 Hz) |
| Dawn | The reward state on delivery |

## Tokens (`tokens.css`, never hard-code hex in components)
`--ink` #0b0d14, `--ink2` #161a28, `--bone` #ece6d8, `--lantern` #ffb547, `--ghost` #7fe0d0, `--ember` #ff5a3c. Dawn palette for the win screen and the optional light theme.

## Rules
1. Calm, never frantic. No flashing above 1 Hz. Respect `prefers-reduced-motion`.
2. Touch targets >= 48 px (game pad buttons 64 px). Body text >= 16 px. AA contrast.
3. Display serif for titles, readable sans/serif for body, self-hosted with system fallbacks.
4. Memorial tone: counts and lessons only. No skulls, no blood, no mocking copy.
5. Sound: the player chooses "Start with sound" or "Start silent"; calm, no stings; visible toggle. See audio-guide.md.
6. Whispers in English; Luganda variants flagged for native-speaker review.
