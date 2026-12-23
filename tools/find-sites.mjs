// Where to see each kind of place: node tools/find-sites.mjs [seed] [distance] [kind…]. The result goes to shoot-deserts.mjs --spots.
import { createServer } from 'vite';

const [seed = '1', back = '88', ...only] = process.argv.slice(2);
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { atlas } = new World(Number(seed)), found = new Map();
  for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) for (const s of atlas.district(i, j).sites) {
    const d = Math.hypot(s.x, s.z);
    if (!found.has(s.kind) || Math.hypot(found.get(s.kind).x, found.get(s.kind).z) > d) found.set(s.kind, s);
  }
  for (const [kind, { x, z, yaw, radius }] of [...found].sort()) {
    if (only.length && !only.includes(kind)) continue;
    const r = radius < 30 ? Math.min(42, back) : Number(back), a = Math.atan2(Math.cos(yaw), -Math.sin(yaw));
    console.log(`${kind}\t${seed}:${(x - Math.sin(a) * r).toFixed(0)},${(z - Math.cos(a) * r).toFixed(0)},${(a * 180 / Math.PI).toFixed(0)}`);
  }
} finally { await server.close(); }
