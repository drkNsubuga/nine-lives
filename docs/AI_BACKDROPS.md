# AI backdrops (optional)

The game works without them. To add them:

1. Generate three transparent-background PNGs with any image tool. Rules: no text, no people, no logos, no real brands, night, dark blue-green palette.
   - `hills.png` 2048x512: layered night hills on a horizon, tropical East Africa, silhouette with faint mist.
   - `town.png` 1024x256: small Ugandan trading-centre skyline at night, a few warm lit windows, silhouette.
   - `trees.png` 2048x256: treeline silhouette of acacia, banana and palm, flat black-green.
2. Put them in `assets-src/ai/` (gitignored? no: commit them) with `assets-src/ai/meta.json`:
   `{ "hills": { "tool": "NAME", "date": "YYYY-MM-DD", "prompt": "the exact prompt" }, "town": {...}, "trees": {...} }`
3. Run `npm run ingest:ai` then `npm run credits` and `npm run assets`.

Missing slots are skipped. Low quality tier shows only the hills.

Shipped layers are procedural (own work): run node scripts/gen-backdrops.mjs then npm run ingest:ai. Replace with AI images any time by writing the same files and meta.json (license may be omitted for generated-ai).
