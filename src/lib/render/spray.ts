import { assets } from '../assets/loader';
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Points, PointsMaterial, type Scene } from 'three';

const N = 160;

/** Dust (murram, gravel) and mud/water splashes thrown up behind the bike. Render-only randomness. */
export class Spray {
  private geo = new BufferGeometry();
  private mat = new PointsMaterial({ size: 0.9, map: assets.texture('fx-dust'), vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, blending: AdditiveBlending });
  private pos = new Float32Array(N * 3);
  private col = new Float32Array(N * 3);
  private vel = new Float32Array(N * 3);
  private life = new Float32Array(N);
  private head = 0;
  readonly points: Points;
  private acc = 0;

  constructor(scene: Scene) {
    this.geo.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    this.points = new Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    for (let i = 0; i < N; i++) this.pos[i * 3 + 1] = -100;
    scene.add(this.points);
  }

  /** `back` is the unit vector pointing behind the bike in world x/z. */
  emit(x: number, z: number, backX: number, backZ: number, y0: number, speed: number, kind: 'dust' | 'splash' | 'none', dt: number, sliding: boolean): void {
    const c = new Color(kind === 'dust' ? 0xb98a60 : 0x6a5a48);
    if (kind !== 'none' && speed > 5) {
      this.acc += dt * (speed * (sliding ? 2.4 : 1.1));
      while (this.acc >= 1) {
        this.acc -= 1;
        const i = this.head++ % N;
        this.pos[i * 3] = x + backX * 0.9 + (Math.random() - 0.5) * 0.6;
        this.pos[i * 3 + 1] = y0 + 0.25;
        this.pos[i * 3 + 2] = z + backZ * 0.9 + (Math.random() - 0.5) * 0.6;
        const up = kind === 'splash' ? 2.5 + Math.random() * 2.2 : 0.8 + Math.random();
        this.vel[i * 3] = backX * (1 + Math.random() * 2) + (Math.random() - 0.5) * 1.6;
        this.vel[i * 3 + 1] = up;
        this.vel[i * 3 + 2] = backZ * (1 + Math.random() * 2) + (Math.random() - 0.5) * 1.6;
        this.life[i] = 0.7 + Math.random() * 0.6;
        this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
      }
    }
    for (let i = 0; i < N; i++) {
      if (this.life[i]! <= 0) { this.pos[i * 3 + 1] = -100; continue; }
      this.life[i]! -= dt;
      this.vel[i * 3 + 1]! -= 9 * dt;
      this.pos[i * 3]! += this.vel[i * 3]! * dt;
      this.pos[i * 3 + 1]! += this.vel[i * 3 + 1]! * dt;
      this.pos[i * 3 + 2]! += this.vel[i * 3 + 2]! * dt;
      if (this.pos[i * 3 + 1]! < y0) { this.pos[i * 3 + 1] = y0; this.vel[i * 3 + 1] = 0; }
    }
    (this.geo.getAttribute('position') as Float32BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('color') as Float32BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.points.removeFromParent();
  }
}
