import { Box3, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PointLight, Vector3, type Material, type Object3D } from 'three';
import { assets } from '../assets/loader';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { palette as P } from '../world/palette';
import { Builder } from './geo';
import { HeadlightCone } from './atmosphere';

function wheelGeo(): BufferGeometry {
  const b = new Builder();
  // centred on the axle, axis along x so rotation.x spins it
  b.cyl(0.36, 0.36, 0.13, 0x0e0e12, 0, -0.065, 0, 14, 0, 0, Math.PI / 2);
  b.cyl(0.2, 0.2, 0.15, 0x7b8290, 0, -0.075, 0, 8, 0, 0, Math.PI / 2);
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) b.box(0.05, 0.62, 0.03, 0x555b66, 0, -0.31, 0, a, 0, 0);
  return b.build();
}

/** Player boda with a steering front end and a rolling body: the fork turns, the bike leans into bends, wheels spin. */
export class Bike {
  readonly group = new Group();
  private lantern: Mesh;
  private lean = new Group();
  private body = new Group();
  private front = new Group();
  private riders = new Group();
  private rear: Object3D;
  private frontWheel: Object3D;
  /** Procedural parts hidden when a licensed model replaces them. */
  private proc: Object3D[] = [];
  readonly headlight: PointLight;
  private geos: BufferGeometry[] = [];
  private mats: Material[] = [];
  private tail: Mesh;
  private flashT = 0;
  private cone: HeadlightCone;
  private bright = false;
  private crashT = -1;
  private crashSide = 1;

  constructor() {
    const litMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glowMat = new MeshBasicMaterial({ vertexColors: true });
    this.mats.push(litMat, glowMat);

    // rear body: frame, tank, seat, rack, exhaust (model front is +z)
    const bodyB = new Builder();
    bodyB.box(0.3, 0.1, 1.5, 0x1b1b20, 0, 0.55, 0);
    bodyB.box(0.32, 0.34, 0.7, 0x6a2a24, 0, 0.62, 0.12);
    bodyB.box(0.5, 0.09, 0.95, 0x1b1b20, 0, 0.9, -0.28);
    bodyB.box(0.22, 0.28, 0.5, 0x4a4a52, 0.2, 0.3, -0.3);
    bodyB.box(0.3, 0.05, 0.9, 0x2b2b30, 0, 1.02, -0.9);
    bodyB.box(0.36, 0.05, 0.5, 0x2b2b30, 0, 0.82, -0.82); // mudguard
    const tailB = new Builder().box(0.18, 0.08, 0.05, P.ember, 0, 0.75, -1.4);
    // riders are a separate group so they can lean a little more than the bike
    const ridersB = new Builder();
    for (let i = 0; i < 2; i++) {
      const z = 0.28 - i * 0.44;
      ridersB.box(0.46, 0.68, 0.28, i % 2 ? 0x2a2438 : 0x1a1c2a, 0, 0.98, z, i === 0 ? -0.3 : -0.12);
      ridersB.blob(0.17, i === 0 ? P.kerbYellow : 0x3d3a52, 0, 1.78, z + 0.04);
    }
    // front end: fork, handlebar, headlamp. Pivots around the steering head.
    const frontB = new Builder();
    frontB.box(0.1, 0.8, 0.1, 0x3a3a42, 0, -0.6, 0.02); // fork leg, down to the axle
    frontB.box(0.8, 0.05, 0.05, 0x2a2a30, 0, 0.2, -0.02); // handlebar
    frontB.box(0.22, 0.2, 0.14, 0x30303a, 0, 0.0, 0.14);
    const frontGlow = new Builder().box(0.16, 0.16, 0.06, 0xfff1c9, 0, 0.0, 0.22);

    const bodyGeo = bodyB.build(), tailGeo = tailB.build(), ridersGeo = ridersB.build(), frontGeo = frontB.build(), frontGlowGeo = frontGlow.build(), wg = wheelGeo();
    this.geos.push(bodyGeo, tailGeo, ridersGeo, frontGeo, frontGlowGeo, wg);

    this.body.add(new Mesh(bodyGeo, litMat));
    this.tail = new Mesh(tailGeo, glowMat);
    this.body.add(this.tail);
    this.riders.add(new Mesh(ridersGeo, litMat));
    this.body.add(this.riders);
    this.rear = new Mesh(wg, litMat);
    this.rear.position.set(0, 0.36, -0.82);
    this.body.add(this.rear);

    this.front.position.set(0, 0.95, 0.72); // steering head
    this.front.add(new Mesh(frontGeo, litMat), new Mesh(frontGlowGeo, glowMat));
    this.frontWheel = new Mesh(wg, litMat);
    this.frontWheel.position.set(0, -0.59, 0.08); // axle sits below the head, on the fork
    this.front.add(this.frontWheel);
    this.body.add(this.front);
    this.proc.push(this.body.children[0]!, this.front.children[0]!, this.rear, this.frontWheel);

    // swinging lantern from the handlebar (does not steer)
    const lg = new Builder().blob(0.12, P.sodium, 0, 0, 0).build();
    this.geos.push(lg);
    const lanternMat = new MeshBasicMaterial({ color: P.sodium });
    this.mats.push(lanternMat);
    this.lantern = new Mesh(lg, lanternMat);
    this.lantern.position.set(0.45, 1.0, 0.7);
    this.body.add(this.lantern);

    this.body.rotation.y = Math.PI; // model front is +z; the road runs toward three -z
    this.lean.add(this.body);
    this.group.add(this.lean);
    this.headlight = new PointLight(0xffd9a0, 22, 30, 1.5);
    this.headlight.position.set(0, 1.0, -2.8);
    this.group.add(this.headlight);
    this.cone = new HeadlightCone(this.group);
  }

  /**
   * Swaps the procedural frame, fork and wheels for a CC-BY model (oda): wheels spin and the front end steers as before.
   * Parts are found by name and position; returns false (keeping the procedural bike) if the model is not the expected one.
   */
  useModel(src: Object3D, hq = false): boolean {
    const built = buildBodaParts(src, hq);
    if (!built) return false;
    for (const o of this.proc) o.visible = false;
    for (const m of built.body) this.body.add(m);
    for (const m of built.front) this.front.add(m);
    this.rear = built.rear;
    this.body.add(built.rear);
    this.frontWheel = built.frontWheel;
    this.front.add(built.frontWheel);
    this.geos.push(...built.geos);
    this.mats.push(...built.mats);
    return true;
  }

  /** A brighter headlight (shop item) widens the cone. */
  setBright(on: boolean): void {
    this.bright = on;
  }

  /** Collision: the bike tumbles away and lands on its side; the riders are thrown ahead. side +1 throws to the right. */
  crash(side: number): void {
    this.crashT = 0;
    this.crashSide = side >= 0 ? 1 : -1;
    this.group.attach(this.riders);
  }

  get crashing(): boolean {
    return this.crashT >= 0;
  }

  private crashUpdate(dt: number): void {
    this.crashT += dt;
    const t = this.crashT, s = this.crashSide;
    const e = 1 - Math.pow(1 - Math.min(1, t / 1.1), 3); // fast start, slides to rest
    const air = Math.min(1, t / 0.6);
    // the bike: lifted, cartwheels one and a quarter turns, lands on its side and slides
    this.lean.position.set(s * 3.4 * e, Math.max(0, Math.sin(Math.PI * air) * 1.1) + (t > 0.6 ? Math.abs(Math.sin(t * 14)) * 0.12 * Math.max(0, 1 - (t - 0.6) * 2) : 0), -2.2 * e);
    this.lean.rotation.set(Math.sin(e * Math.PI) * 0.6, s * 0.9 * e, -s * Math.PI * 2.5 * e);
    // the riders: thrown forward over the bars, a somersault, then lying still on the road
    const ra = Math.min(1, t / 0.8);
    const re = 1 - Math.pow(1 - Math.min(1, t / 1.3), 2);
    this.riders.position.set(-s * 1.2 * re, Math.max(0, Math.sin(Math.PI * ra) * 1.8) - 0.75 * Math.min(1, t / 0.8), -5.5 * re);
    this.riders.rotation.set(-Math.PI * 1.5 * Math.min(1, t / 0.8), 0, s * 0.4 * re);
    this.frontWheel.rotation.x -= dt * 30 * (1 - e);
    this.rear.rotation.x -= dt * 30 * (1 - e);
    if (t >= 1.9) {
      this.crashT = -1;
      this.lean.position.set(0, 0, 0);
      this.lean.rotation.set(0, 0, 0);
      this.body.add(this.riders);
      this.riders.position.set(0, 0, 0);
      this.riders.rotation.set(0, 0, 0);
    }
  }

  /** Brief bright pulse when the rider flashes the headlight. */
  flash(): void {
    this.flashT = 0.35;
  }

  /**
   * `vx` lateral velocity, `curve` road curvature, `speed` forward speed. The fork steers into the turn; the body rolls into
   * it; the wheels spin with speed; `wobble` adds a slide shimmy.
   */
  update(x: number, y: number, z: number, yaw: number, vx: number, curve: number, speed: number, t: number, blink: boolean, wobble: number, dt: number, reduced = false): void {
    this.group.position.set(x, y, z);
    this.group.rotation.y = yaw + Math.sin(t * 18) * 0.1 * wobble;
    if (this.crashT >= 0) {
      this.crashUpdate(dt);
      this.body.visible = true;
      this.headlight.intensity = Math.random() < 0.3 ? 4 : 18; // the lamp flickers as the bike rolls
      return;
    }
    const k = reduced ? 0.5 : 1;
    // bends push the bike over: lean angle follows lateral acceleration (curve x speed^2) and lane-change velocity
    const target = Math.max(-0.6, Math.min(0.6, (curve * speed * speed * 0.06 + vx * 0.045) * k));
    this.lean.rotation.z += (-target - this.lean.rotation.z) * Math.min(1, dt * 8) + Math.sin(t * 11) * 0.02 * wobble;
    this.riders.rotation.z = this.lean.rotation.z * -0.25; // riders shift their weight into the turn
    // the front wheel steers: toward the lane change, and into the bend
    const steer = Math.max(-0.55, Math.min(0.55, vx * 0.06 + curve * 14));
    this.front.rotation.y += (steer - this.front.rotation.y) * Math.min(1, dt * 10);
    // wheel spin (circumference 2*pi*0.36)
    const spin = (speed / 0.36) * dt;
    this.rear.rotation.x -= spin;
    this.frontWheel.rotation.x -= spin;
    this.lantern.rotation.z = Math.sin(t * 3) * 0.4;
    this.lantern.position.x = 0.45 + Math.sin(t * 3) * 0.05;
    this.body.visible = !blink; // light stays on so shaders never recompile
    this.flashT = Math.max(0, this.flashT - dt);
    this.headlight.intensity = (this.bright ? 30 : 22) + (this.flashT > 0 ? 200 * (this.flashT / 0.35) : 0);
    this.cone.set((this.bright ? 1.25 : 1) + (this.flashT > 0 ? 0.6 : 0), (this.bright ? 0.2 : 0) + (this.flashT > 0 ? 0.4 : 0));
  }

  dispose(): void {
    this.cone.dispose();
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}

/** Box-projected UVs (tiles per metre) so tileable PBR detail sits evenly on every part without an unwrap. */
function boxUV(g: BufferGeometry, tiles: number): void {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u * tiles; uv[i * 2 + 1] = v * tiles;
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}

/** HQ tier: physically based materials from CC0 ambientCG sets (painted metal, chrome, rubber, leather). */
function pbrFor(name: string): MeshStandardMaterial {
  const set = (k: string) => ({ map: assets.texture(`hq-${k}`), normalMap: assets.texture(`hq-${k}-n`), roughnessMap: assets.texture(`hq-${k}-r`) });
  const kind = name === 'Tyre' || name === 'inner-connect' ? 'rubber' : name === 'seat' ? 'leather' : name === 'cylincer' || name === 'Tyre-Middle' || name === 'Connection' || name === 'engine' ? 'chrome' : 'paint';
  const color = kind === 'paint' ? (LOOK[name] ?? 0x30303a) : kind === 'chrome' ? (name === 'engine' ? 0x55585e : 0xc8ccd2) : kind === 'leather' ? 0x3a2a24 : 0x2a2a2e;
  return new MeshStandardMaterial({ ...set(kind), color, metalness: kind === 'chrome' ? 0.95 : kind === 'paint' ? 0.35 : 0, roughness: kind === 'chrome' ? 0.35 : kind === 'paint' ? 0.5 : 0.85, side: DoubleSide, envMapIntensity: kind === 'chrome' ? 1.2 : 0.6 });
}

/** Looks of the model's material names (the file ships near-black colours; a night game needs them lifted). */
const LOOK: Record<string, number> = { 'front-support': 0x7a2a24, 'body-cover2': 0x2a2a33, engine: 0x34343c, cylincer: 0x9aa0ab, Tyre: 0x121216, 'Tyre-Middle': 0x555b66, Connection: 0x6a707c, 'inner-connect': 0x2a2a30, seat: 0x1c1418 };
const WHEEL = /^(Tyre|Rim|Middle-Tyre|Inner-Tyre)/;
const HEAD = new Vector3(0, 0.95, 0.72); // steering head in bike space (same as the procedural fork)
const REAR_AXLE_Z = -0.82;
const WHEELBASE = 1.62;

interface BodaParts { body: Mesh[]; front: Mesh[]; rear: Group; frontWheel: Group; geos: BufferGeometry[]; mats: Material[] }
interface Piece { name: string; mat: string; pos: Vector3[]; index: number[] }

export function buildBodaParts(src: Object3D, hq = false): BodaParts | null {
  const root = src.clone(true);
  root.updateMatrixWorld(true);
  const pieces: Piece[] = [];
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const a = m.geometry.getAttribute('position');
    const pos: Vector3[] = [];
    for (let i = 0; i < a.count; i++) pos.push(new Vector3(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(m.matrixWorld));
    const idx = m.geometry.index ? Array.from(m.geometry.index.array) : pos.map((_, i) => i);
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as Material | undefined;
    let named: Object3D | null = m;
    while (named && (!named.name || /^mesh_\d+$/.test(named.name))) named = named.parent; // gltfpack moves meshes into unnamed children
    pieces.push({ name: named?.name ?? '', mat: mat?.name ?? '', pos, index: idx });
  });
  const wheels = pieces.filter((p) => WHEEL.test(p.name));
  const handles = pieces.filter((p) => /^Handle/.test(p.name));
  if (wheels.length < 4 || handles.length === 0) return null;
  const boxOf = (ps: Piece[]) => { const b = new Box3(); for (const p of ps) for (const v of p.pos) b.expandByPoint(v); return b; };
  const wb = boxOf(wheels);
  const sz = wb.getSize(new Vector3());
  const lenAxis: 'x' | 'z' = sz.x >= sz.z ? 'x' : 'z';
  const sideAxis: 'x' | 'z' = lenAxis === 'x' ? 'z' : 'x';
  const mid = (wb.min[lenAxis] + wb.max[lenAxis]) / 2;
  const hc = boxOf(handles).getCenter(new Vector3());
  const sign = hc[lenAxis] >= mid ? 1 : -1;
  const fwd = (v: Vector3) => sign * v[lenAxis];
  const rearW = wheels.filter((p) => fwd(boxOf([p]).getCenter(new Vector3())) < sign * mid);
  const frontW = wheels.filter((p) => !rearW.includes(p));
  if (rearW.length === 0 || frontW.length === 0) return null;
  const rb = boxOf(rearW), fb = boxOf(frontW);
  const rc = rb.getCenter(new Vector3()), fc = fb.getCenter(new Vector3());
  const base = wheels.length ? wb.min.y : 0;
  const s = WHEELBASE / Math.abs(fwd(fc) - fwd(rc));
  const toBike = (v: Vector3): Vector3 => new Vector3((v[sideAxis] - rc[sideAxis]) * s * (sideAxis === 'x' ? 1 : 1), (v.y - base) * s, (fwd(v) - fwd(rc)) * s + REAR_AXLE_Z);
  const rearAxle = toBike(rc), frontAxle = toBike(fc);

  const mats = new Map<string, Material>();
  const matFor = (name: string): Material => {
    let m = mats.get(name);
    if (!m) { m = hq ? pbrFor(name) : new MeshLambertMaterial({ color: LOOK[name] ?? 0x30303a, side: DoubleSide }); mats.set(name, m); }
    return m;
  };
  const geos: BufferGeometry[] = [];
  /** Merges pieces into one mesh per material, moved so that `origin` becomes (0,0,0). */
  const bake = (ps: Piece[], origin: Vector3): Mesh[] => {
    const byMat = new Map<string, BufferGeometry[]>();
    for (const p of ps) {
      const g = new BufferGeometry();
      const arr: number[] = [];
      for (const v of p.pos) { const b = toBike(v).sub(origin); arr.push(b.x, b.y, b.z); }
      g.setAttribute('position', new Float32BufferAttribute(arr, 3));
      g.setIndex(p.index);
      g.computeVertexNormals();
      if (hq) boxUV(g, 5);
      (byMat.get(p.mat) ?? byMat.set(p.mat, []).get(p.mat)!).push(g);
    }
    const out: Mesh[] = [];
    for (const [name, list] of byMat) {
      const merged = list.length === 1 ? list[0]! : mergeGeometries(list, false);
      if (!merged) continue;
      geos.push(merged);
      out.push(new Mesh(merged, matFor(name)));
    }
    return out;
  };

  const rest = pieces.filter((p) => !wheels.includes(p));
  const frontEnd: Piece[] = [], bodyParts: Piece[] = [];
  for (const p of rest) {
    const z = p.pos.reduce((a, v) => a + toBike(v).z, 0) / Math.max(1, p.pos.length);
    (z > 0.35 ? frontEnd : bodyParts).push(p);
  }
  const rear = new Group();
  rear.position.copy(rearAxle);
  for (const m of bake(rearW, rearAxle)) rear.add(m);
  const frontWheel = new Group();
  frontWheel.position.copy(frontAxle).sub(HEAD);
  for (const m of bake(frontW, frontAxle)) frontWheel.add(m);
  return { body: bake(bodyParts, new Vector3()), front: bake(frontEnd, HEAD), rear, frontWheel, geos, mats: [...mats.values()] };
}