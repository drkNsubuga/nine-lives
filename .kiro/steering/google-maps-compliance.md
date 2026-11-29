---
inclusion: manual
---
# Google Map Tiles (Photorealistic 3D Tiles) compliance

Source of truth: Map Tiles API Policies, https://developers.google.com/maps/documentation/tile/policies (re-read before release; terms change) and the Google Maps Platform Terms of Service that apply to your billing account.

1. **Visualisation only.** Tiles are used to *look at*. Never extract, trace, index, store or derive anything from tile content: no roads, buildings, heights, collision meshes, textures, or screenshots-as-data. No raycasts against tile meshes for gameplay or placement. No image analysis, machine interpretation or object detection.
2. **Own objects only.** The road ribbon, hazards, ghosts, lamps, bikes and UI are our own 3D objects and must be authored from our own or open data (OpenStreetMap road geometry, ODbL attribution) and hand-authored altitudes. Never derive them from Google tiles, Street View or other Google content.
3. **No caching, prefetching or offline use** of tiles. Honour `Cache-Control`, `max-age`, `must-revalidate`, `private` and `ETag`. The service worker/PWA must never cache `tile.googleapis.com`. Place IDs are the only storable item.
4. **Attribution is mandatory and never obscured.** Show the Google logo (bottom-left, unaltered) and the aggregated data attribution from each tile's `asset.copyright` (bottom-right; sorted by occurrence, separated by semicolons). Reserve a fixed HUD-free safe zone for both on every screen and every viewport. Third-party attribution (OSM, etc.) must never overlap Google's.
5. **Key hygiene.** API key restricted by HTTP referrer and to the Map Tiles API only; set a daily quota cap and budget alert; never commit the key; use `.env` and the host's env settings. One root tileset request supports roughly three hours of tile requests, so refresh the session before it lapses.
6. **Terms and privacy.** Ship `/terms` and `/privacy` pages that state the app uses Google Maps APIs and incorporate the Google Privacy Policy by reference.
7. **Video rule.** Footage showing Google tiles in any promotional video is capped at 30 seconds in total, must not include Street View, must relate to app functionality, must be labelled "for promotional purposes only", and must keep attribution visible. Plan the Kiroween video around this.
8. **Illustrative hazards.** Haunted junctions on a real map are labelled "illustrative" unless backed by cited official data. Never imply a real fatality happened at a specific real place without a source.
9. **Coverage reality.** 3D surface data does not exist everywhere. Check Kampala on the coverage map (developers.google.com/maps/documentation/javascript/3d/coverage) before building; if missing, use the fallback in `docs/optional/KIRO_PROMPT_GOOGLE_3D_TILES.md`.
