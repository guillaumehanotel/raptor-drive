// node tools/probes/items2.mjs "x,z": where the dead trees stand around a place (world 177, generation 5), and their triangles.
import { launchOnCard } from '../gpu.mjs';
const [x, z] = (process.argv[2] ?? '5280,18400').split(',').map(Number), port = process.argv[3] ?? '5180';
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); localStorage.setItem('raptor-drive:view-distance', '1200'); });
await page.goto(`http://127.0.0.1:${port}/?seed=177&gen=5&event=none&look=contrast`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ x, z, pattern }) => {
  const kind = new RegExp(pattern);
  const g = window.__game, { terrain, vehicle, props } = g;
  const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  move();
  const hold = setInterval(move, 50);
  await terrain.ready(1200);
  clearInterval(hold); move();
  await new Promise((done) => setTimeout(done, 1500));
  const snags = [];
  for (const tile of terrain.tiles()) for (const item of tile.items) if (kind.test(item.prop)) snags.push([item.prop, Math.round(item.x), Math.round(item.z), +item.scale.toFixed(1)]);
  snags.sort((a, b) => Math.hypot(a[1] - x, a[2] - z) - Math.hypot(b[1] - x, b[2] - z));
  const giants = snags.filter((s) => s[3] > 9).sort((a, b) => b[3] - a[3]);
  const models = {};
  for (const [name, model] of props.models) if (model.batches && kind.test(name)) {
    const tris = (batch) => batch ? batch.meshes.reduce((sum, mesh) => sum + (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3, 0) : 0;
    models[name] = [tris(model.batches.near), tris(model.batches.far), tris(model.batches.distant)];
  }
  return { count: snags.length, nearest: snags.slice(0, 12), giants: giants.slice(0, 6), models };
}, { x, z, pattern: process.env.KIND ?? '^snag' });
console.log(JSON.stringify(out));
await browser.close();
