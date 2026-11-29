# Design: Haunted World
`src/lib/render`: `scene.ts` (renderer, resize, loop, visibility pause), `road.ts` (road, dashes, recycling), `props.ts` (buildings, lamps), `bike.ts` (`makeBike(riders, color)`), `ghost.ts` (shared geometry and material), `camera.ts` (chase + shake), `dawn.ts` (colour lerp).
The renderer subscribes to sim state and events; it owns no game rules. Use instancing for dashes, buildings and lamps where possible; shared geometries and materials. A `GameCanvas.svelte` mounts the scene and forwards input.
World content (props, themes, assets) is specified in `ugandan-world`. Visual reference: `reference/prototype.html` (look and feel only; rebuild through the specs).

## Checks (no PBT; use targeted tests and measurements)
- Draw-call count and fps logged by a debug overlay (`?debug=1`).
- Unit test: recycling keeps object count constant over 10,000 frames (no leaks).
- Visual check at 360x640 and 1280x720 in Night.
