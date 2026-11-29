// Prints node names, mesh count and bounding box (from accessors) of a GLB. Usage: node scripts/glb-info.mjs file.glb
import { readFileSync } from 'node:fs';

const buf = readFileSync(process.argv[2]);
const len = buf.readUInt32LE(12);
const json = JSON.parse(buf.slice(20, 20 + len).toString('utf8'));
const nodes = (json.nodes ?? []).map((n, i) => `${i}:${n.name ?? '?'}${n.mesh !== undefined ? '(mesh)' : ''}${n.translation ? ' t=' + n.translation.map((v) => +v.toFixed(2)).join(',') : ''}`);
let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const m of json.meshes ?? []) for (const p of m.primitives) {
  const a = json.accessors[p.attributes.POSITION];
  if (a.min) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); }
}
console.log('nodes:', nodes.join(' | '));
console.log('bbox min', min.map((v) => +v.toFixed(2)), 'max', max.map((v) => +v.toFixed(2)));
console.log('materials:', (json.materials ?? []).length, 'textures:', (json.textures ?? []).length, 'anims:', (json.animations ?? []).map((a) => a.name).join(','));
