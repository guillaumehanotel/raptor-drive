// What makes each desert itself. Run with node tools/test-deserts.mjs. No GPU or browser required, one process per desert.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

/** What makes each desert itself: least and most, in % of the ground, or m for the height above which 1 % of it stands. */
const SIGNATURES = {
  Sahara: { sand: [80, 97], rock: [0, 3], top: [45, 95], steep: [0, 8] },
  Mojave: { gravel: [45, 75], rock: [12, 34], top: [130, 290], steep: [2, 12] },
  Outback: { flat: [70, 99], rock: [0, 8], top: [8, 170], steep: [0, 5] },
  Atacama: { salt: [12, 30], basalt: [28, 55], top: [160, 340], steep: [2, 12] },
  Namib: { sand: [72, 97], rock: [0, 6], top: [60, 125], steep: [0, 9] },
  Arizona: { rock: [15, 50], salt: [0, 6], top: [60, 130], steep: [4, 20] },
};
/** Six worlds of one desert, sampled over 24 km each, away from roads and buildings. */
function signature(climate, World) {
  const count = { sand: 0, gravel: 0, rock: 0, salt: 0, basalt: 0, flat: 0, steep: 0 }, heights = [];
  for (let k = 0; k < 6; k++) {
    const world = new World(climate + 6 * k);
    for (let n = 0; n < 700; n++) {
      const x = (n % 28 - 14) * 860 + 131, z = (Math.floor(n / 28) - 12) * 960 + 77, p = world.place(x, z);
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
    assert.ok(found[key] >= least && found[key] <= most, `${name}: ${key} ${found[key].toFixed(1)}, expected ${least} to ${most}`);
  }
}

if (process.argv[2]) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts');
    signature(Number(process.argv[2]), World);
  } finally {
    await server.close();
  }
} else {
  const codes = await Promise.all(Object.keys(SIGNATURES).map((_, climate) => new Promise((done) => {
    fork(process.argv[1], [String(climate)]).on('exit', done);
  })));
  if (codes.some(Boolean)) process.exit(1);
  console.log(codes.length, 'deserts keep their signature.');
}
