// node tools/probes/cover2.mjs "x,z x,z ...": how many shrubs the cover draws around each place (world 177, generation 5).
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
    await new Promise((done) => setTimeout(done, 3500));
    clearInterval(hold);
    const found = {};
    g.scene.traverse((o) => { if (o.isInstancedMesh && /^cover-(shrub|scrub)/.test(o.material?.name ?? '')) found[o.material.name] = o.count; });
    return { x, z, ...found, triangles: g.renderer.info.render.triangles, calls: g.renderer.info.render.calls };
  }, { x, z });
  console.log(JSON.stringify(out));
}
await browser.close();
