// node tools/probes/ridgemap.mjs "cx,cz" [half] [step]: ASCII map of what the ridges add to the ground around a place.
import { launchOnCard } from '../gpu.mjs';
const [cx, cz] = process.argv[2].split(',').map(Number), half = Number(process.argv[3] ?? 3000), step = Number(process.argv[4] ?? 100);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ cx, cz, half, step }) => {
  const world = window.__game.terrain.generator, mod = await import('/src/ridges.ts');
  const rows = [], stats = { land: 0, raw: 0, kept: 0, n: 0, max: 0 };
  const ridge = world.ridge, into = { rise: 0, rock: 0, scree: 0 };
  for (let z = cz + half; z >= cz - half; z -= step) { // north (+z) at the top
    let row = '';
    for (let x = cx - half; x <= cx + half; x += step) {
      const gx = x + world.offsetX, gz = z + world.offsetZ, land = mod.ridgeLand(world.seed, gx, gz);
      const found = land > 0 ? mod.ridgeAt(world.seed, gx, gz, land, 1, 1, 0, into) : null, bare = found ? found.rise : 0;
      const a = world.place(x, z), h = a.height, road = (a.away ?? 99) < 12;
      world.ridge = () => {};
      const b = world.place(x, z).height;
      world.ridge = ridge;
      const d = h - b;
      stats.n++; if (land > 0) stats.land++; if (bare > 3) stats.raw++; if (d > 3) stats.kept++; stats.max = Math.max(stats.max, d);
      row += road ? '=' : d > 40 ? '#' : d > 20 ? 'X' : d > 8 ? 'x' : d > 2 ? ':' : bare > 8 ? 'o' : land > 0 ? '.' : ' ';
    }
    rows.push(row);
  }
  return { rows, stats };
}, { cx, cz, half, step });
console.log(out.rows.join('\n'));
console.log(JSON.stringify(out.stats));
await browser.close();
