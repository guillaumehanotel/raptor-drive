// Travelling from the large map, in the built game, on the graphics card: node tools/check-travel.mjs [folder for the pictures]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const dir = process.argv[2] ?? 'bench-results/travel';
await mkdir(dir, { recursive: true });
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }), errors = [];
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('raptor-drive:zombies', 'off');
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), pad = { connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons };
    window.plug = () => { navigator.getGamepads = () => [pad]; return pad; };
  });
  await page.goto(`${server.resolvedUrls.local[0]}?seed=42&gen=2&hour=11`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
  const key = (code, letter = '') => page.evaluate(([code, key]) => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true })); }, [code, letter]);
  const images = (n = 4) => page.evaluate(async (n) => { while (n--) await new Promise(requestAnimationFrame); }, n);
  const isOpen = () => page.evaluate(() => window.__game.map.isOpen);
  const filled = () => page.waitForFunction(() => { const { map } = window.__game; return map.idle.length && !map.asked.size; }, null, { timeout: 40000 });
  const view = (scale, x, z) => page.evaluate(([scale, x, z]) => { const { map } = window.__game; map.scale = scale; if (x !== undefined) map.center = { x, z }; map.stale = true; }, [scale, x, z]);
  const shot = async (name) => { await images(); await filled(); await images(); await page.screenshot({ path: `${dir}/${name}.png` }); };

  await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
  await images(20);
  // Travelling: a click anywhere, or A in the middle of the screen.
  const land = async (name, x, z, go) => {
    if (!await isOpen()) await key('KeyM', 'm');
    await view(9, x, z);
    await images();
    const start = Date.now(), hour = await page.evaluate(() => window.__game.daylight.hour);
    await go();
    assert.equal(await isOpen(), false, `${name}: the map closes`);
    await page.waitForFunction(() => !window.__game.storm.blowing, null, { timeout: 60000 });
    const took = Date.now() - start;
    await page.waitForTimeout(2000);
    const now = await page.evaluate(([x, z]) => {
      const { vehicle: v, terrain, daylight } = window.__game, at = v.chassis.translation(), s = v.chassis.linvel(), q = v.chassis.rotation();
      return { off: Math.hypot(at.x - x, at.z - z), above: at.y - terrain.height(at.x, at.z), speed: Math.hypot(s.x, s.y, s.z), up: 1 - 2 * (q.x * q.x + q.z * q.z), loaded: terrain.loadedDistance, hour: daylight.hour, seed: terrain.generator.seed };
    }, [x, z]);
    console.log(name, `${took} ms`, JSON.stringify(now, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
    await page.screenshot({ path: `${dir}/at-${name}.png` });
    assert.ok(now.off < 205 && now.speed < 0.5 && now.up > 0.8 && now.loaded >= 400, `${name}: parked where asked`);
    assert.ok(now.above > -0.5, `${name}: not under the ground`);
    assert.ok(now.seed === 42 && Math.abs(now.hour - hour) < 0.1, `${name}: same desert, same hour`);
    return now;
  };
  const click = () => page.mouse.click(800, 450);
  const kinds = await page.evaluate(() => {
    const { atlas } = window.__game.terrain.generator, found = {};
    for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) for (const s of atlas.places(i, j)) found[s.kind] ??= [s.x, s.z];
    return found;
  });
  // Dragging the sheet goes nowhere.
  await key('KeyM', 'm');
  await page.mouse.move(800, 450);
  await page.mouse.down();
  await page.mouse.move(700, 400, { steps: 4 });
  await page.mouse.up();
  await images();
  assert.equal(await isOpen(), true, 'dragging is not a click');
  await land('sand', 20000, -15000, click);
  await page.evaluate(() => { window.pad = window.plug(); });
  await land('pad', -7000, 9000, async () => { await page.evaluate(() => { window.pad.buttons[0].value = 1; }); await images(3); await page.evaluate(() => { window.pad.buttons[0].value = 0; }); });
  for (const kind of ['fuel', 'ruins', 'bridge', 'broken', 'interchange', 'tunnel', 'base', 'depot', 'scrapyard', 'plant', 'ships', 'railyard', 'aqueduct', 'silo']) await land(kind, ...kinds[kind], click);
  await key('KeyM', 'm');
  await page.setViewportSize({ width: 1000, height: 600 });
  await shot('small');
  assert.deepEqual(errors, []);
  console.log('Travel OK');
} finally {
  await browser.close();
  await server.close();
}
