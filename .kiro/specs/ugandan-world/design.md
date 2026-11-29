# Design: Ugandan World
- `world/catalog.ts`: `PropDef[]` and per-theme weights. `world/palette.ts`: tokens as three.js colours.
- `world/segments.ts` (pure): `layoutSegment(worldSeed, theme, index): Placement[]` where `Placement = { prop: string, x, z, rotY, scale }`. Uses `mulberry32(hash(worldSeed, index))`.
- `render/props.ts`: one `InstancedMesh` per prop type, capacity from the catalogue; reuse matrices when segments recycle.
- `assets/manifest.ts`: typed list; `scripts/assets.ts` validates licenses and sizes and runs `gltfpack` (Meshopt).
- Kits to evaluate (all must be checked on their own license page when downloaded): Kenney City Kit (Roads), City Kit (Suburban), City Kit (Commercial), Car Kit (for a van to recolour as a matatu); Quaternius modular street pack. Custom procedural props (kiosk, rolex stand, mabati shop, stage signboard, banana plant, power pole) built from boxes/cylinders/planes with vertex colours.
- Texture atlas: one 1024 px atlas (512 on low tier) with mabati ribs, murram, tarmac, painted stripes.

## Correctness properties (fast-check)
- **P1 Determinism**: same (seed, theme, index) => identical placements.
- **P2 Lane clearance**: every placement has |x| >= roadHalfWidth + margin(prop).
- **P3 Segment bounds**: every placement has 0 <= z < 40 (no prop crosses a seam).
- **P4 Density cap**: placements per segment <= theme cap; instances per prop type <= catalogue capacity over any 5 consecutive segments.
- **P5 Weights**: weights are non-negative and each theme has total weight > 0.
- **P6 RNG isolation**: changing the world seed never changes the simulation state hash for the same sim seed and inputs.
- **P7 Manifest**: every entry has an allowed license in {CC0, own, CC-BY with credit} and total size <= budget; forbidden licenses fail the check.
