// Temporary: the families of rocks around places. node tools/probes/crops.mjs "x,z x,z" [reach] [seed] [gen] [port]
import { launchOnCard } from '../gpu.mjs';
const [spots = '0,0', reach = '1200', seed = '177', gen = '5', port = '5180'] = process.argv.slice(2);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:${port}/?seed=${seed}&gen=${gen}&event=none`);
await page.waitForFunction(() => window.__game?.terrain?.generator, null, { timeout: 120000 });
for (const spot of spots.trim().split(/\s+/)) {
  const [x, z] = spot.split(',').map(Number);
  const found = await page.evaluate(({ x, z, reach }) => {
    const g = window.__game.terrain.generator, o = g.outcrops, CELL = 230, why = {}, families = [];
    let cells = 0;
    for (let a = Math.floor((x - reach) / CELL); a <= Math.floor((x + reach) / CELL); a++) for (let b = Math.floor((z - reach) / CELL); b <= Math.floor((z + reach) / CELL); b++) {
      cells++;
      const f = o.family(a, b);
      if (f) { families.push({ x: Math.round(f.x), z: Math.round(f.z), rocks: f.rocks.map((r) => `${r.stone[0]}${Math.round(r.radius)}x${Math.round(r.height)}`).join(' ') }); continue; }
      const cx = (a + 0.5) * CELL, cz = (b + 0.5) * CELL, s = g.standAt(cx, cz), p = g.raw(cx + g.offsetX, cz + g.offsetZ);
      const reason = !s ? (p.salt > 0.25 ? 'salt' : p.rock > 0.2 ? 'rock' : p.trail > 0.55 ? 'trail' : 'slope or shape') : s.crowd < 0.05 ? 'empty land' : `dice or road (crowd ${s.crowd.toFixed(1)})`;
      why[reason] = (why[reason] ?? 0) + 1;
    }
    return { cells, families, why };
  }, { x, z, reach: Number(reach) });
  console.log(`${spot}: ${found.families.length} families in ${found.cells} cells`, JSON.stringify(found.why));
  for (const f of found.families.slice(0, 14)) console.log(`  ${f.x},${f.z}: ${f.rocks}`);
}
await browser.close();
