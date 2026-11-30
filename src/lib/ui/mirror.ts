/**
 * What each rear-view mirror shows. A mirror swaps front and back but not left and right, so a vehicle behind and to
 * the rider's right appears on the right of the image. Each mirror sees its own side plus the middle of the road.
 * Pure, so it can be tested.
 */
export interface MirrorInput { id: number; kind: string; dx: number; gap: number; closing: number; honking: boolean; oncoming: boolean }
export interface MirrorItem extends MirrorInput { x: number; y: number; scale: number; danger: boolean }

/** Lateral reach of each mirror: everything from its own verge to just past the centre line. */
export const MIRROR_SIDE_LIMIT = 2.6;

export function mirrorView(list: readonly MirrorInput[], side: 'left' | 'right'): MirrorItem[] {
  const seen = list.filter((v) => (side === 'left' ? v.dx < MIRROR_SIDE_LIMIT : v.dx > -MIRROR_SIDE_LIMIT));
  // far ones first so near ones draw on top
  return [...seen].sort((a, b) => b.gap - a.gap).map((v) => {
    const scale = 1 / (1 + v.gap / 9);
    const centre = side === 'left' ? -1.2 : 1.2; // each mirror is mounted out to its side
    return {
      ...v,
      scale,
      x: 50 + (v.dx - centre) * 12 * scale,
      y: 18 + 40 * scale,
      danger: !v.oncoming && (v.honking || (v.closing > 3 && v.gap < 45)),
    };
  });
}
