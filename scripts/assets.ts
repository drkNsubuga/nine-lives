import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MANIFEST } from '../src/lib/assets/manifest';
import { validateManifest } from '../src/lib/assets/license';

const BUDGET_KB = { model: 6144, audio: 1536, texture: 6144, font: 300 } as const;
const problems: string[] = validateManifest(MANIFEST).map((p) => `${p.id}: ${p.message}`);
const credits = existsSync('CREDITS.md') ? readFileSync('CREDITS.md', 'utf8') : '';

const totals: Record<string, number> = { model: 0, audio: 0, texture: 0, font: 0 };
for (const e of MANIFEST) {
  const p = join('public', e.file);
  if (!existsSync(p)) problems.push(`${e.id}: file missing (${p})`);
  else totals[e.kind]! += statSync(p).size / 1024;
  if (!credits.includes(e.name)) problems.push(`${e.id}: "${e.name}" is not listed in CREDITS.md`);
}
for (const [k, kb] of Object.entries(totals)) {
  const max = BUDGET_KB[k as keyof typeof BUDGET_KB];
  console.log(`${kb <= max ? 'ok  ' : 'FAIL'} ${k}: ${kb.toFixed(0)} KB / ${max} KB`);
  if (kb > max) problems.push(`${k} budget exceeded`);
}

// legacy CREDITS.md table guard
const FORBID = /\b(CC-BY-NC|GPL|LGPL|unlicensed)\b/i;
const ALLOW = /\b(CC0|CC-BY|own|MIT|OFL|public domain|generated)/i;
const rows = credits.split('\n').filter((l) => l.startsWith('|') && !/^\|\s*(Asset|---)/.test(l) && !/\(add each|\(example/.test(l));
for (const r of rows) {
  const lic = r.split('|').map((c) => c.trim())[3] ?? '';
  if (FORBID.test(lic) || !ALLOW.test(lic)) problems.push(`CREDITS.md bad or missing licence: ${r}`);
}
console.log(`assets: ${MANIFEST.length} in manifest, ${rows.length} credited, ${problems.length} problems`);
for (const p of problems) console.error('FAIL ' + p);
if (problems.length) process.exit(1);
