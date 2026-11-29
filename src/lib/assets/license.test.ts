import { describe, expect, it } from 'vitest';
import { validateManifest } from './license';
import type { AssetEntry } from './manifest.types';

const ok: AssetEntry = { id: 'a', kind: 'model', file: 'models/a.glb', name: 'A', author: 'Kenney', license: 'CC0-1.0', url: 'https://kenney.nl' };

describe('licence guard', () => {
  it('requires provenance for generated assets', () => {
    const snd: AssetEntry = { ...ok, id: 'g', kind: 'audio', license: 'generated-elevenlabs', note: 'generated 2026-12-01; plan: creator; prompt: soft chime' };
    expect(validateManifest([snd])).toEqual([]);
    expect(validateManifest([{ ...snd, note: 'made it' }]).length).toBeGreaterThan(0);
    const img: AssetEntry = { ...ok, id: 'i', kind: 'texture', license: 'generated-ai', url: '', note: 'tool: SomeTool; generated 2026-12-01; prompt: hills at night' };
    expect(validateManifest([img])).toEqual([]);
    expect(validateManifest([{ ...img, note: 'tool: x' }]).length).toBeGreaterThan(0);
  });
  it('accepts allowed licences', () => {
    expect(validateManifest([ok, { ...ok, id: 'b', license: 'CC-BY-4.0' }, { ...ok, id: 'c', license: 'own', url: '' }])).toEqual([]);
  });
  it('rejects NC, GPL, unknown and duplicates', () => {
    for (const license of ['CC-BY-NC-4.0', 'GPL-3.0', 'LGPL-2.1', 'unknown', 'free to use']) {
      expect(validateManifest([{ ...ok, license }]).length).toBeGreaterThan(0);
    }
    expect(validateManifest([ok, ok]).some((p) => p.message === 'duplicate id')).toBe(true);
  });
});

