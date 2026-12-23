// Pictures of the six deserts in the real game, without the interface, on the real graphics card.
//
//   npm run build && node tools/shoot-deserts.mjs [folder] [--hours 12,18.6] [--first 0] [--only 0,3] [--spots "5:238,-766,140 2:0,0,30"] [--gen 1]
//
// spots: seed:x,z,heading in degrees, instead of the starts.
// gen: version of the worlds. Spots are in those of today, the starts in those of one desert each, so that six seeds show them all.
// For each desert: behind the truck at the start, and from 45 m above. One picture sheet per hour.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const hours = flag('hours', '12').split(','), first = Number(flag('first', 0)), only = flag('only', '0,1,2,3,4,5').split(',').map(Number);
const spots = flag('spots', ''), gen = Number(flag('gen', spots ? '2' : '1'));
const jobs = spots ? spots.trim().split(/\s+/).map((spot) => { const [seed, at] = spot.split(':'); return { seed: Number(seed), at: at.split(',').map(Number) }; })
  : only.map((climate) => ({ seed: first - (first % 6) + climate, at: [] }));
const dir = args[0] ?? 'bench-results/deserts';
const size = { width: 1280, height: 720 }, small = { width: 800, height: 450 };

await mkdir(dir, { recursive: true });
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  // The game is loaded once, then changes desert. Its loop has stopped by itself: the bench is over.
  const page = await browser.newPage({ viewport: size });
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto(`${server.resolvedUrls.local[0]}?bench=dunes&seed=${jobs[0].seed}&gen=${gen}&hour=${hours[0]}&warmup=2&frames=2`);
  await page.waitForFunction(() => window.__perf, null, { timeout: 100000 });
  const travel = ({ seed, at }) => page.evaluate(async ([seed, at, gen]) => {
    const { terrain, props, vehicle } = window.__game, { position } = vehicle.body;
    const [x, z] = at.length === 3 ? at : [0, 0];
    const above = position.y - terrain.height(position.x, position.z);
    if (terrain.generator.seed !== seed) { terrain.change(seed, gen); props.reset(); }
    const ready = terrain.ready(1200);
    const loading = setInterval(() => terrain.follow(x, z), 8);
    await ready;
    clearInterval(loading);
    props.update(x, z);
    position.set(0, terrain.height(0, 0) + above, 0);
    vehicle.body.updateMatrixWorld(true);
  }, [seed, at, gen]);
  const shoot = async ({ seed, at }, hour, n) => {
    const files = [];
    for (const [name, back, up, down] of at.length === 3 ? [['place', 0, 6, 0], ['high', 0, 60, 14]] : [['start', 9, 3.4, 1], ['high', 30, 45, 8]]) {
      const url = await page.evaluate(([back, up, down, at, hour]) => {
        const { camera, renderer, scene, terrain, props, daylight, vehicle } = window.__game;
        const [x, z, heading] = at.length === 3 ? at : [0, 0, 0];
        const a = heading * Math.PI / 180, eye = [x - Math.sin(a) * back, z - Math.cos(a) * back];
        daylight.hour = hour;
        for (let n = 0; n < 4; n++) daylight.update(0.001, vehicle.body.position);
        scene.fog.far = 1200 * window.__game.clearness(x, z);
        camera.position.set(eye[0], Math.max(terrain.height(...eye) + 1.5, terrain.height(x, z) + up), eye[1]);
        camera.lookAt(eye[0] + Math.sin(a) * 100, camera.position.y - Math.tan(down * Math.PI / 180) * 100, eye[1] + Math.cos(a) * 100);
        camera.updateMatrixWorld();
        props.aim(camera);
        terrain.aim(camera);
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/jpeg', 0.92);
      }, [back, up, down, at, Number(hour)]);
      const file = `${dir}/${n}-${seed}-${hour}-${name}.jpg`;
      await sharp(Buffer.from(url.split(',')[1], 'base64')).toFile(file);
      files.push(file);
    }
    return files;
  };
  const pictures = Object.fromEntries(hours.map((hour) => [hour, []]));
  for (const [n, job] of jobs.entries()) {
    await travel(job);
    for (const hour of hours) pictures[hour].push(await shoot(job, hour, n));
  }
  for (const hour of hours) {
    const files = pictures[hour];
    const sheet = files.flatMap((pair, row) => pair.map((input, column) => ({ input, row, column })));
    await sharp({ create: { width: small.width * 2, height: small.height * files.length, channels: 3, background: '#000' } })
      .composite(await Promise.all(sheet.map(async ({ input, row, column }) => ({
        input: await sharp(input).resize(small.width, small.height).toBuffer(), left: column * small.width, top: row * small.height,
      })))).jpeg({ quality: 88 }).toFile(`${dir}/sheet-${hour}.jpg`);
    console.log(`${dir}/sheet-${hour}.jpg`);
  }
} finally {
  await browser.close();
  await server.close();
}
