// Links shared before must open the very same place: those of the single deserts (`?seed=42`, without `gen`), and those
// of the worlds with several deserts whose roads follow a grid (`gen=2`), then a network of their own (`gen=3`), then composed (`gen=4`).
// Run with node tools/test-links.mjs. --write takes the fingerprints again: only for a change of the old worlds that is wanted.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fork } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const FILE = new URL('./links.json', import.meta.url), SEEDS = [0, 1, 2, 3, 4, 5, 42, 123, 777, 40961, 483921, 999998];

async function fingerprints(seed, gen) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts'), { Survey } = await server.ssrLoadModule('/src/survey.ts');
    const world = new World(seed, gen), survey = new Survey(world), found = {};
    const print = (name, ...parts) => {
      const hash = createHash('sha256');
      for (const part of parts) hash.update(ArrayBuffer.isView(part) ? new Uint8Array(part.buffer, part.byteOffset, part.byteLength) : JSON.stringify(part));
      found[name] = hash.digest('hex').slice(0, 16);
    };
    const places = [];
    for (let k = 0; k < 900; k++) places.push(world.place((k % 30 - 15) * 811 + 3, (Math.floor(k / 30) - 15) * 797 + 5));
    print('ground', places);
    const sites = [], features = [];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { sites.push(world.atlas.places(i, j)); features.push(gen > 2 ? world.featuresOf(i, j) : world.feature(i, j)); }
    print('sites', sites, world.atlas.district(0, 0).sites, world.atlas.district(-1, 1).sites);
    print('features', features);
    for (const [cx, cz] of [[0, 0], [-9, 14], [31, -22]]) {
      const { heights, slopes, light, surface, trail, routes } = survey.sheet(0, cx, cz), { sites, landmark: k, items, junk } = survey.tile(cx, cz);
      print(`ground ${cx},${cz}`, heights, slopes, light, surface, trail, routes);
      print(`tile ${cx},${cz}`, sites, k ? [k.kind, k.x, k.y, k.z, k.size, k.position.length] : null, items, junk);
    }
    process.send({ name: gen > 1 ? `${seed} gen ${gen}` : `${seed}`, found });
  } finally {
    await server.close();
  }
}

if (process.argv[2] === '--seed') for (const seed of process.argv[3].split(',')) for (const gen of [1, 2, 3, 4]) await fingerprints(Number(seed), gen);
else {
  const now = {}, groups = [0, 1, 2, 3, 4, 5].map((k) => SEEDS.filter((_, n) => n % 6 === k));
  const codes = await Promise.all(groups.map((seeds) => new Promise((done) => {
    fork(process.argv[1], ['--seed', seeds.join()]).on('message', ({ name, found }) => { now[name] = found; }).on('exit', done);
  })));
  assert.ok(codes.every((code) => code === 0), 'a world failed');
  if (process.argv[2] === '--write') await writeFile(FILE, JSON.stringify(Object.fromEntries(Object.keys(now).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map((name) => [name, now[name]])), null, 1) + '\n');
  else assert.deepEqual(now, JSON.parse(await readFile(process.argv[2] === '--against' ? process.argv[3] : FILE, 'utf8')));
  console.log(`Links OK (${Object.keys(now).length} worlds shared before are the same)`);
}
