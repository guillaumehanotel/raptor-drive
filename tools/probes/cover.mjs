// node tools/probes/cover.mjs "x,z": what the cover draws around a place (world 177, generation 5).
import { launchOnCard } from '../gpu.mjs';
const [x, z] = (process.argv[2] ?? '10643,20600').split(',').map(Number);
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
page.on('pageerror', (e) => console.log('pageerror:', String(e).slice(0, 300)));
await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); });
await page.goto(`http://127.0.0.1:5180/?seed=${process.env.SEED ?? 177}&gen=5&event=none&look=contrast`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ x, z }) => {
  const g = window.__game, { terrain, vehicle } = g;
  const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  move();
  const hold = setInterval(move, 50);
  await terrain.ready(1200);
  await new Promise((done) => setTimeout(done, 4000));
  clearInterval(hold);
  const found = [];
  g.scene.traverse((o) => { if (o.isInstancedMesh && /^cover-/.test(o.material?.name ?? '')) found.push([o.material.name, o.count, o.visible, o.geometry.index.count / 3]); });
  return { found, info: g.renderer.info.render, camera: g.camera.position.toArray().map(Math.round) };
}, { x, z });
console.log(JSON.stringify(out));
await browser.close();
