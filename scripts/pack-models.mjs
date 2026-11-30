// Packs source models from .assets-cache/ into public/models with gltfpack (meshopt) and
// regenerates src/lib/assets/manifest.ts. Run: node scripts/pack-models.mjs
// Sources are downloaded beforehand (scripts/fetch-kenney.ps1 and the gobkit / OpenGameArt URLs in docs/ASSETS.md).
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const K = (slug, file) => `.assets-cache/${slug}/Models/GLB format/${file}.glb`;
const KN = (slug, file) => `.assets-cache/${slug}/Models/GLTF format/${file}.glb`;
const kenney = { author: 'Kenney (kenney.nl)', license: 'CC0-1.0' };
const gob = { author: 'Gobkit (gobkit.com)', license: 'CC0-1.0', url: 'https://gobkit.com/api/free', note: 'Stated CC0 1.0 in the gobkit.com/api/free manifest' };
const oga = { author: 'mehrasaur (OpenGameArt)', license: 'CC0-1.0', url: 'https://opengameart.org/content/3d-vehicles-pack' };
const url = (slug) => `https://kenney.nl/assets/${slug}`;

// [id, source, name, meta, extra gltfpack args]
const T = [
  // vehicles
  ['matatu', K('car-kit', 'van'), 'Kenney Car Kit: van (matatu)', { ...kenney, url: url('car-kit') }],
  ['taxi', K('car-kit', 'taxi'), 'Kenney Car Kit: taxi', { ...kenney, url: url('car-kit') }],
  ['police', K('car-kit', 'police'), 'Kenney Car Kit: police', { ...kenney, url: url('car-kit') }],
  ['truck', K('car-kit', 'truck'), 'Kenney Car Kit: truck', { ...kenney, url: url('car-kit') }],
  ['delivery', K('car-kit', 'delivery'), 'Kenney Car Kit: delivery truck', { ...kenney, url: url('car-kit') }],
  ['tractor', K('car-kit', 'tractor'), 'Kenney Car Kit: tractor', { ...kenney, url: url('car-kit') }],
  ['sedan', K('car-kit', 'sedan'), 'Kenney Car Kit: sedan', { ...kenney, url: url('car-kit') }],
  ['suv', K('car-kit', 'suv'), 'Kenney Car Kit: suv', { ...kenney, url: url('car-kit') }],
  ['bus', '.assets-cache/vehicle_pack/dist/obj_mtl/bus.obj', 'OpenGameArt 3D Vehicles Pack: bus', oga],
  // animals and people (rigged, CC0)
  ['goat', '.assets-cache/gob/Goat.glb', 'Gobkit Goat', gob],
  ['bull', '.assets-cache/gob/Bull.glb', 'Gobkit Bull', gob],
  ['cow', '.assets-cache/gob/HolsteinCow.glb', 'Gobkit Holstein Cow', gob],
  ['dog', '.assets-cache/gob/Corgi.glb', 'Gobkit Corgi', gob],
  ['person', '.assets-cache/gob/OfficeLady.glb', 'Gobkit Office Lady', gob],
  ['person2', '.assets-cache/gob/StockClerk.glb', 'Gobkit Stock Clerk (pedestrian)', gob],
  // ghosts: different people so the roadside dead are not clones (rendered as translucent, faceless figures)
  ['ghostA', '.assets-cache/gob/GrandmaShopper.glb', 'Gobkit Grandma Shopper (ghost)', gob],
  ['ghostB', '.assets-cache/gob/FoodCourier.glb', 'Gobkit Food Courier (ghost)', gob],
  ['ghostC', '.assets-cache/gob/Priestess.glb', 'Gobkit Priestess (ghost)', gob],
  // road furniture (Kenney City Kit Roads)
  ['trafficlight', K('city-kit-roads', 'traffic-light'), 'Kenney City Kit Roads: traffic light', { ...kenney, url: url('city-kit-roads') }],
  ['signstop', K('city-kit-roads', 'road-sign-stop'), 'Kenney City Kit Roads: stop sign', { ...kenney, url: url('city-kit-roads') }],
  ['signwarn', K('city-kit-roads', 'road-sign-warning'), 'Kenney City Kit Roads: warning sign', { ...kenney, url: url('city-kit-roads') }],
  ['barrier', K('city-kit-roads', 'construction-barrier'), 'Kenney City Kit Roads: barrier', { ...kenney, url: url('city-kit-roads') }],
  ['cone', K('city-kit-roads', 'construction-cone'), 'Kenney City Kit Roads: cone', { ...kenney, url: url('city-kit-roads') }],
  // buildings (Kenney City Kit Commercial / Suburban)
  ['shopA', K('city-kit-commercial', 'low-detail-building-b'), 'Kenney City Kit Commercial: low building B', { ...kenney, url: url('city-kit-commercial') }],
  ['shopB', K('city-kit-commercial', 'low-detail-building-h'), 'Kenney City Kit Commercial: low building H', { ...kenney, url: url('city-kit-commercial') }],
  ['shopC', K('city-kit-commercial', 'low-detail-building-wide-b'), 'Kenney City Kit Commercial: low building wide B', { ...kenney, url: url('city-kit-commercial') }],
  ['houseA', K('city-kit-suburban', 'building-type-h'), 'Kenney City Kit Suburban: house H', { ...kenney, url: url('city-kit-suburban') }],
  ['houseB', K('city-kit-suburban', 'building-type-c'), 'Kenney City Kit Suburban: house C', { ...kenney, url: url('city-kit-suburban') }],
  // nature (Kenney Nature Kit)
  ['palm', KN('nature-kit', 'tree_palmTall'), 'Kenney Nature Kit: palm tall', { ...kenney, url: url('nature-kit') }],
  ['palm2', KN('nature-kit', 'tree_palmDetailedTall'), 'Kenney Nature Kit: palm detailed tall', { ...kenney, url: url('nature-kit') }],
  ['oak', KN('nature-kit', 'tree_oak'), 'Kenney Nature Kit: oak', { ...kenney, url: url('nature-kit') }],
  ['bush', KN('nature-kit', 'plant_bushLarge'), 'Kenney Nature Kit: large bush', { ...kenney, url: url('nature-kit') }],
  ['maize', KN('nature-kit', 'crops_cornStageD'), 'Kenney Nature Kit: maize', { ...kenney, url: url('nature-kit') }],
  ['rock', KN('nature-kit', 'rock_largeA'), 'Kenney Nature Kit: large rock', { ...kenney, url: url('nature-kit') }],
  ['log', KN('nature-kit', 'log'), 'Kenney Nature Kit: log', { ...kenney, url: url('nature-kit') }],
];

mkdirSync('public/models', { recursive: true });
const entries = [];
let total = 0;
for (const [id, src, name, meta] of T) {
  if (!existsSync(src)) { console.warn('missing source', src); continue; }
  const out = join('public/models', `${id}.glb`);
  try {
    execFileSync('node', ['node_modules/gltfpack/cli.js', '-i', src, '-o', out, '-cc', '-kn', '-km'], { stdio: 'pipe' });
  } catch {
    // some kits use KHR_materials_unlit exports gltfpack rejects; they are tiny, so ship them unpacked
    if (!src.endsWith('.glb')) { console.warn('gltfpack failed', id); continue; }
    copyFileSync(src, out);
  }
  const kb = statSync(out).size / 1024;
  total += kb;
  entries.push({ id, kind: 'model', file: `models/${id}.glb`, name, author: meta.author, license: meta.license, url: meta.url, ...(meta.note ? { note: meta.note } : {}) });
  console.log(`${id.padEnd(14)} ${kb.toFixed(0).padStart(5)} KB`);
}
console.log(`total ${total.toFixed(0)} KB, ${entries.length} models`);

const own = [];
const body = `import type { AssetEntry } from './manifest.types';

/** GENERATED by scripts/pack-models.mjs (models) plus hand-added entries below. Do not edit the model block by hand. */
export const MODELS: readonly AssetEntry[] = ${JSON.stringify(entries, null, 2)};

export const OWN: readonly AssetEntry[] = ${JSON.stringify(own, null, 2)};
`;
writeFileSync('src/lib/assets/manifest.models.ts', body);
