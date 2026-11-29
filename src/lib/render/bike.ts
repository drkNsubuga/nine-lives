import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PointLight, type BufferGeometry } from 'three';
import { palette as P } from '../world/palette';
import { Builder } from './geo';

/** Player boda: rider and passenger silhouettes (no faces), headlight and a swinging lantern. */
export class Bike {
  readonly group = new Group();
  private lantern: Mesh;
  private body: Group;
  readonly headlight: PointLight;
  private geos: BufferGeometry[] = [];
  private mats: (MeshLambertMaterial | MeshBasicMaterial)[] = [];

  constructor() {
    const lit = new Builder();
    lit.box(0.34, 0.5, 1.9, P.paintRed, 0, 0.35, 0);
    lit.cyl(0.36, 0.36, 0.14, 0x0e0e12, 0, 0, 0.85, 10, 0, 0, Math.PI / 2);
    lit.cyl(0.36, 0.36, 0.14, 0x0e0e12, 0, 0, -0.85, 10, 0, 0, Math.PI / 2);
    lit.box(0.55, 0.12, 1.0, 0x1b1b20, 0, 0.82, -0.25);
    lit.box(0.8, 0.06, 0.06, 0x222228, 0, 1.12, 0.7);
    // rider (silhouette) + helmet, passenger behind
    lit.box(0.42, 0.7, 0.3, 0x1a1c2a, 0, 0.95, 0.15, -0.25);
    lit.blob(0.2, P.kerbYellow, 0, 1.8, 0.28);
    lit.box(0.4, 0.65, 0.3, 0x2a2438, 0, 0.95, -0.6, -0.1);
    lit.blob(0.19, 0x3d3a52, 0, 1.75, -0.55);
    const glow = new Builder();
    glow.box(0.16, 0.16, 0.06, P.sodium, 0, 0.95, 0.98);
    glow.box(0.18, 0.1, 0.06, P.ember, 0, 0.7, -1.0);
    const bodyGeo = lit.build();
    const glowGeo = glow.build();
    this.geos.push(bodyGeo, glowGeo);
    const litMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glowMat = new MeshBasicMaterial({ vertexColors: true });
    this.mats.push(litMat, glowMat);
    this.body = new Group();
    this.body.add(new Mesh(bodyGeo, litMat), new Mesh(glowGeo, glowMat));

    // swinging lantern from the handlebar
    const lg = new Builder().blob(0.12, P.sodium, 0, 0, 0).build();
    this.geos.push(lg);
    this.lantern = new Mesh(lg, new MeshBasicMaterial({ color: P.sodium }));
    this.mats.push(this.lantern.material as MeshBasicMaterial);
    this.lantern.position.set(0.45, 1.0, 0.7);
    this.body.add(this.lantern);

    this.headlight = new PointLight(0xffd9a0, 18, 26, 1.6);
    this.headlight.position.set(0, 1.0, -2.5); // three -z is forward
    this.group.add(this.headlight);
    this.body.rotation.y = Math.PI; // model's +z is the front; the road runs toward -z
    this.group.add(this.body);
  }

  update(simX: number, simZ: number, laneVel: number, t: number, blink: boolean): void {
    this.group.position.set(simX, 0, -simZ);
    this.group.rotation.z = -laneVel * 0.02;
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
