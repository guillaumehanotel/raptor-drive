// Technical smoke test of the actual build, including the shaders and the survey worker.
// npm run build && node tools/check-refonte.mjs. On the graphics card; SOFTWARE=1 draws without one, far slower.
// DIST: another build than dist. Several addresses, separated by spaces: QUERY="seed=177&gen=5 seed=42&gen=4". SHOTS=folder keeps pictures. Never a benchmark.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const { env } = process, LIMIT = env.SOFTWARE ? 600000 : 120000;
const LOOK = 'look=contrast&event=none&render=full-detail';
/** The six deserts of world 177, an old world, then the optional passes. */
const QUERIES = env.QUERY?.split(/\s+/) ?? [
  `seed=177&gen=5&hour=16&${LOOK}`,
  `seed=42&gen=4&hour=10&event=none`,
  `seed=177&gen=5&hour=16&${LOOK},temporal,glow`,
];
const server = await preview({ logLevel: 'error', build: { outDir: env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: 0 } });
const address = server.resolvedUrls.local[0];
if (env.SHOTS) await mkdir(env.SHOTS, { recursive: true });

async function check(browser, query, n) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
  page.setDefaultTimeout(LIMIT);
  const fail = (message) => {
    if (!errors.length) console.error(query, message.slice(0, 4000));
    errors.push(message);
  };
  page.on('pageerror', (e) => fail(e.stack ?? e.message));
  page.on('console', (m) => {
    if (/Shader Error|INVALID_OPERATION|VALIDATE_STATUS|CONTEXT_LOST|GL_INVALID|Program Info Log/i.test(m.text())
      || m.type() === 'error' && !m.text().includes('Failed to load resource')) fail(m.text());
  });
  page.on('crash', () => fail('Browser crashed'));
  page.on('response', (r) => { if (!r.ok() && /\.(glb|js|wasm)\b/.test(r.url())) fail(`${r.status()} ${r.url()}`); });
  // The production radio only accepts the public site's origin. The local test stays offline.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return /^https?:/.test(url.protocol) && url.origin !== new URL(address).origin ? route.abort() : route.continue();
  });
  const begun = Date.now();
  await page.goto(`${address}?${query}`);
  while (!errors.length && Date.now() - begun < LIMIT) {
    if (await page.evaluate(() => !!window.__game && !document.body.classList.contains('rehearsal'))) break;
    await page.waitForTimeout(300);
  }
  assert.equal(errors.length, 0);
  assert.ok(await page.evaluate(() => !!window.__game), `the game never loaded: ${await page.evaluate(() => document.getElementById('loading')?.innerText.slice(-250))}`);
  const loaded = Date.now() - begun;
  const state = async (name) => {
    const found = await page.evaluate(async () => {
      const g = window.__game;
      for (let k = 0; k < 4; k++) await new Promise(requestAnimationFrame);
      const gl = g.renderer.getContext(), p = g.vehicle.chassis.translation();
      return { gen: g.terrain.generator.gen, height: g.terrain.height(p.x, p.z), hero: g.hero.state, calls: g.renderer.info.render.calls,
        triangles: g.renderer.info.render.triangles, programs: g.renderer.info.programs.length, glError: gl.getError(), hour: Math.round(g.daylight.hour) };
    });
    assert.ok(Number.isFinite(found.height) && found.calls > 0 && found.programs > 0 && found.glError === 0, JSON.stringify(found));
    assert.equal(errors.length, 0);
    if (env.SHOTS) await page.screenshot({ path: `${env.SHOTS}/${n}-${name}.png` });
    return found;
  };
  const day = await state('day');
  await page.evaluate(() => {
    const g = window.__game;
    g.menu.play();
    g.menu.update(0, 0, g.daylight.hour, 10);
    g.daylight.hour = 22;
  });
  await page.waitForTimeout(1500);
  await state('night');
  if (env.FOOT) {
    await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3 && !window.__game.vehicle.airborne);
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => window.__game.hero.state === 'walking');
    await state('foot');
  }
  console.log(`${query}: loaded in ${(loaded / 1000).toFixed(0)} s`, JSON.stringify(day));
  await page.close();
}

const browser = env.SOFTWARE ? await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }) : await launchOnCard();
try {
  for (const [n, query] of QUERIES.entries()) await check(browser, query, n);
  console.log('Refonte OK');
} finally {
  await browser.close();
  await server.close();
}
