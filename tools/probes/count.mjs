// node tools/probes/count.mjs "x,z" [radius]: how many of each prop stand within `radius` m of a place (world 177, generation 5).
import { launchOnCard } from '../gpu.mjs';
const [x, z] = (process.argv[2] ?? '5280,18400').split(',').map(Number), radius = Number(process.argv[3] ?? 260);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); localStorage.setItem('raptor-drive:view-distance', '1200'); });
await page.goto(`http://127.0.0.1:5180/?seed=${process.env.SEED ?? 177}&gen=5&event=none&look=contrast`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ x, z, radius }) => {
  const g = window.__game, { terrain, vehicle } = g;
  const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  move();
  const hold = setInterval(move, 50);
  await terrain.ready(1200);
  clearInterval(hold); move();
  await new Promise((done) => setTimeout(done, 1500));
  const near = {}, all = {}, perTile = [];
  for (const tile of terrain.tiles()) {
    perTile.push(tile.items.length);
    for (const item of tile.items) {
      all[item.prop] = (all[item.prop] ?? 0) + 1;
      if (Math.hypot(item.x - x, item.z - z) < radius) near[item.prop] = (near[item.prop] ?? 0) + 1;
    }
  }
  perTile.sort((a, b) => a - b);
  return { near, all, tiles: perTile.length, most: perTile.at(-1), median: perTile[perTile.length >> 1], total: perTile.reduce((a, b) => a + b, 0), info: g.renderer.info.render };
}, { x, z, radius });
console.log(JSON.stringify(out));
await browser.close();
