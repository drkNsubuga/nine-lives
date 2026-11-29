---
inclusion: fileMatch
fileMatchPattern: "{src/lib/audio/**/*,src/lib/ui/**/*,public/audio/**/*,docs/AUDIO_GUIDE.md}"
---
# Audio rules (full guide: `docs/AUDIO_GUIDE.md`)
1. **Web Audio API only**, no audio library. One `AudioContext`, created and resumed on a user gesture.
2. Start screen offers **"Start with sound" / "Start silent"**; remember the choice; a mute button is always visible. Respect data-saver mode (no music).
3. **Buses**: master -> limiter (ceiling about -3 dBFS) with `music`, `sfx`, `ambience` buses. Starting gains: music 0.35, sfx 0.8, ambience 0.4; tune on a phone speaker.
4. **Procedural first**: engine hum, wind, whisper breath, chimes, thuds are synthesised (0 KB). Samples only for ambience loops, music stems and a few foley hits, <= 600 KB total, MP3 or AAC (m4a) for Safari safety.
5. **Calm and safe**: no screams, no jump-scare stings, no sudden peaks, no sound that implies gore. Every audio cue has a visual equivalent; sound is never the only carrier of information.
6. **Adaptive music**: layers (pad/drone, plucked melody, soft pulse) driven by state: calm, zone, danger, dawn. Crossfade 1.5 s, duck music 6 dB under whispers.
7. **Licences**: CC0 or own recordings preferred (repo is public and open source). CC-BY only with credit. Never CC-BY-NC, GPL, or copyrighted songs. Record each file in `CREDITS.md` and `src/lib/audio/assets.ts`.
