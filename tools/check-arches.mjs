// Goes under arches in the actual game: 666 km/h for 6.6 s, whatever the vehicle. Start Vite first: node tools/check-arches.mjs [cars…] [--shots folder]
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), shots = args.includes('--shots') ? args.splice(args.indexOf('--shots'), 2)[1] : null;
const cars = args.length ? args : ['ranger', 'forklift', 'verona', 'teemto'];
const browser = await launchOnCard();
try {
  await Promise.all(cars.map(async (car) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((id) => { localStorage.setItem('raptor-drive:car', id); localStorage.setItem('raptor-drive:events', 'off'); localStorage.setItem('raptor-drive:zombies', 'off'); }, car);
    await page.goto('http://localhost:5173/?seed=5&hour=15');
    await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 90000 });
    await page.click('#play');
    await page.waitForFunction(() => window.__game.controls.enabled);
    const rock = await page.evaluate(async () => {
      const g = __game, { terrain, vehicle, RAPIER, world } = g;
      g.zombies.enabled = false; g.events.director.schedule.update = () => []; g.events.clear();
      // An arch one can drive through: level ground, and room for a body all the way.
      const found = [];
      for (let cx = -40; cx <= 40; cx++) for (let cz = -40; cz <= 40; cz++) for (const l of terrain.generator.landmarksNear(cx, cz)) if (l.kind === 'arch' && !found.some((o) => o.x === l.x && o.z === l.z)) found.push(l);
      found.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
      for (const l of found) {
        vehicle.travel(l.x + 60 * Math.sin(l.yaw), l.z + 60 * Math.cos(l.yaw));
        await terrain.ready(400);
        await new Promise((done) => setTimeout(done, 400));
        for (const u of [0, 2, -2, 4, -4]) {
          let free = true;
          for (let v = -45; v <= 45 && free; v += 3) {
            const x = l.x + u * Math.cos(l.yaw) + v * Math.sin(l.yaw), z = l.z - u * Math.sin(l.yaw) + v * Math.cos(l.yaw), y = terrain.height(x, z);
            const next = terrain.height(x + 3 * Math.sin(l.yaw), z + 3 * Math.cos(l.yaw));
            free = Math.abs(next - y) < 1 && !world.intersectionWithShape({ x, y: y + 2.2, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(1.9), undefined, undefined, vehicle.collider);
          }
          if (free) return (window.arch = { ...l, u });
        }
      }
      return null;
    });
    assert.ok(rock, 'no arch to drive through');
    const pass = (options) => page.evaluate(async ({ aside, back, seconds, turned = 0 }) => {
      const g = __game, { terrain, vehicle, frame, renderer, controls, input } = g, l = arch, s = Math.sin(l.yaw), c = Math.cos(l.yaw), u = l.u + aside, x = l.x + u * c - 30 * s, z = l.z - u * s - 30 * c;
      vehicle.travel(x, z);
      await terrain.ready(400);
      const heading = l.yaw + (back ? Math.PI : 0) + turned, V = vehicle.body.position.constructor, q = { x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) };
      vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1, z }, true); vehicle.chassis.setRotation(q, true);
      vehicle.chassis.setLinvel({ x: 17 * s, y: 0, z: 17 * c }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
      vehicle.rushLeft = 0; vehicle.hurried = false;
      const poll = controls.poll; controls.poll = () => { Object.assign(input, { throttle: back ? 0 : 0.3, reverse: back ? 0.3 : 0, steer: 0, handbrake: false, boost: false }); };
      renderer.setAnimationLoop(null);
      let now = performance.now(), start = 0; const out = { first: null, full: null, time: 0, speeds: [], shown: [], label: [], least: Infinity, js: 0, below: 0 };
      for (let i = 0; i < 60 * seconds; i++) {
        const t0 = performance.now(); frame(now += 1000 / 60); out.js = Math.max(out.js, performance.now() - t0);
        const left = vehicle.rushLeft, kmh = Math.abs(vehicle.speed) * 3.6, p = vehicle.chassis.translation();
        if (left && !start) { start = i; out.first = i / 60; }
        if (left) { out.time = (i - start + 1) / 60; if (kmh > 660 && out.full === null) out.full = (i - start) / 60; if (out.full !== null) { out.speeds.push(kmh); out.shown.push(document.querySelector('#speedometer').textContent.match(/6\d\d/)?.[0] ?? ''); } out.label.push(document.querySelector('#rush').hidden ? '' : document.querySelector('#rush-value').textContent); }
        out.least = Math.min(out.least, terrain.loadedDistance); out.below = Math.min(out.below, p.y - terrain.height(p.x, p.z));
        if (i % 2) await new Promise((done) => setTimeout(done, 14)); // the ground comes in at the pace of the real clock
        if (window.stopAt && left && left < window.stopAt) { window.stopAt = 0; break; }
      }
      renderer.setAnimationLoop(frame); controls.poll = poll;
      const v = [...out.speeds].sort((a, b) => a - b);
      return { ...out, speeds: undefined, label: [out.label[0], out.label.at(-1)], shown: [...new Set(out.shown)], low: v[0], mid: v[v.length >> 1], high: v.at(-1), after: vehicle.speed * 3.6, up: vehicle.body.position.clone().set(0, 1, 0).applyQuaternion(vehicle.chassis.rotation()).y };
    }, options);
    const show = (name, r) => console.log(`${car.padEnd(10)} ${name.padEnd(8)} at ${r.first?.toFixed(2)} s, full after ${r.full?.toFixed(2)} s, ${r.time.toFixed(2)} s long, ${r.low?.toFixed(0)}/${r.mid?.toFixed(0)}/${r.high?.toFixed(0)} km/h, dial ${r.shown}, label ${r.label}, then ${r.after.toFixed(0)} upright ${r.up.toFixed(1)}, ground ${r.least.toFixed(0)} m, longest image ${r.js.toFixed(1)} ms, lowest ${r.below.toFixed(1)} m`);
    if (shots) { await page.evaluate(() => { window.stopAt = 5.2; }); await pass({ aside: 0, back: false, seconds: 5 }); await page.screenshot({ path: `${shots}/${car}.png` }); }
    const ahead = await pass({ aside: 0, back: false, seconds: 12 }); show('ahead', ahead);
    const beside = await pass({ aside: 40 * rock.size, back: false, seconds: 5 }); show('beside', beside);
    const back = await pass({ aside: 0, back: true, seconds: 5 }); show('backward', back);
    assert.ok(ahead.first !== null && Math.round(ahead.mid) === 666, 'not 666 km/h');
    assert.ok(ahead.time < 6.75, 'too long');
    assert.equal(beside.first, null, 'beside the arch');
    assert.ok(back.first !== null, 'backing up');
    assert.deepEqual(errors, []);
  }));
  console.log('Arches OK');
} finally {
  await browser.close();
}
