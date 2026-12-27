// SEED=42 node tools/probes/road.mjs "x,z" [reach]: paved road segments around a spot (generation 5 of the branch), nearest first.
import { launchOnCard } from '../gpu.mjs';
const [x, z] = process.argv[2].split(',').map(Number), reach = Number(process.argv[3] ?? 1500);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=${process.env.SEED ?? 177}&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
console.log(JSON.stringify(await page.evaluate(({ x, z, reach }) => {
  const world = window.__game.terrain.generator, TILE = 128, found = [];
  world.atlas.prepare(x, z, 30000);
  const n = Math.ceil(reach / TILE);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) for (const s of world.atlas.tile(Math.floor(x / TILE) + i, Math.floor(z / TILE) + j).segments) {
    if (s.dirt || s.width < 4) continue;
    const mx = s.x + s.dx / 2, mz = s.z + s.dz / 2, w = Array.from(world.biomesAt(mx, mz)).map((v) => +v.toFixed(2));
    found.push({ d: Math.round(Math.hypot(mx - x, mz - z)), x: Math.round(mx), z: Math.round(mz), heading: Math.round(Math.atan2(s.dx, s.dz) * 180 / Math.PI), width: s.width, w });
  }
  found.sort((a, b) => a.d - b.d);
  // One every 150 m or so.
  const kept = [];
  for (const f of found) if (!kept.some((k) => Math.hypot(k.x - f.x, k.z - f.z) < 150)) kept.push(f);
  return kept.slice(0, 40);
}, { x, z, reach })));
await browser.close();
