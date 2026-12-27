// node tools/probes/probe.mjs "x0,z0" "x1,z1" [steps]: what the ground is along a line (world 177, generation 5).
import { launchOnCard } from '../gpu.mjs';
const [from, to] = [process.argv[2], process.argv[3]].map((s) => s.split(',').map(Number)), steps = Number(process.argv[4] ?? 40);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
console.log((await page.evaluate(({ from, to, steps }) => {
  const world = window.__game.terrain.generator, lines = [];
  for (let k = 0; k <= steps; k++) {
    const x = from[0] + (to[0] - from[0]) * k / steps, z = from[1] + (to[1] - from[1]) * k / steps, p = world.place(x, z);
    lines.push(`${Math.round(x)},${Math.round(z)} h=${p.height.toFixed(1)} rock=${p.rock.toFixed(2)} salt=${p.salt.toFixed(2)} mud=${p.mud.toFixed(2)} gravel=${p.gravel.toFixed(2)} away=${(p.away ?? -1).toFixed(0)} trail=${p.trail.toFixed(2)}`);
  }
  return lines;
}, { from, to, steps })).join('\n'));
await browser.close();
