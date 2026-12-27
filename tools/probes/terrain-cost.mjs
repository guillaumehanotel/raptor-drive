// node tools/probes/terrain-cost.mjs [seed] [gen] [x z heading km]: what the ground costs the worker along a straight ride,
// layer by layer, then the functions that take the time. No browser: the figures compare two versions of the generator.
import { Session } from 'node:inspector/promises';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/');
const [seed = 177, gen = 5, x0 = 0, z0 = 0, heading = 0, km = 1.5] = process.argv.slice(2).map(Number);
const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' });
const { Survey, LEVELS, TILES, sizeOf } = await server.ssrLoadModule('/src/survey.ts'), { World } = await server.ssrLoadModule('/src/worldgen.ts');
const survey = new Survey(new World(seed, gen)), costs = new Map(), done = new Set(), VIEW = 1200;
const reach = (layer) => layer === TILES ? 420 : layer === LEVELS.length - 1 ? VIEW : VIEW / 2 ** (LEVELS.length - layer);
const session = new Session();
let riding = false;
const serve = (x, z) => {
  for (const layer of [...LEVELS.keys(), TILES]) {
    const size = layer === TILES ? 128 : sizeOf(layer), far = reach(layer);
    for (let j = Math.floor((z - far) / size); j <= (z + far) / size; j++) for (let i = Math.floor((x - far) / size); i <= (x + far) / size; i++) {
      const key = `${layer},${i},${j}`;
      if (done.has(key) || Math.hypot((i + 0.5) * size - x, (j + 0.5) * size - z) > far) continue;
      done.add(key);
      const start = performance.now();
      if (layer === TILES) survey.tile(i, j); else survey.sheet(layer, i, j);
      if (!riding) continue;
      const cost = costs.get(layer) ?? { count: 0, ms: 0 };
      cost.count++;
      cost.ms += performance.now() - start;
      costs.set(layer, cost);
    }
  }
};
serve(x0, z0);
riding = true;
session.connect();
await session.post('Profiler.enable');
await session.post('Profiler.setSamplingInterval', { interval: 500 });
await session.post('Profiler.start');
for (let d = 0; d <= km * 1000; d += 40) serve(x0 + Math.sin(heading) * d, z0 + Math.cos(heading) * d);
const { profile } = await session.post('Profiler.stop');
let sum = 0;
for (const [layer, { count, ms }] of costs) {
  sum += ms;
  console.log(`${layer === TILES ? 'objects' : `level ${layer}`}: ${count} × ${(ms / count).toFixed(1)} ms`);
}
console.log(`total ${(sum / km).toFixed(0)} ms per km`);
const nodes = new Map(profile.nodes.map((n) => [n.id, n])), parents = new Map(), self = new Map(), total = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) parents.set(c, n.id);
const name = ({ callFrame: { functionName, url, lineNumber } }) => `${functionName || '(anonymous)'} ${url.split('/').pop()}:${lineNumber + 1}`;
profile.samples.forEach((id, k) => {
  const ms = profile.timeDeltas[k] / 1000, seen = new Set();
  self.set(name(nodes.get(id)), (self.get(name(nodes.get(id))) ?? 0) + ms);
  for (let n = nodes.get(id); n; n = nodes.get(parents.get(n.id))) if (!seen.has(name(n))) { seen.add(name(n)); total.set(name(n), (total.get(name(n)) ?? 0) + ms); }
});
const all = [...self.values()].reduce((a, b) => a + b, 0);
for (const [title, list, count] of [['self', self, 22], ['with what they call', total, 45]]) {
  console.log(`\n${title}`);
  for (const [key, ms] of [...list].sort((a, b) => b[1] - a[1]).slice(0, count)) console.log(`${(100 * ms / all).toFixed(1).padStart(5)} %  ${key}`);
}
await server.close();
process.exit(0);
