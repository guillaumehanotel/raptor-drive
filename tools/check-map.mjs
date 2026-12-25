// The large map in the built game, on the graphics card: node tools/check-map.mjs [folder for the pictures]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const dir = process.argv[2] ?? 'bench-results/map';
await mkdir(dir, { recursive: true });
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }), errors = [];
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('raptor-drive:zombies', 'off');
    window.said = [];
    new MutationObserver(() => { const line = document.getElementById('mission'); if (line && !line.hidden && line.textContent !== window.said.at(-1)) window.said.push(line.textContent); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), pad = { connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons };
    window.plug = () => { navigator.getGamepads = () => [pad]; return pad; };
  });
  await page.goto(`${server.resolvedUrls.local[0]}?seed=42&gen=3&hour=11`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
  const key = (code, letter = '') => page.evaluate(([code, key]) => { for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true })); }, [code, letter]);
  const images = (n = 4) => page.evaluate(async (n) => { while (n--) await new Promise(requestAnimationFrame); }, n);
  const isOpen = () => page.evaluate(() => window.__game.map.isOpen);
  const filled = () => page.waitForFunction(() => { const { map } = window.__game; return map.idle.length && !map.asked.size; }, null, { timeout: 40000 });
  const view = (scale, x, z) => page.evaluate(([scale, x, z]) => { const { map } = window.__game; map.scale = scale; if (x !== undefined) map.center = { x, z }; map.stale = true; }, [scale, x, z]);
  const shot = async (name) => { await images(); await filled(); await images(); await page.screenshot({ path: `${dir}/${name}.png` }); };

  await key('KeyM', 'm');
  assert.equal(await isOpen(), false, 'not from the title screen');
  await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
  await images(20);
  await page.screenshot({ path: `${dir}/corner.png` });
  await key('KeyM', ','); // M is the letter, wherever it is
  assert.equal(await isOpen(), false);
  const truck = () => page.evaluate(() => { const { vehicle: v, daylight } = window.__game; return { at: v.chassis.translation(), speed: v.chassis.linvel(), hour: daylight.hour }; });
  await page.evaluate(() => window.__game.vehicle.chassis.setLinvel({ x: 0, y: 0, z: 15 }, true));
  const before = await page.evaluate(() => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Semicolon', key: 'm', bubbles: true }));
    const { vehicle: v, daylight } = window.__game;
    return { at: v.chassis.translation(), speed: v.chassis.linvel(), hour: daylight.hour };
  });
  assert.equal(await isOpen(), true, 'M on a French keyboard');
  const start = Date.now();
  await page.waitForFunction(() => window.__game.map.shown.length > 5);
  console.log(`places after ${Date.now() - start} ms`);
  await shot('middle');
  await view(24);
  const wide = Date.now();
  await images();
  await filled();
  console.log(`widest ground after ${Date.now() - wide} ms`);
  await shot('wide');

  // Moving the sheet: how long an image takes to draw.
  console.log('drawing, ms', await page.evaluate(async () => {
    const { map } = window.__game, out = {};
    for (const scale of [24, 9, 4]) {
      map.scale = scale;
      const times = [];
      for (let n = 0; n < 60; n++) { map.pan(3, 2); const t = performance.now(); map.draw(); times.push(performance.now() - t); await new Promise(requestAnimationFrame); }
      times.sort((a, b) => a - b);
      out[scale] = [times[30], times[59]].map((t) => +t.toFixed(1));
    }
    return out;
  }));
  await view(4, 0, 0);
  await shot('close');

  // Drag, wheel, pick a place.
  await view(9, 0, 0);
  await page.mouse.move(800, 450);
  await page.mouse.down();
  await page.mouse.move(700, 400, { steps: 4 });
  await page.mouse.up();
  assert.deepEqual(await page.evaluate(() => { const { x, z } = window.__game.map.center; return [Math.round(x), Math.round(z)]; }), [900, 450], 'the sheet follows the pointer');
  const under = () => page.evaluate(() => { const { map } = window.__game; return [map.center.x + (400 - 800) * map.scale, map.center.z + (300 - 450) * map.scale].map(Math.round); });
  await page.mouse.move(400, 300);
  const held = await under();
  await page.mouse.wheel(0, 300);
  await images();
  assert.deepEqual(await under(), held, 'the wheel zooms around the pointer');
  await view(9, 0, 0);
  await filled();
  await images();
  const pick = await page.evaluate(() => {
    const { map, hud } = window.__game;
    const site = map.shown.find((s) => { const [x, y] = map.toScreen(s.x, s.z); return s.x !== hud.goal?.x && x > 200 && x < 1300 && y > 100 && y < 800; });
    const [x, y] = map.toScreen(site.x, site.z);
    return { x, y, kind: site.kind, at: [site.x, site.z] };
  });
  await page.mouse.move(pick.x, pick.y);
  await images();
  const tag = await page.textContent('#map-tag');
  console.log('tag:', tag);
  assert.match(tag, /^Lieu inconnu · /, 'a place nobody saw keeps its name for itself');
  assert.equal(await page.evaluate(() => window.__game.hud.goal), null, 'nowhere to go until one is picked');
  await page.mouse.click(pick.x, pick.y, { button: 'right' });
  assert.equal(await isOpen(), true, 'the right button leaves the map open');
  const goal = () => page.evaluate(() => { const { goal } = window.__game.hud; return [goal.x, goal.z]; });
  assert.deepEqual(await goal(), pick.at, `${pick.kind} is where to go`);
  await page.mouse.click(pick.x, pick.y, { button: 'right' });
  assert.equal(await page.evaluate(() => window.__game.hud.goal), null, 'picked again: no longer');
  await page.mouse.click(pick.x, pick.y, { button: 'right' });
  await shot('picked');
  await key('KeyN', 'n');
  await page.keyboard.press('Escape');
  await images();
  assert.equal(await isOpen(), false, 'Escape closes it');
  assert.equal(await page.evaluate(() => window.__game.menu.started && !window.__game.storm.blowing && !document.querySelector('dialog').open), true, 'and nothing else heard the keys');
  const after = await truck();
  assert.ok(Math.hypot(after.at.x - before.at.x, after.at.z - before.at.z) < 6 && after.speed.z > 9 && Math.abs(after.hour - before.hour) < 0.05, `the game waited: ${JSON.stringify([before, after])}`);
  await images(10);
  assert.deepEqual(await goal(), pick.at, 'kept on the road');

  // Going there tells what it is, for good.
  await key('KeyM', 'm');
  await page.evaluate(([x, z]) => { const { map } = window.__game; map.scale = 9; map.center = { x, z }; map.stale = true; }, pick.at);
  await filled();
  await images();
  await page.evaluate(() => { window.said.length = 0; });
  await page.mouse.click(800, 450);
  await page.waitForFunction(() => window.said.some((line) => line.startsWith('Arrivé · ')), null, { timeout: 60000 });
  console.log('said:', await page.evaluate(() => window.said));
  assert.equal(await page.evaluate(() => window.__game.hud.goal), null, 'reached, and nothing after it');
  await page.waitForFunction(() => document.getElementById('mission').hidden);
  assert.ok(await page.evaluate(([x, z]) => JSON.parse(localStorage.getItem('raptor-drive:places'))[0][1].includes(`${Math.round(x)},${Math.round(z)}`), pick.at), 'remembered');
  await page.screenshot({ path: `${dir}/found.png` });
  await key('KeyM', 'm');
  await page.evaluate(([x, z]) => { const { map } = window.__game; map.center = { x: x + 900, z }; map.stale = true; }, pick.at);
  await page.mouse.move(700, 450);
  await images();
  assert.doesNotMatch(await page.textContent('#map-tag'), /inconnu/);
  await shot('known');
  await page.keyboard.press('Escape');

  // The same with a gamepad.
  await page.evaluate(() => { window.pad = window.plug(); });
  const press = async (n) => { await page.evaluate((n) => { window.pad.buttons[n].value = 1; }, n); await images(3); await page.evaluate((n) => { window.pad.buttons[n].value = 0; }, n); await images(3); };
  await press(10);
  assert.equal(await isOpen(), true, 'left stick pushed in');
  await page.evaluate(() => { const { map } = window.__game; map.center = { x: 0, z: 0 }; window.pad.axes[0] = 1; });
  await images(20);
  await page.evaluate(() => { window.pad.axes[0] = 0; });
  assert.ok(await page.evaluate(() => window.__game.map.center.x) > 300, 'the stick moves the sheet');
  const other = await page.evaluate(() => { const { map, hud } = window.__game, s = map.shown.find((s) => !hud.knows(s)); map.center = { x: s.x, z: s.z }; map.stale = true; return [s.x, s.z]; });
  await images();
  await press(2);
  assert.deepEqual(await goal(), other, 'X picks what is in the middle');
  await page.screenshot({ path: `${dir}/pad.png` });
  await press(1);
  assert.equal(await isOpen(), false, 'B closes');

  // Trips: from the keyboard, the mouse and the gamepad.
  const trip = () => page.evaluate(() => { const { hud } = window.__game; return { trip: hud.trip, stops: hud.stops.length, pressed: [...document.querySelectorAll('#trips [aria-pressed=true]')].map((b) => b.dataset.trip), busy: document.querySelectorAll('#trips [aria-busy=true]').length }; });
  const found = (name) => page.waitForFunction((name) => window.__game.hud.trip === name && !window.__game.hud.searching, name, { timeout: 20000 });
  await key('KeyM', 'm');
  await key('Digit3', '"');
  assert.equal(await page.evaluate(() => document.querySelector('[data-trip=explore]').getAttribute('aria-busy')), 'true', 'nothing tells that it is looking');
  const asked = Date.now();
  await found('explore');
  console.log(`trip after ${Date.now() - asked} ms`);
  await images();
  const explore = await trip();
  assert.deepEqual([explore.pressed, explore.busy], [['explore'], 0]);
  assert.ok(explore.stops >= 2, `${explore.stops} places`);
  assert.ok(await page.evaluate(() => { const { map, hud } = window.__game; return hud.stops.every((s) => { const [x, y] = map.toScreen(s.x, s.z); return x > 0 && y > 0 && x < innerWidth && y < innerHeight; }); }), 'the whole trip is on the sheet');
  await shot('explore');
  await page.click('[data-trip=ride]');
  await found('ride');
  await shot('ride');
  assert.deepEqual((await trip()).pressed, ['ride']);
  await page.click('[data-trip=ride]');
  await images();
  assert.deepEqual(await trip(), { trip: null, stops: 0, pressed: [], busy: 0 }, 'pressed again: no longer');
  await press(3);
  await found('ride');
  await press(3);
  await found('speed');
  await shot('speed');
  const total = (await trip()).stops;
  await key('KeyM', 'm');
  await images();
  assert.equal(await isOpen(), false);
  await page.waitForFunction((total) => document.getElementById('mission').textContent.endsWith(` · 1/${total}`), total, { timeout: 8000 });
  await page.screenshot({ path: `${dir}/trip.png` });
  await page.evaluate(() => { const { hud, map } = window.__game, [{ x, z }] = hud.stops; window.said.length = 0; map.travel(x, z); });
  await page.waitForFunction((total) => window.said.some((line) => line.startsWith('Arrivé · ') && line.endsWith(` · 1/${total}`)), total, { timeout: 60000 });
  await page.waitForFunction((total) => document.getElementById('mission').textContent.endsWith(` · 2/${total}`), total, { timeout: 8000 });
  assert.equal((await trip()).stops, total - 1);

  // Another world.
  await key('KeyN', 'n');
  await key('KeyM', 'm');
  assert.equal(await isOpen(), false, 'not in the storm');
  await page.waitForFunction(() => window.__game.terrain.generator.seed !== 42 && !window.__game.storm.blowing, null, { timeout: 60000 });
  await key('KeyM', 'm');
  await images();
  await filled();
  assert.equal(await page.evaluate(() => {
    const { map, terrain } = window.__game;
    return map.shown.length > 0 && map.shown.every((s) => terrain.generator.atlas.places(Math.floor(s.x / 3072), Math.floor((s.z + 512) / 3072)).concat(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => terrain.generator.atlas.places(Math.floor(s.x / 3072) + a, Math.floor((s.z + 512) / 3072) + b)))).some((p) => p.x === s.x && p.z === s.z));
  }), true, 'the places are those of the new world');
  assert.deepEqual(errors, []);
  console.log('Map OK');
} finally {
  await browser.close();
  await server.close();
}
