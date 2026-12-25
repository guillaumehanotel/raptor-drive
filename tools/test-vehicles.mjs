// How each vehicle drives, measured on the same made-up grounds: a flat slab, bumps and a steep ramp.
// Only the physics runs, on an empty page: no desert to load, nothing drawn.
// node tools/test-vehicles.mjs                                  all of them, saved in bench-results/vehicles.json
// CAR=citroen,gti TUNING='{"cornering":21}' node tools/test-vehicles.mjs     some of them, with other values
// AGAINST=before.json node tools/test-vehicles.mjs              says what changed, to the last digit
// OUT=before.json picks another file, RATINGS=1 writes the notes of the garage (src/ratings.ts)
// It fails when two vehicles drive too much alike.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { GARAGE } from './garage.mjs';

const PAGES = 4; // more of them wait for each other
const chosen = process.env.CAR ? process.env.CAR.split(',') : GARAGE;
const overrides = JSON.parse(process.env.TUNING || '{}');

/** Runs in the page: drives every vehicle of the list through all the scenes. */
async function drive({ cars, overrides }) {
  const { Vehicle } = await import('/src/vehicle.ts');
  const { Pod } = await import('/src/pod.ts');
  const { loadModel } = await import('/src/loading.ts');
  const { GRAVITY } = await import('/src/vehicle.ts');
  const { RAPIER, THREE } = await import('/bench-libraries.js');
  const profiles = await import('/src/profiles.ts').catch(() => null);
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  const terrain = {};

  const DT = 1 / 60, Y = 500, LANE = 400, DEG = Math.PI / 180;
  const NONE = { rock: 0, salt: 0, gravel: 0, heat: 0, asphalt: 0, dirt: 0, mud: 0, firm: 0, biomes: [1, 0, 0, 0, 0, 0] };
  const SAND = NONE, ROAD = { ...NONE, asphalt: 1, firm: 1 }, MUD = { ...NONE, mud: 1 };
  const flat = { height: () => Y, normal: () => [0, 1, 0] };
  const wave = (z) => (z < 40 ? 0 : 2.6 * (1 - Math.cos((z - 40) / 21)) + 0.25 * (1 - Math.cos((z - 40) / 6.3)));
  const bumps = { height: (x, z) => Y + wave(z), normal: (x, z) => { const s = (wave(z + 0.5) - wave(z - 0.5)), l = Math.hypot(1, s); return [0, 1 / l, -s / l]; } };
  const STEEP = 40 * DEG;
  const ramp = { height: (x, z) => Y + Math.max(0, z - 10) * Math.tan(STEEP), normal: (x, z) => (z < 10 ? [0, 1, 0] : [0, Math.cos(STEEP), -Math.sin(STEEP)]) };

  // The grounds, side by side.
  world.createCollider(RAPIER.ColliderDesc.cuboid(150, 1, 6000).setTranslation(0, Y - 1, 0).setFriction(0.8));
  const strip = (at, ground, length, step) => {
    const points = [], faces = [];
    for (let i = 0; i <= length / step; i++) {
      const z = i * step - 60;
      for (const x of [-150, 150]) points.push(at + x, ground.height(0, z), z);
      if (i) { const k = 2 * i; faces.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
    world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points), new Uint32Array(faces)).setFriction(0.8));
  };
  strip(LANE, bumps, 1500, 0.5);
  strip(2 * LANE, ramp, 200, 10);

  let ground = flat, surface = SAND;
  terrain.height = (x, z) => ground.height(x, z);
  terrain.normal = (x, z) => new THREE.Vector3(...ground.normal(x, z));
  terrain.deck = () => undefined;
  terrain.surface = () => surface;
  terrain.slick = () => 0;
  terrain.blocked = () => false;
  terrain.throughArch = () => false;

  const reports = {};
  for (const car of cars) {
    if (profiles) profiles.PROFILES[car] = { ...profiles.PROFILES[car], ...overrides };
    const gltf = await loadModel(`${car}.glb`);
    const pod = car === 'teemto' ? new Pod(gltf) : null;
    const v = new Vehicle(pod?.model ?? gltf.scene, world, terrain, car, pod);
    const { chassis } = v;
    const step = (input = {}) => { v.update({ throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false, ...input }, DT); world.step(); };
    const pose = () => { const { x, y, z, w } = chassis.rotation(); return { heading: Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)), up: 1 - 2 * (x * x + z * z) }; };
    const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const kmh = () => Math.hypot(chassis.linvel().x, chassis.linvel().z) * 3.6;
    const place = (on, soil, speed = 0, lane = 0, lift = 0, climb = 0) => {
      [ground, surface] = [on, soil];
      chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      chassis.setTranslation({ x: lane, y: Y, z: 0 }, true);
      chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      v.reset();
      v.megaLeft = 0;
      for (let i = 0; i < 90; i++) step({ handbrake: true });
      const rest = chassis.translation().y;
      if (lift) chassis.setTranslation({ x: lane, y: rest + lift, z: 0 }, true);
      chassis.setLinvel({ x: 0, y: climb, z: speed / 3.6 }, true);
      return rest - Y;
    };
    const r = {};
    r.rest = place(flat, SAND);

    // Straight ahead
    let t = 0;
    for (; t < 24; t += DT) { step({ throttle: 1 }); if (kmh() >= 50) r.to50 ??= t; if (kmh() >= 100) r.to100 ??= t; }
    r.sand = kmh();
    place(flat, ROAD); for (t = 0; t < 20; t += DT) step({ throttle: 1 }); r.road = kmh();
    place(flat, MUD); for (t = 0; t < 8; t += DT) step({ throttle: 1 }); r.mud = kmh();
    place(flat, SAND); for (t = 0; t < 14; t += DT) { step({ throttle: 1, boost: true }); if (kmh() >= 200) r.boost200 ??= t; } r.boost = kmh();
    place(flat, SAND, 200); for (t = 0; t < 8; t += DT) { v.megaLeft = 9; step({ throttle: 1, boost: true }); } r.mega = kmh();
    place(flat, SAND, 100);
    const from = chassis.translation().z;
    for (t = 0; t < 12 && kmh() > 3; t += DT) step({ reverse: 1 });
    r.brake = chassis.translation().z - from;

    // Turning, speed held
    for (const pace of [15, 40, 100]) {
      place(flat, SAND, pace);
      let last = null, turned = 0, path = 0, lean = 0;
      const rates = [];
      for (t = 0; t < 2.4; t += DT) {
        const { x, y, z } = chassis.linvel(), hold = pace / 3.6 / Math.max(1, Math.hypot(x, z));
        chassis.setLinvel({ x: x * hold, y, z: z * hold }, true);
        step({ steer: 1 });
        const w = chassis.linvel(), way = Math.atan2(w.x, w.z);
        rates.push(last === null ? 0 : Math.abs(turnOf(way - last)) / DT);
        if (t > 1.2) { turned += rates.at(-1) * DT; path += Math.hypot(w.x, w.z) * DT; }
        last = way;
        lean = Math.max(lean, Math.abs(v.rider ? v.bank : v.lean.roll));
      }
      r[`radius${pace}`] = path / turned;
      if (pace === 100) {
        const steady = rates.slice(-30).reduce((a, b) => a + b) / 30;
        r.response = rates.findIndex((rate) => rate > 0.63 * steady) * DT;
        r.roll = lean / DEG;
      }
    }
    place(flat, SAND, 90);
    let n = 0; r.slip = 0; r.slide = 0;
    for (t = 0; t < 4; t += DT) { step({ throttle: 1, steer: 1, handbrake: t < 1 }); if (t > 2.5) { n++; r.slip += Math.abs(v.slipAngle) / DEG; r.slide += kmh(); } }
    r.slip /= n; r.slide /= n;

    // Falling, bumps, steep ramp, somersault
    place(flat, SAND, 0, 0, 2);
    r.settle = 0;
    for (t = 0; t < 5; t += DT) { step(); if (Math.abs(chassis.translation().y - Y - r.rest) + Math.abs(v.lean.heave) > 0.02) r.settle = t; }
    let air = 0; n = 0; r.high = 0; r.upright = 1;
    for (const pace of [110, 160, 210]) {
      place(bumps, SAND, pace, LANE);
      for (t = 0; t < 5; t += DT) {
        const { x, y, z } = chassis.linvel(), hold = Math.max(pace / 3.6 / Math.max(1, Math.hypot(x, z)), 1); // the same pace for all, faster if it can
        chassis.setLinvel({ x: x * hold, y, z: z * hold }, true);
        step({ throttle: 1 }); n++;
        if (!v.wheelContacts.some(Boolean)) air++;
        const p = chassis.translation(); r.high = Math.max(r.high, p.y - ground.height(p.x, p.z)); r.upright = Math.min(r.upright, pose().up);
      }
    }
    r.air = (100 * air) / n;
    place(ramp, SAND, 15, 2 * LANE);
    r.climb = 0;
    for (t = 0; t < 7; t += DT) { step({ throttle: 1 }); r.climb = Math.max(r.climb, chassis.translation().y - Y); }
    place(flat, SAND, 100, 0, 1, 24);
    r.flip = 0;
    for (t = 0; t < 2.6; t += DT) { step({ reverse: t > 0.1 ? 1 : 0 }); r.flip = Math.max(r.flip, Math.abs(v.flipped) / DEG); }
    // Hard use: it must end on its wheels.
    place(flat, SAND, 130);
    r.steady = 1;
    for (t = 0; t < 5; t += DT) { step({ throttle: 1, steer: Math.sin(t * 5) > 0 ? 1 : -1 }); r.steady = Math.min(r.steady, pose().up); }

    // A wall of crates, as heavy as those of the game.
    place(flat, SAND, 100);
    const crates = Array.from({ length: 9 }, (_, i) => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(((i % 3) - 1) * 1.15, Y + 0.56 + 1.12 * Math.floor(i / 3), 14));
      world.createCollider(RAPIER.ColliderDesc.cuboid(0.55, 0.55, 0.55).setDensity(45).setFriction(0.8), body);
      return body;
    });
    r.leap = 0;
    for (t = 0; t < 1.5; t += DT) { step(); r.leap = Math.max(r.leap, chassis.translation().y - Y); }
    r.ram = kmh();
    for (const body of crates) world.removeRigidBody(body);

    reports[car] = r;
    world.removeVehicleController(v.controller);
    world.removeRigidBody(chassis);
  }
  return reports;
}

const server = await createServer({
  server: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
  plugins: [{
    name: 'bench-libraries', // the same copies as the game
    resolveId: (id) => (id === '/bench-libraries.js' ? id : null),
    load: (id) => (id === '/bench-libraries.js' ? "import RAPIER from '@dimforge/rapier3d-compat'; import * as THREE from 'three'; export { RAPIER, THREE };" : null),
  }],
});
await server.listen();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
let reports = {};
try {
  const shares = Array.from({ length: Math.min(PAGES, chosen.length) }, (_, i) => chosen.filter((_, k) => k % PAGES === i));
  const parts = await Promise.all(shares.map(async (cars) => {
    const page = await browser.newPage({ viewport: { width: 160, height: 90 } });
    page.on('pageerror', (e) => console.error('page error:', e.message));
    await page.route('**/bench.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><script type="module" src="/@vite/client"></script>' }));
    await page.goto(`${server.resolvedUrls.local[0]}bench.html`);
    return page.evaluate(drive, { cars, overrides });
  }));
  const all = Object.assign({}, ...parts);
  reports = Object.fromEntries(chosen.map((car) => [car, all[car]]));
} finally {
  await browser.close();
  await server.close();
}

const DIGITS = { rest: 3, to50: 1, to100: 1, boost200: 1, response: 2, settle: 1, upright: 2, steady: 2, high: 1, leap: 1 };
const shown = (r) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x === undefined ? null : +x.toFixed(DIGITS[k] ?? 0)]));
console.table(Object.fromEntries(Object.entries(reports).map(([car, r]) => [car, shown(r)])));

const out = process.env.OUT ?? 'bench-results/vehicles.json';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(reports, null, 1));

if (process.env.AGAINST) {
  const before = JSON.parse(readFileSync(process.env.AGAINST, 'utf8'));
  let changes = 0;
  for (const [car, r] of Object.entries(reports)) {
    const moved = Object.keys(r).filter((k) => r[k] !== before[car]?.[k]);
    changes += moved.length;
    if (moved.length) console.log(car, moved.map((k) => `${k} ${before[car]?.[k]} → ${r[k]}`).join(', '));
  }
  console.log(changes ? `${changes} mesures ont changé` : 'Aucune mesure n’a changé');
}

// Two vehicles are told apart by at least two measures that differ by a quarter.
const FELT = ['to50', 'road', 'mud', 'boost', 'brake', 'radius15', 'radius40', 'radius100', 'response', 'roll', 'slip', 'settle', 'air', 'climb', 'flip', 'ram'];
const apart = (a, b) => FELT.filter((k) => { const [x, y] = [a[k] ?? 60, b[k] ?? 60]; return Math.max(x, y) > 1.25 * Math.min(x, y); });
const cars = Object.keys(reports);
const pairs = cars.flatMap((a, i) => cars.slice(i + 1).map((b) => ({ pair: `${a} / ${b}`, differences: apart(reports[a], reports[b]) }))).sort((a, b) => a.differences.length - b.differences.length);
if (pairs.length) console.log('Les plus proches :', pairs.slice(0, 4).map(({ pair, differences }) => `${pair} (${differences.join(', ')})`).join(' ; '));
if (pairs[0]?.differences.length < 2) process.exitCode = 1;

if (process.env.RATINGS && cars.length === GARAGE.length) {
  /** 1 to 10 between the worst and the best of the garage, in proportions: twice as fast counts the same everywhere. */
  const rate = (of) => {
    const values = cars.map((car) => Math.log(of(reports[car]))), [low, high] = [Math.min(...values), Math.max(...values)];
    return Object.fromEntries(cars.map((car, i) => [car, (values[i] - low) / (high - low)]));
  };
  const mean = (...parts) => {
    const mix = cars.map((car) => parts.reduce((sum, part) => sum + part[car], 0)), [low, high] = [Math.min(...mix), Math.max(...mix)];
    return cars.map((_, i) => 1 + Math.round((9 * (mix[i] - low)) / (high - low)));
  };
  const columns = [
    mean(rate((r) => r.road), rate((r) => r.boost)),
    mean(rate((r) => 1 / r.to50), rate((r) => 1 / (r.boost200 ?? 14))),
    mean(rate((r) => 1 / r.radius40), rate((r) => 1 / r.radius100), rate((r) => 1 / r.brake)),
    mean(rate((r) => r.mud / r.road), rate((r) => r.sand / r.road), rate((r) => r.climb), rate((r) => 1 / (r.air + 5))),
    mean(rate((r) => r.flip), rate((r) => r.flip), rate((r) => r.air + 5)),
  ];
  writeFileSync('src/ratings.ts', `import type { Car } from './vehicle';

/** Out of 10, in this order. Written by \`RATINGS=1 node tools/test-vehicles.mjs\`, never by hand. */
export const RATED = ['Vitesse', 'Accélération', 'Maniabilité', 'Tout-terrain', 'Cascades'] as const;
export const RATINGS: Partial<Record<Car, readonly number[]>> = {
${cars.map((car, i) => `  ${car}: [${columns.map((column) => column[i]).join(', ')}],`).join('\n')}
};
`);
}
