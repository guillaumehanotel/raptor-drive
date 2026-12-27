// node tools/probes/ridgekeep.mjs "cx,cz" [half] [step]: on the ridges themselves, what each exclusion leaves of them.
import { launchOnCard } from '../gpu.mjs';
const [cx, cz] = process.argv[2].split(',').map(Number), half = Number(process.argv[3] ?? 3000), step = Number(process.argv[4] ?? 100);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ cx, cz, half, step }) => {
  const world = window.__game.terrain.generator, mod = await import('/src/ridges.ts'), noise = await import('/src/noise.ts'), ss = noise.smoothstep;
  const sum = { n: 0, bare: 0, got: 0, dunes: 0, waves: 0, range: 0, table: 0, mesa: 0, salt: 0, rock: 0, feature: 0, wall: 0 }, into = { rise: 0, rock: 0, scree: 0 };
  const ridge = world.ridge;
  for (let z = cz - half; z <= cz + half; z += step) for (let x = cx - half; x <= cx + half; x += step) {
    const gx = x + world.offsetX, gz = z + world.offsetZ, land = mod.ridgeLand(world.seed, gx, gz);
    const r0 = world.geography.at(gx, gz), am = r0.ridges; const found = land > 0 && am > 0.02 ? mod.ridgeAt(world.seed, gx, gz, land, r0.hard / am, r0.lofty / am, r0.beads / am, into) : null;
    if (!found || found.rise < 20) continue;
    const bare = found.rise, h = world.place(x, z).height;
    world.ridge = () => {};
    const p = world.place(x, z), r = world.geography.at(gx, gz);
    world.ridge = ridge;
    let feature = 1;
    for (const f of world.clearingsOf(Math.floor(x / 3072), Math.floor((z + 512) / 3072))) feature *= ss(520 * 0.38, 520, Math.hypot(x - f.x, z - f.z) - f.radius);
    const f = { dunes: 1 - ss(0.3, 0.55, r.dunes), waves: 1 - ss(0, 30, r.waves + r.lines), range: 1 - (p.massif ?? 0), table: 1 - ss(0.1, 0.5, r.table), mesa: 1 - ss(0.5, 1.1, r.mesa), salt: 1 - ss(0.1, 0.4, p.salt), rock: 1 - ss(0.15, 0.5, p.rock), feature, wall: ss(14, 60, p.away ?? 1e9) };
    sum.n++; sum.bare += bare; sum.got += h - p.height;
    for (const k in f) sum[k] += f[k];
  }
  const o = {};
  for (const k in sum) o[k] = k === 'n' ? sum.n : +(sum[k] / sum.n).toFixed(2);
  return o;
}, { cx, cz, half, step });
console.log(JSON.stringify(out));
await browser.close();
