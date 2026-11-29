# Requirements: Levels and Lessons

### R1 Levels
1. THE SYSTEM SHALL ship three levels: **Stage Night** (baseline), **Rainy Ridge** (lane changes slower, speed eases slower, more potholes), **Dawn Highway** (higher cruising speed, more wrong-way and overloaded bodas, 4 junction zones).
2. THE SYSTEM SHALL unlock the next level on a win and show 1-3 lantern stars (>= 1, >= 5, >= 8 lives left).
3. Level parameters (length, zones, spawn weights, handling) SHALL be data in `levels.ts`.
### R2 Lessons
1. THE SYSTEM SHALL map each hazard to one lesson with a source note, shown as a whisper on first hit and on the end screen.
2. THE SYSTEM SHALL show a pre-ride "tip of the night" and a post-ride "what cost you lives" summary.
### R3 Progress and daily seed
1. THE SYSTEM SHALL save progress and best lives per level in localStorage and handle missing or corrupt storage.
2. THE SYSTEM SHALL offer **Daily Haunt**: a fixed seed derived from the UTC date, same for everyone.
3. WHERE the leaderboard is enabled (stretch), THE SYSTEM SHALL accept an anonymous nickname and show the top 20 lives-left for today.
### R4 Classroom mode
1. THE SYSTEM SHALL offer a "Teach" page with a 5-minute facilitator guide, printable QR code to the game and discussion questions.
