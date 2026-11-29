# Requirements: Audio System

### R1 Engine and consent
1. THE SYSTEM SHALL create the `AudioContext` only after a user gesture.
2. THE SYSTEM SHALL offer "Start with sound" and "Start silent" on the start screen and remember the choice.
3. THE SYSTEM SHALL provide master, music, sfx and ambience volumes and an always-visible mute button.
4. WHEN the tab is hidden, THE SYSTEM SHALL suspend audio and resume on return.
### R2 SFX (event -> sound)
| Event | Sound | Source |
|---|---|---|
| ride loop | engine hum, pitch and gain follow speed | procedural |
| ambience | night insects, distant town murmur (no clear speech), wind; rain on mabati in Rainy Ridge | sample loops (CC0/own) |
| lane change | soft swish | procedural |
| life lost | soft descending bell | procedural |
| hit | dull thud + light rattle | procedural |
| pothole | clunk | procedural |
| helmet | bright two-note chime | procedural |
| zone_warning | low ghostly swell | procedural |
| zone_speeding | slow heartbeat tick | procedural |
| whisper | breathy filtered-noise swell | procedural |
| over | muffled low tone, fade (no scream) | procedural |
| win | warm dawn pad + birds | procedural + sample |
| UI click | tiny tick | procedural |
### R3 Adaptive music
1. THE SYSTEM SHALL play layered music (pad/drone, plucked melody, soft pulse) driven by state: calm, zone, danger (lives <= 3), dawn.
2. THE SYSTEM SHALL crossfade layers over 1.5 s without clicks and loop seamlessly.
3. THE SYSTEM SHALL duck music by 6 dB under whispers and restore afterwards.
### R4 Safety and accessibility
1. THE SYSTEM SHALL route all audio through a limiter with ceiling about -3 dBFS and never exceed it.
2. No screams, stings or gore sounds. Every cue SHALL have a visual equivalent.
3. THE SYSTEM SHALL work without any samples (procedural only) if loading fails or data-saver is on.
### R5 Budget and licensing
1. Samples SHALL total <= 600 KB, lazy-loaded after the first frame, MP3 or AAC.
2. Every file SHALL be in `audio/assets.ts` and `CREDITS.md` with license; forbidden: CC-BY-NC, GPL, copyrighted songs.
