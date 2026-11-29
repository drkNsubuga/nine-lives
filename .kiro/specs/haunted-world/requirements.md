# Requirements: Haunted World (3D rendering)

### R1 Scene
1. THE SYSTEM SHALL render a three-lane road at night with recycled lane dashes, roadside buildings with lit windows, street lamps and exponential fog.
2. THE SYSTEM SHALL render the player boda with rider, passenger, headlight and a swinging lantern.
3. THE SYSTEM SHALL render each hazard type with a distinct, readable silhouette (pothole rim, overloaded bike with 4 riders, wrong-way bike with a bright headlight, pale crossing pedestrian, glowing helmet).
### R2 Haunted junctions
1. WHEN a zone is active, THE SYSTEM SHALL draw teal glow strips at both ends and bobbing ghosts at the roadside, and thicken fog.
2. THE SYSTEM SHALL never render individual victims or incident detail.
### R3 Camera and feedback
1. THE SYSTEM SHALL use a chase camera that follows lateral motion smoothly.
2. WHEN a hit occurs, THE SYSTEM SHALL shake the camera briefly, UNLESS `prefers-reduced-motion` is set; the bike SHALL blink during invulnerability at <= 6 Hz.
### R4 Dawn
1. WHEN the ride is won, THE SYSTEM SHALL transition fog and sky to dawn colours over 3 s.
### R5 Performance and robustness
1. THE SYSTEM SHALL hold 60 fps on a mid-range Android phone with <= 150 draw calls.
2. THE SYSTEM SHALL pause rendering when the tab is hidden and handle resize and orientation change.
3. IF WebGL is unavailable, THEN THE SYSTEM SHALL show a friendly message and a text-only lesson page.
4. THE SYSTEM SHALL dispose geometries and materials of removed objects.
