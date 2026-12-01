import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = 'dist';
const BUDGET = { menuJsKB: 60, gameJsKB: 350, modelsKB: 12288 /* models + textures, raised to 12 MB for 1K surface maps (user approved) */, audioKB: 1536 };

function walk(dir: string): string[] {
  try {
    return readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  } catch {
    return [];
  }
}
const kb = (n: number) => n / 1024;
const files = walk(dist);
const js = files.filter((f) => f.endsWith('.js') && !/sw\.js|workbox/.test(f));
const gz = js.map((f) => ({ f, kb: kb(gzipSync(readFileSync(f)).length), game: /game|three/i.test(f) }));
// the menu is what loads first (entry + runtime); game/three chunks load on Ride; other chunks load on demand (About, voice preview)
const first = (f: string) => /[\\/](index|rolldown-runtime)[^\\/]*\.js$/.test(f);
const menu = gz.filter((x) => !x.game && first(x.f)).reduce((a, x) => a + x.kb, 0);
const lazy = gz.filter((x) => !x.game && !first(x.f)).reduce((a, x) => a + x.kb, 0);
const game = gz.filter((x) => x.game).reduce((a, x) => a + x.kb, 0);
const models = files.filter((f) => /\.(glb|gltf|ktx2|png|jpg|jpeg|webp)$/.test(f) && /(models|textures)/.test(f.replace(/\\/g, '/'))).reduce((a, f) => a + kb(statSync(f).size), 0);
const audio = files.filter((f) => /\.(mp3|m4a|ogg|opus|wav)$/.test(f)).reduce((a, f) => a + kb(statSync(f).size), 0);

const rows: [string, number, number][] = [
  ['menu JS gzip', menu, BUDGET.menuJsKB],
  ['on-demand JS gzip', lazy, 60],
  ['game JS gzip', game, BUDGET.gameJsKB],
  ['3D assets', models, BUDGET.modelsKB],
  ['audio', audio, BUDGET.audioKB],
];
let fail = false;
for (const [name, v, max] of rows) {
  const ok = v <= max;
  if (!ok) fail = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${v.toFixed(1)} KB / ${max} KB`);
}
if (fail) process.exit(1);
