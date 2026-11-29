import { Box3, BoxGeometry, Group, MeshBasicMaterial, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three';
import { assets } from '../assets/loader';
import { palette as P } from '../world/palette';
import { Builder } from './geo';
import { fitModel, tint, wheelsOf } from './models';

export type VehicleKind = 'matatu' | 'taxi' | 'police' | 'truck' | 'tractor' | 'bus' | 'overloaded' | 'wrongway';

export interface Vehicle {
  root: Group;
  wheels: Object3D[];
}

const lightGeo = new BoxGeometry(0.28, 0.16, 0.06);
const headMat = new MeshBasicMaterial({ color: 0xfff1c9 });
const tailMat = new MeshBasicMaterial({ color: 0xff3a2a });
const sodiumMat = new MeshBasicMaterial({ color: P.sodium });
const bluePolice = new MeshBasicMaterial({ color: 0x3a7bff });

/** Model id, target length (metres) and extra setup for each model-based vehicle. */
const MODEL: Record<Exclude<VehicleKind, 'overloaded' | 'wrongway'>, { id: string; length: number; tintColor?: number; tintMul?: number; yaw?: number }> = {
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
  return kind === 'overloaded' || kind === 'wrongway' || assets.has(MODEL[kind].id);
}

export function createVehicle(kind: VehicleKind, litMat: import('three').Material, glowMat: import('three').Material): Vehicle {
  const root = new Group();
  if (kind === 'overloaded' || kind === 'wrongway') {
    const geo = bikeGeometry(kind === 'overloaded' ? 4 : 1, kind === 'overloaded', kind === 'wrongway');
    root.add(new Mesh(geo.lit, litMat), new Mesh(geo.glow, glowMat));
    return { root, wheels: [] };
  }
  const def = MODEL[kind];
  const src = assets.raw(def.id);
  if (!src) {
    // fallback: coloured block with lights
    const b = new Builder();
    b.box(2, 1.4, def.length, kind === 'police' ? 0xe8e6e0 : P.paintBlue, 0, 0.35, 0);
    root.add(new Mesh(b.build(), litMat));
    addLights(root);
    return { root, wheels: [] };
  }
  const fitted = fitModel(src, { length: def.length });
  if (def.tintColor !== undefined) tint(fitted, def.tintColor, def.tintMul ?? 1);
  root.add(fitted);
  addLights(root, kind === 'tractor' ? sodiumMat : headMat);
  if (kind === 'police') {
    const box = new Box3().setFromObject(fitted);
    const bar = new Mesh(new BoxGeometry(0.5, 0.1, 0.18), bluePolice);
    bar.position.set(0, box.max.y + 0.05, 0);
    root.add(bar);
  }
  return { root, wheels: wheelsOf(fitted) };
}
