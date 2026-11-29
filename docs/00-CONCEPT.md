# NINE LIVES: Night Boda — a haunted 3D boda safety game

**Hackathon:** Kiroween 2026 · **Category:** Costume Contest (the spooky UI carries information)
**Deadline:** Fri 4 Dec 2026, 2:00 pm PST = **Sat 5 Dec, 01:00 EAT**. Internal submit target: **Thu 3 Dec, 18:00 EAT**.

## 1. One-liner
Ride a boda through a haunted Kampala night with a passenger on the back. You have nine lives. Every hazard teaches a real safety lesson; every ghost marks a junction where you must slow down. Get them home.

## 2. Why a game (and why it replaces the sensor app)
No sensors, no permissions, no live tracking, no SMS costs. It runs in any modern phone browser from a link or QR code, and judges can play it in 30 seconds. The safety message lands through play instead of a warning screen.

## 3. The problem it speaks to
Figures from the Uganda Police Annual Crime Report 2025 as reported by Daily Monitor and New Vision (verify before publishing): 26,044 crashes and 5,383 deaths in 2025 (~15 a day); 2,525 motorcyclist and passenger deaths (~47%); speeding and careless overtaking cause over 40% of crashes. Boda bodas are livelihoods, so the aim is **safer boda**, not no boda.

## 4. Gameplay
- **Ride** a 3-lane road. Left/right to change lane, GO/SLOW for speed (8 / 20 / 30 units, shown as km/h x2).
- **Goal:** reach 1,500 m ("Delivered") with at least one life.
- **Lives:** nine lanterns. Potholes, overloaded bodas and wrong-way riders cost 1; crossing pedestrians cost 2. A helmet pickup gives +1.
- **Haunted junctions** (ghosts + teal strips + thicker fog): limit 30 km/h. Speed there and you lose a life every 1.6 s.
- **Fair by design:** every obstacle group leaves a free lane.
- **Levels:** Stage Night, Rainy Ridge (slippery handling), Dawn Highway (faster, more wrong-way and overloaded bodas). Stars by lives left.
- **Daily Haunt:** same seed for everyone each UTC day (leaderboard is a stretch).

| Hazard | Lesson shown |
|---|---|
| Pothole | Look ahead; potholes throw riders and passengers off |
| Overloaded boda | Never overload; never tailgate |
| Wrong-way boda | Keep a steady line; slow down |
| Crossing pedestrian | People cross where they shouldn't; slow near roadsides |
| Haunted junction | Slow before you can see the danger |
| Helmet | A helmet for the passenger too |

## 5. Spooky UI that carries information
Lanterns = lives. Ghosts + glow strips = speed-limit zone. Fog = reduced visibility, slow down. Whisper line = one lesson in <= 12 words. Ember vignette = damage. **Dawn** = reward on delivery. Memorial tone: no gore, no jokes, no victim-blaming; the end screens say "Real riders don't get nine lives."

## 5b. World and sound
A stylised Ugandan night street built from CC0 kits and our own props: boda stages, kiosks, rolex stands, mabati shops, matatus, banana plants, power lines, warm sodium lamps. Calm adaptive audio: procedural engine hum and chimes, ambience loops, layered music with plucked, adungu-inspired tones (to be checked with a Ugandan musician). Stack: Vite + Svelte 5 + three.js + Web Audio, built for speed on mid-range phones. See `docs/AUDIO_GUIDE.md` and the steering files.

## 6. Impact path
Share by QR at boda stages, SACCO meetings, schools and driving schools; a `/teach` page gives a 5-minute facilitator guide and discussion questions. Works offline-first on mid-range phones.

## 7. Scope
**MVP:** ride engine, 3D world, spooky UI, 3 levels with lessons, Daily Haunt seed, share card, teach page.
**Stretch:** Daily leaderboard (Supabase), Luganda voice whispers, sound design, GLB bike models.
**Out of scope:** multiplayer, accounts, realistic physics, sensors, native apps.

## 8. Judging criteria mapping (20% each)
| Criterion | Our answer |
|---|---|
| Potential impact | Road-safety education at scale, cheap to distribute, local relevance |
| Technological implementation | Pure deterministic core (12+ properties), seeded replays, headless bot balancing, specs/steering/hooks/agents/MCP all used |
| Design | Haunted design system, Night/Dawn, accessible, every spooky element informative |
| Innovation | Hazards as lessons; ghosts as speed zones; PBT-verified fairness |
| Presentation | 2:45 video of real gameplay, instantly playable URL |

## 9. Architecture
```
SvelteKit (static) ── GameCanvas.svelte ── render/ (three.js, reads state)
        │                                        ▲
   input/ (keyboard, touch, bot) ──> core/ sim.step(state,input,dt) ──> state + events
                                      (pure, seeded, deterministic)           │
   ui/ (HUD, whispers, overlays) <───────────── events ───────────────────────┘
optional: Supabase daily_scores (stretch)
```

## 10. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Trivialising road deaths | Memorial tone rules, grave-keeper agent review, no gore |
| Unverified stats | Only cited figures; sources recorded in `lessons.ts` |
| Mobile frame rate | Budgets, instancing, debug overlay, test on a real mid-range phone |
| Too hard or too easy | Headless bot balancing targets (cautious >= 80% wins, reckless <= 20%) |
| Kiro regional availability | Check kiro.dev for Uganda now (Rules §4) |

## 11. Eight-day plan (EAT)
| Day | Focus |
|---|---|
| Thu 26 Nov | Credits request, public repo + MIT, drop in `.kiro/`, scaffold |
| Fri 27 | `ride-engine` core + PBT |
| Sat 28 | `haunted-world` rendering |
| Sun 29 | `spooky-ui` + touch controls |
| Mon 30 | `levels-and-lessons`, balancing |
| Tue 1 Dec | Polish. **Credit deadline 12:00 PT = 23:00 EAT** |
| Wed 2 | Deploy, phone performance pass, README, write-up |
| Thu 3 | Video, blog, social post, **submit by 18:00** |
