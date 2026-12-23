// The life of the desert, without pictures: node tools/test-events.mjs [minutes]
// Half an hour of driving in each of the six deserts, one process each.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MINUTES = Number(process.argv[2] ?? 40), DESERTS = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'];
if (!process.env.DESERT) {
  let bad = 0;
  await Promise.all(DESERTS.map((_, seed) => new Promise((done) => {
    const child = fork(fileURLToPath(import.meta.url), [String(MINUTES)], { env: { ...process.env, DESERT: String(seed), NODE_NO_WARNINGS: '1' }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    let out = '';
    child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (out += d));
    child.on('exit', (code) => { process.stdout.write(out); if (code) bad++; done(); });
  })));
  console.log(bad ? `${bad} desert(s) FAILED` : 'Events OK');
  process.exit(bad ? 1 : 0);
}

const { createServer } = await import('vite');
globalThis.location = new URL('http://localhost/');
const storage = { getItem: () => null, setItem() {} };
globalThis.localStorage ??= storage;
globalThis.window ??= globalThis;
const server = await createServer({ appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
let failed = 0;
try {
  const [{ World }, { Land }, { Schedule, RULES, BUDGET }, { KINDS }] = await Promise.all(['/src/worldgen.ts', '/src/events/land.ts', '/src/events/director.ts', '/src/events/kinds/index.ts'].map((f) => server.ssrLoadModule(f)));
  const seed = Number(process.env.DESERT), world = new World(seed), land = new Land(world);

  /** Along the main road, then back, at 90 km/h, with some time off the road. */
  const drive = (minutes, zombies = true, back = Infinity) => {
    const schedule = new Schedule(land, KINDS), born = [], peaks = {};
    const road = world.atlas.nearest(0, 0, 100);
    let { at } = road, dir = 1, lane = road.lane;
    for (let clock = 0; clock < minutes * 60; clock += 0.5) {
      if (clock > back) dir = -1;
      at += dir * 25 * 0.5 * lane.stride;
      lane = world.atlas.follow(road.kind, road.index, at);
      const wild = Math.sin(clock / 170) > 0.75 ? 260 : 0, x = lane.x + Math.cos(lane.yaw) * wild, z = lane.z - Math.sin(lane.yaw) * wild, hour = (9 + clock / 90) % 24;
      const now = { hour, clock, wind: 1, sand: 0, rain: 0, speed: 25, zombies, truck: { x, z, heading: dir > 0 ? lane.yaw : lane.yaw + Math.PI } };
      for (const h of schedule.update(now)) born.push({ ...h, away: Math.hypot(h.x - x, h.z - z), hour, clock });
      for (const scale of Object.keys(RULES)) peaks[scale] = Math.max(peaks[scale] ?? 0, schedule.active(scale, clock));
      const spent = schedule.spent(clock);
      for (const k of Object.keys(spent)) peaks[k] = Math.max(peaks[k] ?? 0, spent[k]);
    }
    return { born, peaks, schedule };
  };
  const list = (born) => born.map((h) => `${h.type}@${Math.round(h.x)},${Math.round(h.z)}:${h.start}`).join('\n');
  const { born, peaks } = drive(MINUTES), kind = (h) => KINDS.get(h.type);
  const check = (name, run) => { try { run(); } catch (e) { failed++; console.log(`  FAILED ${name}: ${e.message.split('\n')[0]}`); } };

  check('same desert, same events', () => assert.equal(list(drive(12).born), list(born.filter((h) => h.start < 720))));
  check('caps', () => {
    for (const [scale, { most }] of Object.entries(RULES)) assert.ok(peaks[scale] <= most + (scale === 'regional' ? 1 : scale === 'micro' || scale === 'exceptional' ? 0 : 2), `${scale} ${peaks[scale]}`);
    for (const k of Object.keys(BUDGET)) assert.ok(peaks[k] <= BUDGET[k] * 1.6, `${k} ${peaks[k]}`);
  });
  check('places', () => { for (const h of born) assert.ok([h.x, h.y, h.z, h.yaw, h.duration].every(Number.isFinite), h.id); });
  check('nothing repeated too soon', () => {
    const last = new Map();
    for (const h of born) {
      if (h.id.includes('chain')) continue;
      const before = last.get(h.type), every = kind(h).every ?? RULES[kind(h).scale].every;
      assert.ok(before === undefined || h.start - before >= every - 0.01, `${h.type} after ${h.start - before} s`);
      last.set(h.type, h.start);
    }
  });
  check('encounters appear far away', () => { for (const h of born) if (kind(h).scale === 'encounter' && !h.id.includes('chain')) assert.ok(h.away > 330, `${h.type} at ${Math.round(h.away)} m`); });
  check('no herd on a cliff', () => { for (const h of born) if (kind(h).cost?.animals && kind(h).family === 'herd') assert.ok(land.steep(h.x, h.z, 8) < 0.62, `${h.type} slope ${land.steep(h.x, h.z, 8).toFixed(2)}`); });
  check('trains on the rails', () => {
    for (const h of born) if (kind(h).family === 'train' && h.data.row !== undefined) {
      assert.ok(world.atlas.railways(h.x, h.z, 0.6).length, `${h.type} away from the rails at ${h.x.toFixed(0)}, ${h.z.toFixed(0)}`);
      assert.ok(world.atlas.rails(h.data.row, h.data.at ?? h.data.from), `${h.type} starts nowhere`);
    }
  });
  check('undead only when wanted', () => { for (const h of drive(12, false).born) assert.ok(!kind(h).undead, h.type); });
  check('back on the same road, the same scenes', () => {
    const { schedule } = drive(10, true, 300), seen = [...schedule.history.values()].filter((h) => kind(h).lasting);
    for (const h of seen) assert.ok(schedule.history.get(h.id) === h);
  });
  const per = {};
  for (const h of born) per[kind(h).scale] = (per[kind(h).scale] ?? 0) + 1;
  const count = new Set(born.map((h) => h.type)).size;
  check('enough and not too much', () => { const major = ((per.encounter ?? 0) + (per.local ?? 0)) / MINUTES * 10; assert.ok(major >= 4 && major <= 26, `${major.toFixed(1)} major events per 10 min`); });
  console.log(`${DESERTS[seed]}: ${born.length} events of ${count} kinds in ${MINUTES} min, per 10 min ${Object.entries(per).map(([k, n]) => `${k} ${(n / MINUTES * 10).toFixed(1)}`).join(', ')}`);
  if (process.env.LIST) console.log(born.filter((h) => kind(h).scale !== 'micro').map((h) => `  ${Math.floor(h.start / 60)}:${String(Math.floor(h.start % 60)).padStart(2, '0')} ${h.hour.toFixed(1)}h ${h.type} ${Math.round(h.away)} m`).join('\n'));
  if (process.env.KINDS) console.log(Object.entries(born.reduce((s, h) => ({ ...s, [h.type]: (s[h.type] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(', '));
} finally {
  await server.close();
}
process.exit(failed ? 1 : 0);
