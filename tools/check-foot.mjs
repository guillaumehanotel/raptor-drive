// Pete on foot, played for real with the keyboard: out, walk, dunes, jump, poncho, ball, roots, ejection, whistle, menu, far walks, the 18 vehicles.
// Start Vite first. node tools/check-foot.mjs [part…] — OUT=folder keeps pictures, CARS=0-5 takes only these vehicles.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';

const { OUT, CARS = '0-17' } = process.env, [first, last] = CARS.split('-').map(Number), asked = process.argv.slice(2).filter((arg) => !arg.startsWith('http'));
const address = process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
const browser = await launchOnCard();
let failed = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => { errors.push(e.message); console.error('  page:', e.stack?.split('\n').slice(0, 4).join('\n  ') ?? e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('  console:', m.text().slice(0, 200)); });
  const shot = async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
  const wait = (ms) => page.waitForTimeout(ms);
  const state = () => page.evaluate(() => {
    const { hero, vehicle, camera, follow, ears, menu } = window.__game, v = vehicle.chassis.translation(), flat = Math.hypot(hero.velocity.x, hero.velocity.z);
    const p = hero.position, ground = window.__game.terrain.height(p.x, p.z);
    return {
      state: hero.state, x: p.x, y: p.y, z: p.z, above: p.y - ground, speed: flat, up: hero.velocity.y, heading: hero.heading, view: hero.view, grounded: hero.character.grounded,
      vehicle: { x: v.x, y: v.y, z: v.z, above: v.y - window.__game.terrain.height(v.x, v.z), speed: vehicle.speed, asleep: hero.parked.asleep, enabled: vehicle.chassis.isEnabled() },
      away: Math.hypot(v.x - p.x, v.z - p.z), camera: camera.position.distanceTo(p), cameraAbove: camera.position.y - window.__game.terrain.height(camera.position.x, camera.position.z),
      shown: hero.figure.root.visible, seated: (vehicle.rider ?? vehicle.driver)?.visible ?? null, engine: ears.drivetrain.running, started: menu.started, follow: follow.enabled,
      classes: document.body.className, prompt: document.querySelector('#prompt').hidden ? '' : document.querySelector('#prompt-label').textContent,
    };
  });
  const until = (test, arg, timeout = 8000) => page.waitForFunction(test, arg, { timeout });
  const is = (name, timeout) => until((s) => window.__game.hero.state === s, name, timeout);
  const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await wait(ms); for (const k of [...keys].reverse()) await page.keyboard.up(k); };
  const settle = () => until(() => Math.abs(window.__game.vehicle.speed) < 0.3 && !window.__game.vehicle.airborne);
  const out = async () => { if ((await state()).state !== 'driving') return; await settle(); await page.keyboard.press('KeyX'); await is('walking'); };
  /** Next to the vehicle, on its left. */
  const beside = (far = 2.2) => page.evaluate((d) => {
    const { hero, vehicle, terrain } = window.__game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + d - 1;
    const x = t.x + Math.cos(h) * w, z = t.z - Math.sin(h) * w;
    hero.character.place(new hero.position.constructor(x, terrain.height(x, z) + 0.05, z));
  }, far);
  const back = async () => {
    if ((await state()).state === 'driving') return;
    await beside();
    await until(() => window.__game.hero.near);
    await page.keyboard.press('KeyX');
    await is('driving');
  };
  /** The simulated controller: button numbers of the standard mapping. */
  const press = async (button, ms = 80) => { await page.evaluate((b) => window.hold(b, 1), button); await wait(ms); await page.evaluate((b) => window.hold(b, 0), button); await wait(60); };
  const stick = (n, value) => page.evaluate(([i, v]) => window.lean(i, v), [n, value]);
  const parts = {
    async out() {
      await settle();
      await shot('0-road');
      const before = await state();
      await page.keyboard.press('KeyX');
      await is('exiting');
      await wait(200); await shot('1-exiting');
      await is('walking');
      const now = await state();
      assert.ok(now.shown && now.seated === false, 'only one Pete');
      assert.ok(Math.abs(now.above) < 0.15, `feet on the ground: ${now.above}`);
      assert.ok(now.away < 4 && now.classes.includes('on-foot'));
      assert.ok(Math.hypot(now.vehicle.x - before.vehicle.x, now.vehicle.z - before.vehicle.z) < 0.3, 'the vehicle did not move');
      await wait(900); await shot('2-standing');
      const later = await state();
      assert.match(later.prompt, /^Monter/);
      assert.ok(later.camera > 1.5 && later.camera < 7 && later.cameraAbove > 0.2, `camera ${later.camera}`);
      await wait(1500);
      assert.equal((await state()).engine, false, 'the engine stops');
    },
    async pad() {
      await back(); await settle();
      await page.evaluate(() => { window.withPad = true; });
      await press(3, 80); await wait(600);
      assert.equal((await state()).state, 'driving', 'a short Y puts the vehicle back');
      await settle();
      await press(3, 600); await is('walking'); await wait(600);
      assert.ok((await state()).classes.includes('pad'));
      const from = await state();
      await stick(1, -1); await wait(1200); await stick(1, 0);
      const to = await state(); await wait(300);
      assert.ok(Math.hypot(to.x - from.x, to.z - from.z) > 2, 'the left stick walks');
      await stick(2, 1); await wait(500); await stick(2, 0);
      const turned = await state();
      assert.ok(Math.atan2(Math.sin(turned.view - to.view), Math.cos(turned.view - to.view)) < -0.3, 'the right stick turns the view to the right');
      await page.evaluate(() => window.hold(0, 1)); await wait(200);
      assert.ok(!(await state()).grounded, 'A jumps');
      await page.evaluate(() => window.hold(0, 0)); await wait(900);
      await stick(1, -1); await wait(500); await press(1); await is('ball'); await stick(1, 0); await press(1); await is('walking');
      await wait(700); await beside(); await wait(500); await shot('21-pad');
      await press(3); await is('driving'); await wait(500);
      assert.equal((await state()).state, 'driving', 'the same press does not get him out again');
      await page.evaluate(() => { window.withPad = false; });
    },
    async sand() {
      await out();
      // Off the road, away from everything.
      await page.evaluate(() => {
        const { hero, terrain } = window.__game;
        for (let r = 15; r < 400; r += 5) for (let k = 0; k < 16; k++) {
          const x = Math.cos(k * 0.39) * r, z = Math.sin(k * 0.39) * r, s = terrain.surface(x, z);
          if (s.rock + s.salt + s.asphalt + s.gravel + s.mud < 0.3 && terrain.normal(x, z).y > 0.95) { hero.character.place(new hero.position.constructor(x, terrain.height(x, z) + 0.05, z)); return; }
        }
      });
      await wait(1200);
      await page.keyboard.press('KeyQ'); await is('rooted', 2000);
      await wait(1400); await shot('6-rooted');
      assert.ok(await page.evaluate(() => window.__game.hero.hidden));
      await hold(['KeyW'], 1500);
      assert.equal((await state()).state, 'walking'); await shot('22-prints');
      // Close, from the front and from the side.
      for (const [name, turn] of [['front', Math.PI], ['side', Math.PI / 2]]) {
        await page.evaluate((a) => { const { hero } = window.__game; hero.camera.zoom(0.1); hero.camera.yaw = hero.heading + a; hero.camera.pitch = -0.1; }, turn);
        await wait(700); await shot(`23-${name}`);
      }
    },
    async walk() {
      await out();
      let from = await state();
      await hold(['KeyW'], 2500);
      let to = await state(), far = Math.hypot(to.x - from.x, to.z - from.z);
      console.log('   run', far.toFixed(1), 'm in 2.5 s');
      assert.ok(far > 5, `runs: ${far}`);
      // Forward is where the camera looks.
      const way = Math.atan2(to.x - from.x, to.z - from.z), off = Math.abs(Math.atan2(Math.sin(way - from.view), Math.cos(way - from.view)));
      assert.ok(off < 0.5, `straight ahead: ${off}`);
      await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft'); await wait(1200);
      const fast = await state(); await shot('3-sprint');
      await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW');
      console.log('   sprint', fast.speed.toFixed(1), 'm/s');
      assert.ok(fast.speed > 4.5);
      await wait(400);
      assert.ok((await state()).speed < 0.3, 'stops');
      from = await state();
      await hold(['KeyD'], 900);
      to = await state();
      const right = -(to.x - from.x) * Math.cos(from.view) + (to.z - from.z) * Math.sin(from.view);
      assert.ok(right > 1, `D goes to the right: ${right}`);
      assert.ok(Math.abs((await state()).above) < 0.2);
    },
    async mouse() {
      await out();
      await page.mouse.move(640, 300); await page.mouse.down();
      const from = await state();
      await page.mouse.move(840, 300, { steps: 8 }); await wait(120);
      const to = await state(); await page.mouse.up();
      const turn = Math.atan2(Math.sin(to.view - from.view), Math.cos(to.view - from.view));
      console.log('   200 px to the right turn', turn.toFixed(2), 'rad');
      assert.ok(turn < -0.2, 'the view turns to the right');
      const near = (await state()).camera;
      await page.mouse.wheel(0, 500); await wait(900);
      assert.ok((await state()).camera > near + 0.4, 'the wheel moves the camera away');
      await page.mouse.wheel(0, -500);
    },
    async jump() {
      await out();
      const top = async (ms) => {
        const base = (await state()).y;
        await page.keyboard.down('Space');
        const run = page.evaluate(async () => { let top = -1e9; const { hero } = window.__game, end = performance.now() + 1100; while (performance.now() < end) { top = Math.max(top, hero.position.y); await new Promise(requestAnimationFrame); } return top; });
        await wait(ms); await page.keyboard.up('Space');
        return (await run) - base;
      };
      const high = await top(500); await wait(400); const low = await top(30);
      console.log('   jumps', high.toFixed(2), 'm held,', low.toFixed(2), 'm tapped');
      assert.ok(high > 1 && high < 1.8 && low < 0.85 * high);
      await wait(300);
      const now = await state();
      assert.ok(now.grounded && now.state === 'walking');
      await page.keyboard.down('Space'); await wait(230); await shot('4-jump'); await page.keyboard.up('Space'); await wait(900);
    },
    async ball() {
      await out();
      await page.keyboard.down('KeyW'); await wait(700);
      await page.keyboard.press('KeyQ'); await is('ball');
      await wait(500); await shot('5-ball');
      const rolling = await state();
      await page.keyboard.up('KeyW');
      console.log('   ball', rolling.speed.toFixed(1), 'm/s', 'above', rolling.above.toFixed(2));
      assert.ok(rolling.speed > 2 && Math.abs(rolling.above) < 0.6);
      await page.keyboard.press('Space'); await is('walking');
      await wait(1200);
      const now = await state();
      assert.ok(now.grounded && Math.abs(now.above) < 0.2, `back on his feet: ${now.above}`);
    },
    async roots() {
      await out();
      await wait(500);
      await page.keyboard.press('KeyQ');
      await wait(300);
      if ((await state()).state === 'ball') { console.log('   hard ground here: a ball instead'); await page.keyboard.press('Space'); await is('walking'); return; }
      assert.equal((await state()).state, 'rooted');
      await wait(1300); await shot('6-rooted');
      assert.ok(await page.evaluate(() => window.__game.hero.hidden));
      await hold(['KeyW'], 300);
      assert.equal((await state()).state, 'walking');
    },
    async glide() {
      await out();
      // From 60 m up.
      await page.evaluate(() => { const { hero } = window.__game, p = hero.character.at.clone(); p.y += 60; hero.character.place(p, false); });
      await wait(500);
      await page.keyboard.press('Space'); await is('gliding');
      const from = await state(); await wait(1500); await shot('7-glide');
      const mid = await state();
      await hold(['KeyA'], 700); await shot('8-glide-turn');
      const turned = await state();
      console.log('   glide', mid.speed.toFixed(1), 'm/s,', mid.up.toFixed(1), 'm/s down, turned', (turned.heading - mid.heading).toFixed(2));
      assert.ok(mid.speed > 5 && mid.up < 0 && mid.up > -8 && mid.y < from.y);
      assert.ok(Math.atan2(Math.sin(turned.heading - mid.heading), Math.cos(turned.heading - mid.heading)) > 0.2, 'left turns to the left');
      await until(() => ['walking', 'ball'].includes(window.__game.hero.state) && window.__game.hero.character.grounded || window.__game.hero.state === 'ball', null, 40000);
      await is('walking', 15000);
      await wait(500);
      assert.ok(Math.abs((await state()).above) < 0.3 || (await state()).grounded);
    },
    async enter() {
      await out(); await back();
      await wait(300);
      const now = await state();
      assert.ok(!now.shown && now.seated !== false && now.follow && !now.classes.includes('on-foot'));
      await wait(1500);
      const later = await state();
      assert.ok(later.engine, 'the engine starts again');
      await hold(['KeyW'], 1500);
      assert.ok((await state()).vehicle.speed > 2, 'and it drives');
      await shot('9-driving');
      await hold(['KeyS'], 900);
    },
    async eject() {
      await back();
      await page.keyboard.down('KeyW');
      await until(() => window.__game.vehicle.speed > 24, null, 25000);
      await page.keyboard.press('KeyX'); await wait(100);
      assert.equal((await state()).state, 'driving', 'a short press does not throw him out');
      assert.match((await state()).prompt, /Maintenir/);
      await page.keyboard.down('KeyX'); await is('thrown', 3000); await wait(250); await shot('10-thrown');
      const now = await state();
      await page.keyboard.up('KeyX'); await page.keyboard.up('KeyW');
      console.log('   thrown at', now.speed.toFixed(1), 'm/s,', now.above.toFixed(1), 'm up; vehicle at', now.vehicle.speed.toFixed(1));
      assert.ok(now.speed > 10 && now.vehicle.speed > 8);
      await is('walking', 30000);
      await wait(700);
      const down = await state();
      assert.ok(Math.abs(down.above) < 0.3 || down.grounded, `lands: ${down.above}`);
      await until(() => Math.abs(window.__game.vehicle.speed) < 0.5 || window.__game.hero.parked.asleep, null, 30000);
      console.log('   the vehicle stopped', (await state()).away.toFixed(0), 'm away');
    },
    async fast() {
      await back(); await settle();
      // 200 km/h at once, straight along the road.
      await page.evaluate(() => { const { vehicle } = window.__game, h = vehicle.drawnHeading; vehicle.chassis.setLinvel({ x: Math.sin(h) * 56, y: 0, z: Math.cos(h) * 56 }, true); });
      await page.keyboard.down('KeyX'); await is('thrown', 3000); await page.keyboard.up('KeyX');
      const top = await state();
      await wait(350); await page.keyboard.press('Space');
      await is('gliding', 3000); await wait(150);
      const glide = await state(); await shot('24-fast-glide');
      console.log('   out at', (top.speed * 3.6).toFixed(0), 'km/h; poncho', (glide.speed * 3.6).toFixed(0), 'km/h,', glide.above.toFixed(1), 'm up');
      assert.ok(top.speed > 35 && glide.above > 0.5);
      await is('walking', 40000); await wait(900);
      const now = await state();
      assert.ok(now.grounded && Math.abs(now.above) < 0.4 && now.shown, `lands: ${now.above}`);
      await until(() => Math.abs(window.__game.vehicle.speed) < 0.5 || window.__game.hero.parked.asleep, null, 30000);
      assert.ok((await state()).vehicle.above > -0.5, 'the vehicle is on the ground');
    },
    async overturned() {
      await out();
      const flip = () => page.evaluate(() => { const { chassis } = window.__game.vehicle, t = chassis.translation(), q = chassis.rotation(); chassis.setTranslation({ x: t.x, y: t.y + 2.6, z: t.z }, true); chassis.setRotation({ x: -q.y, y: q.x, z: q.w, w: -q.z }, true); chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); });
      const upright = () => page.evaluate(() => { const q = window.__game.vehicle.chassis.rotation(); return 1 - 2 * (q.x * q.x + q.z * q.z); });
      const stands = () => until(() => { const q = window.__game.vehicle.chassis.rotation(); return 1 - 2 * (q.x * q.x + q.z * q.z) > 0.95; });
      // Left alone, it gets back on its wheels as it does with a driver.
      await beside(4); await flip(); await wait(500); await shot('25-overturned');
      const lies = await upright(); console.log('   up after the flip', lies.toFixed(2));
      assert.ok(lies < 0, `on its roof: ${lies}`);
      await stands();
      // Or he does it, without getting in.
      await wait(800); await flip(); await beside();
      await until(() => /^Redresser/.test(document.querySelector('#prompt:not([hidden]) #prompt-label')?.textContent)); await shot('26-offer');
      await page.keyboard.press('KeyX'); await stands(); await wait(600);
      assert.equal((await state()).state, 'walking');
      await back();
    },
    async walls() {
      await back(); await settle();
      /** Fixed boxes against the sides asked: 1 left, -1 right, 2 back, 3 front. */
      const wall = (sides) => page.evaluate(async (all) => {
        const { url } = window.rapier ??= { url: performance.getEntriesByType('resource').find((r) => /rapier3d/.test(r.name) && /\.js/.test(r.name)).name }, module = await import(url), RAPIER = module.default ?? module;
        const { world, vehicle } = window.__game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, e = vehicle.collider.halfExtents();
        for (const c of window.walls ?? []) world.removeCollider(c, false);
        window.walls = all.map((side) => {
          const [across, along, hx, hz] = side === 1 || side === -1 ? [side * (e.x + 0.6), 0, 0.3, e.z + 4] : [0, (side === 3 ? 1 : -1) * (e.z + 0.9), e.x + 4, 0.3];
          return world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 6, hz).setTranslation(t.x + Math.cos(h) * across + Math.sin(h) * along, t.y + 2, t.z - Math.sin(h) * across + Math.cos(h) * along).setRotation({ x: 0, y: Math.sin(h / 2), z: 0, w: Math.cos(h / 2) }));
        });
      }, sides);
      const side = () => page.evaluate(() => { const { hero, vehicle } = window.__game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading; return (hero.position.x - t.x) * Math.cos(h) - (hero.position.z - t.z) * Math.sin(h); });
      await wall([1]); await wait(200);
      await page.keyboard.press('KeyX'); await is('walking', 5000); await wait(400);
      const right = await side(); console.log('   left walled: gets out at', right.toFixed(1), 'm');
      assert.ok(right < -0.5, 'on the other side');
      await page.keyboard.press('KeyX'); await is('driving', 5000);
      await wall([1, -1, 2, 3]); await wait(200);
      await page.keyboard.press('KeyX'); await wait(700); await shot('27-refused');
      const now = await state(); console.log('   walled in:', now.state, '-', now.prompt, now.state === 'walking' ? now.above.toFixed(1) : '');
      assert.ok(now.state === 'driving' && now.prompt || now.above > 1, 'refuses with a word, or climbs on the roof');
      await wall([]); await wait(1500);
    },
    async camera() {
      await out(); await beside(6); await wait(900);
      const open = (await state()).camera;
      // A wall 1.3 m behind him, then a ceiling just over his hat, as in a tunnel.
      const build = (roof) => page.evaluate(async (top) => {
        const module = await import(performance.getEntriesByType('resource').find((r) => /rapier3d/.test(r.name) && /\.js/.test(r.name)).name), RAPIER = module.default ?? module;
        const { world, hero } = window.__game, { x, y, z } = hero.position, v = hero.view;
        if (window.block) world.removeCollider(window.block, false);
        window.block = null;
        if (top === null) return;
        const box = top ? RAPIER.ColliderDesc.cuboid(6, 0.2, 6).setTranslation(x, y + 2.3, z) : RAPIER.ColliderDesc.cuboid(6, 5, 0.2).setTranslation(x - Math.sin(v) * 1.5, y, z - Math.cos(v) * 1.5).setRotation({ x: 0, y: Math.sin(v / 2), z: 0, w: Math.cos(v / 2) });
        window.block = world.createCollider(box);
      }, roof);
      const behind = () => page.evaluate(() => { const { hero, camera } = window.__game, p = hero.position, c = camera.position; return { back: -((c.x - p.x) * Math.sin(hero.view) + (c.z - p.z) * Math.cos(hero.view)), up: c.y - p.y }; });
      await build(false); await wait(700); const wall = await behind(); await shot('29-wall');
      await build(true); await page.evaluate(() => { window.__game.hero.camera.pitch = -0.9; }); await wait(900); const roof = await behind(); await shot('30-roof');
      await build(null); await wait(1500);
      console.log('   camera', open.toFixed(1), 'm away; walled', wall.back.toFixed(2), 'm behind; roofed', roof.up.toFixed(2), 'm up; then', (await state()).camera.toFixed(1));
      assert.ok(wall.back < 1.3, 'stays on his side of the wall');
      assert.ok(roof.up < 2.1, 'stays under the ceiling');
      assert.ok((await state()).camera > open - 0.6, 'and comes back');
    },
    async zombie() {
      await out();
      await page.evaluate(() => { const { hero, zombies } = window.__game; zombies.enabled = true; zombies.summon(hero.position.clone().add({ x: 0, y: 0, z: 5 }), { hunt: 30 }); });
      await is('thrown', 15000); await wait(200); await shot('28-struck');
      await page.evaluate(() => { const { zombies } = window.__game; zombies.clear(); zombies.enabled = false; });
      await is('walking', 15000); await wait(800);
      const now = await state();
      assert.ok(now.grounded && now.state === 'walking', 'back on his feet');
    },
    async whistle() {
      await out();
      // 60 m away, where the ground would hold a vehicle: over 28 degrees it is refused.
      await page.evaluate(() => {
        const { hero, terrain } = window.__game, from = hero.character.at.clone(), steep = (x, z) => 1 - terrain.normal(x, z).y;
        const [best] = Array.from({ length: 24 }, (_, i) => from.clone().add({ x: 60 * Math.cos(i * 0.262), y: 0, z: 60 * Math.sin(i * 0.262) })).sort((a, b) => steep(a.x, a.z) - steep(b.x, b.z));
        best.y = terrain.height(best.x, best.z) + 0.1; hero.character.place(best);
      });
      await wait(500);
      // The vehicle behind him.
      await page.evaluate(() => { const { hero, vehicle } = window.__game, t = vehicle.chassis.translation(); hero.camera.yaw = Math.atan2(hero.position.x - t.x, hero.position.z - t.z); });
      await wait(300);
      const before = await state();
      await page.keyboard.press('KeyG'); await wait(1500);
      const now = await state(); await shot('11-whistled');
      console.log('   whistled from', before.away.toFixed(0), 'm: now', now.away.toFixed(0), 'm, prompt', now.prompt);
      assert.ok(now.away < 18, `comes back: ${now.away}`);
      assert.ok(Math.abs(now.vehicle.speed) < 1 && now.vehicle.above > -0.5 && now.vehicle.above < 3);
    },
    async far() {
      await out();
      const before = await state();
      // 2 km there and back, by hops: the ground loads around him.
      const go = async (x, z) => {
        const from = await state(), n = Math.ceil(Math.hypot(x - from.x, z - from.z) / 45);
        for (let i = 1; i <= n; i++) {
          await page.evaluate(([px, pz]) => { const { hero, terrain } = window.__game; hero.character.place(new hero.position.constructor(px, terrain.height(px, pz) + 0.1, pz)); }, [from.x + ((x - from.x) * i) / n, from.z + ((z - from.z) * i) / n]);
          await wait(70);
        }
      };
      await go(before.x + 2000, before.z);
      await wait(1500);
      const there = await state(); await shot('12-far');
      assert.ok(there.vehicle.asleep && !there.vehicle.enabled, 'asleep');
      assert.ok(Math.abs(there.above) < 0.3 || there.grounded, `stands on something 2 km away: ${there.above}`);
      await hold(['KeyW'], 1000);
      assert.ok(Math.hypot((await state()).x - there.x, (await state()).z - there.z) > 1.5, 'walks there');
      await go(before.x, before.z);
      await beside(3); await wait(1200);
      const now = await state();
      const gone = Math.hypot(now.vehicle.x - before.vehicle.x, now.vehicle.z - before.vehicle.z);
      console.log('   the vehicle moved', gone.toFixed(2), 'm, height', (now.vehicle.y - before.vehicle.y).toFixed(2));
      assert.ok(gone < 1 && Math.abs(now.vehicle.y - before.vehicle.y) < 0.5 && now.vehicle.enabled, 'where he left it');
    },
    async menu() {
      await out();
      await page.keyboard.press('KeyH'); await wait(300);
      assert.ok(await page.evaluate(() => window.__game.help.isOpen)); await shot('13-help');
      assert.equal(await page.evaluate(() => document.querySelector('#help section:not([hidden])').id), 'help-foot');
      await page.keyboard.press('Escape'); await wait(300);
      assert.ok(!(await page.evaluate(() => window.__game.help.isOpen)));
      assert.ok((await state()).started, 'Escape closes the help, and only the help');
      await page.keyboard.press('KeyM'); await wait(900);
      assert.ok(await page.evaluate(() => window.__game.map.isOpen)); await shot('14-map');
      await page.keyboard.press('KeyM'); await wait(400);
      assert.ok(!(await page.evaluate(() => window.__game.map.isOpen)) && (await state()).started);
      await page.keyboard.press('Escape');
      await page.click('#pause-home');
      await until(() => !window.__game.menu.started);
      await wait(3500); await shot('15-menu');
      const before = await page.evaluate(() => window.__game.vehicle.car);
      await page.click('#garage-next');
      await until((car) => window.__game.vehicle.car !== car && !window.__game.menu.switching, before, 60000);
      await wait(1500); await shot('16-menu-changed');
      assert.equal((await state()).state, 'walking');
      await page.click('#play');
      await until(() => window.__game.controls.enabled);
      await wait(1200);
      const now = await state(); await shot('17-back');
      console.log('   other vehicle', now.away.toFixed(1), 'm away, engine', now.engine);
      assert.ok(now.state === 'walking' && !now.engine && now.away < 25);
      await hold(['KeyW'], 800);
      assert.ok(Math.hypot((await state()).x - now.x, (await state()).z - now.z) > 1, 'walks again');
      await back();
    },
    async worlds() {
      await out();
      await page.keyboard.press('KeyN');
      await is('driving', 20000);
      await until(() => !window.__game.storm.blowing, null, 40000);
      await wait(1800);
      const now = await state(); await shot('18-new-world');
      assert.ok(!now.shown && now.engine && now.vehicle.enabled, `at the wheel, engine ${now.engine}`);
      await hold(['KeyW'], 1200);
      assert.ok((await state()).vehicle.speed > 1.5);
      await hold(['KeyS'], 700);
    },
    async inside() {
      await back(); await settle();
      await page.keyboard.press('KeyV'); await wait(700);
      await page.keyboard.press('KeyX'); await is('walking'); await wait(700); await shot('19-from-cockpit');
      const now = await state();
      assert.ok(now.camera > 1.2 && now.shown && !now.classes.includes('cockpit'));
      await back(); await wait(800); await shot('20-cockpit');
      assert.ok((await state()).classes.includes('cockpit'));
      await page.keyboard.press('KeyV');
    },
    async cars() {
      await back();
      for (let i = first; i <= last; i++) {
        await page.keyboard.press('Escape');
        await page.evaluate(() => document.getElementById('pause-home').click());
        await until(() => !window.__game.menu.started);
        await page.evaluate((n) => document.querySelectorAll('#garage-strip button')[n].click(), i);
        await wait(100);
        await until(() => !window.__game.menu.switching, null, 60000);
        await page.evaluate(() => document.getElementById('play').click());
        await until(() => window.__game.controls.enabled, null, 20000);
        await until(() => !window.__game.menu.departing, null, 20000);
        await settle().catch(() => {});
        const car = await page.evaluate(() => window.__game.vehicle.car);
        try {
          await page.keyboard.press('KeyX');
          await is('exiting', 1500); await wait(180); await shot(`car-${car}-a`);
          await is('walking', 4000); await wait(900);
          const now = await state(); await shot(`car-${car}-b`);
          assert.ok(now.shown && now.seated !== true, 'one Pete');
          assert.ok(Math.abs(now.above) < 0.4 || now.grounded, `feet ${now.above}`);
          assert.match(now.prompt, /^Monter/, `offers to get in from where he got out (${now.away.toFixed(1)} m)`);
          await page.keyboard.press('KeyX'); await is('driving', 4000); await wait(200);
          const seat = await state();
          assert.ok(!seat.shown && seat.seated !== false);
          console.log('   ok', car, 'at', now.away.toFixed(2), 'm');
        } catch (e) { failed++; console.log('   FAILED', car, e.message.split('\n')[0], JSON.stringify(await state())); await page.evaluate(() => window.__game.hero.embark()); }
      }
    },
  };
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), axes = [0, 0, 0, 0];
    navigator.getGamepads = () => (window.withPad ? [{ connected: true, mapping: 'standard', timestamp: 1, axes, buttons }] : []);
    window.hold = (button, value) => { buttons[button].value = value; };
    window.lean = (axis, value) => { axes[axis] = value; };
  });
  await page.goto(`${address}?seed=123&hour=12`);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 180000 });
  await page.click('#play');
  await until(() => window.__game.controls.enabled, null, 20000);
  await wait(1500);
  // They knock him over at any moment: only their own part has them.
  await page.evaluate(() => { const { zombies } = window.__game; zombies.clear(); zombies.enabled = false; });
  for (const [name, run] of Object.entries(parts)) {
    if (asked.length && !asked.includes(name)) continue;
    try { await run(); console.log('ok    ', name); } catch (e) {
      failed++;
      console.log('FAILED', name, e.message.split('\n')[0]);
      console.log('      ', JSON.stringify(await state()));
      await shot(`failed-${name}`);
      for (const key of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'KeyX', 'Space', 'ShiftLeft']) await page.keyboard.up(key);
    }
  }
  if (errors.length) { failed++; console.log('page errors:', [...new Set(errors)]); }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
