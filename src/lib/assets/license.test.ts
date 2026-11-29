import { describe, expect, it } from 'vitest';
import { validateManifest } from './license';
import type { AssetEntry } from './manifest.types';

const ok: AssetEntry = { id: 'a', kind: 'model', file: 'models/a.glb', name: 'A', author: 'Kenney', license: 'CC0-1.0', url: 'https://kenney.nl' };

describe('licence guard', () => {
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

