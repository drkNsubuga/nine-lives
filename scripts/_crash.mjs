import { chromium } from 'playwright-core';
const b = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => localStorage.setItem('nine-lives:settings', JSON.stringify({ sound: 'silent', captions: 'on' })));
await p.goto('http://localhost:4173/#/play?level=2&debug=1', { waitUntil: 'networkidle' });
await p.waitForSelector('.play[data-phase="playing"]', { timeout: 90000 });
await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => window.__nl.state().speed > 12, null, { timeout: 60000 });
await p.evaluate(() => { const nl = window.__nl; const s = nl.state(); nl.set({ invuln: 0, hazards: [...s.hazards, { id: 9999, kind: 'matatu', x: s.x, z: s.z + 9, vz: 0, dir: 0, walking: false, done: false, variant: 0, latch: true, timer: 0 }] }); });
for (let i = 0; i < 8; i++) { await p.waitForTimeout(300); const r = await p.evaluate(() => { const s = window.__nl.state(); return [s.t.toFixed(2), s.speed.toFixed(1), s.lives]; }); console.log(r.join(' ')); await p.screenshot({ path: `${process.env.TEMP}/nl/crash${i}.png` }); }
console.log(errs.join('\n'));
await b.close();
