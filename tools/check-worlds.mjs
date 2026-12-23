// Changing desert and settings in the real game: node tools/check-worlds.mjs
// The events must follow the desert there is, and leave nothing behind.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 160, height: 90 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && /^Event/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await page.addInitScript(() => { localStorage.setItem('raptor-drive:events', 'on'); localStorage.setItem('raptor-drive:zombies', 'on'); });
  await page.goto(`${server.resolvedUrls.local[0]}?seed=1&gen=3&hour=14`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 60000 });
  const seen = await page.evaluate(async () => {
    const g = window.__game, { events, terrain, vehicle, zombies } = g, wait = (s) => new Promise((done) => setTimeout(done, s * 1000)), out = { worlds: [] };
    g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10);
    g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = true; };
    g.renderer.render = () => {};
    const pass = async (seconds) => { for (let n = 0; n < seconds * 20; n++) { events.update(0.05, vehicle, g.camera, true, false); if (n % 40 === 39) await wait(0); } };
    const here = (type) => { const { truck } = events.field; return events.director.force(type, events.now, { x: truck.x + 40, y: terrain.height(truck.x + 40, truck.z + 40), z: truck.z + 40, yaw: 0.4 }); };
    // An Uruk roadblock, then the setting is turned off.
    here('uruk-barrage'); await pass(3);
    out.barrage = events.director.shown.size; out.solids = events.field.solids.size;
    zombies.setEnabled(false); await pass(3);
    out.undead = [...events.director.shown.values()].filter((o) => o.kind.undead).length;
    zombies.setEnabled(true);
    // A front turns the wind, which comes back afterwards.
    const { direction } = events.weather, usual = direction.clone();
    const front = events.director.force('sand-front', events.now, { x: events.field.truck.x, y: 0, z: events.field.truck.z, yaw: 1 }), before = direction.clone();
    await pass(0.5); out.snap = before.distanceTo(direction);
    front.start -= 150; await pass(40); out.turned = usual.distanceTo(direction);
    events.clear(); await pass(1); out.back = usual.distanceTo(direction);
    // Through the storm, into other deserts.
    const colliders = [];
    for (let k = 0; k < 3; k++) {
      const old = terrain.generator;
      here('uruk-barrage'); await pass(1);
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN', key: 'n' }));
      for (let n = 0; n < 200 && terrain.generator === old; n++) await wait(0.1);
      const after = terrain.generator; let wrong = 0;
      for (let n = 0; n < 12; n++) { await pass(0.5); await wait(0.1); if (events.field.land.generator !== terrain.generator) wrong++; }
      out.worlds.push({ changed: after !== old, wrong, schedule: events.director.schedule.land.generator === terrain.generator, left: [...events.director.shown.values()].filter((o) => o.h.type === 'uruk-barrage').length });
      // Another one is only possible once the air is clear.
      for (let n = 0; n < 200 && g.storm.phase !== 'calm'; n++) await wait(0.1);
      colliders.push(g.world.colliders.len());
    }
    // Hours of driving in the memory of the schedule: slots go by, nothing is decided twice, nothing piles up.
    const { schedule } = events.director; let twice = 0; const born = new Set();
    for (let clock = 1000; clock < 1000 + 5 * 3600; clock += 2) {
      const x = clock * 7, z = clock * 24, lane = schedule.land.atlas.nearest(x, z, 1500)?.lane ?? { x, z, yaw: 0 }; // on the roads on the way
      for (const h of schedule.update({ ...events.now, clock, truck: { x: lane.x, z: lane.z, heading: lane.yaw } })) { if (born.has(h.id)) twice++; born.add(h.id); }
      if (clock % 400 === 0) await wait(0);
    }
    return { ...out, colliders, born: born.size, twice, decided: schedule.decided.size, history: schedule.history.size };
  });
  console.log(JSON.stringify(seen));
  assert.ok(seen.barrage >= 1 && seen.solids > 0, 'the roadblock is there');
  assert.equal(seen.undead, 0, 'and leaves with the setting');
  assert.ok(seen.snap < 0.1 && seen.turned > 0.3 && seen.back < 0.01, 'the wind turns slowly, then comes back');
  for (const w of seen.worlds) assert.deepEqual(w, { changed: true, wrong: 0, schedule: true, left: 0 });
  assert.equal(seen.twice, 0, 'nothing decided twice');
  assert.ok(seen.decided < 6000 && seen.history < 400, 'nothing piles up');
  assert.deepEqual(errors, []);
  console.log('Worlds OK');
} finally {
  await browser.close();
  await server.close();
}
