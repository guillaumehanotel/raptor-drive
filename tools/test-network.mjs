// The road network of the worlds from generation 3 on. Run with node tools/test-network.mjs. No GPU or browser required, one process per seed.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createServer } from 'vite';

const SEEDS = [1, 2, 3, 4, 5, 42], HALF = 6; // junctions each side of the start

/** Share of the length of the roads in the best filled quarter of all directions, 90° apart: 1 for a perfect grid, about 0.33 for roads thrown at random (0.25 if there were many more). */
function squareness(segments) {
  const turns = new Float64Array(36);
  let total = 0;
  for (const s of segments) {
    const run = Math.hypot(s.dx, s.dz), angle = ((Math.atan2(s.dx, s.dz) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
    turns[Math.min(35, Math.floor(angle / (Math.PI / 2) * 36))] += run;
    total += run;
  }
  let best = 0;
  for (let k = 0; k < 36; k++) { let sum = 0; for (let n = 0; n < 9; n++) sum += turns[(k + n) % 36]; best = Math.max(best, sum); }
  return best / total;
}

if (process.argv[2]) {
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { World } = await server.ssrLoadModule('/src/worldgen.ts');
    const { other, turn } = await server.ssrLoadModule('/src/network.ts');
    const { minor } = await server.ssrLoadModule('/src/atlas.ts');
    const { Land } = await server.ssrLoadModule('/src/events/land.ts');
    const { visitOf } = await server.ssrLoadModule('/src/formations.ts');
    const seed = Number(process.argv[2]), world = new World(seed), { atlas, network } = world, { mesh } = network, problems = [];
    const check = (ok, what) => { if (!ok) problems.push(what); };
    const spot = (p) => `${Math.round(p.x)}, ${Math.round(p.z)}`;

    // Every junction can be reached, and none is a dead end.
    const nodes = [], wide = HALF + 4;
    for (let i = -HALF; i <= HALF; i++) for (let j = -HALF; j <= HALF; j++) nodes.push(mesh.node(i, j));
    const seen = new Set([nodes[0].key]), queue = [nodes[0]];
    while (queue.length) {
      const n = queue.pop();
      for (const l of network.roads(n)) { const o = other(l, n); if (!seen.has(o.key) && Math.abs(o.i) <= wide && Math.abs(o.j) <= wide) { seen.add(o.key); queue.push(o); } }
    }
    for (const n of nodes) {
      check(seen.has(n.key), `junction cut off at ${spot(n)}`);
      check(network.roads(n).length > 1, `dead end at ${spot(n)}`);
    }

    // Each road starts and ends on its junctions, and carries on without a kink where it should.
    const links = new Map();
    for (const n of nodes) for (const l of network.roads(n)) links.set(l.key, l);
    let bends = 0, sharp = 0;
    for (const n of nodes) for (const { link, through } of network.joint(n).exits) {
      const p = atlas.path(link), s = link.a.key === n.key ? 0 : p.length, at = atlas.on(p, s);
      check(Math.hypot(at.x - n.x, at.z - n.z) < 0.01 && Math.abs(at.y - atlas.level(n)) < 0.01, `road ${link.key} misses its junction at ${spot(n)}`);
      if (!through) { if (network.roads(n).length === 2) sharp++; continue; }
      const q = atlas.path(through), t = through.a.key === n.key ? 0 : q.length;
      const out = (path, d) => atlas.heading(path, d) + (d ? Math.PI : 0);
      check(Math.abs(turn(out(p, s) - out(q, t) - Math.PI)) < 0.01, `kink at ${spot(n)}`);
      bends++;
    }
    check(sharp <= nodes.length * 0.04, `${sharp} roads turn sharply where nothing else meets them`);

    // Roads only meet at junctions.
    const ways = [...links.values()].map((l) => ({ l, segments: atlas.road(l).segments.filter((s) => s.profile) }));
    const cells = new Map(), cellOf = (x, z) => `${Math.floor(x / 100)},${Math.floor(z / 100)}`;
    for (const { l, segments } of ways) for (const s of segments) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const key = cellOf(s.x + a * 100, s.z + b * 100);
      if (!cells.has(key)) cells.set(key, []);
      if (!a && !b) cells.get(key).push({ l, s });
    }
    const near = (x, z, visit) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of cells.get(cellOf(x + a * 100, z + b * 100)) ?? []) visit(e); };
    const met = new Set();
    for (const { l, segments } of ways) for (const s of segments) near(s.x, s.z, (e) => {
      if (e.l.key <= l.key || Math.hypot(e.s.x - s.x, e.s.z - s.z) > 30) return;
      const shared = [l.a, l.b].filter((n) => n.key === e.l.a.key || n.key === e.l.b.key);
      if (shared.some((n) => Math.hypot(s.x - n.x, s.z - n.z) < 260)) return;
      met.add(`${l.key} and ${e.l.key} touch near ${spot(s)}`);
    });
    for (const m of met) check(false, m);

    // Lines never stop, and cross the roads only at their level crossings.
    const spans = new Map(), crossings = [...links.values()].flatMap((l) => network.crossings(l));
    for (const c of crossings) { const span = atlas.span(c); spans.set(atlas.nameOf(span.from), span); }
    for (const span of spans.values()) {
      const next = atlas.span(span.to);
      check(atlas.nameOf(next.from) === atlas.nameOf(span.to), `line cut at ${spot(span.to)}`);
      const [end, start] = [span.points.at(-1), next.points[0]];
      check(Math.hypot(end.x - start.x, end.z - start.z) < 0.01 && Math.abs(span.y(span.length) - next.y(0)) < 0.05, `line jumps at ${spot(span.to)}`);
      let steps = 0;
      for (let k = 1; k < span.points.length; k++) {
        const p = span.points[k], from = Math.min(Math.hypot(p.x - span.from.x, p.z - span.from.z), Math.hypot(p.x - span.to.x, p.z - span.to.z));
        steps = Math.max(steps, Math.hypot(p.x - span.points[k - 1].x, p.z - span.points[k - 1].z));
        if (from > 60) near(p.x, p.z, ({ l, s }) => { const d = Math.hypot(s.x + s.dx / 2 - p.x, s.z + s.dz / 2 - p.z); if (d < s.width + 14) met.add(`line on road ${l.key} near ${spot(p)}`); });
      }
      check(steps < 40, `line with a gap of ${steps.toFixed(0)} m from ${spot(span.from)}`);
    }
    for (const m of met) if (m.startsWith('line')) check(false, m);

    // Whole districts: nothing twice, nothing on a road, on a line or in a great shape.
    const reach = HALF - 2, all = [], segments = [], shapes = new Set();
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
      const d = atlas.district(i, j);
      all.push(...d.sites);
      segments.push(...d.segments);
      // One starts between the walls of the first one, on purpose.
      for (const f of world.featuresOf(i, j)) if (f !== atlas.opening?.shape) shapes.add(f);
    }
    for (const [i, j] of [[0, 0], [2, -1], [-3, 2]]) check(JSON.stringify(atlas.places(i, j)) === JSON.stringify(atlas.district(i, j).sites.filter((s) => !minor(s))), `places of ${i},${j} are not those of the district`);
    const ids = new Set(all.map((s) => `${s.kind} ${s.x} ${s.z}`));
    check(ids.size === all.length, `${all.length - ids.size} sites twice`);
    const structure = new Set(['bridge', 'broken', 'tunnel', 'aqueduct', 'rail', 'pipe', 'interchange']);
    const structures = all.filter((s) => !minor(s) && structure.has(s.kind)), places = all.filter((s) => !minor(s) && !structure.has(s.kind)), lines = [...spans.values()].flatMap((s) => s.points);
    for (const p of places) {
      for (const o of places) if (o !== p && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + p.radius) check(false, `${p.kind} and ${o.kind} overlap at ${spot(p)}`);
      // From generation 4 on, some are entered: only what their track leads to may stand there.
      for (const f of shapes) {
        const goal = atlas.opening && visitOf(f)?.goal;
        check(Math.hypot(f.x - p.x, f.z - p.z) > f.radius + p.radius || (goal && Math.hypot(goal.x - p.x, goal.z - p.z) < 0.01), `${p.kind} in a great shape at ${spot(p)}`);
      }
      if (lines.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < p.radius + 6)) check(false, `line through ${p.kind} at ${spot(p)}`);
      if (!(atlas.opening?.through && Math.hypot(p.x, p.z - atlas.opening.place) < 60)) for (const { segments: own } of ways) if (own.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < p.radius - 2)) check(false, `road through ${p.kind} at ${spot(p)}`);
    }
    for (const f of shapes) {
      for (const { l, segments: own } of ways) if (own.some((s) => Math.hypot(s.x - f.x, s.z - f.z) < f.radius + s.width)) check(false, `road ${l.key} through a great shape at ${spot(f)}`);
      if (lines.some((l) => Math.hypot(l.x - f.x, l.z - f.z) < f.radius)) check(false, `line through a great shape at ${spot(f)}`);
    }

    // The same world, whatever part of it is asked first.
    const print = (w, i, j) => JSON.stringify([w.atlas.district(i, j).segments.map(({ profile, lost, ...s }) => ({ ...s, y0: profile?.(s.x, s.z), l: lost?.(s.x, s.z) })), w.atlas.district(i, j).sites, w.featuresOf(i, j)]);
    const [one, two] = [new World(seed), new World(seed)], asked = [[0, 0], [1, 0], [-1, 1], [3, -2], [-3, 3], [2, 2], [0, -1]];
    two.place(9000, -14000);
    const first = asked.map(([i, j]) => print(one, i, j)), second = [...asked].reverse().map(([i, j]) => print(two, i, j)).reverse();
    asked.forEach((d, k) => check(first[k] === second[k], `district ${d} depends on the order of the requests`));

    // Nor on what the caches have forgotten: here they forget all the time.
    const third = new World(seed);
    let state = 12345;
    const chance = () => (state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    for (const [owner, whole] of [[third.network, true], [third.network.mesh, true], [third.network.towns, true], [third.atlas, false]]) for (const map of Object.values(owner)) {
      if (!(map instanceof Map)) continue;
      const set = map.set.bind(map);
      map.set = (k, v) => {
        if (chance() < 0.02) { if (whole) map.clear(); else { let n = Math.ceil(map.size * chance()); for (const key of map.keys()) { if (n-- <= 0) break; map.delete(key); } } }
        return set(k, v);
      };
    }
    asked.forEach(([i, j], k) => check(print(third, i, j) === first[k], `district ${i},${j} changes when the caches forget`));

    // Once all is prepared around the truck, wherever it is, nothing is left to work out there: it would hold an image back.
    const ready = new World(seed), land = new Land(ready), known = () => Object.values(ready.atlas).reduce((sum, map) => sum + (map instanceof Map && map !== ready.atlas.tiles ? map.size : 0), 0);
    for (const [x, z] of [[7000, -5000], ...[[0.49, 0.49], [-0.49, 0.49], [0.49, -0.49], [-0.49, -0.49]].map(([a, b]) => [(2 + a) * 3072, (b - 2) * 3072 - 512])]) {
      ready.atlas.prepare(x, z, Infinity);
      const before = known(), found = land.sites(x, z, 4500);
      // (The game shows 2000 m at most. The rocks around a point ask for the roads up to a kilometre further than itself.)
      for (let a = 0; a < 6.2; a += 0.4) ready.place(x + 3000 * Math.cos(a), z + 3000 * Math.sin(a));
      check(known() === before, `${known() - before} pieces of road left to work out around ${spot({ x, z })}`);
      const those = found.map((s) => `${s.kind} ${s.x} ${s.z}`), all = places.concat(structures).filter((s) => Math.abs(s.x - x) < 4500 && Math.abs(s.z - z) < 4500);
      check(all.length === those.length && all.every((s) => those.includes(`${s.kind} ${s.x} ${s.z}`)), `${those.length} places found around ${spot({ x, z })} out of ${all.length}`);
    }

    // The first height asked in a great shape is the right one.
    for (const f of [...shapes].slice(0, 12)) for (const [u, v] of [[0.3, 0], [-0.4, 0.5]]) {
      const fresh = new World(seed), [x, z] = [f.x + u * f.radius, f.z + v * f.radius], height = fresh.place(x, z).height;
      check(height === fresh.place(x, z).height && height === world.place(x, z).height, `height in a ${f.kind} depends on the order of the requests, ${spot({ x, z })}`);
    }

    // No grid left.
    const old = new World(seed, 2), grid = [];
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) grid.push(...old.atlas.district(i, j).segments.filter((s) => /main|side/.test(s.way)));
    const [before, after] = [squareness(grid), squareness(ways.flatMap((w) => w.segments))];
    check(after < 0.45 && after < before - 0.25, `roads still follow a grid: ${after.toFixed(2)}`);

    const kinds = new Map();
    for (const p of problems) { const kind = p.replace(/-?\d+(, -?\d+)?/g, '#'); kinds.set(kind, [...(kinds.get(kind) ?? []), p]); }
    console.log(`seed ${seed}: ${nodes.length} junctions, ${links.size} roads, ${bends / 2} carry on, ${sharp / 2} sharp | ${spans.size} stretches of line | ${places.length} places | same direction ${(before * 100).toFixed(0)} % on the grid, ${(after * 100).toFixed(0)} % now`);
    for (const [, list] of kinds) console.error(`  ${list.length} × ${list.slice(0, 3).join(' | ')}`);
    assert.equal(problems.length, 0, `seed ${seed}: ${problems.length} problems`);
  } catch (error) {
    console.error(error.code === 'ERR_ASSERTION' ? error.message : error);
    process.exitCode = 1;
  } finally {
    await server.close();
  }
} else {
  const codes = await Promise.all(SEEDS.map((seed) => new Promise((done) => { fork(process.argv[1], [String(seed)]).on('exit', done); })));
  if (codes.some(Boolean)) process.exit(1);
  console.log('Network OK');
}
