import type { AssetEntry } from './manifest.types';

export const ALLOWED_LICENSES = ['CC0-1.0', 'CC-BY-4.0', 'OFL-1.1', 'MIT', 'own'] as const;
const FORBIDDEN = /(\bNC\b|-NC|\bGPL|LGPL|AGPL|unknown|unlicensed|all rights)/i;

export interface Problem {
  id: string;
  message: string;
}

/** Pure manifest checks (no file system). Returns every problem found. */
export function validateManifest(entries: readonly AssetEntry[]): Problem[] {
  const out: Problem[] = [];
  const ids = new Set<string>();
  for (const e of entries) {
    if (ids.has(e.id)) out.push({ id: e.id, message: 'duplicate id' });
    ids.add(e.id);
    if (FORBIDDEN.test(e.license)) out.push({ id: e.id, message: `forbidden licence "${e.license}"` });
    else if (!(ALLOWED_LICENSES as readonly string[]).includes(e.license)) out.push({ id: e.id, message: `unknown licence "${e.license}"` });
    if (!/^https?:\/\//.test(e.url) && e.license !== 'own') out.push({ id: e.id, message: 'missing source URL' });
    if (!e.author.trim()) out.push({ id: e.id, message: 'missing author' });
    if (e.license === 'CC-BY-4.0' && !e.name) out.push({ id: e.id, message: 'CC-BY needs a credit name' });
  }
  return out;
}

