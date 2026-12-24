// The ground drawn must have no step where two levels of detail meet, even when squares are late: node tools/check-joints.mjs [slow]
// Drives straight on with a worker made much slower than the truck, and measures every joint as the shader draws it.
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const slow = process.argv[2] ?? '7', FADING = 0.17;
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } }), browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('raptor-drive:zombies', 'off'));
  await page.goto(`${server.resolvedUrls.local[0]}?seed=42&gen=3&hour=10&slow=${slow}`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 60000 });
  const found = await page.evaluate(async (FADING) => {
    const { terrain, renderer } = window.__game, { grounds } = terrain, SIDE = 65, CELLS = 64, follow = terrain.follow.bind(terrain);
    terrain.follow = () => {}; // the truck stays, the ground goes
    const reach = () => renderer.properties.get(terrain.materials.of(0)[0]).uniforms.uReach.value.toArray(), id = (i, j) => i * 0x400000 + j;
    let worst = 0, where = null, joints = 0, late = 0, least = 1, x = 0;
    /** Height of a point of a sheet, as it is drawn. */
    const drawn = ({ level, i, j, heights }, u, v, far, z) => {
      const cell = 2 << level, k = (v * SIDE + u) * 2, d = Math.hypot((i * CELLS + u) * cell - x, (j * CELLS + v) * cell - z);
      const faded = Math.min(1, Math.max(0, (d - far[level] * (1 - FADING)) / (far[level] * FADING)));
      return heights[k] + (heights[k + 1] - heights[k]) * faded;
    };
    /** The sheet drawn on a quarter of a square of some level, and nothing if it is a finer one. */
    const owner = (level, a, b) => { for (let up = level; up < 3; up++) { const g = grounds[up].get(id(a >> (up - level), b >> (up - level))); if (g?.mesh.visible) return g; } };
    for (let n = 0; n < 900; n++) {
      x += 83.3 / 60;
      follow(x, 0, { x: 83.3, z: 0 });
      if (n % 30 === 0) {
        const far = reach(), spared = far[1] * (1 - FADING) - 128 * Math.SQRT2 < 60; // too late: the ground under the wheels comes first, and hangs behind the step
        least = Math.min(least, terrain.sharpness);
        late += terrain.sharpness < 0.99;
        // Every edge of a drawn sheet, against what is drawn on the other side when it is coarser.
        for (let level = spared ? 1 : 0; level < 2; level++) for (const { sheet, mesh, mask } of grounds[level].values()) if (mesh.visible) {
          const { i, j } = sheet;
          for (const [side, a, b] of [[0, i - 1, j], [1, i + 1, j], [2, i, j - 1], [3, i, j + 1]]) {
            if (grounds[level].get(id(a, b))?.mesh.visible) continue;
            const other = owner(level + 1, a >> 1, b >> 1);
            if (!other) continue;
            const up = other.sheet.level - level, step = 1 << up;
            joints++;
            for (let q = 0; q <= CELLS; q++) {
              const quarter = level && !(mask & [[1, 4], [2, 8], [1, 2], [4, 8]][side][q < 32 ? 0 : 1]);
              if (quarter) continue; // drawn by finer ones, which are measured too
              const [u, v] = [[0, q], [CELLS, q], [q, 0], [q, CELLS]][side], gx = (i * CELLS + u) / step - other.sheet.i * CELLS, gz = (j * CELLS + v) / step - other.sheet.j * CELLS;
              const [u0, v0] = [Math.floor(gx), Math.floor(gz)], f = gx - u0 + gz - v0, [u1, v1] = [Math.ceil(gx), Math.ceil(gz)];
              const there = drawn(other.sheet, u0, v0, far, 0) * (1 - f) + drawn(other.sheet, u1, v1, far, 0) * f, gap = Math.abs(there - drawn(sheet, u, v, far, 0));
              const cell = 2 << level, d = Math.hypot((i * CELLS + u) * cell - x, (j * CELLS + v) * cell);
              if (gap > worst) { worst = gap; where = { n, level, d: Math.round(d), far: far.map(Math.round) }; }
            }
          }
        }
      }
      await new Promise((done) => setTimeout(done, 16));
    }
    return { worst, where, joints, late, least };
  }, FADING);
  console.log(`${found.joints} joints, the ground late in ${found.late} of 30 pictures (${Math.round(found.least * 100)} % of its reach at worst): ${(found.worst * 100).toFixed(2)} cm at most`, found.where ?? '');
  assert.deepEqual(errors, []);
  assert.ok(found.joints > 1000, 'no joint measured');
  assert.ok(found.late > 5, 'the ground was never late: try a slower worker');
  assert.ok(found.worst < 0.02, 'a step between two levels');
  console.log('Joints OK');
} finally {
  await browser.close();
  await server.close();
}
