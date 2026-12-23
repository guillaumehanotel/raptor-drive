// What makes each desert itself. Run with node tools/test-deserts.mjs. No GPU or browser required, one process per desert.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

async function load(work) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    work((await server.ssrLoadModule('/src/worldgen.ts')).World);
  } finally {
    await server.close();
  }
}

/** What makes each desert itself: least and most, in % of the ground, or m for the height above which 1 % of it stands. */
const SIGNATURES = {
  Sahara: { sand: [80, 97], rock: [0, 4], top: [45, 95], steep: [0, 8] },
  Mojave: { gravel: [45, 75], rock: [12, 34], top: [130, 290], steep: [2, 12] },
  Outback: { flat: [70, 99], rock: [0, 8], top: [8, 170], steep: [0, 5] },
  Atacama: { salt: [12, 30], basalt: [28, 55], top: [160, 340], steep: [2, 12] },
  Namib: { sand: [72, 97], rock: [0, 6], top: [60, 125], steep: [0, 9] },
  Arizona: { rock: [15, 50], salt: [0, 6], top: [60, 130], steep: [4, 20] },
};
/** Sampled away from roads and buildings: six worlds of one desert, then the same desert in worlds that have them all. */
function signature(climate, World, gen) {
  const count = { sand: 0, gravel: 0, rock: 0, salt: 0, basalt: 0, flat: 0, steep: 0 }, heights = [];
  for (let k = 0; k < (gen === 1 ? 6 : 12); k++) {
    const world = new World(climate + 6 * k, gen);
    for (let n = 0; n < (gen === 1 ? 700 : 2800); n++) {
      const [x, z] = gen === 1 ? [(n % 28 - 14) * 860 + 131, (Math.floor(n / 28) - 12) * 960 + 77] : [(n % 56 - 28) * 1220 + 131, (Math.floor(n / 56) - 25) * 1240 + 77];
      // Only where this desert is alone, relief included.
      if (gen > 1 && (world.biomesAt(x, z)[climate] < 1 || world.region(x, z).biome !== climate)) continue;
      const p = world.place(x, z);
      if (p.reserve || p.width) continue;
      const slope = d => Math.hypot(world.place(x + d, z).height - p.height, world.place(x, z + d).height - p.height) / d;
      count[p.rock > 0.5 ? 'rock' : p.salt > 0.5 ? 'salt' : p.gravel > 0.5 ? 'gravel' : 'sand']++;
      if (p.mud < -0.5) count.basalt++;
      if (slope(4) > 0.5) count.steep++;
      if (slope(60) < 0.06) count.flat++;
      heights.push(p.height);
    }
  }
  heights.sort((a, b) => a - b);
  const found = Object.fromEntries(Object.entries(count).map(([key, n]) => [key, 100 * n / heights.length]));
  found.top = heights[Math.floor(heights.length * 0.99)];
  const [name, ranges] = Object.entries(SIGNATURES)[climate];
  for (const [key, [least, most]] of Object.entries(ranges)) {
    assert.ok(found[key] >= least && found[key] <= most, `${name} (gen ${gen}): ${key} ${found[key].toFixed(1)}, expected ${least} to ${most}`);
  }
}

/** Every canyon must lead somewhere: flood the low ground from the plains, over slopes a truck can climb. */
function canyons(World) {
  const step = 8, n = 480;
  let floors = 0, reached = 0;
  const widths = [];
  for (const seed of [5, 11, 17]) {
    const world = new World(seed, 1);
    // The tableland closest to the start.
    let centre;
    for (let k = 0; !centre && k < 400; k++) {
      const [x, z] = [Math.cos(k * 2.4) * 420 * Math.sqrt(k), Math.sin(k * 2.4) * 420 * Math.sqrt(k)];
      if (world.region(x, z).kind.form === 'plateau') centre = [x, z];
    }
    assert.ok(centre, 'no tableland');
    const height = new Float32Array(n * n), floor = new Uint8Array(n * n), seen = new Uint8Array(n * n), queue = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = world.place(centre[0] + (i - n / 2) * step, centre[1] + (j - n / 2) * step), k = j * n + i;
      height[k] = p.height;
      floor[k] = p.trail > 0.5 && !p.width && !p.reserve ? 1 : 0;
      if ((!i || !j || i === n - 1 || j === n - 1) && p.height < 30) { queue.push(k); seen[k] = 1; }
    }
    while (queue.length) {
      const k = queue.pop(), i = k % n;
      for (const [o, ok] of [[1, i < n - 1], [-1, i > 0], [n, k < n * (n - 1)], [-n, k >= n]]) {
        if (!ok || seen[k + o] || Math.abs(height[k + o] - height[k]) > step * 0.7) continue;
        seen[k + o] = 1;
        queue.push(k + o);
      }
    }
    for (let k = 0; k < n * n; k++) if (floor[k]) { floors++; reached += seen[k]; }
    // Narrowest of four directions across the floor.
    for (let k = 0; k < n * n; k += 97) {
      if (!floor[k]) continue;
      const across = [1, n, n + 1, n - 1].map((o) => {
        let cells = 1;
        for (const way of [o, -o]) for (let q = k + way; q >= 0 && q < n * n && floor[q]; q += way) cells++;
        return cells * step * (o === 1 || o === n ? 1 : Math.SQRT2);
      });
      widths.push(Math.min(...across));
    }
  }
  widths.sort((a, b) => a - b);
  const share = reached / floors, middle = widths[Math.floor(widths.length / 2)];
  console.log(`canyons: ${(100 * share).toFixed(0)} % of the floor within reach, ${Math.round(middle)} m wide in the middle`);
  assert.ok(share > 0.9, 'canyons without a way in');
  assert.ok(middle >= 24 && middle <= 70, 'canyons out of size');
}

/** The ground has slopes, never steps: walk lines meter by meter and close in on every sudden rise. */
function steps(climate, World) {
  for (const gen of [1, 2]) {
    const seed = climate, world = new World(seed, gen);
    const areas = [[0, 1000]]; // the start, then a junction of roads and the great shapes around
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const f = world.feature(i, j);
      if (f && areas.length < 5) areas.push([f.x, f.z]);
    }
    areas.push([3072, 2560]);
    for (const [cx, cz] of areas) for (const across of [false, true]) for (let line = -480; line <= 480; line += 24) {
      const at = (d) => (across ? world.place(cx + d, cz + line) : world.place(cx + line, cz + d)).height;
      let last = at(-500);
      for (let d = -499; d <= 500; d++) {
        const next = at(d);
        assert.ok(Number.isFinite(next), 'height out of numbers');
        if (Math.abs(next - last) > 0.8) {
          let [a, b, ha, hb] = [d - 1, d, last, next];
          while (b - a > 1e-3) {
            const m = (a + b) / 2, hm = at(m);
            if (Math.abs(hm - ha) > Math.abs(hb - hm)) [b, hb] = [m, hm]; else [a, ha] = [m, hm];
          }
          assert.ok(Math.abs(hb - ha) < 0.25, `seed ${seed}: step of ${Math.abs(hb - ha).toFixed(2)} m around ${across ? [cx + a, cz + line] : [cx + line, cz + a]}`);
        }
        last = next;
      }
    }
  }
}

if (process.argv[2] === 'canyons') await load(canyons);
else if (process.argv[2]?.startsWith('steps')) await load((World) => steps(Number(process.argv[2].slice(5)), World));
else if (process.argv[2]) await load((World) => signature(Number(process.argv[2][0]), World, Number(process.argv[2].slice(2))));
else {
  const jobs = [...[1, 2].flatMap((gen) => Object.keys(SIGNATURES).map((_, climate) => `${climate}/${gen}`)), ...Object.keys(SIGNATURES).map((_, climate) => 'steps' + climate), 'canyons'];
  const codes = await Promise.all(jobs.map((job) => new Promise((done) => { fork(process.argv[1], [job]).on('exit', done); })));
  if (codes.some(Boolean)) process.exit(1);
  console.log(Object.keys(SIGNATURES).length, 'deserts keep their signature, without a step in the ground.');
}
