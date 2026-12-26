// Start Vite first. Both Uruk-hai next to the zombies: arrival, pursuit, blows, impacts, sounds. `--shots <folder>` also takes pictures on the graphics card.
// Add rules, garage, missing or shots to run only that part.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { GARAGE } from './garage.mjs';
import { launchOnCard } from './gpu.mjs';
import { stage } from './stage.mjs';

const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;

async function rules(browser) {
  const { page, errors } = await stage(browser, { hostiles: 'classic' });
  const checks = await page.evaluate(() => {
    const g = window.__game, car = g.vehicle, z = g.zombies, cases = {};
    const [hazmat, ...uruks] = window.breeds();
    const position = (x, d) => car.body.position.clone().set(x, g.terrain.height(x, d), d);
    const half = car.collider.halfExtents();
    const near = (w) => w.at.distanceTo(car.body.position);
    const count = (breed) => z.walkers.filter((w) => w.breed === breed).length;

    // The desert fills up on its own.
    window.tick(1500);
    const counts = [hazmat, ...uruks].map(count);
    cases.together = counts.every((n) => n > 0) && counts[1] + counts[2] <= 24 && z.walkers.length <= 60;

    for (const [i, breed] of uruks.entries()) {
      const name = ['swords', 'shield'][i];
      window.reset();
      const odds = Math.random;
      Math.random = () => 0.3; // roars, then charges
      const w = z.spawn(position(0, 40), breed);
      const seen = new Set();
      window.tick();
      cases[name + 'Roars'] = w.act === 'roar';
      const at = w.at.clone();
      window.tick(60);
      cases[name + 'Stands'] = w.at.distanceTo(at) < 0.01;
      window.tick(120);
      const before = near(w);
      window.tick(60);
      const speed = before - near(w);
      cases[name + 'Charges'] = speed > 5 && speed < 6.4 && w.mode === 'chase';
      for (let k = 0; k < 420; k++) { window.tick(); seen.add(w.act); }
      Math.random = odds;
      const front = near(w) - half.z;
      cases[name + 'Strikes'] = seen.has('attack') && front > 0.5 && front < 1.6 && w.cooldown <= 0 && !z.fallen.length;
      // The vehicle leaves: the blow is dropped, the pursuit starts again.
      car.chassis.setLinvel({ x: 0, y: 0, z: -14 }, true);
      window.tick(20);
      cases[name + 'Pursues'] = w.act !== 'attack' && w.mode === 'chase';

      const strike = (x, d, vx, vz) => {
        window.reset();
        const one = z.spawn(position(x, d), breed);
        car.chassis.setLinvel({ x: vx, y: 0, z: vz }, true);
        window.tick(2);
        return one;
      };
      strike(half.x + 0.1, 0, 17, 0);
      cases[name + 'Side'] = z.fallen.length === 1;
      strike(0, -half.z - 0.1, 0, -12);
      cases[name + 'Reverse'] = z.fallen.length === 1;
      strike(0, half.z + 0.45, 0, 75);
      cases[name + 'Boost'] = z.fallen.length === 1;
      cases[name + 'Bump'] = strike(0, half.z, 0, 1).cooldown > 0 && !z.fallen.length;
      strike(0, half.z + 0.2, 0, 13);
      window.tick(150);
      cases[name + 'Lands'] = z.fallen[0].doll.landed && z.blood.pools.batch.mesh.count > 0;
      // The same body comes back on its feet.
      const { actor } = z.fallen[0];
      z.removeBody(0);
      const again = z.spawn(position(0, 12), breed);
      z.draw(g.camera, 1 / 60);
      again.root.updateMatrixWorld(true);
      const head = again.root.getObjectByName('mixamorigHead').getWorldPosition(again.at.clone()).y - again.at.y;
      cases[name + 'Reused'] = again === actor && head > 1.3 && head < 2;

      window.reset();
      z.spawn(position(0, 45), breed);
      z.spawn(position(3, 45));
      z.draw(g.camera, 1 / 60);
      cases[name + 'Batched'] = [...z.crowds].every(([own, crowd]) => crowd.batches.every((b) => b.count === (own === breed || own === hazmat ? 1 : 0)));
    }

    // A band coming from one side ends up on every side, without walking through one another.
    window.reset();
    const chance = Math.random;
    let seed = 7;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 14; i++) z.spawn(position((i % 4 - 1.5) * 1.6, 22 + Math.floor(i / 4) * 1.8), uruks[i % 2]);
    window.tick(1200);
    Math.random = chance;
    const around = z.walkers.map((w) => w.at.clone().sub(car.body.position));
    const sides = [around.some((p) => p.x > half.x), around.some((p) => p.x < -half.x), around.some((p) => p.z > half.z)];
    let closest = Infinity;
    z.walkers.forEach((a, i) => z.walkers.slice(i + 1).forEach((b) => { closest = Math.min(closest, a.at.distanceTo(b.at)); }));
    cases.surrounds = sides.every(Boolean) && around.every((p) => p.length() < 10);
    cases.apart = closest > 0.6;

    // One hit takes everyone in the way, whatever they are.
    window.reset();
    [hazmat, ...uruks].forEach((breed, i) => z.spawn(position((i - 1) * 0.8, half.z + 0.25), breed));
    car.chassis.setLinvel({ x: 0, y: 0, z: 25 }, true);
    window.tick(3);
    cases.mixedHit = z.fallen.length === 3 && g.world.impulseJoints.len() === 30;

    const radio = (value) => document.querySelector(`input[name="zombies"][value="${value}"]`).click();
    radio('off');
    window.tick();
    cases.off = !z.walkers.length && !z.fallen.length && !g.world.impulseJoints.len() && !z.group.visible;
    radio('classic');
    window.tick(300);
    cases.back = [hazmat, ...uruks].every((breed) => count(breed) > 0);
    return { counts, closest, cases };
  });
  console.log('Hazmat, swords, shield:', checks.counts, 'closest', checks.closest, checks.cases);
  assert.deepEqual(Object.entries(checks.cases).filter(([, ok]) => !ok), []);

  await page.mouse.click(400, 250); // sounds need a click
  const takes = await page.waitForFunction(() => {
    const samples = window.__game.audio.takes.samples;
    return samples['uruk-roar'] && Object.fromEntries(Object.entries(samples).map(([kind, all]) => [kind, all.length]));
  }).then((handle) => handle.jsonValue());
  console.log(takes);
  assert.deepEqual([takes.groan, takes['uruk-growl'], takes['uruk-roar'], takes['uruk-attack'], takes['uruk-pain']], [7, 5, 6, 5, 6]);
  assert.deepEqual(errors, []);
}

/** Back to the title screen for this vehicle, the next one by default. */
const choose = (page, car) => page.evaluate((name) => {
  const g = window.__game;
  g.menu.started = false;
  g.menu.leaving = -1;
  if (name) document.querySelector(`[data-car="${name}"]`).click();
  else g.carousel.step(1);
}, car);

/** Half of the garage. */
async function vehicles(browser, half) {
  const { page, errors } = await stage(browser, { hostiles: 'classic' });
  const middle = Math.ceil(GARAGE.length / 2);
  if (half) await choose(page, GARAGE[middle]);
  for (const name of half ? GARAGE.slice(middle) : GARAGE.slice(0, middle)) {
    await page.waitForFunction((n) => window.__game.vehicle.car === n, name);
    const results = await page.evaluate(() => {
      const g = window.__game, z = g.zombies, car = g.vehicle;
      const [, ...uruks] = window.breeds();
      return uruks.map((breed) => {
        window.reset();
        const w = z.spawn(car.body.position.clone().setX(car.pod ? 0.92 : 0).setZ(car.collider.halfExtents().z + 0.4), breed);
        car.chassis.setLinvel({ x: 0, y: 0, z: 38 }, true);
        window.tick(2);
        const hit = z.fallen.length, start = z.fallen[0]?.doll.position().z, joints = g.world.impulseJoints.len();
        window.tick(12);
        const pelvis = z.fallen[0]?.doll.position();
        const separation = pelvis && w.root.getObjectByName('mixamorigHead').getWorldPosition(w.at.clone()).distanceTo(pelvis);
        const travel = pelvis && pelvis.z - start, struck = z.fallen[0]?.doll.struck;
        z.clear();
        return { hit, joints, separation, travel, struck };
      });
    });
    console.log(name, results.map((r) => `${r.struck} ${r.travel?.toFixed(1)} m`).join(', '));
    for (const r of results) assert.ok(r.hit === 1 && r.joints === 10 && r.separation < 1.4 && r.travel > 1, JSON.stringify(r));
    await choose(page);
  }
  assert.deepEqual(errors, []);
}

/** Without the Uruk-hai's files, the zombies keep the whole desert. */
async function missing(browser) {
  const { page } = await stage(browser, { hostiles: 'classic', before: (page) => page.route('**/models/uruk-*.glb*', (route) => route.abort()) });
  const counts = await page.evaluate(() => {
    window.tick(1500);
    const { walkers, models } = window.__game.zombies;
    return [models.size, walkers.length, walkers.filter((w) => w.breed.family === 'uruk').length];
  });
  console.log('Without their files:', counts);
  assert.ok(counts[0] === 1 && counts[1] > 40 && counts[2] === 0);
}

async function pictures() {
  const card = await launchOnCard();
  try {
    const { page, errors } = await stage(card, { hostiles: 'classic', viewport: { width: 1280, height: 720 }, render: '' });
    const shoot = async (name, setup) => {
      await page.evaluate(setup);
      await page.evaluate(() => { const g = window.__game; g.glare.hidden = g.zombies.group.visible = true; g.renderer.render(g.scene, g.camera); });
      await page.screenshot({ path: `${shots}/${name}.png`, style: 'body > :not(#scene) { visibility: hidden !important }' });
    };
    const scene = (kind) => `(() => {
      const g = window.__game, z = g.zombies, car = g.vehicle, kind = '${kind}';
      const breeds = window.breeds(), pos = (x, d) => car.body.position.clone().set(x, g.terrain.height(x, d), d);
      window.reset();
      const h = g.terrain.height(0, 0);
      const look = (x, y, d, tx, ty, td) => { g.camera.position.set(x, h + y, d); g.camera.lookAt(tx, h + ty, td); g.camera.fov = 50; g.camera.updateProjectionMatrix(); };
      if (kind === 'close') { look(0, 1.7, 14, 0, 1, 20); breeds.forEach((b, i) => z.spawn(pos((i - 1) * 1.7, 21), b)); window.tick(35); }
      if (kind === 'blows') { look(6, 3, 9, 0, 1, 2); breeds.forEach((b, i) => z.spawn(pos((i - 1) * 1.6, 4.4), b)); window.tick(40); }
      if (kind === 'charge') { look(0, 2.4, 3.5, 0, 1, 20); for (let i = 0; i < 24; i++) z.spawn(pos((i % 6 - 2.5) * 2.4, 28 + Math.floor(i / 6) * 7), breeds[i % 3]); window.tick(70); }
      if (kind === 'mob') { look(-7, 7, -8, 0, 0.5, 1); for (let i = 0; i < 14; i++) z.spawn(pos((i % 4 - 1.5) * 1.6, 22 + Math.floor(i / 4) * 1.8), breeds[1 + i % 2]); window.tick(900); }
      if (kind === 'impact') { look(7, 2.6, 9, 0, 1, 7); breeds.forEach((b, i) => z.spawn(pos((i - 1) * 0.8, 3.1), b)); car.chassis.setLinvel({ x: 0, y: 0, z: 14 }, true); window.tick(22); }
      if (kind === 'ground') { look(5, 3, 14, 0, 0.3, 9); breeds.forEach((b, i) => z.spawn(pos((i - 1) * 0.8, 3.1), b)); car.chassis.setLinvel({ x: 0, y: 0, z: 12 }, true); window.tick(8); car.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); window.tick(140); const p = z.fallen[0].doll.position(); g.camera.position.set(p.x + 4, p.y + 2.5, p.z + 4); g.camera.lookAt(p.x, p.y, p.z); g.camera.updateMatrixWorld(); z.draw(g.camera, 1 / 60); }
    })()`;
    for (const kind of ['close', 'blows', 'charge', 'mob', 'impact', 'ground']) await shoot(kind, scene(kind));
    assert.deepEqual(errors, []);
  } finally { await card.close(); }
}

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const parts = { rules: () => rules(browser), garage: () => Promise.all([vehicles(browser, 0), vehicles(browser, 1)]), missing: () => missing(browser), shots: () => shots && pictures() };
  const only = Object.keys(parts).filter((name) => process.argv.includes(name));
  await Promise.all((only.length ? only : Object.keys(parts)).map((name) => parts[name]()));
  console.log('Uruk-hai: all good');
} finally { await browser.close(); }
