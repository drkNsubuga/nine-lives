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
1. THE SYSTEM SHALL place zones per level (junction, school, zebra) with their own start, length (50 to 70) and limit (junction and zebra 15 u/s = 30 km/h, school 11 u/s = 22 km/h). Length 40 was too short: at full speed a rider crossed it in 1.3 s, under the 1.6 s drain timer.
2. WHEN a zone is 75 units ahead, THE SYSTEM SHALL emit a `zone_warning` event once.
3. WHILE inside a zone with speed > limit + 1.5 for 1.6 s, THE SYSTEM SHALL remove 1 life and emit `zone_speeding`, then restart the timer.
### R5 Determinism and events
1. GIVEN the same seed, level and input log, THE SYSTEM SHALL produce identical states and events.
2. THE SYSTEM SHALL emit typed events (`hit`, `helmet`, `zone_warning`, `zone_speeding`, `win`, `over`) for the UI and sound layers.
3. THE SYSTEM SHALL record per-hazard hit counts for the end screen.

### R6 Surfaces and grip
1. THE SYSTEM SHALL give each road section a surface (tarmac, wet, murram, mud, gravel, potholed) with grip in (0, 1], drag and a top speed.
2. THE SYSTEM SHALL scale acceleration and braking by grip, so braking distance rises with speed and falls with grip.
3. THE SYSTEM SHALL settle a lane change in about 150 ms on tarmac and let it overshoot on low grip.
### R7 Bends
1. THE SYSTEM SHALL give each section a signed curvature. WHEN curvature x speed^2 exceeds grip x 14, THE SYSTEM SHALL push the rider toward the outside of the bend and weaken lane keeping.
2. IF the rider passes 5.3 units from the centre, THEN THE SYSTEM SHALL remove 1 life, reset to the road and emit hit (offroad).
### R8 Hazard vehicles and animals
1. THE SYSTEM SHALL add matatu (stops suddenly), bus, truck, tractor, taxi (overtakes from behind, half cut in), police checkpoints and animals (dog, goat, cow).
### R9 Traffic rules
1. WHEN the rider crosses a stop line on red or passes a police checkpoint faster than 10 u/s, THE SYSTEM SHALL remove 1 life and emit iolation.
2. WHEN the rider overtakes a slower vehicle by more than 4 u/s on its left, THE SYSTEM SHALL emit iolation (left_overtake).
3. THE SYSTEM SHALL name speeding in school and zebra zones separately from junction speeding.
