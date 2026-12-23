// The levels of the ground: they meet without a gap, whatever was asked before. Run with node tools/test-levels.mjs.
// No GPU or browser required, one process per world.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

const WORLDS = ['177:3', '42:3', '9:2', '4:1'];

if (process.argv[2]) {
  globalThis.location = new URL('http://localhost/');
  const [seed, gen] = process.argv[2].split(':').map(Number);
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { CELLS, SIDE, World } = await server.ssrLoadModule('/src/worldgen.ts'), { DAY, HEM, LEVELS, POINTS, Survey } = await server.ssrLoadModule('/src/survey.ts');
    const a = new Survey(new World(seed, gen)), b = new Survey(new World(seed, gen)), last = SIDE - 1, at = (u, v) => v * SIDE + u;
    /** Everything drawn at a point: what the level itself says, or what it turns into. */
    const read = (sheet, k, above) => [sheet.heights[k * 2 + above], sheet.slopes[k * 4 + above * 2], sheet.slopes[k * 4 + above * 2 + 1]];
    /** Minutes between two shadows. Each square sees the sand slide around it on its own margin only: it may differ, by little. */
    const apart = (a, k, b, q, n) => (Math.abs(a.light[k * 4 + n] - b.light[q * 4 + n]) / DAY) * 60;
    const paint = (sheet, k) => [...sheet.surface.subarray(k * 4, k * 4 + 4), ...(sheet.routes.length ? sheet.routes.subarray(k * 4, k * 4 + 4) : [0, 0, 0, 0]), sheet.trail[k], ...(sheet.biomes.length ? sheet.biomes.subarray(k * 8, k * 8 + 6) : [0, 1, 2, 3, 4, 5].map((n) => (n === sheet.climate ? 255 : 0)))];
    const shadows = [];
    let places = 0;
    for (const [i, j] of [[0, 0], [3, -2], [-5, 7], [11, 4]]) {
      const root = a.sheet(2, i, j);
      // The finest ground first for the second one: nothing may depend on the order.
      const fine = b.sheet(0, i * 4 + 1, j * 4 + 2), middle = b.sheet(1, i * 2, j * 2 + 1);
      assert.deepEqual(b.sheet(2, i, j), root, 'the coarse ground depends on what was asked before');
      assert.deepEqual(a.sheet(1, i * 2, j * 2 + 1), middle);
      assert.deepEqual(a.sheet(0, i * 4 + 1, j * 4 + 2), fine);
      for (const [level, sheet, east, south] of [[2, root, a.sheet(2, i + 1, j), a.sheet(2, i, j + 1)], [1, middle, a.sheet(1, i * 2 + 1, j * 2 + 1), a.sheet(1, i * 2, j * 2 + 2)], [0, fine, a.sheet(0, i * 4 + 2, j * 4 + 2), a.sheet(0, i * 4 + 1, j * 4 + 3)]]) {
        for (let k = 0; k <= last; k++) for (const [mine, other, theirs] of [[at(last, k), east, at(0, k)], [at(k, last), south, at(k, 0)]]) {
          for (const above of [0, 1]) assert.deepEqual(read(sheet, mine, above), read(other, theirs, above), `level ${level}: two neighbours apart`);
          assert.deepEqual(paint(sheet, mine), paint(other, theirs), `level ${level}: two colors`);
          for (let n = 0; n < 4; n++) shadows.push(apart(sheet, mine, other, theirs, n));
          places++;
        }
        assert.ok(sheet.heights.length === POINTS * 2 && sheet.least <= sheet.most && sheet.heights.every((h) => h >= sheet.least && h <= sheet.most));
        HEM.forEach((k, n) => assert.equal(sheet.heights[(SIDE * SIDE + n) * 2], sheet.heights[k * 2]));
      }
      // What a level turns into is the very shape of the level above.
      for (const [sheet, above, left, top] of [[fine, middle, 1, 0], [middle, root, 0, 1]]) for (let v = 0; v <= last; v++) for (let u = 0; u <= last; u++) {
        const height = (x, y) => above.heights[at(x, y) * 2], x = left * 32 + u / 2, y = top * 32 + v / 2, [p, q] = [Math.floor(x), Math.floor(y)];
        const wanted = u & v & 1 ? (height(p + 1, q) + height(p, q + 1)) / 2 : u & 1 ? (height(p, q) + height(p + 1, q)) / 2 : v & 1 ? (height(p, q) + height(p, q + 1)) / 2 : height(p, q);
        assert.ok(Math.abs(sheet.heights[at(u, v) * 2 + 1] - wanted) < 1e-3, 'a level turns into something else than the one above');
      }
    }
    // Driven on: the finest ground is the world itself wherever no sand can slide.
    const sheet = a.sheet(0, 0, 0), world = new World(seed, gen);
    for (let v = 0; v <= last; v += 4) for (let u = 0; u <= last; u += 4) {
      const p = world.place(u * LEVELS[0].cell, v * LEVELS[0].cell);
      if (p.reserve === 1) assert.ok(Math.abs(sheet.heights[at(u, v) * 2] - p.height) < 1e-3, 'the road is not where the world says');
    }
    // Rocks throw their own shadow, no fatter and no thinner: looked for again here step by step, wherever the relief leaves the sun.
    const { distanceTo } = await server.ssrLoadModule('/src/landmarks.ts'), { sunDirection } = await server.ssrLoadModule('/src/sun.ts'), bare = new Survey(new World(seed, gen)), rocks = new Set();
    bare.shade = () => {};
    for (let n = 0; n < 900 && rocks.size < 3; n++) for (const l of a.world.landmarksNear(Math.round(Math.cos(n * 2.4) * 4 * Math.sqrt(n)), Math.round(Math.sin(n * 2.4) * 4 * Math.sqrt(n)))) rocks.add(l);
    let shaded = 0, wrong = 0;
    for (const l of rocks) for (const [cx, cz] of [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [Math.floor(l.x / 128) + i, Math.floor(l.z / 128) + j]))) {
      const ground = a.draft(0, cx, cz), relief = bare.draft(0, cx, cz).light, distance = distanceTo(l);
      for (const hour of [6.4, 17.6]) for (let v = 1; v < last; v += 3) for (let u = 1; u < last; u += 3) {
        const x = (cx * CELLS + u) * 2, z = (cz * CELLS + v) * 2, k = at(u, v) * 2, dark = (light) => (hour < 12 ? light[k] > hour : light[k + 1] < hour);
        if (Math.hypot(x - l.x, z - l.z) > 125 || dark(relief)) continue;
        const sun = sunDirection(hour), y = ground.heights[at(u, v)] + 0.2;
        let hidden = false;
        for (let t = 0.5, d = 0; t < 300 && !hidden; t += Math.max(0.1, d * 0.5)) hidden = (d = distance(x + sun.x * t, y + sun.y * t, z + sun.z * t)) < 0.025 * t + 0.05;
        shaded += Number(hidden);
        wrong += Number(hidden !== dark(ground.light));
      }
    }
    // Two hours a day per point cannot tell everything: along its edges, a good shadow is wrong for one place in five.
    assert.ok(shaded > 60 && wrong < shaded * 0.3, `${wrong} places on the wrong side of the shadow of a rock, for ${shaded} in it`);
    shadows.sort((x, y) => x - y);
    assert.ok(shadows[Math.floor(shadows.length * 0.995)] < 1 && shadows.at(-1) < 15, `shadows ${shadows.at(-1).toFixed(1)} min apart`);
    console.log(`world ${seed}, gen ${gen}: ${places} joints, shadows at most ${shadows.at(-1).toFixed(1)} min apart, ${wrong} wrong around ${rocks.size} rocks for ${shaded} in their shade`);
  } finally {
    await server.close();
  }
} else {
  const codes = await Promise.all(WORLDS.map((world) => new Promise((done) => fork(process.argv[1], [world]).on('exit', done))));
  if (codes.some(Boolean)) process.exit(1);
  console.log('Levels OK');
}
