import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, CylinderGeometry, DoubleSide, Euler, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, PlaneGeometry, MeshBasicMaterial, Object3D, Points, PointsMaterial, RepeatWrapping, ShaderMaterial, SphereGeometry, type Scene, type Texture,
} from 'three';
import type { PathModel } from '../world/path';
import { segmentLayout } from '../world/segments';
import { SEGMENT_LENGTH } from '../world/catalog';
import { terrainOffset } from '../world/terrain';
import type { ThemeId } from '../world/themes';
import { toThree } from './road';
import { assets } from '../assets/loader';

function radialTexture(stops: [number, string][]): CanvasTexture {
  if (typeof document === 'undefined') return new CanvasTexture({ width: 1, height: 1 } as unknown as HTMLCanvasElement); // tests (no DOM)
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [o, col] of stops) grd.addColorStop(o, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** Soft additive glow around street lamps: one draw call for all of them. */
export class Halos {
  private geo = new BufferGeometry();
  private mat: PointsMaterial;
  readonly points: Points;
  private lastKey = '';
  private tex = radialTexture([[0, 'rgba(255,200,120,1)'], [0.25, 'rgba(255,170,70,.55)'], [1, 'rgba(255,150,40,0)']]);

  constructor(scene: Scene, private path: PathModel, private levelId: number, private theme: ThemeId, private ahead: number) {
    this.mat = new PointsMaterial({ map: this.tex, size: 5.5, transparent: true, depthWrite: false, blending: AdditiveBlending, color: 0xffffff, opacity: 0.9 });
    this.geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(3 * 80), 3));
    this.geo.setDrawRange(0, 0);
    this.points = new Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  update(simZ: number): void {
    const seg = Math.floor(simZ / SEGMENT_LENGTH);
    const key = `${seg}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    const arr = this.geo.getAttribute('position').array as Float32Array;
    let n = 0;
    for (let i = Math.max(0, seg - 1); i <= seg + this.ahead && n < 80; i++) {
      for (const p of segmentLayout(i, this.theme)) {
        if (p.type !== 'lamp' || n >= 80) continue;
        const lat = p.x - Math.sign(p.x) * 1.1;
        const s = i * SEGMENT_LENGTH + p.z;
        const w = toThree(this.path, s, lat);
        arr[n * 3] = w.x;
        arr[n * 3 + 1] = w.y + terrainOffset(this.levelId, s, p.x) + 5.75;
        arr[n * 3 + 2] = w.z;
        n++;
      }
    }
    this.geo.setDrawRange(0, n);
    this.geo.getAttribute('position').needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.tex.dispose();
    this.points.removeFromParent();
  }
}

/** Warm pools of lamplight on the road under each street lamp: one instanced draw call, no real lights. */
export class LightPools {
  private geo = new PlaneGeometry(1, 1);
  private mat: MeshBasicMaterial;
  private tex = radialTexture([[0, 'rgba(255,190,110,.9)'], [0.4, 'rgba(255,160,70,.35)'], [1, 'rgba(255,140,40,0)']]);
  readonly mesh: InstancedMesh;
  private lastKey = '';
  private m = new Matrix4();
  private q = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));

  /** Long shimmering reflections of each lamp on wet tarmac and mud, stretched toward the viewer. */
  readonly streaks: InstancedMesh;
  private streakTex = radialTexture([[0, 'rgba(255,205,140,.95)'], [0.35, 'rgba(255,170,80,.4)'], [1, 'rgba(255,150,50,0)']]);
  private streakMat: MeshBasicMaterial;

  constructor(scene: Scene, private path: PathModel, private levelId: number, private theme: ThemeId, private ahead: number, private wetAt: (s: number) => boolean = () => false) {
    this.mat = new MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: true, opacity: 0.8 });
    this.streakMat = new MeshBasicMaterial({ map: this.streakTex, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: true, opacity: 0.9 });
    this.streaks = new InstancedMesh(this.geo, this.streakMat, 40);
    this.streaks.count = 0;
    this.streaks.frustumCulled = false;
    this.streaks.renderOrder = 1;
    scene.add(this.streaks);
    this.mesh = new InstancedMesh(this.geo, this.mat, 40);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
  }

  update(simZ: number): void {
    const seg = Math.floor(simZ / SEGMENT_LENGTH);
    if (String(seg) === this.lastKey) return;
    this.lastKey = String(seg);
    let n = 0, k = 0;
    for (let i = Math.max(0, seg - 1); i <= seg + this.ahead && n < 40; i++) {
      for (const p of segmentLayout(i, this.theme)) {
        if (p.type !== 'lamp' || n >= 40) continue;
        const s = i * SEGMENT_LENGTH + p.z;
        const w = toThree(this.path, s, p.x * 0.35);
        this.m.compose(new Vector3(w.x, w.y + 0.09, w.z), this.q, new Vector3(11, 11, 1));
        this.mesh.setMatrixAt(n++, this.m);
        if (this.wetAt(s)) {
          // a reflection lies on the road between the lamp and the viewer, long and thin
          const r = toThree(this.path, s - 5, p.x * 0.55);
          const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), r.yaw).multiply(this.q);
          this.m.compose(new Vector3(r.x, r.y + 0.1, r.z), q, new Vector3(1.8, 14, 1));
          this.streaks.setMatrixAt(k++, this.m);
        }
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.streaks.count = k;
    this.streaks.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.tex.dispose();
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.streakMat.dispose();
    this.streakTex.dispose();
    this.streaks.removeFromParent();
    this.streaks.dispose();
  }
}

/** The pool of light the headlight throws on the road ahead of the bike. */
export class HeadlightCone {
  readonly mesh: Mesh;
  private geo = new PlaneGeometry(5.5, 16);
  private mat: MeshBasicMaterial;
  private tex: CanvasTexture;

  constructor(parent: Object3D) {
    const c: HTMLCanvasElement = typeof document === 'undefined' ? ({ width: 1, height: 1, getContext: () => null } as unknown as HTMLCanvasElement) : document.createElement('canvas');
    c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      const grd = g.createLinearGradient(0, 128, 0, 0);
      grd.addColorStop(0, 'rgba(255,225,170,.75)');
      grd.addColorStop(0.6, 'rgba(255,215,150,.22)');
      grd.addColorStop(1, 'rgba(255,215,150,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(26, 128); g.lineTo(38, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.closePath();
      g.fill();
    }
    this.tex = new CanvasTexture(c);
    this.mat = new MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: true });
    this.geo.rotateX(-Math.PI / 2);
    this.mesh = new Mesh(this.geo, this.mat);
    this.mesh.position.set(0, 0.07, -9.4); // in front of the bike (three -z)
    parent.add(this.mesh);
  }

  /** `strength` 0..1.4; a brighter headlight and a flash widen and brighten the cone. */
  set(strength: number, widen: number): void {
    this.mat.opacity = Math.min(1, 0.55 * strength);
    this.mesh.scale.set(1 + widen, 1, 1 + widen * 0.5);
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.tex.dispose();
    this.mesh.removeFromParent();
  }
}

/** Gradient night sky with slow clouds; follows the camera. Colours blend toward dawn on a win. */
export class SkyDome {
  private geo = new SphereGeometry(350, 24, 12);
  private mat: ShaderMaterial;
  readonly mesh: Mesh;

  constructor(scene: Scene, horizon: number, zenith: number, clouds: boolean, night: Texture | null = null, dayTex: Texture | null = null) {
    for (const t of [night, dayTex]) if (t) { t.wrapS = RepeatWrapping; t.wrapT = ClampToEdgeWrapping; t.needsUpdate = true; }
    if (night && !dayTex) dayTex = night;
    this.mat = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uHorizon: { value: new Color(horizon) }, uZenith: { value: new Color(zenith) }, uTime: { value: 0 }, uClouds: { value: clouds ? 1 : 0 },
        uNight: { value: night }, uDayTex: { value: dayTex }, uPhoto: { value: night ? 1 : 0 }, uDay: { value: 0 }, uYaw: { value: 0 }, uSun: { value: new Vector3(-0.36, 0.26, -0.9).normalize() } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uHorizon; uniform vec3 uZenith; uniform float uTime; uniform float uClouds;
        uniform sampler2D uNight; uniform sampler2D uDayTex; uniform float uPhoto; uniform float uDay; uniform float uYaw; uniform vec3 uSun;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          float t = clamp(vDir.y * 1.6, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(t, 0.7));
          if (uClouds > 0.5 && vDir.y > 0.02) {
            vec2 uv = vDir.xz / (vDir.y + 0.25) * 1.6 + vec2(uTime * 0.01, 0.0);
            float c = smoothstep(0.52, 0.85, n(uv) * 0.6 + n(uv * 2.3) * 0.4);
            col = mix(col, uHorizon * 1.5 + 0.02, c * 0.5 * (1.0 - t * 0.5));
          }
          if (uPhoto > 0.5) {
            // photographed sky (Poly Haven, CC0), equirectangular; the night photo is dimmed to moonlight,
            // and the haze toward the horizon is the fog colour, so the land fades into it
            vec2 uv = vec2(atan(vDir.z, vDir.x) / 6.2831853 + 0.5 + uYaw, asin(clamp(vDir.y, -1.0, 1.0)) / 3.1415927 + 0.5);
            vec3 night = texture2D(uNight, uv).rgb * 0.55;
            vec3 day = texture2D(uDayTex, uv).rgb;
            vec3 photo = mix(night, day, uDay);
            float haze = 1.0 - smoothstep(-0.02, 0.22, vDir.y);
            col = mix(photo, uHorizon, haze * mix(0.85, 0.55, uDay));
          }
          if (uDay > 0.01) {
            // the sun: a bright disc, a tight glare and a wide warm glow, high ahead and to the left (matches the sun light)
            float d = dot(normalize(vDir), uSun);
            vec3 sun = smoothstep(0.9993, 0.9997, d) * vec3(4.0, 3.7, 3.1) + pow(max(d, 0.0), 220.0) * vec3(1.6, 1.4, 1.0) + pow(max(d, 0.0), 8.0) * vec3(0.35, 0.28, 0.16);
            col = mix(col, mix(vec3(0.62, 0.78, 0.95), vec3(0.24, 0.47, 0.82), pow(t, 0.6)), uDay * (1.0 - uPhoto) * 0.9);
            col += sun * uDay;
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.mesh = new Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    scene.add(this.mesh);
  }

  /** Direction to the sun (world space, unit). */
  setSun(x: number, y: number, z: number): void { (this.mat.uniforms.uSun!.value as Vector3).set(x, y, z).normalize(); }
  update(camX: number, camY: number, camZ: number, t: number, horizon: Color, zenith: Color, day = 0): void {
    this.mesh.position.set(camX, camY, camZ);
    this.mat.uniforms.uDay!.value = day;
    this.mat.uniforms.uTime!.value = t;
    (this.mat.uniforms.uHorizon!.value as Color).copy(horizon);
    (this.mat.uniforms.uZenith!.value as Color).copy(zenith);
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
    this.mesh.removeFromParent();
  }
}

/** Optional AI-made silhouettes (hills, town glow, treeline) on open cylinders that follow the camera, so they cost 3 draw calls. Missing images are skipped. */
export class Backdrops {
  private items: { mesh: Mesh; geo: CylinderGeometry; mat: MeshBasicMaterial | ShaderMaterial }[] = [];
  /** Haze colour (the fog) and daylight 0..1 for the textured hills. */
  look(haze: Color, day: number): void {
    for (const i of this.items) if (i.mat instanceof ShaderMaterial) { (i.mat.uniforms.uHaze!.value as Color).copy(haze); i.mat.uniforms.uDay!.value = day; }
  }

  constructor(scene: Scene, tint: Color, tier: 'low' | 'medium' | 'high') {
    // [id, radius, height, base y, arc fraction, brightness]
    const layers: [string, number, number, number, number, number][] = [
      ['bg-hills', 320, 90, 20, 1, 0.55],
      ['bg-town', 300, 40, 4, 0.25, 0.8],
      ['bg-trees', 240, 28, 6, 1, 0.35],
    ];
    for (const [id, r, h, y, arc, b] of layers) {
      if (tier === 'low' && id !== 'bg-hills') continue;
      const tex = assets.texture(id);
      if (!tex) continue;
      tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
      const geo = new CylinderGeometry(r, r, h, 32, 1, true, 0, Math.PI * 2 * arc);
      const land = id !== 'bg-town';
      const mat: MeshBasicMaterial | ShaderMaterial = land && assets.texture('grass') && assets.texture('rock')
        ? new ShaderMaterial({
          transparent: true, depthWrite: false, side: DoubleSide, fog: false,
          uniforms: { uMap: { value: tex }, uGrass: { value: assets.texture('grass') }, uRock: { value: assets.texture('rock') }, uHaze: { value: new Color().copy(tint) }, uDay: { value: 0 }, uB: { value: b }, uNear: { value: id === 'bg-trees' ? 1 : 0 } },
          vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `
            varying vec2 vUv; uniform sampler2D uMap; uniform sampler2D uGrass; uniform sampler2D uRock; uniform vec3 uHaze; uniform float uDay; uniform float uB; uniform float uNear;
            void main() {
              vec4 s = texture2D(uMap, vUv);
              if (s.a < 0.03) discard;
              float above = texture2D(uMap, vUv + vec2(0.0, 0.02)).a;
              float rim = clamp(s.a - above, 0.0, 1.0);
              float g = texture2D(uGrass, vUv * vec2(90.0, 9.0)).r;
              float r = texture2D(uRock, vUv * vec2(60.0, 6.0)).r;
              float rocky = smoothstep(0.5, 0.75, texture2D(uRock, vUv * vec2(9.0, 1.4)).r) * (1.0 - uNear);
              vec3 grass = mix(vec3(0.05, 0.08, 0.05), vec3(0.32, 0.42, 0.22), uDay) * (0.55 + 0.9 * g);
              vec3 rock = mix(vec3(0.07, 0.07, 0.08), vec3(0.46, 0.43, 0.38), uDay) * (0.55 + 0.9 * r);
              vec3 trees = mix(vec3(0.03, 0.05, 0.03), vec3(0.16, 0.24, 0.12), uDay) * (0.6 + 0.8 * g);
              vec3 col = mix(mix(grass, rock, rocky), trees, uNear) * (0.6 + uB);
              col += rim * mix(vec3(0.25, 0.32, 0.42), vec3(0.55, 0.5, 0.36), uDay); // moon or sun catching the ridge
              float haze = (1.0 - vUv.y) * mix(0.7, 0.45, uNear) + mix(0.25, 0.35, uDay) * (1.0 - uNear);
              col = mix(col, uHaze, clamp(haze, 0.0, 0.92));
              gl_FragColor = vec4(col, s.a);
            }`,
        })
        : new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: DoubleSide, fog: false, color: new Color(b, b, b).lerp(tint, 0.25) });
      const mesh = new Mesh(geo, mat);
      mesh.position.y = y + h / 2;
      mesh.frustumCulled = false;
      mesh.renderOrder = -9;
      scene.add(mesh);
      this.items.push({ mesh, geo, mat });
    }
  }

  update(x: number, z: number): void {
    for (const i of this.items) { i.mesh.position.x = x; i.mesh.position.z = z; }
  }

  dispose(): void {
    for (const i of this.items) { i.geo.dispose(); i.mat.dispose(); i.mesh.removeFromParent(); }
    this.items = [];
  }
}