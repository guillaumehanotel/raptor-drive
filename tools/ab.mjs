// What one effect costs on the graphics card: it is switched on and off all along one ride, so both states see the same
// road, the same weather and the same state of the machine. Two rides of the same build can differ by 7 % (the chip has
// two regimes): `npm run ride` only tells differences larger than that, this tool tells the small ones.
//
//   FLAGS=creep,cumulus,cloudShade DIST=bench-results/builds/x QUERY="look=contrast" INTEGRATED=1 CORES=2 node tools/ab.mjs
//
// FLAGS: keys of `render` (src/benchmark.ts) that the game reads at every image. One ride per flag, about 75 s each.
// EVERY: images between two switches (30). SKIP: images left out after a switch (3), while the answers of the card settle.
import { preview } from 'vite';
import { open } from './ride.mjs';

const env = process.env, flags = (env.FLAGS || 'creep').split(','), every = Number(env.EVERY || 30), skip = Number(env.SKIP || 3);
const server = await preview({ logLevel: 'error', build: { outDir: env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await open();
const round = (n, digits = 2) => Number(n.toFixed(digits));
try {
  for (const flag of flags) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const params = new URLSearchParams({ bench: 'ride', length: '3000', still: '2', event: 'none', render: 'no-zombies' });
    for (const [k, v] of new URLSearchParams(env.QUERY || '')) params.set(k, v);
    await page.goto(`${server.resolvedUrls.local[0]}?${params}`);
    await page.waitForFunction(() => window.__rideState === 'riding', null, { timeout: 600000 });
    const known = await page.evaluate(({ flag, every }) => {
      const { perf, render } = window.__game, before = perf.onFrame, blocks = [];
      if (typeof render?.[flag] !== 'boolean') return false;
      let images = 0;
      // The card answers a few images later, into the same object: it is kept, and read at the end.
      perf.onFrame = (ms, js, gpu) => {
        before?.(ms, js, gpu);
        if (images % every === 0) { if (images) render[flag] = !render[flag]; blocks.push({ on: render[flag], gpu: [] }); }
        else blocks.at(-1).gpu.push(gpu);
        images++;
      };
      window.__ab = blocks;
      return true;
    }, { flag, every });
    if (!known) { console.log(`${flag}: not a switch of render`); await page.close(); continue; }
    await page.waitForFunction(() => window.__rideState === 'arriving' || window.__rideState === 'done', null, { timeout: 600000 });
    // Each block of images against the two around it, which are in the other state: what drifts along the road cancels out.
    const blocks = await page.evaluate((skip) => window.__ab.map(({ on, gpu }) => {
      const scene = gpu.slice(skip).map((g) => g.scene).filter((ms) => ms > 0);
      return { on, images: scene.length, ms: scene.reduce((a, b) => a + b, 0) / Math.max(1, scene.length) };
    }), skip);
    await page.close();
    const full = blocks.filter((b) => b.images >= (every - skip - 1) * 0.6), costs = [];
    for (let n = 1; n + 1 < full.length; n++) {
      const around = (full[n - 1].ms + full[n + 1].ms) / 2;
      costs.push(full[n].on ? full[n].ms - around : around - full[n].ms);
    }
    const mean = (values) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
    const cost = mean(costs), error = Math.sqrt(mean(costs.map((c) => (c - cost) ** 2)) / Math.max(1, costs.length - 1));
    const on = mean(full.filter((b) => b.on).map((b) => b.ms)), off = mean(full.filter((b) => !b.on).map((b) => b.ms));
    console.log(`${flag}: ${round(on)} ms with, ${round(off)} ms without: ${round(cost)} ± ${round(error)} ms (${round(100 * cost / off, 1)} %), ${full.length} blocks of ${every} images`);
  }
} finally {
  await browser.close().catch(() => {});
  await server.close();
}
