// The same places at the same hours, from two builds of the game, side by side: what a change does to the pictures.
//
//   node tools/compare.mjs bench-results/builds/reference dist [--out bench-results/compare] [--hours 6.4,12,18.6] [--spots "177:0,0,30 …"] [--lines 720] [--part 1/2]
//
// spots: seed:x,z,heading in degrees. Without them, places along the ride of ?bench=ride, one in each desert, and two other worlds.
// lines: height of the pictures, in points. The game draws the ground with it in mind.
// part: only the first half of the places, so that two of these can run side by side.
// Each file has the first build on the left, the second one on the right, and under them what differs, eight times stronger.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const out = flag('out', 'bench-results/compare'), hours = flag('hours', '6.4,12,18.6').split(',').map(Number), gen = Number(flag('gen', 3)), spots = flag('spots', ''), [part, parts] = flag('part', '1/1').split('/').map(Number), builds = args.slice(0, 2);
const height = Number(flag('lines', 720)), size = { width: Math.round(height * 16 / 9), height };
const places = spots ? spots.trim().split(/\s+/).map((spot) => { const [seed, at] = spot.split(':'), [x, z, heading] = at.split(',').map(Number); return { seed: Number(seed), x, z, heading }; }) : null;

/** Runs in the page: where to look from. On the way of the ride, looking along it then across it, in each desert, and in other worlds. */
function defaults() {
  const { generator } = window.__game.terrain, { atlas } = generator, road = atlas.nearest(0, 0, 400), found = [];
  let { at } = road, x = 0, z = 0;
  for (let s = 0; s <= 9000; s += 20) {
    const lane = atlas.follow(road.kind, road.index, at);
    if (s % 1500 === 0 && s) found.push({ seed: 177, x: lane.x, z: lane.z, heading: Math.round(Math.atan2(lane.x - x, lane.z - z) * 180 / Math.PI + (s % 3000 ? 0 : 70)) });
    [x, z] = [lane.x, lane.z];
    at -= 20 * lane.stride;
  }
  for (let n = 1, deserts = new Set(); n < 4000 && deserts.size < 6; n++) {
    const x = Math.round(Math.cos(n * 2.4) * 900 * Math.sqrt(n)), z = Math.round(Math.sin(n * 2.4) * 900 * Math.sqrt(n)), weights = Array.from(generator.biomesAt(x, z)), desert = weights.findIndex((w) => w > 0.98);
    if (desert < 0 || deserts.has(desert)) continue;
    deserts.add(desert);
    found.push({ seed: 177, x, z, heading: (n * 77) % 360 });
  }
  return [...found, { seed: 42, x: 0, z: 0, heading: 40 }, { seed: 9, x: 600, z: 400, heading: 200 }];
}

async function shoot(page, { seed, x, z, heading }, hour, up) {
  const url = await page.evaluate(async ([seed, x, z, heading, hour, up, gen, lines]) => {
    const { camera, daylight, props, renderer, scene, terrain, vehicle } = window.__game;
    if (terrain.generator.seed !== seed) { terrain.change(seed, gen); props.reset(); }
    if (window.__at !== `${seed},${x},${z}`) {
      window.__at = `${seed},${x},${z}`;
      const ready = terrain.ready(1200), follow = () => terrain.follow(x, z, { x: 0, z: 0 }, { away: 0, lines }), loading = setInterval(follow, 8);
      await ready;
      clearInterval(loading);
      // The detail comes in little by little.
      for (let n = 0; n < 60; n++) { follow(); await new Promise((done) => setTimeout(done, 8)); }
      props.update(x, z);
    }
    daylight.hour = hour;
    for (let n = 0; n < 4; n++) daylight.update(0.001, vehicle.body.position);
    scene.fog.far = 1200 * window.__game.clearness(x, z);
    const a = heading * Math.PI / 180;
    camera.position.set(x, terrain.height(x, z) + up, z);
    camera.lookAt(x + Math.sin(a) * 100, camera.position.y - (up > 20 ? 22 : 3), z + Math.cos(a) * 100);
    camera.updateMatrixWorld();
    props.aim(camera);
    terrain.aim(camera);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  }, [seed, x, z, heading, hour, up, gen, size.height]);
  return Buffer.from(url.split(',')[1], 'base64');
}

await mkdir(out, { recursive: true });
// The servers first: Windows takes a moment to notice them.
const servers = [], pages = [];
for (const outDir of builds) servers.push(await preview({ logLevel: 'error', build: { outDir }, preview: { host: '127.0.0.1', port: 0 } }));
const browser = await launchOnCard();
try {
  for (const [n, outDir] of builds.entries()) {
    const page = await browser.newPage({ viewport: size });
    pages.push(page);
    page.on('pageerror', (e) => console.log('ERR', outDir, e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::|radio/i.test(m.text())) console.log('ERR', outDir, m.text().slice(0, 300)); });
    await page.goto(`${servers[n].resolvedUrls.local[0]}?bench=dunes&seed=177&gen=${gen}&hour=12&warmup=2&frames=2`);
    await page.waitForFunction(() => window.__perf, null, { timeout: 100000 });
  }
  const list = (places ?? await pages[0].evaluate(defaults)).filter((_, n) => n % parts === part - 1), rows = [];
  for (const place of list) for (const hour of hours) for (const [name, up] of [['low', 2.6], ['high', 45]]) {
    const pair = await Promise.all(pages.map((page) => shoot(page, place, hour, up))), [a, b] = await Promise.all(pair.map((png) => sharp(png).removeAlpha().raw().toBuffer()));
    const apart = Buffer.alloc(a.length);
    let sum = 0, strong = 0;
    for (let k = 0; k < a.length; k += 3) {
      const d = Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2]));
      sum += d;
      if (d > 24) strong++;
      apart.fill(Math.min(255, d * 8), k, k + 3);
    }
    const pixels = a.length / 3, file = `${place.seed}_${Math.round(place.x)}_${Math.round(place.z)}-${hour}-${name}.jpg`, raw = { width: size.width, height: size.height, channels: 3 };
    await sharp({ create: { width: size.width * 2 + 8, height: size.height * 1.5 + 8, channels: 3, background: '#000' } }).composite([
      { input: pair[0], left: 0, top: 0 }, { input: pair[1], left: size.width + 8, top: 0 },
      { input: await sharp(apart, { raw }).resize(size.width / 2, size.height / 2).png().toBuffer(), left: (size.width * 3) / 4 + 4, top: size.height + 8 },
    ]).jpeg({ quality: 86 }).toFile(`${out}/${file}`);
    rows.push({ file, mean: Number((sum / pixels / 2.55).toFixed(3)), strong: Number(((100 * strong) / pixels).toFixed(2)) });
    console.log(`${file}: ${rows.at(-1).mean} % apart on average, ${rows.at(-1).strong} % of the points clearly`);
  }
  await writeFile(`${out}/compare.json`, JSON.stringify(rows, null, 1));
} finally {
  await browser.close();
  for (const server of servers) await server.close();
}
