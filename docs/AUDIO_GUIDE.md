# Audio guide: music and sound effects for Nine Lives

Goal: a calm, warm, slightly haunted night. Audio supports the memorial tone: no screams, no stings, nothing that mocks loss. Sound never carries information alone; every cue has a visual twin.

## 1. Where to get legal audio
Your repo is public and open source, so every committed file must be redistributable. Prefer CC0 or your own recordings.

| Source | License | Good for | Notes |
|---|---|---|---|
| **Kenney audio packs** (kenney.nl) | CC0 for all packs | UI ticks, impacts, foley, Music Jingles | Each download includes a `license.txt` (keep a copy) |
| **OpenGameArt** (opengameart.org) | Per item: CC0, CC-BY, OGA-BY or GPL | Ambience, loops, music | Filter by CC0; avoid GPL; note CC-BY credits |
| **Freesound** (freesound.org) | Per sound: CC0, CC-BY or CC-BY-NC | Field recordings: rain, insects, night ambience | Use the CC0 filter; **never CC-BY-NC**; CC-BY needs credit |
| **itch.io asset packs** | Set by each creator | Themed packs | Confirm the license on the individual page |
| **Pixabay, Mixkit** | Their own licenses (not CC0) | Quick demos | Read the terms; avoid committing these files to a public repo |
| **Your own recordings** | You own them | The most authentic option | See section 4 |
**Never use** copyrighted songs, CC-BY-NC, GPL audio, or anything "free to download" with no license. The Kiroween rules also bar copyrighted music in the demo video, so the video should use the same licensed audio as the game.

## 2. Sound effects: recipes (procedural, 0 KB)
Build these with Web Audio oscillators, filtered noise and envelopes in `src/lib/audio/synth.ts`.
| Event | Recipe | Notes |
|---|---|---|
| Engine hum | Two detuned saw/square oscillators through a low-pass; frequency ~ 55-140 Hz rising with speed; gain follows speed; light tremolo | Keep it soft; this plays constantly |
| Ambience | Filtered pink/brown noise (wind) + sparse random high chirps (insects) | Or a CC0/own loop |
| Lane swish | Band-passed noise sweep, 120 ms | |
| Life lost | Sine bell: 2-3 partials, descending 5th, long soft decay | Gentle, not alarming |
| Hit | Low sine thud 70 Hz + noise burst through low-pass, 150 ms | No metallic crash |
| Pothole | Short low thump + rattle (noise with fast band-pass wobble) | |
| Helmet | Two-note rising chime (major 3rd), triangle wave | |
| Zone warning | Slow swell of detuned low drones + airy noise, 2 s | |
| Zone speeding | Slow heartbeat: two low pulses every 0.9 s | |
| Whisper | Breath: band-passed noise swell (1-4 kHz), 600-900 ms | Duck music 6 dB |
| Game over | Muffled low tone, slow fade; no scream | Teach, do not shame |
| Win | Warm pad chord (open fifths) rising + bird samples (CC0) | Dawn |

## 3. Music direction
- **Mood:** nocturnal, warm, a little haunted. Slow (70-80 BPM), spacious, lots of silence. Think lantern light, not horror.
- **Layers (adaptive):** (1) pad/drone bed, (2) sparse plucked melody, (3) soft pulse. States: calm (1+2), zone (1 + low swell, melody thins), danger when lives <= 3 (adds pulse), dawn (pad brightens, melody returns).
- **Ugandan flavour, done respectfully:** plucked and keyed tones in the spirit of the **adungu** (arched harp), **endongo** (bowl lyre), **amadinda** (log xylophone) and **akogo**/lamellophone (thumb piano), with soft drum accents. These names and playing styles are from my general knowledge; **check them with a Ugandan musician** before claiming any of it in your write-up. Avoid generic "jungle" tropes. Use sparse, tuned plucks with long reverb for the haunting feel.
- **Best option:** ask a Ugandan musician or friend to record 20-30 s of a plucked instrument or voice hum and license it to you in writing (CC0 or CC-BY). It elevates authenticity and is licence-clean.
- **Fallback:** a procedural pad (detuned triangle oscillators through a slow filter) plus synthesised pluck notes on a pentatonic scale; zero KB.
- **Loops:** 16-32 s, seamless (crossfade the loop point), mono or stereo at 64-96 kbps.

## 4. Field recording kit (free, authentic)
1. Record with a phone in a quiet moment: night insects, rain on a mabati roof, distant town murmur, a boda idling or passing. 30-60 s each.
2. **Privacy and respect:** no identifiable conversations, no faces, no recording people without their agreement. Stay safe near traffic.
3. Edit in **Audacity** (open source): trim, noise-reduce lightly, high-pass at ~80 Hz, normalise to peak about -3 dB, make loops seamless with a crossfade.
4. Export mono MP3 or AAC (m4a) at 64-96 kbps. MP3/AAC are the safe choice for Safari; test Ogg/Opus on Safari before using it.
5. Add each file to `CREDITS.md` as "own recording, CC0 (or your chosen license)".

## 5. Mix and implementation
- Buses: `music`, `sfx`, `ambience` -> `master` -> limiter (`DynamicsCompressor`, ceiling about -3 dBFS). Starting gains: music 0.35, sfx 0.8, ambience 0.4. Tune on a **phone speaker and cheap earphones**, not studio headphones.
- Phone speakers barely reproduce bass; keep important content between ~150 Hz and 6 kHz.
- Duck music 6 dB under whispers; ramp gains (`setTargetAtTime`) to avoid clicks.
- Browsers block audio until a user gesture: create/resume the `AudioContext` on the Start button. iOS may stay silent with the ring/silent switch on; show a small hint if no audio plays.
- Pause audio when the tab is hidden; respect Data-light mode (no music).
- Keep total samples <= 600 KB; load them after the first frame; the game must work with zero samples.

## 6. Credits template (`CREDITS.md`)
| Asset | Author | License | URL | Used for |
|---|---|---|---|---|
| (example) Kenney Interface Sounds | Kenney | CC0 | https://kenney.nl | UI ticks |
| (example) Night ambience | Your name | CC0 | n/a | Ambience loop |

## 7. Pre-release checklist
- [ ] No copyrighted music, NC or GPL audio anywhere (repo, game, video)
- [ ] `CREDITS.md` and the About screen list every third-party file
- [ ] Mute button visible; start choice works; no audio before a user gesture
- [ ] Limiter active; no clipping at max volume on a phone
- [ ] Whisper captions visible with sound off
- [ ] A Ugandan reviewer has listened and given feedback
