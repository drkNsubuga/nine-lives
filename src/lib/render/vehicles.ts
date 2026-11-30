import { Box3, BoxGeometry, Group, MeshBasicMaterial, Mesh, Vector3, type BufferGeometry, type MeshStandardMaterial, type Object3D } from 'three';
import { assets } from '../assets/loader';
import { palette as P } from '../world/palette';
import { Builder } from './geo';
import { fitModel, tint, wheelsOf } from './models';

export type VehicleKind = 'matatu' | 'taxi' | 'police' | 'truck' | 'tractor' | 'bus' | 'overloaded' | 'wrongway' | 'snatcher' | 'roadblock' | 'decoy';

export interface Vehicle {
  root: Group;
  wheels: Object3D[];
  /** Per-frame animation (blinking hazard lights). */
  tick?: (t: number) => void;
}

const lightGeo = new BoxGeometry(0.28, 0.16, 0.06);
const headMat = new MeshBasicMaterial({ color: 0xfff1c9 });
export const tailMat = new MeshBasicMaterial({ color: 0x7a1410 });
/** Brake lights: the tail lamps glow bright red while a vehicle is stopped or slowing. */
export const brakeMat = new MeshBasicMaterial({ color: 0xff2a1a });
const sodiumMat = new MeshBasicMaterial({ color: P.sodium });
const bluePolice = new MeshBasicMaterial({ color: 0x3a7bff });

/** Model id, target length (metres) and extra setup for each model-based vehicle. */
const MODEL: Record<Exclude<VehicleKind, 'overloaded' | 'wrongway' | 'snatcher' | 'roadblock' | 'decoy'>, { id: string; length: number; tintColor?: number; tintMul?: number; yaw?: number }> = {
  matatu: { id: 'matatu', length: 4.8 },
  taxi: { id: 'taxi', length: 4.2 },
  police: { id: 'police', length: 4.4 },
  truck: { id: 'delivery', length: 6.6 },
  tractor: { id: 'tractor', length: 3.8 },
  bus: { id: 'bus', length: 8.2, tintColor: 0xe9e2cf, tintMul: 0.9 },
};

function addLights(root: Group, headColor = headMat): void {
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const c = box.getCenter(new Vector3());
  const y = Math.max(0.5, size.y * 0.3);
  for (const x of [-0.38, 0.38]) {
    const w = (size.x / 2) * 0.62 * Math.sign(x);
    const h = new Mesh(lightGeo, headColor);
    h.position.set(c.x + w, y, box.max.z + 0.03);
    const t = new Mesh(lightGeo, tailMat);
    t.position.set(c.x + w, y, box.min.z - 0.03);
    root.add(h, t);
  }
}

/** Procedural boda used for overloaded and wrong-way riders (no CC0 motorbike was found). */
export function bikeGeometry(riders: number, load: boolean, big = false): { lit: BufferGeometry; glow: BufferGeometry } {
  const b = new Builder(), g = new Builder();
  b.box(0.3, 0.1, 1.5, 0x1b1b20, 0, 0.55, 0);            // frame
  b.box(0.32, 0.34, 0.7, load ? P.paintBlue : 0x6a2a24, 0, 0.62, 0.12); // tank and body
  b.box(0.5, 0.09, 0.95, 0x1b1b20, 0, 0.9, -0.28);      // seat
  b.box(0.1, 0.5, 0.12, 0x3a3a42, 0, 0.45, 0.78, 0.35);  // fork
  b.box(0.8, 0.05, 0.05, 0x2a2a30, 0, 1.12, 0.7);       // handlebar
  b.box(0.22, 0.28, 0.5, 0x4a4a52, 0.2, 0.3, -0.3);     // exhaust
  b.box(0.3, 0.05, 0.9, 0x2b2b30, 0, 1.02, -0.9);       // luggage rack
  for (const z of [0.88, -0.82]) {
    b.cyl(0.36, 0.36, 0.13, 0x0e0e12, 0, 0, z, 12, 0, 0, Math.PI / 2);
    b.cyl(0.18, 0.18, 0.15, 0x6b7380, 0, 0.18, z, 8, 0, 0, Math.PI / 2);
  }
  for (let i = 0; i < riders; i++) {
    const z = 0.28 - i * 0.44;
    const lean = i === 0 ? -0.3 : -0.12;
    b.box(0.46, 0.68, 0.28, i % 2 ? 0x2a2438 : 0x1a1c2a, 0, 0.98 + (load ? 0.04 * i : 0), z, lean);
    b.blob(0.17, i === 0 ? P.kerbYellow : 0x3d3a52, 0, 1.78 + (load ? 0.04 * i : 0), z + 0.04);
  }
  if (load) { b.box(0.9, 0.7, 0.55, P.tarp, 0, 0.95, -1.0); b.box(0.55, 0.5, 0.5, 0x8a7a62, 0, 1.55, -1.0); }
  const s = big ? 0.3 : 0.16;
  g.box(s, s, 0.06, big ? 0xfff4d0 : P.sodium, 0, 0.85, 1.0);
  g.box(0.16, 0.08, 0.05, P.ember, 0, 0.75, -1.4);
  return { lit: b.build(), glow: g.build() };
}

export function hasModelFor(kind: VehicleKind): boolean {
  return kind === 'overloaded' || kind === 'wrongway' || kind === 'snatcher' || kind === 'roadblock' || kind === 'decoy' || assets.has(MODEL[kind].id);
}

/** A faceless standing silhouette with ember eyes (criminals are drawn as shapes, never as faces). */
function figure(b: Builder, g: Builder, x: number, z: number, arm = false): void {
  b.cyl(0.24, 0.32, 1.3, 0x15161d, x, 0, z, 7);
  b.blob(0.2, 0x15161d, x, 1.55, z);
  if (arm) b.box(0.1, 0.7, 0.1, 0x15161d, x + 0.4, 1.2, z, 0, 0, -0.9);
  g.box(0.06, 0.04, 0.04, 0xff5a3c, x - 0.07, 1.57, z + 0.17);
  g.box(0.06, 0.04, 0.04, 0xff5a3c, x + 0.07, 1.57, z + 0.17);
}

export function createVehicle(kind: VehicleKind, litMat: import('three').Material, glowMat: import('three').Material): Vehicle {
  const root = new Group();
  if (kind === 'snatcher') {
    const geo = bikeGeometry(1, false, true);
    const ghost = new MeshBasicMaterial({ color: 0x7fe0d0, transparent: true, opacity: 0.55, depthWrite: false });
    const eyes = new Builder();
    eyes.box(0.07, 0.05, 0.05, 0xff5a3c, -0.08, 1.8, 0.45);
    eyes.box(0.07, 0.05, 0.05, 0xff5a3c, 0.08, 1.8, 0.45);
    root.add(new Mesh(geo.lit, ghost), new Mesh(geo.glow, glowMat), new Mesh(eyes.build(), glowMat));
    return { root, wheels: [] };
  }
  if (kind === 'roadblock') {
    const b = new Builder(), g = new Builder();
    b.box(2.6, 0.7, 0.18, 0x3a3f4a, 0, 0.45, 0);
    b.box(2.6, 0.12, 0.2, P.kerbYellow, 0, 1.0, 0);
    for (const x of [-1.5, 1.5]) b.cone(0.3, 0.8, 0xd9531c, x, 0, 0.5, 6);
    figure(b, g, 1.9, -0.6);
    root.add(new Mesh(b.build(), litMat), new Mesh(g.build(), glowMat));
    return { root, wheels: [] };
  }
  if (kind === 'decoy') {
    const car = assets.raw('sedan');
    const b = new Builder(), g = new Builder();
    if (!car) b.box(1.9, 1.2, 4, 0x3a4a6a, 0, 0.35, 0);
    figure(b, g, 1.6, 1.2, true);
    const amber = new Builder().box(0.18, 0.12, 0.05, 0xffa21a, -0.7, 0.7, 2.1).box(0.18, 0.12, 0.05, 0xffa21a, 0.7, 0.7, 2.1).box(0.18, 0.12, 0.05, 0xffa21a, -0.7, 0.7, -2.1).box(0.18, 0.12, 0.05, 0xffa21a, 0.7, 0.7, -2.1);
    const amberMesh = new Mesh(amber.build(), new MeshBasicMaterial({ color: 0xffa21a }));
    if (car) root.add(fitModel(car, { length: 4.2 }));
    root.add(new Mesh(b.build(), litMat), new Mesh(g.build(), glowMat), amberMesh);
    return { root, wheels: [], tick: (t) => { amberMesh.visible = Math.floor(t * 1.6) % 2 === 0; } };
  }
  if (kind === 'overloaded' || kind === 'wrongway') {
    const geo = bikeGeometry(kind === 'overloaded' ? 4 : 1, kind === 'overloaded', kind === 'wrongway');
    root.add(new Mesh(geo.lit, litMat), new Mesh(geo.glow, glowMat));
    return { root, wheels: [] };
  }
  const def = MODEL[kind];
  // capable devices get the detailed PBR model when one exists for this kind (see render/devicetier.ts)
  const hqSrc = assets.raw(`hq-${def.id}`);
  const src = hqSrc ?? assets.raw(def.id);
  if (!src) {
    // fallback: coloured block with lights
    const b = new Builder();
    b.box(2, 1.4, def.length, kind === 'police' ? 0xe8e6e0 : P.paintBlue, 0, 0.35, 0);
    root.add(new Mesh(b.build(), litMat));
    addLights(root);
    return { root, wheels: [] };
  }
  const fitted = fitModel(src, { length: def.length, yaw: hqSrc ? HQ_YAW[kind] ?? 0 : def.yaw });
  if (hqSrc) { hqPaint(fitted, kind); } else if (def.tintColor !== undefined) tint(fitted, def.tintColor, def.tintMul ?? 1);
  root.add(fitted);
  addLights(root, kind === 'tractor' ? sodiumMat : headMat);
  if (kind === 'police') {
    const box = new Box3().setFromObject(fitted);
    const bar = new Mesh(new BoxGeometry(0.5, 0.1, 0.18), bluePolice);
    bar.position.set(0, box.max.y + 0.05, 0);
    root.add(bar);
  }
  // HQ wheel nodes are not centred on their axles, so they stay still rather than wobble
  return { root, wheels: hqSrc ? [] : wheelsOf(fitted) };
}

/** Extra yaw so each HQ model's nose points to +z like the Kenney set (measured from the files). */
const HQ_YAW: Partial<Record<VehicleKind, number>> = { matatu: -Math.PI / 2, police: -Math.PI / 2 };

/** The HQ van ships with a black body: paint it matatu white. Materials are cloned so the cache stays untouched. */
function hqPaint(obj: Object3D, kind: VehicleKind): void {
  if (kind !== 'matatu') return;
  obj.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const mat = m.material as MeshStandardMaterial;
    if (!/bodymat/i.test(mat.name)) return;
    const c = mat.clone();
    c.color.setHex(0xe9e6de);
    m.material = c;
  });
}
