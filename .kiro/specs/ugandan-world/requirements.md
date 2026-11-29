# Requirements: Ugandan World (stylised open-asset 3D world)

## Introduction
A lightweight, data-driven 3D night world with a Ugandan feel, assembled from CC0 kits plus our own procedural props. Extends `haunted-world` (which covers lighting, fog, ghosts, camera).

## Requirements
### R1 Segments
1. THE SYSTEM SHALL build the road world from 40 m segments recycled around the player, with draw distance <= 160 m.
2. THE SYSTEM SHALL generate each segment's decoration from a pure layout function using a **separate seeded RNG stream** (never the simulation's).
### R2 Level themes
1. **Stage Night**: boda stage, kiosks, rolex stands, market stalls, parked matatus, power lines.
2. **Rainy Ridge**: hills, banana groves, wet road sheen, mabati roofs, rain particles.
3. **Dawn Highway**: wider road, trading-centre clusters, trucks and matatus, lighter dawn sky near the end.
### R3 Props catalogue
1. THE SYSTEM SHALL define props in `world/catalog.ts` (id, model, instance budget, weight per theme, min distance from road, scale range, emissive flag).
2. Props SHALL be instanced per type; static geometry merged; total draw calls for the world <= 80.
### R4 Placement rules
1. Props SHALL never overlap the driving lanes (|x| >= road half-width + margin) and SHALL stay inside their segment (0 <= z < 40).
2. THE SYSTEM SHALL cap props per segment by theme to stay within triangle and draw-call budgets.
### R5 Ambient traffic
1. THE SYSTEM SHALL show non-hazard matatus and parked bodas as scenery only, never in the driving lanes.
### R6 Assets and credits
1. Every model/texture SHALL be listed in `assets/manifest.ts` with name, author, license, source URL and size.
2. THE SYSTEM SHALL reject builds where a manifest entry has a forbidden license (CC-BY-NC, GPL/LGPL, unknown) or the total size exceeds budget.
3. THE SYSTEM SHALL show credits in the About screen and `CREDITS.md`.
### R7 Representation
1. THE SYSTEM SHALL follow `ugandan-style-guide.md`: no real brands, no faces, no flags, no stereotypes.
