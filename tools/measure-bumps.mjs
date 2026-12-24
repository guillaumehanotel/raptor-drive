// How much of the time a fast vehicle leaves the real ground, and how well it turns there.
// CAR=teemto TUNING='{"hugPull":0}' node tools/measure-bumps.mjs
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.addInitScript((car) => localStorage.setItem('raptor-drive:car', car), process.env.CAR ?? 'ranger');
  await page.goto(`${server.resolvedUrls.local[0]}?seed=42&hour=12`);
  await page.waitForFunction(() => window.__game, null, { timeout: 90000 });
  console.table(await page.evaluate(async (overrides) => {
    const { vehicle, world, terrain, renderer } = window.__game;
    Object.assign(vehicle.tuning, overrides); // mass and springs are only read when it is built: tools/test-vehicles.mjs
    renderer.setAnimationLoop(null);
    const DT = 1 / 60;
    const step = (input) => {
      vehicle.update({ throttle: 0, reverse: 0, steer: 0, handbrake: false, ...input }, DT);
      world.step(); vehicle.capture(); vehicle.sync(1);
    };
    const load = async () => {
      const done = terrain.ready(250);
      const timer = setInterval(() => { const t = vehicle.chassis.translation(); terrain.follow(t.x, t.z); }, 4);
      await done; clearInterval(timer);
    };
    const rows = [];
    for (const speed of [30, 60, 100]) for (const heading of [0.8, 2.4, 4]) {
      vehicle.chassis.setTranslation({ x: 0, y: terrain.height(0, 0) + 1, z: 0 }, true);
      vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      await load();
      vehicle.chassis.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true);
      vehicle.reset();
      for (let i = 0; i < 40; i++) step({ handbrake: true });
      vehicle.chassis.setLinvel({ x: Math.sin(heading) * speed, y: 0, z: Math.cos(heading) * speed }, true);
      let n = 0, air = 0, high = 0, turned = 0, sum = 0, tipped = 0, last = null;
      for (let t = 0; t < 8; t += DT) {
        if (n % 12 === 0) await load();
        const steer = Math.floor(t / 2) % 2 ? -1 : 1;
        step({ throttle: 1, boost: speed > 50, steer });
        const v = vehicle.chassis.linvel(), p = vehicle.chassis.translation(), q = vehicle.chassis.rotation(), way = Math.atan2(v.x, v.z);
        if (last !== null && t % 2 > 0.4) turned += steer * Math.atan2(Math.sin(way - last), Math.cos(way - last));
        last = way; n++; sum += Math.hypot(v.x, v.z);
        if (!vehicle.wheelContacts.some(Boolean)) air++;
        if (1 - 2 * (q.x * q.x + q.z * q.z) < 0.3) tipped++;
        high = Math.max(high, p.y - terrain.height(p.x, p.z));
      }
      rows.push({ start: speed, heading, 'km/h': Math.round(sum / n * 3.6), 'in the air %': Math.round(100 * air / n), 'highest m': +high.toFixed(1), 'deg/s': +(turned * 57.3 / 6.4).toFixed(1), 'tipped %': Math.round(100 * tipped / n) });
    }
    return rows;
  }, JSON.parse(process.env.TUNING || '{}')));
} finally {
  await browser.close();
  await server.close();
}
