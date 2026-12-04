import { Sprite, SpriteMaterial, SphereGeometry, AdditiveBlending, BufferGeometry, CircleGeometry, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, Scene, Vector3 } from 'three';
import type { Level } from '../core/levels';
import type { PathModel } from '../world/path';
import { palette as P } from '../world/palette';
import type { Creatures } from './creatures';
import { toThree } from './road';
import { terrainOffset } from '../world/terrain';
import { assets } from '../assets/loader';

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

  /**
   * The black-spot moment: at every haunted junction one ghost walks into the headlight, into the rider's lane.
   * Ride in under the limit and it turns to the rider, bows its head and steps back to the verge, fading. Ride in fast
   * and it does not move aside: it rushes at the rider (the game adds the scare).
   */
  private crosser(zone: { at: number }, simZ: number, riderX: number, respected: boolean, t: number): { lat: number; z: number; sink: number; yaw: number } | null {
    const at = zone.at + 6;
    const rel = at - simZ;
    if (rel > 60 || rel < -6) return null;
    const walkIn = Math.min(1, Math.max(0, (60 - rel) / 30)); // from the left verge into the lane, as the rider comes near
    let lat = -8 + (riderX + 8) * walkIn;
    let z = at, sink = 0, yaw = Math.PI / 2; // walking across the road
    if (rel < 22) {
      yaw = 0; // turns to face the rider
      if (respected) {
        const k = Math.min(1, (22 - rel) / 12);
        sink = 0.25 * Math.min(1, k * 2); // bows
        lat = riderX + (-8.5 - riderX) * Math.max(0, k * 1.4 - 0.4); // and steps back to the verge
      } else {
        z = simZ + Math.max(1.2, rel * 0.45); // comes at the rider
      }
    }
    lat += Math.sin(t * 2) * 0.05;
    return { lat, z, sink, yaw };
  }

  update(simZ: number, t: number, inZone: boolean, dt: number, riderX = 0, respected = true): void {
    const L = this.level;
    let gi = 0, si = 0, nearest = Infinity;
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
          // they drift toward the road edge and back, as if waiting to cross
          const lat = side * (7.9 + (k % 2) * 0.9 - 0.8 * (0.5 + 0.5 * Math.sin(t * 0.35 + k * 1.7 + side)));
          nearest = Math.min(nearest, Math.abs(zz - simZ));
          const p = toThree(this.path, zz, lat);
          this.creatures.place('ghost', gi++, p.x, p.y + terrainOffset(L.id, zz, lat) + 0.25 + bob, p.z, p.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.sin(t + k) * 0.1, dt);
        }
      }
    }
    for (const zone of L.zones) {
      if ((zone.kind !== 'junction' && zone.kind !== 'roundabout') || gi >= this.creatures.capacity('ghost')) continue;
      const c = this.crosser(zone, simZ, riderX, respected, t);
      if (!c) continue;
      const p = toThree(this.path, c.z, c.lat);
      this.creatures.place('ghost', gi++, p.x, p.y + 0.15 - c.sink, p.z, p.yaw + Math.PI + c.yaw, dt);
    }
    this.creatures.finish('ghost');
    // seen from afar they are clear; up close they thin out, as if they were never there
    const fade = nearest < 10 ? 0.25 + 0.75 * (nearest / 10) : 1;
    this.creatures.ghostTick(t, fade * (inZone ? 1.15 : 1));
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

/** Stars and moon on a dome that follows the camera (no fog). */
export class Sky {
  readonly group = new Group();
  private starMat = new PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
  private geo = new BufferGeometry();
  // a real moon: the Solar System Scope map (CC-BY) on a sphere, with a soft halo
  private moonGeo = new SphereGeometry(7, 32, 16);
  private moonMat = new MeshBasicMaterial({ color: 0xfff6e0, fog: false, map: assets.texture('sky-moon') });
  private haloMat = new SpriteMaterial({ map: assets.texture('fx-wisp'), color: 0xdfe8ff, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, fog: false });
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
    const halo = new Sprite(this.haloMat);
    halo.scale.set(60, 60, 1);
    halo.position.copy(this.moon.position);
    this.group.add(pts, halo, this.moon);
    scene.add(this.group);
  }

  update(camPos: { x: number; z: number }, alpha: number, yaw: number): void {
    this.group.position.set(camPos.x, 0, camPos.z);
    this.group.rotation.y = yaw;
    this.starMat.opacity = alpha * 0.6; // the photographed sky has its own stars; these add a little twinkle
    this.haloMat.opacity = 0.55 * alpha;
    this.moon.visible = alpha > 0.12; // no moon in daylight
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

