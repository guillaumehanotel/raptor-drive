// Drives the truck through the real game physics, without drawing, and reports how it behaves:
// jumps and rollovers in both handlings, then the top speeds of the boost and what a somersault earns.
// CAR=impala picks another vehicle than the Ranger.
// Needs Chromium: npx playwright install chromium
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
  await page.waitForFunction(() => window.__game || document.querySelector('#loading-text')?.textContent.startsWith('Erreur'), null, { timeout: 300000 });
  const report = await page.evaluate(async (overrides) => {
    const { FREE } = await import('/src/handling.ts');
    Object.assign(FREE, overrides);
    const { vehicle, world, terrain, renderer } = window.__game;
    renderer.setAnimationLoop(null);
    const DT = 1 / 60;
    const idle = { throttle: 0, reverse: 0, steer: 0, handbrake: false };
    const up = () => {
      const { x, z } = vehicle.chassis.rotation();
      return 1 - 2 * (x * x + z * z);
    };
    const step = (input) => {
      vehicle.update({ ...idle, ...input }, DT);
      world.step();
      vehicle.capture();
      vehicle.sync(1);
    };
    /** Runs `keys(t)` for `time` seconds and follows how far the truck turned around each of its axes. */
    const run = (time, keys) => {
      const turned = { pitch: 0, yaw: 0, roll: 0 };
      let [minUp, landed, righted, maxView, view, top] = [1, null, null, 0, vehicle.viewHeading, -Infinity];
      for (let t = 0; t < time; t += DT) {
        step(keys(t));
        const r = vehicle.chassis.rotation();
        const w = vehicle.chassis.angvel();
        // World spin into the axes of the truck: q* w q
        const [qx, qy, qz, qw] = [-r.x, -r.y, -r.z, r.w];
        const [tx, ty, tz] = [2 * (qy * w.z - qz * w.y), 2 * (qz * w.x - qx * w.z), 2 * (qx * w.y - qy * w.x)];
        turned.pitch += (w.x + qw * tx + qy * tz - qz * ty) * DT;
        turned.yaw += (w.y + qw * ty + qz * tx - qx * tz) * DT;
        turned.roll += (w.z + qw * tz + qx * ty - qy * tx) * DT;
        minUp = Math.min(minUp, up());
        top = Math.max(top, vehicle.chassis.translation().y);
        const wheels = vehicle.wheelContacts.filter(Boolean).length;
        if (landed === null && wheels) landed = t;
        if (up() > 0.8 && wheels >= 3) righted ??= t; else righted = null;
        maxView = Math.max(maxView, Math.abs(Math.atan2(Math.sin(vehicle.viewHeading - view), Math.cos(vehicle.viewHeading - view))));
        view = vehicle.viewHeading;
      }
      const deg = (a) => Math.round((a * 180) / Math.PI);
      const s = (t) => (t === null ? 'never' : `${t.toFixed(2)} s`);
      return {
        pitch: deg(turned.pitch), yaw: deg(turned.yaw), roll: deg(turned.roll), lowestUp: +minUp.toFixed(2), finalUp: +up().toFixed(2),
        firstWheel: s(landed), onWheelsSince: s(righted), speed: +vehicle.speed.toFixed(1), viewJump: deg(maxView),
      };
    };
    const place = ({ height = 0, speed = 0, climb = 0, rotation = null }) => {
      vehicle.chassis.setTranslation({ x: 0, y: 0, z: 0 }, true);
      vehicle.chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); // reset() keeps the heading
      vehicle.reset();
      for (let i = 0; i < 60; i++) step({ handbrake: true });
      const t = vehicle.chassis.translation();
      vehicle.chassis.setTranslation({ x: t.x, y: t.y + height, z: t.z }, true);
      if (rotation) vehicle.chassis.setRotation(rotation, true);
      const h = vehicle.drawnHeading;
      vehicle.chassis.setLinvel({ x: Math.sin(h) * speed, y: climb, z: Math.cos(h) * speed }, true);
    };
    const ROOF = { x: 0, y: 0, z: 1, w: 0 }; // rolled by half a turn
    const BACKWARD_ROOF = { x: 1, y: 0, z: 0, w: 0 }; // pitched by half a turn
    const SIDE = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const JUMP = { height: 1, speed: 25, climb: 11 };
    const scenes = {
      'on the roof, still': [{ height: 2, rotation: ROOF }, 5, () => ({})],
      'on the side, still': [{ height: 1.5, rotation: SIDE }, 5, () => ({})],
      'on the roof at 25 m/s, nose backward': [{ height: 2.5, speed: 25, rotation: BACKWARD_ROOF }, 5, () => ({ throttle: 1 })],
      'jump, no key': [JUMP, 4, () => ({})],
      'jump, throttle held since the ramp': [JUMP, 4, () => ({ throttle: 1 })],
      'jump, reverse tapped 0.2 s': [JUMP, 5, (t) => ({ reverse: t > 0.1 && t < 0.3 ? 1 : 0 })],
      'jump, left tapped 0.2 s': [JUMP, 5, (t) => ({ steer: t > 0.1 && t < 0.3 ? 1 : 0 })],
      'jump, reverse held 0.5 s': [JUMP, 5, (t) => ({ reverse: t > 0.1 && t < 0.6 ? 1 : 0 })],
      'jump, reverse held': [JUMP, 5, (t) => ({ reverse: t > 0.1 && t < 1.5 ? 1 : 0 })],
      'big jump, reverse held 2 s': [{ ...JUMP, climb: 18 }, 6, (t) => ({ reverse: t > 0.1 && t < 2.1 ? 1 : 0 })],
      'jump, throttle pressed in the air': [JUMP, 5, (t) => ({ throttle: t > 0.1 && t < 1.5 ? 1 : 0 })],
      'jump, left held': [JUMP, 5, (t) => ({ steer: t > 0.1 && t < 1.5 ? 1 : 0 })],
      'jump, handbrake + left': [JUMP, 5, (t) => ({ steer: t > 0.1 && t < 1.5 ? 1 : 0, handbrake: t > 0.1 && t < 1.5 })],
      'full lock at 25 m/s': [{ speed: 25 }, 8, () => ({ throttle: 1, steer: 1 })],
      'slalom at 35 m/s': [{ speed: 35 }, 5, (t) => ({ throttle: 1, steer: Math.sin(t * 5) > 0 ? 1 : -1 })],
    };
    const report = {};
    for (const handling of vehicle.setHandling ? ['default', 'free'] : ['default']) {
      vehicle.setHandling?.(handling);
      report[handling] = Object.fromEntries(Object.entries(scenes).map(([name, [start, time, keys]]) => {
        place(start);
        return [name, run(time, keys)];
      }));
    }
    // Boost: top speeds, a boosted jump, and the stronger boost a landed somersault gives.
    vehicle.setHandling?.('free');
    const kmh = () => Math.round(vehicle.speed * 3.6);
    const load = async () => {
      const done = terrain.ready(250);
      const timer = setInterval(() => { const t = vehicle.chassis.translation(); terrain.follow(t.x, t.z); }, 4);
      await done;
      clearInterval(timer);
    };
    /** Drives for `time` s while the desert loads ahead, as the game loop does. */
    const drive = async (time, keys) => {
      let [sunk, lowestUp, waited, n, fastest, crashed] = [0, 1, 0, 0, 0, null];
      for (let t = 0; t < time; t += DT, n++) {
        if (n % 15 === 0) {
          const before = performance.now();
          await load();
          waited += performance.now() - before;
        }
        step(keys(t));
        const p = vehicle.chassis.translation();
        fastest = Math.max(fastest, kmh());
        if (crashed === null && up() < 0.5) crashed = `${t.toFixed(1)} s, ${(Math.hypot(p.x, p.z) / 1000).toFixed(2)} km`;
        sunk = Math.max(sunk, terrain.height(p.x, p.z) - p.y);
        lowestUp = Math.min(lowestUp, up());
      }
      const p = vehicle.chassis.translation();
      return { fastestKmh: fastest, crashed, kmh: kmh(), km: +(Math.hypot(p.x, p.z) / 1000).toFixed(2), deepestUnderGround: +sunk.toFixed(2), lowestUp: +lowestUp.toFixed(2), loadingShare: +(waited / 1000 / time).toFixed(2) };
    };
    /** Back to the start, with its ground loaded before the truck is dropped on it. */
    const home = async (start) => {
      vehicle.chassis.setTranslation({ x: 0, y: terrain.height(0, 0) + 3, z: 0 }, true);
      vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      await load();
      place(start);
    };
    const boost = {};
    await home({ speed: 60 });
    vehicle.megaLeft = 0;
    boost['boost held 30 s'] = await drive(30, () => ({ boost: true }));
    await home({ speed: 60 });
    boost['mega boost held 20 s'] = await drive(20, () => { vehicle.megaLeft = 15; return { boost: true }; });
    await home({});
    const figures = {};
    const jump = (name, start, time, keys) => {
      place(start);
      vehicle.megaLeft = 0;
      const from = vehicle.chassis.translation().z;
      let landedAt = null;
      let counted = 0;
      const result = run(time, (t) => {
        if (Math.abs(vehicle.flipped) > Math.abs(counted)) counted = vehicle.flipped;
        if (landedAt === null && t > 0.3 && vehicle.wheelContacts.some(Boolean)) landedAt = vehicle.chassis.translation().z - from;
        return keys(t);
      });
      figures[name] = { pitch: result.pitch, finalUp: result.finalUp, flight: landedAt === null ? 'never' : `${Math.round(landedAt)} m`, megaLeft: +vehicle.megaLeft.toFixed(1), counted: Math.round(counted * 57.3) };
    };
    const HIGH = { height: 1, speed: 30, climb: 20 };
    const HIGHER = { ...HIGH, climb: 28 }; // about 4 s in the air: a whole somersault takes 3.6 s
    jump('jump, no boost', HIGH, 6, () => ({}));
    jump('jump, boost held', HIGH, 6, () => ({ boost: true }));
    jump('backflip, reverse held 3.6 s', HIGHER, 8, (t) => ({ reverse: t > 0.1 && t < 3.7 ? 1 : 0 }));
    jump('backflip let go too early, reverse held 2.6 s', HIGHER, 8, (t) => ({ reverse: t > 0.1 && t < 2.7 ? 1 : 0 }));
    jump('frontflip, throttle pressed 3.6 s in the air', HIGHER, 8, (t) => ({ throttle: t > 0.1 && t < 3.7 ? 1 : 0 }));
    jump('half backflip, reverse held 1.4 s', { ...HIGH, climb: 11 }, 8, (t) => ({ reverse: t > 0.1 && t < 1.5 ? 1 : 0 }));
    jump('barrel roll, left held 3 s', HIGHER, 8, (t) => ({ steer: t > 0.1 && t < 3.1 ? 1 : 0 }));
    jump('frontflip, throttle held since the ramp', HIGHER, 8, () => ({ throttle: 1 }));
    jump('short jump, throttle held since the ramp', { ...HIGH, climb: 11 }, 6, () => ({ throttle: 1 }));
    jump('backflip, reverse held since the ramp', HIGHER, 8, (t) => ({ reverse: t < 3.7 ? 1 : 0 }));
    jump('fast small bump, throttle held', { speed: 70, climb: 6 }, 3, () => ({ throttle: 1 }));
    return { ...report, boost, figures, megaBoostTime: vehicle.tuning.megaBoostTime };
  }, JSON.parse(process.env.FREE || '{}')); // FREE='{"centerOfMass":0.5}' tries other values
  const { megaBoostTime, ...tables } = report;
  for (const [handling, scenes] of Object.entries(tables)) {
    console.log(`\n${handling}`);
    console.table(scenes);
  }
} finally {
  await browser.close();
  await server.close();
}
