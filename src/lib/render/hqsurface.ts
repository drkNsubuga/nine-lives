import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Vector2, type Texture } from 'three';
import { assets } from '../assets/loader';

/** Which CC0 surface set (ambientCG) a roadside thing gets on capable devices. */
export type SurfaceSet = 'plaster' | 'metal' | 'bark' | 'wood' | 'leaf';

/**
 * Bakes a model's colour-atlas texture into vertex colours (so its painted colours survive), then gives it box-projected
 * UVs tiled in metres, so a tileable PBR set (colour detail, normal and roughness) sits evenly on every face without
 * an unwrap. Returns false (no change) when the image cannot be read.
 */
export function bakeAtlasToVertexColors(g: BufferGeometry, map: Texture | null): boolean {
  const uv = g.getAttribute('uv'), col = g.getAttribute('color');
  if (!col) return false;
  if (!map || !uv) return true; // already vertex-coloured
  const img = map.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!img || typeof document === 'undefined' || !img.width) return false;
  const c = document.createElement('canvas');
  c.width = Math.min(256, img.width); c.height = Math.min(256, img.height);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const toLin = (v: number) => Math.pow(v / 255, 2.2); // the atlas is sRGB; vertex colours are linear
  for (let i = 0; i < uv.count; i++) {
    let u = uv.getX(i) % 1, v = uv.getY(i) % 1;
    if (u < 0) u += 1; if (v < 0) v += 1;
    const x = Math.min(c.width - 1, Math.floor(u * c.width)), y = Math.min(c.height - 1, Math.floor((map.flipY ? 1 - v : v) * c.height));
    const o = (y * c.width + x) * 4;
    col.setXYZ(i, toLin(px[o]!) * col.getX(i), toLin(px[o + 1]!) * col.getY(i), toLin(px[o + 2]!) * col.getZ(i));
  }
  col.needsUpdate = true;
  return true;
}

export function boxProjectUV(g: BufferGeometry, tilesPerMetre: number): void {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u * tilesPerMetre; uv[i * 2 + 1] = v * tilesPerMetre;
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}

/** A physically based material for the set, multiplied by the model's own vertex colours. Null if the maps are missing. */
export function hqMaterial(set: SurfaceSet): MeshStandardMaterial | null {
  const map = assets.texture(`hq-${set}`);
  if (!map) return null;
  return new MeshStandardMaterial({
    vertexColors: true, map, normalMap: assets.texture(`hq-${set}-n`), normalScale: new Vector2(1, 1),
    roughnessMap: assets.texture(`hq-${set}-r`), roughness: 1, metalness: set === 'metal' ? 0.6 : 0, envMapIntensity: set === 'metal' ? 0.9 : 0.4,
  });
}

/** Tiles per metre for each set (how big the pattern looks). */
export const TILE: Record<SurfaceSet, number> = { plaster: 0.6, metal: 0.8, bark: 1.2, wood: 0.9, leaf: 1.6 };
