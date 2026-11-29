// Dev-only screenshot helper (needs playwright-core installed with --no-save and a running `vite preview`).
// node scripts/_shot.mjs <level> <jumpZ> <tag> <holdSeconds> [bike] [patchJSON]
import { chromium } from 'playwright-core';
const [level = '2', jump = '0', tag = 'a', hold = '4', bike = 'fuel', patch = ''] = process.argv.slice(2);
const b = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
const logs = [];
p.on('console', (m) => { if (m.type() === 'error') logs.push('console.error: ' + m.text()); });
p.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
const out = (n) => `${process.env.TEMP}/nl/${n}.png`;
const base = 'http://localhost:4173/';
await p.addInitScript(([bk, q]) => { localStorage.setItem('nine-lives:progress', JSON.stringify({ v: 2, stars: {}, points: 740, owned: { helmet: 1, reserve: 1, vest: 1, tyres: 0, headlight: 1, powerbank: 1 }, equipped: ['helmet', 'reserve', 'vest', 'headlight', 'powerbank'], bike: bk, name: 'Rider', board: [{ score: 1420, level: 2, bike: 'fuel', lives: 5, won: true, name: 'Rider', day: '2026-11-29', daily: false }, { score: 980, level: 1, bike: 'electric', lives: 3, won: true, name: 'Rider', day: '2026-11-28', daily: false }] })); localStorage.setItem('nine-lives:settings', JSON.stringify({ sound: 'silent', captions: 'on', quality: q })); }, [bike, process.env.NL_Q || 'auto']);
if (['menu', 'ride', 'garage', 'board'].includes(tag)) {
  await p.goto(tag === 'menu' ? base : `${base}#/${tag}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  await p.screenshot({ path: out(tag) });
} else if (tag === 'settings') {
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Settings' }).first().click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: out('settings') });
} else {
  await p.goto(`${base}#/play?level=${level}&debug=1`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(3500);
  await p.evaluate(([z, pt]) => { const nl = window.__nl; if (z) nl.jump(z); if (pt !== 'noinv') nl.invuln(); if (pt && pt !== 'noinv') nl.set(JSON.parse(pt)); }, [Number(jump), patch]);
  await p.keyboard.down('ArrowUp');
  await p.waitForTimeout(Number(hold) * 1000);
  await p.screenshot({ path: out(`play-${tag}`) });
  if (process.env.CLOSE) {
    await p.evaluate(() => window.__nl.set({ invuln: 0 })); await p.waitForTimeout(700); await p.keyboard.press('KeyP'); await p.waitForTimeout(300);
    for (const [i, off] of [[0, [2.6, 1.0, 0.2]], [1, [0.6, 1.3, -3.2]], [2, [-2, 0.9, -2.2]]]) {
      await p.evaluate(([o]) => { const v = window.__nl.view; const bike = v.debugBike; const w = new v.camera.position.constructor(); bike.getWorldPosition(w); v.camera.position.set(w.x + o[0], w.y + o[1], w.z + o[2]); v.camera.lookAt(w.x, w.y + 0.7, w.z); v.camera.fov = 45; v.camera.updateProjectionMatrix(); const L = new (v.debugScene.children.find((q) => q.isLight).constructor)(0xffffff, 3); v.debugScene.add(L); document.querySelectorAll('.pause,.hud,header,.alert').forEach((e) => (e.style.display = 'none')); v.debugScene.fog = null; v.renderer.render(v.debugScene, v.camera); v.debugScene.remove(L); }, [off]);
      await p.screenshot({ path: out(`close${i}`) });
    }
  }
}
console.log(logs.slice(0, 10).join('\n'));
await b.close();
