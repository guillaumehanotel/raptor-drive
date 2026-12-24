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
    const { CELLS, SIDE, World } = await server.ssrLoadModule('/src/worldgen.ts'), { DAY, HEM, LEVELS, POINTS, Survey } = await server.ssrLoadModule('/src/survey.ts'), { facets, ROOM } = await server.ssrLoadModule('/src/facets.ts');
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
    // The triangles chosen for an eye: no hole, nothing twice, never far from the true shape, and the very ground one drives on close by.
    const CORE = SIDE * SIDE, into = new Uint16Array(ROOM), on = (k) => (k < CORE ? k : HEM[k - CORE]), column = (k) => on(k) % SIDE, row = (k) => Math.floor(on(k) / SIDE), near = 32, halfPoint = 0.0005; // m, and rad
    const spots = [[0.5, 0.5], [0, 0.5], [0.5, 0], [1 / 3, 1 / 3], [0.1, 0.45], [0.45, 0.1], [0.6, 0.2], [0.2, 0.6]], most = 2 * CELLS * CELLS;
    let chosen = 0, whole = 0, worst = 0;
    for (const level of [0, 1, 2]) for (const [i, j] of [[0, 0], [-3, 5], [6, -2]]) {
      const { heights, sight } = a.sheet(level, i, j), { cell } = LEVELS[level];
      const ground = (x, z, above) => { // on the triangles one drives on
        const u = Math.min(CELLS - 1, Math.floor(x)), v = Math.min(CELLS - 1, Math.floor(z)), s = x - u, t = z - v, h = (p, q) => heights[at(p, q) * 2 + above];
        return s + t <= 1 ? h(u, v) + (h(u + 1, v) - h(u, v)) * s + (h(u, v + 1) - h(u, v)) * t : h(u + 1, v + 1) + (h(u, v + 1) - h(u + 1, v + 1)) * (1 - s) + (h(u + 1, v) - h(u + 1, v + 1)) * (1 - t);
      };
      for (const [mask, x, z] of [[15, 20, 30], [15, -90, 10], [1, 200, 200], [6, 40, -60], [11, 70, 70], [7, -5, 64], [12, 32, 0]]) {
        const count = facets(sight, mask, { x, z, cell, slack: 0, near, blur: 1 }, into), open = new Set();
        let area = 0, hanging = 0;
        for (let k = 0; k < count; k += 3) {
          const three = [...into.subarray(k, k + 3)], [p, q, r] = three;
          if (three.some((c) => c >= CORE)) { // behind an edge, going down
            hanging++;
            assert.ok(three.filter((c) => c < CORE).length && new Set(three.map(column)).size * new Set(three.map(row)).size === 2, 'a triangle hangs somewhere else than behind an edge');
            continue;
          }
          const twice = (column(r) - column(p)) * (row(q) - row(p)) - (column(q) - column(p)) * (row(r) - row(p));
          assert.ok(twice > 0, 'a triangle upside down');
          area += twice / 2;
          for (const [from, to] of [[p, q], [q, r], [r, p]]) if (!open.delete(`${to} ${from}`)) open.add(`${from} ${to}`);
          for (const [s, t] of spots) {
            const [u, v] = [column, row].map((c) => c(p) + (c(q) - c(p)) * s + (c(r) - c(p)) * t), away = Math.hypot(u - x, v - z) * cell;
            for (const above of [0, 1]) {
              const h = three.map((c) => heights[c * 2 + above]), off = Math.abs(h[0] + (h[1] - h[0]) * s + (h[2] - h[0]) * t - ground(u, v, above));
              if (away < near - 1.5 * cell) assert.ok(off < 1e-3, 'the ground drawn is not the one driven on');
              worst = Math.max(worst, off / away / halfPoint);
            }
          }
        }
        assert.equal(area, (CELLS / 2) ** 2 * [1, 2, 4, 8].filter((bit) => mask & bit).length, 'a hole, or ground drawn twice');
        for (const edge of open) {
          const [p, q] = edge.split(' ').map(Number);
          assert.ok([column, row].some((c) => c(p) === c(q) && c(p) % (CELLS / 2) === 0), 'a hole between two triangles');
        }
        assert.equal(hanging, open.size * 2, 'nothing hides the joint');
        assert.ok(count <= ROOM);
        if (mask === 15) [chosen, whole] = [chosen + count / 3 - hanging, whole + most];
      }
      assert.equal(facets(sight, 15, { x: 32, z: 32, cell, slack: 1e4, near, blur: 1 }, into), ROOM - (4 * 4 - 8) * (CELLS / 2) * 6, 'not everything is there when all of it is close');
    }
    assert.ok(worst < 2, `the ground drawn is ${worst.toFixed(1)} half points off`);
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
    console.log(`world ${seed}, gen ${gen}: ${places} joints, shadows at most ${shadows.at(-1).toFixed(1)} min apart, ${wrong} wrong around ${rocks.size} rocks for ${shaded} in their shade, ${Math.round((100 * chosen) / whole)} % of the triangles, ${worst.toFixed(1)} half points off at most`);
  } finally {
    await server.close();
  }
} else {
  const codes = await Promise.all(WORLDS.map((world) => new Promise((done) => fork(process.argv[1], [world]).on('exit', done))));
  if (codes.some(Boolean)) process.exit(1);
  console.log('Levels OK');
}
