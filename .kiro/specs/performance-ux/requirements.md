# Requirements: Performance and UX

### R1 Load experience
1. THE SYSTEM SHALL show an interactive menu in < 1.5 s on simulated 4G (menu bundle <= 60 KB gzip).
2. WHEN the player taps Start, THE SYSTEM SHALL lazy-load the game, show a lantern loading bar with real progress, then render road + bike first and stream props in.
### R2 Adaptive quality
1. THE SYSTEM SHALL benchmark for ~2 s and pick tier low, medium or high, switchable in settings.
2. WHILE running, THE SYSTEM SHALL adapt resolution scale (0.5-1.0) and tier using frame times with hysteresis (no change more than once per 3 s).
3. WHERE `navigator.connection.saveData` is set or the player enables Data-light mode, THE SYSTEM SHALL use the low tier, 512 px textures and no music.
### R3 Controls and comfort
1. THE SYSTEM SHALL support one-thumb play: swipe left/right for lanes, hold GO/SLOW; keyboard parity.
2. THE SYSTEM SHALL pause on blur or tab hide and offer one-tap restart.
3. THE SYSTEM SHALL support portrait and landscape and safe-area insets.
4. THE SYSTEM SHALL provide optional haptics (short pulses) on supported devices.
### R4 Onboarding
1. THE SYSTEM SHALL teach lane change, speed and junction slowing through whispers in the first 20 s, with a Skip option.
### R5 Offline and install
1. THE SYSTEM SHALL precache its own assets for offline play after the first load and show an install hint.
### R6 Robustness
1. IF WebGL is unavailable, THEN THE SYSTEM SHALL show a friendly message and a text lessons page.
2. THE SYSTEM SHALL recover from WebGL context loss and tolerate storage errors.
### R7 Diagnostics
1. `?debug=1` SHALL show fps, frame ms, draw calls, triangles, tier and resolution scale. No analytics or tracking.
