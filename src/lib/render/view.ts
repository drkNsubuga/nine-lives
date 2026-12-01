import { ACESFilmicToneMapping, Color, type CubeTexture, DirectionalLight, FogExp2, HemisphereLight, Object3D, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';
import type { Level } from '../core/levels';
import type { State } from '../core/sim';
import { sectionAt, surfaceAt } from '../core/surface';
import { zoneAt, zoneIndexAt } from '../core/zones';
import { buildPath, type PathModel } from '../world/path';
import { DAWN, themeFor, type Theme } from '../world/themes';
import { assets } from '../assets/loader';
import { Backdrops, Halos, LightPools, SkyDome } from './atmosphere';
import { HauntFx } from './hauntfx';
import { Bike } from './bike';
import { Furniture } from './furniture';
import { Ghosts, Sky } from './ghosts';
import { HeavyRain } from './rain';
import { Signs } from './signs';
import { nightEnvMap } from './envmap';
import { Hazards } from './hazards';
import { PropField } from './props';
import { TIERS, type Tier } from './quality';
import { Road, toThree } from './road';
import { Spray } from './spray';
import { Terrain } from './terrain';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Overcast tropical daylight (the rainy road stays grey and wet). */
const DAY = { fogColor: 0xbfd2dc, fogRain: 0x8e9aa2, hemiSky: 0xeaf4ff, hemiGround: 0x7a6a4a, hemiIntensity: 2.1, hemiRain: 1.4, zenith: 0x5c8fd6 } as const;

export interface ViewOptions {
  canvas: HTMLCanvasElement;
  level: Level;
  tier: Tier;
  reducedMotion: boolean;
  antialias: boolean;
  /** A brighter headlight from the shop. */
  brightLight?: boolean;
  /** Detailed PBR models and materials are loaded (capable device). */
  hq?: boolean;
}

/** Everything three.js lives here. Reads sim state, never changes rules. Road coordinates map to world through the level path. */
export class GameView {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(62, 1, 0.3, 420);
  private hemi: HemisphereLight;
  private fog: FogExp2;
  private path: PathModel;
  private road: Road;
  private terrain: Terrain;
  private props: PropField;
  private hazards: Hazards;
  private ghosts: Ghosts;
  private furniture: Furniture;
  private rain: HeavyRain;
  private signs: Signs;
  private lightningT = -1;
  private sky: Sky;
  private spray: Spray;
  private halos: Halos;
  private dome: SkyDome;
  private fx: HauntFx;
  private heading = 0;
  private envTex: CubeTexture | null = null;
  private backdrops: Backdrops;
  private pools: LightPools;
  private horizonCol = new Color();
  private zenithCol = new Color();
  private bike = new Bike();
  private theme: Theme;
  private level: Level;
  private tier: Tier;
  private scale = 1;
  private t = 0;
  private dawn = 0;
  /** Daylight ride (Settings > Time of day). Blends in over a second so switching mid-ride is smooth. */
  private day = 0;
  private dayWanted = 0;
  setDay(on: boolean): void { this.dayWanted = on ? 1 : 0; }
  private daySky = 0;
  /** Daylight: a warm sun from high on the left, off at night (no cost then: intensity 0). */
  private sun!: DirectionalLight;
  private sunX = 0;
  private sunZ = -1;
  private fogMul = 1;
  private dreadK = 0;
  private spotK = 0;
  /** Danger thickens the fog and turns it toward ghost-teal; at a black spot the colour drains from the night. */
  setDread(d: number, blackSpot: number): void {
    this.dreadK = d;
    this.spotK = blackSpot;
  }
  private shake = 0;
  private camX = 0;
  private lastX = 0;
  private roll = 0;
  private fogColor = new Color();
  private dawnFog = new Color(DAWN.fogColor);
  private tmpA = new Color();
  private tmpB = new Color();
  private contextLost = false;
  private onLost = (e: Event) => { e.preventDefault(); this.contextLost = true; };
  private onRestored = () => { this.contextLost = false; };

  constructor(private opts: ViewOptions) {
    this.level = opts.level;
    this.tier = opts.tier;
    this.theme = themeFor(opts.level);
    this.path = buildPath(opts.level);
    this.renderer = new WebGLRenderer({ canvas: opts.canvas, antialias: opts.antialias, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = SRGBColorSpace;
    opts.canvas.addEventListener('webglcontextlost', this.onLost);
    opts.canvas.addEventListener('webglcontextrestored', this.onRestored);

    this.fogColor.setHex(this.theme.fogColor);
    this.scene.background = this.fogColor.clone();
    this.fog = new FogExp2(this.theme.fogColor, this.theme.fogDensity);
    this.scene.fog = this.fog;
    this.hemi = new HemisphereLight(this.theme.hemiSky, this.theme.hemiGround, this.theme.hemiIntensity);
    this.sun = new DirectionalLight(0xfff2d8, 0);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.bike.group);

    const ts = TIERS[opts.tier];
    this.road = new Road(this.scene, this.level, this.path, this.theme);
    this.terrain = new Terrain(this.scene, this.level, this.path, opts.tier === 'low');
    this.props = new PropField(this.scene, this.theme.id, ts.segmentsAhead, this.path, this.level.id);
    this.hazards = new Hazards(this.path);
    this.scene.add(this.hazards.group);
    this.ghosts = new Ghosts(this.scene, this.level, this.path, this.hazards.creatures);
    this.furniture = new Furniture(this.scene, this.level, this.path);
    this.spray = new Spray(this.scene);
    this.signs = new Signs(this.scene, this.level, this.path);
    this.rain = new HeavyRain(this.scene, this.theme.rain ? ts.rain : 0);
    this.grade(opts.tier);
    this.sky = new Sky(this.scene, ts.stars);
    this.halos = new Halos(this.scene, this.path, this.level.id, this.theme.id, ts.segmentsAhead);
    this.dome = new SkyDome(this.scene, this.theme.fogColor, 0x03040a, opts.tier !== 'low', assets.texture('sky-night'), assets.texture('sky-day'));
    const bodaSrc = assets.raw('boda');
    if (bodaSrc) this.bike.useModel(bodaSrc, !!opts.hq);
    // PBR models need something to reflect: the same tiny night environment the wet roads use
    if (opts.hq) { this.envTex = nightEnvMap(); this.scene.environment = this.envTex; this.scene.environmentIntensity = 0.5; }
    const wet = (s: number) => { const id = surfaceAt(this.level, s).id; return id === 'wet' || id === 'mud' || this.theme.rain; };
    this.pools = new LightPools(this.scene, this.path, this.level.id, this.theme.id, ts.segmentsAhead, wet);
    this.pools.mesh.visible = opts.tier !== 'low';
    this.backdrops = new Backdrops(this.scene, this.horizonCol, opts.tier);
    this.fx = new HauntFx(this.scene, this.level, this.path, opts.tier, this.theme.rain);
    this.bike.setBright(!!opts.brightLight);
    this.resize();
  }

  /** Debug access to the player bike (?debug=1). */
  get debugBike(): Object3D {
    return this.bike.group;
  }
  /** Debug access to the scene graph (?debug=1). */
  get debugScene(): Scene {
    return this.scene;
  }

  get drawCalls(): number {
    return this.renderer.info.render.calls;
  }

  /** Estimated draw calls by layer, for the debug overlay. */
  get layerCalls(): Record<string, number> {
    return { road: this.road.drawCalls, props: this.props.drawCalls, hazards: this.hazards.drawCalls, ghosts: this.ghosts.drawCalls, furniture: this.furniture.drawCalls };
  }

  setQuality(tier: Tier, scale: number): void {
    this.tier = tier;
    this.scale = scale;
    this.resize();
    this.rain.setVisible(this.theme.rain && TIERS[tier].rain > 0);
    this.grade(tier);
    this.pools.mesh.visible = tier !== 'low';
  }

  resize(): void {
    const c = this.opts.canvas;
    const w = c.clientWidth || window.innerWidth;
    const h = c.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, TIERS[this.tier].maxDpr) * this.scale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // portrait phones: widen the field of view so all four lanes stay visible
    this.camera.fov = this.camera.aspect < 0.8 ? 78 : 62;
    this.camera.updateProjectionMatrix();
  }

  /** Headlight flash pulse. */
  flash(): void {
    this.bike.flash();
  }

  /** A lightning strike (Rainy Ridge). Thunder follows from the audio engine. */
  lightning(): void {
    this.lightningT = 0;
  }

  /** Cheap colour grade on the canvas: deeper contrast, cooler and less saturated in the rain. Off on low. */
  private grade(tier: Tier): void {
    const c = this.renderer.domElement;
    if (!c.style) return;
    c.style.filter = tier === 'low' ? '' : this.theme.rain ? 'contrast(1.12) saturate(0.82) brightness(1.04)' : 'contrast(1.08) saturate(0.9) brightness(1.03)';
  }

  /** Thrown off the bike: the bike tumbles, the camera jolts hard. */
  crash(side: number): void {
    this.bike.crash(side);
    if (!this.opts.reducedMotion) this.shake = 1.1;
  }

  hitShake(): void {
    if (!this.opts.reducedMotion) this.shake = 0.45;
  }

  render(s: State, dt: number, running: boolean): void {
    if (this.contextLost) return;
    this.t += dt;
    const inZone = zoneIndexAt(s.z, this.level) >= 0;
    const surface = surfaceAt(this.level, s.z);
    this.fogMul = lerp(this.fogMul, inZone ? 1.7 : 1, Math.min(1, dt * 2));
    if (s.phase === 'win') this.dawn = Math.min(1, this.dawn + dt / 3);
    this.day += Math.sign(this.dayWanted - this.day) * Math.min(Math.abs(this.dayWanted - this.day), dt);
    const day = this.day;
    const d = Math.max(this.dawn * (1 - day), 0);
    // dust hangs in the air on murram and gravel
    const dustFog = surface.dust ? 1.12 : 1;
    this.fog.density = lerp(this.theme.fogDensity * this.fogMul * dustFog, 0.008, d);
    this.fog.color.setHex(this.theme.fogColor).lerp(this.dawnFog, d).lerp(this.tmpA.setHex(this.theme.rain ? DAY.fogRain : DAY.fogColor), day);
    this.fog.density = lerp(this.fog.density, this.theme.rain ? 0.011 : 0.0065, day);
    this.fog.density *= 1 + this.dreadK * 0.9 + this.spotK * 0.6;
    this.fog.color.lerp(this.tmpB.setHex(0x1c3a3a), Math.min(0.7, this.dreadK * 0.5 + this.spotK * 0.45));
    (this.scene.background as Color).copy(this.fog.color);
    this.hemi.color.copy(this.tmpA.setHex(this.theme.hemiSky).lerp(this.tmpB.setHex(DAWN.hemiSky), d).lerp(this.tmpB.setHex(DAY.hemiSky), day));
    this.hemi.groundColor.copy(this.tmpA.setHex(this.theme.hemiGround).lerp(this.tmpB.setHex(DAWN.hemiGround), d).lerp(this.tmpB.setHex(DAY.hemiGround), day));
    this.hemi.intensity = lerp(lerp(this.theme.hemiIntensity, DAWN.hemiIntensity, d), this.theme.rain ? DAY.hemiRain : DAY.hemiIntensity, day) * (1 - this.spotK * 0.35);
    this.daySky = day;
    this.sun.intensity = day * (this.theme.rain ? 1.4 : 3.2);
    this.sun.visible = day > 0.01;
    this.renderer.toneMappingExposure = 1.15 + day * 0.3;

    const laneVel = (s.x - this.lastX) / Math.max(dt, 1e-3);
    this.lastX = s.x;
    const blink = s.invuln > 0 && Math.floor(this.t * 10) % 2 === 0; // 5 Hz, under the 6 Hz cap
    const bw = toThree(this.path, s.z, s.x);
    // the bike points where it is going: along the road plus the sideways motion of a lane change or a slide
    const sp = Math.max(2, running ? s.speed : 0);
    const ah = toThree(this.path, s.z + 2, s.x + (s.vx / sp) * 2);
    const want = Math.atan2(bw.x - ah.x, bw.z - ah.z);
    let dy = want - this.heading;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.heading += dy * Math.min(1, dt * 12);
    this.bike.update(bw.x, bw.y, bw.z, this.heading, s.vx, sectionAt(this.level, s.z).curve, running ? s.speed : 0, this.t, blink, s.sliding ? 1 : 0, dt, this.opts.reducedMotion);
    this.props.update(s.z);
    this.halos.update(s.z);
    this.pools.update(s.z);
    this.pools.mesh.visible = this.tier !== 'low' && this.daySky < 0.5;
    this.halos.points.visible = this.daySky < 0.5;
    this.hazards.update(s.hazards, this.t, running ? dt : 0);
    const zn = zoneAt(s.z + 25, this.level) ?? zoneAt(s.z, this.level);
    this.ghosts.update(s.z, this.t, inZone, running ? dt : 0, s.x, !zn || s.speed <= zn.limit + 0.5);
    this.furniture.update(s.t);
    this.furniture.gates(s.gateT, dt);
    this.fx.update(s.z, this.t, this.dreadK, this.spotK, this.daySky);
    // lightning: two quick white flicks, then a fading glow over the hills
    let flash = 0;
    if (this.lightningT >= 0) {
      const lt = (this.lightningT += dt);
      flash = lt < 0.07 ? 1 : lt < 0.15 ? 0.15 : lt < 0.24 ? 0.85 : Math.max(0, 0.5 - (lt - 0.24) * 1.2);
      if (lt > 0.7) this.lightningT = -1;
      if (this.opts.reducedMotion) flash = Math.min(flash, 0.35);
    }
    this.hemi.intensity += flash * 2.6;
    this.rain.update(bw.x, bw.y, bw.z, this.heading, running ? s.speed : 0, running ? dt : 0, flash);
    const back = { x: Math.sin(bw.yaw), z: Math.cos(bw.yaw) };
    this.spray.emit(bw.x, bw.z, back.x, back.z, bw.y, running ? s.speed : 0, surface.dust ? 'dust' : surface.splash ? 'splash' : 'none', dt, s.sliding);

    // chase camera follows the road path and lateral motion smoothly
    // it swings out behind the bike's heading in a lane change, so the turn reads on screen
    this.camX = lerp(this.camX, s.x * 0.6 - s.vx * 0.22, Math.min(1, dt * 4));
    this.shake = Math.max(0, this.shake - dt);
    const rough = !this.opts.reducedMotion && s.speed > 6 && (surface.id === 'potholed' || surface.id === 'gravel' || surface.id === 'murram') ? (surface.id === 'potholed' ? 0.025 : 0.035) : 0;
    const sh = (this.shake > 0 ? Math.sin(this.t * 90) * this.shake * 0.25 : 0) + (rough ? Math.sin(this.t * 53) * rough : 0);
    const cp = toThree(this.path, s.z - 7.2, this.camX);
    const lp = toThree(this.path, s.z + 14, s.x * 0.5 + s.vx * 0.5);
    this.camera.position.set(cp.x + sh, cp.y + 3.5 + Math.abs(sh) * 0.4, cp.z);
    if (this.sun.visible) {
      // ahead along the road and to the right, about 20 degrees up (clear of the far ridge, inside the view); eased through bends
      const fx = lp.x - cp.x, fz = lp.z - cp.z, fl = Math.hypot(fx, fz) || 1;
      const ax = fx / fl, az = fz / fl;
      this.sunX = lerp(this.sunX, ax * 0.9 - az * 0.4, Math.min(1, dt * 0.5));
      this.sunZ = lerp(this.sunZ, az * 0.9 + ax * 0.4, Math.min(1, dt * 0.5));
      this.dome.setSun(this.sunX, 0.36, this.sunZ);
      this.sun.position.set(cp.x + this.sunX * 100, cp.y + 40, cp.z + this.sunZ * 100);
      this.sun.target.position.set(cp.x, cp.y, cp.z);
    }
    this.camera.lookAt(lp.x, lp.y + 1.3, lp.z);
    this.roll = lerp(this.roll, s.sliding && !this.opts.reducedMotion ? Math.max(-0.08, Math.min(0.08, -s.vx * 0.02)) : 0, Math.min(1, dt * 6));
    this.camera.rotateZ(this.roll);
    this.sky.update(this.camera.position, lerp(this.theme.starAlpha, 0, Math.max(d, this.daySky)), bw.yaw);
    this.horizonCol.copy(this.fog.color);
    if (flash > 0) this.horizonCol.lerp(this.tmpB.setHex(0x8aa0c8), flash * 0.6);
    this.zenithCol.setHex(0x03040a).lerp(this.tmpB.setHex(0x5a7bd8), d * 0.9).lerp(this.tmpB.setHex(DAY.zenith), this.daySky);
    this.backdrops.update(this.camera.position.x, this.camera.position.z);
    this.backdrops.look(this.horizonCol, this.daySky);
    this.dome.update(this.camera.position.x, this.camera.position.y, this.camera.position.z, this.t, this.horizonCol, this.zenithCol, this.daySky);
    // speed widens the view a little and the camera bobs; both are off with reduced motion
    if (!this.opts.reducedMotion) {
      const base = this.camera.aspect < 0.8 ? 78 : 62;
      this.camera.fov = base + Math.min(1, s.speed / 30) * 7;
      this.camera.updateProjectionMatrix();
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.opts.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.opts.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.bike.dispose();
    this.road.dispose();
    this.terrain.dispose();
    this.props.dispose();
    this.hazards.dispose();
    this.ghosts.dispose();
    this.furniture.dispose();
    this.spray.dispose();
    this.rain.dispose();
    this.signs.dispose();
    this.sky.dispose();
    this.halos.dispose();
    this.dome.dispose();
    this.fx.dispose();
    this.backdrops.dispose();
    this.pools.dispose();
    this.envTex?.dispose();
    this.renderer.dispose();
  }
}
