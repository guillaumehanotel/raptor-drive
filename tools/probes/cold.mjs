// node tools/probes/cold.mjs [port] : each sheet of the ride computed by a world that knows nothing yet, as a worker does.
import { launchOnCard } from '../gpu.mjs';
const port = process.argv[2] ?? 5180;
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:${port}/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async () => {
  const world = window.__game.terrain.generator, mod = await import('/src/survey.ts'), wg = await import('/src/worldgen.ts');
  const sheets = [[2, 2, 4], [2, 2, 5], [2, 1, 3], [2, -3, 7], [2, -3, 5], [2, 0, 5], [0, -1, 3], [0, 2, 2], [1, 1, 3]];
  const time = (tweak, level, i, j, warm) => {
    const fresh = new wg.World(world.seed, world.gen), survey = new mod.Survey(fresh);
    tweak?.(fresh);
    if (warm) survey.sheet(level, i, j);
    const t0 = performance.now();
    survey.sheet(level, warm ? i + 0 : i, j);
    return +(performance.now() - t0).toFixed(1);
  };
  const off = (names) => (w) => { for (const n of names) if (typeof w[n] === 'function') w[n] = () => {}; };
  const res = {};
  // (Everything once, so that the code itself is warm.)
  for (const [level, i, j] of sheets) time(null, level, i, j, false);
  for (const [level, i, j] of sheets) {
    res[`${level}:${i},${j}`] = {
      cold: time(null, level, i, j, false), again: time(null, level, i, j, true),
      coldNone: time(off(['ridge', 'wash', 'terrace', 'lagoon']), level, i, j, false), againNone: time(off(['ridge', 'wash', 'terrace', 'lagoon']), level, i, j, true),
      coldNoRidge: time(off(['ridge']), level, i, j, false),
    };
  }
  return res;
});
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(10), JSON.stringify(v));
await browser.close();
