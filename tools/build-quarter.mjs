// Sculpts the houses, the streets and the monuments of the towns once and for all: public/models/quarter/<name>.bin and <name>.far.bin
//   node tools/build-quarter.mjs            what has changed since the last time
//   node tools/build-quarter.mjs bakery     these ones
//   node tools/build-quarter.mjs cliff.*    those of one town
//   node tools/build-quarter.mjs --all
import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { MeshoptSimplifier } from 'meshoptimizer';
import { createServer } from 'vite';

const OUT = 'public/models/quarter', STAMPS = 'node_modules/.cache/quarter.json', args = process.argv.slice(2);
let spared = 0;
/** The skyline: a sixth of the triangles of the far model, no leaf, no small thing. */
/** `plants`: there are thousands of them on the skyline, each a few points high. */
function spare({ solid, hull, lamps }, plants = false) {
  const from = Uint32Array.from(solid.index), [index] = MeshoptSimplifier.simplify(from, Float32Array.from(solid.position), 3, Math.max(plants ? 150 : 300, Math.floor(from.length * (plants ? 0.075 : 0.16) / 3) * 3), plants ? 0.08 : 0.03, ['Prune', 'Permissive']), names = new Map(), to = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [0], root: [] };
  for (const v of index) {
    let name = names.get(v);
    if (name === undefined) { names.set(v, (name = names.size)); for (const [key, n] of [['position', 3], ['normal', 3], ['tint', 4], ['traits', 4], ['cavity', 1]]) for (let c = 0; c < n; c++) to[key].push(solid[key][v * n + c]); }
    to.index.push(name);
  }
  // What is lit in the evening is the last thing one sees of a house: its panes stay, brought to the face of the wall (lamp: the back of an arch, glass: a window).
  for (let k = 0; k < from.length; k += 3) {
    if (!(solid.traits[from[k] * 4 + 1] > 0.05)) continue;
    const kind = Math.round(solid.traits[from[k] * 4] * 16), out = kind === 6 ? 1.5 : 0.36;
    if (kind !== 6 && kind !== 3) continue;
    for (let j = 0; j < 3; j++) { const v = from[k + j]; to.index.push(to.position.length / 3); for (const [key, n] of [['position', 3], ['normal', 3], ['tint', 4], ['traits', 4], ['cavity', 1]]) for (let c = 0; c < n; c++) to[key].push(solid[key][v * n + c] + (key === 'position' ? solid.normal[v * 3 + c] * out : 0)); }
  }
  spared = to.index.length / 3;
  const none = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [], root: [], count: 0 };
  return { solid: { ...to, count: to.position.length / 3 }, plants: none, hull: { position: [], index: [] }, lamps: [] };
}
if (process.send) {
  await MeshoptSimplifier.ready;
  const server = await createServer({ logLevel: 'error', configFile: false, cacheDir: `/tmp/raptor-quarter-${process.pid}`, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
  const [{ MODELS, REGISTRIES }, { Builder }, { pack }] = await Promise.all(['/src/quarter/models.ts', '/src/architecture/mesh.ts', '/src/architecture/clay/pack.ts'].map((one) => server.ssrLoadModule(one)));
  for (const load of Object.values(REGISTRIES)) Object.assign(MODELS, (await load().catch((error) => { console.error(String(error)); return {}; })).MODELS);
  process.on('message', async (name) => {
    if (!name) { await server.close(); process.exit(0); }
    try {
      const start = performance.now(), { draw, near, far, low } = await MODELS[name](), told = [];
      for (const away of [near ? '' : null, far ? '.far' : null, low ? '.low' : null]) if (away !== null) {
        const b = new Builder(!!away, 0.08);
        draw(b.reseed(5));
        const bytes = await pack(away === '.low' ? spare(b, name.startsWith('groves')) : b, away ? 0.002 : name.startsWith('collector') ? 0.004 : undefined);
        await writeFile(`${OUT}/${name}${away}.bin`, bytes);
        told.push(`${away || '.near'} ${Math.round(bytes.length / 1024)} Kio, ${away === '.low' ? spared : (b.solid.index.length + b.plants.index.length) / 3} triangles`);
      }
      process.send({ name, told: told.join(' ; '), ms: Math.round(performance.now() - start) });
    } catch (error) { process.send({ name, error: String(error.stack ?? error) }); }
  });
  process.send({ ready: true, names: Object.keys(MODELS) });
} else {
  await mkdir(OUT, { recursive: true });
  await mkdir('node_modules/.cache', { recursive: true });
  const text = async (path) => readFile(path, 'utf8').catch(() => ''), list = async (dir) => (await readdir(dir, { withFileTypes: true })).filter((one) => one.isFile()).map((one) => `${dir}/${one.name}`);
  const shared = createHash('sha1');
  for (const file of [...await list('src/architecture/clay'), 'src/architecture/mesh.ts', 'src/quarter/fittings.ts', 'src/quarter/models.ts']) shared.update(await text(file));
  const base = shared.digest('hex'), old = JSON.parse((await text(STAMPS)) || '{}'), next = { ...old };
  // A town of its own is one workshop: all its files count together.
  const town = async (name) => { const dir = `src/${name.split('.')[0]}`, h = createHash('sha1').update(base); for (const file of await list(dir)) h.update(await text(file)); return h.digest('hex'); };
  const key = async (name) => /^(cliff|harbour)\./.test(name) ? town(name) : createHash('sha1').update(base).update(await text(`src/quarter/houses/${name}.ts`)).update(name.includes('-of-') || name.startsWith('street') ? (await text('src/quarter/street.ts')) + (await text('src/quarter/plan.ts')) : '').update(await text(`src/quarter/${name.split('.')[0]}.ts`)).digest('hex');
  let queue = null, sorted = null, failed = 0;
  const wanted = args.filter((one) => !one.startsWith('--')), give = (child) => { const name = queue.shift(); child.send(name ?? null); };
  await Promise.all(Array.from({ length: Math.min(5, wanted.length || 5) }, () => new Promise((done) => {
    const child = fork(process.argv[1], [], { stdio: ['ignore', 'inherit', 'ignore', 'ipc'] });
    child.on('message', async (m) => {
      if (m.ready) { sorted ??= (async () => (await Promise.all(m.names.map(async (name) => ((wanted.length ? wanted.some((one) => one === name || (one.endsWith('*') && name.startsWith(one.slice(0, -1)))) : args.includes('--all') || old[name] !== await key(name)) ? name : null)))).filter(Boolean))(); queue = await sorted; }
      else if (m.error) { failed++; console.error(`${m.name}: ${m.error}`); }
      else { next[m.name] = await key(m.name); console.log(`${m.name}: ${m.told} ; ${m.ms} ms`); }
      give(child);
    });
    child.on('exit', done);
  })));
  await writeFile(STAMPS, JSON.stringify(next));
  process.exit(failed ? 1 : 0);
}
