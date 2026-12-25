// Start Vite first. Force a switch while the next car is still downloading.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { GARAGE } from './garage.mjs';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 580, height: 350 } });
  page.setDefaultTimeout(90000);
  const errors = [], loads = [];
  const guests = ['sv650', 'sandshark', 'impala']; // src/events/guests.ts loads them early, for the road events
  const own = (list) => list.filter((id) => !guests.includes(id));
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    const id = r.url().match(/\/(ranger|peugeot|landcruiser|tuktuk|verona|vw|teemto|multipla|batmobile|impala|sandshark|hopper|delorean|citroen|sv650|gti|nissan|forklift|boomlift)\.glb$/)?.[1];
    if (id) loads.push(id);
  });
  const held = Promise.withResolvers();
  await page.route(`**/${GARAGE[1]}.glb`, async route => {
    await held.promise;
    await route.continue();
  });
  const first = page.waitForRequest(`**/${GARAGE[1]}.glb`);
  await page.goto(process.argv[2] ?? 'http://localhost:5173/?seed=123&render=no-shadows,no-aa');
  await first;
  assert.deepEqual(own(loads), GARAGE.slice(0, 2));
  await page.evaluate(() => {
    // Skip repeated terrain rendering on software GL, keep the actual shader compilation.
    window.__game.renderer.render = () => {};
    document.querySelector('#garage-next').click();
  });
  held.resolve();
  await page.waitForFunction((car) => window.__game.vehicle.car === car, GARAGE[1]);
  // Every file comes, once. Only the neighbors of the chosen one are prepared: a whole garage fills the memory of the graphics card.
  await page.waitForFunction(() => window.__game.garage.size === 3 && !window.__game.warming);
  for (let left = 60; own(loads).length < own(GARAGE).length && left; left--) await page.waitForTimeout(250);
  await page.waitForTimeout(1000);
  assert.deepEqual(own(loads).sort(), own(GARAGE).sort());
  assert.equal(await page.evaluate(() => window.__game.garage.size), 3);
  const results = await page.evaluate(async (count) => {
    const g = window.__game;
    const checks = [];
    for (let i=0; i<count; i++) {
      const start = performance.now();
      document.querySelector('#garage-next').click();
      while (g.menu.switching) await new Promise(resolve => setTimeout(resolve, 5));
      const elapsed = performance.now()-start;
      const active = [...g.garage.values()].filter(k => k.vehicle.chassis.isEnabled());
      checks.push({ car:g.vehicle.car, ms:elapsed, valid: active.length===1 && active[0].vehicle===g.vehicle &&
        g.vehicle.body.visible && g.vehicle.body.parent===g.scene &&
        (!g.mirrors || g.mirrors.mirrors.every(m=>m.target.width>0)) });
    }
    return checks;
  }, GARAGE.length);
  console.table(results);
  assert.ok(results.every(r=>r.valid));
  assert.equal(new Set(results.map(r=>r.car)).size,GARAGE.length);
  assert.equal(new Set(loads).size,GARAGE.length);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
