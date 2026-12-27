// Temporary: do worlds of generations 1 to 4 keep the very same ground with the new code? (5173 = main, 5180 = work branch)
import { launchOnCard } from '../gpu.mjs';
const browser = await launchOnCard({});
const sample = async (port, seed, gen) => {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto(`http://127.0.0.1:${port}/?seed=${seed}&gen=${gen}&event=none`);
  await page.waitForFunction(() => window.__game?.terrain?.generator, null, { timeout: 180000 });
  const out = await page.evaluate(() => {
    const w = window.__game.terrain.generator, values = [];
    for (let k = 0; k < 6000; k++) {
      // A coarse grid over 16 km, and a fine one over the first great shapes.
      const x = k < 4000 ? ((k % 64) - 32) * 257.3 : ((k % 45) - 22) * 23.7 - 2700, z = k < 4000 ? (Math.floor(k / 64) - 31) * 261.1 : (Math.floor((k - 4000) / 45) - 22) * 23.1 + 2300;
      const p = w.place(x, z);
      values.push(p.height, p.rock, p.salt, p.gravel ?? 0, p.heat ?? 0);
    }
    return { gen: w.gen, values };
  });
  await page.close();
  return out;
};
for (const seed of [42, 7, 90210]) for (const gen of [1, 2, 3, 4]) {
  const [a, b] = [await sample(5173, seed, gen), await sample(5180, seed, gen)];
  let worst = 0, differ = 0;
  for (let k = 0; k < a.values.length; k++) { const d = Math.abs(a.values[k] - b.values[k]); if (d > 0) differ++; worst = Math.max(worst, d); }
  console.log(`seed ${seed} gen ${gen} (read ${a.gen}/${b.gen}): ${a.values.length} values, ${differ} differ, worst ${worst}`);
}
await browser.close();
