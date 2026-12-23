// Run with node tools/test-maps.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import RAPIER from '@dimforge/rapier3d-compat';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });

try {
  const { World, CHUNK, SIDE } = await server.ssrLoadModule('/src/worldgen.ts');
  const { SITE_NAMES, CLIMATES, SPACING } = await server.ssrLoadModule('/src/atlas.ts');
  const { buildSite } = await server.ssrLoadModule('/src/sites.ts');
  const { random } = await server.ssrLoadModule('/src/noise.ts');
  const examples = new Map();
  const first = new World(1);
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
    const { sites } = first.atlas.district(i, j);
    for (const s of sites) {
      examples.set(s.kind, s);
      const own = first.atlas.sites(Math.floor(s.x / CHUNK), Math.floor(s.z / CHUNK));
      assert.equal(own.filter(o => o.seed === s.seed && o.kind === s.kind).length, 1);
    }
  }
  assert.deepEqual([...examples.keys()].sort(), Object.keys(SITE_NAMES).sort());

  for (let seed = 0; seed < CLIMATES.length; seed++) {
    assert.equal(new World(seed, 1).climateAt(12345, -6789), seed);
    const a = new World(seed), b = new World(seed);
    assert.equal(a.place(0, 0).road, 1);
    const level = a.place(0, 0).height, { mesh } = a.network, start = mesh.link(mesh.node(0, 0), mesh.node(0, 1));
    // The full-resolution mesh is shared by the renderer and Rapier. Check both sides
    // of a chunk boundary after erosion, including places where sand hides the pavement.
    for (const cx of [-1, 0]) for (const cz of [-1, 0]) {
      const tile = a.generate(cx, cz);
      for (let row = 0; row < SIDE; row++) {
        const col = cx === -1 ? SIDE - 2 : 1;
        const k = row * SIDE + col;
        assert.ok(Math.abs(tile.heights[k] - level) < 0.06, 'uneven straight road');
        assert.equal(tile.reserved[k], 1);
      }
    }
    const district = a.atlas.district(0, 0);
    const mark = a.atlas.path(start).marks[0], crossing = mark && a.atlas.on(a.atlas.path(start), mark.s); // a bridge, a tunnel… when there is room
    for (const segment of district.segments.filter(s => s.way === `road ${start.key}`)) {
      const run = Math.hypot(segment.dx, segment.dz), [ux, uz] = [segment.dx / run, segment.dz / run];
      for (const offset of [-1, 1]) for (let step = 0; step < run; step += 2) {
        const x = segment.x + ux * step + uz * offset, z = segment.z + uz * step - ux * offset;
        // The gully is below the deck, and other roads come in at the junctions.
        if ((crossing && Math.abs(z - crossing.z) < 46) || Math.min(z + 512, 2560 - z) < 60) continue;
        const { height } = a.place(x, z), wanted = segment.profile(x, z);
        assert.ok(Math.abs(height - wanted) < 0.075, `seed ${seed}: road ${(height - wanted).toFixed(2)} m off its grade at ${x.toFixed(0)}, ${z.toFixed(0)}`);
        assert.ok(Math.abs(segment.profile(x + 2 * ux, z + 2 * uz) - wanted) <= 0.2, 'grade above 10%');
      }
    }
    const site = [-1, 0].flatMap(i => a.atlas.district(i, 0).sites).find(s => s.radius > 20); // the first stop: its tile has a road and a flat ground
    const x = Math.floor(site.x / CHUNK), z = Math.floor(site.z / CHUNK);
    const centre = a.generate(x, z);
    const west = b.generate(x - 1, z), north = b.generate(x, z - 1);
    assert.deepEqual(centre, b.generate(x, z));
    for (const [field, components] of [['heights', 1], ['normals', 3], ['surface', 4], ['routes', 4], ['reserved', 1]]) {
      const read = (chunk, k, c) => chunk[field][k * components + c] ?? 0;
      for (let i = 0; i < SIDE; i++) for (let c = 0; c < components; c++) {
        assert.equal(read(centre, i * SIDE, c), read(west, (i + 1) * SIDE - 1, c), field);
        assert.equal(read(centre, i, c), read(north, (SIDE - 1) * SIDE + i, c), field);
      }
    }
  }

  // Exercise all structural colliders, including the empty space beneath and between decks.
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {} }) }) };
  await RAPIER.init();
  const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  for (const s of examples.values()) {
    const model = buildSite(s);
    if (s.kind === 'track') { assert.equal(model.indices.length, 0); continue; } // rails stay smooth to drive over
    assert.ok(model.vertices.length && model.vertices.every(Number.isFinite), s.kind);
    assert.ok(model.indices.every(n => n * 3 < model.vertices.length));
    const collider = physics.createCollider(RAPIER.ColliderDesc.trimesh(model.vertices, model.indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES));
    physics.step();
    const ray = (y, z) => physics.castRay(new RAPIER.Ray({ x: 0, y, z }, { x: 0, y: -1, z: 0 }), 20, true);
    if (s.kind === 'bridge') {
      assert.ok(Math.abs(ray(2, 0).timeOfImpact - 1.96) < 0.01);
      assert.equal(ray(-2, 0), null);
    }
    if (s.kind === 'broken') {
      assert.equal(ray(4, 0), null);
      assert.ok(ray(4, 6).timeOfImpact < ray(4, 18).timeOfImpact);
    }
    if (s.kind === 'tunnel') {
      assert.equal(ray(5, 0), null);
      assert.ok(ray(16, 0));
    }
    model.dispose();
    physics.removeCollider(collider, false);
  }
  physics.free();
  console.log(CLIMATES.length, 'climates,', examples.size, 'site types, deterministic seams, junctions and collision meshes passed.');
} finally {
  await server.close();
}
