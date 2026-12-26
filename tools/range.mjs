/**
 * A shooting range in the actual game, always the same: one seed, a flat place with nothing on it, enemies where they are
 * asked for, and a clock played by hand. For tools/check-revolver*.mjs; start Vite first.
 * In the page, `tick(n, fps)` plays n images, `foe(x, z, options)` stands somebody x m to his left and z m ahead,
 * `press()` / `release()` hold the trigger, `clean()` puts everything back as it was.
 * `hostiles`: 'classic' for the zombies and the Uruk-hai, as the cases of the revolver were written for (one bullet each,
 * a head at 1.7 m), or 'chiendent' for the creatures that grow.
 */
export async function range(browser, { viewport = { width: 1280, height: 720 }, query = '', touch = false, live = false, hour = 12, before = async () => {}, hostiles = 'classic' } = {}) {
  const context = await browser.newContext(touch ? { viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(40000);
  page.on('pageerror', (e) => { errors.push(e.message); console.error('  page:', e.stack?.split('\n').slice(0, 4).join('\n  ') ?? e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('  console:', m.text().slice(0, 300)); });
  await before(page);
  const address = process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
  await page.goto(`${address}?seed=123&hour=${hour}&hostiles=${hostiles}${query}`);
  await page.waitForFunction(() => window.__game?.menu.canChoose && window.__game.zombies.loaded, null, { timeout: 90000 });
  await page.evaluate(() => { const { zombies } = window.__game; zombies.enabled = true; zombies.spawnIn = 1e9; });
  if (touch) await page.touchscreen.tap(...await page.locator('#play').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2]));
  else await page.click('#play');
  await page.waitForFunction(() => window.__game.controls.enabled);
  await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3 && !window.__game.vehicle.airborne);
  await page.waitForTimeout(400);
  if (touch) { await page.evaluate(() => document.exitFullscreen?.().catch(() => {})); await page.locator('#touch-door').tap(); } else await page.keyboard.press('KeyX');
  await page.waitForFunction(() => window.__game.hero.state === 'walking');
  await page.evaluate((isLive) => {
    const g = window.__game, { hero, terrain, zombies, world, RAPIER } = g, V = hero.position.constructor;
    // The flattest place around, with nothing standing on it.
    const from = hero.position.clone(), places = [];
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
      const x = from.x + 14 * i, z = from.z + 14 * j, h = terrain.height(x, z);
      let worst = 0;
      for (let a = 0; a < 12; a++) for (const r of [6, 14, 24]) worst = Math.max(worst, Math.abs(terrain.height(x + r * Math.cos(a * 0.5236), z + r * Math.sin(a * 0.5236)) - h) / (r + 6));
      places.push({ x, z, worst });
    }
    places.sort((a, b) => a.worst - b.worst);
    window.flat = places;
    window.stand = (x, z, heading = 0) => {
      hero.character.place(new V(x, terrain.height(x, z) + 0.03, z));
      hero.walk.reset?.(heading);
      hero.walk.heading = hero.heading = hero.camera.yaw = heading;
      hero.camera.pitch = -0.16;
    };
    let now = performance.now();
    window.tick = (n = 1, fps = 60) => { for (let i = 0; i < n; i++) g.frame(now += 1000 / fps); };
    window.manual = () => { g.renderer.setAnimationLoop(null); now = performance.now(); };
    window.auto = () => { g.renderer.setAnimationLoop(g.frame); };
    window.press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ', key: 'j', bubbles: true }));
    window.release = () => document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ', key: 'j', bubbles: true }));
    window.key = (code, on) => document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code.replace('Key', '').toLowerCase(), bubbles: true }));
    window.foe = (x, z, options = {}) => {
      const h = window.facing, at = new V(hero.position.x + z * Math.sin(h) + x * Math.cos(h), 0, hero.position.z + z * Math.cos(h) - x * Math.sin(h));
      at.y = terrain.height(at.x, at.z);
      return zombies.summon(at, { still: true, yaw: h + Math.PI, ...options });
    };
    window.facing = 0;
    window.clean = (heading = 0) => {
      window.release();
      if (hero.state === 'ball') hero.unroll(false);
      if (hero.state === 'thrown') hero.state = 'walking';
      zombies.clear(); zombies.spawnIn = 1e9; zombies.enabled = true;
      hero.combat?.reset();
      if (hero.combat) hero.combat.clock = 0;
      window.facing = heading;
      window.stand(window.spot.x, window.spot.z, heading);
      if (hero.combat) Object.assign(hero.combat.tally, { shots: 0, hits: 0, victims: 0, six: 0 });
      window.tick(2); // the button is seen up
    };
    window.gun = () => {
      const { combat } = hero, { gun } = combat;
      return { state: gun.state, age: gun.age, rounds: gun.rounds, since: gun.since, next: gun.next, flourish: gun.flourish, tidy: gun.tidy, ...combat.tally, yaw: combat.yaw, pitch: combat.pitch, heading: hero.heading, aimed: combat.facing, foe: combat.targeting.has ? combat.targeting.foe.id : null, mark: !document.getElementById('mark').hidden, cylinder: !document.getElementById('cylinder').hidden, fired: combat.effects.flash.visible, hero: hero.state, speed: Math.hypot(hero.velocity.x, hero.velocity.z) };
    };
    // Nothing within 24 m at the height of a chest.
    const open = ({ x, z }) => {
      for (let a = 0; a < 48; a++) for (const up of [0.4, 1]) {
        const hit = world.castRay(new RAPIER.Ray({ x, y: terrain.height(x, z) + up, z }, { x: Math.cos(a * 0.1309), y: 0, z: Math.sin(a * 0.1309) }), 24, true, undefined, 0x00010003);
        if (hit && hit.collider.parent()) return false;
      }
      return true;
    };
    window.search = () => { const place = window.flat.shift(); window.spot = place; window.stand(place.x, place.z); return place; };
    window.isOpen = () => open(window.spot);
    window.live = isLive;
  }, live);
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.search());
    await page.waitForTimeout(250);
    if (await page.evaluate(() => window.isOpen())) break;
  }
  await page.waitForTimeout(500);
  await page.evaluate(() => { if (!window.live) window.manual(); window.clean(); });
  const shot = async (name) => { if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/${name}.png` }); };
  return { page, context, errors, shot };
}
