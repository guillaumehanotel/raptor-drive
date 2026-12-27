// The vehicles of the title screen: every way to choose one, and choices made faster than they load. Start Vite first.
import assert from 'node:assert/strict';
import { GARAGE } from './garage.mjs';
import { launchOnCard } from './gpu.mjs';

const base = process.argv[2] ?? 'http://localhost:5173/';
const browser = await launchOnCard();
const errors = [];

async function open(prepare, pages) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  pages.push(page);
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.pressed = new Set();
    const pad = () => ({ connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => ({ value: Number(window.pressed.has(i)) })) });
    navigator.getGamepads = () => [pad()];
  });
  await prepare?.(page);
  await page.goto(`${base}?seed=123&hour=12&render=no-shadows,no-aa`);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  return page;
}
const card = (page, car) => page.evaluate((id) => document.querySelector(`[data-car=${id}]`).click(), car);
const selected = (page) => page.evaluate(() => window.__game.carousel.selected);
const shown = (page, car) => page.waitForFunction((id) => window.__game.vehicle.car === id && !window.__game.menu.switching, car);
const alone = (page) => page.evaluate(() => {
  const g = window.__game, active = [...g.garage.values()].filter((kit) => kit.vehicle.chassis.isEnabled());
  if (active.length === 1 && active[0].vehicle === g.vehicle && g.vehicle.body.parent === g.scene) return '';
  return `simulated: ${active.map((kit) => kit.vehicle.car)}, driven: ${g.vehicle.car}, in the scene: ${g.vehicle.body.parent === g.scene}`;
});

/** Parts still in the plain materials of src/dressing.ts, or hidden for want of one. */
const plain = (page) => page.evaluate(() => { let count = 0; window.__game.vehicle.body.traverse((o) => { if (o.material?.name === 'Provisoire' || o.material?.visible === false) count++; }); return count; });
const checks = {
  async 'fast browsing: only the last one shows, nothing stays stuck'(open) {
    const page = await open();
    await page.evaluate(() => {
      const g = window.__game;
      window.seen = [];
      const watch = () => { if (window.seen.at(-1) !== g.vehicle.car) window.seen.push(g.vehicle.car); requestAnimationFrame(watch); };
      watch();
    });
    await page.evaluate(() => { for (let i = 0; i < 5; i++) window.__game.carousel.step(1); }); // at once: a vehicle takes a few images to show
    assert.equal(await selected(page), GARAGE[5]);
    await shown(page, GARAGE[5]);
    assert.deepEqual(await page.evaluate(() => window.seen), [GARAGE[0], GARAGE[5]]);
    assert.equal(await alone(page), '');
    await page.waitForFunction((near) => { const g = window.__game; return near.every((car) => g.garage.has(car)) && !g.warming && !g.preparing; }, [GARAGE[4], GARAGE[6]]);
    // There and back before anything is ready.
    await page.evaluate(() => { const c = window.__game.carousel; c.step(1); c.step(-1); });
    assert.equal(await page.evaluate(() => window.__game.menu.switching), false);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__game.vehicle.car), GARAGE[5]);
    for (const car of GARAGE) { await card(page, car); await shown(page, car); assert.equal(await alone(page), '', car); }
  },
  async 'play while loading, then back to the menu'(open) {
    const held = Promise.withResolvers();
    const page = await open((p) => p.route('**/impala.glb', async (route) => { await held.promise; await route.continue(); }));
    await card(page, 'impala');
    await page.click('#play');
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.__game.menu.departing), false);
    held.resolve();
    await page.waitForFunction(() => window.__game.controls.enabled);
    assert.equal(await page.evaluate(() => window.__game.vehicle.car), 'impala');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__game.vehicle.speed > 5);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.press('Escape');
    await page.click('#pause-home');
    await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3 && window.__game.menu.canChoose);
    const place = () => page.evaluate(() => { const g = window.__game, { x, z } = g.vehicle.chassis.translation(); return { x, z, target: JSON.stringify(g.hud.mission.target) }; });
    const before = await place();
    await card(page, 'peugeot');
    await shown(page, 'peugeot');
    const after = await place();
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 1);
    assert.equal(after.target, before.target);
  },
  async 'the mouse on a card prepares it, and only it'(open) {
    const page = await open(), far = GARAGE[8], garage = () => page.evaluate(() => [...window.__game.garage.keys()]);
    await page.waitForFunction(() => window.__game.garage.size === 3 && !window.__game.warming);
    // Crossed on the way: in the page, as the time between two orders from here is not known.
    await page.evaluate((cars) => { for (const car of cars) for (const type of ['pointerenter', 'pointerleave']) document.querySelector(`[data-car=${car}]`).dispatchEvent(new PointerEvent(type)); }, GARAGE.slice(3, 6));
    await page.hover(`[data-car=${far}]`);
    await page.waitForFunction((car) => window.__game.garage.has(car) && !window.__game.warming, far);
    assert.equal((await garage()).length, 4);
    assert.equal(await page.evaluate(() => window.__game.vehicle.car), GARAGE[0]);
    const ms = await page.evaluate(async (car) => {
      const start = performance.now();
      document.querySelector(`[data-car=${car}]`).click();
      while (window.__game.vehicle.car !== car) await new Promise((resolve) => setTimeout(resolve, 1));
      return performance.now() - start;
    }, far);
    assert.equal(await plain(page), 0, 'in its own materials at once');
    assert.ok(ms < 120, `${ms} ms after the click`);
    console.log(`       ${Math.round(ms)} ms after the click`);
    // Straight from the garage to the road: the mass comes back with the first step.
    await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => Number.isFinite(window.__game.vehicle.speed) && window.__game.vehicle.chassis.mass() > 0), 'no mass');
  },
  async 'never prepared: shown at once in plain materials, then in its own'(open) {
    const page = await open();
    await page.waitForFunction(() => window.__game.garage.size === 3 && !window.__game.warming);
    for (const car of ['citroen', 'peugeot', 'tuktuk']) { // glass that refracts, mirrors, no mirrors
      const [ms, before] = await page.evaluate(async (car) => {
        const g = window.__game, start = performance.now();
        document.querySelector(`[data-car=${car}]`).click();
        while (g.vehicle.car !== car) await new Promise((resolve) => setTimeout(resolve, 1));
        const ms = performance.now() - start;
        let plain = 0;
        g.vehicle.body.traverse((o) => { if (o.material?.name === 'Provisoire') plain++; });
        return [ms, plain];
      }, car);
      assert.ok(before > 0, `${car} was ready`);
      assert.ok(ms < 1500, `${car}: ${ms} ms after the click`);
      await page.waitForFunction(() => !window.__game.warming);
      assert.equal(await plain(page), 0, car);
      console.log(`       ${car}: ${Math.round(ms)} ms after the click`);
    }
  },
  async 'failure, then another try'(open) {
    let broken = true;
    const page = await open((p) => p.route('**/multipla.glb', (route) => broken ? route.abort() : route.continue()));
    await card(page, 'multipla');
    await page.waitForSelector('[data-car=multipla].failed');
    assert.equal(await selected(page), GARAGE[0]);
    assert.equal(await page.textContent('[data-car=multipla] span'), 'Réessayer');
    broken = false;
    await card(page, 'multipla');
    await shown(page, 'multipla');
    assert.equal(await page.locator('.failed').count(), 0);
  },
  async 'keyboard, wheel, gamepad and panels'(open) {
    const page = await open();
    const at = async (index, what) => assert.equal(await selected(page), GARAGE[(index + GARAGE.length) % GARAGE.length], what);
    await page.keyboard.press('ArrowLeft'); await at(-1, 'left goes around');
    await page.keyboard.press('ArrowRight'); await at(0, 'right');
    await page.hover('#garage-head');
    await page.mouse.wheel(0, 100); await page.waitForTimeout(200); await at(1, 'wheel down');
    await page.mouse.wheel(0, -100); await page.waitForTimeout(200); await at(0, 'wheel up');
    const frames = () => page.evaluate(() => new Promise((resolve) => { let n = 4; const tick = () => (n-- ? requestAnimationFrame(tick) : resolve()); tick(); }));
    const press = async (button) => {
      await page.evaluate((b) => window.pressed.add(b), button); await frames();
      await page.evaluate((b) => window.pressed.delete(b), button); await frames();
    };
    let index = 0;
    for (const [button, step] of [[5, 1], [7, 1], [15, 1], [4, -1], [6, -1], [14, -1]]) { await press(button); await at(index += step, `button ${button}`); }
    assert.equal(await page.evaluate(() => document.activeElement.id), 'play');
    await page.click('#open-settings');
    assert.equal(await page.isVisible('#garage'), false);
    await press(5); await at(index, 'nothing changes behind the settings');
    await press(1);
    assert.equal(await page.isVisible('#garage'), true);
  },
  async 'engine: heard, then silent, and kept by Play'(open) {
    const page = await open();
    await card(page, 'ranger');
    await shown(page, 'ranger');
    await page.waitForFunction(() => window.__game.ears.drivetrain.running);
    await page.waitForFunction(() => !window.__game.ears.drivetrain.running);
    await card(page, 'peugeot');
    await shown(page, 'peugeot');
    await page.waitForFunction(() => window.__game.ears.drivetrain.running);
    await page.click('#play');
    await page.waitForTimeout(4000);
    assert.equal(await page.evaluate(() => window.__game.ears.drivetrain.running), true);
  },
};
try {
  const queue = Object.entries(checks);
  await Promise.all([0, 1].map(async () => {
    for (let next; (next = queue.shift());) {
      const [name, check] = next;
      const pages = [];
      try { await check((prepare) => open(prepare, pages)); console.log('ok    ', name); } catch (error) { console.log('FAILED', name, '\n', error.message); process.exitCode = 1; }
      for (const page of pages) await page.close(); // a whole game on the graphics card
    }
  }));
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
