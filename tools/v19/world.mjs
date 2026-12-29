// The drawn worlds from the command line: what must be true of them, and their maps as images.
//   node tools/v19/world.mjs check [id…]
//   node tools/v19/world.mjs map <id> <out.webp|png> [--width 1600] [--ground relief|altitude|slopes|biomes] [--layers a,b | --all] [--box x0,z0,x1,z1] [--title]
import { readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { bundle } from '../realm-bundle.mjs';

const lib = await import(await bundle('src/world/index.ts'));
const { parseWorld, World, Routes, spell, EASY, heightsOf, paintGround, sheet, legend, defaultLayers, LAYERS, areaOf, inside } = lib;
const [command, ...rest] = process.argv.slice(2), flag = (name, fallback) => { const k = rest.indexOf(`--${name}`); return k < 0 ? fallback : rest[k + 1]; };
export const load = (id) => parseWorld(readFileSync(`public/world/${id}.json`, 'utf8'));
const ids = () => readdirSync('public/world').filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => f.slice(0, -5));

if (command === 'map') {
  const [id, out] = rest, world = new World(load(id)), width = Number(flag('width', 1600)), ground = flag('ground', 'relief');
  const box = flag('box') ? (([x0, z0, x1, z1]) => ({ x0, z0, x1, z1 }))(flag('box').split(',').map(Number)) : world.box, height = Math.round((width * (box.z1 - box.z0)) / (box.x1 - box.x0));
  const layers = rest.includes('--all') ? new Set(LAYERS.map(([name]) => name)) : flag('layers') !== undefined ? new Set(flag('layers').split(',').filter(Boolean)) : defaultLayers();
  const pixels = new Uint8ClampedArray(width * height * 4), u = (box.x1 - box.x0) / width;
  paintGround(world, box, width, height, heightsOf(world, box, width, height), ground, pixels);
  const title = rest.includes('--title') ? `<text x="${box.x0 + 24 * u}" y="${box.z0 + 40 * u}" font-size="${24 * u}" class="name" font-weight="700">${world.spec.name}</text>` : '';
  const svg = sheet(world, layers, width, box, legend(box, u) + title);
  await sharp(pixels, { raw: { width, height, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).toFile(out);
  console.log(`${out} : ${width} × ${height}`);
} else if (command === 'check') {
  for (const id of rest.length ? rest : ids()) {
    const spec = load(id), t0 = performance.now(), world = new World(spec), built = performance.now() - t0, routes = new Routes(world), { width, height } = spec.size;
    console.log(`\n══ ${spec.name} (${id}) : ${width / 1000} × ${height / 1000} km, construit en ${built.toFixed(0)} ms`);
    let n = 0, low = Infinity, high = -Infinity; const t1 = performance.now();
    for (let z = -height / 2; z < height / 2; z += 97) for (let x = -width / 2; x < width / 2; x += 97) { const h = world.height(x, z); n++; if (h < low) low = h; if (h > high) high = h; if (!Number.isFinite(h)) throw new Error(`hauteur indéfinie en ${x}, ${z}`); }
    console.log(`  relief : de ${low.toFixed(0)} à ${high.toFixed(0)} m ; ${(((performance.now() - t1) * 1000) / n).toFixed(1)} µs par point`);
    const total = {}; for (const road of world.roads) total[road.spec.kind] = (total[road.spec.kind] ?? 0) + road.length;
    console.log(`  réseau : ${Object.entries(total).map(([kind, m]) => `${kind} ${(m / 1000).toFixed(0)} km`).join(', ')} ; ${(world.roads.reduce((s, r) => s + r.length, 0) / 1000).toFixed(0)} km en tout`);
    for (const road of world.roads) if (road.strain > 0.004) console.log(`  ! ${road.spec.id} : pente dépassée de ${(road.strain * 100).toFixed(1)} %`);
    const share = {}; let all = 0;
    for (let z = -height / 2 + 150; z < height / 2; z += 300) for (let x = -width / 2 + 150; x < width / 2; x += 300) { const r = world.regionAt(x, z)?.name ?? '(aucune)'; share[r] = (share[r] ?? 0) + 1; all++; }
    console.log(`  régions : ${Object.entries(share).map(([name, c]) => `${name} ${((100 * c) / all).toFixed(0)} %`).join(', ')}`);
    const main = spec.places.filter((p) => ['capital', 'city', 'home'].includes(p.kind)), others = spec.places.filter((p) => p.kind === 'town');
    const line = (a, b) => { const trip = routes.trip(a, b), straight = Math.hypot(a.x - b.x, a.z - b.z); return `  ${a.name} → ${b.name} : ${(straight / 1000).toFixed(1)} km à vol d’oiseau, ${trip ? `${(trip.length / 1000).toFixed(1)} km par la route, ${spell(trip.time)} à fond, ${spell(trip.time * EASY)} tranquille` : 'PAS DE ROUTE'}`; };
    for (let i = 0; i < main.length; i++) for (let j = i + 1; j < main.length; j++) console.log(line(main[i], main[j]));
    const capital = spec.places.find((p) => p.kind === 'capital');
    for (const p of others) console.log(line(capital, p));
    for (const p of spec.places.filter((p) => !['secret', 'view'].includes(p.kind))) { const near = world.roadNear(p.x, p.z, 5000); if (!near || near.gap > p.radius + 250) console.log(`  ! ${p.name} : aucune route à moins de ${near ? near.gap.toFixed(0) : '5000'} m`); }
  }
} else console.log('check | map');
