// Captures the README media from a running `vite preview` (port 4173): an animated ride preview and stills.
// node scripts/readme-media.mjs   (needs playwright-core and ffmpeg). Output: docs/media/*.png, docs/media/preview.gif
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
const base = 'http://localhost:4173/';
// ONLY=day-ride,headstone captures just those (comma list; default all)
const want = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n);
const out = 'docs/media';
const frames = `${process.env.TEMP ?? '/tmp'}/nl-frames`;
mkdirSync(out, { recursive: true });
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
const b = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const prog = JSON.stringify({ v: 2, stars: { 1: 3, 2: 2 }, points: 740, owned: { helmet: 1, reserve: 1, vest: 1, headlight: 1, powerbank: 1, permit: 1 }, equipped: ['helmet', 'headlight', 'permit'], bike: 'fuel', name: 'Rider', board: [] });
const settings = (theme) => JSON.stringify({ sound: 'silent', captions: 'on', quality: 'medium', theme, intro: 'seen' });
await p.addInitScript(([pg]) => localStorage.setItem('nine-lives:progress', pg), [prog]);
const setTheme = (t) => p.evaluate((s) => localStorage.setItem('nine-lives:settings', s), settings(t));
const shot = (name) => p.screenshot({ path: `${out}/${name}.png`, timeout: 180000 });
const ride = async (level, z, patch = {}) => {
  await p.goto(`${base}#/play?level=${level}&debug=1`, { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await p.waitForFunction(() => window.__nl?.jump, null, { timeout: 150000 });
  await p.addStyleTag({ content: 'pre { display: none !important; } .skip { display: none !important; }' }); // hide the debug readout
  await p.addStyleTag({ content: 'pre { display: none !important; } .skip { display: none !important; }' }); // hide the debug readout
  await p.waitForTimeout(1200);
  await p.evaluate(([zz, pt]) => { window.__nl.invuln(); window.__nl.jump(zz); window.__nl.set(pt); }, [z, patch]);
  await p.keyboard.down('ArrowUp');
};
await p.goto(base, { waitUntil: 'load' });
await setTheme('night');
await p.reload({ waitUntil: 'load' });
await p.waitForTimeout(2500);
if (want('menu')) { await shot('menu'); console.log('menu'); }
// the animated preview: a night ride toward a black spot, the dread rising
if (want('night-ride')) {
  await ride(2, 205, { speed: 22 });
  for (let i = 0; i < 28; i++) await p.screenshot({ path: `${frames}/f${String(i).padStart(2, '0')}.png`, timeout: 180000 });
  await shot('night-ride');
  console.log('gif frames');
  await p.keyboard.up('ArrowUp');
}
if (want('dread')) {
  await ride(2, 230, { lane: 2, x: 1.5 });
  await p.waitForTimeout(2500);
  await shot('dread');
  console.log('dread');
  await p.keyboard.up('ArrowUp');
}
if (want('day-ride')) {
  await setTheme('day');
  await ride(3, 150);
  await p.waitForTimeout(3500);
  await shot('day-ride');
  console.log('day');
  await p.keyboard.up('ArrowUp');
}
if (want('headstone')) {
await setTheme('night');
await ride(1, 120);
await p.waitForTimeout(1500);
await p.evaluate(() => { const s = window.__nl.state(); window.__nl.set({ lives: 0, log: ['crash', 'redlight', 'hump', 'oncoming', 'no_insurance'].map((kind) => ({ t: s.t, z: s.z, kind })) }); });
await p.waitForSelector('.end', { timeout: 60000 }).catch(() => {});
await p.waitForTimeout(3000);
await shot('headstone');
console.log('headstone');
}
if (want('garage')) {
  await p.goto(`${base}#/garage`, { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  await shot('garage');
}
await b.close();
if (want('night-ride')) execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '7', '-i', `${frames}/f%02d.png`, '-vf', 'scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', '-loop', '0', `${out}/preview.gif`]);
const made = ['menu', 'night-ride', 'dread', 'day-ride', 'headstone', 'garage'].filter(want);
for (const n of made) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${out}/${n}.png`, '-vf', 'scale=800:-1', '-c:v', 'libwebp', '-q:v', '72', `${out}/${n}.webp`]);
for (const n of made) rmSync(`${out}/${n}.png`);
console.log('done');
