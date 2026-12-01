# Changelog
Conventional Commits style. Newest first. The `Keep submission docs current` hook appends entries after each spec task.

## Unreleased (v3.6): real skies, real sounds
- feat(audio): ElevenLabs recordings play first for every sound; CC0 recordings next; the synthesiser only as the last fallback. 22 new sound prompts (engine, rain, night, thunder, heartbeat, whispers, ghost wail and shriek, crash, horn, pass-by, barrier and more) in `npm run gen:sfx`.
- feat(render): photographed skies from Poly Haven (CC0): a starry bushveld night with the Milky Way and a partly cloudy day; a real moon (Solar System Scope, CC-BY 4.0) with a halo.
- feat(render): rolling ground mist, will-o'-the-wisps at black spots and fireflies at the verges, plus soft dust, spray and rain splashes, all from the CC0 Kenney Particle Pack drawn with three.js points (three extra draw calls, about 10 KB of sprites, no particle library).
- feat(settings): Time of day: Night (haunted, default) or Day, with a sun.
- feat(haunt): ghosts are human figures (translucent, faceless); on capable devices the 3D ghosts are the scanned Renderpeople people.
- fix(voice): the black-spot lines no longer blame the dead ("going that fast"); they point at the rider's speed.
- fix(ui): the no-sound notice is a small "Tap for sound" chip, only when the browser blocked audio.
- chore(repo): drafts, prompts and submission notes are kept locally and ignored.
- feat(haunt): dread, one 0..1 number for how close the ride is to death right now (core/dread.ts, pure and tested): time to contact with whatever is in the rider's path, speed over a zone limit or the safe speed of the bend ahead, a red light or a hump ahead, the wrong side of the road, a black spot, few lanterns left. Every scare comes from it, so every scare is a real danger the rider can end by riding safely.
- feat(haunt): what dread does: fog creeps in from the edges and turns ghost-teal, colour drains from the night, a heartbeat quickens (about 60 to 140 a minute) with a dark crimson edge pulsing in time, pale faceless hands reach in from both sides, and close to death the whispers start. A carved line names the danger and the fix ("Too fast for the bend / Brake before it, not in it"; "Wrong side of the road / Keep left"). Calm riding clears it.
- feat(haunt): the black-spot moment: at each haunted junction a ghost walks into the headlight. Ride in under the limit and it bows and steps aside ("They let you pass"); ride in fast and it rushes you with a scream ("They died here").
- feat(ui): haunted dashboard: a brass speed dial with the zone limit marked on the rim, lanterns that flicker harder with dread and let go a curl of smoke when one goes out, a candle that burns down as the fuel gauge, antique brass mirrors where a faceless shape rides with any vehicle closing fast.
- feat(ui): the results screen is a headstone: weathered granite, engraved lettering, an epitaph, candles, mistakes cut into the stone, evidence frames as old photographs; on a lost ride the rider's ghost rises beside it.
- feat(ui): mist drifts across on every screen change; menu screens sit in a carved, brass-edged frame; titles flicker like lamplight; captions write themselves in like ink. Reduced motion turns the movement off.
- perf(ui): the settings dialog loads on first open (first-load menu 57 KB gzip).
- fix(traffic): nothing hits the rider from behind in the rider's own two lanes. A faster vehicle sounds its horn, follows at the rider's pace, pulls out into the other forward lane and passes. Only a rider in the oncoming lanes can be hit from behind, and only after the horn. Taxi hits in the balance runs fell from about 30 per road to 2 to 16.
- feat(ui): results screen: big score, lanterns left, Earned / Penalties / Net chips, compact cost rows (sign, cost, evidence frame), and the lesson now follows the costliest mistake. Buttons sit on one row on phones; short landscape screens show the summary beside the report. Fixed a report that was clipped instead of turning pages.
- fix(ui): every screen fits the screen without scrolling, on phones in both orientations, tablets and desktops. Long content (garage, leaderboard, credits, settings, the ride report) turns pages with arrows, dots, a swipe or PageUp/PageDown. Type scales with the screen (14 to 17 px). Settings are grouped in tabs. Checked at 8 screen sizes on 10 screens by a script.
- feat(world): a four-lane road. Lanes 1 and 2 (left) carry the rider's direction, lanes 3 and 4 carry oncoming traffic; a double centre line divides them. Riding in either right-hand lane breaks the wrong-way rule after 4 s. Taxis and police stay on the rider's side; traffic queues fill the kerb lane and leave the overtaking lane open.
- feat(core): police checkpoints close the road with a red and white boom. Stop near it and wait 5 s while the papers are checked, then it lifts. Traffic in both directions waits at it too. Riding into it fast breaks the checkpoint rule and throws the rider off; it cannot be ridden through.
- feat(world): speed humps before crossings, schools, signals, fuel stations and checkpoints, each with a road-hump sign. Over one above about 30 km/h the bike is jolted; above about 43 km/h a lantern goes out and it costs 60 points. New quiz question and lesson.
- fix(audio): an animal calls only when it is the nearest one walking onto the road just ahead, so the call always matches the animal in the headlight (before, a small dog off to the side could bark while a cow crossed in front). The model and the call share one list.
- fix(render): the first frame could get a negative time step, which threw the chase camera to the wrong side of the road at the start of a ride.
- feat(voice): ElevenLabs recordings for the v3.3 lines.
## v3.3
- feat(core): every rule broken and every crash costs points (crash 150, hit 60, red light 100, checkpoint 120, left overtake 60, speeding 80, school zone 120, zebra 100, robbed 100, wrong way 120; no permit 150, no insurance 100; an insured crash costs half). Ride points never drop below 0. Each one is logged with its time and an evidence frame.
- feat(core): riding in the oncoming lane (lane 2) does not end the ride: after 4 s it breaks a rule and more oncoming traffic spawns.
- feat(traffic): a vehicle closing from behind always sounds its horn at least 0.8 s before it can reach you. Random traffic jams with brake lights. Fuel and battery swap stations: stop for 10 s to refill.
- feat(garage): buy a riding permit (350, lasts) and insurance (120, one ride). Snatchers can steal the permit, power bank or headlight; stolen items leave your kit until you buy them again.
- feat(ui): the result screen shows earned, penalties and net points, and lists every rule broken with its road-sign icon, cost, source and evidence frame (tap to zoom). The narrator names the costliest mistake.
- feat(school): fewer than 100 points or more than 5 rules broken in a ride sends you to a short rules quiz (2 of 3 to pass, +50 points per right answer), then a speed-capped learner ride on First Light with spoken reminders.
- feat(ui): side mirrors show every vehicle behind (side by lane, size by gap), mark honking and closing vehicles, and oncoming tail lights.
- feat(ghosts): ghosts howl as you approach a black spot (90 m and 35 m); the narrator warns that people have died there.
- feat(world): crossing pedestrians are textured 3D adults walking (Gobkit, CC0); capable devices get scanned Renderpeople figures (CC-BY 4.0). No children.
- feat(render): HQ tier roadside: houses, shops, kiosks, stalls, poles and plants wear CC0 ambientCG PBR sets (plaster, corrugated steel, planks, bark, foliage) through box-projected UVs, with each model's own colours baked in. About 400 KB. The light tier keeps flat Lambert. Poly Haven vegetation was checked and rejected (most plants and trees are 300k to 7M polygons).
## v3.2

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
