// node tools/probes/draft.mjs "cx,cz" : time of the drafts (sand slid, slopes, light) around a place, with and without the light.
import { launchOnCard } from '../gpu.mjs';
const [cx, cz] = process.argv[2].split(',').map(Number);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ cx, cz }) => {
  const world = window.__game.terrain.generator, mod = await import('/src/survey.ts'), wg = await import('/src/worldgen.ts');
  const res = {};
  const run = (label, tweak) => {
    const fresh = new wg.World(world.seed, world.gen), survey = new mod.Survey(fresh);
    tweak?.(survey, fresh);
    const t = [0, 0, 0, 0, 0];
    mod.LEVELS.forEach(({ cell }, level) => {
      const size = 64 * cell, i0 = Math.floor(cx / size), j0 = Math.floor(cz / size), n = 3;
      const t0 = performance.now();
      for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) survey.sheet(level, i0 + i, j0 + j);
      t[level] = +((performance.now() - t0) / (4 * n * n)).toFixed(2);
    });
    { const i0 = Math.floor(cx / 128), j0 = Math.floor(cz / 128), n = 6, t0 = performance.now();
      for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) survey.tile(i0 + i, j0 + j);
      t[3] = +((performance.now() - t0) / (4 * n * n)).toFixed(2); }
    { const i0 = Math.floor(cx / 1024), j0 = Math.floor(cz / 1024), n = 2, t0 = performance.now();
      for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) survey.panorama(i0 + i, j0 + j);
      t[4] = +((performance.now() - t0) / (4 * n * n)).toFixed(2); }
    res[label] = t;
  };
  run('warm');
  run('all');
  run('no ridge', (s, w) => { w.ridge = () => {}; });
  run('no wash', (s, w) => { w.wash = () => {}; });
  run('no terrace', (s, w) => { w.terrace = () => {}; });
  run('no lagoon', (s, w) => { w.lagoon = () => {}; });
  run('none', (s, w) => { w.ridge = () => {}; w.wash = () => {}; w.terrace = () => {}; w.lagoon = () => {}; });
  run('all again');
  res.where = { shares: Array.from(world.biomesAt(cx, cz)).map((v) => +v.toFixed(2)), ridges: +world.geography.at(cx + world.offsetX, cz + world.offsetZ).ridges.toFixed(2) };
  return res;
}, { cx, cz });
console.log(JSON.stringify(out));
await browser.close();
