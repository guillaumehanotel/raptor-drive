// node tools/test-surface.mjs — survey data, without the renderer or a browser.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { Survey, FAR_SIDE, LEVELS, HEM, POINTS, id, sizeOf } = await server.ssrLoadModule('/src/survey.ts');
  const { SIDE, World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { bendAt, exposure, LEVEL_BEND, MASK_STRIDE } = await server.ssrLoadModule('/src/surface-masks.ts');
  for (const { pad, steps, cell } of LEVELS) {
    assert.ok(pad - steps >= 2, 'the two rings must be intact after the sand slides');
    const sample = f => bendAt(Float32Array.from({ length: 25 }, (_, k) => f(((k % 5) - 2) * cell, (Math.floor(k / 5) - 2) * cell)), 12, 5, cell);
    assert.equal(sample((x, z) => 0.25 * x - 0.125 * z), LEVEL_BEND);
    assert.ok(sample(x => -Math.abs(x) * 0.3) > 220);
    assert.ok(sample(x => Math.abs(x) * 0.3) < 36);
  }
  assert.equal(exposure(0, 0), 0.5);
  assert.equal(exposure(-0.7, 0.2), 1);
  assert.equal(exposure(0.7, -0.2), 0);

  // A crest along a tile edge, crossed by a band of contamination. The world returns one shared weights array.
  const weights = new Float64Array(6);
  const world = {
    gen: 5, landmarksNear: () => [],
    biomesAt(x) {
      weights[0] = Math.min(1, Math.max(0, 0.5 + x / 2048));
      weights[1] = 1 - weights[0];
      return weights;
    },
    place(x, z) {
      return { height: 130 - 0.27 * Math.abs(x) + 0.01 * z, rock: 0, salt: 0, heat: 0, trail: 0, gravel: 0, reserve: 0,
        mud: 0, width: 0, blight: Math.max(0, 1 - Math.abs(z - 32) / 32) };
    },
    relief(x, z) { this.biomesAt(2000); return this.place(x, z); },
  };
  const survey = new Survey(world);
  const coarse = survey.sheet(1, 0, 0), east = survey.sheet(0, 0, 0), west = survey.sheet(0, -1, 0);
  assert.equal(east.masks.length, MASK_STRIDE * POINTS);
  const at = (sheet, k) => sheet.masks.subarray(k * MASK_STRIDE, (k + 1) * MASK_STRIDE);
  for (let j = 0; j < SIDE; j++) {
    const edge = at(east, j * SIDE);
    assert.deepEqual(edge, at(west, (j + 1) * SIDE - 1));
    assert.ok(edge[0] > 220);
    if (!(j % 2)) assert.equal(edge[1], at(coarse, (j / 2) * SIDE)[0]);
    assert.equal(edge[2], Math.round(world.place(0, 2 * j).blight * 255));
  }
  HEM.forEach((k, n) => assert.deepEqual(at(east, SIDE * SIDE + n), at(east, k)));
  const old = new Survey({ ...world, gen: 4 }).sheet(0, 0, 0);
  assert.equal(old.masks.length, 0);
  assert.deepEqual(east.heights, old.heights);
  assert.deepEqual(east.sight, old.sight);
  assert.deepEqual(new Survey(world).sheet(0, 0, 0).masks, east.masks, 'independent of which level was requested first');

  for (const model of [world, new World(42, 5)]) {
    const survey = new Survey(model), a = survey.panorama(-1, 0), b = survey.panorama(0, 0);
    assert.deepEqual(new Survey(model).panorama(0, 0), b);
    for (let v = 0; v < FAR_SIDE; v++) for (const [name, stride] of [['heights', 1], ['slopes', 2], ['tones', 4]]) {
      const left = ((v + 1) * FAR_SIDE - 1) * stride, right = v * FAR_SIDE * stride;
      assert.deepEqual(a[name].subarray(left, left + stride), b[name].subarray(right, right + stride), name);
    }
    if (model === world) assert.notDeepEqual(a.tones.subarray(0, 3), b.tones.subarray(0, 3), 'the corners must not alias');
  }
  // Exercise the real frame selection without a renderer. A missing child leaves its quarter to the parent.
  const { Terrain, newProbe } = await server.ssrLoadModule('/src/terrain.ts');
  const { FADE } = await server.ssrLoadModule('/src/ground.ts');
  const grounds = LEVELS.map(() => new Map());
  const terrain = Object.assign(Object.create(Terrain.prototype), { here: { x: 15, y: 29 }, quarters: [], distances: [], grounds });
  grounds[0].set(id(0, 0), { sheet: east });
  const point = newProbe();
  assert.ok(terrain.probe(0, 32, point) && point.crest > 0.7 && point.cavity === 0 && point.blight === 1);
  assert.ok(terrain.probe(20, 0, point) && point.crest === 0 && point.blight === 0);
  for (const [level, sheets] of grounds.entries()) for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) {
    sheets.set(id(i, j), { sheet: { i, j, level, least: 0, most: 60 }, mesh: { visible: true, bounds: { copy() {} } }, mask: 15, chosen: {} });
  }
  FADE.uReach.value.set(280, 560, 1e6);
  for (const [x, z] of [[15, 29], [84, 55], [-100, 79], [0, 0]]) {
    terrain.here.x = x;
    terrain.here.y = z;
    terrain.arrange(Infinity);
    for (let a = -496; a < 512; a += 32) for (let b = -496; b < 512; b += 32) {
      let drawn = 0;
      for (const [level, sheets] of grounds.entries()) {
        const u = a / sizeOf(level), v = b / sizeOf(level), i = Math.floor(u), j = Math.floor(v);
        const g = sheets.get(id(i, j)), quarter = Math.floor((u - i) * 2) + 2 * Math.floor((v - j) * 2);
        if (g?.mesh.visible && (g.mask & (1 << quarter))) drawn++;
      }
      assert.equal(drawn, 1, 'a visible point has exactly one owner');
    }
    assert.ok(terrain.quarters.every(q => !q), 'discarded sheets must not be retained');
    grounds[0].delete(id(1, 0));
    if (x < 0) grounds[1].delete(id(-1, -1));
  }
  console.log('Surface masks, contamination, unchanged triangulation, horizon joints and frame selection OK');
} finally {
  await server.close();
}
