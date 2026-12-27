// What must stay true of the finite worlds, on every kept map and a few seeds.
//   node tools/realm-check.mjs [seeds…]
import { readdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { bundle } from './realm-bundle.mjs';

// Prints of the endless worlds (tools/realm-worlds.mjs), taken before the realm existed: they are frozen.
const FROZEN = ['3666cbd90ff4e0c051e2ec92', '6ed8ee49595d6b563b9dde19', '32b693b07c2c6d32ea9ed811', 'be7576ca0826d5ff156ea711', 'c206bfac036c69d1a8926d1a'];
const CORE = ['capital', 'city.balcons', 'city.port-a-sec', 'town.midi-moins-cinq', 'town.contre-pente', 'town.bis', 'town.tribord', 'town.souche', 'town.poste-9', 'relay.trois-gouttes'];
const COUNTS = { capital: [1, 1], city: [2, 2], town: [6, 6], village: [12, 12], relay: [30, 50] };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? '  ok ' : 'RATÉ '} ${name}${detail && ` : ${detail}`}`); };

const prints = execFileSync('node', ['tools/realm-worlds.mjs'], { encoding: 'utf8' });
check('les mondes existants n’ont pas bougé', FROZEN.every((hash) => prints.includes(hash)));

// Two copies of the module, as two threads have.
const [one, two] = [await import(await bundle('src/realm/index.ts')), await import(await bundle('src/realm/index.ts'))];
const { freeze, createRealm, defaultConfig, parseConfig, paint, fromQuery, toQuery } = one;
const kept = (await readdir('public/realms').catch(() => [])).filter((f) => f.endsWith('.json') && f !== 'index.json'), seeds = process.argv.slice(2).map(Number);
const configs = [...await Promise.all(kept.map(async (f) => [f, parseConfig(await readFile(`public/realms/${f}`, 'utf8'))])), ...(seeds.length ? seeds : [7]).map((seed) => [`graine ${seed}`, null, seed])];
for (const [name, given, seed] of configs) {
  console.log(name);
  const config = given ?? freeze(defaultConfig(seed)), realm = createRealm(config), other = two.createRealm(JSON.parse(JSON.stringify(config))), { width, height } = config;
  if (!given) check('trouvée deux fois, la même', JSON.stringify(two.freeze(two.defaultConfig(seed))) === JSON.stringify(config));
  let gap = 0, land = 0, tile = 0;
  for (let n = 0; n < 40; n++) {
    // Squares rather than scattered points: a district costs much to open.
    const cx = (((n * 0.618034) % 1) - 0.5) * width, cz = (((n * 0.754877) % 1) - 0.5) * height, view = realm.landAt({ x: cx, z: cz });
    for (let k = 0; k < 50; k++) {
      const a = (k % 10) * 7.3, b = Math.floor(k / 10) * 11.9, p = realm.at(cx + a, cz + b), q = other.at(cx + a, cz + b);
      if (p.height !== q.height || p.rock !== q.rock || p.road !== q.road || realm.regionAt(cx + a, cz + b) !== other.regionAt(cx + a, cz + b)) gap++;
      if (view.height(a, b) !== p.height || view.surface(a, b).rock !== p.rock || view.biomesAt(a, b).some((w, i) => w !== realm.biomesAt(cx + a, cz + b)[i])) land++;
    }
    if (n < 6 && Buffer.compare(Buffer.from(paint(realm, cx, cz, 16, 32, 'relief').buffer), Buffer.from(two.paint(other, cx, cz, 16, 32, 'relief').buffer))) tile++;
  }
  check('deux fils lisent le même monde', !gap, `${gap} écarts sur 2000 points`);
  check('la carte et la vue 3D lisent la même fonction', !land && !tile, `${land} points et ${tile} carrés différents`);
  const ids = config.places.map((p) => p.id);
  check('identifiants uniques', new Set(ids).size === ids.length, `${ids.length} lieux`);
  check('identifiants attendus', CORE.every((id) => ids.includes(id)), CORE.filter((id) => !ids.includes(id)).join(' '));
  const odd = Object.entries(COUNTS).filter(([c, [low, high]]) => { const n = config.places.filter((p) => p.category === c).length; return n < low || n > high; });
  check('compte des lieux habités', !odd.length, odd.map(([c]) => c).join(' '));
  check('tous les lieux dans le monde et dans leur région', config.places.every((p) => realm.inside(p.x, p.z) && realm.regionAt(p.x, p.z) === p.region), config.places.filter((p) => !realm.inside(p.x, p.z) || realm.regionAt(p.x, p.z) !== p.region).map((p) => p.id).join(' '));
  const capital = realm.place('capital'), lost = [], far = [];
  const { roads } = realm, start = roads.find(capital.x, capital.z, 3000, -1, (v) => roads.main[v] === 1), { time } = roads.search(start, -1);
  for (const p of config.places) {
    const v = roads.find(p.x, p.z, 8000, -1, (n) => roads.main[n] === 1), gap = v < 0 ? Infinity : Math.hypot(roads.xs[v] - p.x, roads.zs[v] - p.z);
    if (v < 0 || time[v] === Infinity) lost.push(p.name);
    else if (['capital', 'city', 'town', 'village', 'relay'].includes(p.category) && gap > p.radius + 150) far.push(`${p.name} ${Math.round(gap)} m`);
  }
  check('tout s’atteint depuis La Corolle', !lost.length, lost.join(', '));
  check('une route va jusqu’à chaque lieu habité', !far.length, far.join(', '));
  const trip = realm.route('capital', 'city.port-a-sec'), cross = realm.route('capital', 'city.port-a-sec', { offroad: true }), line = Math.hypot(realm.place('city.port-a-sec').x - capital.x, realm.place('city.port-a-sec').z - capital.z);
  check('distances cohérentes', trip && cross && trip.distance >= line * 0.999 && cross.distance >= line * 0.999, trip && `${Math.round(line)} m à vol d’oiseau, ${Math.round(trip.distance)} m par la route`);
}
const odd = fromQuery(new URLSearchParams('seed=99&size=48x36&ragged=0.3&layout=rows&shares=1-2-1-1-0.5-1&limits=01234501'));
check('une adresse rend la même carte', JSON.stringify(fromQuery(new URLSearchParams(toQuery(odd)))) === JSON.stringify(odd));
console.log(failed ? `${failed} ratés` : 'Tout est vrai.');
process.exit(failed ? 1 : 0);
