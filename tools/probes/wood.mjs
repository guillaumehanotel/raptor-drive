// node tools/probes/wood.mjs "x,z" [port]: what stands in the view around a place (world 177, generation 5), and what it costs.
import { launchOnCard } from '../gpu.mjs';
const [x, z] = (process.argv[2] ?? '9664,21300').split(',').map(Number), port = process.argv[3] ?? '5180';
const browser = await launchOnCard({});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); localStorage.setItem('raptor-drive:view-distance', '1200'); });
await page.goto(`http://127.0.0.1:${port}/?seed=177&gen=5&event=none&look=contrast`);
await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });
const out = await page.evaluate(async ({ x, z }) => {
  const g = window.__game, { terrain, vehicle, props } = g;
  const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); };
  move();
  const hold = setInterval(move, 50);
  await terrain.ready(1200);
  clearInterval(hold); move();
  await new Promise((done) => setTimeout(done, 1500));
  const counts = {}, kinds = {};
  let total = 0, tiles = 0, fullest = 0;
  for (const tile of terrain.tiles()) {
    tiles++; fullest = Math.max(fullest, tile.items.length);
    for (const item of tile.items) {
      if (Math.hypot(item.x - x, item.z - z) > 1200) continue;
      total++; counts[item.prop] = (counts[item.prop] ?? 0) + 1; kinds[item.kind] = (kinds[item.kind] ?? 0) + 1;
    }
  }
  const models = {};
  for (const [name, model] of props.models) if (model.batches && /joshua|dead_trunk|saguaro|bush_a|boulder_3/.test(name)) {
    const tris = (batch) => batch.meshes.reduce((sum, mesh) => sum + (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3, 0);
    models[name] = [tris(model.batches.near), tris(model.batches.far), model.batches.far.count];
  }
  const times = [];
  for (let n = 0; n < 12; n++) { props.last.set(Infinity, Infinity); const t = performance.now(); props.update(x, z); times.push(performance.now() - t); }
  times.sort((a, b) => a - b);
  const info = g.renderer.info?.render ?? {}; const lots = {}; for (const [name, model] of props.models) if (model.batches?.distant && model.batches.distant.count) lots[name] = [model.batches.far.count, model.batches.distant.count, model.batches.distant.meshes.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0)];
  const woods = []; for (const tile of terrain.tiles()) { const trees = tile.items.filter((item) => /^(joshua|saguaro)/.test(item.prop)); if (trees.length > 14) woods.push([trees.length, Math.round(trees.reduce((s, t) => s + t.x, 0) / trees.length), Math.round(trees.reduce((s, t) => s + t.z, 0) / trees.length), trees.filter((t) => t.scale > 6.5).length]); } woods.sort((a, b) => b[0] - a[0]);
  return { woods: woods.slice(0, 14), lots, patches: props.shadows.count, total, tiles, fullest, kinds, top: Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 18), models, refreshMs: +times[6].toFixed(2), calls: info.calls, triangles: info.triangles };
}, { x, z });
console.log(JSON.stringify(out, null, 1).replace(/\n\s+(?=[\d"\]])/g, ' '));
await browser.close();
