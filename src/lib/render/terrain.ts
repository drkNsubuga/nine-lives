import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Scene } from 'three';
import type { Level } from '../core/levels';
import { roadElevation, type PathModel } from '../world/path';
import { FLAT_HALF, noise2, riversFor, terrainColor, terrainOffset, zoneAt } from '../world/terrain';
import { assets } from '../assets/loader';
import { Builder } from './geo';
import { toThree } from './road';

const SLICE = 5;
const BEHIND = 25;
const AHEAD = 215;
/** Lateral columns (m from the road centre) on each side; wide enough to fill the fog distance. */
const COLUMNS = [FLAT_HALF - 0.4, 7, 10, 14, 20, 28, 40, 56, 80];

/** Ground on both sides of the road: hills, terraces, escarpments, swamp and valleys, built once per level as one mesh. Plus rivers and bridges. */
export class Terrain {
  readonly group = new Group();
  private geos: BufferGeometry[] = [];
  private mats: (MeshLambertMaterial | MeshBasicMaterial)[] = [];

  constructor(scene: Scene, level: Level, path: PathModel, lowDetail = false) {
    const cols = lowDetail ? COLUMNS.filter((_, i) => i % 2 === 0 || i === COLUMNS.length - 1) : COLUMNS;
    const from = -BEHIND;
    const to = level.length + AHEAD;
    const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
    let slices = 0;
    // one vertex row per slice and side: [centre-side column ... outer]
    for (const side of [-1, 1] as const) {
      const base = pos.length / 3;
      slices = 0;
      for (let s = from; s <= to + 1e-6; s += SLICE) {
        const zone = zoneAt(level.id, Math.max(0, Math.min(level.length - 1, s)));
        for (const lat of cols) {
          const l = side * lat;
          const p = toThree(path, s, l);
          const off = terrainOffset(level.id, Math.max(0, s), l);
          pos.push(p.x, p.y + off - 0.02, p.z);
          const [r, g, b] = terrainColor(zone?.kind ?? 'plain', off, lat);
          const v = 0.82 + noise2(s / 9, l / 7) * 0.36; // patchy ground without textures
          const lift = 2.3; // the grey detail texture darkens; vertex colours are lifted to compensate
          col.push(r * v * lift, g * v * lift, b * v * lift);
          uv.push(l / 9, s / 9);
        }
        if (slices > 0) {
          const row = cols.length;
          const cur = base + slices * row;
          const prev = cur - row;
          for (let c = 0; c < row - 1; c++) {
            idx.push(prev + c, prev + c + 1, cur + c, prev + c + 1, cur + c + 1, cur + c);
          }
        }
        slices++;
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // winding differs per side; flip normals that point down so lighting is consistent
    const n = geo.getAttribute('normal');
    for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const mat = new MeshLambertMaterial({ vertexColors: true, side: 2, map: assets.texture('grass') });
    this.geos.push(geo);
    this.mats.push(mat);
    const mesh = new Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.group.add(mesh);

    // rivers (water below the bridge) and bridges (piers and parapets)
    const waterMat = new MeshBasicMaterial({ color: 0x1b3445, transparent: true, opacity: 0.88 });
    this.mats.push(waterMat);
    for (const r of riversFor(level.id)) {
      const mid = (r.from + r.to) / 2;
      const w = new PlaneGeometry(170, r.to - r.from);
      w.rotateX(-Math.PI / 2);
      this.geos.push(w);
      const c = toThree(path, mid, 0);
      const water = new Mesh(w, waterMat);
      water.position.set(c.x, c.y - r.depth, c.z);
      water.rotation.y = c.yaw;
      water.frustumCulled = false;
      this.group.add(water);

      const b = new Builder();
      // parapet posts and rails along both edges of the deck, piers underneath
      for (let s = r.from - 4; s <= r.to + 4; s += 3) {
        for (const side of [-1, 1]) {
          const p = toThree(path, s, side * 6.4);
          const local = this.local(path, c, p, mid);
          b.box(0.22, 1.0, 0.22, 0x6a6e78, local.x, local.y - c.y + 0, local.z);
        }
      }
      for (let s = r.from; s <= r.to; s += 10) {
        const p = toThree(path, s, 0);
        const local = this.local(path, c, p, mid);
        const h = r.depth + 1.4;
        b.box(0.9, h, 6.6, 0x4a4d57, local.x, local.y - c.y - h - 0.25, local.z, 0, 0, 0);
      }
      const geoB = b.build();
      this.geos.push(geoB);
      const bm = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
      this.mats.push(bm);
      const bridge = new Mesh(geoB, bm);
      bridge.position.set(c.x, c.y, c.z);
      bridge.rotation.y = c.yaw;
      bridge.frustumCulled = false;
      this.group.add(bridge);
    }
    void roadElevation;
    scene.add(this.group);
  }

  /** Position of `p` in the bridge group's local frame (origin at `c`, rotated by c.yaw). */
  private local(_path: PathModel, c: { x: number; y: number; z: number; yaw: number }, p: { x: number; y: number; z: number }, _mid: number): { x: number; y: number; z: number } {
    const dx = p.x - c.x, dz = p.z - c.z;
    const cos = Math.cos(-c.yaw), sin = Math.sin(-c.yaw);
    return { x: dx * cos + dz * sin, y: p.y, z: -dx * sin + dz * cos };
  }

  get drawCalls(): number {
    return this.group.children.length;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}
