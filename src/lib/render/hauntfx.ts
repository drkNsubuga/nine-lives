import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, Points, PointsMaterial, type Scene, type Texture } from 'three';
import type { Level } from '../core/levels';
import type { PathModel } from '../world/path';
import { terrainOffset } from '../world/terrain';
import { assets } from '../assets/loader';
import { toThree } from './road';

/**
 * Haunting particles, drawn with three.js Points and the CC0 Kenney sprites (no particle library, no shaders):
 *  - ground mist rolling over the road and verges, thicker at black spots and when danger rises;
 *  - will-o'-the-wisps, cold teal lights that gather at the black spots;
 *  - fireflies blinking in the grass at the roadside (night only).
 * Three draw calls in all. Particles live in road coordinates around the rider and wrap as the rider moves.
 */
interface Layer { pts: Points; mat: PointsMaterial; geo: BufferGeometry; seeds: Float32Array; n: number }
const hash = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export class HauntFx {
  readonly group = new Group();
  private layers: Layer[] = [];
  private mist: Layer | null;
  private wisps: Layer | null;
  private flies: Layer | null;

  constructor(scene: Scene, private level: Level, private path: PathModel, tier: 'low' | 'medium' | 'high', rain = false) {
    const k = tier === 'low' ? 0.4 : tier === 'medium' ? 0.75 : 1;
    this.mist = this.layer(assets.texture('fx-mist'), Math.round(40 * k), 7, 0x7f9c98, 0.16);
    this.wisps = this.layer(assets.texture('fx-mist'), Math.round(36 * k), 1.1, 0x8ff5e4, 0.9);
    this.flies = rain ? null : this.layer(assets.texture('fx-spark'), Math.round(60 * k), 0.5, 0xd8ff7a, 0.9);
    scene.add(this.group);
  }

  private layer(map: Texture | null, n: number, size: number, color: number, opacity: number): Layer | null {
    if (!map || n <= 0) return null;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new PointsMaterial({ map, size, color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true });
    const pts = new Points(geo, mat);
    pts.frustumCulled = false;
    this.group.add(pts);
    const seeds = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) seeds[i * 4 + j] = hash(i + n * 13, j);
    const l = { pts, mat, geo, seeds, n };
    this.layers.push(l);
    return l;
  }

  /** z: rider distance; dread 0..1; spot 0..1 (near a black spot); day 0..1. */
  update(z: number, t: number, dread: number, spot: number, day: number): void {
    const night = 1 - day;
    const span = 140;
    const place = (l: Layer, f: (i: number, s: number[]) => [number, number, number], near = -20) => {
      const a = l.geo.getAttribute('position');
      const arr = a.array as Float32Array;
      for (let i = 0; i < l.n; i++) {
        const s = [l.seeds[i * 4]!, l.seeds[i * 4 + 1]!, l.seeds[i * 4 + 2]!, l.seeds[i * 4 + 3]!];
        const [dz, lat, h] = f(i, s);
        // wrap along the road: each particle has a fixed slot ahead of or behind the rider
        const along = z + near + ((((s[0]! * span + dz - z) % span) + span) % span);
        const p = toThree(this.path, along, lat);
        arr[i * 3] = p.x; arr[i * 3 + 1] = p.y + terrainOffset(this.level.id, along, lat) + h; arr[i * 3 + 2] = p.z;
      }
      a.needsUpdate = true;
    };
    if (this.mist) {
      place(this.mist, (_, s) => [t * (0.6 + s[3]! * 0.8), (s[1]! - 0.5) * 30 + Math.sin(t * 0.2 + s[2]! * 6) * 2, 0.4 + s[2]! * 1.2], 10);
      this.mist.mat.opacity = (0.1 + 0.18 * dread + 0.22 * spot) * (0.45 + 0.55 * night);
    }
    if (this.wisps) {
      place(this.wisps, (_, s) => [0, (s[1]! < 0.5 ? -1 : 1) * (7 + s[2]! * 6), 1 + s[3]! * 2 + Math.sin(t * (0.8 + s[2]!) + s[1]! * 9) * 0.6]);
      this.wisps.mat.opacity = (0.15 + 0.85 * spot) * night * (0.7 + 0.3 * Math.sin(t * 3.1));
    }
    if (this.flies) {
      place(this.flies, (i, s) => [Math.sin(t * 0.3 + i) * 1.5, (s[1]! < 0.5 ? -1 : 1) * (7.5 + s[2]! * 10), 0.3 + s[3]! * 1.6 + Math.sin(t * 1.7 + i) * 0.25]);
      this.flies.mat.opacity = night * (1 - spot * 0.8) * (0.5 + 0.5 * Math.sin(t * 4.7));
    }
  }

  get drawCalls(): number { return this.layers.length; }

  dispose(): void {
    for (const l of this.layers) { l.geo.dispose(); l.mat.dispose(); }
    this.group.removeFromParent();
  }
}
