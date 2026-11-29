import {
  BufferGeometry, CircleGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, Vector3, Euler, type Scene,
} from 'three';
import type { Level, SurfaceId } from '../core/levels';
import { mulberry32 } from '../core/rng';
import { toWorld, type PathModel } from '../world/path';
import type { Theme } from '../world/themes';
import { palette as P } from '../world/palette';

const SLICE = 4;
const BEHIND = 24;
const AHEAD = 200;
const HALF = 4.8;
const VERGE = 46;

export const SURFACE_COLOR: Record<SurfaceId, number> = {
  tarmac: 0x23262f, wet: 0x161c23, potholed: 0x2b2d34, murram: 0x7a3a22, mud: 0x3b2819, gravel: 0x6a6157,
};
const MARKED: Record<SurfaceId, boolean> = { tarmac: true, wet: true, potholed: true, murram: false, mud: false, gravel: false };

/** Three world position of road coordinates (s, lateral). Three z = -sim z. */
export function toThree(m: PathModel, s: number, lateral: number): { x: number; z: number; yaw: number } {
  const p = toWorld(m, s, lateral);
  return { x: p.x, z: -p.z, yaw: -p.heading };
}

function ribbon(m: PathModel, level: Level, from: number, to: number, innerLat: number, outerLat: number, color: (s: number) => Color, y: number): BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  let n = 0;
  for (let s = from; s <= to + 1e-6; s += SLICE) {
    const a = toThree(m, s, innerLat), b = toThree(m, s, outerLat);
    const c = color(s);
    pos.push(a.x, y, a.z, b.x, y, b.z);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (n > 0) {
      const i = n * 2;
      idx.push(i - 2, i - 1, i, i - 1, i + 1, i);
    }
    n++;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // ensure up-facing normals regardless of winding
  const nrm = g.getAttribute('normal');
  for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
  return g;
}

/** Whole-level road ribbon built once: surface colours per section, lane dashes, pothole and puddle decals. */
export class Road {
  readonly group = new Group();
  private geos: BufferGeometry[] = [];
  private mats: (MeshBasicMaterial | MeshLambertMaterial)[] = [];
  private ground: MeshLambertMaterial;
  private tarmac: MeshLambertMaterial;
  private drawn = 0;

  constructor(scene: Scene, private level: Level, private path: PathModel, theme: Theme) {
    const from = -BEHIND;
    const to = level.length + AHEAD;
    const secOf = (s: number) => level.sections.find((x) => s >= x.from && s < x.to) ?? level.sections.at(-1)!;
    this.tarmac = new MeshLambertMaterial({ vertexColors: true });
    this.ground = new MeshLambertMaterial({ vertexColors: true });
    this.mats.push(this.tarmac, this.ground);
    const roadGeo = ribbon(path, level, from, to, -HALF, HALF, (s) => new Color(SURFACE_COLOR[secOf(s).surface]), 0);
    const gc = new Color(theme.ground);
    const farGc = gc.clone().multiplyScalar(0.55);
    const left = ribbon(path, level, from, to, -VERGE, -HALF, () => gc, -0.03);
    const right = ribbon(path, level, from, to, HALF, VERGE, () => gc, -0.03);
    void farGc;
    this.geos.push(roadGeo, left, right);
    const road = new Mesh(roadGeo, this.tarmac);
    road.frustumCulled = false;
    const l = new Mesh(left, this.ground), r = new Mesh(right, this.ground);
    l.frustumCulled = false; r.frustumCulled = false;
    this.group.add(road, l, r);

    // lane dashes and edge lines on marked surfaces
    const dashGeo = new PlaneGeometry(0.16, 3.2);
    dashGeo.rotateX(-Math.PI / 2);
    const edgeGeo = new PlaneGeometry(0.2, 8);
    edgeGeo.rotateX(-Math.PI / 2);
    this.geos.push(dashGeo, edgeGeo);
    const dashMat = new MeshBasicMaterial({ color: P.bone });
    const edgeMat = new MeshBasicMaterial({ color: P.kerbYellow });
    this.mats.push(dashMat, edgeMat);
    const dashPos: Matrix4[] = [], edgePos: Matrix4[] = [];
    const q = new Quaternion(), e = new Euler(), one = new Vector3(1, 1, 1);
    for (let s = 0; s < level.length + 120; s += 8) {
      if (!MARKED[secOf(s).surface]) continue;
      for (const lat of [-1.5, 1.5]) {
        const p = toThree(path, s + 1.6, lat);
        q.setFromEuler(e.set(0, p.yaw, 0));
        dashPos.push(new Matrix4().compose(new Vector3(p.x, 0.02, p.z), q, one));
      }
      for (const lat of [-4.55, 4.55]) {
        const p = toThree(path, s + 4, lat);
        q.setFromEuler(e.set(0, p.yaw, 0));
        edgePos.push(new Matrix4().compose(new Vector3(p.x, 0.02, p.z), q, one));
      }
    }
    for (const [geo, mat, list] of [[dashGeo, dashMat, dashPos], [edgeGeo, edgeMat, edgePos]] as const) {
      const im = new InstancedMesh(geo, mat, Math.max(1, list.length));
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.frustumCulled = false;
      this.group.add(im);
    }

    // decals: dark pot-holes on broken tarmac, puddles on wet and muddy sections
    const rng = mulberry32(level.id * 7919);
    const holeGeo = new CircleGeometry(0.7, 9);
    holeGeo.rotateX(-Math.PI / 2);
    this.geos.push(holeGeo);
    const holeMat = new MeshBasicMaterial({ color: 0x07080b });
    const puddleMat = new MeshBasicMaterial({ color: 0x6f8aa0, transparent: true, opacity: 0.35, depthWrite: false });
    this.mats.push(holeMat, puddleMat);
    const holes: Matrix4[] = [], puddles: Matrix4[] = [];
    for (const sec of level.sections) {
      const density = sec.surface === 'potholed' ? 0.5 : sec.surface === 'wet' || sec.surface === 'mud' ? 0.35 : sec.surface === 'gravel' ? 0.2 : 0;
      for (let s = sec.from; s < sec.to; s += 6) {
        if (rng.next() > density) continue;
        const lat = (rng.next() - 0.5) * 8.4;
        const p = toThree(path, s, lat);
        const sc = 0.6 + rng.next() * 1.4;
        const m = new Matrix4().compose(new Vector3(p.x, 0.03, p.z), new Quaternion().setFromEuler(new Euler(0, rng.next() * 6, 0)), new Vector3(sc, 1, sc * (0.6 + rng.next() * 0.6)));
        (sec.surface === 'potholed' ? holes : puddles).push(m);
      }
    }
    for (const [mat, list] of [[holeMat, holes], [puddleMat, puddles]] as const) {
      if (list.length === 0) continue;
      const im = new InstancedMesh(holeGeo, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(DynamicDrawUsage);
      this.group.add(im);
    }
    this.drawn = this.group.children.length;
    scene.add(this.group);
  }

  setTheme(theme: Theme): void {
    this.ground.color.set(0xffffff);
    void theme;
  }

  get drawCalls(): number {
    return this.drawn;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}
