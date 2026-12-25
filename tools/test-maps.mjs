// Run with node tools/test-maps.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import RAPIER from '@dimforge/rapier3d-compat';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });

try {
  const { World, CHUNK, CELL, SIDE } = await server.ssrLoadModule('/src/worldgen.ts');
  const { Survey } = await server.ssrLoadModule('/src/survey.ts');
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
    const a = new World(seed), ground = new Survey(a);
    assert.equal(a.place(0, 0).road, 1);
    const level = a.place(0, 0).height, { mesh } = a.network, start = mesh.link(mesh.node(0, 0), mesh.node(0, 1));
    // The finest ground is shared by the renderer and Rapier. Check both sides of the boundary
    // between two squares after erosion, including places where sand hides the pavement.
    for (const cx of [-1, 0]) for (const cz of [-1, 0]) {
      const sheet = ground.sheet(0, cx, cz), col = cx === -1 ? SIDE - 2 : 1;
      for (let row = 0; row < SIDE; row++) {
        // Some drives begin at the top of a slope: the road is level under the truck, then goes down.
        if (a.opening && a.opening.level < 128 && Math.abs((cz * (SIDE - 1) + row) * CELL) > 24) continue;
        assert.ok(Math.abs(sheet.heights[(row * SIDE + col) * 2] - level) < 0.06, 'uneven straight road');
        assert.ok(a.place((cx * (SIDE - 1) + col) * CELL, (cz * (SIDE - 1) + row) * CELL).reserve > 0.01, 'something may stand on the road');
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
    const x = Math.floor(site.x / CHUNK), z = Math.floor(site.z / CHUNK), other = new Survey(new World(seed));
    const west = other.sheet(0, x - 1, z), north = other.sheet(0, x, z - 1), centre = ground.sheet(0, x, z);
    assert.deepEqual(centre, other.sheet(0, x, z));
    for (const [field, components] of [['heights', 2], ['slopes', 4], ['surface', 4], ['routes', 4], ['trail', 1]]) {
      const read = (sheet, k, c) => sheet[field][k * components + c] ?? 0;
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

  // Every story a place can tell can be laid out, always the same way, inside its ground.
  const { VARIANTS, VERBS } = await server.ssrLoadModule('/src/place-variants.ts'), { compose } = await server.ssrLoadModule('/src/places.ts'), { random: dice } = await server.ssrLoadModule('/src/noise.ts');
  let stories = 0;
  for (const [kind, list] of Object.entries(VARIANTS)) for (const { name } of list) {
    const make = (seed) => { let n = 0; return compose(kind, () => dice(n++, 7, seed), name); };
    for (let seed = 0; seed < 6; seed++) {
      const one = make(seed), two = make(seed);
      assert.ok(one.placed.length, `${kind} ${name}: empty`);
      assert.deepEqual(one.placed.map(({ matrix }) => matrix.elements), two.placed.map(({ matrix }) => matrix.elements), `${kind} ${name}: not the same twice`);
      for (const { name: model, matrix } of one.placed) assert.ok(Math.hypot(matrix.elements[12], matrix.elements[14]) < (kind === 'airfield' ? 345 : 112), `${kind} ${name}: ${model} too far`);
    }
    stories++;
  }
  for (const verb of Object.keys(VERBS)) { const [kind, name] = verb.split(' '); assert.ok(kind in SITE_NAMES || ['stunts', 'viewpoint'].includes(kind), verb); if (name && VARIANTS[kind]) assert.ok(VARIANTS[kind].some((v) => v.name === name), verb); }
  console.log(stories, 'ways to lay out the places.');
  console.log(CLIMATES.length, 'climates,', examples.size, 'site types, deterministic seams, junctions and collision meshes passed.');
} finally {
  await server.close();
}
