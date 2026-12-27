// Temporary: where are the mesas of a region (not the great shapes) in a world of generation 5?
import { launchOnCard } from '../gpu.mjs';
const [seed = '42', cx = '0', cz = '0', reach = '9000'] = process.argv.slice(2);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=${seed}&gen=5&event=none`);
await page.waitForFunction(() => window.__game?.terrain?.generator, null, { timeout: 120000 });
const found = await page.evaluate(({ cx, cz, reach }) => {
  const g = window.__game.terrain.generator, out = [];
  for (let x = cx - reach; x <= cx + reach; x += 60) for (let z = cz - reach; z <= cz + reach; z += 60) {
    const r = g.region(x, z), name = r.kind?.names?.[0] ?? r.kind?.name ?? '?';
    const p = g.relief(x, z);
    if (p.rock > 0.8 && !g.featureAt(x, z)) out.push({ x, z, h: Math.round(p.height), name, biome: g.biomeAt(x, z).name });
  }
  return out;
}, { cx: Number(cx), cz: Number(cz), reach: Number(reach) });
// Cluster by 600 m cells, keep the highest.
const cells = new Map();
for (const f of found) { const k = `${Math.round(f.x / 600)},${Math.round(f.z / 600)}`, c = cells.get(k); if (!c) cells.set(k, { ...f, n: 1 }); else { c.n++; if (f.h > c.h) Object.assign(c, f, { n: c.n }); } }
const list = [...cells.values()].sort((a, b) => b.n - a.n).slice(0, 40);
for (const c of list) console.log(`${String(c.x).padStart(7)} ${String(c.z).padStart(7)}  h=${String(c.h).padStart(4)}  n=${String(c.n).padStart(3)}  ${c.biome} / ${c.name}`);
await browser.close();
