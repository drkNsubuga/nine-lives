import { AnimationMixer, Group, MeshBasicMaterial, type AnimationAction, type Object3D } from 'three';
import { assets } from '../assets/loader';
import { fitModel, silhouette } from './models';

export type CreatureKind = 'person' | 'dog' | 'goat' | 'cow' | 'ghost';

interface Slot {
  root: Group;
  mixer: AnimationMixer | null;
  action: AnimationAction | null;
  active: boolean;
}

const SPEC: Record<CreatureKind, { model: string; height: number; clip: RegExp; count: number }> = {
  person: { model: 'person', height: 1.7, clip: /^walk$/i, count: 5 },
  dog: { model: 'dog', height: 0.6, clip: /^walk$/i, count: 3 },
  goat: { model: 'goat', height: 0.85, clip: /^walk$/i, count: 3 },
  cow: { model: 'cow', height: 1.45, clip: /^walk$/i, count: 3 },
  ghost: { model: 'person', height: 2.3, clip: /^idle$/i, count: 12 },
};

/** Rigged CC0 people and animals. People and ghosts are faceless flat silhouettes (no faces, per the style guide). */
export class Creatures {
  readonly group = new Group();
  private slots = new Map<CreatureKind, Slot[]>();
  private mats: MeshBasicMaterial[] = [];
  private enabled = false;

  constructor() {
    const pale = new MeshBasicMaterial({ color: 0xcfeee8 });
    const ghost = new MeshBasicMaterial({ color: 0x7fe0d0, transparent: true, opacity: 0.48, depthWrite: false });
    this.mats.push(pale, ghost);
    for (const kind of Object.keys(SPEC) as CreatureKind[]) {
      const spec = SPEC[kind];
      const src = assets.raw(spec.model);
      if (!src) continue;
      this.enabled = true;
      const clips = assets.clips(spec.model);
      const list: Slot[] = [];
      for (let i = 0; i < spec.count; i++) {
        const fitted = fitModel(src, { height: spec.height }, true);
        if (kind === 'person') silhouette(fitted, pale);
        else if (kind === 'ghost') silhouette(fitted, ghost);
        const root = new Group();
        root.add(fitted);
        root.visible = false;
        let mixer: AnimationMixer | null = null;
        let action: AnimationAction | null = null;
        const clip = clips.find((c) => spec.clip.test(c.name));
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
