// Run with node tools/test-maps.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import RAPIER from '@dimforge/rapier3d-compat';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const { World, CHUNK, SIDE } = await server.ssrLoadModule('/src/worldgen.ts');
  const { SITE_NAMES, CLIMATES, SPACING } = await server.ssrLoadModule('/src/atlas.ts');
  const { buildSite } = await server.ssrLoadModule('/src/sites.ts');
  const { random } = await server.ssrLoadModule('/src/noise.ts');
  let high = 0, steep = 0, samples = 0;
  const examples = new Map();
  const first = new World(1);
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
    const { sites, segments } = first.atlas.district(i, j);
    for (const s of sites) {
      examples.set(s.kind, s);
      const own = first.atlas.sites(Math.floor(s.x / CHUNK), Math.floor(s.z / CHUNK));
      assert.equal(own.filter(o => o.seed === s.seed && o.kind === s.kind).length, 1);
    }
    const last = segments.find(s => s.z === (j + 1) * SPACING - 512 - 16 && s.dz === 16);
    const next = first.atlas.district(i, j + 1).segments.find(s => s.z === last.z + last.dz && s.dz === 16);
    assert.ok(Math.abs(last.x + last.dx - next.x) < 1e-8 && Math.abs(last.y + last.dy - next.y) < 1e-8);
  }
  assert.deepEqual([...examples.keys()].sort(), Object.keys(SITE_NAMES).sort());

  for (let seed = 0; seed < CLIMATES.length; seed++) {
    const a = new World(seed), b = new World(seed);
    assert.equal(a.atlas.climate, seed);
    assert.equal(a.place(0, 0).road, 1);
    const start = a.place(0, 0).height;
    // The full-resolution mesh is shared by the renderer and Rapier. Check both sides
    // of a chunk boundary after erosion, including places where sand hides the pavement.
    for (const cx of [-1, 0]) for (let cz = 0; cz <= 2; cz++) {
      const tile = a.generate(cx, cz);
      for (let row = 0; row < SIDE; row++) {
        const col = cx === -1 ? SIDE - 2 : 1;
        const k = row * SIDE + col;
        assert.ok(Math.abs(tile.heights[k] - start) < 0.06, 'uneven straight road');
        assert.equal(tile.reserved[k], 1);
      }
    }
    const district = a.atlas.district(0, 0);
    const crossing = district.sites.find(s => s.radius === 112);
    for (const segment of district.segments.filter(s => s.profile)) {
      for (const offset of [-1, 1]) for (let step = 0; step < 16; step += 2) {
        const x = segment.x + segment.dx * step / 16 + offset;
        const z = segment.z + step;
        if (Math.abs(z - crossing.z) < 46) continue; // the gully is below the deck
        const height = a.place(x, z).height;
        assert.ok(Math.abs(height - segment.profile(z)) < 0.075, 'road left its grade');
        assert.ok(Math.abs(segment.profile(z + 2) - segment.profile(z)) <= 0.2, 'grade above 10%');
      }
    }
    // A stratified sample across 24 km per climate, independent of the spawn location.
    for (let k = 0; k < 1600; k++) {
      const x = (k % 40 + random(seed, k, 876) - 20) * 600;
      const z = (Math.floor(k / 40) + random(seed, k, 888) - 20) * 600;
      const h = a.place(x, z).height;
      const gradient = Math.hypot(a.place(x + 4, z).height - h, a.place(x, z + 4).height - h) / 4;
      if (h > 100) high++;
      if (gradient > 0.5) steep++;
      samples++;
    }
    const site = a.atlas.district(0, 0).sites.find(s => s.radius === 112);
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

  assert.ok(high > 0 && high / samples < 0.01, 'extreme elevations should be rare');
  assert.ok(steep / samples < 0.08, 'too much steep ground');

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
