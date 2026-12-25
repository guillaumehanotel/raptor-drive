// Ten minutes of driving in each of six worlds, through several deserts, faster than life and without pictures: [LIMIT=600] node tools/check-drive.mjs [seed…]
// LIMIT: seconds of real time for each desert, after which it says how far it went.
// EVENT=desert-rain: only that one, again and again.
// The truck is taken along the roads at 90 km/h. No event may fail, and what is made must be given back.
import { chromium } from 'playwright';
import { preview } from 'vite';

const seeds = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [0, 1, 2, 3, 4, 5];
const LIMIT = Number(process.env.LIMIT ?? 600);
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
let bad = 0;
await Promise.all(seeds.map(async (seed) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 160, height: 90 } }), errors = new Set();
    page.on('pageerror', (e) => errors.add(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/radio|Radio|GL Driver|net::/.test(m.text())) errors.add(m.text().slice(0, 240)); });
    await page.addInitScript(() => localStorage.setItem('raptor-drive:events', 'on'));
    await page.goto(`${server.resolvedUrls.local[0]}?seed=${seed}&gen=${process.env.GEN ?? 4}&hour=6${process.env.EVENT ? `&event=${process.env.EVENT}` : ''}`);
    await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
    const seen = await page.evaluate(async (limit) => {
      const start = performance.now(), g = window.__game, { events, terrain, vehicle, zombies } = g, wait = () => new Promise((done) => setTimeout(done, 0)), DT = 1 / 15;
      g.menu.play(); g.menu.update(0, 0, 6, 10);
      g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = true; };
      g.renderer.render = () => {};
      const types = new Set(), peaks = { solids: 0, colliders: 0 }, spent = []; let nan = 0;
      const update = events.update.bind(events); events.update = () => {}; // the time of the game comes from here
      const land = events.field.land, road = land.atlas.nearest(0, 0, 100);
      let { at, lane } = road;
      let t = 0;
      for (; t < 600 && performance.now() - start < limit * 1000; t += DT) {
        at += 25 * DT * lane.stride;
        lane = land.atlas.follow(road.kind, road.index, at);
        const { z } = lane, y = terrain.height(lane.x, z) + 1.2;
        vehicle.chassis.setTranslation({ x: lane.x, y, z }, true); vehicle.chassis.setLinvel({ x: Math.sin(lane.yaw) * 25, y: 0, z: Math.cos(lane.yaw) * 25 }, true);
        vehicle.chassis.setRotation({ x: 0, y: Math.sin(lane.yaw / 2), z: 0, w: Math.cos(lane.yaw / 2) }, true);
        vehicle.body.position.set(lane.x, y, z); g.camera.position.set(lane.x - 8 * Math.sin(lane.yaw), y + 3, z - 8 * Math.cos(lane.yaw)); g.camera.updateMatrixWorld();
        g.daylight.hour = (6 + t / 40) % 24;
        const from = performance.now(); update(DT, vehicle, g.camera, true, false); spent.push(performance.now() - from);
        for (const { h } of events.director.shown.values()) { types.add(h.type); if (!Number.isFinite(h.at.x + h.at.z)) nan++; }
        peaks.solids = Math.max(peaks.solids, events.field.solids.size); peaks.colliders = Math.max(peaks.colliders, g.world.colliders.len());
        if (Math.round(t / DT) % 12 === 0) await wait();
      }
      spent.sort((a, b) => a - b);
      events.clear(); update(DT, vehicle, g.camera, false, false);
      return { minutes: +(t / 60).toFixed(1), kinds: types.size, nan, ...peaks, p50: +spent[Math.floor(spent.length / 2)].toFixed(2), p99: +spent[Math.floor(spent.length * 0.99)].toFixed(2), left: events.field.solids.size, zombies: zombies.walkers?.length };
    }, LIMIT);
    const failed = errors.size || seen.nan || seen.left;
    if (failed) bad++;
    console.log(failed ? 'FAILED' : 'ok    ', seed, JSON.stringify(seen), [...errors].join('\n   '));
  } catch (error) { bad++; console.log('FAILED', seed, error.message.slice(0, 300)); } finally { await browser.close(); }
}));
await server.close();
console.log(bad ? `${bad} FAILED` : 'Drive OK');
process.exitCode = bad ? 1 : 0;
