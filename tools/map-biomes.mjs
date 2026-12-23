// Where the six deserts are, from far above. No GPU or browser required.
//
//   node tools/map-biomes.mjs [seed…] [--span 120] [--spacings 12,18,24] [--roads] [--relief] [--out bench-results/biomes.png]
//
// One row per seed, one column per spacing (km). The cross is the start. --roads: only for the real spacing.
// --relief: the ground as it is, in its own colors, instead of one flat color per desert.
import { fork } from 'node:child_process';
import sharp from 'sharp';
import { createServer } from 'vite';

const args = process.argv.slice(2), flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const span = Number(flag('span', 120)) * 1000, spacings = flag('spacings', '18').split(',').map(Number), out = flag('out', 'bench-results/biomes.png'), pixels = Number(flag('pixels', 460));
const relief = args.includes('--relief'), roads = args.includes('--roads') || relief, seeds = args.filter((a) => /^\d+$/.test(a)).map(Number);
if (!seeds.length) seeds.push(1, 42, 777);
const COLORS = [[226, 186, 116], [150, 136, 118], [186, 62, 28], [92, 78, 88], [240, 132, 48], [196, 98, 132]], GAP = 16, TITLE = 30;

const BLOCK = 50; // pixels: neighbours are asked together, the roads of a district are only computed once
/** The ground from above, shared out between processes. */
async function ground(seed) {
  const image = Buffer.alloc(pixels * pixels * 3), across = Math.ceil(pixels / BLOCK), blocks = Array.from({ length: across ** 2 }, (_, n) => n), workers = 8;
  await Promise.all(Array.from({ length: workers }, () => new Promise((done, fail) => {
    const child = fork(process.argv[1], [], { env: { ...process.env, BIOMES_GROUND: JSON.stringify({ seed, span, pixels }) } });
    const next = () => { const n = blocks.shift(); if (n === undefined) child.disconnect(); else child.send(n); };
    child.on('message', (m) => {
      if (m !== 'ready') { const part = Buffer.from(m.part, 'base64'); for (let v = 0; v < m.high; v++) part.copy(image, ((m.j + v) * pixels + m.i) * 3, v * m.wide * 3, (v + 1) * m.wide * 3); }
      next();
    }).on('exit', (code) => (code ? fail(new Error('a part of the map failed')) : done()));
  })));
  return image;
}

async function drawGround({ seed, span, pixels }, { World }, { groundColor }) {
  const world = new World(seed), step = span / pixels, across = Math.ceil(pixels / BLOCK);
  const draw = (n) => {
    const i0 = (n % across) * BLOCK, j0 = Math.floor(n / across) * BLOCK, wide = Math.min(BLOCK, pixels - i0), high = Math.min(BLOCK, pixels - j0), part = Buffer.alloc(wide * high * 3), places = [];
    for (let v = 0; v <= high; v++) for (let u = 0; u <= wide; u++) places.push(world.place((i0 + u - pixels / 2) * step, (j0 + v - pixels / 2) * step));
    for (let v = 0; v < high; v++) for (let u = 0; u < wide; u++) {
      const k = v * (wide + 1) + u, p = places[k], dx = (places[k + 1].height - p.height) / step, dz = (places[k + wide + 1].height - p.height) / step;
      const light = Math.max(0.25, (1 + 1.5 * dx + 1.5 * dz) / Math.hypot(1, dx, dz)), dark = Math.max(0, -p.mud);
      const color = groundColor(Math.max(p.rock, Math.hypot(dx, dz) > 0.9 ? 1 : 0), p.salt, p.gravel, p.heat, world.biomesAt((i0 + u - pixels / 2) * step, (j0 + v - pixels / 2) * step));
      color.forEach((c, m) => { part[(v * wide + u) * 3 + m] = 255 * Math.min(1, (c + ([0.074, 0.065, 0.062][m] - c) * dark) * light) ** (1 / 2.2); });
    }
    return { i: i0, j: j0, wide, high, part: part.toString('base64') };
  };
  await new Promise((done) => { process.on('message', (n) => process.send(draw(n))); process.on('disconnect', done); process.send('ready'); });
}

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
if (process.env.BIOMES_GROUND) try {
  await drawGround(JSON.parse(process.env.BIOMES_GROUND), await server.ssrLoadModule('/src/worldgen.ts'), await server.ssrLoadModule('/src/ground.ts'));
} finally {
  await server.close();
}
else try {
  const { MixedMap } = await server.ssrLoadModule('/src/biome-map.ts'), { World } = await server.ssrLoadModule('/src/worldgen.ts'), { CLIMATES, SPACING } = await server.ssrLoadModule('/src/atlas.ts');
  const layers = [], step = span / pixels, width = Math.max(spacings.length * (pixels + GAP) + GAP, 760), height = seeds.length * (pixels + TITLE + GAP) + GAP + TITLE;
  let drawn = relief ? '' : CLIMATES.map((name, n) => `<rect x="${GAP + n * 120}" y="10" width="18" height="18" fill="rgb(${COLORS[n]})"/><text x="${GAP + 24 + n * 120}" y="25">${name}</text>`).join('');
  for (const [row, seed] of seeds.entries()) {
    const world = roads ? new World(seed) : null;
    for (const [column, spacing] of spacings.entries()) {
      const map = new MixedMap(seed * 1000 + 700, spacing * 1000), image = Buffer.alloc(pixels * pixels * 3), left = GAP + column * (pixels + GAP), top = TITLE + GAP + TITLE + row * (pixels + TITLE + GAP) - 6;
      if (relief) (await ground(seed)).copy(image);
      else for (let j = 0; j < pixels; j++) for (let i = 0; i < pixels; i++) {
        const x = (i - pixels / 2) * step, z = (j - pixels / 2) * step;
        const w = world ? world.biomesAt(x, z) : map.weights(x, z);
        for (let c = 0; c < 3; c++) image[(j * pixels + i) * 3 + c] = COLORS.reduce((sum, color, n) => sum + color[c] * w[n], 0);
      }
      layers.push({ input: image, raw: { width: pixels, height: pixels, channels: 3 }, left, top });
      drawn += `<text x="${left}" y="${top - 8}">${seed} / ${spacing} km</text><path d="M${left + pixels / 2 - 8} ${top + pixels / 2}h16m-8 -8v16" stroke="#fff" stroke-width="2"/>`;
      if (!world) continue;
      const at = (x, z) => `${(left + pixels / 2 + x / step).toFixed(1)},${(top + pixels / 2 + z / step).toFixed(1)}`, half = span / 2, most = Math.ceil(half / SPACING), lines = [], { atlas } = world, { network } = atlas, seen = new Set();
      for (let i = -most; i <= most; i++) for (let j = -most; j <= most; j++) for (const link of network.roads(network.mesh.node(i, j))) {
        if (seen.has(link.key) || !seen.add(link.key)) continue;
        const path = atlas.path(link), count = Math.ceil(link.length / 120), points = Array.from({ length: count + 1 }, (_, k) => atlas.on(path, link.length * k / count)).filter((p) => Math.abs(p.x) <= half && Math.abs(p.z) <= half);
        lines.push({ points: points.map((p) => at(p.x, p.z)), wide: path.width > 10 ? 2 : path.dirt ? 0.6 : 1 });
      }
      drawn += lines.filter((l) => l.points.length > 1).map((l) => `<polyline points="${l.points.join(' ')}" fill="none" stroke="#111" stroke-width="${(relief ? 0.7 : 1) * l.wide}" stroke-opacity="${relief ? 0.55 : 1}"/>`).join('');
    }
  }
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="sans-serif" font-size="16" font-weight="700" fill="#f2efe6">${drawn}</svg>`;
  await sharp({ create: { width, height, channels: 3, background: '#181c20' } }).composite([...layers, { input: Buffer.from(overlay), left: 0, top: 0 }]).png({ palette: true }).toFile(out);
  console.log(out, `${span / 1000} km across`);
} finally {
  await server.close();
}
