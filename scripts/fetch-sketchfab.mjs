// Finds downloadable, openly licensed motorbike models on Sketchfab and downloads the chosen one into .assets-cache/.
//   SKETCHFAB_TOKEN=... node scripts/fetch-sketchfab.mjs search "motorcycle"      -> lists CC0 / CC-BY candidates
//   SKETCHFAB_TOKEN=... node scripts/fetch-sketchfab.mjs get <uid>                 -> downloads the glTF zip, prints credit text
// Only CC0 and CC-BY are accepted (the same licences scripts/assets.ts allows). The token is read from the environment, never stored.
// After downloading: unzip, check the model by eye, then add an entry to src/lib/assets/manifest.models.ts with the printed credit
// and run `npm run credits` and `npm run assets`. Keep the procedural boda as the fallback.
import { createWriteStream, mkdirSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const token = process.env.SKETCHFAB_TOKEN;
if (!token) { console.error('Set SKETCHFAB_TOKEN (Sketchfab account settings > API token).'); process.exit(1); }
const H = { Authorization: `Token ${token}` };
// Sketchfab licence labels: CC0 and plain CC Attribution only (no NC, ND or SA).
const OK = new Set(['CC0 Public Domain', 'CC Attribution']);
const slug = (l) => (l?.label === 'CC0 Public Domain' ? 'cc0' : l?.label === 'CC Attribution' ? 'by' : (l?.label ?? '?'));
const MAX_FACES = Number(process.env.MAX_FACES ?? 30000);
const [cmd, arg] = process.argv.slice(2);

async function json(url) {
  const r = await fetch(url, { headers: H });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

if (cmd === 'search') {
  const q = encodeURIComponent(arg ?? 'motorcycle');
  const d = await json(`https://api.sketchfab.com/v3/search?type=models&q=${q}&downloadable=true&sort_by=-likeCount&count=24`);
  for (const m of d.results) {
    const lic = slug(m.license);
    if (!OK.has(m.license?.label) || m.faceCount > MAX_FACES) continue;
    console.log(`${m.uid}  ${lic.padEnd(4)}  ${String(m.faceCount).padStart(7)} faces  ${m.name}  by ${m.user?.displayName}  ${m.viewerUrl}`);
  }
} else if (cmd === 'get' && arg) {
  const meta = await json(`https://api.sketchfab.com/v3/models/${arg}`);
  const lic = slug(meta.license);
  if (!OK.has(meta.license?.label)) throw new Error(`licence "${lic}" is not CC0 or CC-BY`);
  const dl = await json(`https://api.sketchfab.com/v3/models/${arg}/download`);
  const url = dl.gltf?.url;
  if (!url) throw new Error('no glTF download offered');
  mkdirSync('.assets-cache/sketchfab', { recursive: true });
  const out = `.assets-cache/sketchfab/${arg}.zip`;
  await pipeline(Readable.fromWeb((await fetch(url)).body), createWriteStream(out));
  console.log(`saved ${out}`);
  console.log(`credit: "${meta.name}" by ${meta.user?.displayName} (${meta.viewerUrl}), licence ${lic === 'cc0' ? 'CC0-1.0' : 'CC-BY-4.0'}`);
} else {
  console.error('usage: search <words> | get <uid>');
  process.exit(1);
}
