// A town of the V19.1 drawn over its land.
//   node tools/v19-1/plan.mjs <id> <out.png> [--box e0,s0,e1,s1] [--width 1800] [--layers a,b] [--houses kind|state|access|height|age|district|plain] [--streets plain|who|age] [--age n] [--title "…"] [--flat]
import { open, write } from './map.mjs';
import { sheet } from './draw.mjs';
import { O } from './site.mjs';

export async function render(id, out, o = {}) {
  const { world, city, spec } = typeof id === 'string' ? open(id) : id; o.spec ??= spec;
  const [e0, s0, e1, s1] = o.box ?? [-1300, -1300, 1300, 1300];
  const box = { x0: O[0] + e0, z0: O[1] + s0, x1: O[0] + e1, z1: O[1] + s1 };
  await write(out, world, box, o.width ?? 1800, sheet(city, o), o.title ?? '', { fine: o.fine ?? 2, bold: 10, lines: o.lines ?? true });
  return { world, city };
}
if (process.argv[1].endsWith('plan.mjs')) {
  const [id, out, ...rest] = process.argv.slice(2), o = {};
  for (let k = 0; k < rest.length; k++) { const key = rest[k].replace(/^--/, ''); if (key === 'flat') { o.lines = false; continue; } const v = rest[++k]; o[key] = key === 'box' ? v.split(',').map(Number) : key === 'layers' ? v.split(',') : key === 'width' || key === 'age' || key === 'fine' ? Number(v) : v; }
  const { city } = await render(id, out, o), r = city.report();
  console.log(`${city.plan.name} : ${r.nodes} carrefours, ${r.edges} tronçons, ${r.loops} boucles, ${r.buildings} bâtiments (${r.lived} habités), ${city.blocks.length} îlots, fautes ${city.faults.length}`);
  const kinds = {}; for (const f of city.faults) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1; console.log(JSON.stringify(kinds));
}
