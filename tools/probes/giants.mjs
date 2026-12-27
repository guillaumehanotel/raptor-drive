// node tools/probes/giants.mjs "x,z x,z" [reach] : the giants around places of world 177, generation 5.
import { launchOnCard } from '../gpu.mjs';
const [spots = '0,0', reach = '2600'] = process.argv.slice(2);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game?.terrain?.generator, null, { timeout: 120000 });
for (const spot of spots.split(/\s+/)) {
  const [x, z] = spot.split(',').map(Number);
  const found = await page.evaluate(({ x, z, reach }) => {
    const w = window.__game.terrain.generator, CELL = 1150, out = [], t0 = performance.now();
    w.atlas.prepare(x, z, 30000);
    for (let b = Math.floor((z - reach) / CELL); b <= Math.floor((z + reach) / CELL); b++) for (let a = Math.floor((x - reach) / CELL); a <= Math.floor((x + reach) / CELL); a++) {
      const g = w.giantIn(a, b);
      if (g) out.push(`${g.kind} ${Math.round(g.x)},${Math.round(g.z)} size ${g.size.toFixed(2)} heading ${Math.round(((g.yaw * 180 / Math.PI) % 360 + 360) % 360)} ${g.room ? 'room ' + g.room : ''} ${w.biomeAt(g.x, g.z).name ?? ''}`);
    }
    return { ms: Math.round(performance.now() - t0), out };
  }, { x, z, reach: Number(reach) });
  console.log(`around ${spot}: ${found.out.length} giants in ${found.ms} ms`);
  for (const line of found.out) console.log('  ' + line);
}
await browser.close();
