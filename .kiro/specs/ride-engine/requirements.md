# Requirements: Ride Engine (pure simulation core)

## Introduction
Deterministic game rules: movement, lives, hazards, junction zones, win/lose. No rendering.

## Requirements
### R1 Movement
1. THE SYSTEM SHALL provide three lanes at x = -3, 0, 3.
2. WHEN the player requests a lane change, THE SYSTEM SHALL move one lane, clamped to the road, settling within 150 ms.
3. WHILE the player holds GO, SLOW or neither, THE SYSTEM SHALL ease speed toward 30, 8 or 20 units/s; displayed km/h = 2 x speed.
### R2 Lives
1. THE SYSTEM SHALL start a ride with 9 lives, never below 0, never above 9.
2. WHEN the player hits a hazard, THE SYSTEM SHALL remove 1 life (2 for a pedestrian) and grant 1.4 s of invulnerability.
3. WHEN the player collects a helmet, THE SYSTEM SHALL add 1 life, capped at 9.
4. WHEN lives reach 0, THE SYSTEM SHALL enter `over`; WHEN distance reaches 1,500 m with lives >= 1, it SHALL enter `win`. Both states are final until restart.
### R3 Hazards
1. THE SYSTEM SHALL spawn potholes (static), overloaded bodas (forward 9 u/s), wrong-way bodas (-13 u/s), crossing pedestrians (start walking within 45 units) and helmets, every 20-38 units of distance, using a seeded RNG.
2. THE SYSTEM SHALL ensure every spawn group leaves at least one lane free.
3. THE SYSTEM SHALL detect collisions with swept tests so fast relative speeds never skip a hit.
### R4 Haunted junctions
1. THE SYSTEM SHALL place junction zones of length 40 at 300, 750 and 1150 m (configurable per level) with a limit of 15 u/s (30 km/h).
2. WHEN a zone is 75 units ahead, THE SYSTEM SHALL emit a `zone_warning` event once.
3. WHILE inside a zone with speed > limit + 1.5 for 1.6 s, THE SYSTEM SHALL remove 1 life and emit `zone_speeding`, then restart the timer.
### R5 Determinism and events
1. GIVEN the same seed, level and input log, THE SYSTEM SHALL produce identical states and events.
2. THE SYSTEM SHALL emit typed events (`hit`, `helmet`, `zone_warning`, `zone_speeding`, `win`, `over`) for the UI and sound layers.
3. THE SYSTEM SHALL record per-hazard hit counts for the end screen.
