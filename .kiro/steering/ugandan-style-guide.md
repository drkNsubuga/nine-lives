---
inclusion: always
---
# Ugandan style guide (art direction and representation)

**Intent:** a lively, warm, slightly haunted Kampala-style night. Celebrate the place; the ghosts are memorials, not mockery.

## Scene vocabulary (build from CC0 kits plus our own procedural props)
- **Boda stages**: painted kerb stripes, a row of parked bikes, reflective vests, a stage signboard.
- **White matatu minibuses** (ambient traffic, recoloured from a CC0 van), roadside **kiosks**, **mabati** (corrugated iron) shops and roofs, **rolex stands** with a charcoal glow, market stalls with tarpaulins.
- **Vegetation**: banana/matooke plants, jacaranda and flame trees, hillside silhouettes (Kampala's hills).
- **Infrastructure**: power poles and lines, painted speed bumps, murram (red earth) verges, tarmac with patched potholes, warm sodium street lamps, solar/lantern glow.
- **Signage**: simple painted signs in English and Luganda (e.g. "Mpola" = slow down; verify all Luganda with a native speaker). Generic fictional business names only.

## Palette (tokens; extend `design/tokens.css`)
`--murram` #8a3b24 red earth · `--mabati` #6b7380 · `--sodium` #ffb547 lamp amber · `--matatu` #e8e6e0 · `--banana` #2f5a3a · `--night` #0b0d14 · `--ghost` #7fe0d0 · accent flag colours (black, yellow, red) used sparingly as paint accents, never as a flag graphic.

## Representation rules (non-negotiable)
1. No poverty-porn, no caricature, no "jungle" clichés. Show everyday dignity and humour.
2. **No real brands, logos, network or bank colours, or political content.** Ads and shop names are fictional.
3. **No faces and no identifiable people.** People are silhouettes or ghostly figures; no children depicted.
4. No national flag graphic or coat of arms; no religious symbols used as decoration.
5. No gore, no mockery of crash victims; the end screens teach, they do not shame.
6. Language: English UI; Luganda only for short phrases, always reviewed by a native speaker before release; mark unreviewed strings `// TODO(review-lg)`.
7. Credit every third-party asset in `CREDITS.md` and the in-game About screen. Allowed licences: CC0, our own work, CC-BY (with credit). **Forbidden: CC-BY-NC, GPL/LGPL assets, unlicensed or "free to download" assets.**
8. Cultural review: before release, ask at least one Ugandan person to review visuals, signs, whispers and music, and note the feedback in `docs/KIRO_USAGE_LOG.md`.
