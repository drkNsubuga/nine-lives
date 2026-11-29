import {
  BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Euler, Quaternion, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Tiny low-poly builder: vertex-coloured parts merged into one BufferGeometry (one draw call). */
export class Builder {
  private parts: BufferGeometry[] = [];

  private add(g: BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    g.deleteAttribute('uv');
    if (g.index !== null) g = g.toNonIndexed(); // uniform non-indexed parts so they merge
    const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(1, 1, 1));
    g.applyMatrix4(m);
    const n = g.getAttribute('position').count;
    const c = new Float32Array(n * 3);
    const r = ((color >> 16) & 255) / 255, gg = ((color >> 8) & 255) / 255, b = (color & 255) / 255;
    for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
    g.setAttribute('color', new Float32BufferAttribute(c, 3));
    this.parts.push(g);
    return this;
  }
  /** Box of size w,h,d with its base at y (not centred vertically). */
  box(w: number, h: number, d: number, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    return this.add(new BoxGeometry(w, h, d), color, x, y + h / 2, z, rx, ry, rz);
  }
  cyl(rTop: number, rBot: number, h: number, color: number, x: number, y: number, z: number, seg = 6, rx = 0, ry = 0, rz = 0): this {
    return this.add(new CylinderGeometry(rTop, rBot, h, seg), color, x, y + h / 2, z, rx, ry, rz);
  }
  cone(r: number, h: number, color: number, x: number, y: number, z: number, seg = 6): this {
    return this.add(new ConeGeometry(r, h, seg), color, x, y + h / 2, z);
  }
  blob(r: number, color: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): this {
    const g = new IcosahedronGeometry(r, 0);
    g.scale(sx, sy, sz);
    return this.add(g, color, x, y, z);
  }
  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    if (!merged) throw new Error('empty geometry');
    return merged;
  }
}
