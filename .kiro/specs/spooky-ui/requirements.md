# Requirements: Spooky UI

### R1 HUD
1. THE SYSTEM SHALL show nine lanterns reflecting lives, a speed readout in km/h and a progress bar to 1,500 m.
2. WHEN a life is lost, THE SYSTEM SHALL dim a lantern over 600 ms and update an `aria-label` with the count.
3. WHILE inside a junction zone, THE SYSTEM SHALL show "Haunted junction: limit 30 km/h".
### R2 Whispers
1. WHEN the engine emits a hit, zone or helmet event, THE SYSTEM SHALL show one whisper of at most 12 words for 2.6 s, announced politely to screen readers.
2. THE SYSTEM SHALL source whisper text from `content/lessons.ts` (English; Luganda variants flagged for review).
### R3 Screens
1. THE SYSTEM SHALL provide a menu, a game-over screen ("You joined the ghosts" with the hazard that cost most lives and its lesson), and a win screen ("Delivered" with lives left, junctions passed and a lesson).
2. Both end screens SHALL include "Real riders don't get nine lives." and a Ride again button reachable by Enter and touch.
3. THE SYSTEM SHALL offer a shareable result card (PNG from canvas) with lives left and a link.
### R4 Controls
1. THE SYSTEM SHALL support keyboard (arrows/WASD), on-screen touch pad (left, right, SLOW, GO, >= 64 px) on coarse-pointer devices, and swipe left/right.
### R5 Themes and accessibility
1. THE SYSTEM SHALL use design tokens, Night by default, with a Dawn theme toggle.
2. THE SYSTEM SHALL meet AA contrast, avoid flashing above 1 Hz, honour `prefers-reduced-motion`, and keep sound off by default with a visible toggle.
3. THE SYSTEM SHALL respect safe-area insets on notched phones.
