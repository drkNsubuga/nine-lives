# Changelog
Conventional Commits style. Newest first. The `Keep submission docs current` hook appends entries after each spec task.

## Unreleased (v3.2)

- fix(assets): the tiled road and ground textures (and their normal maps) were requested with an empty URL since v3 and never loaded; they load now, so the road really is textured.
- feat(render): asset tiers. Devices with at least 6 GB memory (4 GB with Quality set to High), a 4096 px GPU texture limit and no data saver get the HQ set; others keep the low-poly set. Data-light mode and Low quality always use the light set.
- feat(assets): HQ set: detailed PBR matatu (Shvan '92 van, recoloured white) and police car (Fairheaven LT '80) by Daniel Zhabotinsky (CC-BY 4.0, textures resized to 1K WebP, about 1.3 to 1.6 MB each), and physically based materials on the player's boda from CC0 ambientCG sets (painted metal, chrome, rubber, leather; 1K colour and normal, 512 px roughness). A coach bus model was rejected because its livery names a real company.
- feat(ui): lessons are a swipeable carousel (scroll-snap, arrows, dots, keyboard) with an own-work illustration per lesson; the page loads on demand.
- feat(voice): 71 pre-recorded ElevenLabs narrator lines (734 KB).

## v3.1

- fix(audio): sound effects credited to ElevenLabs (free plan, attribution) on the About screen, README and Devpost text; no idle hums: the synth engine hum only covers until the recorded loop loads, the menu lantern hum is gone, everything is suspended on pause and the world goes quiet when a ride ends.
- feat(voice): the narrator stays in sync with the screen. Captions appear when a line actually starts; queued lines expire (danger 0.9 s, rules 1.5 s, tips 3 s); lines about a situation that ended (snatcher fled, ambush escaped) are cut. `npm run gen:voice` pre-records all 50+ lines with ElevenLabs text-to-speech; the browser voice is the fallback.
- feat(ride): the bike steers. Lateral speed is limited by forward speed (about 19 degrees of heading), so a lane change takes about a second at 54 km/h; the bike points where it is going and the camera swings with the turn.
- feat(ride): crashes into vehicles, animals and barriers throw the rider off: the bike cartwheels and lands on its side, the riders are thrown ahead, a short slow motion, a hard camera jolt, impact, scrape and heartbeat. The ride restarts from a standstill.
- feat(render): wet tarmac, mud and puddles reflect a night environment (lamps on the horizon); 1K normal-mapped CC0 road surfaces; glistening ruts on mud; long lamp reflections on wet roads; heavy rain streaks that slant with speed, splashes, lightning before thunder, water drops on the visor; a light colour grade on medium and high.
- feat(world): Ugandan-style road signs (Traffic Signs Manual follows UK and Vienna Convention shapes): bends and hairpins, slippery road, loose gravel, uneven road, steep hills, crossings, children, crossroads, signals, police, STOP, GIVE WAY, speed limits, filling station, animals. The narrator names each kind the first time you reach one. Hairpin bends and steeper grades on Nine Lanterns and Long Road Home; taller hills.
- feat(ghosts): three different CC0 people (Gobkit) as translucent rim-lit ghosts that drift toward the road and thin out when you get close.
- fix(core): parked vehicles (police checkpoint) are never pushed by oncoming traffic.
- chore: budgets now measure the first-load menu separately from on-demand chunks; models and textures budget raised to 12 MB (approved).

## v3

- RIDE on the menu now starts a ride at once on the last road and bike; a link under it opens road, bike and kit choice.
- Menu ambience no longer has crickets.
- Volume sliders play a bell whose pitch and loudness follow the level; the voice slider speaks a sample.
- New brake-to-stop: Shift, X or B, or hold S/Down for 0.6 s. The bike now reaches a full standstill.
- Keyboard shortcuts (P/Esc pause, M mute, V voice, R restart, Enter, comma/period volume) listed in Settings.
- Traffic never collides with traffic: followers hold a gap, taxis pull out to overtake, wrong-way vehicles dodge or stop, spawns and lane changes are refused when they would overlap (property-tested).
- Instanced lamp light pools on medium/high; mirror tip in the tutorial; CI end-to-end smoke test (`npm run e2e`); `scripts/fetch-sketchfab.mjs` for a licensed bike model (needs your token).
- Player boda is now a CC-BY Sketchfab model (LowPoly-Bike by hamzasaghir098), with spinning wheels and a steering fork; the procedural boda stays as fallback. scripts/pack-sketchfab.mjs packs it with gltfpack (54 KB).
- ElevenLabs-generated UI, vehicle, snatcher, ghost and animal sounds (23 files, provenance in CREDITS.md).
- CC0 road and ground textures, optional backdrop layers, per-actor positional sound, ElevenLabs generator script.

## 2026-11-29 (v2)
- feat(core): petrol, electric and hybrid bikes with different low-energy behaviour; fuel and charging stations that double as safe zones; road grade; highway criminals (snatcher, fake roadblock, decoy) with remedies (flash, SOS, safe zones, ride on); scoring.
- feat(data): points, safety shop, per-device leaderboard (all, per road, daily), tolerant settings and progress parsing.
- feat(ui): new menu, ride setup, garage, leaderboard, full settings dialog, fuel and battery gauges, rear-view mirrors, FLASH and SOS buttons.
- feat(audio): browser voice guidance with a pure priority queue, custom background music, bike-type engine sounds and low-energy cues.
- feat(render): steering front wheel and body lean, hills, terraces, escarpments, valley with river and bridge, sky dome with clouds, lamp halos, headlight cone, baked vertex AO, tone mapping.
- docs: Devpost text, demo script, blog and social drafts, architecture, ethics, auto-generated stats.
- chore(hooks): five hooks that keep credits and docs current.

## 2026-11-29 (v1.5)
- feat(assets): CC0 model pack (31 models, 818 KB), CC0 audio (7 files, 184 KB), OFL fonts, manifest and licence guard.
- feat(core): road surfaces, grip, bends; 7 new hazard kinds; traffic rules; bots.
- feat(render): vehicles, animals, people and ghosts on curved roads.

## 2026-11-29 (v1)
- Scaffold, CI, ride engine with properties, procedural world, audio, UI.
