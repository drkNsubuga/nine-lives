import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CircleGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type Scene,
} from 'three';
import { assets } from '../assets/loader';
import type { Level } from '../core/levels';
import { isRed } from '../core/zones';
import { CHECK_TIME, GATE_BEFORE } from '../core/sim';
import { HUMP_DEPTH, humpsFor } from '../core/humps';
import type { PathModel } from '../world/path';
import { mergeStatic } from './models';
import { Builder } from './geo';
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
  /** Checkpoint booms: pivot groups that swing up when the officer opens the road. */
  private booms: { pivot: Group; up: number }[] = [];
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
    const islands: Matrix4[] = [];
    for (const z of level.zones) {
      if (z.kind === 'school' || z.kind === 'zebra') {
        for (const side of [-1, 1]) signs.push(mat(path, z.at - 2, side * 7.4, side > 0 ? 0 : 0));
      }
      if (z.kind === 'zebra') {
        const mid = z.at + z.length * 0.5;
        for (let i = -7; i <= 7; i++) zebraStripes.push(mat(path, mid, i * 0.85));
      }
      if (z.kind === 'school') lines.push(mat(path, z.at, -3));
      if (z.kind === 'roundabout') {
        // zebra stripes on the entry and exit, a stop line, and a painted central island (centre line) with kerb bands
        for (const dz of [6, z.length - 6]) for (let i = -7; i <= 7; i++) zebraStripes.push(mat(path, z.at + dz, i * 0.85));
        lines.push(mat(path, z.at + 2, -3));
        islands.push(mat(path, z.at + z.length * 0.5, 0));
      }
    }
    if (islands.length) {
      const ib = new Builder();
      ib.box(1.2, 0.3, 30, 0x4a4d52, 0, 0, 0); // the island: a low kerb across the middle of the circle
      for (let i = 0; i < 10; i++) ib.box(1.3, 0.06, 1.5, i % 2 ? 0xf2efe6 : 0xd8261c, 0, 0.3, -13.5 + i * 3); // red and white kerb paint
      const islandGeo = ib.build();
      const islandMat = new MeshBasicMaterial({ vertexColors: true });
      this.geos.push(islandGeo);
      this.mats.push(islandMat);
      const im = new InstancedMesh(islandGeo, islandMat, islands.length);
      islands.forEach((m, i) => im.setMatrixAt(i, m));
      im.frustumCulled = false;
      this.group.add(im);
      this.calls++;
    }
    void signs; // drawn warning signs now come from render/signs.ts (real symbols)

    // police checkpoints: a red and white boom across the whole road, cones along the centre line and the kerb before it,
    // barriers on the verges so nobody rides round it
    const cones: Matrix4[] = [];
    const barriers: Matrix4[] = [];
    // painted boom: unlit, so the red and white bands read in the headlight at night (two draw calls per checkpoint)
    const paintMat = new MeshBasicMaterial({ vertexColors: true });
    const postGeo = new Builder().box(0.35, 1.3, 0.35, 0xf2efe6, 0, 0, 0).box(0.4, 0.3, 0.4, 0xd8261c, 0, 1.3, 0).build();
    const armB = new Builder();
    for (let i = 0; i < 12; i++) armB.box(1.1, 0.16, 0.16, i % 2 ? 0xf2efe6 : 0xd8261c, 0.55 + i * 1.1, -0.08, 0); // over all four lanes
    const armGeo = armB.build();
    this.geos.push(postGeo, armGeo);
    this.mats.push(paintMat);
    for (const cp of level.checkpoints) {
      const boom = cp - GATE_BEFORE;
      for (const ds of [-22, -18, -14, -10, -7]) cones.push(mat(path, boom + ds, -0.4), mat(path, boom + ds, -6.3));
      barriers.push(mat(path, boom, -7.6, Math.PI / 2), mat(path, boom, 7.6, Math.PI / 2));
      const p = toThree(path, boom, -6.6);
      const root = new Group();
      root.position.set(p.x, p.y, p.z);
      root.rotation.y = p.yaw;
      root.add(new Mesh(postGeo, paintMat));
      const pivot = new Group();
      pivot.position.y = 1.15;
      pivot.add(new Mesh(armGeo, paintMat));
      root.add(pivot);
      this.group.add(root);
      this.booms.push({ pivot, up: 0 });
    }
    addInstances('cone', { height: 0.9 }, cones);
    addInstances('barrier', { length: 3 }, barriers);

    // speed humps: a low rounded ridge across all four lanes, painted in yellow and black bands (one draw call for all)
    const humps = humpsFor(level);
    if (humps.length) {
      const hb = new Builder();
      for (let i = 0; i < 14; i++) {
        const x = -6.3 + 0.45 + i * 0.9;
        const col = i % 2 ? 0x111114 : 0xe8b923;
        hb.box(0.9, 0.06, HUMP_DEPTH, col, x, 0, 0);
        hb.box(0.9, 0.06, HUMP_DEPTH * 0.6, col, x, 0.06, 0);
      }
      const humpGeo = hb.build();
      const humpMat = new MeshBasicMaterial({ vertexColors: true });
      this.geos.push(humpGeo);
      this.mats.push(humpMat);
      const im = new InstancedMesh(humpGeo, humpMat, humps.length);
      humps.forEach((z, i) => im.setMatrixAt(i, mat(path, z, 0)));
      im.frustumCulled = false;
      this.group.add(im);
      this.calls++;
    }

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

  /** Booms swing up (over about a second) once the rider has waited at them. */
  gates(gateT: readonly number[], dt: number): void {
    this.booms.forEach((b, i) => {
      const want = (gateT[i] ?? 0) >= CHECK_TIME ? 1 : 0;
      b.up += Math.sign(want - b.up) * Math.min(Math.abs(want - b.up), dt * 1.2);
      b.pivot.rotation.z = b.up * 1.35;
    });
  }

  get drawCalls(): number {
    return this.calls + this.lamps.length + this.booms.length * 2;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}

export { ID, ONE, AdditiveBlending, BoxGeometry };
