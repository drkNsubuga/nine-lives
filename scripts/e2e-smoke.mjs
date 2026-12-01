// End-to-end smoke: menu -> RIDE starts a ride -> P pauses -> Esc resumes -> settings list shortcuts.
// Needs `vite preview` on BASE (default http://localhost:4173/) and playwright-core + a Chromium.
import { chromium } from 'playwright-core';

const BASE = process.env.BASE ?? 'http://localhost:4173/';
const b = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
let failed = false;
const check = (name, ok) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failed = true; };
await p.goto(BASE);
await p.waitForSelector('button.ride');
check('menu shows RIDE', true);
await p.click('button.ride');
await p.waitForSelector('.play[data-phase="playing"]', { timeout: 90000 });
check('RIDE starts a ride', (await p.evaluate(() => location.hash)).startsWith('#/play'));
await p.keyboard.press('KeyP');
await p.waitForSelector('.pause', { timeout: 5000 }).then(() => check('P pauses', true), () => check('P pauses', false));
await p.keyboard.press('Escape');
await p.waitForTimeout(400);
check('Esc resumes', !(await p.$('.pause')));
await p.goto(`${BASE}#/`);
await p.getByRole('button', { name: 'Settings' }).first().click();
await p.getByRole('tab', { name: 'Keys' }).click();
check('settings lists shortcuts', (await p.locator('dl.keys').count()) === 2);
check('no page errors', errors.length === 0);
if (errors.length) console.log(errors.join('\n'));
await b.close();
process.exit(failed ? 1 : 0);
