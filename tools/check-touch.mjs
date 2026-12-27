// The on-screen controls, with real fingers on an emulated tablet: steering, pedals, view, buttons, map, help.
// node tools/check-touch.mjs [address] — OUT=folder keeps pictures, CARD=1 draws them on the graphics card.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { launchOnCard } from './gpu.mjs';

const { OUT, CARD, SIZES = '1180x820 1024x600 820x1180 844x390 780x360 698x267 360x780 360x635' } = process.env;
let address = process.argv.find((arg) => arg.startsWith('http')), server;
if (!address) {
  server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  await server.listen();
  address = server.resolvedUrls.local[0];
}
const browser = CARD ? await launchOnCard() : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  const fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
  const down = (id, at) => { fingers.set(id, at); return send('touchStart'); };
  const slide = async (id, to, steps = 6) => {
    const from = fingers.get(id);
    for (let i = 1; i <= steps; i++) { fingers.set(id, from.map((v, k) => v + ((to[k] - v) * i) / steps)); await send('touchMove'); }
  };
  const up = (id) => { // the finger named is the one lifted
    const [x, y] = fingers.get(id);
    fingers.delete(id);
    return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] });
  };
  const middle = async (selector) => { const b = await page.locator(selector).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const tap = async (selector) => { await down(9, await middle(selector)); await up(9); };
  // The keys are read once per image.
  const drive = async () => { await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); return page.evaluate(() => ({ ...window.__game.controls.drive })); };
  const shoot = async (name) => { if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${name}.png` }); } };
  const ok = (what) => console.log('ok    ', what);

  await page.goto(`${address}?seed=42&hour=12${CARD ? '' : '&render=no-shadows,no-aa'}`);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  assert.ok(await page.evaluate(() => document.body.classList.contains('touch')), 'a tablet gets its controls without a setting');
  await shoot('menu');
  // The title screen: everything within reach, no word over another. The strip of vehicles goes on beyond the side.
  for (const size of SIZES.split(' ')) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const wrong = await page.evaluate(() => {
      const boxes = ['logo', 'play', 'open-help', 'open-settings', 'open-credits', 'garage', 'menu-region', 'menu-hour'].map((id) => document.getElementById(id)).filter((e) => e.checkVisibility())
        .map((e) => { const range = document.createRange(); range.selectNodeContents(e); const r = (/^menu-|^open-/.test(e.id) ? range : e).getBoundingClientRect(); return { name: e.id, l: r.left, t: r.top, r: r.right, b: r.bottom }; });
      const count = document.getElementById('car-count').getBoundingClientRect(), found = count.right > innerWidth ? ['car-count outside'] : [];
      for (const [i, a] of boxes.entries()) {
        if (a.l < 0 || a.t < 0 || a.r > innerWidth + 1 || a.b > innerHeight + 1) found.push(`${a.name} outside`);
        for (const b of boxes.slice(i + 1)) if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) found.push(`${a.name} over ${b.name}`);
      }
      return found;
    });
    await shoot(`menu-${size}`);
    assert.deepEqual(wrong, [], `menu ${size}`);
  }
  await page.setViewportSize({ width: 1180, height: 820 });
  ok('title screen, from a tablet to a phone');
  const manifest = await page.evaluate(async () => { const { href } = document.querySelector('link[rel=manifest]'), m = await (await fetch(href)).json(); return { display: m.display, icons: await Promise.all(m.icons.map(async (i) => { const b = await createImageBitmap(await (await fetch(new URL(i.src, href))).blob()); return `${b.width}x${b.height}` === i.sizes; })) }; });
  assert.deepEqual(manifest, { display: 'fullscreen', icons: [true, true, true] });
  ok('installs as a full-screen game');
  await tap('#play');
  await page.waitForFunction(() => window.__game.controls.enabled);
  await page.evaluate(() => document.exitFullscreen?.().catch(() => {}));
  ok('starts with a finger');
  await page.waitForTimeout(1200);
  await shoot('road');

  const gas = await middle('#touch-pedals button:nth-child(4)'), boost = await middle('#touch-pedals button:nth-child(2)');
  const brake = await middle('#touch-pedals button:nth-child(3)'), hand = await middle('#touch-pedals button:nth-child(1)');
  const stick = await middle('#touch-stick');
  await down(1, gas);
  assert.equal((await drive()).throttle, 1);
  await down(2, stick);
  assert.equal((await drive()).steer, 0);
  await slide(2, [stick[0] - 70, stick[1]]);
  let now = await drive();
  assert.ok(now.steer > 0.95 && now.throttle === 1, 'full left while accelerating');
  await slide(2, [stick[0] + 200, stick[1] + 30]);
  assert.ok((await drive()).steer < -0.95, 'full right, even far from the stick');
  assert.deepEqual(await middle('#touch-stick'), stick, 'the stick stays in place');
  await slide(2, [stick[0] + 30, stick[1]]);
  await slide(1, boost);
  now = await drive();
  assert.ok(now.boost && now.throttle === 1, 'boost on top of the throttle');
  await shoot('thumbs');
  await slide(1, hand);
  now = await drive();
  assert.ok(now.handbrake && now.throttle === 1 && !now.boost);
  await slide(1, brake);
  now = await drive();
  assert.ok(now.reverse === 1 && now.throttle === 0 && !now.handbrake);
  ok('two thumbs: steering, throttle, boost, handbrake, brake');

  // A third finger, the two thumbs still down: the browser makes no click out of it.
  await page.waitForFunction(() => !window.__game.menu.departing); // the camera first settles behind the vehicle
  await tap('#touch-pause');
  assert.ok(await page.evaluate(() => window.__game.menu.paused), 'pause with both thumbs busy');
  await up(1); await up(2);
  const inside = await page.evaluate(() => window.__game.follow.inside);
  await shoot('pause');
  await page.tap('#pause-view');
  assert.deepEqual(await page.evaluate(() => [window.__game.follow.inside, window.__game.menu.paused]), [!inside, true]);
  await page.waitForTimeout(500);
  await shoot('cockpit');
  await page.tap('#pause-view');
  assert.equal(await page.evaluate(() => window.__game.follow.inside), inside);
  await page.tap('#continue');
  now = await drive();
  assert.deepEqual([now.throttle, now.reverse, now.steer, now.boost, now.handbrake], [0, 0, 0, false, false].map((v, i) => (i === 2 ? now.steer : v)));
  assert.ok(now.steer === 0);
  ok('buttons with both thumbs busy, nothing stays pressed');

  const view = () => page.evaluate(() => ({ look: { ...window.__game.controls.look }, distance: window.__game.follow.distance }));
  await down(3, [590, 300]);
  await slide(3, [710, 330]);
  await drive();
  const turned = await view();
  assert.ok(turned.look.x > 0.2 && turned.look.y > 0.1);
  await up(3); await drive();
  assert.equal((await view()).look.x, 0);
  await down(3, [540, 300]); await down(4, [640, 300]);
  await slide(4, [740, 300]);
  await up(3); await up(4); await drive();
  assert.ok((await view()).distance < turned.distance * 0.6, 'fingers apart: closer');
  ok('one finger looks around, two zoom');

  await tap('#minimap');
  assert.ok(await page.evaluate(() => window.__game.map.isOpen));
  const scale = await page.evaluate(() => window.__game.map.scale);
  await down(5, [500, 400]); await down(6, [600, 400]);
  await slide(6, [800, 400]);
  assert.ok((await page.evaluate(() => window.__game.map.scale)) < scale * 0.5);
  await up(5); await up(6);
  assert.ok(await page.evaluate(() => window.__game.map.isOpen), 'a pinch is not a teleport');
  await page.waitForFunction(() => window.__game.map.shown.length > 0);
  await page.waitForTimeout(500);
  await shoot('map');
  const site = await page.evaluate(() => {
    const { map } = window.__game, [x, y] = [map.width / 2, map.height / 2];
    return map.shown.map((s) => map.toScreen(s.x, s.z)).filter(([a, b]) => a > 60 && a < map.width - 200 && b > 80 && b < map.height - 160).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0] ?? null;
  });
  if (site) {
    const goal = await page.evaluate(() => window.__game.map.guide.goal?.x);
    await down(5, site); await page.waitForTimeout(700); await up(5);
    const after = await page.evaluate(() => ({ open: window.__game.map.isOpen, goal: window.__game.map.guide.goal?.x }));
    assert.ok(after.open && after.goal !== goal, 'a long press chooses the destination, without leaving');
  } else console.log('no place in sight, long press not checked');
  await tap('#close-map');
  await page.waitForFunction(() => !window.__game.map.isOpen);
  ok('map: opens, zooms, long press, closes');

  if (await page.evaluate(() => !document.getElementById('touch-radio').hidden)) {
    const wheel = () => page.evaluate(() => ({ open: !document.getElementById('radio').hidden, name: document.getElementById('radio-name').textContent }));
    await tap('#touch-radio');
    await page.waitForTimeout(500);
    const before = await wheel();
    assert.ok(before.open, 'the wheel stays open once the finger is lifted');
    await shoot('radio');
    const [x, y] = await page.evaluate(() => { const r = document.querySelector('#stations button:nth-child(9):not(.on), #stations button:nth-child(12)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await down(5, [x, y]); await up(5);
    await page.waitForFunction(() => document.getElementById('radio').hidden);
    assert.notEqual((await wheel()).name, before.name);
    ok('radio: a finger opens the wheel, another touch chooses');
  } else console.log('no station here, radio not checked');

  await tap('#touch-pause');
  await page.tap('#pause-help');
  assert.ok(await page.evaluate(() => window.__game.help.isOpen));
  await shoot('help-drive');
  await tap('#tab-camera'); await shoot('help-camera');
  await tap('#tab-others'); await shoot('help-others');
  await tap('#resume');
  await page.waitForFunction(() => !window.__game.help.isOpen && window.__game.menu.paused);
  await page.tap('#continue');
  ok('help and pause');

  // The device as a steering wheel, by the sensor of the browser.
  await page.evaluate(() => { const radio = document.querySelector('[name=touch-steering][value=tilt]'); radio.checked = true; radio.dispatchEvent(new Event('change')); });
  const turnedBy = await page.evaluate(() => screen.orientation.angle);
  const lean = async (angle) => { await cdp.send('DeviceOrientation.setDeviceOrientationOverride', { alpha: 0, beta: turnedBy === 90 ? angle : 0, gamma: turnedBy === 90 ? 0 : angle }); await page.waitForTimeout(500); return (await drive()).steer; };
  assert.ok([0, 90].includes(turnedBy));
  const [right, level, left] = [await lean(30), await lean(0), await lean(-15)];
  assert.ok(right < -0.9 && Math.abs(level) < 0.05 && left > 0.2 && left < 0.7, `tilt: ${right} ${level} ${left}`);
  assert.ok(!(await page.locator('#touch-stick').isVisible()));
  ok('leaning steers, more or less');
  await page.evaluate(() => { const radio = document.querySelector('[name=touch-steering][value=stick]'); radio.checked = true; radio.dispatchEvent(new Event('change')); });
  assert.equal((await drive()).steer, 0);

  // Every control inside the screen, none over another, wide enough for a finger: as they come, then large and for the left hand.
  const layouts = async (how) => { for (const [size, large] of SIZES.split(' ').flatMap((size) => [[size, false], [size, true]])) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    await page.evaluate((large) => {
      const input = document.getElementById('touch-size'), side = document.querySelector(`[name=touch-pedals][value=${large ? 'left' : 'right'}]`);
      input.valueAsNumber = large ? 120 : 100; input.dispatchEvent(new Event('input'));
      side.checked = true; side.dispatchEvent(new Event('change'));
    }, large);
    await page.waitForTimeout(400);
    const boxes = await page.evaluate(() => [...document.querySelectorAll('#touch button:not([hidden]), #touch-stick, #lesson:not([hidden]), #minimap, #speedometer, #place:not([hidden]), #prompt:not([hidden])')].filter((e) => e.checkVisibility()).map((e) => { const r = e.getBoundingClientRect(); return { name: e.id || e.ariaLabel, l: r.left, t: r.top, r: r.right, b: r.bottom }; }));
    const wrong = [];
    for (const [i, a] of boxes.entries()) {
      if (a.l < 0 || a.t < 0 || a.r > width || a.b > height) wrong.push(`${a.name} outside`);
      if (!['place', 'prompt'].includes(a.name) && Math.min(a.r - a.l, a.b - a.t) < 44) wrong.push(`${a.name} too small`);
      for (const b of boxes.slice(i + 1)) if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) wrong.push(`${a.name} over ${b.name}`);
    }
    await shoot(`size${how}-${size}${large ? '-large' : ''}`);
    assert.deepEqual(wrong, [], `${size}${how}${large ? ' large' : ''}`);
    if (large) ok(`layout ${size}${how}`);
  } };
  await layouts('');
  // The same with Pete on foot, beside his vehicle, and nobody to knock him over.
  await page.evaluate(() => { const { zombies } = window.__game; zombies.clear(); zombies.enabled = false; });
  await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3);
  await tap('#touch-door');
  await page.waitForFunction(() => window.__game.hero.state === 'walking' && !document.querySelector('#prompt').hidden);
  await layouts('-foot');

  await page.setViewportSize({ width: 1180, height: 820 });
  await page.keyboard.press('KeyC');
  assert.ok(await page.evaluate(() => !document.body.classList.contains('touch') && !document.getElementById('touch').checkVisibility()));
  await down(7, [590, 300]); await up(7);
  assert.ok(await page.evaluate(() => document.getElementById('touch').checkVisibility()));
  ok('a keyboard hides the controls, a finger brings them back');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
process.exit(process.exitCode ?? 0);
