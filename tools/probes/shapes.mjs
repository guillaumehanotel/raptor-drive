// Temporary: the great shapes of a world. node tools/probes/shapes.mjs <seed> <gen> [reach] [port]
import { launchOnCard } from '../gpu.mjs';
const [seed = '177', gen = '5', reach = '20000', port = '5180'] = process.argv.slice(2);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:${port}/?seed=${seed}&gen=${gen}&event=none`);
await page.waitForFunction(() => window.__game?.terrain?.generator, null, { timeout: 120000 });
const found = await page.evaluate(({ reach }) => {
  const g = window.__game.terrain.generator, seen = new Map(), NAMES = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];
  for (let x = -reach; x <= reach; x += 120) for (let z = -reach; z <= reach; z += 120) {
    const f = g.featureAt(x, z);
    if (!f) continue;
    const k = `${Math.round(f.x)},${Math.round(f.z)}`;
    if (seen.has(k)) continue;
    const w = Array.from(g.biomesAt(f.x, f.z)), b = w.indexOf(Math.max(...w)), r = g.region(f.x, f.z);
    seen.set(k, { kind: f.kind, x: Math.round(f.x), z: Math.round(f.z), radius: Math.round(f.radius), height: Math.round(f.height), desert: NAMES[b], pure: Math.round(w[b] * 100), form: r.kind.form, noun: r.kind.nouns[0] });
  }
  return { offset: [g.offsetX, g.offsetZ].map(Math.round), list: [...seen.values()] };
}, { reach: Number(reach) });
console.log('offset', found.offset.join(','), 'shapes', found.list.length);
for (const f of found.list.sort((a, b) => a.desert.localeCompare(b.desert) || a.kind.localeCompare(b.kind) || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)))
  console.log(`${f.desert.padEnd(8)} ${String(f.pure).padStart(3)}%  ${f.kind.padEnd(12)} ${String(f.x).padStart(7)} ${String(f.z).padStart(7)}  r=${String(f.radius).padStart(4)} h=${String(f.height).padStart(4)}  ${f.form} / ${f.noun}`);
await browser.close();
