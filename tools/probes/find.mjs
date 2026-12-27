// node tools/probes/find.mjs "x,z" prefix: where the closest things of a kind stand around a place (world 177, generation 5).
import { launchOnCard } from '../gpu.mjs';
const [spot, prefix] = [process.argv[2] ?? '0,0', process.argv[3] ?? 'mound'];
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://127.0.0.1:5180/?seed=177&gen=5&event=none`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
const [x, z] = spot.split(',').map(Number);
console.log(JSON.stringify(await page.evaluate(async ({ x, z, prefix }) => {
  const g = window.__game, { terrain, vehicle } = g;
  const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  move();
  const ready = terrain.ready(1200), hold = setInterval(move, 50);
  await ready;
  clearInterval(hold);
  const found = [];
  for (const tile of terrain.tiles()) for (const item of tile.items) if (item.prop.startsWith(prefix)) found.push({ prop: item.prop, x: Math.round(item.x), z: Math.round(item.z), scale: +item.scale.toFixed(1), d: Math.round(Math.hypot(item.x - x, item.z - z)) });
  return found.sort((a, b) => a.d - b.d).slice(0, 14);
}, { x, z, prefix })));
await browser.close();
