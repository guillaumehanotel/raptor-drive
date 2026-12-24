// Map of the six deserts around the start, and their figures. No GPU or browser required.
//
//   node tools/map-deserts.mjs [--out docs/deserts-comparaison.png] [--span 12] [--worlds 4] [--first 0] [--only 0,3] [--no-map] [--no-times]
//
// span: km across each map. worlds: seeds per desert behind the figures. first: seed of the first map.
// In worlds of a single desert (gen 1), where nothing else mixes in. For the map of a real world: tools/map-biomes.mjs.
// One process per desert. Generation times are taken afterwards, with nothing else running.
import { fork } from 'node:child_process';
import sharp from 'sharp';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args[i + 1]; };
const out = flag('out', 'docs/deserts-comparaison.png');
const span = Number(flag('span', 12)) * 1000, worlds = Number(flag('worlds', 4)), first = Number(flag('first', 0));
const PIXELS = Number(flag('pixels', 480)), GAP = 24, TITLE = 40, DESERTS = 6;

globalThis.location = new URL('http://localhost/');
const load = async (work) => {
  const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    return await work((path) => server.ssrLoadModule(path));
  } finally {
    await server.close();
  }
};
const sorted = (list) => { list.sort((a, b) => a - b); return (f) => list[Math.floor(f * (list.length - 1))]; };
const tileAt = (n) => [(n % 4) * 11 - 17, Math.floor(n / 4) * 11 - 18];

if (flag('desert')) await load(async (module) => {
  const climate = Number(flag('desert'));
  const { World } = await module('/src/worldgen.ts');
  const { CLIMATES } = await module('/src/atlas.ts');
  const { Survey } = await module('/src/survey.ts');
  const count = { sand: 0, gravel: 0, rock: 0, salt: 0, basalt: 0, flat: 0, steep: 0, n: 0 };
  const heights = [];
  let items = 0, most = 0, tiles = 0;
  for (let k = 0; k < worlds; k++) {
    const world = new World(climate + 6 * k, 1), survey = new Survey(world);
    for (let j = 0; j < 45; j++) for (let i = 0; i < 45; i++) {
      const x = (i - 22) * 410 + 7, z = (j - 22) * 410 + 11;
      const p = world.place(x, z);
      if (p.reserve > 0 || p.width) continue;
      count.n++;
      // Which ground is seen, with the thresholds of the shader.
      count[p.rock > 0.5 ? 'rock' : p.salt > 0.5 ? 'salt' : p.gravel > 0.5 ? 'gravel' : 'sand']++;
      if (p.mud < -0.5) count.basalt++;
      const slope = (d) => Math.hypot(world.place(x + d, z).height - p.height, world.place(x, z + d).height - p.height) / d;
      if (slope(4) > 0.5) count.steep++;
      if (slope(60) < 0.06) count.flat++;
      heights.push(p.height);
    }
    for (let n = 0; n < 8; n++) {
      const placed = survey.tile(...tileAt(n)).items.length;
      items += placed;
      most = Math.max(most, placed);
      tiles++;
    }
  }
  const h = sorted(heights), share = (key) => +(100 * count[key] / count.n).toFixed(1);
  const figures = {
    desert: CLIMATES[climate], 'sand %': share('sand'), 'gravel %': share('gravel'), 'rock %': share('rock'), 'salt %': share('salt'),
    'basalt %': share('basalt'), 'flat %': share('flat'), 'steep %': share('steep'),
    'h p10': Math.round(h(0.1)), 'h p50': Math.round(h(0.5)), 'h p90': Math.round(h(0.9)), 'h p99': Math.round(h(0.99)), 'h max': Math.round(h(1)),
    'items/tile': +(items / tiles).toFixed(2), 'most items': most,
  };

  let pixels;
  if (!args.includes('--no-map')) {
    const { groundColor } = await module('/src/tones.ts'), only = Array.from({ length: DESERTS }, (_, n) => +(n === climate));
    const world = new World(first - (first % 6) + climate, 1), step = span / PIXELS, places = [];
    pixels = Buffer.alloc(PIXELS * PIXELS * 3);
    for (let j = 0; j <= PIXELS; j++) for (let i = 0; i <= PIXELS; i++) places.push(world.place((i - PIXELS / 2) * step, (j - PIXELS / 2) * step));
    for (let j = 0; j < PIXELS; j++) for (let i = 0; i < PIXELS; i++) {
      const k = j * (PIXELS + 1) + i, p = places[k];
      const [dx, dz] = [(places[k + 1].height - p.height) / step, (places[k + PIXELS + 1].height - p.height) / step];
      const light = Math.max(0.25, (1 + 1.5 * dx + 1.5 * dz) / Math.hypot(1, dx, dz));
      const steep = Math.hypot(dx, dz) > 0.9 ? 1 : 0;
      let color = groundColor(Math.max(p.rock, steep), p.salt, p.gravel, p.heat, only);
      if (p.mud < 0) color = color.map((c, n) => c + ([0.074, 0.065, 0.062][n] - c) * -p.mud);
      if (p.road > 0.2) color = p.width > 0 ? [0.03, 0.03, 0.035] : [0.2, 0.1, 0.05];
      for (let n = 0; n < 3; n++) pixels[(j * PIXELS + i) * 3 + n] = Math.round(255 * Math.min(1, color[n] * light) ** (1 / 2.2));
    }
  }
  await new Promise((done) => process.send({ figures, pixels: pixels?.toString('base64') }, done));
});
else {
  const wanted = flag('only') ? flag('only').split(',').map(Number) : Array.from({ length: DESERTS }, (_, n) => n);
  const deserts = await Promise.all(wanted.map((climate) => new Promise((resolve, reject) => {
    const child = fork(process.argv[1], [...args, '--desert', String(climate)]);
    child.on('message', resolve);
    child.on('exit', (code) => code && reject(new Error(`desert ${climate} failed`)));
  })));

  if (!args.includes('--no-times')) await load(async (module) => {
    const { World } = await module('/src/worldgen.ts'), { COARSE, Survey } = await module('/src/survey.ts');
    /** The ground of 128 m as it is under the truck, with the coarser ones it comes from and what stands on it. */
    const settle = (survey, cx, cz) => {
      for (let level = COARSE; level >= 0; level--) survey.sheet(level, cx >> level, cz >> level);
      survey.tile(cx, cz);
    };
    const warm = new Survey(new World(100, 1));
    for (let n = 0; n < 6; n++) settle(warm, n * 4, 40);
    for (const [n, climate] of wanted.entries()) {
      const times = [];
      const survey = new Survey(new World(climate, 1));
      for (let n = 0; n < 16; n++) {
        const start = performance.now();
        settle(survey, ...tileAt(n));
        times.push(performance.now() - start);
      }
      const t = sorted(times);
      Object.assign(deserts[n].figures, { 'ms p50': Math.round(t(0.5)), 'ms p95': Math.round(t(0.95)) });
    }
  });
  console.table(deserts.map((d) => d.figures));

  if (!args.includes('--no-map')) {
    const columns = 3, [width, height] = [columns * (PIXELS + GAP) + GAP, Math.ceil(wanted.length / columns) * (PIXELS + TITLE + GAP) + GAP];
    let labels = '';
    const layers = deserts.map(({ figures, pixels }, n) => {
      const [left, top] = [GAP + (n % columns) * (PIXELS + GAP), GAP + TITLE + Math.floor(n / columns) * (PIXELS + TITLE + GAP)];
      labels += `<text x="${left}" y="${top - 12}">${figures.desert} / ${first - (first % 6) + wanted[n]}</text>`
        + `<path d="M${left + PIXELS / 2 - 8} ${top + PIXELS / 2}h16m-8 -8v16" stroke="#fff" stroke-width="2"/>`;
      return { input: Buffer.from(pixels, 'base64'), raw: { width: PIXELS, height: PIXELS, channels: 3 }, left, top };
    });
    const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="sans-serif" font-size="22" font-weight="700" fill="#f2efe6">${labels}</svg>`;
    await sharp({ create: { width, height, channels: 3, background: '#181c20' } })
      .composite([...layers, { input: Buffer.from(overlay), left: 0, top: 0 }]).png({ palette: true }).toFile(out);
    console.log(out, `${span / 1000} km across`);
  }
}
