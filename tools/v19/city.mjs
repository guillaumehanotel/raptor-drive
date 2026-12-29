// A town of the drawn world, built and checked.
//   node tools/v19/city.mjs check <id…>                 its ways, its houses, who reaches what, what is wrong
//   node tools/v19/city.mjs cut <id> <u>                the land across the town at `u` metres along its frame
//   node tools/v19/city.mjs plan <id> <out.png> [--view plan|ways|access] [--width 1800] [--box u0,v0,u1,v1] [--names]
//   node tools/v19/city.mjs section <id> <out.png> <u> [--from v] [--to v] [--width 1500]
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { bundle } from '../realm-bundle.mjs';

export const lib = await import(await bundle('src/world/index.ts'));
const { World, City, parseWorld, parseCity, heightsOf, paintGround, cityOverlay, cityKey, citySection, mapStyle, legend, CITY_LAYERS } = lib;
export const WORLD = process.env.WORLD ?? 'la-grande-rigole';
/** The world with the ground of its towns, and those towns settled on it. */
export function open(ids) {
  const spec = parseWorld(readFileSync(`public/world/${WORLD}.json`, 'utf8'));
  const names = ids ?? [...new Set(spec.places.map((p) => p.plan).filter(Boolean))];
  const cities = names.map((id) => new City(parseCity(readFileSync(`public/world/cities/${id}.json`, 'utf8'))));
  const t0 = performance.now(), world = new World(spec, cities.map((city) => city.patch)), t1 = performance.now();
  for (const city of cities) city.settle(world);
  return { spec, world, cities, built: t1 - t0, settled: performance.now() - t1 };
}
const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`);
if (process.argv[1]?.endsWith('city.mjs')) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'check') {
    const { cities, world, built, settled } = open(rest.length ? rest : undefined);
    for (const city of cities) {
      const r = city.report(), { plan } = city;
      console.log(`\n══ ${plan.name} ══  monde ${built.toFixed(0)} ms, ville ${settled.toFixed(0)} ms`);
      console.log(`${plan.pads.length} sols taillés · ${plan.ways.length} chemins · ${r.nodes} carrefours, ${r.edges} tronçons, ${r.loops} boucles`);
      console.log(`chemins : ${Object.entries(r.lengths).sort((a, b) => b[1] - a[1]).map(([kind, m]) => `${kind} ${km(m)}`).join(' · ')}`);
      console.log(`${r.buildings} bâtiments, dont ${r.lived} habités · atteints en voiture ${r.reach.car}, à pied ${r.reach.foot}, par le service ${r.reach.staff}, par Pete seul ${r.reach.pete}, par personne ${r.reach.none}`);
      const share = (set) => ['drive', 'park', 'walk', 'service', 'pete', 'sealed', 'none'].map((k) => `${{ drive: 'en voiture jusqu’à la porte', park: 'à pied, voiture à moins de 80 m', walk: 'à pied, voiture plus loin', service: 'par le service', pete: 'Pete seul', sealed: 'condamnées', none: 'sans chemin' }[k]} ${set[k]}`).join(' · ');
      console.log(`portes : ${share(r.access)}`);
      console.log(`portes habitées : ${share(r.accessLived)}`);
      console.log(`porte la plus loin d’une entrée de ville : ${km(r.farthest)} (médiane ${km(r.median)}) · d’une porte à la montée la plus proche : ${km(r.climbMax)} au pire, ${km(r.climbMedian)} en médiane`);
      for (const level of r.levels) console.log(`  ${String(level.y).padStart(4)} m  ${level.name.padEnd(26)} ${String(level.doors).padStart(4)} portes · ${level.ups} montées ou descentes`);
      const by = {};
      for (const b of city.buildings) { const d = by[b.district ?? '—'] ??= { all: 0, lived: 0 }; d.all++; if (b.state === 'lived') d.lived++; }
      console.log(`par quartier : ${Object.entries(by).map(([id, d]) => `${id} ${d.all} (${d.lived} habités)`).join(' · ')}`);
      const kinds = {};
      for (const fault of r.faults) (kinds[fault.kind] ??= []).push(fault);
      if (!r.faults.length) console.log('aucune faute');
      for (const [kind, list] of Object.entries(kinds)) { console.log(`FAUTES « ${kind} » : ${list.length}`); for (const fault of list.slice(0, Number(process.env.SHOW ?? 12))) console.log(`   ${fault.text}   [${Math.round(fault.x)}, ${Math.round(fault.z)}]`); }
      const { frame } = plan;
      if (plan.id === 'balcons') for (const [name, u, v] of [['culée du Soir', 0, -190], ['culée du Matin', 0, 190]]) console.log(`  sol à la ${name} : ${world.height(frame.origin[0] + u * frame.along[0] + v * frame.across[0], frame.origin[1] + u * frame.along[1] + v * frame.across[1]).toFixed(1)} m`);
    }
  } else if (command === 'cut') {
    const { cities, world } = open([rest[0]]), { frame } = cities[0].plan, u = Number(rest[1] ?? 0), row = [];
    for (let v = -320; v <= 320; v += 8) row.push(`${String(v).padStart(5)} ${world.height(frame.origin[0] + u * frame.along[0] + v * frame.across[0], frame.origin[1] + u * frame.along[1] + v * frame.across[1]).toFixed(0)}`);
    console.log(row.join('\n'));
  } else if (command === 'plan') {
    const flag = (name, otherwise) => { const k = rest.indexOf(`--${name}`); return k < 0 ? otherwise : rest[k + 1]; };
    const [id, out] = rest, { cities, world } = open([id]), city = cities[0], { plan } = city, view = flag('view', 'plan'), width = Number(flag('width', 1800));
    // The sheet of a town is square to the world: its frame only says which part of it to show.
    let box = { x0: plan.x - plan.radius, z0: plan.z - plan.radius, x1: plan.x + plan.radius, z1: plan.z + plan.radius };
    if (flag('box')) {
      const [u0, v0, u1, v1] = flag('box').split(',').map(Number), f = plan.frame, at = (u, v) => [f.origin[0] + u * f.along[0] + v * f.across[0], f.origin[1] + u * f.along[1] + v * f.across[1]], corners = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
      box = { x0: Math.min(...corners.map((c) => c[0])), z0: Math.min(...corners.map((c) => c[1])), x1: Math.max(...corners.map((c) => c[0])), z1: Math.max(...corners.map((c) => c[1])) };
    }
    const height = Math.round((width * (box.z1 - box.z0)) / (box.x1 - box.x0)), u = (box.x1 - box.x0) / width, pixels = new Uint8ClampedArray(width * height * 4);
    paintGround(world, box, width, height, heightsOf(world, box, width, height), 'relief', pixels);
    const layers = new Set(CITY_LAYERS.filter(([, , on]) => on).map(([name]) => name)); if (rest.includes('--names')) layers.add('names');
    const key = cityKey(view).map(([tint, label], k) => `<rect x="${box.x1 - 250 * u}" y="${box.z0 + (48 + 22 * k) * u}" width="${22 * u}" height="${12 * u}" fill="${tint}" stroke="#2a211b" stroke-width="${u}"/><text x="${box.x1 - 220 * u}" y="${box.z0 + (59 + 22 * k) * u}" font-size="${13 * u}" class="wm-name">${label}</text>`).join('');
    const title = `<text x="${box.x0 + 22 * u}" y="${box.z0 + 38 * u}" font-size="${25 * u}" class="wm-name" font-weight="700">${plan.name} · ${{ plan: 'la ville', ways: 'qui passe où', access: 'qui atteint chaque porte' }[view]}</text>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.x0} ${box.z0} ${box.x1 - box.x0} ${box.z1 - box.z0}">${mapStyle(u)}${cityOverlay(city, { view, layers }, u)}${legend(box, u)}${title}${key}</svg>`;
    await sharp(pixels, { raw: { width, height, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).toFile(out);
    console.log(`${out} : ${width} × ${height}, ${u.toFixed(2)} m par pixel`);
  } else if (command === 'section') {
    const flag = (name, otherwise) => { const k = rest.indexOf(`--${name}`); return k < 0 ? otherwise : rest[k + 1]; };
    const [id, out, at] = rest, { cities, world } = open([id]), city = cities[0], f = city.plan.frame, u = Number(at), v0 = Number(flag('from', -300)), v1 = Number(flag('to', 320));
    const point = (v) => [f.origin[0] + u * f.along[0] + v * f.across[0], f.origin[1] + u * f.along[1] + v * f.across[1]];
    const svg = citySection(city, (x, z) => world.height(x, z), point(v0), point(v1), Number(flag('width', 1500)), city.plan.id === 'balcons' ? `${city.plan.name} · coupe à ${u} m ${u < 0 ? 'en amont' : 'en aval'} du pont` : `${city.plan.name} · coupe en travers, à ${u} m le long de la ville`);
    await sharp(Buffer.from(svg)).png().toFile(out);
    console.log(out);
  } else console.log('node tools/v19/city.mjs check <id…> | cut <id> <u> | plan <id> <out.png> | section <id> <out.png> <u>');
}
