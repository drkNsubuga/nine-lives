import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PointLight, type BufferGeometry } from 'three';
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
  private rear: Mesh;
  private frontWheel: Mesh;
  readonly headlight: PointLight;
  private geos: BufferGeometry[] = [];
  private mats: (MeshLambertMaterial | MeshBasicMaterial)[] = [];
  private tail: Mesh;
  private flashT = 0;
  private cone: HeadlightCone;
  private bright = false;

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

  /** A brighter headlight (shop item) widens the cone. */
  setBright(on: boolean): void {
    this.bright = on;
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
