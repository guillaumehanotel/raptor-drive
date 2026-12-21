// Start Vite first. Force a switch while the next car is still downloading.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 580, height: 350 } });
  page.setDefaultTimeout(90000);
  const errors = [], loads = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    const id = r.url().match(/\/(ranger|peugeot|harley|tuktuk|verona|vw|teemto)\.glb$/)?.[1];
    if (id) loads.push(id);
  });
  const held = Promise.withResolvers();
  await page.route('**/peugeot.glb', async route => {
    await held.promise;
    await route.continue();
  });
  const first = page.waitForRequest('**/peugeot.glb');
  await page.goto(process.argv[2] ?? 'http://localhost:5173/?seed=123&render=no-shadows,no-aa');
  await first;
  assert.deepEqual(loads, ['ranger', 'peugeot']);
  await page.evaluate(() => {
    // Skip repeated terrain rendering on software GL, keep the actual shader compilation.
    window.__game.renderer.render = () => {};
    document.querySelector('#switch-car').click();
  });
  held.resolve();
  await page.waitForFunction(() => window.__game.vehicle.car === 'peugeot');
  await page.waitForFunction(() => window.__game.garage.size === 7 && !window.__game.warming);
  assert.deepEqual(loads, ['ranger','peugeot','harley','tuktuk','verona','vw','teemto']);
  const results = await page.evaluate(async () => {
    const g = window.__game;
    const checks = [];
    for (let i=0; i<7; i++) {
      const start = performance.now();
      await document.querySelector('#switch-car').onclick();
      const elapsed = performance.now()-start;
      const active = [...g.garage.values()].filter(k => k.vehicle.chassis.isEnabled());
      checks.push({ car:g.vehicle.car, ms:elapsed, valid: active.length===1 && active[0].vehicle===g.vehicle &&
        g.vehicle.body.visible && g.vehicle.body.parent===g.scene &&
        (!g.mirrors || g.mirrors.mirrors.every(m=>m.target.width>0)) });
    }
    return checks;
  });
  console.table(results);
  assert.ok(results.every(r=>r.valid));
  assert.equal(new Set(results.map(r=>r.car)).size,7);
  assert.equal(loads.length,7);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
