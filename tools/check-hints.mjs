// The suggested commands, in the actual game, with the keyboard, a simulated gamepad and a finger. Start Vite first.
// node tools/check-hints.mjs [part…] — OUT=folder keeps pictures, SIZE=1366x768 changes the screen, HOUR=12 the light.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';

const { OUT, SIZE = '1920x1080', HOUR = '12' } = process.env, asked = process.argv.slice(2).filter((arg) => !arg.startsWith('http'));
const address = process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/', [width, height] = SIZE.split('x').map(Number);
const browser = await launchOnCard();
let failed = 0;

/** A fresh player on the road, the first lessons behind him. */
async function road({ touch = false, viewport = { width, height }, hour = HOUR, stored = null, query = '' } = {}) {
  const context = await browser.newContext(touch ? { viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => { errors.push(e.message); console.error('  page:', e.stack?.split('\n').slice(0, 4).join('\n  ') ?? e.message); });
  await page.addInitScript((value) => {
    localStorage.setItem('raptor-drive:tutorial', 'done');
    if (value && !localStorage.getItem('raptor-drive:hints')) localStorage.setItem('raptor-drive:hints', value);
    // A gamepad of the standard layout, plugged in when asked.
    const pad = { connected: true, mapping: 'standard', id: 'test', index: 0, timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    window.hold = (i, value) => { pad.buttons[i] = { pressed: value > 0.5, touched: value > 0, value }; pad.timestamp++; };
    navigator.getGamepads = () => (window.withPad ? [pad] : []);
  }, stored && JSON.stringify(stored));
  await page.goto(`${address}?seed=123&hour=${hour}${query}`);
  await page.waitForFunction(() => window.__game?.menu.canChoose && window.__game.zombies.loaded, null, { timeout: 90000 });
  await page.evaluate(() => { window.__game.zombies.spawnIn = 1e9; });
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('hints')).visibility), 'hidden', 'not over the menu');
  if (touch) await page.touchscreen.tap(...await page.locator('#play').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])); else await page.click('#play');
  const until = (test, arg, timeout = 15000) => page.waitForFunction(test, arg, { timeout, polling: 'raf' }), wait = (ms) => page.waitForTimeout(ms);
  await until(() => window.__game.controls.enabled);
  await until(() => Math.abs(window.__game.vehicle.speed) < 0.3 && !window.__game.vehicle.airborne);
  await wait(900);
  /** What is written on the screen, from top to bottom. */
  const read = () => page.evaluate(() => {
    const shown = [...document.querySelectorAll('.hint-line.on')].map((e) => {
      const { top, left, right, height } = e.getBoundingClientRect(), key = e.querySelector('kbd');
      return { top, left, right, height, key: key.classList.contains('mouse') ? 'mouse' : key.textContent, label: e.querySelector('.hint-label').textContent, hold: !e.querySelector('small').hidden, classes: e.className, fill: Number(key.style.getPropertyValue('--fill') || 0), box: { ...key.getBoundingClientRect().toJSON() }, opacity: Number(getComputedStyle(e).opacity) };
    }).sort((a, b) => a.top - b.top);
    const { hero, vehicle, hints } = window.__game, prompt = document.getElementById('prompt'), all = document.getElementById('hints');
    return { rows: shown, text: shown.map((r) => `${r.key} ${r.label}${r.hold ? ' …' : ''}`), state: hero.state, speed: vehicle.speed, visible: getComputedStyle(all).display !== 'none' && getComputedStyle(all).opacity !== '0' && [all, ...all.querySelectorAll('.hint-line.on')].some((e) => getComputedStyle(e).visibility === 'visible'), done: hints.done,
      help: { ...document.getElementById('help-button').getBoundingClientRect().toJSON() }, prompt: prompt.hidden ? '' : `${prompt.classList.contains('said') ? '' : prompt.querySelector('kbd').textContent + ' '}${document.getElementById('prompt-label').textContent}`, banner: !document.getElementById('rescue').hidden, pad: document.body.classList.contains('pad') };
  });
  const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
  const is = (state, timeout) => until((s) => window.__game.hero.state === s, state, timeout);
  const lists = async (expected, message = '') => { // once it has settled
    const start = Date.now();
    let now;
    do { now = await read(); if (JSON.stringify(now.text) === JSON.stringify(expected)) return now; await wait(50); } while (Date.now() - start < 6000);
    assert.deepEqual(now.text, expected, message);
  };
  /** Away from everything, on flat sand. */
  const sand = () => page.evaluate(() => {
    const { hero, terrain } = window.__game, V = hero.position.constructor, from = hero.position.clone();
    let best = null;
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
      const x = from.x + 11 * i, z = from.z + 11 * j, s = terrain.surface(x, z, terrain.height(x, z));
      const lean = Math.max(...[[2, 0], [-2, 0], [0, 2], [0, -2], [8, 0], [0, 8], [-8, 0], [0, -8]].map(([a, b]) => Math.abs(terrain.height(x + a, z + b) - terrain.height(x, z)) / Math.hypot(a, b))), hard = Math.max(s.rock, s.salt, s.asphalt, 0.5 * s.gravel);
      if (Math.hypot(i, j) > 8 && (!best || lean + 3 * hard < best.score)) best = { x, z, score: lean + 3 * hard };
    }
    hero.character.place(new V(best.x, terrain.height(best.x, best.z) + 0.05, best.z));
    return best.score;
  });
  const beside = (far = 2.2) => page.evaluate((d) => {
    const { hero, vehicle, terrain } = window.__game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + d - 1, x = t.x + Math.cos(h) * w, z = t.z - Math.sin(h) * w;
    hero.character.place(new hero.position.constructor(x, terrain.height(x, z) + 0.05, z));
  }, far);
  /** High over the desert, falling. */
  const drop = (up, speed = 0, down = 0) => page.evaluate(([y, v, d]) => {
    const { hero, terrain } = window.__game, V = hero.position.constructor, { at } = hero.character;
    hero.character.enable(new V(at.x, terrain.height(at.x, at.z) + y, at.z), new V(v, -d, 0)); hero.state = 'thrown'; hero.aloft = 0.3; hero.pause = 0;
  }, [up, speed, down]);
  return { page, context, errors, until, wait, read, shot, is, lists, sand, beside, drop, key: page.keyboard, close: async () => { assert.deepEqual(errors, []); await context.close(); } };
}

const PARKED = ['X Descendre', 'E Radio', 'V Changer de vue', 'M Carte'], DRIVING = ['X S’éjecter …', 'Maj Boost', 'Espace Frein à main', 'E Choisir la radio …'];
const WALKING = ['mouse Tirer', 'Ctrl Se mettre en boule', 'Espace Sauter'], STILL = ['mouse Tirer', 'Ctrl Prendre racine', 'Espace Sauter'];
/** Without a radio on this machine, its lines are not there. */
const heard = async (g, list) => ((await g.page.evaluate(() => !!window.__game.radio)) ? list : list.filter((line) => !/radio/i.test(line)));

const parts = {
  async drive() {
    const g = await road(), { page, key } = g;
    const parked = await g.lists(await heard(g, PARKED)); await g.shot('01-parked');
    // In its corner, aligned, of the right size.
    const first = parked.rows[0], scale = Math.min(22, Math.max(15, 0.0148 * height));
    assert.ok(Math.abs(first.left - 24) < 1, `left ${first.left}`);
    assert.ok(parked.rows.every((r) => Math.abs(r.box.height - 1.47 * scale) < 1), 'height of the keys');
    assert.ok(parked.rows.every((r) => r.right <= 24 + 16 * scale));
    assert.ok(height - parked.help.bottom >= 14 && parked.help.height >= 32 && parked.help.width >= 120, JSON.stringify(parked.help));
    // Every key answers.
    for (const [code, label] of [['KeyV', 'Changer de vue'], ['KeyV', 'Changer de vue']]) {
      await key.down(code); await g.wait(60);
      assert.match((await g.read()).rows.find((r) => r.label === label).classes, /\blit\b/); await g.shot('02-pressed');
      await key.up(code); // the first look inside the cabin can hold one picture for more than half a second
      await g.until(() => !document.querySelector('.hint-line.lit'), null, 5000);
    }
    // The map and the help cover it.
    await key.press('KeyM'); await g.wait(300); assert.equal((await g.read()).visible, false, 'under the map'); await key.press('KeyM'); await g.wait(200);
    await page.click('#help-button'); await g.wait(200); assert.ok(await page.evaluate(() => window.__game.help.isOpen)); assert.equal((await g.read()).visible, false, 'under the help'); await key.press('KeyH'); await g.wait(200);
    assert.ok((await g.read()).visible);
    // The button keeps the focus of the click: the handbrake must not open the help again.
    await key.press('Space'); await g.wait(200); assert.ok(!(await page.evaluate(() => window.__game.help.isOpen)), 'the space bar is the handbrake');

    await key.down('ArrowUp');
    await g.until(() => window.__game.vehicle.speed > 8);
    await g.lists(await heard(g, DRIVING));
    await key.down('ShiftLeft'); await g.wait(500);
    assert.match((await g.read()).rows.find((r) => r.label === 'Boost').classes, /\blit\b/);
    await g.until(() => window.__game.vehicle.speed > 45, null, 30000); await g.shot('03-fast');
    // A tap says what was missing; a hold cancelled leaves nothing.
    await key.press('KeyX', { delay: 60 }); await g.wait(80); assert.match((await g.read()).prompt, /Maintenir pour s’éjecter/);
    assert.equal((await g.read()).state, 'driving');
    await g.wait(1700);
    await key.down('KeyX');
    await g.until(() => window.__game.facts.ejecting > 0.45);
    const half = await g.read(), eject = half.rows.find((r) => r.label === 'S’éjecter');
    assert.ok(half.state === 'driving' && eject.fill > 0.4 && eject.fill < 1, `filled ${eject.fill}`);
    assert.doesNotMatch(eject.classes, /\blit\b/); await key.up('KeyX'); await g.wait(120);
    assert.equal((await g.read()).rows.find((r) => r.label === 'S’éjecter').fill, 0, 'given up');
    assert.equal((await g.read()).state, 'driving');
    // The filling is that of the game: the same share of `EJECT.hold` at every image.
    await page.evaluate(() => { const seen = window.seen = [], from = performance.now(), { hero, controls } = window.__game; const look = () => { const all = [...document.querySelectorAll('.hint-line')].filter((e) => e.querySelector('.hint-label').textContent === 'S’éjecter'), row = all.find((e) => e.classList.contains('on')) ?? all.find((e) => e.classList.contains('lit')); seen.push({ held: controls.door.held, fill: Number(row?.querySelector('kbd').style.getPropertyValue('--fill') || 0), state: hero.state, lit: row?.classList.contains('lit'), on: row?.classList.contains('on') }); if (performance.now() - from < 1500) requestAnimationFrame(look); }; look(); });
    await key.down('KeyX'); await g.is('thrown', 3000); await g.shot('05-ejected'); await g.wait(500);
    const seen = await page.evaluate(() => window.seen), filling = seen.filter((s) => s.state === 'driving' && s.fill > 0);
    assert.ok(filling.length > 3 && filling.every((s) => Math.abs(s.fill - Math.min(1, s.held / 0.4)) < 0.1), JSON.stringify(filling));
    assert.ok(seen.some((s) => s.state === 'thrown' && s.lit), 'it goes lit');
    await key.up('KeyX'); await key.up('ShiftLeft'); await key.up('ArrowUp');
    await g.close();
  },
  async hold() { // a picture of the key half full: the game is stopped there
    const g = await road(), { page, key } = g;
    await key.down('ArrowUp'); await g.until(() => window.__game.vehicle.speed > 25, null, 30000);
    await page.evaluate(() => { const g = window.__game, { frame } = g; g.renderer.setAnimationLoop((now) => { frame(now); if (g.facts.ejecting > 0.45 && g.hero.state === 'driving') g.renderer.setAnimationLoop(null); }); });
    await key.down('KeyX'); await g.until(() => window.__game.facts.ejecting > 0.45); await g.wait(250); await g.shot('04-half');
    await g.close();
  },
  async air() {
    const g = await road(), { page, key } = g;
    await key.press('KeyX'); await g.is('walking'); await g.wait(400);
    // The first time, the poncho is written beside him; and not twice.
    await g.drop(60, 12);
    await g.until(() => !document.getElementById('prompt').hidden && window.__game.facts.falling); await g.wait(250);
    let now = await g.read(); assert.equal(now.prompt, 'Espace Déployer le poncho'); assert.deepEqual(now.text, ['Ctrl Se mettre en boule']); await g.shot('06-first-fall');
    await key.press('Space'); await g.is('gliding');
    now = await g.lists(['Espace Replier le poncho', 'Ctrl Se mettre en boule']); assert.equal(now.prompt, ''); await g.wait(400); await g.shot('07-gliding');
    await key.press('Space'); await g.is('walking'); await g.wait(700); await key.press('Space'); await g.is('gliding'); await key.press('Space'); await g.is('walking');
    await g.drop(60, 12); await g.wait(500);
    now = await g.read(); assert.deepEqual(now.text, ['Espace Déployer le poncho', 'Ctrl Se mettre en boule'], 'known: in the list'); assert.equal(now.prompt, ''); await g.shot('08-fall');
    // The bounce, announced in time, and at the right moment.
    for (const up of [18, 40, 9]) {
      await g.until(() => ['walking', 'ball'].includes(window.__game.hero.state) && (window.__game.hero.character.grounded || window.__game.hero.state === 'ball'), null, 20000);
      if ((await g.read()).state === 'ball') { await g.wait(1200); if ((await g.read()).state === 'ball') await key.press('ControlLeft'); await g.is('walking'); }
      await g.wait(500);
      await page.evaluate(() => {
        const g = window.__game, { hero, hints, facts } = g; window.bounced = null; window.told = null; const from = hero.effects.bounce.bind(hero.effects);
        hero.effects.bounce = (at, fall, perfect) => { window.bounced ??= perfect; return from(at, fall, perfect); };
        const watch = () => {
          const id = hints.invitation?.id === 'bounce' ? 'beside' : hints.rows.slice(0, hints.count).some((r) => r.id === 'bounce') ? 'list' : null;
          if (id) window.told ??= { id, at: performance.now(), impact: facts.impact };
          if (facts.impact < facts.window && facts.falling) { window.told && (window.told.time = performance.now() - window.told.at); document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'ControlLeft', key: 'Control', bubbles: true })); document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'ControlLeft', key: 'Control', bubbles: true })); return; }
          requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
      });
      await g.drop(up, 6);
      await g.until(() => window.told, null, 20000); if (up === 18) await g.shot('09-bounce-first'); if (up === 40) await g.shot('10-bounce');
      await g.until(() => window.bounced !== null, null, 20000);
      const told = await page.evaluate(() => ({ ...window.told, bounced: window.bounced }));
      console.log(`   dropped from ${up} m: told ${(told.time ?? 0).toFixed(0)} ms before the press (${told.id}), bounce ${told.bounced}`);
      assert.ok(told.bounced, 'pressed when the key lights up, he bounces'); assert.ok(told.time > 450, `in time: ${told.time}`);
    }
    await g.close();
  },
  async foot() {
    const g = await road({ stored: { done: { whistle: 2 } } }), { page, key } = g;
    await key.press('KeyX'); await g.wait(60); await g.shot('11-exit'); await g.is('walking');
    const enter = `X ${await page.evaluate(() => window.__game.facts.enter)}`; await g.wait(700);
    let now = await g.read(); assert.ok([STILL, WALKING].some((list) => list.join() === now.text.join()), now.text.join());
    assert.equal(now.prompt, enter); await g.shot('12-beside');
    await g.wait(4200); now = await g.read(); assert.equal(now.prompt, ''); assert.equal(now.text[0], enter); assert.equal(now.text.length, 4); await g.shot('13-beside-later');
    await g.sand(); await g.wait(1200);
    now = await g.read(); assert.match(now.text.join(), /Prendre racine/); const whistles = now.text[0] === 'G Siffler le véhicule'; assert.ok(whistles, now.text.join()); await g.shot('14-still');
    await key.down('ArrowUp'); await g.wait(500); now = await g.read(); assert.match(now.text.join(), /Ctrl Se mettre en boule/); await g.shot('15-walking');
    // Walking is no news: the list draws back, and stays so.
    await g.wait(6500); now = await g.read(); const calm = now.rows.filter((r) => /calm/.test(r.classes)); assert.ok(calm.length >= 3, now.rows.map((r) => r.classes).join()); await g.shot('16-calm');
    await key.up('ArrowUp'); await g.wait(500); await key.down('ArrowLeft'); await g.wait(300); await key.up('ArrowLeft'); assert.ok((await g.read()).rows.filter((r) => /calm/.test(r.classes)).length >= 2);
    // A small jump is not a fall.
    await key.down('Space'); await g.wait(250); assert.match((await g.read()).text.join(), /Espace Sauter/); await key.up('Space'); await g.wait(900);
    await g.sand(); await g.wait(700);
    await key.press('ControlLeft'); await g.is('rooted'); await g.wait(400); assert.match((await g.read()).text.join(), /Ctrl Se déraciner$/); await g.shot('17-rooted');
    await key.press('ControlLeft'); await g.is('walking'); await key.down('ArrowUp'); await g.wait(500); await key.press('ControlLeft'); await g.is('ball'); await g.wait(400); assert.match((await g.read()).text.join(), /Ctrl Se relever$/); await g.shot('18-ball');
    await key.up('ArrowUp'); await key.press('ControlLeft'); await g.is('walking');
    await key.press('KeyG'); await g.wait(1200); now = await g.read(); assert.doesNotMatch(now.text.join(), /Siffler/, 'it is here');
    await g.close();
  },
  async horde() {
    const g = await road(), { page } = g;
    await g.key.press('KeyX'); await g.is('walking'); await g.sand(); await g.wait(900);
    await page.evaluate(() => {
      const { hero, zombies, terrain } = window.__game, V = hero.position.constructor, h = hero.view;
      for (const [x, z] of [[-2, 9], [1, 11], [3, 8], [-4, 13], [5, 14]]) { const at = new V(hero.position.x + z * Math.sin(h) + x * Math.cos(h), 0, hero.position.z + z * Math.cos(h) - x * Math.sin(h)); at.y = terrain.height(at.x, at.z); zombies.summon(at, { yaw: h + Math.PI, chase: true }); }
    });
    await g.until(() => document.getElementById('hints').textContent.includes('Tir rapide')); await g.wait(200);
    const now = await g.read(); assert.match(now.text.join(), /mouse Tir rapide …/); await g.shot('19-horde');
    await page.mouse.move(width / 2, height / 2); await page.mouse.down(); await g.wait(120); await page.mouse.up(); await g.wait(100); await page.mouse.down(); await g.wait(900);
    const firing = (await g.read()).rows.find((r) => /Tir/.test(r.label)); assert.match(firing.classes, /\blit\b/); await g.shot('20-firing'); await page.mouse.up();
    await page.evaluate(() => window.__game.zombies.clear()); await g.wait(3500); assert.match((await g.read()).text.join(), /mouse Tirer/);
    await g.close();
  },
  async flipped() { // a vehicle on its roof turns back by itself, unless it is wedged
    const g = await road(), { page, key } = g;
    await page.evaluate(() => { const { vehicle } = window.__game; vehicle.recover = () => { vehicle.tippedTime = 0.1; }; });
    const flip = () => page.evaluate(() => { const { vehicle, terrain } = window.__game, t = vehicle.chassis.translation(); vehicle.chassis.setTranslation({ x: t.x, y: terrain.height(t.x, t.z) + 2.7, z: t.z }, true); vehicle.chassis.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true); });
    await flip(); await g.until(() => !document.getElementById('rescue').hidden); await g.wait(500);
    let now = await g.read(); assert.ok(now.banner && !/Redresser/.test(now.text.join()), `once: ${now.banner} ${now.text}`); await g.shot('21-flipped');
    await g.until(() => document.getElementById('rescue').hidden, null, 9000); await g.wait(300);
    now = await g.read(); assert.deepEqual(now.text, ['R Redresser', 'X Descendre']); await g.shot('22-flipped-later');
    await page.evaluate(() => { delete window.__game.vehicle.recover; }); await key.press('KeyR'); await g.until(() => !window.__game.hud.helpless); await g.lists(await heard(g, PARKED));
    await g.close();
  },
  async pad() {
    const g = await road(), { page, key } = g, press = (i, v = 1) => page.evaluate(([b, value]) => window.hold(b, value), [i, v]);
    await page.evaluate(() => { window.withPad = true; });
    await press(12, 1); await g.wait(100); await press(12, 0);
    let now = await g.lists(await heard(g, ['Y Descendre …', 'LB Radio', 'B Changer de vue', 'LS Carte'])); assert.ok(now.pad); await g.shot('23-pad');
    await press(7); await g.until(() => window.__game.vehicle.speed > 12, null, 20000); now = await g.lists(await heard(g, ['Y S’éjecter …', 'X Boost', 'A Frein à main', 'LB Choisir la radio …'])); await press(2); await g.wait(200); await g.shot('24-pad-driving'); await press(2, 0);
    // The other device takes over at once, and only when it is really used.
    await press(7, 0); await g.wait(60); await key.press('KeyC'); await g.wait(60); assert.equal((await g.read()).rows[0].key, 'X');
    await press(7); await g.wait(60); assert.equal((await g.read()).rows[0].key, 'Y', 'and back');
    await key.down('ArrowLeft'); await g.wait(300); const flips = await page.evaluate(() => new Promise((done) => { let n = 0; const seen = new MutationObserver((list) => { n += list.length; }); seen.observe(document.body, { attributes: true, attributeFilter: ['class'] }); setTimeout(() => { seen.disconnect(); done(n); }, 700); })); await key.up('ArrowLeft');
    assert.ok(flips <= 2, `a trigger left pulled while the keys are held: ${flips} changes`);
    await press(7, 0); await press(6); await g.until(() => window.__game.vehicle.speed < 1, null, 20000); await press(6, 0); await g.wait(500);
    await press(3); await g.is('walking', 5000); await press(3, 0); await g.wait(800); await press(0); await g.wait(80); await press(0, 0); await g.wait(1000);
    now = await g.read(); assert.match(now.text.join(), /RT Tirer,B .*,A Sauter/); await g.shot('25-pad-foot');
    await g.close();
  },
  async settings() {
    const g = await road(), { page, key } = g;
    const choose = async (value) => { await key.press('Escape'); await g.wait(1500); await page.click('#pause-settings'); await page.locator(`input[name="hints"][value="${value}"]`).evaluate((e) => e.parentElement.scrollIntoView({ block: 'center' })); await g.wait(150); await g.shot(`26-settings-${value}`); await page.locator(`input[name="hints"][value="${value}"] + span`).click(); await page.click('#settings .back'); await key.press('Escape'); await g.until(() => window.__game.controls.enabled && window.__game.menu.started && window.__game.menu.progress >= 1); await g.wait(400); };
    assert.equal(await page.evaluate(() => document.querySelector('input[name="hints"]:checked').value), 'context');
    await choose('minimal'); let now = await g.read(); assert.deepEqual(now.text, []); assert.ok(now.visible && now.help.width > 100); await g.wait(1300); assert.equal((await g.read()).prompt, 'X Descendre'); await g.shot('27-minimal');
    await choose('always'); assert.deepEqual((await g.read()).text, await heard(g, PARKED)); await g.wait(7000); assert.ok((await g.read()).rows.every((r) => r.opacity === 1));
    await page.reload(); await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 }); assert.equal(await page.evaluate(() => window.__game.hints.mode), 'always');
    await g.close();
  },
  async lessons() { // the very first drive: one thing at a time
    const g = await road(), { page } = g;
    await page.evaluate(() => localStorage.removeItem('raptor-drive:tutorial')); await page.addInitScript(() => localStorage.removeItem('raptor-drive:tutorial'));
    await page.reload(); await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 }); await page.click('#play'); await g.until(() => window.__game.controls.enabled && !document.getElementById('lesson').hidden); await g.wait(1500);
    const now = await g.read(); assert.deepEqual(now.text, []); assert.ok(now.visible); await g.shot('28-lesson');
    await g.close();
  },
  async touch() {
    for (const [name, viewport] of [['phone', { width: 844, height: 390 }], ['tablet', { width: 1180, height: 820 }]]) {
      const g = await road({ touch: true, viewport }), { page } = g;
      let now = await g.read(); assert.equal(now.visible, false); await g.shot(`29-${name}`);
      await page.locator('#touch-door').tap(); await g.is('walking'); await g.wait(800); now = await g.read(); assert.match(now.prompt, /Monter dans le /); await g.shot(`30-${name}-beside`);
      await g.drop(60, 12); await g.until(() => document.getElementById('prompt-label').textContent === 'Déployer le poncho' && !document.getElementById('prompt').hidden); await g.wait(300); await g.shot(`31-${name}-fall`);
      const { box, others } = await page.evaluate(() => { const r = (e) => e.getBoundingClientRect().toJSON(); return { box: r(document.getElementById('prompt')), others: [...document.querySelectorAll('#touch button, #touch-stick')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => e.getBoundingClientRect().width && getComputedStyle(e).display !== 'none').map((e) => ({ id: e.id, ...r(e) })) }; });
      for (const o of others) assert.ok(box.right <= o.left || o.right <= box.left || box.bottom <= o.top || o.bottom <= box.top, `${name}: the line lies over ${o.id}`);
      assert.ok(box.left >= 0 && box.right <= viewport.width);
      await page.locator('#prompt').tap(); await g.is('gliding', 3000);
      await g.close();
    }
  },
  async light() { // to be looked at: bright sand, night, storm
    for (const [name, hour] of [['noon', 13], ['night', 1], ['dawn', 6.3]]) {
      const g = await road({ hour }); await g.shot(`32-${name}`); await g.wait(6500); await g.shot(`33-${name}-calm`);
      if (name === 'noon') {
        // It comes from 2 900 m: the clock of the events goes forward until it is there.
        await g.page.evaluate(() => { const { events, vehicle } = window.__game, { x, z } = vehicle.chassis.translation(), { schedule, clock } = events.director; schedule.force('sand-front', { ...events.now, speed: 20, clock }, { x, z, y: 0, yaw: 0 }); events.director.clock += 185; });
        await g.wait(3500); await g.shot('34-storm'); await g.key.press('KeyX'); await g.is('walking'); await g.wait(900); await g.shot('35-storm-foot');
      }
      await g.close();
    }
  },
};
try {
  const names = asked.length ? asked : Object.keys(parts);
  for (const name of names) try { console.log(name); await parts[name](); console.log('  ok'); } catch (e) { failed++; console.log('  FAILED', name, e.message.split('\n').slice(0, 12).join('\n    '), e.stack?.split('\n').find((l) => l.includes('check-hints'))); }
  console.log(failed ? `${failed} failed` : 'Hints: all good');
} finally { await browser.close(); }
process.exitCode = failed ? 1 : 0;
