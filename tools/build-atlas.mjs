// Prints the old road map of the first canton from its real land (src/atlas/workshop.ts): node tools/build-atlas.mjs
// Half a minute; writes public/atlas/canton.webp, cover.webp and table.webp (`table` or `cover` after the name: only that one). To run again after tools/build-canton.mjs.
import { mkdir, mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { build } from 'vite';

const start = performance.now(), say = (line) => console.log(`${((performance.now() - start) / 1000).toFixed(1).padStart(6)} s  ${line}`);
const outDir = await mkdtemp(join(tmpdir(), 'raptor-atlas-'));
await build({ configFile: false, logLevel: 'error', publicDir: false, ssr: { noExternal: true }, build: { ssr: 'src/atlas/workshop.ts', outDir, minify: false, rollupOptions: { output: { entryFileNames: 'workshop.mjs' } } } });
const { CantonLand, open, print, cover, bonnet, TABLE, W, H } = await import(pathToFileURL(join(outDir, 'workshop.mjs')).href);
await mkdir('public/atlas', { recursive: true });
await mkdir('bench-results/atlas', { recursive: true });
const raw = { width: W, height: H, channels: 4 };
const only = process.argv[2];
if (!only) {
  const land = new CantonLand(open(new Uint8Array(gunzipSync(await readFile('public/canton/land.bin'))), JSON.parse(await readFile('public/canton/roads.json', 'utf8'))));
  say('relief lu');
  const { base, svg, wear } = print(land);
  say(`dessiné, ${(svg.length / 1e6).toFixed(1)} Mo de traits`);
  // The inks are pressed in the paper: multiplied, a little.
  const inked = await sharp(Buffer.from(base), { raw }).composite([{ input: Buffer.from(svg), limitInputPixels: false, unlimited: true }]).raw().toBuffer();
  say('encré');
  const out = new Uint8Array(inked);
  wear(out);
  say('usé');
  await sharp(Buffer.from(out), { raw }).png({ compressionLevel: 3 }).toFile('bench-results/atlas/canton.png');
  await sharp(Buffer.from(out), { raw }).webp({ quality: Number(process.env.Q ?? 74), alphaQuality: 60, effort: 6 }).toFile('public/atlas/canton.webp');
  say(`public/atlas/canton.webp, ${W} × ${H}, ${((await stat('public/atlas/canton.webp')).size / 1e3).toFixed(0)} ko`);
}
if (!only || only === 'table') {
  await sharp(Buffer.from(bonnet()), { raw: { width: TABLE.w, height: TABLE.h, channels: 3 } }).blur(1.6).webp({ quality: 62, effort: 6 }).toFile('public/atlas/table.webp');
  say(`public/atlas/table.webp, ${((await stat('public/atlas/table.webp')).size / 1e3).toFixed(0)} ko`);
}
if (!only || only === 'cover') {
  await sharp(Buffer.from(cover())).webp({ quality: 80, effort: 6 }).toFile('public/atlas/cover.webp');
  say(`public/atlas/cover.webp, ${((await stat('public/atlas/cover.webp')).size / 1e3).toFixed(0)} ko`);
}
