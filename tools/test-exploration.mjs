// The deserts as the driver finds them: what shows along the roads, how often, and whether it repeats.
//   node tools/test-exploration.mjs            compares generation 3 with 4 on 40 worlds, about a minute
//   SEEDS=100 GENS=4 PARTS=4 node tools/test-exploration.mjs
// Both ways from the start, a virtual camera on the road every 50 m. The numbers compare two versions, they are no goals.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const SEEDS = Number(process.env.SEEDS ?? 40), PARTS = Number(process.env.PARTS ?? 4), GENS = (process.env.GENS ?? '3,4').split(',').map(Number);
const LENGTH = 7000, STEP = 50, PACE = 25; // m each way, m between two looks, m/s
const EYE = 2.6, SIGHT = 1200, WIDE = Math.cos(1.05), SPACING = 3072; // m above the road, m, half of what one looks at, m
const TALL = { wind: 60, radar: 22, ruins: 18, plant: 22, pyramid: 30, airfield: 10, oasis: 10 }; // m that show from far, 6 for the others
const ON_THE_WAY = ['bridge', 'broken', 'tunnel', 'interchange', 'aqueduct', 'rail', 'pipe']; // a change of scene for who goes through
const DESERTS = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];

async function measure(part) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts'), { rankOf } = await server.ssrLoadModule('/src/site-icons.ts');
    const { triangleOf } = await server.ssrLoadModule('/src/network.ts'), { VERBS } = await server.ssrLoadModule('/src/place-variants.ts');
    const drives = [];
    for (let seed = part; seed < SEEDS; seed += PARTS) for (const gen of GENS) {
      const world = new World(seed, gen), { atlas } = world, { mesh } = atlas.network, start = atlas.nearest(0, 0, 400), districts = new Map();
      const ground = (x, z) => world.relief(x, z).height;
      // The places and the great shapes of a district, and one more for each of its neighbours.
      const things = (i, j) => {
        const name = `${i},${j}`;
        if (!districts.has(name)) {
          const found = atlas.district(i, j).sites.filter((s) => rankOf(s.kind) || s.kind === 'scene' || s.kind === 'jump' || ON_THE_WAY.includes(s.kind))
            .map((s) => ({ name: `${Math.round(s.x)},${Math.round(s.z)}`, what: `${s.kind} ${s.variant ?? ''}`.trim(), kind: s.kind, x: s.x, z: s.z, y: s.y + (rankOf(s.kind) ? TALL[s.kind] ?? 6 : 2), radius: s.radius, far: rankOf(s.kind) ? SIGHT : ON_THE_WAY.includes(s.kind) ? 60 : 350, verb: Boolean(VERBS[s.kind] ?? VERBS[`${s.kind} ${s.variant}`]) }));
          const n = mesh.node(i, j);
          for (const o of mesh.ring(n)) {
            const t = triangleOf(n, o, mesh.rightOf(n, o)), f = atlas.feature(t);
            if (f && !found.some((p) => p.name === `shape ${t.key}`)) found.push({ name: `shape ${t.key}`, what: f.kind, kind: f.kind, x: f.x, z: f.z, y: ground(f.x, f.z) + 2, radius: f.radius, far: SIGHT + f.radius, verb: gen > 3 && Boolean(atlas.use(t)) });
          }
          districts.set(name, found);
        }
        return districts.get(name);
      };
      for (const way of [1, -1]) {
        const seen = new Map(), hidden = new Set(), climates = [], tracks = new Set();
        let { at } = start, driven = 0;
        for (; driven <= LENGTH; driven += STEP) {
          const lane = atlas.follow(start.kind, start.index, at);
          if (!lane) break;
          at += way * STEP * lane.stride;
          climates.push(world.climateAt(lane.x, lane.z));
          const [i, j] = [Math.floor(lane.x / SPACING), Math.floor((lane.z + 512) / SPACING)], yaw = lane.yaw + (way < 0 ? Math.PI : 0), eye = lane.y + EYE;
          for (const s of atlas.district(i, j).segments) if (Math.hypot(s.x - lane.x, s.z - lane.z) < 30 && s.dirt) tracks.add(s.way);
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const thing of things(i + a, j + b)) {
            if (seen.has(thing.name)) continue;
            const dx = thing.x - lane.x, dz = thing.z - lane.z, d = Math.hypot(dx, dz);
            if (d > thing.far || (d > thing.radius + 30 && dx * Math.sin(yaw) + dz * Math.cos(yaw) < WIDE * d)) continue;
            // Something in between, up to the edge of the place itself.
            let open = true;
            for (let s = 40; open && s < d - Math.min(thing.radius, 0.7 * d); s += 55) open = ground(lane.x + (dx * s) / d, lane.z + (dz * s) / d) < eye + ((thing.y - eye) * s) / d;
            if (!open) hidden.add(thing.name);
            else seen.set(thing.name, { ...thing, s: driven, d, revealed: hidden.has(thing.name) });
          }
        }
        drives.push({ seed, gen, way, driven, scenario: world.opening?.scenario ?? 'openRoad', tracks: tracks.size, climates, seen: [...seen.values()].map(({ what, kind, s, d, revealed, verb }) => ({ what, kind, s, d, revealed, verb })) });
      }
    }
    return drives;
  } finally { await server.close(); }
}

const at = (list, share) => list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(share * list.length))] : NaN;
const percent = (part, all) => `${Math.round((100 * part) / Math.max(1, all))} %`;

function report(drives) {
  const seen = drives.flatMap((d) => d.seen), km = drives.reduce((sum, d) => sum + d.driven / 1000, 0), gaps = [], runs = [0, 0];
  for (const d of drives) {
    // Two things that show together are a single event.
    const events = [0, ...d.seen.map(({ s }) => s).sort((a, b) => a - b), d.driven];
    for (let n = 1; n < events.length; n++) if (events[n] > events[n - 1]) gaps.push((events[n] - events[n - 1]) / PACE);
    for (let n = 1; n < d.seen.length; n++) { runs[1]++; if (d.seen[n].what === d.seen[n - 1].what) runs[0]++; }
  }
  const total = gaps.reduce((a, b) => a + b, 0), long = gaps.filter((g) => g > 60).reduce((a, b) => a + b, 0);
  const numbers = {
    starts: new Set(drives.map((d) => d.scenario)).size, kinds: new Set(seen.map((t) => t.what)).size, median: at(gaps, 0.5), worst: at(gaps, 0.95), long: long / total,
    repeats: runs[0] / runs[1], verbs: seen.filter((t) => t.verb).length / seen.length, revealed: seen.filter((t) => t.revealed).length / seen.length, tracks: (10 * drives.reduce((sum, d) => sum + d.tracks, 0)) / km,
  };
  const deserts = DESERTS.map((name, climate) => {
    let looks = 0, found = 0;
    for (const d of drives) { looks += d.climates.filter((c) => c === climate).length; found += d.seen.filter((t) => d.climates[Math.round(t.s / STEP)] === climate).length; }
    return looks ? (10_000 * found) / (looks * STEP) : NaN;
  });
  return { numbers, deserts, lines: {
    'Débuts de partie différents': numbers.starts, 'Lieux et formes différents rencontrés': numbers.kinds, 'Temps médian entre deux curiosités': `${numbers.median.toFixed(0)} s`, 'Une attente sur vingt dépasse': `${numbers.worst.toFixed(0)} s`,
    'Part du trajet sans rien de neuf depuis 1 min': percent(long, total), 'Deux fois de suite la même chose': percent(runs[0], runs[1]), 'Où il y a quelque chose à faire au volant': percent(numbers.verbs * 100, 100),
    'Découverts après avoir été cachés par le relief': percent(numbers.revealed * 100, 100), 'Pistes qui partent de la route, pour 10 km': numbers.tracks.toFixed(1),
  } };
}

if (process.env.PART) process.send(await measure(Number(process.env.PART)), () => process.exit());
else {
  const parts = await Promise.all(Array.from({ length: PARTS }, (_, part) => new Promise((done, fail) => {
    const child = fork(fileURLToPath(import.meta.url), { env: { ...process.env, PART: String(part) } });
    let answer = null;
    child.on('message', (drives) => { answer = drives; });
    child.on('exit', (code) => (answer ? done(answer) : fail(new Error(`part ${part} stopped with ${code}`))));
  })));
  const drives = parts.flat(), reports = GENS.map((gen) => ({ gen, ...report(drives.filter((d) => d.gen === gen)) }));
  const row = (name, values) => console.log(name.padEnd(50) + values.map((v) => String(v).padStart(10)).join(''));
  row('', GENS.map((gen) => `gen ${gen}`));
  for (const name of Object.keys(reports[0].lines)) row(name, reports.map((r) => r.lines[name]));
  for (const [n, name] of DESERTS.entries()) row(`Curiosités pour 10 km, ${name}`, reports.map((r) => r.deserts[n].toFixed(1)));
  const dull = drives.filter((d) => d.gen === GENS.at(-1)).sort((a, b) => a.seen.length - b.seen.length).slice(0, 3);
  console.log(`Trajets les plus vides en gen ${GENS.at(-1)} : ${dull.map((d) => `graine ${d.seed} ${d.way > 0 ? 'nord' : 'sud'} (${d.seen.length})`).join(', ')}`);
  const [before, after] = ['3', '4'].map((gen) => reports.find((r) => String(r.gen) === gen)?.numbers);
  if (before && after && SEEDS >= 40) {
    assert.ok(after.starts >= 6, 'the starts look alike');
    assert.ok(after.repeats < 0.12, 'the same thing comes back');
    assert.ok(after.verbs > before.verbs, 'there is less to do');
    assert.ok(after.long <= before.long, 'the road got emptier');
  }
}
