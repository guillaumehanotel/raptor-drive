// Pete on foot with real fingers, three at once: out, stick, camera, sprint, jump, ball, back in. Start Vite first.
// node tools/check-foot-touch.mjs — OUT=folder keeps pictures, SIZE=844x390 another screen.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';

const { OUT, SIZE = '844x390' } = process.env, [width, height] = SIZE.split('x').map(Number);
const address = process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
const browser = await launchOnCard();
try {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await context.newCDPSession(page), fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
  const down = (id, at) => { fingers.set(id, at); return send('touchStart'); };
  const slide = async (id, to, steps = 6) => {
    const from = fingers.get(id);
    for (let i = 1; i <= steps; i++) { fingers.set(id, from.map((v, k) => v + ((to[k] - v) * i) / steps)); await send('touchMove'); }
  };
  const up = (id) => { const [x, y] = fingers.get(id); fingers.delete(id); return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] }); };
  const middle = async (selector) => { const b = await page.locator(selector).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const tap = async (selector) => { await down(9, await middle(selector)); await page.waitForTimeout(70); await up(9); };
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}-${SIZE}.png` }); };
  const is = (name) => page.waitForFunction((s) => window.__game.hero.state === s, name, { timeout: 8000 });
  const read = () => page.evaluate(() => { const { hero } = window.__game, p = hero.position; return { x: p.x, z: p.z, view: hero.view, state: hero.state, grounded: hero.character.grounded, speed: Math.hypot(hero.velocity.x, hero.velocity.z) }; });
  const seen = (selector) => page.locator(selector).isVisible();
  const ok = (what) => console.log('ok    ', what);

  await page.goto(`${address}?seed=123&hour=12`);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  await tap('#play');
  await page.waitForFunction(() => window.__game.controls.enabled);
  await page.evaluate(() => document.exitFullscreen?.().catch(() => {}));
  await wait(1500);
  assert.ok(await seen('#touch-door'), 'the door button while stopped');
  await shot('touch-0-road');
  await tap('#touch-door'); await is('walking'); await wait(700);
  assert.ok(!(await seen('#touch-pedals')) && await seen('#touch-jump') && await seen('#touch-ability') && await seen('#touch-stick'));
  await shot('touch-1-foot');
  // Nothing over anything, nothing outside, big enough for a thumb.
  const wrong = await page.evaluate(() => {
    const boxes = ['touch-stick', 'touch-jump', 'touch-ability', 'touch-fire', 'touch-door', 'touch-horn', 'touch-pause', 'minimap', 'prompt'].map((id) => document.getElementById(id)).filter((e) => e?.checkVisibility()).map((e) => ({ id: e.id, r: e.getBoundingClientRect() })), found = [];
    for (const [i, a] of boxes.entries()) {
      if (a.r.left < 0 || a.r.top < 0 || a.r.right > innerWidth || a.r.bottom > innerHeight) found.push(`${a.id} outside`);
      if (a.id.startsWith('touch') && Math.min(a.r.width, a.r.height) < 40) found.push(`${a.id} too small: ${a.r.width}×${a.r.height}`);
      for (const b of boxes.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) found.push(`${a.id} over ${b.id}`);
    }
    return found;
  });
  assert.deepEqual(wrong, []);
  ok('gets out, the pedals leave, the buttons fit');

  const stick = await middle('#touch-stick');
  let from = await read();
  await down(1, stick); await slide(1, [stick[0], stick[1] - 30]); await wait(1200);
  let now = await read();
  assert.ok(Math.hypot(now.x - from.x, now.z - from.z) > 1.5, 'the left thumb walks');
  // The right thumb looks around meanwhile.
  await down(2, [width * 0.55, height * 0.45]); await slide(2, [width * 0.55 + 110, height * 0.45], 10); await wait(150);
  const turned = await read();
  assert.ok(Math.atan2(Math.sin(turned.view - now.view), Math.cos(turned.view - now.view)) < -0.2, 'the right thumb turns the view');
  assert.ok(turned.speed > 1, 'still walking');
  // And a third finger jumps.
  const jump = await middle('#touch-jump');
  await down(3, jump);
  await page.waitForFunction(() => !window.__game.hero.character.grounded && window.__game.hero.velocity.y > 0, null, { timeout: 2000 }); // a third finger jumps
  await shot('touch-2-three');
  await up(3); await up(2); await wait(900);
  await slide(1, [stick[0], stick[1] - 120]); await wait(1300);
  assert.ok((await read()).speed > 4.5, `stick pushed past its rim: sprint, ${(await read()).speed}`);
  await tap('#touch-ability'); await is('ball'); await wait(300); await tap('#touch-ability'); await is('walking');
  await up(1); await wait(900);
  assert.ok((await read()).speed < 0.3, 'nothing stays pressed');
  ok('walks, looks, jumps, sprints and rolls');

  await page.evaluate(() => { const { hero, vehicle, terrain } = window.__game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + 1, x = t.x + Math.cos(h) * w, z = t.z - Math.sin(h) * w; hero.character.place(new hero.position.constructor(x, terrain.height(x, z) + 0.05, z)); });
  await wait(500);
  await tap('#touch-door'); await is('driving'); await wait(400);
  assert.ok(await seen('#touch-pedals') && !(await seen('#touch-jump')));
  const gas = await middle('#touch-pedals button:nth-child(4)');
  await down(1, gas); await wait(1500); await up(1);
  assert.ok(await page.evaluate(() => window.__game.vehicle.speed) > 2, 'and drives');
  await shot('touch-3-driving');
  assert.deepEqual(errors, []);
  ok('gets back in and drives');
} catch (e) { await browser.contexts()[0]?.pages()[0]?.screenshot({ path: `${OUT ?? '.'}/failed-touch-${SIZE}.png` }).catch(() => {}); throw e; } finally { await browser.close(); }
