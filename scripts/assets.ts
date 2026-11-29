import { existsSync, readFileSync } from 'node:fs';

/** License guard: every asset in CREDITS.md must have an allowed license. Extend with gltfpack when models land. */
const ALLOWED = /\b(CC0|CC-BY(?!-NC)|own|MIT|OFL|public domain)\b/i;
const FORBIDDEN = /\b(CC-BY-NC|GPL|LGPL|unlicensed)\b/i;

const text = existsSync('CREDITS.md') ? readFileSync('CREDITS.md', 'utf8') : '';
const rows = text.split('\n').filter((l) => l.startsWith('|') && !/^\|\s*(Asset|---)/.test(l) && !/\(add each|\(example/.test(l));
let bad = 0;
for (const r of rows) {
  const cells = r.split('|').map((c) => c.trim());
  const lic = cells[3] ?? '';
  if (FORBIDDEN.test(lic) || !ALLOWED.test(lic)) {
    console.error(`FAIL bad or missing license: ${r}`);
    bad++;
  }
}
console.log(`assets: ${rows.length} credited, ${bad} problems`);
if (bad) process.exit(1);
