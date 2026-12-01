import { Float32BufferAttribute, IcosahedronGeometry, BufferGeometry, DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D, type Texture } from 'three';
import { bakeAtlasToVertexColors, boxProjectUV, hqMaterial, TILE, type SurfaceSet } from './hqsurface';
import { assets } from '../assets/loader';
import type { PathModel } from '../world/path';
import { mergeStatic } from './models';
import { toThree } from './road';
import { terrainOffset } from '../world/terrain';
import { CATALOG, SEGMENT_LENGTH, type PropId } from '../world/catalog';
import { palette as P } from '../world/palette';
import { segmentLayout } from '../world/segments';
import type { ThemeId } from '../world/themes';
import { Builder } from './geo';

/** Procedural Ugandan street props. No brands, no faces, no flags. Fronts face +z. */
interface PropGeo {
  lit: BufferGeometry;
  glow?: BufferGeometry;
}

/** Smooth value noise in 3D (deterministic, for the hill shapes). */
function vnoise(x: number, y: number, z: number): number {
  const h = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}
/** A real-looking hill: an uneven dome (two octaves of noise), grass where it is gentle, bare rock where it is steep. */
function mound(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 4);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.22 * (vnoise(x * 1.8 + 3, y * 1.8, z * 1.8) - 0.5) * 2 + 0.08 * (vnoise(x * 5, y * 5 + 7, z * 5) - 0.5) * 2;
    x *= n; z *= n; y = Math.max(-0.05, y * n);
    p.setXYZ(i, x * 26, y * 20, z * 26);
  }
  g.computeVertexNormals();
  const nrm = g.getAttribute('normal');
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const steep = 1 - Math.min(1, Math.max(0, (nrm.getY(i) - 0.45) / 0.4));
    const lift = Math.min(1, p.getY(i) / 18);
    const speck = 0.85 + 0.3 * vnoise(p.getX(i) * 0.4, p.getY(i) * 0.4, p.getZ(i) * 0.4);
    const grass = [0.16 * speck, 0.24 * speck, 0.1 * speck], rock = [0.3 * speck, 0.29 * speck, 0.27 * speck];
    for (let k = 0; k < 3; k++) col[i * 3 + k] = (grass[k]! * (1 - steep * 0.8) + rock[k]! * steep * 0.8) * (0.7 + 0.3 * lift);
  }
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  boxProjectUV(g, 0.09);
  return g;
}

function corrugated(b: Builder, w: number, d: number, y: number, x = 0, z = 0): void {
  // mabati roof: two sloped sheets with ridges
  b.box(w + 0.4, 0.08, d / 2 + 0.3, P.mabati, x, y + 0.25, z + d / 4, -0.22, 0, 0);
  b.box(w + 0.4, 0.08, d / 2 + 0.3, 0x7d8592, x, y + 0.25, z - d / 4, 0.22, 0, 0);
}

const builders: Partial<Record<PropId, () => PropGeo>> = {
  pole: () => {
    const b = new Builder();
    b.cyl(0.11, 0.15, 7.5, P.wood, 0, 0, 0, 5);
    b.box(2.2, 0.12, 0.12, P.wood, 0, 6.6, 0);
    b.box(1.6, 0.1, 0.1, P.wood, 0, 5.9, 0);
    // wire span toward the next pole on this side (40 m)
    b.box(0.03, 0.03, 40, 0x111114, 0.9, 6.6, -20);
    b.box(0.03, 0.03, 40, 0x111114, -0.9, 6.6, -20);
    return { lit: b.build() };
  },
  lamp: () => {
    const b = new Builder();
    b.cyl(0.07, 0.1, 6, 0x2b2d33, 0, 0, 0, 5);
    b.box(0.1, 0.1, 1.5, 0x2b2d33, 0, 6, 0.55);
    const g = new Builder();
    g.box(0.42, 0.14, 0.6, P.sodium, 0, 5.82, 1.2);
    return { lit: b.build(), glow: g.build() };
  },
  kiosk: () => {
    const b = new Builder();
    b.box(2.6, 2.4, 2.4, P.paintGreen, 0, 0, 0);
    b.box(2.7, 0.35, 0.05, P.kerbYellow, 0, 1.55, 1.22);
    b.box(2.7, 0.2, 0.05, P.paintRed, 0, 0.9, 1.22);
    corrugated(b, 2.6, 2.4, 2.35);
    b.box(2.9, 0.05, 1.1, P.tarp, 0, 1.95, 1.75, 0.18);
    const g = new Builder();
    g.box(1.3, 0.8, 0.05, P.sodium, -0.3, 1.0, 1.23);
    return { lit: b.build(), glow: g.build() };
  },
  shop: () => {
    const b = new Builder();
    b.box(4.8, 3.2, 3.6, 0x8a7a62, 0, 0, 0);
    b.box(4.8, 0.5, 0.06, P.paintBlue, 0, 2.5, 1.83);
    b.box(4.8, 0.14, 1.4, P.wood, 0, 2.1, 2.4);
    for (const px of [-2.2, 2.2]) b.cyl(0.07, 0.07, 2.1, P.wood, px, 0, 3.0, 5);
    corrugated(b, 4.8, 3.6, 3.15);
    const g = new Builder();
    g.box(1.1, 1.2, 0.05, P.sodium, -1.5, 0.7, 1.84);
    g.box(1.1, 1.2, 0.05, P.sodium, 1.5, 0.7, 1.84);
    return { lit: b.build(), glow: g.build() };
  },
  rolex: () => {
    const b = new Builder();
    b.box(1.8, 0.9, 0.9, P.wood, 0, 0, 0);
    b.box(0.5, 0.4, 0.5, P.charcoal, 0.4, 0.9, 0);
    for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]] as const) b.cyl(0.04, 0.04, 2.2, P.wood, x, 0, z, 4);
    b.box(2.4, 0.05, 1.8, P.paintRed, 0, 2.2, 0, 0.1);
    const g = new Builder();
    g.box(0.4, 0.1, 0.4, P.ember, 0.4, 1.3, 0);
    return { lit: b.build(), glow: g.build() };
  },
  stall: () => {
    const b = new Builder();
    b.box(3.2, 0.8, 1.2, P.wood, 0, 0, 0.2);
    for (const [x, z] of [[-1.6, -0.5], [1.6, -0.5], [-1.6, 1.0], [1.6, 1.0]] as const) b.cyl(0.04, 0.04, 2.4, P.wood, x, 0, z, 4);
    b.box(3.6, 0.06, 2.0, P.tarp, 0, 2.4, 0.25, 0.14);
    b.blob(0.3, P.banana, -0.9, 0.95, 0.2, 1, 0.8, 1);
    b.blob(0.3, P.flame, 0, 0.95, 0.3, 1, 0.8, 1);
    b.blob(0.3, P.kerbYellow, 0.9, 0.95, 0.2, 1, 0.8, 1);
    return { lit: b.build() };
  },
  banana: () => {
    const b = new Builder();
    b.cyl(0.12, 0.2, 2.4, 0x6c7a3a, 0, 0, 0, 5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.box(0.5, 0.04, 2.4, i % 2 ? P.banana : 0x3b6e43, Math.sin(a) * 0.9, 2.5, Math.cos(a) * 0.9, 0.55, a, 0);
    }
    return { lit: b.build() };
  },
  tree: () => {
    const b = new Builder();
    b.cyl(0.18, 0.3, 3.2, P.trunk, 0, 0, 0, 5);
    b.blob(2.1, P.jacaranda, 0, 4.4, 0, 1.2, 0.8, 1.2);
    b.blob(1.5, P.flame, 1.2, 3.8, 0.4, 1, 0.8, 1);
    return { lit: b.build() };
  },
  sign: () => {
    const b = new Builder();
    for (const x of [-1.1, 1.1]) b.cyl(0.06, 0.06, 2.6, 0x2b2d33, x, 0, 0, 5);
    b.box(2.8, 1.1, 0.1, P.kerbYellow, 0, 1.6, 0);
    b.box(2.8, 0.18, 0.12, P.kerbBlack, 0, 1.6, 0.01);
    b.box(2.8, 0.18, 0.12, P.kerbBlack, 0, 2.5, 0.01);
    const g = new Builder();
    // painted "BODA STAGE" is suggested with glowing letter-blocks (no real text, no brand)
    for (let i = 0; i < 6; i++) g.box(0.28, 0.4, 0.04, P.bone, -1.05 + i * 0.42, 1.95, 0.08);
    return { lit: b.build(), glow: g.build() };
  },
  matatu: () => {
    const b = new Builder();
    b.box(2.0, 1.7, 5.2, P.matatu, 0, 0.5, 0);
    b.box(2.02, 0.3, 5.22, P.paintBlue, 0, 0.9, 0);
    for (const [x, z] of [[-0.95, -1.7], [0.95, -1.7], [-0.95, 1.7], [0.95, 1.7]] as const) b.cyl(0.4, 0.4, 0.3, 0x111114, x, 0.4, z, 8, 0, 0, Math.PI / 2);
    const g = new Builder();
    g.box(1.8, 0.5, 0.05, 0xbfe6ff, 0, 1.55, 2.62);
    g.box(0.25, 0.15, 0.05, P.ember, -0.8, 0.9, -2.62);
    g.box(0.25, 0.15, 0.05, P.ember, 0.8, 0.9, -2.62);
    return { lit: b.build(), glow: g.build() };
  },
  parkedBoda: () => {
    const b = new Builder();
    b.box(0.3, 0.45, 1.8, P.paintRed, 0, 0.35, 0);
    b.cyl(0.33, 0.33, 0.12, 0x0e0e12, 0, 0, 0.8, 8, 0, 0, Math.PI / 2);
    b.cyl(0.33, 0.33, 0.12, 0x0e0e12, 0, 0, -0.8, 8, 0, 0, Math.PI / 2);
    b.box(0.5, 0.1, 0.7, 0x222228, 0, 0.8, -0.2);
    b.box(0.6, 0.06, 0.06, 0x222228, 0, 1.0, 0.7);
    const g = new Builder();
    g.box(0.14, 0.14, 0.06, P.sodium, 0, 0.9, 0.95);
    return { lit: b.build(), glow: g.build() };
  },
  hill: () => ({ lit: mound() }),
};

/** HQ tier: which tileable PBR set each roadside thing wears (box-projected, tinted by its own colours). */
const SURFACE: Partial<Record<PropId, SurfaceSet>> = {
  houseA: 'plaster', houseB: 'plaster', shopA: 'plaster', shopB: 'plaster', shopC: 'plaster', shop: 'plaster',
  kiosk: 'metal', stall: 'wood', rolex: 'wood', pole: 'wood', log: 'bark',
  palm: 'leaf', oak: 'leaf', bush: 'leaf', maize: 'leaf', banana: 'leaf', tree: 'leaf',
};

/** Swaps a prop onto its PBR set when the HQ maps are loaded; null keeps the light Lambert look. */
function upgrade(geo: BufferGeometry, atlas: Texture | null, set: SurfaceSet): MeshStandardMaterial | null {
  const mat = hqMaterial(set);
  if (!mat) return null;
  if (!bakeAtlasToVertexColors(geo, atlas)) { mat.dispose(); return null; }
  boxProjectUV(geo, TILE[set]);
  return mat;
}

export class PropField {
  readonly group: Object3D;
  private meshes = new Map<PropId, { lit: InstancedMesh; glow?: InstancedMesh; cap: number }>();
  private lastKey = '';
  private tmp = new Object3D();
  private materials: (MeshLambertMaterial | MeshBasicMaterial | MeshStandardMaterial)[] = [];
  private geos: BufferGeometry[] = [];

  constructor(parent: Object3D, private theme: ThemeId, private ahead: number, private path: PathModel, private levelId = 0, private behind = 1) {
    this.group = new Object3D();
    const litMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glowMat = new MeshBasicMaterial({ vertexColors: true });
    // hills: smooth shading and the CC0 grass tile, tinted by their own grass and rock colours
    const hillMat = new MeshLambertMaterial({ vertexColors: true, map: assets.texture('grass') });
    this.materials.push(litMat, glowMat, hillMat);
    for (const id of Object.keys(CATALOG) as PropId[]) {
      const def = CATALOG[id];
      let lit: InstancedMesh | undefined;
      let glow: InstancedMesh | undefined;
      const src = def.model ? assets.raw(def.model.id) : null;
      const merged = src && def.model ? mergeStatic(src, def.model.fit) : null;
      const set = SURFACE[id];
      if (merged) {
        const hq = set ? upgrade(merged.geometry, merged.material.map, set) : null;
        const mat = hq ?? merged.material;
        if (hq) merged.material.dispose();
        this.materials.push(mat);
        this.geos.push(merged.geometry);
        lit = new InstancedMesh(merged.geometry, mat, def.cap);
      } else if (builders[id]) {
        const geo = builders[id]!();
        this.geos.push(geo.lit);
        const hq = set ? upgrade(geo.lit, null, set) : null;
        if (hq) this.materials.push(hq);
        const mat = id === 'hill' ? hillMat : litMat;
        lit = new InstancedMesh(geo.lit, hq ?? mat, def.cap);
        if (geo.glow) { this.geos.push(geo.glow); glow = new InstancedMesh(geo.glow, glowMat, def.cap); }
      }
      if (!lit) continue;
      for (const m of [lit, glow]) {
        if (!m) continue;
        m.instanceMatrix.setUsage(DynamicDrawUsage);
        m.frustumCulled = false;
        m.count = 0;
        this.group.add(m);
      }
      this.meshes.set(id, { lit, glow, cap: def.cap });
    }
    parent.add(this.group);
  }

  setTheme(theme: ThemeId): void {
    this.theme = theme;
    this.lastKey = '';
  }

  /** Rebuilds instance matrices only when the player crosses a segment boundary. */
  update(simZ: number): void {
    const seg = Math.floor(simZ / SEGMENT_LENGTH);
    const key = `${this.theme}:${seg}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    const counts = new Map<PropId, number>();
    for (let i = Math.max(0, seg - this.behind); i <= seg + this.ahead; i++) {
      for (const p of segmentLayout(i, this.theme)) {
        const entry = this.meshes.get(p.type);
        if (!entry) continue;
        const n = counts.get(p.type) ?? 0;
        if (n >= entry.cap) continue;
        counts.set(p.type, n + 1);
        const w = toThree(this.path, i * SEGMENT_LENGTH + p.z, p.x);
        const t = this.tmp;
        t.position.set(w.x, w.y + terrainOffset(this.levelId, i * SEGMENT_LENGTH + p.z, p.x), w.z);
        t.rotation.set(0, p.rotY + w.yaw, 0);
        t.scale.setScalar(p.scale);
        t.updateMatrix();
        entry.lit.setMatrixAt(n, t.matrix);
        entry.glow?.setMatrixAt(n, t.matrix);
      }
    }
    for (const [id, entry] of this.meshes) {
      const n = counts.get(id) ?? 0;
      entry.lit.count = n;
      entry.lit.instanceMatrix.needsUpdate = true;
      if (entry.glow) {
        entry.glow.count = n;
        entry.glow.instanceMatrix.needsUpdate = true;
      }
    }
  }

  /** Total draw calls contributed (visible instanced meshes). */
  get drawCalls(): number {
    let n = 0;
    for (const e of this.meshes.values()) {
      if (e.lit.count > 0) n++;
      if (e.glow && e.glow.count > 0) n++;
    }
    return n;
  }

  dispose(): void {
    for (const e of this.meshes.values()) {
      e.lit.dispose();
      e.glow?.dispose();
    }
    this.geos.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}