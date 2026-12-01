// Procedural backdrop silhouettes (own work, deterministic): hills, town glow, treeline.
// Writes assets-src/ai/{hills,town,trees}.png + meta.json; then run `npm run ingest:ai`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'assets-src/ai';
mkdirSync(OUT, { recursive: true });
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function canvas(w, h) {
  const px = Buffer.alloc(w * h * 4);
  return {
    w, h, px,
    blend(x, y, r, g, b, a) { // source-over onto straight alpha
      if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return;
      const i = (y * w + x) * 4, da = px[i + 3] / 255, oa = a + da * (1 - a);
      for (const [k, c] of [[0, r], [1, g], [2, b]]) px[i + k] = Math.round((c * a + px[i + k] * da * (1 - a)) / oa);
      px[i + 3] = Math.round(oa * 255);
    },
  };
}
function save(c, name) {
  writeFileSync(`${OUT}/${name}.rgba`, c.px);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${c.w}x${c.h}`, '-i', `${OUT}/${name}.rgba`, '-frames:v', '1', `${OUT}/${name}.png`]);
  execFileSync('node', ['-e', `require('fs').unlinkSync('${OUT}/${name}.rgba')`]);
}
/** Periodic ridge height in 0..1 from integer-frequency sines, so the image tiles around the full circle. */
function ridge(rand, octaves) {
  const parts = Array.from({ length: octaves }, (_, k) => ({ f: 2 ** k * 2 + Math.floor(rand() * 3), p: rand() * 6.283, a: 1 / 1.7 ** k }));
  const sum = parts.reduce((s, p) => s + p.a, 0);
  return (u) => parts.reduce((s, p) => s + p.a * Math.sin(u * 6.283 * p.f + p.p), 0) / sum * 0.5 + 0.5;
}

// hills: far layer (mist-lit, translucent) + near layer (dark), fading to mist at the base
{
  const c = canvas(2048, 512), r = rng(11);
  const layers = [
    { fn: ridge(r, 5), base: 0.32, amp: 0.34, col: [38, 62, 78], a: 0.7 },
    { fn: ridge(r, 6), base: 0.18, amp: 0.3, col: [14, 26, 34], a: 1 },
  ];
  for (const L of layers) for (let x = 0; x < c.w; x++) {
    const top = c.h * (1 - (L.base + L.amp * L.fn(x / c.w) * 0.6));
    for (let y = Math.floor(top); y < c.h; y++) {
      const depth = (y - top) / 80;
      const mist = Math.max(0, 1 - (c.h - y) / 90) * 0.35; // lighter at the horizon line
      const k = 1 + mist;
      c.blend(x, y, Math.min(255, L.col[0] * k + 10 * mist), Math.min(255, L.col[1] * k + 14 * mist), Math.min(255, L.col[2] * k + 16 * mist), L.a * Math.min(1, 0.85 + depth));
    }
  }
  save(c, 'hills');
}

// town: dark blocks with a few warm windows, a soft glow above
{
  const c = canvas(1024, 256), r = rng(23);
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const d = Math.hypot((x - c.w / 2) / (c.w * 0.45), (y - c.h * 0.85) / (c.h * 0.7));
    c.blend(x, y, 255, 170, 90, Math.max(0, 0.22 * (1 - d)) ** 1.5);
  }
  let x = 30;
  while (x < c.w - 40) {
    const bw = 24 + Math.floor(r() * 50), bh = 30 + Math.floor(r() * 90), y0 = c.h - bh;
    for (let yy = y0; yy < c.h; yy++) for (let xx = x; xx < x + bw; xx++) c.blend(xx, yy, 10, 14, 20, 1);
    if (r() < 0.5) for (let xx = x; xx < x + bw; xx++) c.blend(xx, y0 - 1, 10, 14, 20, 1); // roof line
    for (let wy = y0 + 8; wy < c.h - 8; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 12) if (r() < 0.18) {
      for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 6; dx++) c.blend(wx + dx, wy + dy, 255, 190, 110, 0.95);
    }
    x += bw + 4 + Math.floor(r() * 18);
  }
  save(c, 'town');
}

// trees: acacia (flat crown), palm (fronds), banana (clump) along a continuous low canopy
{
  const c = canvas(2048, 256), r = rng(37), col = [6, 12, 10];
  const ellipse = (cx, cy, rx, ry) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) c.blend((x + c.w) % c.w, y, ...col, 1); };
  const line = (x0, y0, x1, y1, w) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / n; for (let k = -w; k <= w; k++) c.blend(Math.round(x0 + (x1 - x0) * t + k + c.w) % c.w, Math.round(y0 + (y1 - y0) * t), ...col, 1); } };
  const base = c.h - 1, low = ridge(r, 4);
  for (let x = 0; x < c.w; x++) for (let y = Math.floor(base - 18 - low(x / c.w) * 24); y < c.h; y++) c.blend(x, y, ...col, 1);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(r() * c.w), kind = r(), h = 60 + r() * 110;
    if (kind < 0.4) { // acacia
      line(x, base, x + (r() - 0.5) * 10, base - h, 2);
      ellipse(x, base - h, 34 + r() * 30, 9 + r() * 6);
    } else if (kind < 0.75) { // palm
      line(x, base, x + (r() - 0.5) * 24, base - h, 2);
      const tx = x, ty = base - h;
      for (let f = 0; f < 7; f++) { const a = -Math.PI + (f / 6) * Math.PI, L = 28 + r() * 14; line(tx, ty, tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.5 + L * 0.35, 1); }
    } else { // banana clump
      for (let f = 0; f < 6; f++) { const a = -Math.PI * (0.15 + f * 0.14), L = 30 + r() * 20; line(x, base - 8, x + Math.cos(a) * L, base - 8 + Math.sin(a) * L * 0.9, 3); }
    }
  }
  save(c, 'trees');
}

writeFileSync(`${OUT}/meta.json`, JSON.stringify(Object.fromEntries(['hills', 'town', 'trees'].map((k) => [k, {
  tool: 'scripts/gen-backdrops.mjs (procedural, no AI model)', date: new Date().toISOString().slice(0, 10), license: 'own',
  prompt: `procedural ${k} silhouette, deterministic seed, night palette`,
}])), null, 2));
console.log('wrote', OUT);
