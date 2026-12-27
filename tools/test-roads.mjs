// Roads that follow the ground. Run with node tools/test-roads.mjs. No GPU or browser required, one process per desert.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

const FAR = 12; // m between a road and the natural ground: a trench or a dyke

if (process.argv[2]) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts');
    const climate = Number(process.argv[2]), times = [], kinds = {}, share = {};
    let steepest = 0;
    for (const seed of [climate, climate + 6, climate + 12]) {
      const world = new World(seed), { atlas } = world;
      const ground = (x, z) => world.raw(x + world.offsetX, z + world.offsetZ).height;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const before = performance.now(), { segments, sites } = atlas.district(i, j);
        times.push(performance.now() - before);
        for (const s of sites) kinds[s.kind] = (kinds[s.kind] ?? 0) + 1;
        for (const s of segments) {
          const run = Math.hypot(s.dx, s.dz), slope = Math.abs(s.dy) / run, name = /access|drive|loop|line/.exec(s.way)?.[0] ?? (s.dirt ? 'track' : 'road');
          assert.ok(Number.isFinite(s.x + s.y + s.z + run), 'a road out of numbers');
          if (name === 'road' || name === 'track' || name === 'loop') {
            // The tracks that cross the land, from generation 4 on, climb like a truck does.
            assert.ok(slope <= (/ track$/.test(s.way) ? 0.137 : 0.1), `seed ${seed}: ${s.way} climbs at ${(slope * 100).toFixed(0)} % near ${s.x}, ${s.z}`);
            if (!/ track$/.test(s.way)) steepest = Math.max(steepest, slope);
          }
          else if (name === 'access') assert.ok(slope <= 0.13, `seed ${seed}: ${s.way} climbs at ${(slope * 100).toFixed(0)} % near ${s.x}, ${s.z}`);
          const t = share[name] ??= { far: 0, total: 0, sum: 0 }, gap = Math.abs(ground(s.x, s.z) - s.y);
          t.total++;
          t.sum += gap;
          if (gap > FAR) t.far++;
        }
      }
    }
    // No step in the banks: walk away from the winding roads, on both sides, and close in on every sudden rise.
    let walks = 0;
    for (const seed of [climate, climate + 6]) {
      const world = new World(seed);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const [n, s] of world.atlas.district(i, j).segments.entries()) {
        if (/line|access/.test(s.way) || n % 5) continue;
        const run = Math.hypot(s.dx, s.dz), at = (d) => world.place(s.x + s.dz / run * d, s.z - s.dx / run * d);
        walks++;
        let last = at(-130).height;
        for (let d = -128; d <= 130; d += 2) {
          const next = at(d).height;
          if (Math.abs(next - last) > 1.4) {
            let [a, b, ha, hb] = [d - 2, d, last, next];
            while (b - a > 1e-5) { // (a wall of rock may be very steep: only a true break stays as high however close one looks)
              const m = (a + b) / 2, hm = at(m).height;
              if (Math.abs(hm - ha) > Math.abs(hb - hm)) [b, hb] = [m, hm]; else [a, ha] = [m, hm];
            }
            const [x, z] = [s.x + s.dz / run * a, s.z - s.dx / run * a];
            // The walls of buildings are steps on purpose.
            const wall = world.atlas.district(i, j).sites.some((o) => o.radius > 20 && Math.hypot(o.x - x, o.z - z) < o.radius + 20);
            // So are the sides of a boulder that leans on another: it overhangs, and a height cannot.
            const boulder = world.rocksIn(x - 90, z - 90, x + 90, z + 90).some((o) => o.stone === 'pile' && Math.hypot(o.x - x, o.z - z) < o.radius * 1.6 + 2);
            assert.ok(wall || boulder || Math.abs(hb - ha) < 0.25, `seed ${seed}: step of ${Math.abs(hb - ha).toFixed(2)} m in the bank of ${s.way}, ${x.toFixed(0)}, ${z.toFixed(0)}`);
          }
          last = next;
        }
      }
    }
    times.sort((a, b) => a - b);
    const far = Object.entries(share).map(([name, t]) => `${name} ${(100 * t.far / t.total).toFixed(0)} % (${(t.sum / t.total).toFixed(1)} m)`).join(', ');
    console.log(`desert ${climate}: far from the ground: ${far} | steepest ${(steepest * 100).toFixed(1)} % | ${walks} banks walked | district ${times[times.length >> 1].toFixed(1)} ms, slowest ${times.at(-1).toFixed(0)}`);
    if (process.argv[3]) console.log(JSON.stringify(kinds));
    process.send?.({ far: share.road.far, total: share.road.total });
  } finally {
    await server.close();
  }
} else {
  const found = await Promise.all([0, 1, 2, 3, 4, 5].map((climate) => new Promise((done) => {
    let result;
    fork(process.argv[1], [String(climate)]).on('message', (m) => { result = m; }).on('exit', (code) => done(code ? null : result));
  })));
  if (found.includes(null)) process.exit(1);
  const share = found.reduce((s, r) => s + r.far, 0) / found.reduce((s, r) => s + r.total, 0);
  console.log(`paved roads more than ${FAR} m away from the ground: ${(share * 100).toFixed(1)} %`);
  // (0.15 up to generation 4. The valleys of the fifth, up to 41 m deep, are crossed on longer slopes.)
  assert.ok(share < 0.17, 'the roads ignore the ground');
}
