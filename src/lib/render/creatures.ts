import { AnimationMixer, Group, type AnimationAction, type IUniform, type Material, type Object3D } from 'three';
import { ghostMaterial } from './ghostmat';
import { assets } from '../assets/loader';
import { fitModel, silhouette } from './models';

export type CreatureKind = 'person' | 'dog' | 'goat' | 'cow' | 'ghost';

interface Slot {
  root: Group;
  mixer: AnimationMixer | null;
  action: AnimationAction | null;
  active: boolean;
}

const SPEC: Record<CreatureKind, { model: string; alt?: string[]; hq?: string[]; height: number; clip: RegExp; count: number }> = {
  // pedestrians: real 3D adults (three different people), walking; no children
  person: { model: 'person', alt: ['person', 'person2', 'ghostA'], hq: ['hq-walker-m', 'hq-walker-f'], height: 1.72, clip: /^walk$/i, count: 6 },
  dog: { model: 'dog', height: 0.75, clip: /^walk$/i, count: 3 },
  goat: { model: 'goat', height: 0.85, clip: /^walk$/i, count: 3 },
  cow: { model: 'cow', height: 1.45, clip: /^walk$/i, count: 3 },
  // ghosts: three different people (falls back to the walker model), slightly taller than life
  ghost: { model: 'person', alt: ['ghostA', 'ghostB', 'ghostC'], hq: ['hq-walker-m', 'hq-walker-f'], height: 1.85, clip: /^(idle|walk)$/i, count: 16 },
};

/** Rigged CC0 people and animals. Pedestrians keep their own textured look; ghosts get the translucent ghost skin. */
export class Creatures {
  readonly group = new Group();
  private slots = new Map<CreatureKind, Slot[]>();
  private mats: Material[] = [];
  private ghostTime: IUniform<number>;
  private ghostFade: IUniform<number>;
  private enabled = false;

  constructor() {
    const g = ghostMaterial();
    const ghost = g.mat;
    this.ghostTime = g.time;
    this.ghostFade = g.fade;
    this.mats.push(ghost);
    for (const kind of Object.keys(SPEC) as CreatureKind[]) {
      const spec = SPEC[kind];
      // capable devices: scanned, realistic people (Renderpeople, CC-BY) when they loaded; otherwise the light set
      const hqModels = (spec.hq ?? []).filter((m) => assets.raw(m));
      const models = hqModels.length ? hqModels : (spec.alt ?? []).filter((m) => assets.raw(m));
      if (models.length === 0 && assets.raw(spec.model)) models.push(spec.model);
      if (models.length === 0) continue;
      this.enabled = true;
      const list: Slot[] = [];
      for (let i = 0; i < spec.count; i++) {
        const id = models[i % models.length]!;
        const src = assets.raw(id)!;
        const clips = assets.clips(id);
        const fitted = fitModel(src, { height: spec.height }, true);
        if (kind === 'ghost') silhouette(fitted, ghost);
        const root = new Group();
        root.add(fitted);
        root.visible = false;
        let mixer: AnimationMixer | null = null;
        let action: AnimationAction | null = null;
        const clip = clips.find((c) => spec.clip.test(c.name)) ?? (id.startsWith('hq-') ? clips[0] : undefined);
        if (clip) {
          mixer = new AnimationMixer(fitted);
          action = mixer.clipAction(clip);
          action.play();
          mixer.setTime(i * 0.37);
        }
        this.group.add(root);
        list.push({ root, mixer, action, active: false });
      }
      this.slots.set(kind, list);
    }
  }

  get available(): boolean {
    return this.enabled;
  }

  has(kind: CreatureKind): boolean {
    return this.slots.has(kind);
  }

  /** Marks all slots of a kind unused; call `place` for each live creature, then `finish`. */
  begin(kind: CreatureKind): void {
    this.slots.get(kind)?.forEach((s) => (s.active = false));
  }

  place(kind: CreatureKind, index: number, x: number, y: number, z: number, yaw: number, dt: number, animate = true): Object3D | null {
    const s = this.slots.get(kind)?.[index];
    if (!s) return null;
    s.active = true;
    s.root.visible = true;
    s.root.position.set(x, y, z);
    s.root.rotation.y = yaw;
    if (animate) s.mixer?.update(dt);
    return s.root;
  }

  /** Ghost shader clock and fade (0 = gone, 1 = fully there). */
  ghostTick(t: number, fade: number): void {
    this.ghostTime.value = t;
    this.ghostFade.value = fade;
  }

  capacity(kind: CreatureKind): number {
    return this.slots.get(kind)?.length ?? 0;
  }

  finish(kind: CreatureKind): void {
    this.slots.get(kind)?.forEach((s) => { if (!s.active) s.root.visible = false; });
  }

  get drawCalls(): number {
    let n = 0;
    for (const list of this.slots.values()) for (const s of list) if (s.root.visible) n++;
    return n;
  }

  dispose(): void {
    this.mats.forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}
