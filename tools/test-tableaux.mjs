// Deterministic discovery, real matching terrain, and points of departure. No browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
globalThis.location = new URL('http://localhost/?seed=177&gen=5&look=contrast');
const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { SPAN, sculpt } = await server.ssrLoadModule('/src/tableaux.ts');
  const { CLIMATES } = await server.ssrLoadModule('/src/atlas.ts');
  const world = new World(177, 5);
  for (const [seed, x, z] of [[177, -1166.629, 3357.126], [42, -5713.475, -670.049], [7, 2111.365, -1316.884]]) {
    const w = seed === 177 ? world : new World(seed, 5);
    console.log(seed, w.offsetX, w.offsetZ);
    assert.ok(Math.hypot(w.offsetX - x, w.offsetZ - z) < 0.002, 'start moved');
  }
  const found = new Map(), tiles = new Set(), kinds = ['sink', 'oasis', 'avenue', 'wind', 'balcony', 'star', 'backs', 'delta', 'spires'];
  const needs = { sink: 2, avenue: 3, balcony: 1 };
  const discover = (a, b) => {
    const scene = world.tableaux.inCell(a, b);
    if (!scene || found.has(scene.kind)) return;
    const { x, z, kind, radius, desert } = scene;
    assert.equal(world.tableaux.at(x, z), scene);
    assert.ok(x - radius > a * SPAN && z - radius > b * SPAN && x + radius < (a + 1) * SPAN && z + radius < (b + 1) * SPAN);
    const p = world.place(x, z);
    if (p.away < 130 || kind === 'sink' && !(p.blight > 0.5)) return;
    const marks = world.tableaux.landmarks(scene);
    if (marks.length < (needs[kind] ?? 0)) return;
    assert.equal(world.relief(x, z).height, p.height);
    assert.deepEqual(world.place(x, z), p);
    const road = { ...p };
    sculpt(scene, road, x, z, 0);
    assert.deepEqual(road, p);
    for (const l of marks) {
      const i = Math.floor(l.x / 128), j = Math.floor(l.z / 128);
      assert.ok(!tiles.has(i + ',' + j));
      tiles.add(i + ',' + j);
      assert.ok(world.place(l.x, l.z).away > 22 * l.size);
      const own = world.landmarksNear(i, j).filter(o => Math.floor(o.x / 128) === i && Math.floor(o.z / 128) === j);
      assert.deepEqual(own, [l]);
    }
    const heading = Math.round(Math.atan2(scene.sin, scene.cos) * 180 / Math.PI);
    const view = kind === 'balcony' ? [x - scene.cos * 155, z + scene.sin * 155, heading + 90] : [x - scene.sin * radius * 0.65, z - scene.cos * radius * 0.65, heading];
    console.log(kind, CLIMATES[desert], 'cell', a, b, 'center', Math.round(x), Math.round(z), 'monuments', marks.length, 'drive', view.map(Math.round).join(','));
    found.set(kind, [a, b, p]);
  };
  for (let d = 0; d < 16 && found.size < kinds.length; d++) for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d) discover(a, b);
  assert.deepEqual(kinds.filter(k => !found.has(k)), []);
  const again = new World(177, 5);
  for (const [a, b, p] of [...found.values()].reverse()) {
    const t = again.tableaux.inCell(a, b);
    assert.deepEqual(again.place(t.x, t.z), p);
  }
  console.log('Tableaux OK');
} finally { await server.close(); }
