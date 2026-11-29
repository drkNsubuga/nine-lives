import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type BufferGeometry } from 'three';
import type { Hazard } from '../core/sim';
import type { SpawnKind } from '../core/levels';
import { palette as P } from '../world/palette';
import { Builder } from './geo';

interface Parts {
  lit?: BufferGeometry;
  glow?: BufferGeometry;
}

function bike(b: Builder, g: Builder, riders: number, load: boolean, headlightColor: number, big = false): void {
  b.box(0.34, 0.5, 1.9, load ? P.paintBlue : 0x6a2a24, 0, 0.35, 0);
  b.cyl(0.36, 0.36, 0.14, 0x0e0e12, 0, 0, 0.85, 10, 0, 0, Math.PI / 2);
  b.cyl(0.36, 0.36, 0.14, 0x0e0e12, 0, 0, -0.85, 10, 0, 0, Math.PI / 2);
  for (let i = 0; i < riders; i++) {
    const z = 0.4 - i * 0.42;
    b.box(0.5, 0.62, 0.26, i % 2 ? 0x2a2438 : 0x1a1c2a, 0, 0.9 + (load ? 0.05 * i : 0), z);
    b.blob(0.17, i === 0 ? P.kerbYellow : 0x3d3a52, 0, 1.68 + (load ? 0.05 * i : 0), z + 0.02);
  }
  if (load) b.box(0.9, 0.6, 0.5, P.tarp, 0, 0.5, -0.9); // sack of matooke on the back
  const s = big ? 0.32 : 0.16;
  g.box(s, s, 0.06, headlightColor, 0, 0.95, 0.98);
}

const parts: Record<SpawnKind, () => Parts> = {
  pothole: () => {
    const b = new Builder();
    b.cyl(1.35, 1.35, 0.03, 0x4a4430, 0, 0, 0, 10); // patched rim
    b.cyl(1.05, 1.05, 0.05, 0x06070a, 0, 0, 0, 10); // dark hole
    return { lit: b.build() };
  },
  overloaded: () => {
    const b = new Builder(), g = new Builder();
    bike(b, g, 4, true, P.sodium);
    return { lit: b.build(), glow: g.build() };
  },
  wrongway: () => {
    const b = new Builder(), g = new Builder();
    bike(b, g, 1, false, 0xfff4d0, true);
    g.box(0.5, 0.2, 0.06, 0xfff4d0, 0, 1.2, 1.0); // bright headlight bar
    return { lit: b.build(), glow: g.build() };
  },
  pedestrian: () => {
    const g = new Builder();
    // pale silhouette: no face, no detail
    g.cyl(0.26, 0.34, 1.35, 0xcfeee8, 0, 0, 0, 7);
    g.blob(0.22, 0xe6f6f2, 0, 1.6, 0);
    return { glow: g.build() };
  },
  helmet: () => {
    const g = new Builder();
    g.blob(0.45, P.sodium, 0, 0.9, 0, 1, 0.75, 1.1);
    g.box(0.7, 0.07, 0.5, 0xffe3a0, 0, 0.72, 0.05);
    return { glow: g.build() };
  },
};

const POOL: Record<SpawnKind, number> = { pothole: 8, overloaded: 5, wrongway: 5, pedestrian: 5, helmet: 5 };
const HEADING: Record<SpawnKind, number> = { pothole: 0, overloaded: Math.PI, wrongway: 0, pedestrian: 0, helmet: 0 };

export class Hazards {
  readonly group = new Group();
  private pools = new Map<SpawnKind, Group[]>();
  private geos: BufferGeometry[] = [];
  private mats: (MeshLambertMaterial | MeshBasicMaterial)[] = [];
  private live = 0;

  constructor() {
    const lit = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glow = new MeshBasicMaterial({ vertexColors: true });
    this.mats.push(lit, glow);
    for (const kind of Object.keys(POOL) as SpawnKind[]) {
      const p = parts[kind]();
      if (p.lit) this.geos.push(p.lit);
      if (p.glow) this.geos.push(p.glow);
      const pool: Group[] = [];
      for (let i = 0; i < POOL[kind]; i++) {
        const g = new Group();
        const inner = new Group();
        inner.rotation.y = HEADING[kind];
        if (p.lit) inner.add(new Mesh(p.lit, lit));
        if (p.glow) inner.add(new Mesh(p.glow, glow));
        g.add(inner);
        g.visible = false;
        this.group.add(g);
        pool.push(g);
      }
      this.pools.set(kind, pool);
    }
  }

  update(hazards: readonly Hazard[], t: number): void {
    const used = new Map<SpawnKind, number>();
    let live = 0;
    for (const h of hazards) {
      const pool = this.pools.get(h.kind)!;
      const i = used.get(h.kind) ?? 0;
      if (i >= pool.length) continue;
      used.set(h.kind, i + 1);
      const m = pool[i]!;
      m.visible = !(h.done && h.kind === 'helmet');
      m.position.set(h.x, h.kind === 'helmet' ? 0.2 + Math.sin(t * 3 + h.id) * 0.12 : 0, -h.z);
      m.rotation.y = h.kind === 'helmet' ? t * 1.5 : h.kind === 'pedestrian' ? 0 : 0;
      if (h.kind === 'pedestrian') m.rotation.z = Math.sin(t * 6 + h.id) * 0.05; // a slight sway
      if (m.visible) live++;
    }
    for (const [kind, pool] of this.pools) {
      for (let i = used.get(kind) ?? 0; i < pool.length; i++) pool[i]!.visible = false;
    }
    this.live = live;
  }

  get drawCalls(): number {
    return this.live * 2;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}
