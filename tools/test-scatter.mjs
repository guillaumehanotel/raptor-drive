// What lies on the ground. Run with node tools/test-scatter.mjs. No GPU or browser required, one process per desert.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

const TILES = 60, MOST = 24 + 64; // what is sown, and what gathers around the rocks and along the roads (see scatter.ts)
/** Things per tile: from the empty sands to the woods of the Mojave (measured on generation 5: see the output). */
const MEAN = [0.15, 26];

if (process.argv[2]) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts');
    const { Survey } = await server.ssrLoadModule('/src/survey.ts');
    const world = new World(Number(process.argv[2])), survey = new Survey(world), again = new Survey(new World(Number(process.argv[2])));
    let total = 0, left = 0;
    for (let n = 0; n < TILES; n++) {
      const cx = (n * 37) % 61 - 30, cz = (n * 53) % 67 - 33;
      const { items, junk } = survey.tile(cx, cz);
      // Whatever was asked before: the second one never sees the ground in detail, nor the tiles in the same order.
      if (n % 3 === 0) assert.deepEqual(again.tile(cx, cz).items, items);
      assert.ok(items.length <= MOST, `${items.length} things in one tile`);
      for (const { x, z, sink, scale, ground } of items) {
        assert.ok(x >= cx * 128 && z >= cz * 128 && x <= (cx + 1) * 128 && z <= (cz + 1) * 128, 'outside of its tile');
        assert.ok(world.place(x, z).reserve <= 0.01, 'on a road or in a building');
        assert.ok(Number.isFinite(sink + scale + ground[0] + ground[1] + ground[2]) && scale > 0);
      }
      for (const { x, z } of junk) assert.ok(x >= cx * 128 && z >= cz * 128 && x <= (cx + 1) * 128 && z <= (cz + 1) * 128);
      total += items.length;
      left += junk.length;
    }
    assert.ok(total / TILES >= MEAN[0] && total / TILES <= MEAN[1], `${total / TILES} things per tile`);
    console.log(`desert ${process.argv[2]}: ${(total / TILES).toFixed(2)} things per tile, ${left} left behind`);
  } finally {
    await server.close();
  }
} else {
  const codes = await Promise.all([0, 1, 2, 3, 4, 5].map((climate) => new Promise((done) => fork(process.argv[1], [String(climate)]).on('exit', done))));
  if (codes.some(Boolean)) process.exit(1);
}
