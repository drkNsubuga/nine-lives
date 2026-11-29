import { AdditiveBlending, BufferGeometry, CircleGeometry, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, Scene, Vector3 } from 'three';
import type { Level } from '../core/levels';
import type { PathModel } from '../world/path';
import { palette as P } from '../world/palette';
import type { Creatures } from './creatures';
import { toThree } from './road';
import { terrainOffset } from '../world/terrain';

/** Haunted junction visuals: teal glow strips at both ends and bobbing ghost figures at the roadside. */
export class Ghosts {
  readonly group = new Group();
  private strips: InstancedMesh;
  private stripMat: MeshBasicMaterial;
  private stripGeo: BufferGeometry;
  private level: Level;

  constructor(scene: Scene, level: Level, private path: PathModel, private creatures: Creatures) {
    this.level = level;
    this.stripGeo = new PlaneGeometry(9.6, 0.5);
    this.stripGeo.rotateX(-Math.PI / 2);
    this.stripMat = new MeshBasicMaterial({ color: P.ghost, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false });
    this.strips = new InstancedMesh(this.stripGeo, this.stripMat, 16);
    this.strips.frustumCulled = false;
    this.strips.count = 0;
    this.group.add(this.strips);
    scene.add(this.group);
  }

  update(simZ: number, t: number, inZone: boolean, dt: number): void {
    const L = this.level;
    let gi = 0, si = 0;
    const q = new Quaternion(), e = new Euler(), one = new Vector3(1, 1, 1);
    this.creatures.begin('ghost');
    for (const zone of L.zones) {
      const end = zone.at + zone.length;
      if (end < simZ - 20 || zone.at > simZ + 170) continue;
      for (const z of [zone.at, end]) {
        if (si >= 16) break;
        const p = toThree(this.path, z, 0);
        q.setFromEuler(e.set(0, p.yaw, 0));
        this.strips.setMatrixAt(si++, new Matrix4().compose(new Vector3(p.x, p.y + 0.05, p.z), q, one));
      }
      for (const [k, zz] of [zone.at + 4, zone.at + zone.length * 0.5, end - 4].entries()) {
        for (const side of [-1, 1]) {
          if (gi >= this.creatures.capacity('ghost')) break;
          const bob = Math.sin(t * 1.3 + k * 2 + side) * 0.3;
          const lat = side * (6.4 + (k % 2) * 0.9);
          const p = toThree(this.path, zz, lat);
          this.creatures.place('ghost', gi++, p.x, p.y + terrainOffset(L.id, zz, lat) + 0.25 + bob, p.z, p.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.sin(t + k) * 0.1, dt);
        }
      }
    }
    this.creatures.finish('ghost');
    this.strips.count = si;
    this.strips.instanceMatrix.needsUpdate = true;
    this.stripMat.opacity = inZone ? 0.65 + Math.sin(t * 3) * 0.2 : 0.5;
  }

  get drawCalls(): number {
    return this.strips.count > 0 ? 1 : 0;
  }

  dispose(): void {
    this.stripGeo.dispose();
    this.stripMat.dispose();
    this.group.removeFromParent();
  }
}

/** Rain streak points following the player (Rainy Ridge). */
export class Rain {
  readonly points: Points;
  private pos: Float32BufferAttribute;
  private geo = new BufferGeometry();
  private mat = new PointsMaterial({ color: 0x9ac4d0, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false });
  private n: number;

  constructor(scene: Scene, count: number) {
    this.n = count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 40;
      arr[i * 3 + 1] = Math.random() * 14;
      arr[i * 3 + 2] = -Math.random() * 60 + 20;
    }
    this.pos = new Float32BufferAttribute(arr, 3);
    this.geo.setAttribute('position', this.pos);
    this.points = new Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.visible = count > 0;
    scene.add(this.points);
  }

  /** Follows the bike's world position and heading. */
  update(x: number, z: number, yaw: number, dt: number, y = 0): void {
    if (!this.points.visible) return;
    const a = this.pos.array as Float32Array;
    for (let i = 0; i < this.n; i++) {
      let y = a[i * 3 + 1]! - 18 * dt;
      if (y < 0) y += 14;
      a[i * 3 + 1] = y;
    }
    this.points.position.set(x, y, z);
    this.points.rotation.y = yaw;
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

/** Stars and moon on a dome that follows the camera (no fog). */
export class Sky {
  readonly group = new Group();
  private starMat = new PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
  private geo = new BufferGeometry();
  private moonGeo = new CircleGeometry(7, 28);
  private moonMat = new MeshBasicMaterial({ color: 0xf3ecd2, fog: false });
  private moon: Mesh;

  constructor(scene: Scene, count: number) {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * 0.45 * Math.PI + 0.12;
      const r = 300;
      arr[i * 3] = Math.cos(th) * Math.sin(ph) * r;
      arr[i * 3 + 1] = Math.cos(ph) * r;
      arr[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
    }
    this.geo.setAttribute('position', new Float32BufferAttribute(arr, 3));
    const pts = new Points(this.geo, this.starMat);
    pts.frustumCulled = false;
    this.moon = new Mesh(this.moonGeo, this.moonMat);
    this.moon.position.set(-90, 110, -260);
    this.group.add(pts, this.moon);
    scene.add(this.group);
  }

  update(camPos: { x: number; z: number }, alpha: number, yaw: number): void {
    this.group.position.set(camPos.x, 0, camPos.z);
    this.group.rotation.y = yaw;
    this.starMat.opacity = alpha;
    this.moon.lookAt(camPos.x, 8, camPos.z);
  }

  dispose(): void {
    this.geo.dispose();
    this.starMat.dispose();
    this.moonGeo.dispose();
    this.moonMat.dispose();
    this.group.removeFromParent();
  }
}

