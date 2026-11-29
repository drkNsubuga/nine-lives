import { AdditiveBlending, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Scene } from 'three';
import type { Theme } from '../world/themes';
import { palette as P } from '../world/palette';

const PERIOD = 8;
const LENGTH = 320;

/** Tarmac, murram verges, lane dashes and kerb stripes. Follows the player in 8 m steps so dashes look endless. */
export class Road {
  readonly group = new Group();
  private tarmac: MeshLambertMaterial;
  private ground: MeshLambertMaterial;
  private geos: PlaneGeometry[] = [];
  private mats: (MeshBasicMaterial | MeshLambertMaterial)[] = [];

  constructor(scene: Scene, theme: Theme) {
    this.tarmac = new MeshLambertMaterial({ color: theme.tarmac });
    this.ground = new MeshLambertMaterial({ color: theme.ground });
    this.mats.push(this.tarmac, this.ground);
    const flat = (w: number, d: number) => {
      const g = new PlaneGeometry(w, d);
      g.rotateX(-Math.PI / 2);
      this.geos.push(g);
      return g;
    };
    const road = new Mesh(flat(9.6, LENGTH), this.tarmac);
    road.position.set(0, 0, -LENGTH / 2 + 40);
    const left = new Mesh(flat(60, LENGTH), this.ground);
    left.position.set(-34.8, -0.02, -LENGTH / 2 + 40);
    const right = left.clone();
    right.position.x = 34.8;
    this.group.add(road, left, right);

    const dashMat = new MeshBasicMaterial({ color: P.bone });
    const kerbMat = new MeshBasicMaterial({ color: P.kerbYellow });
    this.mats.push(dashMat, kerbMat);
    const n = Math.ceil(LENGTH / PERIOD);
    const dashGeo = flat(0.16, 3.2);
    const dashes = new InstancedMesh(dashGeo, dashMat, n * 2);
    const m = new Matrix4();
    for (let i = 0; i < n; i++) {
      for (const [k, x] of [-1.5, 1.5].entries()) {
        m.makeTranslation(x, 0.02, 40 - i * PERIOD - 1.6);
        dashes.setMatrixAt(i * 2 + k, m);
      }
    }
    dashes.frustumCulled = false;
    const kerbGeo = flat(0.25, 1.6);
    const kerbs = new InstancedMesh(kerbGeo, kerbMat, n * 2);
    for (let i = 0; i < n; i++) {
      for (const [k, x] of [-4.75, 4.75].entries()) {
        m.makeTranslation(x, 0.02, 40 - i * PERIOD - 0.8);
        kerbs.setMatrixAt(i * 2 + k, m);
      }
    }
    kerbs.frustumCulled = false;
    this.group.add(dashes, kerbs);
    scene.add(this.group);
  }

  setTheme(theme: Theme): void {
    this.tarmac.color.setHex(theme.tarmac);
    this.ground.color.setHex(theme.ground);
  }

  /** `simZ` is the player's distance; three z = -simZ. */
  follow(simZ: number): void {
    this.group.position.z = -Math.floor(simZ / PERIOD) * PERIOD;
  }

  get drawCalls(): number {
    return 5;
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}

export { DoubleSide, AdditiveBlending };
