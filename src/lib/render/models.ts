import {
  Box3, BufferGeometry, Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, SkinnedMesh, Vector3,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface Fit {
  /** Target length along z in metres (vehicles). */
  length?: number;
  /** Target height (people, animals). */
  height?: number;
  /** Extra yaw (rad) so the model's front points to +z. */
  yaw?: number;
}

/** Wraps `src` (cloned) in a group: scaled to the target size, centred on x/z, base on y = 0, front toward +z. */
export function fitModel(src: Object3D, fit: Fit, skinned = false): Group {
  const inner = skinned ? cloneSkinned(src) : src.clone(true);
  const g = new Group();
  const holder = new Group();
  holder.add(inner);
  holder.rotation.y = fit.yaw ?? 0;
  g.add(holder);
  g.updateMatrixWorld(true);
  const box = new Box3().setFromObject(g);
  const size = box.getSize(new Vector3());
  const s = fit.length ? fit.length / Math.max(size.z, 1e-3) : fit.height ? fit.height / Math.max(size.y, 1e-3) : 1;
  holder.scale.setScalar(s);
  g.updateMatrixWorld(true);
  const b2 = new Box3().setFromObject(g);
  const c = b2.getCenter(new Vector3());
  holder.position.set(-c.x, -b2.min.y, -c.z);
  return g;
}

/** Applies a tint to every mesh material (clones materials so the shared cache is untouched). */
export function tint(obj: Object3D, color: number, mul = 1): void {
  obj.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const mat = (m.material as Material).clone() as MeshLambertMaterial;
    if ('color' in mat) mat.color.set(color).multiplyScalar(mul);
    m.material = mat;
  });
}

/** Replaces every material by one flat, faceless pale material (people and ghosts). */
export function silhouette(obj: Object3D, mat: Material): void {
  obj.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) m.material = mat;
  });
}

export interface Merged {
  geometry: BufferGeometry;
  material: MeshLambertMaterial;
}

/** Merges a static GLB into one geometry (one draw call as an InstancedMesh). Textured models keep their map; others get vertex colours. */
export function mergeStatic(src: Object3D, fit: Fit): Merged | null {
  const fitted = fitModel(src, fit);
  fitted.updateMatrixWorld(true);
  const parts: BufferGeometry[] = [];
  let map: MeshLambertMaterial['map'] = null;
  fitted.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const mat = Array.isArray(m.material) ? m.material[0]! : m.material;
    const textured = !!(mat as MeshLambertMaterial).map;
    let g = m.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    // gltfpack stores quantized integers; convert to floats before baking the world matrix into the vertices
    for (const name of ['position', 'normal', 'uv'] as const) {
      const a = g.getAttribute(name);
      if (!a) continue;
      const f = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k);
      g.setAttribute(name, new Float32BufferAttribute(f, a.itemSize));
    }
    g.applyMatrix4(new Matrix4().copy(m.matrixWorld));
    const n = g.getAttribute('position').count;
    const col = new Color(1, 1, 1);
    if (!textured && (mat as MeshLambertMaterial).color) col.copy((mat as MeshLambertMaterial).color);
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new Float32BufferAttribute(c, 3));
    if (textured && !map) map = (mat as MeshLambertMaterial).map;
    if (!g.getAttribute('uv')) g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(n * 2), 2));
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    parts.push(g);
  });
  if (parts.length === 0) return null;
  const geometry = mergeGeometries(parts, false);
  if (!geometry) return null;
  parts.forEach((p) => p.dispose());
  return { geometry, material: new MeshLambertMaterial({ vertexColors: true, map, flatShading: true }) };
}

/** Named children of a Kenney vehicle (wheels spin). */
export function wheelsOf(obj: Object3D): Object3D[] {
  const w: Object3D[] = [];
  obj.traverse((o) => { if (/wheel/i.test(o.name)) w.push(o); });
  return w;
}

export const faceless = (color = 0xcfeee8) => new MeshBasicMaterial({ color });
export { SkinnedMesh };
