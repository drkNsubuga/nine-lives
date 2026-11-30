# Review: fonts, sound, music, graphics, performance
Measured on 2026-11-29 on the dev machine. Browser FPS below comes from headless Chromium on a **software renderer** (SwiftShader), so it says nothing about phones. Real-phone numbers are still missing (`?debug=1`).

## Build budgets (`npm run build`)
| Budget | Limit | Now |
|---|---|---|
| Menu JS, first load (gzip) | 60 KB | 55.1 KB (plus 19.5 KB loaded on demand: About, School, voice preview, asset list) |
| Game chunk JS (gzip) | 350 KB | 205.0 KB |
| 3D models + textures | 12 MB | 7.25 MB of files (v3.3 adds 560 KB of Renderpeople walkers and about 400 KB of roadside PBR maps, HQ only). Light tier downloads 2.2 MB (35 GLB at 1.2 MB, 1K road tiles and normals at 1.0 MB); the HQ tier adds 2.8 MB of PBR vehicles and 1.1 MB of boda PBR maps |
| Audio | 1.5 MB | 1.19 MB: 7 CC0 samples, 23 ElevenLabs effects, 71 ElevenLabs narrator lines (734 KB) |
| Fonts | 300 KB | 130 KB (3 woff2) |

## Graphics
- Draw calls in the debug overlay (v3.1, medium tier): 91 (level 2 mud), 104 (level 2 wet start, rain and signs), 111 (level 1 junction with ghosts). Limit 150. Triangles 30k to 47k. Rain is 2 calls, signs 3, lamp pools and wet reflections 2. HQ tier with a parked HQ matatu and police car in view: 108 to 142 calls, 73k to 77k triangles; the PBR boda is 19 calls. Close to the limit, so HQ is only chosen on capable devices.
- Road is one ribbon mesh built once per level from the bend path (circular arcs), with surface colours per section, instanced dashes, and pothole and puddle decals.
- Kenney and nature props are merged into one instanced mesh per type. Vehicles are separate meshes (a Kenney van has 5 meshes), so each visible vehicle costs about 5 calls. Merging the vehicle bodies would save about 20 calls in dense traffic.
- Fixed in review: gltfpack stores quantized integers, and baking world matrices into them truncated the vertices. `mergeStatic` now converts to floats first (found from a screenshot where a giant purple prism filled the screen).
- v3.3, HQ tier with the roadside PBR sets: 111 draw calls on level 2 (13 instanced prop types on MeshStandardMaterial, same count as before since each type stays one instanced mesh).
- Pedestrians are textured adults (Gobkit CC0 on the light tier, Renderpeople scans on HQ). The Renderpeople figures are scans of real people with faces. Ghosts are translucent teal people.
- The boda is our own procedural model. No CC0 motorbike was found. Riders and criminals are silhouettes.

## Physics
- Surfaces set grip (tarmac 1.0, wet 0.62, murram 0.72, mud 0.36, gravel 0.55, broken tarmac 0.85), drag and top speed.
- A bend demands lateral grip `curve x speed^2`. Above `grip x 14` the rider is pushed to the outside and loses lane-keeping stiffness. Measured in a test: a fast bend in mud moves the bike more than 0.3 units outward; slowing removes it.
- Lane changes settle in about 0.15 s on tarmac and overshoot on mud.
- Balance (cautious bot, 40 seeds): level 1 100%, level 2 98%, level 3 85%. Reckless bot (40 seeds): level 1 33%, level 2 3%, level 3 0%.

## Sound
- Layers: CC0 engine loop (pitch follows speed), rain loop and random thunder on Rainy Ridge, ambience bed, highway sample for Doppler pass-bys, hit and gravel crunch one-shots. Everything else is synthesised: horns, skid, chimes, heartbeat, whisper, tyre noise per surface, pad and pluck music.
- With zero samples the game still plays (procedural fallback).
- Limits: nobody has listened to the mix on a phone speaker yet. Samples are OGG sources converted to MP3. The crickets loop was dropped (898 KB).
- Every cue has a caption.

## Fonts
- IM Fell English (regular, italic) for whispers and body display, Cinzel 600 for titles. Both SIL OFL, self-hosted, latin subset, `font-display: swap`.
- Body text stays on the system sans for speed and legibility.

## UI
- Tombstone-shaped level cards, gravestone end cards with a flickering candle, mist layers, a pointer ghost-light on desktop, fog-faded HUD, surface and slide badges, a short HUD glitch on damage (0.45 s, once), reduced-motion respected.

## Known gaps
- Real phone fps, battery and thermal behaviour.
- Ugandan reviewer feedback on visuals, signs, music and "Mpola".
- Safari is untested.
