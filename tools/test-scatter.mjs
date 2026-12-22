// What lies on the ground. Run with node tools/test-scatter.mjs. No GPU or browser required, one process per desert.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

const TILES = 60, MOST = 24;
/** Things per tile, at most twice what the game had before they came in groups (0.45 to 1.94). */
const MEAN = [0.15, 3.9];

if (process.argv[2]) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts');
    const { scatter, abandoned } = await server.ssrLoadModule('/src/scatter.ts');
    const world = new World(Number(process.argv[2])), terrain = { generator: world, height: (x, z) => world.place(x, z).height };
    let total = 0, left = 0;
    for (let n = 0; n < TILES; n++) {
      const cx = (n * 37) % 61 - 30, cz = (n * 53) % 67 - 33, data = world.generate(cx, cz);
      const items = scatter(data, terrain), junk = abandoned(data, terrain);
      assert.deepEqual(items, scatter(data, terrain));
      assert.ok(items.length <= MOST, `${items.length} things in one tile`);
      for (const { x, z, y, scale, light } of items) {
        const i = Math.round((x - cx * 128) / 2), j = Math.round((z - cz * 128) / 2);
        assert.ok(i >= 0 && j >= 0 && i <= 64 && j <= 64, 'outside of its tile');
        assert.ok(!data.reserved[j * 65 + i], 'on a road or in a building');
        assert.ok(Number.isFinite(y + scale + light[0] + light[1]) && scale > 0);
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
