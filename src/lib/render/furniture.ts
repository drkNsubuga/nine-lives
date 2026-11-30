import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CircleGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type Scene,
} from 'three';
import { assets } from '../assets/loader';
import type { Level } from '../core/levels';
import { isRed } from '../core/zones';
import type { PathModel } from '../world/path';
import { mergeStatic } from './models';
import { toThree } from './road';

const ID = new Quaternion();
const ONE = new Vector3(1, 1, 1);

function mat(path: PathModel, s: number, lat: number, yawExtra = 0, y = 0, scale = 1): Matrix4 {
  const p = toThree(path, s, lat);
  return new Matrix4().compose(new Vector3(p.x, p.y + y, p.z), new Quaternion().setFromEuler(new Euler(0, p.yaw + yawExtra, 0)), new Vector3(scale, scale, scale));
}

/** Traffic lights, stop lines, zebra crossings, warning signs and police-checkpoint cones. Static, instanced, built once per level. */
export class Furniture {
  readonly group = new Group();
  private geos: BufferGeometry[] = [];
  private mats: MeshBasicMaterial[] = [];
  private lamps: { red: Mesh; green: Mesh; cycle: number; redFor: number }[] = [];
  private calls = 0;

  constructor(scene: Scene, level: Level, path: PathModel) {
    const addInstances = (id: string, fit: { length?: number; height?: number }, mats: Matrix4[]) => {
      const src = assets.raw(id);
      if (!src || mats.length === 0) return;
      const m = mergeStatic(src, fit);
      if (!m) return;
      this.geos.push(m.geometry);
      const im = new InstancedMesh(m.geometry, m.material, mats.length);
      mats.forEach((x, i) => im.setMatrixAt(i, x));
      im.frustumCulled = false;
      this.group.add(im);
      this.calls++;
    };

    // signals: light poles on both sides and a stop line
    const poles: Matrix4[] = [];
    const lines: Matrix4[] = [];
    const discGeo = new CircleGeometry(0.42, 14);
    const redMat = new MeshBasicMaterial({ color: 0xff2a1a });
    const greenMat = new MeshBasicMaterial({ color: 0x35ff7a });
    this.geos.push(discGeo);
    this.mats.push(redMat, greenMat);
    for (const sig of level.signals) {
      for (const side of [-1, 1]) poles.push(mat(path, sig.at + 1, side * 7.4, side > 0 ? 0 : 0));
      lines.push(mat(path, sig.at, -3)); // stop line across the two forward lanes
      for (const side of [-1, 1]) {
        const p = toThree(path, sig.at + 1, side * 7.2);
        const red = new Mesh(discGeo, redMat), green = new Mesh(discGeo, greenMat);
        for (const d of [red, green]) { d.position.set(p.x, p.y + (d === red ? 5.2 : 4.5), p.z); d.rotation.y = p.yaw; this.group.add(d); }
        this.lamps.push({ red, green, cycle: sig.cycle, redFor: sig.red });
      }
    }
    addInstances('trafficlight', { height: 5.8 }, poles);

    // warning signs at the start of school and zebra zones, and stop lines
    const signs: Matrix4[] = [];
    const zebraStripes: Matrix4[] = [];
    for (const z of level.zones) {
      if (z.kind === 'school' || z.kind === 'zebra') {
        for (const side of [-1, 1]) signs.push(mat(path, z.at - 2, side * 7.4, side > 0 ? 0 : 0));
      }
      if (z.kind === 'zebra') {
        const mid = z.at + z.length * 0.5;
        for (let i = -7; i <= 7; i++) zebraStripes.push(mat(path, mid, i * 0.85));
      }
      if (z.kind === 'school') lines.push(mat(path, z.at, -3));
    }
    void signs; // drawn warning signs now come from render/signs.ts (real symbols)

    // police checkpoints: cones in the lane before the car, barriers beside it
    const cones: Matrix4[] = [];
    const barriers: Matrix4[] = [];
    for (const cp of level.checkpoints) {
      for (const [ds, lat] of [[-9, -3], [-7, -2.2], [-5, -1.6], [-9, 0.6], [-6, 1.2], [4, -1.5], [6, -2.5]] as const) cones.push(mat(path, cp + ds, lat));
      barriers.push(mat(path, cp - 11, 1.8, Math.PI / 2), mat(path, cp - 11, 3.9, Math.PI / 2));
    }
    addInstances('cone', { height: 0.9 }, cones);
    addInstances('barrier', { length: 3 }, barriers);

    // painted stop lines and zebra stripes
    const lineGeo = new PlaneGeometry(6, 0.45); lineGeo.rotateX(-Math.PI / 2);
    const stripeGeo = new PlaneGeometry(0.5, 3.2); stripeGeo.rotateX(-Math.PI / 2);
    const paint = new MeshBasicMaterial({ color: 0xece6d8 });
    this.geos.push(lineGeo, stripeGeo);
    this.mats.push(paint);
    for (const [geo, list] of [[lineGeo, lines], [stripeGeo, zebraStripes]] as const) {
      if (list.length === 0) continue;
      const im = new InstancedMesh(geo, paint, list.length);
      list.forEach((m, i) => { m.setPosition(m.elements[12]!, m.elements[13]! + 0.025, m.elements[14]!); im.setMatrixAt(i, m); });
      im.frustumCulled = false;
      this.group.add(im);
      this.calls++;
    }
    scene.add(this.group);
  }

  /** Lights follow the same deterministic clock as the sim. */
  update(simTime: number): void {
    for (const l of this.lamps) {
      const red = isRed(simTime, l.cycle, l.redFor);
      l.red.visible = red;
      l.green.visible = !red;
    }
  }

  get drawCalls(): number {
    return this.calls + this.lamps.length;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}

export { ID, ONE, AdditiveBlending, BoxGeometry };
