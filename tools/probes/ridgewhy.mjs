// node tools/probes/ridgewhy.mjs "cx,cz" [half] [step]: which exclusion removes the ridges around a place.
import { launchOnCard } from '../gpu.mjs';
const [cx, cz] = process.argv[2].split(',').map(Number), half = Number(process.argv[3] ?? 3000), step = Number(process.argv[4] ?? 100);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ cx, cz, half, step }) => {
  const world = window.__game.terrain.generator, noise = await import('/src/noise.ts'), ss = noise.smoothstep;
  const sum = { n: 0, dunes: 0, waves: 0, range: 0, table: 0, mesa: 0, salt: 0, rock: 0, swell: 0, shares: [0, 0, 0, 0, 0, 0], all: 0, hmin: 1e9, hmax: -1e9 };
  const ridge = world.ridge; world.ridge = () => {};
  for (let z = cz - half; z <= cz + half; z += step) for (let x = cx - half; x <= cx + half; x += step) {
    const gx = x + world.offsetX, gz = z + world.offsetZ, r = world.geography.at(gx, gz), p = world.place(x, z), shares = world.biomesAt(x, z);
    const f = { dunes: 1 - ss(0.3, 0.55, r.dunes), waves: 1 - ss(0, 30, r.waves + r.lines), range: 1 - ss(0, 40, r.range), table: 1 - ss(0.1, 0.5, r.table), mesa: 1 - ss(0.5, 1.1, r.mesa), salt: 1 - ss(0.1, 0.4, p.salt), rock: 1 - ss(0.15, 0.5, p.rock) };
    sum.n++; let all = 1;
    for (const k in f) { sum[k] += f[k]; all *= f[k]; }
    sum.all += all; sum.swell += r.swell;
    for (let n = 0; n < 6; n++) sum.shares[n] += shares[n];
    sum.hmin = Math.min(sum.hmin, p.height); sum.hmax = Math.max(sum.hmax, p.height);
  }
  world.ridge = ridge;
  const o = {};
  for (const k in sum) o[k] = Array.isArray(sum[k]) ? sum[k].map((v) => +(v / sum.n).toFixed(2)) : k === 'n' || k === 'hmin' || k === 'hmax' ? Math.round(sum[k]) : +(sum[k] / sum.n).toFixed(2);
  return o;
}, { cx, cz, half, step });
console.log(JSON.stringify(out));
await browser.close();
