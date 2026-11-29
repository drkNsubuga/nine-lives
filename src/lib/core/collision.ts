/**
 * Swept test on the road axis. `prevRel`/`curRel` are the object's z relative to the player
 * before and after the step. Hit when the swept interval overlaps [-halfLen, halfLen]
 * and the lateral gap is within `radius`.
 */
export function sweptHit(
  prevRel: number,
  curRel: number,
  halfLen: number,
  objX: number,
  playerX: number,
  radius: number,
): boolean {
  if (Math.abs(objX - playerX) > radius) return false;
  const lo = Math.min(prevRel, curRel);
  const hi = Math.max(prevRel, curRel);
  return lo <= halfLen && hi >= -halfLen;
}
