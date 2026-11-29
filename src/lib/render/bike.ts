import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PointLight, type BufferGeometry } from 'three';
import { palette as P } from '../world/palette';
import { Builder } from './geo';
import { bikeGeometry } from './vehicles';

/** Player boda: rider and passenger silhouettes (no faces), headlight, taillight and a swinging lantern. */
export class Bike {
  readonly group = new Group();
  private lantern: Mesh;
  private body: Group;
  private lean = new Group();
  readonly headlight: PointLight;
  private geos: BufferGeometry[] = [];
  private mats: (MeshLambertMaterial | MeshBasicMaterial)[] = [];

  constructor() {
    const geo = bikeGeometry(2, false);
    // the rider's helmet is bright so the player reads at night
    this.geos.push(geo.lit, geo.glow);
    const litMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glowMat = new MeshBasicMaterial({ vertexColors: true });
    this.mats.push(litMat, glowMat);
    this.body = new Group();
    this.body.add(new Mesh(geo.lit, litMat), new Mesh(geo.glow, glowMat));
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
  }

  /** `wobble` adds a slide wobble (0 = grip). */
  update(x: number, z: number, yaw: number, laneVel: number, t: number, blink: boolean, wobble: number): void {
    this.group.position.set(x, 0, z);
    this.group.rotation.y = yaw + Math.sin(t * 18) * 0.12 * wobble;
    this.lean.rotation.z = -laneVel * 0.025 + Math.sin(t * 11) * 0.05 * wobble;
    this.lantern.rotation.z = Math.sin(t * 3) * 0.4;
    this.lantern.position.x = 0.45 + Math.sin(t * 3) * 0.05;
    this.body.visible = !blink; // light stays on so shaders never recompile
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}
