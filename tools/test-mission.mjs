// Run with node tools/test-mission.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { minor } = await server.ssrLoadModule('/src/atlas.ts');
  const { Mission } = await server.ssrLoadModule('/src/mission.ts');
  let slowest = 0;
  for (let seed = 0; seed < 6; seed++) {
    const terrain = { generator: new World(seed) };
    const mission = new Mission(terrain);
    let [x, z] = [0, 0];
    for (let leg = 0; leg < 25; leg++) {
      const before = performance.now();
      const reached = mission.update(x, z);
      slowest = Math.max(slowest, performance.now() - before);
      const goal = mission.target;
      assert.ok(goal && !minor(goal), 'no place to go');
      const distance = Math.hypot(goal.x - x, goal.z - z);
      assert.ok(distance >= 10_000 && distance <= 14_000, `a place at ${Math.round(distance)} m`);
      if (leg) assert.ok(reached, 'entering the place was not noticed');
      assert.equal(mission.update(x, z), null); // nothing happens on the way
      assert.equal(mission.target, goal);
      [x, z] = [goal.x + goal.radius, goal.z]; // just inside
    }
    terrain.generator = new World(seed + 100);
    const old = mission.target;
    assert.equal(mission.update(0, 0), null);
    assert.notEqual(mission.target, old, 'the place of the previous desert was kept');
  }
  console.log(`mission: ok, slowest draw ${slowest.toFixed(1)} ms`);
} finally {
  await server.close();
}
