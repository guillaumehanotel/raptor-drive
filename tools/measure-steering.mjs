// Measures how tightly the truck turns at speed, gripping and drifting, on flat ground.
// CAR=teemto picks another vehicle, FAST=1 measures only at high speed.
// TUNING='{"cornering":20}' node tools/measure-steering.mjs tries other values.
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  if (process.env.CAR) await page.addInitScript((car) => localStorage.setItem('raptor-drive:car', car), process.env.CAR);
  await page.goto(`${server.resolvedUrls.local[0]}?seed=42&hour=12`);
  await page.waitForFunction(() => window.__game, null, { timeout: 300000 });
  const rows = await page.evaluate(async ({ overrides, fast }) => {
    const { vehicle, world, renderer, RAPIER } = window.__game;
    Object.assign(vehicle.tuning, overrides); // mass and springs are only read when it is built: tools/test-vehicles.mjs
    // A flat slab high above the dunes, so jumps do not blur the numbers.
    world.createCollider(RAPIER.ColliderDesc.cuboid(3000, 1, 3000).setTranslation(0, 499, 0).setFriction(0.8));
    renderer.setAnimationLoop(null);
    const DT = 1 / 60;
    const step = (input) => {
      vehicle.update({ throttle: 0, reverse: 0, steer: 0, handbrake: false, ...input }, DT);
      world.step(); vehicle.capture(); vehicle.sync(1);
    };
    const place = (speed) => {
      vehicle.chassis.setTranslation({ x: 0, y: 501, z: 0 }, true);
      vehicle.chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      vehicle.reset();
      vehicle.chassis.setTranslation({ x: 0, y: 501, z: 0 }, true);
      for (let i = 0; i < 60; i++) step({ handbrake: true });
      const h = vehicle.drawnHeading;
      vehicle.chassis.setLinvel({ x: Math.sin(h) * speed, y: 0, z: Math.cos(h) * speed }, true);
    };
    const out = [];
    for (const [mode, speed] of fast ? [35, 45, 60, 80, 100, 130, 160].map((v) => ['grip', v]) : [['grip', 15], ['grip', 25], ['grip', 35], ['grip', 45], ['drift', 20], ['drift', 30], ['drift', 40], ['boost', 45], ['boost', 80], ['boost drift', 40]]) {
      place(speed);
      let yaw = 0, speedSum = 0, n = 0, maxSlip = 0, air = 0, last = null;
      for (let t = 0; t < 2.5; t += DT) {
        step({ throttle: 1, steer: 1, handbrake: mode.endsWith('drift') && t < 2.5, boost: mode.startsWith('boost') });
        if (t > 1) {
          const lv = vehicle.chassis.linvel(), travel = Math.atan2(lv.x, lv.z);
          if (last !== null) yaw += Math.atan2(Math.sin(travel - last), Math.cos(travel - last));
          last = travel; speedSum += vehicle.speed; n++; if (vehicle.wheelContacts.filter(Boolean).length < 3) air++;
          const v = vehicle.chassis.linvel(), h = vehicle.drawnHeading;
          maxSlip = Math.max(maxSlip, Math.abs(Math.atan2(Math.sin(h - Math.atan2(v.x, v.z)), Math.cos(h - Math.atan2(v.x, v.z)))));
        }
      }
      const rate = yaw / 1.5, v = speedSum / n;
      out.push({ mode, start: speed, 'km/h': Math.round(v * 3.6), 'deg/s': +(rate * 57.3).toFixed(1), 'radius m': Math.round(v / Math.abs(rate)), 'lat m/s2': +(v * Math.abs(rate)).toFixed(1), 'slip deg': Math.round(maxSlip * 57.3), 'off ground %': Math.round(100 * air / n) });
    }
    if (fast) return out;
    // Straight ahead from a standstill, long enough to settle.
    for (const boost of [false, true]) {
      place(0);
      let to200 = null;
      for (let t = 0; t < 30; t += DT) {
        step({ throttle: 1, boost });
        if (to200 === null && vehicle.speed * 3.6 >= 200) to200 = +t.toFixed(1);
      }
      out.push({ mode: boost ? 'straight, boost' : 'straight', start: 0, 'km/h': Math.round(vehicle.speed * 3.6), '0-200 s': to200 });
    }
    return out;
  }, { overrides: JSON.parse(process.env.TUNING || '{}'), fast: !!process.env.FAST });
  console.table(rows);
} finally {
  await browser.close();
  await server.close();
}
