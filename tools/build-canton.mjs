// Carves the land of the first canton from its plan (src/canton/plan.ts), works out its roads, draws its map.
//   node tools/build-canton.mjs            about a minute; writes public/canton/ and docs/aventure/v17/canton.webp
//   node tools/build-canton.mjs roads      the roads again, on the relief that is already carved (a few seconds), then the map
//   node tools/build-canton.mjs map        the map alone, from what is already carved
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

/** The sources for Node, three.js included. */
async function bundle() {
  const outDir = await mkdtemp(join(tmpdir(), 'raptor-canton-'));
  await build({ configFile: false, logLevel: 'error', publicDir: false, ssr: { noExternal: true }, build: { ssr: 'src/canton/workshop.ts', outDir, minify: false, rollupOptions: { output: { entryFileNames: 'workshop.mjs' } } } });
  return pathToFileURL(join(outDir, 'workshop.mjs')).href;
}
const start = performance.now(), say = (line) => console.log(`${((performance.now() - start) / 1000).toFixed(1).padStart(6)} s  ${line}`);
const canton = await import(await bundle());
const { carve, shade, buildRoads, fold, foldLayer, open, CantonLand, REALM, GRID, createRealm, parseConfig, drawMap, report } = canton;
await mkdir('public/canton', { recursive: true });
if (process.argv[2] === 'roads') {
  const carved = new CantonLand(open(new Uint8Array(gunzipSync(await readFile('public/canton/land.bin'))), JSON.parse(await readFile('public/canton/roads.json', 'utf8'))));
  await writeFile('public/canton/roads.json', JSON.stringify(buildRoads((x, z) => carved.relief(x, z))));
  say('routes tracées');
} else if (process.argv[2] !== 'map') {
  const realm = createRealm(parseConfig(await readFile(`public/realms/${REALM.map}.json`, 'utf8'))), { world } = realm;
  const { height, kinds } = carve((x, z) => world.relief(x + REALM.x - world.origin.x, z + REALM.z - world.origin.z).height, say);
  const N = GRID.size, at = (x, z) => { const u = Math.min(N - 2, Math.max(0, (x - GRID.x0) / GRID.cell)), v = Math.min(N - 2, Math.max(0, (z - GRID.z0) / GRID.cell)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (height[k] * (1 - a) + height[k + 1] * a) * (1 - b) + (height[k + N] * (1 - a) + height[k + N + 1] * a) * b; };
  const roads = buildRoads(at);
  say('routes tracées');
  const light = shade(height);
  say('ombres du relief');
  const bytes = gzipSync(Buffer.concat([fold(height), foldLayer(kinds), foldLayer(light)]), { level: 9 });
  await writeFile('public/canton/land.bin', bytes);
  await writeFile('public/canton/roads.json', JSON.stringify(roads));
  say(`public/canton/land.bin, ${(bytes.length / 1e6).toFixed(2)} Mo`);
}
const land = new CantonLand(open(new Uint8Array(gunzipSync(await readFile('public/canton/land.bin'))), JSON.parse(await readFile('public/canton/roads.json', 'utf8'))));
const { pixels, size, svg } = drawMap(land, Number(process.env.STEP ?? 8), !!process.env.WHOLE);
await mkdir('bench-results/canton', { recursive: true });
await writeFile('bench-results/canton/map.raw', pixels);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${size[0]}x${size[1]}`, '-i', 'bench-results/canton/map.raw', '-frames:v', '1', 'bench-results/canton/relief.png']);
// The lines and the names go through a browser without a card: a drawing, nothing to compute.
const { chromium } = await import('playwright');
const browser = await chromium.launch({ args: ['--disable-gpu'] }), page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
const image = (await readFile('bench-results/canton/relief.png')).toString('base64');
await page.setContent(`<body style="margin:0;background:#e2ceaa"><img src="data:image/png;base64,${image}" style="position:absolute">${svg}</body>`);
await page.waitForTimeout(300);
await page.screenshot({ path: 'bench-results/canton/map.png' });
await browser.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'bench-results/canton/map.png', '-quality', '82', 'docs/aventure/v17/canton.webp']);
say('docs/aventure/v17/canton.webp');
console.log(report(land));
