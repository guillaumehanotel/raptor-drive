// Start Vite first. On the graphics card, with a simulated controller only: play, come back to the title screen, change vehicle, leave again.
import { launchOnCard } from './gpu.mjs';
import assert from 'node:assert/strict';
import { GARAGE } from './garage.mjs';

const browser = await launchOnCard();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
    const pad = { connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons };
    navigator.getGamepads = () => [pad];
    window.hold = (button, value) => { buttons[button].value = value; };
  });
  await page.goto((process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/') + '?seed=123&hour=12&render=no-shadows,no-aa');
  await page.waitForFunction(() => window.__game?.menu.canChoose);
  /** Held for a few frames, like a real press. Not counted by the renderer: it rests while the help is open. */
  const press = (button) => page.evaluate(async (n) => {
    const frames = async () => { for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame); };
    window.hold(n, 1);
    await frames();
    window.hold(n, 0);
    await frames();
  }, button);
  const state = () => page.evaluate(() => ({ started: window.__game.menu.started, enabled: window.__game.controls.enabled, hidden: document.querySelector('#menu').hidden, car: window.__game.vehicle.car }));
  const [A, MENU, LEFT, RIGHT] = [0, 9, 14, 15];
  const road = { started: true, enabled: true, hidden: true }, home = { started: false, enabled: false, hidden: false };

  await press(A);
  assert.deepEqual(await state(), { ...road, car: GARAGE[0] });
  if (process.argv[2]?.endsWith('.png')) await page.screenshot({ path: process.argv[2] });
  const help = () => page.evaluate(() => window.__game.help.isOpen);
  assert.equal(await help(), false);
  await press(LEFT);
  assert.equal(await help(), true);
  await press(LEFT);
  assert.equal(await help(), false);
  assert.deepEqual(await state(), { ...road, car: GARAGE[0] });

  await press(MENU);
  assert.deepEqual(await state(), { ...home, car: GARAGE[0] });
  await press(MENU); // back to the road, same vehicle
  assert.deepEqual(await state(), { ...road, car: GARAGE[0] });
  await press(MENU);
  await press(RIGHT);
  await page.waitForFunction((car) => window.__game.vehicle.car === car && !window.__game.menu.switching, GARAGE[1]);
  await press(A);
  const { car, ...rest } = await state();
  assert.deepEqual(rest, road);

  await press(MENU); // from the settings: first the entries, then the road
  await page.click('#open-settings');
  await press(MENU);
  assert.ok(await page.isVisible('#entries') && !(await state()).started);
  await press(MENU);
  assert.deepEqual(await state(), { ...road, car });
  // Escape and the button on screen do the same.
  await page.click('#help-button');
  await page.click('#home-button');
  assert.equal((await state()).started, false);
  await press(MENU);
  await page.keyboard.press('Escape');
  assert.equal((await state()).started, false);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__game.menu.started);
  assert.deepEqual(errors, []);
  console.log('Gamepad: all good, ranger →', car);
} finally { await browser.close(); }
