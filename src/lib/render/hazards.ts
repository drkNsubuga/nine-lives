import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type BufferGeometry, type Object3D } from 'three';
import type { Hazard } from '../core/sim';
import type { SpawnKind } from '../core/levels';
import type { PathModel } from '../world/path';
import { palette as P } from '../world/palette';
import { Builder } from './geo';
import { Creatures, type CreatureKind } from './creatures';
import { toThree } from './road';
import { brakeMat, createVehicle, tailMat, type Vehicle, type VehicleKind } from './vehicles';
import { KIND_SPEC, WRECK_LIFE, animalOf } from '../core/sim';

const VEHICLE_POOL: Record<VehicleKind, number> = { matatu: 6, taxi: 5, police: 2, truck: 6, tractor: 3, bus: 4, overloaded: 4, wrongway: 3, snatcher: 2, roadblock: 4, decoy: 2 };

interface VSlot { v: Vehicle; used: boolean; tails: Mesh[] }

export class Hazards {
  readonly group = new Group();
  private litMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private glowMat = new MeshBasicMaterial({ vertexColors: true });
  private geos: BufferGeometry[] = [];
  private vehicles = new Map<VehicleKind, VSlot[]>();
  private potholes: Group[] = [];
  private helmets: Group[] = [];
  readonly creatures = new Creatures();
  private live = 0;

  constructor(private path: PathModel) {
    for (const kind of Object.keys(VEHICLE_POOL) as VehicleKind[]) {
      const list: VSlot[] = [];
      for (let i = 0; i < VEHICLE_POOL[kind]; i++) {
        const v = createVehicle(kind, this.litMat, this.glowMat);
        v.root.visible = false;
        this.group.add(v.root);
        const tails: Mesh[] = [];
        v.root.traverse((o) => { if ((o as Mesh).isMesh && (o as Mesh).material === tailMat) tails.push(o as Mesh); });
        list.push({ v, used: false, tails });
      }
      this.vehicles.set(kind, list);
    }
    const hole = new Builder();
    hole.cyl(1.35, 1.35, 0.03, 0x4a4430, 0, 0, 0, 10);
    hole.cyl(1.05, 1.05, 0.05, 0x06070a, 0, 0, 0, 10);
    const holeGeo = hole.build();
    const hel = new Builder();
    hel.blob(0.45, P.sodium, 0, 0.9, 0, 1, 0.75, 1.1);
    hel.box(0.7, 0.07, 0.5, 0xffe3a0, 0, 0.72, 0.05);
    const helGeo = hel.build();
    this.geos.push(holeGeo, helGeo);
    for (let i = 0; i < 8; i++) { const g = new Group(); g.add(new Mesh(holeGeo, this.litMat)); g.visible = false; this.group.add(g); this.potholes.push(g); }
    for (let i = 0; i < 5; i++) { const g = new Group(); g.add(new Mesh(helGeo, this.glowMat)); g.visible = false; this.group.add(g); this.helmets.push(g); }
    this.group.add(this.creatures.group);
  }

  private static vehicleKind(k: SpawnKind): VehicleKind | null {
    switch (k) {
      case 'matatu': case 'taxi': case 'police': case 'truck': case 'tractor': case 'bus': case 'overloaded': case 'wrongway': case 'snatcher': case 'roadblock': case 'decoy': return k;
      default: return null;
    }
  }

  update(hazards: readonly Hazard[], t: number, dt: number): void {
    const used = new Map<string, number>();
    const take = (key: string) => { const n = used.get(key) ?? 0; used.set(key, n + 1); return n; };
    for (const k of this.vehicles.keys()) this.vehicles.get(k)!.forEach((s) => (s.used = false));
    for (const k of ['person', 'dog', 'goat', 'cow'] as CreatureKind[]) this.creatures.begin(k);
    let live = 0;

    for (const h of hazards) {
      const w = toThree(this.path, h.z, h.x);
      const vk = Hazards.vehicleKind(h.kind);
      if (vk) {
        const list = this.vehicles.get(vk)!;
        const i = take(vk);
        if (i >= list.length) continue;
        const slot = list[i]!;
        slot.used = true;
        slot.v.root.visible = !(h.wreck && h.timer > WRECK_LIFE - 1.5 && Math.floor(t * 8) % 2 === 0); // blinks just before it is cleared
        slot.v.root.position.set(w.x, w.y, w.z);
        slot.v.root.rotation.y = w.yaw + (vk === 'wrongway' || h.dir === -1 ? 0 : Math.PI); // oncoming traffic faces the rider
        slot.v.root.rotation.z = h.wreck ? 0.12 : 0; // a crashed vehicle sits skewed where it stopped
        slot.v.tick?.(t);
        const spin = h.vz * dt * 2.2;
        for (const wheel of slot.v.wheels) wheel.rotation.x += spin;
        // brake lights: stopped or crawling well below its normal speed (queues, stopping matatus)
        const braking = h.vz >= 0 && h.vz < Math.max(1.2, KIND_SPEC[h.kind].vz * 0.4);
        for (const m of slot.tails) m.material = braking ? brakeMat : tailMat;
        live++;
      } else if (h.kind === 'pothole') {
        const i = take('pothole');
        const g = this.potholes[i];
        if (!g) continue;
        g.visible = true;
        g.position.set(w.x, w.y, w.z);
        g.rotation.y = w.yaw;
      } else if (h.kind === 'helmet') {
        const i = take('helmet');
        const g = this.helmets[i];
        if (!g) continue;
        g.visible = !h.done;
        g.position.set(w.x, w.y + 0.2 + Math.sin(t * 3 + h.id) * 0.12, w.z);
        g.rotation.y = t * 1.5;
      } else if (h.kind === 'pedestrian' || h.kind === 'animal') {
        const ck: CreatureKind = h.kind === 'pedestrian' ? 'person' : animalOf(h.variant); // same list as the animal's call
        const i = take(ck);
        if (i >= this.creatures.capacity(ck)) continue;
        const yaw = w.yaw + (h.dir >= 0 ? Math.PI / 2 : -Math.PI / 2);
        const root = this.creatures.place(ck, i, w.x, w.y, w.z, yaw, h.walking && !h.done ? dt : 0);
        if (root) {
          root.rotation.order = 'YXZ';
          root.rotation.x = h.done ? Math.PI / 2 : 0; // knocked down: lies where it fell
          if (h.done) root.position.y += 0.25;
        }
        live++;
      }
    }
    for (const [k, list] of this.vehicles) list.forEach((s) => { if (!s.used) s.v.root.visible = false; });
    for (const kind of ['person', 'dog', 'goat', 'cow'] as CreatureKind[]) this.creatures.finish(kind);
    for (let i = used.get('pothole') ?? 0; i < this.potholes.length; i++) this.potholes[i]!.visible = false;
    for (let i = used.get('helmet') ?? 0; i < this.helmets.length; i++) this.helmets[i]!.visible = false;
    this.live = live;
  }

  get drawCalls(): number {
    let n = this.creatures.drawCalls;
    for (const list of this.vehicles.values()) for (const s of list) if (s.v.root.visible) n += meshCount(s.v.root);
    for (const g of [...this.potholes, ...this.helmets]) if (g.visible) n++;
    return n + (this.live > 99 ? 1 : 0);
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.litMat.dispose();
    this.glowMat.dispose();
    this.creatures.dispose();
    this.group.removeFromParent();
  }
}

function meshCount(o: Object3D): number {
  let n = 0;
  o.traverse((c) => { if ((c as Mesh).isMesh) n++; });
  return n;
}
