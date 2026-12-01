import { assets } from '../assets/loader';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, Points, PointsMaterial, type Scene } from 'three';

/**
 * Heavy tropical rain: falling streaks (one line each) that slant toward the rider as speed rises, plus splashes
 * flickering on the road ahead. Two draw calls. Lit by the headlight and by lightning through `flash`.
 */
export class HeavyRain {
  private lines: LineSegments;
  private lineGeo = new BufferGeometry();
  private lineMat = new LineBasicMaterial({ color: 0xa8c8d8, transparent: true, opacity: 0.38, depthWrite: false, blending: AdditiveBlending });
  private drops: Float32Array; // x, y, z, speed per drop (local space around the rider)
  private pos: Float32BufferAttribute;
  private splash: Points;
  private splashGeo = new BufferGeometry();
  private splashMat = new PointsMaterial({ map: assets.texture('fx-spark'), color: 0xcfe6f0, size: 0.3, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending });
  private splashPos: Float32BufferAttribute;
  private n: number;
  private m: number;
  private visible = true;

  constructor(scene: Scene, count: number) {
    this.n = Math.max(0, count);
    this.m = Math.floor(this.n / 4);
    this.drops = new Float32Array(this.n * 4);
    for (let i = 0; i < this.n; i++) this.respawn(i, Math.random() * 16);
    this.pos = new Float32BufferAttribute(new Float32Array(this.n * 6), 3);
    this.lineGeo.setAttribute('position', this.pos);
    this.lines = new LineSegments(this.lineGeo, this.lineMat);
    this.lines.frustumCulled = false;
    this.splashPos = new Float32BufferAttribute(new Float32Array(this.m * 3), 3);
    this.splashGeo.setAttribute('position', this.splashPos);
    this.splash = new Points(this.splashGeo, this.splashMat);
    this.splash.frustumCulled = false;
    this.setVisible(this.n > 0);
    scene.add(this.lines, this.splash);
  }

  private respawn(i: number, y: number): void {
    const d = this.drops;
    d[i * 4] = (Math.random() - 0.5) * 34;
    d[i * 4 + 1] = y;
    d[i * 4 + 2] = -Math.random() * 55 + 12; // mostly ahead of the rider (local -z is forward)
    d[i * 4 + 3] = 16 + Math.random() * 6;
  }

  /** Follows the rider. `speed` slants the streaks; `flash` 0..1 brightens everything (lightning). */
  update(x: number, y: number, z: number, yaw: number, speed: number, dt: number, flash = 0): void {
    if (!this.visible) return;
    const d = this.drops;
    const a = this.pos.array as Float32Array;
    const slant = Math.min(0.9, speed * 0.03); // streaks lean toward the rider at speed
    const len = 0.55 + speed * 0.02;
    for (let i = 0; i < this.n; i++) {
      let py = d[i * 4 + 1]! - d[i * 4 + 3]! * dt;
      let pz = d[i * 4 + 2]! + speed * dt * 0.6;
      if (py < 0 || pz > 14) { this.respawn(i, 14 + Math.random() * 2); py = d[i * 4 + 1]!; pz = d[i * 4 + 2]!; }
      d[i * 4 + 1] = py;
      d[i * 4 + 2] = pz;
      const px = d[i * 4]!;
      const o = i * 6;
      a[o] = px; a[o + 1] = py; a[o + 2] = pz;
      a[o + 3] = px; a[o + 4] = py + len; a[o + 5] = pz - len * slant;
    }
    this.pos.needsUpdate = true;
    // splashes: a fresh random set on the road every frame reads as rain hitting standing water
    const s = this.splashPos.array as Float32Array;
    for (let i = 0; i < this.m; i++) {
      s[i * 3] = (Math.random() - 0.5) * 12;
      s[i * 3 + 1] = 0.05 + Math.random() * 0.08;
      s[i * 3 + 2] = -2 - Math.random() * 26;
    }
    this.splashPos.needsUpdate = true;
    for (const o of [this.lines, this.splash]) { o.position.set(x, y, z); o.rotation.y = yaw; }
    this.lineMat.opacity = 0.38 + flash * 0.5;
    this.splashMat.opacity = 0.6 + flash * 0.4;
  }

  setVisible(v: boolean): void {
    this.visible = v && this.n > 0;
    this.lines.visible = this.splash.visible = this.visible;
  }

  dispose(): void {
    this.lineGeo.dispose();
    this.lineMat.dispose();
    this.splashGeo.dispose();
    this.splashMat.dispose();
    this.lines.removeFromParent();
    this.splash.removeFromParent();
  }
}
