// One world, six deserts: the map, its borders, the roads across them. Run with node tools/test-biomes.mjs [part]. No GPU or browser required.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { createServer } from 'vite';

const NAMES = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];
const top = (w) => { let best = 0; for (let n = 1; n < 6; n++) if (w[n] > w[best]) best = n; return best; };
const met = (w) => Array.from(w).filter((v) => v > 0.12).length;

/** Places of a world where at least `count` deserts meet, spread around the start. */
function borders(world, count, most, reach = 40000) {
  const found = [];
  for (let n = 0; n < 60000 && found.length < most; n++) {
    const a = n * 2.39996, r = reach * Math.sqrt(n / 60000), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (met(world.biomesAt(x, z)) >= count && found.every((f) => Math.hypot(f[0] - x, f[1] - z) > 6000)) found.push([x, z]);
  }
  assert.equal(found.length, most, 'not enough borders to look at');
  return found;
}

const PARTS = {
  map({ MixedMap, SPACING }) {
    for (const seed of [700, 42700, 999998700]) {
      const map = new MixedMap(seed), wide = new MixedMap(seed, SPACING, 4), again = new MixedMap(seed);
      for (let bi = -4; bi <= 4; bi++) for (let bj = -4; bj <= 4; bj++) {
        const seen = new Set();
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
          const c = map.middle(bi * 3 + i, bj * 2 + j);
          seen.add(c.biome);
          // Each desert has a heart where it is alone, whatever the noise did to its borders.
          for (let k = 0; k < 9; k++) {
            const w = map.weights(c.x + (k ? 1500 * Math.cos(k * 0.785) : 0), c.z + (k ? 1500 * Math.sin(k * 0.785) : 0));
            assert.equal(w[c.biome], 1, `the heart of ${NAMES[c.biome]} is mixed`);
          }
        }
        assert.equal(seen.size, 6, 'a block without the six deserts');
      }
      const share = new Array(6).fill(0);
      for (const far of [0, -3e5, 2e6]) for (let n = 0; n < 6000; n++) {
        const x = far + (n % 80 - 40) * 1777.3, z = -far / 2 + (Math.floor(n / 80) - 37) * 1913.7, w = Array.from(map.weights(x, z));
        assert.ok(Math.abs(w.reduce((a, b) => a + b) - 1) < 1e-9 && w.every((v) => v >= 0));
        assert.deepEqual(w, Array.from(wide.weights(x, z)), 'a desert further away would count');
        // Never a jump: 20 m further, almost the same.
        const next = map.weights(x + 14, z + 14);
        for (let k = 0; k < 6; k++) assert.ok(Math.abs(next[k] - w[k]) < 0.15, `a jump at ${x}, ${z}`);
        share[top(w)]++;
        if (n % 7 === 0) assert.deepEqual(Array.from(again.weights(x, z)), w, 'depends on what was asked before');
      }
      const all = share.reduce((a, b) => a + b);
      assert.ok(share.every((n) => n / all > 0.08 && n / all < 0.28), `shares ${share}`);
    }
  },

  /** Neighbouring squares of ground agree on their common side, where deserts meet. */
  seams({ Survey, World }) {
    let mixed = 0;
    for (const seed of [1, 42]) {
      const world = new World(seed), a = new Survey(world), b = new Survey(new World(seed));
      for (const [x, z] of [...borders(world, 2, 4), ...borders(world, 3, 2)]) {
        const cx = Math.floor(x / 128), cz = Math.floor(z / 128), centre = a.sheet(0, cx, cz), north = b.sheet(0, cx, cz - 1), west = b.sheet(0, cx - 1, cz);
        if (centre.biomes.length) mixed++;
        for (const [field, size] of [['heights', 2], ['slopes', 4], ['surface', 4], ['routes', 4], ['biomes', 8]]) {
          const read = (sheet, k, c) => (field === 'biomes' && !sheet.biomes.length ? (c === sheet.climate ? 255 : 0) : sheet[field][k * size + c] ?? 0);
          for (let i = 0; i < 65; i++) for (let c = 0; c < size; c++) {
            assert.equal(read(centre, i * 65, c), read(west, i * 65 + 64, c), field);
            assert.equal(read(centre, i, c), read(north, 64 * 65 + i, c), field);
          }
        }
        const again = b.sheet(0, cx, cz);
        // Not deepEqual on the whole: describing a difference would fill the memory.
        for (const [field, value] of Object.entries(centre)) assert.ok(isDeepStrictEqual(value, again[field]), `${field} of ${cx},${cz} depends on the order of the requests`);
      }
    }
    assert.ok(mixed >= 8, 'no border was looked at');
  },

  /** Slopes and no step across the borders: same method as in test-deserts.mjs. */
  steps({ World }, seed) {
    const world = new World(seed);
    for (const [cx, cz] of [...borders(world, 2, 4), ...borders(world, 3, 2)]) for (const across of [false, true]) for (let line = -450; line <= 450; line += 50) {
      const at = (d) => (across ? world.place(cx + d, cz + line) : world.place(cx + line, cz + d)).height;
      let last = at(-600);
      for (let d = -599; d <= 600; d++) {
        const next = at(d);
        if (Math.abs(next - last) > 0.8) {
          let [a, b, ha, hb] = [d - 1, d, last, next];
          while (b - a > 1e-5) { const m = (a + b) / 2, hm = at(m); if (Math.abs(hm - ha) > Math.abs(hb - hm)) [b, hb] = [m, hm]; else [a, ha] = [m, hm]; }
          // The boulders of a pile stand sheer, or overhang: the same exception as in test-roads.mjs.
          const [x, z] = across ? [cx + a, cz + line] : [cx + line, cz + a];
          if (world.rocksIn(x - 90, z - 90, x + 90, z + 90).some((o) => o.stone === 'pile' && Math.hypot(o.x - x, o.z - z) < o.radius * 1.6 + 2)) { last = next; continue; }
          assert.ok(Math.abs(hb - ha) < 0.25, `seed ${seed}: step of ${Math.abs(hb - ha).toFixed(2)} m near ${cx}, ${cz}`);
        }
        last = next;
      }
    }
  },

  /** The same roads, places and great shapes, whatever was asked first; and the deserts never ask for a road. */
  order({ World, BIOMES }) {
    for (const seed of [1, 777]) {
      const cells = [], a = new World(seed), b = new World(seed);
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) cells.push([i, j]);
      const read = (world, [i, j]) => JSON.stringify([world.atlas.places(i, j), world.featuresOf(i, j), world.atlas.programme(i, j), world.atlas.nearest(i * 3072, j * 3072, 1500)]);
      const forward = cells.map((c) => read(a, c)), backward = [...cells].reverse().map((c) => read(b, c)).reverse();
      assert.deepEqual(forward, backward);
      assert.deepEqual(cells.map((c) => read(a, c)), forward, 'not the same after coming back');
      const c = new World(seed), { atlas } = c;
      c.atlas = new Proxy(atlas, { get() { throw new Error('the map of the deserts asks for the roads'); } });
      for (let n = 0; n < 500; n++) c.climateAt(n * 531, -n * 377);
      // Great shapes stand in a desert that has them.
      const found = {};
      for (const [i, j] of cells) for (const f of a.featuresOf(i, j)) if (Math.hypot(f.x, f.z) > 3000) (found[f.kind] ??= new Set()).add(NAMES[a.climateAt(f.x, f.z)]);
      const rules = a.atlas.opening ? 'formations' : 'features';
      for (const [kind, where] of Object.entries(found)) for (const name of where) assert.ok(BIOMES[NAMES.indexOf(name)][rules].some((r) => r.kind === kind), `${kind} in ${name}`);
    }
  },

  /** Roads followed for 90 km, there and back: several deserts, no dead end, no wall. */
  roads({ World }) {
    let most = 0;
    for (const seed of [3, 42, 777]) for (const from of [[0, 0], [6000, 0]]) {
      const world = new World(seed), back = new World(seed), seen = [], heights = [], { kind, index, at } = world.atlas.nearest(...from, 3000);
      let last = null;
      for (let d = -45000; d <= 45000; d += 16) {
        const lane = world.atlas.follow(kind, index, at + d), here = world.climateAt(lane.x, lane.z);
        assert.ok(lane && Number.isFinite(lane.x + lane.y), 'the road stops');
        if (last) assert.ok(Math.abs(lane.y - last.y) <= 16 * 0.13 && Math.hypot(lane.x - last.x, lane.z - last.z) < 40, `seed ${seed}: break in the road at ${lane.x.toFixed(0)}, ${lane.z.toFixed(0)}`);
        last = lane;
        heights.push(lane.y);
        if (seen.at(-1) !== here) seen.push(here);
      }
      for (let n = heights.length - 1; n >= 0; n -= 37) assert.ok(Math.abs(back.atlas.follow(kind, index, at - 45000 + n * 16).y - heights[n]) < 1e-6, 'another road on the way back');
      most = Math.max(most, new Set(seen).size);
      assert.ok(new Set(seen).size >= 2, `seed ${seed}: a single desert in 90 km`);
    }
    assert.ok(most >= 3, 'no road goes through three deserts');
  },

  /** Destinations: always one, kept through the borders. And how soon the desert changes. */
  async drives({ World, Mission, plan }) {
    const first = [], gaps = [], early = [], starts = new Array(6).fill(0);
    for (let seed = 0; seed < 48; seed++) {
      const terrain = { generator: new World(seed) }, world = terrain.generator, mission = new Mission(terrain, async (at, wish) => plan(at, wish)), found = () => new Promise((done) => setTimeout(done));
      mission.suggest(true);
      let [x, z] = [0, 0], here = world.climateAt(0, 0), run = 0, changed = 0;
      assert.ok(world.biomesAt(0, 0)[here] > 0.999, 'starts on a border');
      starts[here]++;
      mission.update(0, 0);
      await found();
      for (let drive = 1; drive <= 5; drive++) {
        const { target } = mission;
        assert.ok(target, `seed ${seed}: nowhere to go`);
        const away = Math.hypot(target.x - x, target.z - z);
        assert.ok(away > 6000 && away < 14000, `a drive of ${away} m`);
        // Along the grid of the roads, which is how one drives there.
        const legs = drive % 2 ? [[target.x, z], [target.x, target.z]] : [[x, target.z], [target.x, target.z]];
        for (const [tx, tz] of legs) {
          const long = Math.hypot(tx - x, tz - z), [x0, z0] = [x, z];
          for (let d = 0; d < long; d += 100) {
            [x, z] = [x0 + (tx - x0) * d / long, z0 + (tz - z0) * d / long];
            run += 100;
            const w = world.biomesAt(x, z), now = top(w);
            if (Math.hypot(target.x - x, target.z - z) > target.radius + 25) { mission.update(x, z); assert.equal(mission.target, target, 'the destination changed on the way'); }
            if (now !== here && w[now] > 0.6) { if (!changed) { first.push(run); early.push(drive); } else gaps.push(run - changed); changed = run; here = now; }
          }
          [x, z] = [tx, tz];
        }
        assert.equal(mission.update(x, z), target);
        await found();
      }
    }
    const at = (list, f) => list.sort((a, b) => a - b)[Math.floor(f * (list.length - 1))] / 1000, soon = early.filter((d) => d <= 2).length / 48;
    console.log(`first change of desert after ${at(first, 0.5)} km (${at(first, 0.1)} to ${at(first, 0.9)}), within two destinations ${(100 * soon).toFixed(0)} %, then every ${at(gaps, 0.5)} km | starts ${starts}`);
    assert.ok(soon >= 0.7, 'the first border is too far');
    assert.ok(starts.every((n) => n >= 2), 'some desert is never the first one');
  },

  /** The name under the compass, driving along a border, then across it. And what the relief says against the color. */
  names({ World, Regions }) {
    let apart = 0, asked = 0, crossed = 0;
    for (const seed of [1, 42, 777]) {
      const world = new World(seed), regions = new Regions({ generator: world });
      for (const [x0, z0] of borders(world, 2, 5)) {
        // Follow the line where two deserts are even, trembling on both sides.
        let [x, z] = [x0, z0], name = '', changes = 0, sides = 0, before = -1;
        for (let n = 0; n < 400; n++) {
          const w = Array.from(world.biomesAt(x, z)), a = top(w), b = w.reduce((best, v, k) => (k !== a && (best < 0 || v > w[best]) ? k : best), -1), gap = (px, pz) => { const s = world.biomesAt(px, pz); return s[a] - s[b]; };
          const gx = (gap(x + 20, z) - gap(x - 20, z)) / 40, gz = (gap(x, z + 20) - gap(x, z - 20)) / 40, slope = gx * gx + gz * gz;
          if (slope < 1e-10) break;
          const g = gap(x, z), long = Math.sqrt(slope);
          x += -g * gx / slope * 0.8 - gz / long * 6 + (n % 2 ? 12 : -12) * gx / long;
          z += -g * gz / slope * 0.8 + gx / long * 6 + (n % 2 ? 12 : -12) * gz / long;
          const now = regions.at(x, z).split(' · ')[0];
          const side = world.climateAt(x, z);
          if (before >= 0 && side !== before) sides++;
          before = side;
          if (name && now !== name) changes++;
          name = now;
        }
        crossed += sides;
        assert.ok(changes <= 2, `seed ${seed}: the name changed ${changes} times along a border`);
      }
      for (let n = 0; n < 4000; n++) { const x = (n % 64 - 32) * 1000 + 77, z = (Math.floor(n / 64) - 31) * 1000 + 33; asked++; if (world.region(x, z).biome !== world.climateAt(x, z)) apart++; }
    }
    assert.ok(crossed > 300, `only ${crossed} crossings: this proves nothing`);
    console.log(`relief of another desert than the color: ${(100 * apart / asked).toFixed(1)} % of the world`);
    assert.ok(apart / asked < 0.1);
  },
};

const jobs = Object.keys(PARTS).flatMap((part) => (part === 'steps' ? ['steps:1', 'steps:42', 'steps:777'] : [part]));
if (process.argv[2]) {
  const [part, seed] = process.argv[2].split(':');
  globalThis.location = new URL('http://localhost/');
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const modules = await Promise.all(['biome-map', 'worldgen', 'survey', 'mission', 'journeys', 'regions', 'biomes'].map((name) => server.ssrLoadModule(`/src/${name}.ts`)));
    await PARTS[part](Object.assign({}, ...modules), Number(seed ?? 1));
  } finally {
    await server.close();
  }
} else {
  const codes = await Promise.all(jobs.map((job) => new Promise((done) => { fork(process.argv[1], [job]).on('exit', done); })));
  assert.ok(codes.every((code) => code === 0), `failed: ${jobs.filter((_, n) => codes[n])}`);
  console.log('Biomes OK');
}
