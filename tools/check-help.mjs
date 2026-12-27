// Start Vite first. The help freezes the game, teaches the keys without moving the vehicle, and the first drive gives its four lessons.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';

const address = (process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/') + '?seed=123&hour=12&render=no-shadows,no-aa';
const shots = process.argv.find((arg) => arg.startsWith('shots='))?.slice(6);
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1920, height: 1080 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
    const pad = { connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons };
    navigator.getGamepads = () => (window.withPad ? [pad] : []);
    window.hold = (button, value) => { buttons[button].value = value; };
  });
  const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const open = () => page.evaluate(() => window.__game.help.isOpen);
  const lit = () => page.$$eval('#help section:not([hidden]) li.lit .action', (all) => all.map((e) => e.textContent));
  const images = (n) => page.evaluate(async (count) => { for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame); }, n);
  const state = () => page.evaluate(() => {
    const { vehicle, daylight, menu } = window.__game;
    const { x, y, z } = vehicle.chassis.translation();
    return { x, y, z, hour: daylight.hour, started: menu.started };
  });
  const speed = () => page.evaluate(() => window.__game.vehicle.speed);
  const lesson = () => page.evaluate(() => { const e = document.querySelector('#lesson'); return e.hidden ? '' : e.querySelector('.keys').textContent.trim(); });
  const fits = () => page.$eval('#help', (e) => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth);
  const tour = async (name) => {
    for (const tab of ['drive', 'foot', 'camera', 'others']) {
      await page.click(`#tab-${tab}`);
      await images(3);
      assert.ok(await fits(), `${name}: ${tab} scrolls`);
      await shot(`${name}-${tab}`);
    }
  };

  // From the title screen, and back to it.
  await page.goto(address);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  await shot('home');
  // The arrows go over the story, which is not ready.
  await page.focus('#play');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'open-help');
  for (const [width, height] of [[1366, 768], [1280, 720], [1024, 500]]) {
    await page.setViewportSize({ width, height });
    await shot(`home-${height}`);
    const [last, strip] = await page.evaluate(() => ['open-credits', 'garage'].map((id) => document.getElementById(id).getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })));
    assert.ok(last.bottom <= strip.top, `the menu runs over the vehicles at ${width}×${height}`);
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.click('#open-help');
  assert.ok(await open());
  assert.ok(!(await page.isVisible('#help-paused')) && !(await page.isVisible('#home-button')));
  await page.keyboard.press('Escape');
  assert.deepEqual([await open(), (await state()).started, await page.isVisible('#entries')], [false, false, true]);

  // The four lessons, each gone once it is done.
  await page.click('#play');
  await page.waitForFunction(() => window.__game.menu.started && !document.querySelector('#lesson').hidden);
  assert.match(await lesson(), /avancer/);
  await images(20);
  await shot('road');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => /tourner/.test(document.querySelector('#lesson:not([hidden]) .keys')?.textContent));
  await shot('lesson-turn');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => /freiner/.test(document.querySelector('#lesson:not([hidden]) .keys')?.textContent));
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('ArrowUp');

  // Frozen behind the help, whatever is pressed. The speed is kept.
  await page.keyboard.press('h');
  assert.ok(await open());
  const before = await state();
  await page.keyboard.down('ArrowUp');
  await images(30);
  assert.deepEqual(await lit(), ['Accélérer']);
  await shot('help-forward');
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyA');
  await page.keyboard.down('Space');
  await images(3);
  assert.deepEqual(await lit(), ['Accélérer', 'Tourner à gauche', 'Frein à main']);
  for (const key of ['KeyW', 'KeyA', 'Space']) await page.keyboard.up(key);
  await images(3);
  assert.ok(await open(), 'the space bar pressed a button');
  assert.deepEqual(await lit(), []);
  await page.keyboard.press('r');
  await page.hover('#help-drive li:has-text("Frein à main")');
  await images(3);
  assert.equal(await page.$$eval('#help-drive .keyboard .key.lit', (all) => all.map((e) => e.textContent).join()), 'Espace');
  await page.mouse.move(5, 5);
  assert.deepEqual(await state(), before);
  await tour('1080');
  await page.setViewportSize({ width: 1366, height: 768 });
  await tour('768');
  await page.click('#tab-camera');
  await page.mouse.wheel(0, 100);
  await images(3);
  assert.deepEqual(await lit(), ['Rapprocher ou éloigner la caméra']);
  await page.waitForTimeout(300);
  await page.focus('#help-camera summary');
  await page.keyboard.press('Enter');
  await images(2);
  await shot('768-advanced');
  await page.setViewportSize({ width: 1920, height: 1080 });

  // Escape only closes it. A key held meanwhile does not drive until it is pressed again.
  await page.keyboard.down('ArrowDown');
  await page.keyboard.press('Escape');
  assert.deepEqual([await open(), (await state()).started], [false, true]);
  await page.keyboard.down('ArrowDown'); // the keyboard repeats it
  await images(10);
  assert.equal(await page.evaluate(() => window.__game.input.reverse), 0);
  await page.keyboard.up('ArrowDown');
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(() => /problème/.test(document.querySelector('#lesson:not([hidden]) .keys')?.textContent));
  await page.keyboard.up('ArrowDown');
  await shot('lesson-rescue');
  await page.keyboard.press('r');
  await images(40);
  assert.equal(await lesson(), '');
  assert.equal(await page.evaluate(() => localStorage.getItem('raptor-drive:tutorial')), 'done');

  // A gamepad: its own drawing, the bumpers turn the pages, B closes.
  const press = async (button) => {
    await page.evaluate((n) => window.hold(n, 1), button);
    await images(4);
    await page.evaluate((n) => window.hold(n, 0), button);
    await images(4);
  };
  await page.evaluate(() => { window.withPad = true; });
  await press(14);
  assert.ok(await open());
  await page.evaluate(() => window.hold(7, 1));
  await images(4);
  assert.deepEqual(await lit(), ['Accélérer']);
  await shot('pad-drive');
  await page.evaluate(() => window.hold(7, 0));
  await press(5);
  assert.ok(await page.isVisible('#help-foot'));
  await shot('pad-foot');
  await press(5);
  assert.ok(await page.isVisible('#help-camera'));
  await shot('pad-camera');
  await press(5);
  await shot('pad-others');
  await press(1);
  assert.equal(await open(), false);
  assert.equal(await page.evaluate(() => window.__game.follow.inside), false, 'B also changed the view');

  // The way home for the mouse, and no lesson the second time.
  await page.evaluate(() => { window.withPad = false; });
  await page.click('#help-button');
  await page.click('#home-button');
  assert.deepEqual([await open(), (await state()).started], [false, false]);
  await page.reload();
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  await page.click('#play');
  await page.waitForFunction(() => window.__game.menu.started);
  await page.waitForTimeout(1500);
  assert.equal(await lesson(), '');
  assert.ok(Math.abs(await speed()) < 1);
  // Another desert, from the page.
  await page.click('#help-button');
  await page.click('#tab-others');
  await page.click('#new-world');
  assert.ok(await page.evaluate(() => window.__game.storm.blowing));
  assert.deepEqual(errors, []);
  console.log('Help: all good');
} finally { await browser.close(); }
