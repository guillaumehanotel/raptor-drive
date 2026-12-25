// The fire button under real fingers: only on foot, one tap one shot, held it goes on, with two more thumbs, and nothing stays pressed when the phone takes the touch away. Start Vite first.
// node tools/check-revolver-touch.mjs — SIZE=390x844 another screen, OUT=folder keeps pictures.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';
import { range } from './range.mjs';

const { OUT, SIZE = '844x390' } = process.env, [width, height] = SIZE.split('x').map(Number);
const browser = await launchOnCard();
let page;
try {
  const { page: opened, context, errors } = await range(browser, { viewport: { width, height }, touch: true, live: true });
  page = opened;
  const cdp = await context.newCDPSession(page), fingers = new Map(), wait = (ms) => page.waitForTimeout(ms);
  const points = () => [...fingers].map(([id, [x, y]]) => ({ id, x, y }));
  const down = (id, at) => { fingers.set(id, at); return cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points() }); };
  const slide = async (id, to, steps = 6) => { const from = fingers.get(id); for (let i = 1; i <= steps; i++) { fingers.set(id, from.map((v, k) => v + ((to[k] - v) * i) / steps)); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points() }); } };
  const up = (id) => { const [x, y] = fingers.get(id); fingers.delete(id); return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] }); };
  const cancel = () => { fingers.clear(); return cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); };
  const middle = async (selector) => { const b = await page.locator(selector).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const gun = () => page.evaluate(() => gun()), shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}-${SIZE}.png` }); };
  const ok = (what) => console.log('ok    ', SIZE, what);
  const place = (code) => page.evaluate(([c]) => { clean(); (0, eval)(c); }, [code]);

  const fire = await middle('#touch-fire'), stick = await middle('#touch-stick');
  await place('foe(0, 9)');
  await wait(200);
  await down(1, fire); await wait(30); await up(1); await wait(700);
  let now = await gun();
  assert.equal(now.shots, 1, 'one tap, one shot'); assert.equal(now.victims, 1);
  ok('one tap: the gun is out and somebody falls');
  const wrong = await page.evaluate(() => {
    const ids = ['touch-stick', 'touch-jump', 'touch-ability', 'touch-fire', 'touch-door', 'touch-horn', 'minimap', 'prompt', 'cylinder', 'kills', 'touch-actions'], found = [];
    const boxes = ids.map((id) => document.getElementById(id)).filter((e) => e?.checkVisibility()).map((e) => ({ id: e.id, r: e.getBoundingClientRect() }));
    if (!boxes.some((b) => b.id === 'touch-fire')) found.push('no fire button');
    for (const [i, a] of boxes.entries()) {
      if (a.r.left < 0 || a.r.top < 0 || a.r.right > innerWidth || a.r.bottom > innerHeight) found.push(`${a.id} outside`);
      if (a.id.startsWith('touch') && Math.min(a.r.width, a.r.height) < 40) found.push(`${a.id} too small: ${a.r.width}×${a.r.height}`);
      for (const b of boxes.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) found.push(`${a.id} over ${b.id}`);
    }
    return found;
  });
  assert.deepEqual(wrong, []);
  if (OUT) console.log(await page.evaluate(() => Object.fromEntries(['playing', 'kills', 'minimap', 'touch-fire'].map((id) => { const { left, top, right, bottom } = document.getElementById(id).getBoundingClientRect(); return [id, [left, top, right, bottom].map(Math.round).join(' ')]; }))));
  await shot('revolver-touch-0');
  ok('the button is there, over nothing');

  // Left thumb on the stick, one finger on the view, one on fire.
  await place('for (let i = 0; i < 6; i++) foe((i - 2.5) * 2, 11);');
  await wait(150);
  await down(1, stick); await slide(1, [stick[0] + 30, stick[1]]);
  await down(2, fire); await wait(330);
  const before = await page.evaluate(() => __game.hero.camera.yaw);
  await down(3, [width * 0.5, height * 0.42]); await slide(3, [width * 0.5 - 60, height * 0.42], 8);
  await shot('revolver-touch-1');
  await wait(650);
  now = await gun();
  const turned = await page.evaluate(() => __game.hero.camera.yaw) - before;
  assert.ok(now.shots >= 5, `held, it goes on: ${now.shots}`); assert.ok(now.speed > 1, `and he walks: ${now.speed}`); assert.ok(Math.abs(turned) > 0.1, `and the view turns: ${turned}`);
  ok(`three fingers: ${now.shots} shots, ${now.victims} down, walking at ${now.speed.toFixed(1)} m/s`);
  await up(3); await up(1); await up(2);

  // The phone takes the finger away: a call, a notification.
  await place('');
  await wait(150);
  await down(1, fire); await wait(420);
  await cancel(); await wait(250);
  const held = await gun(); await wait(700); now = await gun();
  assert.ok(held.shots > 0); assert.equal(now.shots, held.shots, 'nothing fires on its own');
  ok('pointercancel lets go');

  // The thumb that slides off the button to turn the view goes on firing, or stops: it never stays stuck.
  await place('');
  await wait(150);
  await down(1, fire); await wait(200); await slide(1, [width * 0.5, height * 0.4], 5); await up(1); await wait(300);
  const off = (await gun()).shots; await wait(600);
  assert.equal((await gun()).shots, off, 'lifted elsewhere, it still lets go');
  ok('lifted beside the button, it lets go');

  await wait(500);
  if (width === 844) {
    await page.evaluate(() => { const { hero, vehicle, terrain } = window.__game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + 1, x = t.x + Math.cos(h) * w, z = t.z - Math.sin(h) * w; hero.character.place(new hero.position.constructor(x, terrain.height(x, z) + 0.05, z)); });
    await wait(600);
    await page.locator('#touch-door').tap();
    await page.waitForFunction(() => window.__game.hero.state === 'driving');
    await wait(400);
    assert.ok(!(await page.locator('#touch-fire').isVisible()), 'no fire button at the wheel');
    ok('gone at the wheel');
  }
  assert.deepEqual(errors, []);
} catch (e) { await page?.screenshot({ path: `${OUT ?? '/tmp'}/failed-revolver-touch-${SIZE}.png` }).catch(() => {}); throw e; } finally { await browser.close(); }
