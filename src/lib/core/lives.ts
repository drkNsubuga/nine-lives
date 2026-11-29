export const MAX_LIVES = 9;
export const INVULN_SECONDS = 1.4;

export function clampLives(n: number): number {
  return Math.max(0, Math.min(MAX_LIVES, n));
}

export function applyHit(lives: number, damage: number): { lives: number; invuln: number } {
  return { lives: clampLives(lives - damage), invuln: INVULN_SECONDS };
}

export function applyHelmet(lives: number): number {
  return clampLives(lives + 1);
}

export function tickInvuln(invuln: number, dt: number): number {
  return Math.max(0, invuln - dt);
}
