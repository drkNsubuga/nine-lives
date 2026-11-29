# Kiro prompt: Nine Lives on a real 3D map (Google Photorealistic 3D Tiles)

Paste everything under "PROMPT" into Kiro (IDE chat). Before you do:
1. Check Kampala coverage at https://developers.google.com/maps/documentation/javascript/3d/coverage (use the search box). 3D terrain is worldwide; 3D surface (buildings, trees) is not.
2. Create a Google Cloud project, enable **Map Tiles API**, create an API key restricted by HTTP referrer, set quota cap and budget alert. Billing account setup can take time: start now.
3. Keep `.kiro/steering/google-maps-compliance.md` in the repo. It loads automatically.

**Timeline reality (today Sun 29 Nov; credits due Tue 1 Dec 23:00 EAT; submit Thu 3 Dec 18:00 EAT):**
Sun 29: spike + decision gate. Mon 30 noon: gate. Mon-Tue: route, mapping, night look. Wed 2: compliance, deploy, phone test. Thu 3: video + submit.
If the spike fails by **Mon 30 Nov 12:00 EAT**, ship the existing procedural-world game (reference/prototype.html + the four specs) and mention the map spike honestly in the Kiro write-up.

---

## PROMPT

You are helping me build **Nine Lives: Night Boda** for the Kiroween 2026 hackathon (Costume Contest category). I already have steering files, four specs (`ride-engine`, `haunted-world`, `spooky-ui`, `levels-and-lessons`), hooks, agents and `reference/prototype.html`. Read ALL steering files first, especially `google-maps-compliance.md`. Follow spec-driven development: create new specs through the Kiro spec workflow (requirements in EARS, design with correctness properties, tasks), do not skip straight to code.

### Goal
Make the game run **on a real 3D map of Kampala**: the player rides a boda along real streets, rendered over Google Photorealistic 3D Tiles, at night, with a spooky UI. It must be **realistic-looking, light and fast** and playable from a URL on a mid-range Android phone.

### Engine decision (record it in `.kiro/steering/tech.md` and in the Kiro write-up)
Use **three.js + `3d-tiles-renderer` (NASA-AMMOS)** as the engine. Rationale to confirm in the spike:
- Lightest practical web path: tree-shakeable, no editor, no large runtime, fast start on 3G/4G, already used by my prototype and my pure `core/` simulation.
- Google 3D Tiles are standard OGC 3D Tiles (glTF/Draco), so any 3D Tiles renderer works; Google documents CesiumJS, Cesium for Unity/Unreal and deck.gl officially.
- Rejected: **Unity WebGL** (large builds and slow load; I could not confirm web support for Cesium for Unity), **PlayCanvas** (light engine, but I found no confirmed 3D Tiles loader; would mean writing a renderer, which Google allows only with strict attribution handling), **CesiumJS** (officially supported but a heavy globe engine; keep only as a fallback if three.js integration fails the spike).
Verify the exact `3d-tiles-renderer` APIs from its current docs (Google tiles plugin, attribution, DRACO loader, ellipsoid/ENU frame helpers). Do not guess APIs.

### Architecture (keep my pure core)
- `core/` stays pure and unchanged: it simulates the ride in **route coordinates** `(s, lane)` where `s` = metres along the route and `lane` in {0,1,2}. No `three`, no DOM, no Math.random, no Date.now.
- New `src/lib/geo/`: converts `(s, lane, height)` into world transforms using a route spline built from **OpenStreetMap-derived waypoints** (lat/lng) and **hand-authored altitudes**. Pure functions where possible.
- New `src/lib/render/tiles.ts`: loads Google tiles via `3d-tiles-renderer`, aggregates `asset.copyright` attribution, handles session refresh, exposes quality tiers.
- Renderer places our own road ribbon, hazards, ghosts, lamps and bike on the route in the tile's georeferenced frame (ENU at the route origin). Gameplay never queries tile geometry.

### Hard rules (from compliance steering; do not break)
1. No extraction or derivation from tiles: no raycasts against tile meshes, no height sampling from tiles, no road tracing, no screenshots as data. Altitudes come from a one-off **authoring tool** (`/author?debug=1`) where I move a marker with keys until the road ribbon sits on the visible surface, then save to `src/lib/content/routes/*.json`.
2. No caching or prefetching of tiles; the service worker must exclude `tile.googleapis.com`. Honour Cache-Control/ETag.
3. Google logo bottom-left and aggregated attribution bottom-right, always visible, never covered by HUD, whispers, touch pad or overlays. Add a Playwright check at 360x640 and 1280x720.
4. `/terms` and `/privacy` pages that mention Google Maps APIs and the Google Privacy Policy.
5. Haunted junctions are labelled "illustrative" unless backed by a cited source.
6. API key from env (`PUBLIC_GOOGLE_MAPS_KEY`), referrer-restricted, never committed; if missing, show a friendly screen and run the procedural fallback world.

### Create these specs (use Kiro's spec workflow; each with properties where applicable)
1. **`map-tiles`**: load and stream Google tiles, session refresh, attribution aggregation (sorted by frequency, `;`-separated), logo placement, error and quota handling (429/403 -> friendly message + fallback), quality tiers, fog to hide LOD pop-in, pause when hidden, no caching.
   Properties: attribution aggregator output is sorted by count desc, unique, semicolon-joined, stable for equal counts; session refresh scheduler never lets the session exceed its lifetime; the service-worker route filter never caches tile hosts.
2. **`route-geo`**: route authoring and mapping. A route is waypoints (lat, lng) from OSM + authored altitudes; build a smooth spline (Catmull-Rom or similar) with arc-length parameterisation; `(s, lane, h)` -> position, heading, up; lane offsets perpendicular to the heading; junction zones expressed as `s` ranges.
   Properties: `s` -> position is continuous and monotone in arc length (distance between positions at s and s+d is within tolerance of d); inverse (`project` position -> s) round-trips within 0.5 m; lane offset is constant-distance from the centreline on straights; heading is continuous (no jumps > threshold per metre) after smoothing; total length equals sum of segment lengths within tolerance; zone ranges lie inside [0, length] and do not overlap.
3. **`night-look`**: make a daytime photo mesh read as a spooky night: darkening/colour-grade pass on the tiles' materials (visual tint only), exponential fog, own emissive street lamps along the road, bike headlight, lantern glow, subtle rain particles on the Rainy level, dawn transition on win. PBR bike model (procedural or CC0 glTF under 1.5 MB with licence credit). Budgets: <= 150 draw calls for our objects, total JS <= 600 KB gzip excluding tiles and decoder, first interactive < 6 s on 4G, 60 fps on mid-range Android with the "medium" tier and >= 30 fps on "low". Provide `?q=low|medium|high` and auto-select by a short benchmark.
4. **`map-levels`**: Replace abstract levels with 3 real Kampala routes (authored from OSM, each 1.5-2.5 km): e.g. Stage Night (short, gentle), Rainy Ridge (hilly), Dawn Highway (fast). Lessons and hazards stay as in `levels-and-lessons`. Show route name and a small illustrative-map card; no real crash claims without cited data.
5. **`map-compliance`**: tasks that verify attribution visibility, terms/privacy pages, key restriction checklist, no-cache service worker, video capture checklist (<= 30 s of Google footage, labelled "for promotional purposes only").

### Fallback (build in parallel as a safety net, small)
`WorldProvider` interface with two implementations: `TilesWorld` (Google tiles) and `ProceduralWorld` (my existing procedural city; optionally OSM building footprints extruded, with OSM ODbL attribution). The game picks `TilesWorld` only if the key works and coverage loads; otherwise it silently falls back and shows a small "Map view unavailable" note. This guarantees judges always get a playable game.

### Definition of done
- `npm run test` passes, including the new properties; `npm run check` and `npm run build` pass.
- A deployed URL plays end to end on a phone: Kampala route, night look, attribution visible, no console errors, graceful offline/blocked-tiles fallback.
- `docs/KIRO_USAGE_LOG.md` has entries for the spike, the engine decision and each spec.
- `.kiro/` committed and not ignored; MIT license present.

### First actions (do these in order, ask me only when blocked)
1. Summarise the compliance steering back to me in 8 bullets and list anything ambiguous.
2. Run a **spike** (timebox 2 hours): minimal three.js page + `3d-tiles-renderer` loading Google tiles centred on Kampala with attribution and the Google logo. Report: does Kampala show 3D buildings, fps on desktop, tile load time, bundle size. Stop and report before building features.
3. If the spike passes, create the five specs and wait for my approval of requirements before implementing.
4. If it fails (no surface coverage, billing blocked, or fps too low), tell me, and switch to the fallback plan.
