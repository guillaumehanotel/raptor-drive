// Can one always drive past? node tools/check-paths.mjs [part/parts] [type…]
// WALL=1 closes every road, to see the check fail.
// Every scene that puts something solid near a road is played on several roads; a 2.6 m wide vehicle must find a way through.
import { chromium } from 'playwright';
import { preview } from 'vite';

const args = process.argv.slice(2), [part, parts] = /^\d+\/\d+$/.test(args[0] ?? '') ? args.shift().split('/').map(Number) : [0, 1];
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
// Only positions are checked: the graphics card stays out of it.
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const soft = [], lost = [];
try {
  const page = await browser.newPage({ viewport: { width: 160, height: 90 } });
  page.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
  await page.addInitScript(() => localStorage.setItem('raptor-drive:events', 'on'));
  await page.goto(`${server.resolvedUrls.local[0]}?seed=${1 + part}&hour=14`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
  const kinds = await page.evaluate(() => {
    const g = window.__game;
    g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10);
    g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = true; };
    g.renderer.render = () => {}; // nothing to look at
    return [...g.events.director.schedule.kinds.values()].filter((k) => k.scale !== 'micro' && !['flight', 'birds', 'herd', 'heavens'].includes(k.family)).map((k) => k.type);
  });
  // Those asked for by name are seen with what moves too: rocks once they have fallen.
  const mine = args.length ? kinds.filter((k) => args.includes(k)) : kinds.filter((_, n) => n % parts === part);
  for (const type of mine) {
    const named = args.length > 0;
    const { results: seen, tries } = await page.evaluate(async ({ type, wall, moving }) => {
      const g = window.__game, { terrain, vehicle, events } = g, results = [];
      let tries = 0, bare = 0;
      const places = events.director.schedule.land.sites(0, 0, 15000);
      for (let n = 1; n < 260 + places.length && results.length < 2 && tries < 4; n++) {
        const { schedule } = events.director, { land } = schedule, kind = schedule.kinds.get(type);
        const r = 130 * Math.sqrt(n), a = n * 2.399, site = n < 260 ? null : places[n - 260], lane = land.lane(site ? site.x : Math.cos(a) * r, site ? site.z : Math.sin(a) * r, 900)?.lane;
        if (!lane) continue;
        const spot = { x: lane.x, z: lane.z, y: lane.y, yaw: lane.yaw }, hour = [14, 22, 6.5, 18.5][n % 4];
        const c = land.context(spot.x, spot.z, { hour, clock: 900, wind: 1, sand: 0, rain: 0, speed: 20, zombies: true, truck: { x: spot.x, z: spot.z, heading: 0 } });
        if (kind.every !== 0 && kind.weight(c) <= 0) continue;
        const probe = kind.place ? kind.place(c, spot, (k) => land.roll(k, n, 9), land) : spot;
        const road = probe && land.lane(probe.x, probe.z, 60)?.lane;
        if (!road) continue;
        tries++;
        events.clear(); g.zombies.clear();
        events.director.schedule.update = () => [];
        const back = 45, fx = Math.sin(road.yaw), fz = Math.cos(road.yaw), x = road.x - fx * back, z = road.z - fz * back;
        const move = () => { vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.4, z }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true); };
        move();
        const hold = setInterval(move, 40);
        await Promise.race([terrain.ready(260), new Promise((done) => setTimeout(done, 2500))]);
        clearInterval(hold); move(); vehicle.reset(); g.daylight.hour = hour;
        const made = events.director.schedule.force(type, { ...events.now, speed: 20, clock: events.director.clock }, { x: probe.x, y: probe.y, z: probe.z, yaw: probe.yaw });
        if (!made) continue;
        let worst = null;
        for (let t = 0; t < 320; t++) {
          events.update(0.05, vehicle, g.camera, true, false);
          if (t % 40 === 39) await new Promise((done) => setTimeout(done, 0));
          if (![120, 319].includes(t)) continue;
          // Boxes seen from above, in the frame of the road: v along, u aside.
          const boxes = [...events.field.solids.values()].filter((s) => moving || !s.moving).map(({ collider }) => {
            const p = collider.translation(), q = collider.rotation(), h = collider.halfExtents(), corner = [];
            for (let k = 0; k < 8; k++) {
              const v = [k & 1 ? h.x : -h.x, k & 2 ? h.y : -h.y, k & 4 ? h.z : -h.z], cx = 2 * (q.y * v[2] - q.z * v[1]), cy = 2 * (q.z * v[0] - q.x * v[2]), cz = 2 * (q.x * v[1] - q.y * v[0]);
              const wx = p.x + v[0] + q.w * cx + q.y * cz - q.z * cy, wy = p.y + v[1] + q.w * cy + q.z * cx - q.x * cz, wz = p.z + v[2] + q.w * cz + q.x * cy - q.y * cx, dx = wx - road.x, dz = wz - road.z;
              corner.push([dx * fz - dz * fx, dx * fx + dz * fz, wy]);
            }
            return corner;
          }).filter((b) => b.some(([u, v]) => Math.abs(v) < 40 && Math.abs(u) < 40));
          if (!boxes.length) continue;
          const hulls = boxes.map((b) => {
            const low = Math.min(...b.map((c) => c[2])), high = Math.max(...b.map((c) => c[2])), pts = b.map(([u, v]) => [u, v]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
            const half = (list) => { const out = []; for (const p of list) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 1e-9) out.pop(); out.push(p); } return out.slice(0, -1); };
            return { low, high, hull: [...half(pts), ...half([...pts].reverse())] };
          });
          if (wall) hulls.push({ low: -1e4, high: 1e4, hull: [[-40, -0.5], [40, -0.5], [40, 0.5], [-40, 0.5]] });
          const STEP = 0.6, WIDE = 30, LONG = 42, columns = Math.round(2 * WIDE / STEP), rows = Math.round(2 * LONG / STEP), free = new Uint8Array(columns * rows);
          const deck = Array.from({ length: rows }, (_, j) => { const v = -LONG + (j + 0.5) * STEP; return land.lane(road.x + fx * v, road.z + fz * v, 60)?.lane.y ?? road.y; });
          for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
            const u = -WIDE + (i + 0.5) * STEP, v = -LONG + (j + 0.5) * STEP, wx = road.x + u * fz + v * fx, wz = road.z - u * fx + v * fz, paved = Math.abs(u) < road.width - 1, y = paved ? deck[j] : terrain.height(wx, wz);
            if (!paved && (Math.abs(terrain.height(wx + 1, wz) - y) > 0.9 || Math.abs(terrain.height(wx, wz + 1) - y) > 0.9)) continue; // too steep to go around by there
            free[j * columns + i] = hulls.every(({ low, high, hull }) => {
              if (low > y + 2.4 || high < y + 0.35) return true;
              let inside = true, near = Infinity;
              for (let k = 0; k < hull.length; k++) {
                const [ax, ay] = hull[k], [bx, by] = hull[(k + 1) % hull.length], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey || 1)));
                if (ex * (v - ay) - ey * (u - ax) < 0) inside = false;
                near = Math.min(near, Math.hypot(u - ax - ex * t, v - ay - ey * t));
              }
              return !inside && near > 1.3;
            }) ? 1 : 0;
          }
          const queue = [];
          for (let i = 0; i < columns; i++) if (free[i]) { free[i] = 2; queue.push(i); }
          let through = false;
          while (queue.length) { const at = queue.pop(), i = at % columns, j = (at - i) / columns; if (j === rows - 1) { through = true; break; } for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < columns && b < rows && free[b * columns + a] === 1) { free[b * columns + a] = 2; queue.push(b * columns + a); } } }
          worst = { solids: Math.max(worst?.solids ?? 0, boxes.length), through: (worst?.through ?? true) && through };
        }
        if (!worst) { if (++bare > 1) break; }
        else results.push({ ...worst, at: `${Math.round(road.x)},${Math.round(road.z)}` });
      }
      return { results, tries, bare };
    }, { type, wall: !!process.env.WALL, moving: named });
    if (!seen.length) { (tries ? soft : lost).push(type); continue; }
    const closed = seen.filter((s) => !s.through);
    if (closed.length) bad++;
    console.log(closed.length ? 'CLOSED' : 'open  ', type, seen.map((s) => `${s.solids} solids at ${s.at}${s.through ? '' : ' BLOCKED'}`).join(' | '));
  }
} finally {
  await browser.close();
  await server.close();
}
if (soft.length) console.log('nothing solid:', soft.join(' '));
if (lost.length) console.log('NOT PLACED on a road:', lost.join(' '));
console.log(bad ? `${bad} FAILED` : 'Paths OK');
process.exitCode = bad ? 1 : 0;
