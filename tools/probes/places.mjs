// node tools/probes/places.mjs "x,z x,z": built places (not poles) loaded around each point (world 177, generation 5).
import { launchOnCard } from '../gpu.mjs';
const spots = process.argv.slice(2).join(' ').split(/\s+/).map((s) => s.split(',').map(Number));
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); });
await page.goto(`http://127.0.0.1:5180/?seed=${process.env.SEED ?? 177}&gen=5&event=none&look=contrast`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
for (const [x, z] of spots) {
  const out = await page.evaluate(async ({ x, z }) => {
    const g = window.__game, { terrain, vehicle } = g;
    const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); };
    move();
    const hold = setInterval(move, 50);
    await terrain.ready(1200);
    await new Promise((done) => setTimeout(done, 2500));
    clearInterval(hold);
    const found = [];
    for (const { site } of terrain.loadedSites()) if (site.radius >= 20) found.push({ kind: site.kind, x: Math.round(site.x), z: Math.round(site.z), r: site.radius, long: site.length, away: Math.round(Math.hypot(site.x - x, site.z - z)), desert: terrain.generator.region(site.x, site.z).kind.name });
    return found.sort((a, b) => a.away - b.away).slice(0, 14);
  }, { x, z });
  console.log(`# ${x},${z}`); for (const one of out) console.log(JSON.stringify(one));
}
await browser.close();
