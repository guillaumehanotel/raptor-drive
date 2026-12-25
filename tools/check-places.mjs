// Drives the truck through the places one can play with: over the ramps, under the wings, through the pipes, up to the
// top of the great shapes that can be climbed.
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
  // Along the tracks between the roads.
  'stunts loops': [[-72, 0], [58, 0], 22, 0.4], 'stunts gauntlet': [[-72, 0], [54, 0], 20, 0], 'stunts bigair': [[-88, 0], [60, 0], 29, 0.6],
  'jump kickers': [[-46, 0], [46, 0], 19, 0.3], 'jump mounds': [[-46, 0], [46, 0], 19, 0.3], 'jump planks': [[-46, 0], [46, 0], 19, 0.3],
};
// The whole track that enters a great shape, at this speed.
const TRACKS = { 'up ramp': 17, 'up serpentine': 9, 'up ridge': 15, 'into split': 14, 'into dryfall': 14, 'into meteor': 17, 'into cirque': 14 };
const names = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(WAYS), ...Object.keys(TRACKS)];

globalThis.location = new URL('http://localhost/');
const source = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const found = {};
try {
  const { World } = await source.ssrLoadModule('/src/worldgen.ts'), { triangleOf } = await source.ssrLoadModule('/src/network.ts');
  for (let seed = 1; seed <= 30 && names.some((name) => !found[name] && (name in TRACKS || /^(stunts|jump)/.test(name))); seed++) {
    const { atlas } = new World(seed, 4), { mesh } = atlas.network;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const o of mesh.ring(mesh.node(i, j))) {
      const n = mesh.node(i, j), t = triangleOf(n, o, mesh.rightOf(n, o)), { segments, sites } = atlas.drive(t), shape = atlas.feature(t);
      for (const s of sites) if (names.includes(`${s.kind} ${s.variant}`)) found[`${s.kind} ${s.variant}`] ??= { seed, x: s.x, z: s.z, yaw: s.yaw };
      const name = shape && segments.length && names.find((k) => k in TRACKS && k.split(' ')[1] === shape.kind);
      // The last 400 m: enough for two hairpins.
      if (name) found[name] ??= { seed, line: [...segments.map(({ x, z }) => [x, z]), [segments.at(-1).x + segments.at(-1).dx, segments.at(-1).z + segments.at(-1).dz]].slice(Math.max(3, segments.length - 31)) };
    }
  }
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
    const [from, to, speed, expected] = WAYS[name] ?? [null, null, TRACKS[name], 0];
    const seen = await page.evaluate(async ([site, from, to, speed]) => {
      const g = window.__game, { terrain, vehicle, props } = g, sin = Math.sin(site.yaw), cos = Math.cos(site.yaw), at = ([x, z]) => [site.x + x * cos + z * sin, site.z - x * sin + z * cos];
      const line = site.line ?? [at(from), at(to)], run = [0];
      for (let k = 1; k < line.length; k++) run.push(run[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
      const [x0, z0] = line[0], heading = Math.atan2(line[1][0] - x0, line[1][1] - z0), long = run.at(-1);
      // How far along the line, never looking more than a little ahead: it comes back beside itself.
      let along = 0;
      const progress = ({ x, z }) => {
        let best = Infinity, found = along;
        for (let k = 1; k < line.length; k++) {
          if (run[k] < along - 6 || run[k - 1] > along + 25) continue;
          const [ax, az] = line[k - 1], dx = line[k][0] - ax, dz = line[k][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
          if (d < best) { best = d; found = run[k - 1] + t * (run[k] - run[k - 1]); }
        }
        return (along = Math.max(along, found));
      };
      const ahead = (d) => { const k = Math.max(1, run.findIndex((r) => r >= d)) , last = d >= long, a = line[last ? line.length - 2 : k - 1], b = line[last ? line.length - 1 : k], from = run[last ? line.length - 2 : k - 1], t = (d - from) / Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
      if (terrain.generator.seed !== site.seed) { terrain.change(site.seed, 4); props.reset(); }
      g.controls.poll = () => {
        const { x, z } = vehicle.chassis.translation(), v = vehicle.chassis.linvel(), [tx, tz] = ahead(progress({ x, z }) + (site.line ? Math.max(8, speed * 0.7) : 14)), wanted = Math.atan2(tx - x, tz - z);
        const q = vehicle.chassis.rotation(), now = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), off = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
        g.input.throttle = Math.hypot(v.x, v.z) < speed ? 1 : 0; g.input.brake = site.line && Math.hypot(v.x, v.z) > speed + 3 ? 0.5 : 0; g.input.handbrake = false; g.input.steer = Math.max(-1, Math.min(1, off * 2.5));
      };
      const hold = () => { vehicle.chassis.setTranslation({ x: x0, y: terrain.height(x0, z0) + 1, z: z0 }, true); vehicle.chassis.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true); };
      vehicle.travel(x0, z0);
      const ready = terrain.ready(300);
      const keep = setInterval(hold, 30);
      await ready; await new Promise((done) => setTimeout(done, 1500)); clearInterval(keep); hold();
      vehicle.chassis.setLinvel({ x: Math.sin(heading) * speed, y: 0, z: Math.cos(heading) * speed }, true);
      let far = 0, air = 0, highest = 0, last = performance.now(), upside = 0, down = false; // down: the wheels have touched the ground
      const start = last;
      while (performance.now() - start < Math.max(4500, long / speed * 1800) && far < long * 0.985) {
        await new Promise((done) => requestAnimationFrame(done));
        const now = performance.now(), p = vehicle.chassis.translation(), q = vehicle.chassis.rotation();
        far = progress(p);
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
