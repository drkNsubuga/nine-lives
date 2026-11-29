import { Group, type AnimationClip, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MANIFEST, type AssetEntry } from './manifest';

/** Lazy GLB loader (Meshopt). Any failure resolves to `null`; callers fall back to procedural models. */
export class Assets {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private cache = new Map<string, Object3D>();
  private clipCache = new Map<string, AnimationClip[]>();

  entries(kind: AssetEntry['kind'] = 'model'): AssetEntry[] {
    return MANIFEST.filter((e) => e.kind === kind);
  }

  /** Loads every model in the manifest (or `ids`), reporting 0..1 progress. Never rejects. */
  async loadModels(onProgress: (p: number) => void, ids?: string[]): Promise<void> {
    const list = this.entries('model').filter((e) => !ids || ids.includes(e.id));
    if (list.length === 0) { onProgress(1); return; }
    const done = new Map<string, number>(list.map((e) => [e.id, 0]));
    const report = () => onProgress([...done.values()].reduce((a, b) => a + b, 0) / list.length);
    await Promise.all(list.map(async (e) => {
      try {
        const base = import.meta.env.BASE_URL ?? './';
        const gltf = await this.loader.loadAsync(`${base}${e.file}`, (ev) => {
          if (ev.lengthComputable && ev.total > 0) { done.set(e.id, ev.loaded / ev.total); report(); }
        });
        this.cache.set(e.id, gltf.scene);
        this.clipCache.set(e.id, gltf.animations);
      } catch {
        /* missing or corrupt file: procedural fallback is used */
      }
      done.set(e.id, 1);
      report();
    }));
  }

  has(id: string): boolean {
    return this.cache.has(id);
  }

  /** A fresh clone (shared geometry and materials), or null when the asset is unavailable. */
  clone(id: string): Object3D | null {
    const src = this.cache.get(id);
    if (!src) return null;
    const g = new Group();
    g.add(src.clone(true));
    return g;
  }

  clips(id: string): AnimationClip[] {
    return this.clipCache.get(id) ?? [];
  }

  raw(id: string): Object3D | null {
    return this.cache.get(id) ?? null;
  }
}

export const assets = new Assets();
