import {
  AddOperation, MeshPhongMaterial, Vector2, type CubeTexture,
  BufferGeometry, CircleGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, Vector3, Euler, type Scene,
} from 'three';
import type { Level, SurfaceId } from '../core/levels';
import { mulberry32 } from '../core/rng';
import { roadElevation, toWorld, type PathModel } from '../world/path';
import type { Theme } from '../world/themes';
import { palette as P } from '../world/palette';
import { assets } from '../assets/loader';
import { nightEnvMap } from './envmap';

const SLICE = 4;
const BEHIND = 24;
const AHEAD = 200;
const HALF = 6.3;
const VERGE = 46;

export const SURFACE_COLOR: Record<SurfaceId, number> = {
  tarmac: 0x23262f, wet: 0x161c23, potholed: 0x2b2d34, murram: 0x7a3a22, mud: 0x3b2819, gravel: 0x6a6157,
};
const MARKED: Record<SurfaceId, boolean> = { tarmac: true, wet: true, potholed: true, murram: false, mud: false, gravel: false };

/** Three world position of road coordinates (s, lateral). Three z = -sim z. */
export function toThree(m: PathModel, s: number, lateral: number): { x: number; y: number; z: number; yaw: number } {
  const p = toWorld(m, s, lateral);
  return { x: p.x, y: roadElevation(m, s), z: -p.z, yaw: -p.heading };
}

function ribbon(m: PathModel, from: number, to: number, innerLat: number, outerLat: number, color: (s: number) => Color, y: number, uvScale = 4.5): BufferGeometry {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  let n = 0;
  for (let s = from; ; s += SLICE) {
    const last = s >= to;
    if (last) s = to;
    const a = toThree(m, s, innerLat), b = toThree(m, s, outerLat);
    const c = color(s);
    pos.push(a.x, a.y + y, a.z, b.x, b.y + y, b.z);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    uv.push(innerLat / uvScale, s / uvScale, outerLat / uvScale, s / uvScale);
    if (n > 0) {
      const i = n * 2;
      idx.push(i - 2, i - 1, i, i - 1, i + 1, i);
    }
    n++;
    if (last) break;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // ensure up-facing normals regardless of winding
  const nrm = g.getAttribute('normal');
  for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
  return g;
}

/** Tile and tint per surface. Tints darken the bright daylight textures for night and wet roads. */
/** Per surface: tile, tint, highlight, how much of the night it reflects (wet and mud shine; dust and gravel stay matte), bump. */
const SURFACE_LOOK: Record<SurfaceId, { tex: string; tint: number; specular: number; shininess: number; reflect: number; bump: number }> = {
  tarmac: { tex: 'tarmac', tint: 0x5a5d66, specular: 0x242c38, shininess: 30, reflect: 0.04, bump: 0.6 },
  potholed: { tex: 'tarmac', tint: 0x4e5058, specular: 0x1c222c, shininess: 20, reflect: 0.03, bump: 1.1 },
  wet: { tex: 'tarmac', tint: 0x262c37, specular: 0x5f7690, shininess: 110, reflect: 0.3, bump: 0.5 },
  murram: { tex: 'murram', tint: 0x9a6a56, specular: 0x080808, shininess: 6, reflect: 0, bump: 0.9 },
  mud: { tex: 'mud', tint: 0x4f3b2c, specular: 0x55687a, shininess: 80, reflect: 0.22, bump: 1.4 },
  gravel: { tex: 'gravel', tint: 0x77736c, specular: 0x0e0e0e, shininess: 8, reflect: 0, bump: 1.2 },
};
/** Whole-level road ribbon built once: surface colours per section, lane dashes, pothole and puddle decals. */
export class Road {
  readonly group = new Group();
  private geos: BufferGeometry[] = [];
  private mats: (MeshBasicMaterial | MeshLambertMaterial)[] = [];
  private drawn = 0;
  private env: CubeTexture | null = null;

  constructor(scene: Scene, private level: Level, private path: PathModel, theme: Theme) {
    const from = -BEHIND;
    const to = level.length + AHEAD;
    const secOf = (s: number) => level.sections.find((x) => s >= x.from && s < x.to) ?? level.sections.at(-1)!;

    void VERGE; void theme;
    // one ribbon per section so each surface gets its own tiled texture
    const looks = new Map<SurfaceId, MeshPhongMaterial>();
    const env: CubeTexture | null = nightEnvMap();
    this.env = env;
    level.sections.forEach((sec, i) => {
      const look = SURFACE_LOOK[sec.surface];
      let mat = looks.get(sec.surface);
      if (!mat) {
        const map = assets.texture(look.tex);
        const normalMap = assets.texture(`${look.tex}-n`);
        mat = new MeshPhongMaterial({
          map, color: map ? look.tint : SURFACE_COLOR[sec.surface], specular: look.specular, shininess: look.shininess,
          normalMap, normalScale: new Vector2(look.bump, look.bump),
          envMap: look.reflect > 0 ? env : null, combine: AddOperation, reflectivity: look.reflect,
        });
        looks.set(sec.surface, mat);
        this.mats.push(mat as unknown as MeshLambertMaterial);
      }
      const a = i === 0 ? from : sec.from;
      const b = i === level.sections.length - 1 ? to : sec.to;
      const geo = ribbon(path, a, b, -HALF, HALF, () => new Color(1, 1, 1), 0);
      this.geos.push(geo);
      const road = new Mesh(geo, mat);
      road.frustumCulled = false;
      this.group.add(road);
    });

    // lane dashes inside each direction, a double centre line between the directions, edge lines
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
      for (const lat of [-3, 3]) {
        const p = toThree(path, s + 1.6, lat);
        q.setFromEuler(e.set(0, p.yaw, 0));
        dashPos.push(new Matrix4().compose(new Vector3(p.x, p.y + 0.02, p.z), q, one));
      }
      for (const lat of [-6.05, -0.16, 0.16, 6.05]) {
        const p = toThree(path, s + 4, lat);
        q.setFromEuler(e.set(0, p.yaw, 0));
        edgePos.push(new Matrix4().compose(new Vector3(p.x, p.y + 0.02, p.z), q, one));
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
    // standing water: a dark mirror of the night sky and lamps
    const puddleMat = new MeshBasicMaterial({ color: 0x1a2230, envMap: env, combine: AddOperation, reflectivity: 0.75, transparent: true, opacity: 0.85, depthWrite: false });
    this.mats.push(holeMat, puddleMat);
    const holes: Matrix4[] = [], puddles: Matrix4[] = [];
    for (const sec of level.sections) {
      const density = sec.surface === 'potholed' ? 0.5 : sec.surface === 'mud' ? 0.6 : sec.surface === 'wet' ? 0.35 : sec.surface === 'gravel' ? 0.2 : 0;
      for (let s = sec.from; s < sec.to; s += 6) {
        if (rng.next() > density) continue;
        const lat = (rng.next() - 0.5) * 11.4;
        const p = toThree(path, s, lat);
        const sc = 0.6 + rng.next() * 1.4;
        const m = new Matrix4().compose(new Vector3(p.x, p.y + 0.03, p.z), new Quaternion().setFromEuler(new Euler(0, rng.next() * 6, 0)), new Vector3(sc, 1, sc * (0.6 + rng.next() * 0.6)));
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
    // mud: two glistening ruts where every wheel runs, with water lying in them
    const rutMat = new MeshPhongMaterial({ color: 0x1f1610, specular: 0x6a7e92, shininess: 120, envMap: env, combine: AddOperation, reflectivity: 0.45 });
    this.mats.push(rutMat as unknown as MeshLambertMaterial);
    for (const sec of level.sections) {
      if (sec.surface !== 'mud') continue;
      for (const [a, b] of [[-4.9, -4.1], [-1.9, -1.1], [1.1, 1.9], [4.1, 4.9]] as const) {
        const g = ribbon(path, sec.from, sec.to, a, b, () => new Color(1, 1, 1), 0.015, 2);
        this.geos.push(g);
        const rut = new Mesh(g, rutMat);
        rut.frustumCulled = false;
        this.group.add(rut);
      }
    }
    this.drawn = this.group.children.length;
    scene.add(this.group);
  }

  get drawCalls(): number {
    return this.drawn;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.env?.dispose();
    this.group.removeFromParent();
  }
}
