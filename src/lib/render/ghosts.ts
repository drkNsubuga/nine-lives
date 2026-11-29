import {
  AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, Scene, SphereGeometry, type BufferAttribute,
} from 'three';
import type { Level } from '../core/levels';
import { palette as P } from '../world/palette';
import { Builder } from './geo';

/** Haunted junction visuals: teal glow strips at both ends and bobbing ghosts at the roadside. */
export class Ghosts {
  readonly group = new Group();
  private ghosts: InstancedMesh;
  private strips: InstancedMesh;
  private ghostMat: MeshBasicMaterial;
  private stripMat: MeshBasicMaterial;
  private tmp = new Object3D();
  private geos: BufferGeometry[] = [];
  private level: Level;

  constructor(scene: Scene, level: Level) {
    this.level = level;
    const g = new Builder();
    g.cone(0.55, 1.8, 0xffffff, 0, 0, 0, 7);
    g.blob(0.3, 0xffffff, 0, 2.0, 0);
    const ghostGeo = g.build();
    const stripGeo = new PlaneGeometry(9.6, 0.5);
    stripGeo.rotateX(-Math.PI / 2);
    this.geos.push(ghostGeo, stripGeo);
    this.ghostMat = new MeshBasicMaterial({ vertexColors: true, color: P.ghost, transparent: true, opacity: 0.5, depthWrite: false });
    this.stripMat = new MeshBasicMaterial({ color: P.ghost, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false });
    this.ghosts = new InstancedMesh(ghostGeo, this.ghostMat, 16);
    this.strips = new InstancedMesh(stripGeo, this.stripMat, 8);
    this.ghosts.frustumCulled = false;
    this.strips.frustumCulled = false;
    this.ghosts.count = 0;
    this.strips.count = 0;
    this.group.add(this.ghosts, this.strips);
    scene.add(this.group);
  }

  setLevel(level: Level): void {
    this.level = level;
  }

  /** `inZone` pulses the strips brighter. */
  update(simZ: number, t: number, inZone: boolean): void {
    const L = this.level;
    let gi = 0, si = 0;
    for (const start of L.zones) {
      const end = start + L.zoneLength;
      if (end < simZ - 20 || start > simZ + 170) continue;
      for (const z of [start, end]) {
        if (si < 8) {
          this.tmp.position.set(0, 0.04, -z);
          this.tmp.rotation.set(0, 0, 0);
          this.tmp.scale.set(1, 1, 1);
          this.tmp.updateMatrix();
          this.strips.setMatrixAt(si++, this.tmp.matrix);
        }
      }
      for (const [k, zz] of [start + 4, start + L.zoneLength * 0.5, end - 4].entries()) {
        for (const side of [-1, 1]) {
          if (gi >= 16) break;
          const bob = Math.sin(t * 1.3 + k * 2 + side) * 0.35;
          this.tmp.position.set(side * (6.2 + (k % 2) * 0.8), 0.6 + bob, -zz);
          this.tmp.rotation.set(0, side > 0 ? -0.6 : 0.6, Math.sin(t + k) * 0.06);
          this.tmp.scale.setScalar(1);
          this.tmp.updateMatrix();
          this.ghosts.setMatrixAt(gi++, this.tmp.matrix);
        }
      }
    }
    this.ghosts.count = gi;
    this.strips.count = si;
    this.ghosts.instanceMatrix.needsUpdate = true;
    this.strips.instanceMatrix.needsUpdate = true;
    this.stripMat.opacity = inZone ? 0.65 + Math.sin(t * 3) * 0.2 : 0.5;
    this.ghostMat.opacity = inZone ? 0.62 : 0.42;
  }

  get drawCalls(): number {
    return (this.ghosts.count > 0 ? 1 : 0) + (this.strips.count > 0 ? 1 : 0);
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.ghostMat.dispose();
    this.stripMat.dispose();
    this.group.removeFromParent();
  }
}

/** Rain streak points following the player (Rainy Ridge). */
export class Rain {
  readonly points: Points;
  private pos: BufferAttribute;
  private geo = new BufferGeometry();
  private mat = new PointsMaterial({ color: 0x9ac4d0, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false });
  private n: number;

  constructor(scene: Scene, count: number) {
    this.n = count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 40;
      arr[i * 3 + 1] = Math.random() * 14;
      arr[i * 3 + 2] = -Math.random() * 60;
    }
    this.pos = new Float32BufferAttribute(arr, 3);
    this.geo.setAttribute('position', this.pos);
    this.points = new Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.visible = count > 0;
    scene.add(this.points);
  }

  update(simZ: number, dt: number): void {
    if (!this.points.visible) return;
    const a = this.pos.array as Float32Array;
    for (let i = 0; i < this.n; i++) {
      let y = a[i * 3 + 1]! - 18 * dt;
      if (y < 0) y += 14;
      a[i * 3 + 1] = y;
    }
    this.points.position.z = -simZ;
    this.pos.needsUpdate = true;
  }

  setVisible(v: boolean): void {
    this.points.visible = v && this.n > 0;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.points.removeFromParent();
  }
}

/** Stars and moon on a fixed dome that follows the camera (no fog). */
export class Sky {
  readonly group = new Group();
  private starMat = new PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
  private geo = new BufferGeometry();
  private moon: Mesh;
  private moonGeo = new SphereGeometry(7, 12, 8);
  private moonMat = new MeshBasicMaterial({ color: 0xf3ecd2, fog: false });

  constructor(scene: Scene, count: number) {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * 0.45 * Math.PI + 0.12;
      const r = 300;
      arr[i * 3] = Math.cos(th) * Math.sin(ph) * r;
      arr[i * 3 + 1] = Math.cos(ph) * r;
      arr[i * 3 + 2] = -Math.abs(Math.sin(th) * Math.sin(ph) * r);
    }
    this.geo.setAttribute('position', new Float32BufferAttribute(arr, 3));
    const pts = new Points(this.geo, this.starMat);
    pts.frustumCulled = false;
    this.moon = new Mesh(this.moonGeo, this.moonMat);
    this.moon.position.set(-90, 110, -260);
    this.group.add(pts, this.moon);
    scene.add(this.group);
  }

  update(camPos: { x: number; z: number }, alpha: number): void {
    this.group.position.set(camPos.x, 0, camPos.z);
    this.starMat.opacity = alpha;
    this.moonMat.color.set(new Color(0xf3ecd2).lerp(new Color(0xffe2b0), 1 - alpha));
  }

  dispose(): void {
    this.geo.dispose();
    this.starMat.dispose();
    this.moonGeo.dispose();
    this.moonMat.dispose();
    this.group.removeFromParent();
  }
}

export { Matrix4 };
