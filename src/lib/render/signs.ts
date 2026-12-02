import { BufferGeometry, CanvasTexture, CylinderGeometry, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, SRGBColorSpace, Vector3, type Scene } from 'three';
import type { Level } from '../core/levels';
import type { PathModel } from '../world/path';
import { signsFor, type PlacedSign, type SignKind } from '../world/signs';
import { toThree } from './road';

const KINDS: SignKind[] = ['bendLeft', 'bendRight', 'hairpinLeft', 'hairpinRight', 'slippery', 'gravel', 'uneven', 'steepDown', 'steepUp', 'pedestrianCrossing', 'children', 'crossroad', 'signals', 'police', 'stop', 'giveWay', 'speed30', 'speed50', 'filling', 'animals', 'roadworks', 'hump', 'roundabout'];
const COLS = 8;
const CELL = 128;
const ROWS = Math.ceil(KINDS.length / COLS);
const RED = '#c8102e';
const BLUE = '#1d4f9c';
const BLACK = '#111';

type G = CanvasRenderingContext2D;
function triangle(g: G, up = true): void {
  // red-bordered warning triangle, white field (Ugandan / UK pattern)
  const p = up ? [[64, 10], [120, 112], [8, 112]] : [[8, 14], [120, 14], [64, 116]];
  g.lineJoin = 'round';
  g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!))); g.closePath();
  g.fillStyle = RED; g.fill();
  const q = up ? [[64, 30], [104, 102], [24, 102]] : [[26, 24], [102, 24], [64, 96]];
  g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!))); g.closePath();
  g.fillStyle = '#fff'; g.fill();
}
function ring(g: G): void {
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fillStyle = RED; g.fill();
  g.beginPath(); g.arc(64, 64, 45, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
}
function stroke(g: G, w: number, f: () => void): void {
  g.strokeStyle = BLACK; g.fillStyle = BLACK; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); f(); g.stroke();
}
function arrowHead(g: G, x: number, y: number, ang: number, s = 9): void {
  g.beginPath();
  g.moveTo(x + Math.cos(ang) * s, y + Math.sin(ang) * s);
  g.lineTo(x + Math.cos(ang + 2.4) * s, y + Math.sin(ang + 2.4) * s);
  g.lineTo(x + Math.cos(ang - 2.4) * s, y + Math.sin(ang - 2.4) * s);
  g.closePath(); g.fillStyle = BLACK; g.fill();
}
function person(g: G, x: number, y: number, s: number): void {
  g.fillStyle = BLACK;
  g.beginPath(); g.arc(x, y - 16 * s, 4.5 * s, 0, Math.PI * 2); g.fill();
  stroke(g, 4 * s, () => { g.moveTo(x, y - 11 * s); g.lineTo(x, y + 2 * s); g.moveTo(x, y + 2 * s); g.lineTo(x - 6 * s, y + 14 * s); g.moveTo(x, y + 2 * s); g.lineTo(x + 6 * s, y + 14 * s); g.moveTo(x - 7 * s, y - 4 * s); g.lineTo(x + 7 * s, y - 6 * s); });
}

function draw(g: G, k: SignKind): void {
  switch (k) {
    case 'bendLeft': case 'bendRight': {
      triangle(g); const m = k === 'bendLeft' ? -1 : 1;
      stroke(g, 7, () => { g.moveTo(64 - m * 6, 96); g.lineTo(64 - m * 6, 72); g.quadraticCurveTo(64 - m * 6, 56, 64 + m * 12, 52); });
      arrowHead(g, 64 + m * 16, 51, m > 0 ? -0.15 : Math.PI + 0.15);
      break;
    }
    case 'hairpinLeft': case 'hairpinRight': {
      triangle(g); const m = k === 'hairpinLeft' ? -1 : 1;
      stroke(g, 6, () => { g.moveTo(64 - m * 12, 98); g.lineTo(64 - m * 12, 62); g.arc(64, 62, 12, Math.PI, 0, m < 0); g.lineTo(64 + m * 12, 84); });
      arrowHead(g, 64 + m * 12, 90, Math.PI / 2);
      break;
    }
    case 'slippery': {
      triangle(g);
      g.fillStyle = BLACK; g.fillRect(46, 58, 36, 14); g.fillRect(52, 50, 22, 10);
      g.beginPath(); g.arc(52, 74, 5, 0, Math.PI * 2); g.arc(76, 74, 5, 0, Math.PI * 2); g.fill();
      stroke(g, 3, () => { g.moveTo(44, 98); g.bezierCurveTo(54, 82, 40, 84, 52, 88); g.moveTo(84, 98); g.bezierCurveTo(74, 82, 88, 84, 76, 88); });
      break;
    }
    case 'gravel': {
      triangle(g);
      g.fillStyle = BLACK; g.fillRect(48, 62, 34, 12); g.fillRect(54, 55, 20, 9);
      g.beginPath(); g.arc(54, 76, 5, 0, Math.PI * 2); g.arc(76, 76, 5, 0, Math.PI * 2); g.fill();
      for (const [x, y] of [[40, 88], [48, 94], [36, 96], [86, 90], [92, 96], [80, 96]] as const) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
      break;
    }
    case 'hump': {
      triangle(g);
      g.fillStyle = BLACK; g.fillRect(30, 90, 68, 5);
      g.beginPath(); g.moveTo(44, 92); g.quadraticCurveTo(64, 58, 84, 92); g.closePath(); g.fill();
      break;
    }
    case 'uneven': {
      triangle(g);
      stroke(g, 6, () => { g.moveTo(32, 92); g.quadraticCurveTo(44, 72, 56, 92); g.quadraticCurveTo(68, 72, 80, 92); g.quadraticCurveTo(90, 80, 96, 92); });
      break;
    }
    case 'steepDown': case 'steepUp': {
      triangle(g);
      g.fillStyle = BLACK; g.beginPath();
      if (k === 'steepDown') { g.moveTo(30, 66); g.lineTo(98, 98); g.lineTo(30, 98); } else { g.moveTo(30, 98); g.lineTo(98, 66); g.lineTo(98, 98); }
      g.closePath(); g.fill();
      g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('10%', k === 'steepDown' ? 78 : 50, 78);
      break;
    }
    case 'pedestrianCrossing': {
      triangle(g); person(g, 64, 80, 1.2);
      g.fillStyle = BLACK; for (let i = 0; i < 4; i++) g.fillRect(36 + i * 16, 98, 10, 4);
      break;
    }
    case 'children': {
      triangle(g); person(g, 54, 82, 1.1); person(g, 76, 86, 0.85);
      break;
    }
    case 'roundabout': {
      triangle(g);
      stroke(g, 5, () => { g.arc(64, 72, 17, 0.5, Math.PI * 1.9); });
      g.fillStyle = BLACK; for (const [x, y, a] of [[64, 54, 0], [47, 80, 2.1], [81, 80, 4.2]] as const) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(8, 0); g.lineTo(-4, -7); g.lineTo(-4, 7); g.closePath(); g.fill(); g.restore(); }
      break;
    }
    case 'crossroad': {
      triangle(g); stroke(g, 8, () => { g.moveTo(64, 46); g.lineTo(64, 100); g.moveTo(38, 74); g.lineTo(90, 74); });
      break;
    }
    case 'signals': {
      triangle(g);
      g.fillStyle = BLACK; g.fillRect(52, 44, 24, 56);
      for (const [y, c] of [[54, '#e02020'], [72, '#f0b400'], [90, '#18a040']] as const) { g.beginPath(); g.arc(64, y, 7, 0, Math.PI * 2); g.fillStyle = c; g.fill(); }
      break;
    }
    case 'animals': {
      triangle(g);
      g.fillStyle = BLACK; g.beginPath(); g.ellipse(62, 76, 22, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(44, 80, 5, 18); g.fillRect(74, 80, 5, 18); g.beginPath(); g.ellipse(88, 68, 9, 7, -0.4, 0, Math.PI * 2); g.fill();
      stroke(g, 3, () => { g.moveTo(90, 62); g.lineTo(96, 54); g.moveTo(86, 61); g.lineTo(84, 53); });
      break;
    }
    case 'roadworks': {
      triangle(g); person(g, 58, 84, 1.1);
      stroke(g, 4, () => { g.moveTo(66, 78); g.lineTo(82, 96); }); g.fillStyle = BLACK; g.beginPath(); g.moveTo(74, 98); g.lineTo(96, 98); g.lineTo(88, 90); g.closePath(); g.fill();
      break;
    }
    case 'giveWay': {
      triangle(g, false);
      g.fillStyle = BLACK; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('GIVE', 64, 48); g.fillText('WAY', 64, 64);
      break;
    }
    case 'stop': {
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); }
      g.closePath(); g.fillStyle = '#fff'; g.fill();
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(64 + Math.cos(a) * 55, 64 + Math.sin(a) * 55); }
      g.closePath(); g.fillStyle = RED; g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 66);
      break;
    }
    case 'speed30': case 'speed50': {
      ring(g); g.fillStyle = BLACK; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k === 'speed30' ? '30' : '50', 64, 67);
      break;
    }
    case 'police': {
      g.fillStyle = BLUE; g.fillRect(8, 20, 112, 88); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(14, 26, 100, 76);
      g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 64, 64);
      break;
    }
    case 'filling': {
      g.fillStyle = BLUE; g.fillRect(14, 8, 100, 112); g.fillStyle = '#fff'; g.fillRect(26, 22, 76, 86);
      g.fillStyle = BLACK; g.fillRect(44, 40, 28, 56); g.fillStyle = '#fff'; g.fillRect(49, 46, 18, 14);
      stroke(g, 4, () => { g.moveTo(72, 52); g.lineTo(84, 52); g.lineTo(84, 84); g.lineTo(78, 90); });
      break;
    }
  }
}

/** Builds the sign atlas once (null without a DOM). */
function atlas(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = COLS * CELL; c.height = ROWS * CELL;
  const g = c.getContext('2d');
  if (!g) return null;
  KINDS.forEach((k, i) => {
    g.save();
    g.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL);
    draw(g, k);
    g.restore();
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Real-looking road signs on posts along the verge: one atlas texture, every face merged into one mesh, posts instanced
 * (3 draw calls for the whole level). Retroreflective: the faces glow faintly and light up in the headlight.
 */
export class Signs {
  readonly group = new Group();
  readonly placed: PlacedSign[];
  private tex = atlas();
  private faceMat = new MeshLambertMaterial({ map: this.tex, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: 0.22, transparent: true, alphaTest: 0.5 });
  private backMat = new MeshLambertMaterial({ color: 0x8a8f96 });
  private postMat = new MeshLambertMaterial({ color: 0x9aa0a6 });
  private geos: BufferGeometry[] = [];

  constructor(scene: Scene, level: Level, path: PathModel) {
    this.placed = signsFor(level);
    const face: number[] = [], uv: number[] = [], back: number[] = [];
    const posts: Matrix4[] = [];
    const W = 1.1, H = 1.1, TOP = 2.6;
    for (const s of this.placed) {
      const p = toThree(path, s.at, s.x);
      const y = p.y;
      // the face looks back down the road at oncoming riders (three -z is forward, so it faces +z rotated by yaw)
      const fx = Math.cos(p.yaw), fz = -Math.sin(p.yaw); // sideways unit vector in three space
      const nx = Math.sin(p.yaw), nz = Math.cos(p.yaw); // toward the rider
      const corners = [[-W / 2, TOP], [W / 2, TOP], [W / 2, TOP + H], [-W / 2, TOP + H]] as const;
      const v = corners.map(([a, b]) => [p.x + fx * a + nx * 0.03, y + b, p.z + fz * a + nz * 0.03]);
      const vb = corners.map(([a, b]) => [p.x + fx * a - nx * 0.01, y + b, p.z + fz * a - nz * 0.01]);
      for (const i of [0, 1, 2, 0, 2, 3]) face.push(...v[i]!);
      for (const i of [0, 2, 1, 0, 3, 2]) back.push(...vb[i]!);
      const idx = KINDS.indexOf(s.kind);
      const u0 = (idx % COLS) / COLS, u1 = u0 + 1 / COLS;
      const v1 = 1 - Math.floor(idx / COLS) / ROWS, v0 = v1 - 1 / ROWS;
      const cuv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) uv.push(...cuv[i]!);
      posts.push(new Matrix4().compose(new Vector3(p.x, y + TOP / 2 + 0.3, p.z), new Quaternion().setFromEuler(new Euler(0, p.yaw, 0)), new Vector3(1, 1, 1)));
    }
    if (this.placed.length) {
      const fg = new BufferGeometry();
      fg.setAttribute('position', new Float32BufferAttribute(face, 3));
      fg.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      fg.computeVertexNormals();
      const bg = new BufferGeometry();
      bg.setAttribute('position', new Float32BufferAttribute(back, 3));
      bg.computeVertexNormals();
      const pg = new CylinderGeometry(0.045, 0.045, TOP + 0.6, 6);
      this.geos.push(fg, bg, pg);
      const fm = new Mesh(fg, this.faceMat), bm = new Mesh(bg, this.backMat);
      fm.frustumCulled = bm.frustumCulled = false;
      const pm = new InstancedMesh(pg, this.postMat, posts.length);
      posts.forEach((m, i) => pm.setMatrixAt(i, m));
      pm.frustumCulled = false;
      this.group.add(fm, bm, pm);
    }
    scene.add(this.group);
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.faceMat.dispose();
    this.backMat.dispose();
    this.postMat.dispose();
    this.tex?.dispose();
    this.group.removeFromParent();
  }
}
