// Drives the truck through the places one can play with: over the ramps, under the wings, through the pipes.
//
//   npm run build && node tools/check-places.mjs [name…]
//
// On the real graphics card, in real time: about 6 s each. A jump must leave the ground, and the truck must come out on the other side.
import { createServer, preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

// From where, in the axes of the place, towards where, at what speed (m/s), then the seconds in the air that are expected.
const WAYS = {
  'crash jump': [[-60, 0], [60, 0], 24, 0.5], 'crash road': [[-75, 0], [-52, -8], 12, 0], 'scrapyard crush': [[-60, 0], [18, 0], 20, 0.15],
  'boneyard avenue': [[-62, 0], [70, 0], 22, 0], 'fossil spine': [[-66, 0], [-16, 3], 16, 0], 'pipes tunnel': [[-62, 0], [-2, 0], 16, 0],
  'ships dock': [[-60, 2], [60, 2], 24, 0.3], 'railyard leap': [[-60, 34], [80, 34], 27, 0.6], 'wind zigzag': [[-70, 0], [90, 0], 20, 0],
  'base course': [[-84, -5.6], [-32, -5.6], 20, 0.25], 'camp arena': [[-40, -26], [36, -26], 20, 0.25], 'airfield takeoff': [[0, 90], [0, 290], 30, 0.6],
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WAYS);

globalThis.location = new URL('http://localhost/');
const source = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const found = {};
try {
  const { World } = await source.ssrLoadModule('/src/worldgen.ts');
  for (let seed = 1; seed <= 30 && names.some((name) => !found[name]); seed++) {
    const { atlas } = new World(seed, 4);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const place = atlas.programme(i, j).place;
      if (!place || !names.some((name) => !found[name] && name.startsWith(place))) continue;
      const site = atlas.compound(atlas.network.mesh.node(i, j)).sites.find((s) => s.kind === place), name = `${place} ${site?.variant}`;
      if (site && names.includes(name)) found[name] ??= { seed, x: site.x, z: site.z, yaw: site.yaw };
    }
  }
} finally { await source.close(); }

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } }), browser = await launchOnCard();
let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('raptor-drive:events', 'off'));
  await page.goto(`${server.resolvedUrls.local[0]}?gen=4&seed=1`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
  await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
  for (const name of names) {
    const site = found[name];
    if (!site) { console.log('FAILED', name, 'nowhere to be found'); bad++; continue; }
    const [from, to, speed, expected] = WAYS[name];
    const seen = await page.evaluate(async ([site, from, to, speed]) => {
      const g = window.__game, { terrain, vehicle, props } = g, sin = Math.sin(site.yaw), cos = Math.cos(site.yaw), at = ([x, z]) => [site.x + x * cos + z * sin, site.z - x * sin + z * cos];
      const [x0, z0] = at(from), [x1, z1] = at(to), heading = Math.atan2(x1 - x0, z1 - z0), long = Math.hypot(x1 - x0, z1 - z0);
      if (terrain.generator.seed !== site.seed) { terrain.change(site.seed, 4); props.reset(); }
      g.controls.poll = () => {
        const { x, z } = vehicle.chassis.translation(), along = (x - x0) * Math.sin(heading) + (z - z0) * Math.cos(heading), v = vehicle.chassis.linvel(), wanted = Math.atan2(x0 + Math.sin(heading) * (along + 14) - x, z0 + Math.cos(heading) * (along + 14) - z);
        const q = vehicle.chassis.rotation(), now = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), off = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
        g.input.throttle = Math.hypot(v.x, v.z) < speed ? 1 : 0; g.input.brake = 0; g.input.handbrake = false; g.input.steer = Math.max(-1, Math.min(1, off * 2.5));
      };
      const hold = () => { vehicle.chassis.setTranslation({ x: x0, y: terrain.height(x0, z0) + 1, z: z0 }, true); vehicle.chassis.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true); };
      vehicle.travel(x0, z0);
      const ready = terrain.ready(300);
      const keep = setInterval(hold, 30);
      await ready; await new Promise((done) => setTimeout(done, 1500)); clearInterval(keep); hold();
      vehicle.chassis.setLinvel({ x: Math.sin(heading) * speed, y: 0, z: Math.cos(heading) * speed }, true);
      let far = 0, air = 0, highest = 0, last = performance.now(), upside = 0, down = false; // down: the wheels have touched the ground
      const start = last;
      while (performance.now() - start < Math.max(4500, long / speed * 1800) && far < long) {
        await new Promise((done) => requestAnimationFrame(done));
        const now = performance.now(), p = vehicle.chassis.translation(), q = vehicle.chassis.rotation();
        far = Math.max(far, (p.x - x0) * Math.sin(heading) + (p.z - z0) * Math.cos(heading));
        down ||= vehicle.airTime === 0; if (down) air = Math.max(air, vehicle.airTime); highest = Math.max(highest, p.y - terrain.height(p.x, p.z)); if (1 - 2 * (q.x * q.x + q.z * q.z) < 0.2) upside += now - last;
        last = now;
      }
      return { share: +(far / long).toFixed(2), air: +air.toFixed(2), highest: +highest.toFixed(1), upside: Math.round(upside), seconds: +((performance.now() - start) / 1000).toFixed(1) };
    }, [site, from, to, speed]);
    const failed = seen.share < 0.97 || seen.air < expected;
    if (failed) bad++;
    console.log(failed ? 'FAILED' : 'ok    ', name.padEnd(18), `world ${site.seed}`, JSON.stringify(seen));
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name.replace(' ', '-')}.jpg`, type: 'jpeg', quality: 85 });
  }
  if (errors.length) { bad++; console.log('FAILED', errors.slice(0, 5)); }
} finally { await browser.close(); await server.close(); }
console.log(bad ? `${bad} FAILED` : 'Places OK');
process.exitCode = bad ? 1 : 0;
