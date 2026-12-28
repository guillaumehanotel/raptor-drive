// Start Vite first. The pause, the silence and the photo mode, with a keyboard, a simulated gamepad and fingers.
// node tools/check-pause.mjs [http://…] [shots=dir] [names…]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2);
const address = args.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
const shots = args.find((arg) => arg.startsWith('shots='))?.slice(6);
const asked = args.filter((arg) => !arg.startsWith('http') && !arg.startsWith('shots='));
if (shots) await mkdir(shots, { recursive: true });

const browser = await launchOnCard();
const near = (a, b, margin = 1e-3) => Math.abs(a - b) <= margin;

/** On the road, vehicle standing still. */
async function road(options = {}, query = 'seed=123&hour=12') {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 }, acceptDownloads: true, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|CORS policy/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
    const pad = { connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons };
    navigator.getGamepads = () => (window.withPad ? [pad] : []);
    window.pad = pad;
    if (!localStorage.getItem('raptor-drive:tutorial')) localStorage.setItem('raptor-drive:tutorial', 'done');
  });
  await page.goto(`${address}?${query}`);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  const images = (n = 6) => page.evaluate(async (count) => { for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame); }, n);
  const press = async (button) => {
    await page.evaluate((n) => { window.pad.buttons[n].value = 1; }, button);
    await images(4);
    await page.evaluate((n) => { window.pad.buttons[n].value = 0; }, button);
    await images(4);
  };
  const read = () => page.evaluate(() => {
    const { vehicle, daylight, menu, photo, help, controls, camera, follow, landscape, renderer, events, hero } = window.__game;
    const at = vehicle.chassis.translation(), foot = hero.out ? hero.position : at;
    return {
      at: [foot.x, foot.y, foot.z], hour: daylight.hour, clock: events.clock, started: menu.started, paused: menu.paused, frozen: controls.paused, help: help.isOpen, photo: photo.isOpen,
      camera: camera.position.toArray(), turn: camera.quaternion.toArray(), fov: camera.fov, inside: follow.inside, reduced: landscape.reduced, ratio: renderer.getPixelRatio(), out: hero.out, speed: vehicle.speed,
    };
  });
  const play = async () => { await (options.hasTouch ? page.tap('#play') : page.click('#play')); await page.waitForFunction(() => window.__game.controls.enabled && window.__game.menu.progress >= 1); };
  const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const end = async () => { assert.deepEqual(errors, []); await context.close(); };
  await play();
  return { page, images, press, read, play, shot, end };
}

/** The desert is still there: a canvas nobody draws any more may go blank. */
const seen = async (page) => {
  const { width, height } = page.viewportSize(), clip = { x: width * 0.4, y: height * 0.2, width: width * 0.3, height: height * 0.6 };
  const { channels } = await sharp(await page.screenshot({ clip })).stats();
  return Math.max(...channels.slice(0, 3).map((c) => c.stdev)) > 8;
};
const hidden = (page, id) => page.evaluate((name) => getComputedStyle(document.getElementById(name)).visibility === 'hidden', id);

const checks = {
  async pause() {
    const { page, images, read, shot, end } = await road();
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__game.vehicle.speed > 8);
    await page.keyboard.press('Escape');
    await images();
    const before = await read();
    assert.ok(before.paused && before.frozen && before.started);
    assert.ok(await page.isVisible('#pause') && !(await page.isVisible('#logo')) && !(await page.isVisible('#garage')));
    assert.ok(await hidden(page, 'speedometer') && await hidden(page, 'map'));
    await shot('pause');
    await page.waitForTimeout(2000);
    const after = await read();
    assert.deepEqual([after.at, after.hour, after.clock], [before.at, before.hour, before.clock], 'nothing moved meanwhile');
    assert.ok(await seen(page), 'the picture stays');
    // Resumed with the throttle still held: it has to be pressed again.
    await page.keyboard.press('Escape');
    await page.keyboard.down('ArrowUp');
    await images(3);
    const again = await read();
    assert.ok(!again.paused && !again.frozen);
    await page.keyboard.up('ArrowUp');

    // The settings from the road: seen behind the menu, and one step back each time.
    await page.keyboard.press('Escape');
    await page.click('#pause-settings');
    await shot('pause-settings');
    await page.locator('input[name="view"][value="inside"]').evaluate((e) => e.click());
    await images(12);
    const inside = await read();
    assert.ok(inside.inside && inside.paused && inside.camera.some((v, k) => !near(v, before.camera[k], 0.5)), 'the view of the driver, at once');
    await shot('pause-inside');
    await page.locator('input[name="view"][value="outside"]').evaluate((e) => e.click());
    await page.keyboard.press('Escape');
    assert.ok(await page.isVisible('#pause') && (await read()).paused);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'pause-settings');

    // The help over the pause: closed, the pause is still there. The keys of the game do nothing.
    await page.click('#pause-help');
    assert.ok((await read()).help);
    await page.keyboard.press('Escape');
    await images();
    let now = await read();
    assert.deepEqual([now.help, now.paused, now.frozen], [false, true, true]);
    for (const key of ['KeyM', 'KeyN', 'KeyC', 'KeyG']) await page.keyboard.press(key);
    await images();
    now = await read();
    assert.deepEqual([now.help, now.photo, now.paused, now.inside], [false, false, true, false]);
    assert.ok(await page.evaluate(() => !window.__game.map.isOpen && !window.__game.storm.blowing));
    // Those written beside the entries do what they say, and once.
    await page.keyboard.press('KeyV');
    assert.deepEqual([(await read()).inside, await page.textContent('#pause-view-value')], [true, 'Conducteur']);
    await page.keyboard.press('KeyV');
    await page.keyboard.press('KeyH');
    assert.ok((await read()).help);
    await page.keyboard.press('KeyH');
    assert.deepEqual([(await read()).help, (await read()).paused], [false, true]);
    await page.keyboard.press('KeyP');
    assert.ok((await read()).photo);
    await page.keyboard.press('KeyP');
    assert.deepEqual([(await read()).photo, (await read()).paused], [false, true]);
    await page.keyboard.press('KeyR');
    assert.equal((await read()).paused, false);
    await page.keyboard.press('Escape');
    // A smaller window empties the canvas: it is drawn again.
    await page.setViewportSize({ width: 960, height: 540 });
    await images(20);
    assert.ok(await seen(page));
    await shot('pause-540');
    await page.setViewportSize({ width: 1280, height: 720 });
    await images(20);

    await page.click('#pause-home');
    await page.waitForFunction(() => window.__game.menu.canChoose && !window.__game.menu.started);
    now = await read();
    assert.ok(!now.paused && !now.frozen && await page.isVisible('#entries') && !(await page.isVisible('#pause')));
    // From the help opened over the pause, another desert blows in.
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__game.controls.enabled && window.__game.menu.progress >= 1);
    await page.keyboard.press('Escape');
    await page.click('#pause-help');
    await page.click('#tab-others');
    await page.click('#new-world');
    assert.ok(await page.evaluate(() => window.__game.storm.blowing && !window.__game.menu.paused));
    await page.waitForFunction(() => !window.__game.storm.blowing, null, { timeout: 90000 });
    await end();
  },

  /** Categories, rows, profiles: with the keys, the mouse and a gamepad. */
  async settings() {
    const { page, images, press, shot, end } = await road();
    const active = () => page.evaluate(() => document.activeElement.name || document.activeElement.id || document.activeElement.className);
    const value = (name) => page.evaluate((n) => document.querySelector(`input[name="${n}"]:checked`).value, name);
    const keys = async (...all) => { for (const key of all) await page.keyboard.press(key); };
    await keys('Escape');
    await page.click('#pause-settings');
    assert.equal(await active(), 'tab-set-game');
    await keys('ArrowRight');
    assert.equal(await active(), 'handling');
    await keys('ArrowRight');
    assert.deepEqual([await value('handling'), await page.evaluate(() => window.__game.vehicle.handling)], ['default', 'default']);
    assert.match(await page.textContent('#settings-note'), /méga boost/);
    await keys('ArrowDown', 'ArrowDown');
    assert.equal(await active(), 'events');
    await keys('Space');
    assert.equal(await value('events'), 'off');
    await keys('Enter');
    assert.equal(await value('events'), 'on');
    await page.click('#settings-reset');
    assert.equal(await value('handling'), 'free', 'the category as it was at first');
    // The whole row answers the mouse, its arrows go both ways.
    await page.click('.row:has([name=destination]) b');
    assert.equal(await value('destination'), 'on');
    await page.click('.row:has([name=destination]) b');
    assert.equal(await value('destination'), 'off');
    // Profiles.
    const graphics = async () => [await value('graphics'), await value('resolution'), await page.evaluate(() => window.__game.terrain.viewDistance), await value('landscape')];
    await page.click('#tab-set-graphics');
    const first = await graphics();
    assert.deepEqual(first, ['auto', 'auto', 1200, 'auto']);
    await page.click('.row:has([name=graphics]) .next');
    assert.deepEqual(await graphics(), ['smooth', '0.5', 800, 'light']);
    assert.deepEqual(await page.evaluate(() => [window.__game.resolution.choice, window.__game.landscape.choice]), ['0.5', 'light']);
    await page.click('.row:has([name=graphics]) .next');
    assert.deepEqual(await graphics(), ['quality', '1', 2000, 'full']);
    await page.click('.row:has([name=resolution]) .previous');
    assert.equal(await value('graphics'), 'custom');
    await shot('settings-graphics');
    await page.click('#settings-reset');
    assert.deepEqual(await graphics(), first);
    // The same with a gamepad: the shoulder buttons change category, B goes back.
    await page.evaluate(() => { window.withPad = true; });
    await press(5);
    assert.equal(await active(), 'tab-set-audio');
    await press(0); await press(0);
    assert.deepEqual([await active(), await value('sound')], ['sound', 'off']);
    await press(15);
    assert.equal(await value('sound'), 'on');
    await press(13); await press(14);
    assert.equal(await page.textContent('#truck-volume-value'), '90 %');
    await press(1);
    assert.ok(await page.isVisible('#pause'));
    await images();
    await end();
  },

  /** Every laboratory is one press away: nothing of them is fetched before the category opens, and each address leads somewhere. */
  async labs() {
    const { page, images, press, end } = await road();
    const fetched = [], active = () => page.evaluate(() => document.activeElement.getAttribute('href') || document.activeElement.id);
    page.on('request', (r) => { if (/\/labs\/.*webp/.test(r.url())) fetched.push(r.url()); });
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /\/labs\/.*webp/.test(e.name)).length), 0);
    await page.keyboard.press('Escape');
    await page.click('#pause-settings');
    await page.click('#tab-set-labs');
    assert.match(await page.textContent('#settings-note'), /quitte la partie/);
    const links = await page.$$eval('#panel-labs a', (all) => all.map((a) => a.getAttribute('href')));
    assert.equal(links.length, 21);
    await page.waitForFunction(() => document.querySelector('#panel-labs img').naturalWidth > 0);
    assert.ok(fetched.length > 0);
    // The arrows go from card to card, and from line to line.
    await page.keyboard.press('ArrowRight');
    assert.equal(await active(), links[0]);
    await page.keyboard.press('ArrowRight');
    assert.equal(await active(), links[1]);
    await page.keyboard.press('ArrowDown');
    assert.equal(await active(), links[3]);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    assert.equal(await active(), 'tab-set-labs');
    for (let i = 0; i < 30 && await active() !== links[17]; i++) await page.keyboard.press(i ? 'ArrowDown' : 'ArrowRight');
    assert.equal(await active(), links[17], 'the creatures, under the adventure');
    // With the gamepad: A opens it, and there is a way back.
    await page.evaluate(() => { window.withPad = true; });
    await images();
    await Promise.all([page.waitForURL(/creature-lab\.html/), page.evaluate(() => { window.pad.buttons[0].value = 1; })]);
    await page.click('text=Retour au jeu');
    await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
    await end();
  },

  /** Nothing slides sideways, and the way back never leaves the screen. */
  async sizes() {
    const all = [[1024, 600, true], [1280, 800, true], [1366, 768, false], [844, 390, true], [568, 320, true], [390, 844, true]];
    const one = async ([width, height, touch]) => {
      const { page, shot, end } = await road({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), name = `${width}x${height}`, go = (selector) => (touch ? page.tap(selector) : page.click(selector));
      await page.evaluate(() => window.__game.menu.hold());
      await go('#pause-settings');
      for (const tab of ['game', 'creatures', 'graphics', 'audio', 'controls', 'labs', 'privacy']) {
        await go(`#tab-set-${tab}`);
        const found = await page.evaluate(() => {
          const wrong = [], inside = (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; };
          const body = document.getElementById('settings-body'), edge = body.getBoundingClientRect().right;
          for (const e of [document.getElementById('settings'), body]) if (e.scrollWidth > e.clientWidth) wrong.push(`${e.id} slides sideways`);
          for (const e of body.querySelectorAll('.row, .row > *, .cards :is(label, a)')) if (e.offsetParent && e.getBoundingClientRect().right > edge + 1) wrong.push(`${e.className || e.tagName} sticks out`);
          if (!inside(document.querySelector('#settings .back'))) wrong.push('no way back');
          if (!inside(document.querySelector('#settings-tabs [aria-selected=true]'))) wrong.push('category out of sight');
          return wrong;
        });
        await shot(`settings-${name}-${tab}`);
        assert.deepEqual(found, [], `${name}, ${tab}`);
      }
      await go('#settings .back');
      const cut = await page.$$eval('#pause button', (all) => all.filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && (r.top < 0 || r.bottom > innerHeight || r.right > innerWidth); }).map((e) => e.id));
      assert.deepEqual(cut, [], `${name}: the pause fits`);
      await end();
    };
    // Three games at a time on the graphics card.
    for (let i = 0; i < all.length; i += 3) await Promise.all(all.slice(i, i + 3).map(one));
  },

  async foot() {
    const { page, images, read, shot, end } = await road();
    await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3);
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => window.__game.hero.state === 'walking');
    await page.mouse.click(640, 360);
    await images(20);
    await page.evaluate(() => window.__game.menu.interrupt()); // what the end of the pointer lock does
    await images();
    const before = await read();
    assert.ok(before.paused && before.out);
    assert.equal(await page.evaluate(() => document.pointerLockElement), null, 'the mouse is free');
    assert.ok(!(await page.isVisible('#pause-view')));
    await page.waitForTimeout(1500);
    assert.deepEqual((await read()).at, before.at);
    await page.click('#pause-photo');
    await images(12);
    await shot('foot-photo');
    assert.ok((await read()).photo);
    await page.keyboard.press('Escape');
    await images(12);
    let now = await read();
    assert.ok(!now.photo && now.paused && now.camera.every((v, k) => near(v, before.camera[k], 0.01)), 'back to the pause, same view');
    await page.click('#continue');
    await images();
    now = await read();
    assert.ok(!now.paused && now.out);
    await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW');
    now = await read();
    assert.ok(Math.hypot(now.at[0] - before.at[0], now.at[2] - before.at[2]) > 0.5, 'walks again');
    await end();
  },

  async sound() {
    const { page, images, shot, end } = await road();
    const read = () => page.evaluate(() => ({
      muted: window.__game.audio.muted, gain: window.__game.audio.master?.gain.value, volume: window.__game.audio.volume, radio: window.__game.player?.volume,
      sign: !document.getElementById('muted').hidden, entry: document.getElementById('pause-sound').ariaChecked, setting: document.querySelector('input[name="sound"]:checked').value,
    }));
    await page.waitForFunction(() => window.__game.audio.master);
    const first = await read();
    assert.deepEqual([first.muted, first.gain, first.sign, first.entry, first.setting], [false, 1, false, 'true', 'on']);
    await page.keyboard.press('KeyB');
    await page.waitForFunction(() => window.__game.audio.master.gain.value < 0.001);
    const off = await read();
    assert.deepEqual([off.muted, off.sign, off.entry, off.setting, off.volume, off.radio], [true, true, 'false', 'off', first.volume, first.radio]);
    await shot('muted');
    await page.reload();
    await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
    assert.ok((await read()).muted, 'kept');
    await page.click('#open-settings');
    await page.locator('input[name="sound"][value="on"]').evaluate((e) => e.click());
    assert.deepEqual([(await read()).muted, (await read()).sign], [false, false]);
    await page.click('#settings .back');
    await page.click('#play');
    await page.waitForFunction(() => window.__game.controls.enabled);
    await page.keyboard.press('Escape');
    await page.click('#pause-sound');
    assert.ok((await read()).muted);
    await page.keyboard.press('KeyB');
    await images();
    assert.equal((await read()).entry, 'true');
    await end();
  },

  async photo() {
    const { page, images, read, shot, end } = await road();
    await page.keyboard.press('KeyV');
    await images(20);
    const before = await read();
    assert.ok(before.inside);
    await page.keyboard.press('KeyP');
    await images(12);
    let now = await read();
    assert.ok(now.photo && now.frozen && !now.inside && now.reduced === 0);
    assert.ok(await hidden(page, 'speedometer') && await hidden(page, 'map'));
    await page.waitForTimeout(1200);
    assert.ok(await seen(page), 'the picture stays');
    await shot('photo');
    // Far and low: held back on both sides.
    await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyS');
    await page.waitForTimeout(3500);
    await page.keyboard.up('KeyS'); await page.keyboard.down('KeyQ');
    await page.waitForTimeout(2500);
    await page.keyboard.up('KeyQ'); await page.keyboard.up('ShiftLeft');
    await images();
    const far = await page.evaluate(() => { const { camera: { position: p }, vehicle: { body: { position: v } }, terrain } = window.__game; return { away: p.distanceTo(v), over: p.y - terrain.height(p.x, p.z) }; });
    assert.ok(far.away > 25 && far.away < 62 && far.over > 0.39, JSON.stringify(far));
    await page.click('#photo-reset');
    // The mouse turns, the wheel zooms.
    await page.mouse.move(300, 300); await page.mouse.down(); await page.mouse.move(360, 320, { steps: 4 }); await page.mouse.up();
    await page.mouse.wheel(0, -300);
    await images(12);
    const turned = await read();
    assert.ok(turned.fov < 55 && turned.turn.some((v, k) => !near(v, now.turn[k], 0.01)));

    const slide = (id, value) => page.locator(`#photo-${id}`).evaluate((e, v) => { e.valueAsNumber = v; e.dispatchEvent(new Event('input')); }, value);
    const sizes = [];
    for (const [name, hour] of [['day', 11], ['dusk', 18.6], ['night', 23]]) {
      await page.click('#photo-reset');
      await slide('hour', hour);
      await images(40);
      assert.ok(near((await read()).hour, hour, 0.01));
      const download = page.waitForEvent('download');
      if (name === 'day') await page.keyboard.press('Enter'); else await page.click('#photo-take');
      const file = await download;
      assert.match(file.suggestedFilename(), /^jpl-[a-z0-9-]+-\d{4}-\d\d-\d\d-\d{6}\.png$/);
      const path = `${shots ?? '/tmp'}/kept-${name}.png`;
      await file.saveAs(path);
      const { width, height } = await sharp(path).metadata(), { channels } = await sharp(path).stats();
      const light = channels.slice(0, 3).reduce((sum, c) => sum + c.mean, 0) / 3, spread = Math.max(...channels.slice(0, 3).map((c) => c.stdev));
      sizes.push(`${name} ${width}×${height}, light ${light.toFixed(0)}`);
      assert.ok(width >= 2559 && Math.abs(width / height - 16 / 9) < 0.01 && light > 4 && spread > 4, sizes.at(-1));
      assert.equal(channels[3]?.min ?? 255, 255, 'nothing see-through');
      await shot(`photo-${name}`);
    }
    console.log('   ', sizes.join(' · '));
    await page.keyboard.press('KeyH');
    assert.ok(!(await page.isVisible('#photo-panel')));
    await page.mouse.click(400, 300);
    assert.ok(await page.isVisible('#photo-panel'));
    await page.setViewportSize({ width: 960, height: 540 });
    await images(20);
    assert.ok(await seen(page));
    await shot('photo-540');
    await page.setViewportSize({ width: 1280, height: 720 });
    await images(6);

    await page.keyboard.press('Escape');
    now = await read();
    assert.ok(!now.photo && !now.paused && !now.frozen && now.inside, 'straight back to the road');
    assert.ok(near(now.hour, before.hour, 0.05) && near(now.fov, before.fov, 1) && near(now.ratio, before.ratio) && now.reduced === before.reduced, JSON.stringify([before, now]));
    await end();
  },

  async pad() {
    const { page, images, press, read, shot, end } = await road();
    await page.evaluate(() => { window.withPad = true; });
    const [A, B, X, Y, MENU, DOWN, RIGHT] = [0, 1, 2, 3, 9, 13, 15];
    await press(MENU);
    assert.ok((await read()).paused);
    await press(DOWN);
    await press(A);
    let now = await read();
    assert.ok(now.photo && now.paused);
    await page.evaluate(() => { window.pad.axes[2] = 0.8; window.pad.axes[1] = 0.8; });
    await images(20);
    await page.evaluate(() => { window.pad.axes[2] = window.pad.axes[1] = 0; });
    await images(12);
    const moved = await read();
    assert.ok(moved.camera.some((v, k) => !near(v, now.camera[k], 0.05)) && moved.turn.some((v, k) => !near(v, now.turn[k], 0.01)));
    await press(X);
    await images(6);
    assert.ok((await read()).camera.every((v, k) => near(v, now.camera[k], 0.01)), 'as it was at first');
    await press(DOWN);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'photo-hour');
    await page.evaluate((n) => { window.pad.buttons[n].value = 1; }, RIGHT);
    await images(30);
    await page.evaluate((n) => { window.pad.buttons[n].value = 0; }, RIGHT);
    await images(12);
    assert.ok((await read()).hour > now.hour + 0.2);
    await shot('photo-pad');
    await press(Y);
    assert.ok(!(await page.isVisible('#photo-panel')));
    await press(Y);
    const download = page.waitForEvent('download');
    await press(A);
    await download;
    await press(B);
    now = await read();
    assert.deepEqual([now.photo, now.paused, now.inside], [false, true, false], 'B leaves the photo, not the pause, and does not change the view');
    await press(B);
    now = await read();
    assert.deepEqual([now.paused, now.inside], [false, false]);
    await end();
  },

  async touch() {
    for (const [name, viewport] of [['wide', { width: 844, height: 390 }], ['upright', { width: 390, height: 844 }]]) {
      const { page, images, read, shot, end } = await road({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      const fits = (selector) => page.$$eval(selector, (all) => all.filter((e) => e.offsetParent).every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
      await page.tap('#touch-pause');
      await images();
      await shot(`touch-pause-${name}`);
      assert.ok((await read()).paused && await fits('#pause button'), `${name}: every entry on the screen`);
      await page.tap('#pause-view');
      await images();
      assert.ok((await read()).inside);
      await page.tap('#pause-view');
      await page.tap('#pause-settings');
      await images();
      await shot(`touch-settings-${name}`);
      await page.tap('#settings .back');
      await page.tap('#pause-photo');
      await images(12);
      await shot(`touch-photo-${name}`);
      assert.ok(await fits('#photo-panel button, #photo-panel input'), `${name}: every setting on the screen`);
      const before = await read(), touch = await page.context().newCDPSession(page);
      const send = (type, points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
      const [x, y] = [viewport.width * 0.25, viewport.height * 0.3];
      await send('touchStart', [[x, y]]); await send('touchMove', [[x + 40, y + 10]]); await send('touchEnd', []);
      await images(6);
      const looked = await read();
      assert.ok(looked.turn.some((v, k) => !near(v, before.turn[k], 0.01)) && looked.camera.every((v, k) => near(v, before.camera[k])));
      await send('touchStart', [[x, y], [x + 60, y]]); await send('touchMove', [[x + 40, y + 20], [x + 100, y + 20]]); await send('touchEnd', []);
      await images(6);
      assert.ok((await read()).camera.some((v, k) => !near(v, before.camera[k], 0.05)), 'two fingers carry it');
      await page.tap('#photo-close');
      await page.tap('#pause-reset');
      await images();
      assert.ok(!(await read()).paused);
      await end();
    }
  },
};

let failed = 0;
try {
  for (const [name, check] of Object.entries(checks)) {
    if (asked.length && !asked.includes(name)) continue;
    const start = performance.now();
    try { await check(); console.log('ok  ', name, `${((performance.now() - start) / 1000).toFixed(0)} s`); }
    catch (error) { failed++; console.log('FAIL', name, error.stack ?? error); }
  }
} finally { await browser.close(); }
process.exitCode = failed ? 1 : 0;
