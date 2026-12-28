// Looks for good finite worlds: opens many seeds, marks them (src/realm/score.ts), keeps the best in public/realms.
//   node tools/search-realms.mjs scan 1 400 [42x32]        marks the seeds 1 to 400, into bench-results/realms.json. Adds to what is there
//   node tools/search-realms.mjs list [30]                 the best so far
//   node tools/search-realms.mjs keep docs/aventure/cartes/choice.json      writes the maps, their pictures and the index of the gallery
//   node tools/search-realms.mjs picture 7 [48x36]         one picture, into bench-results/realm-<seed>.webp
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { bundle } from './realm-bundle.mjs';

const FOUND = 'bench-results/realms.json';
const [WIDE, HIGH] = [1200, 930]; // px of a picture

if (!isMainThread) {
  const { freeze, createRealm, defaultConfig, marksOf } = await import(workerData.source);
  parentPort.on('message', ({ seed, width, height }) => {
    const start = performance.now(), more = { width, height };
    try { const realm = createRealm(freeze(defaultConfig(seed, more))); parentPort.postMessage({ seed, width, height, layout: realm.config.layout, ...marksOf(realm), took: Math.round(performance.now() - start) }); } catch (error) { parentPort.postMessage({ seed, width, height, total: 0, failed: String(error) }); }
  });
} else {
  const [verb, ...rest] = process.argv.slice(2), size = (text = '42x32') => text.split('x').map((n) => n * 1000);
  const known = async () => { try { return JSON.parse(await readFile(FOUND, 'utf8')); } catch { return []; } };
  await mkdir('bench-results', { recursive: true });
  if (verb === 'scan') await scan(Number(rest[0]), Number(rest[1]), ...size(rest[2]), await known());
  else if (verb === 'list') show((await known()).slice(0, Number(rest[0] ?? 30)));
  else if (verb === 'keep') await keep(JSON.parse(await readFile(rest[0], 'utf8')));
  else if (verb === 'picture') { const [width, height] = size(rest[1]), api = await import(await bundle('src/realm/index.ts')), seed = Number(rest[0]); await picture(api, api.createRealm(api.defaultConfig(seed, { width, height })), `bench-results/realm-${seed}-${width / 1000}x${height / 1000}.webp`); } else { console.error('scan, list, keep ou picture'); process.exit(2); }
}

function show(list) { for (const r of list) console.log(String(r.seed).padStart(6), `${r.width / 1000}x${r.height / 1000}`, r.layout.padEnd(5), r.total.toFixed(1), Object.entries(r.marks).map(([k, m]) => `${k} ${Math.round(100 * m.mark)}`).join(' ')); }

async function scan(from, to, width, height, before) {
  const source = await bundle('src/realm/index.ts'), all = new Map(before.map((r) => [`${r.seed} ${r.width}x${r.height}`, r])), todo = [];
  for (let seed = from; seed <= to; seed++) if (!all.has(`${seed} ${width}x${height}`)) todo.push({ seed, width, height });
  const total = todo.length, start = performance.now(), save = () => writeFile(FOUND, JSON.stringify([...all.values()].sort((a, b) => b.total - a.total)));
  let done = 0;
  await Promise.all(Array.from({ length: Math.min(total, Math.max(1, availableParallelism() - 3)) }, () => new Promise((end, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { source } }), next = () => { const one = todo.shift(); if (one) worker.postMessage(one); else { void worker.terminate(); end(); } };
    worker.on('error', fail);
    worker.on('message', (r) => { if (r.failed) console.log(r.seed, r.failed); else all.set(`${r.seed} ${r.width}x${r.height}`, r); if (++done % 50 === 0) { console.log(`${done}/${total}, ${Math.round((performance.now() - start) / 1000)} s`); void save(); } next(); });
    next();
  })));
  await save();
  show([...all.values()].sort((a, b) => b.total - a.total).slice(0, 15));
}

/** `choice`: { maps: [{ id, name, seed, width, height, rank?, pros, cons }] }, written after having looked at them. */
async function keep({ maps }) {
  const api = await import(await bundle('src/realm/index.ts')), index = [];
  await mkdir('public/realms', { recursive: true });
  for (const { id, name, seed, width = 42000, height = 32000, rank, pros, cons, more } of maps) {
    const config = api.freeze(api.defaultConfig(seed, { width, height, ...more, name })), realm = api.createRealm(config), { total, marks } = api.marksOf(realm);
    await writeFile(`public/realms/${id}.json`, JSON.stringify(config));
    if (rank === 1) await writeFile('public/realms/recommended.json', JSON.stringify(config));
    await picture(api, realm, `public/realms/${id}.webp`);
    index.push({ id, name, seed, width, height, layout: config.layout, total, marks: Object.fromEntries(Object.entries(marks).map(([k, m]) => [k, Math.round(m.mark * 100) / 100])), about: Object.fromEntries(Object.entries(marks).map(([k, m]) => [k, m.about])), rank, pros, cons });
    console.log(id, total);
  }
  await writeFile('public/realms/index.json', JSON.stringify(index));
}

/** The relief with its main roads and its towns, small enough for a gallery. */
async function picture({ paint, CLOSED }, realm, file) {
  const { width, height } = realm.config, step = Math.max((width + 2600) / WIDE, (height + 2600) / HIGH), tile = 128, x0 = -WIDE * step / 2, z0 = -HIGH * step / 2, image = new Uint8ClampedArray(WIDE * HIGH * 4);
  for (let j = 0; j * tile < HIGH; j++) for (let i = 0; i * tile < WIDE; i++) {
    const part = paint(realm, x0 + i * tile * step, z0 + j * tile * step, step, tile, 'relief');
    for (let b = 0; b < tile && j * tile + b < HIGH; b++) { const w = Math.min(tile, WIDE - i * tile); image.set(part.subarray(b * tile * 4, (b * tile + w) * 4), ((j * tile + b) * WIDE + i * tile) * 4); }
  }
  const at = (x, z) => `${((x - x0) / step).toFixed(1)} ${((z - z0) / step).toFixed(1)}`, lines = { road: '', highway: '' };
  for (const { kind, points } of realm.ways) if (kind in lines) {
    let pen = false;
    for (let k = 0; k < points.length; k += 9) { const { distance, limit } = realm.border(points[k], points[k + 1]); if (distance < CLOSED[limit]) { pen = false; continue; } lines[kind] += `${pen ? 'L' : 'M'}${at(points[k], points[k + 1])}`; pen = true; }
  }
  const size = { capital: [13, 40], city: [10, 33], town: [6.5, 25], village: [4, 0] }, dots = realm.places.filter((p) => p.category in size).map((p) => {
    const [r, font] = size[p.category], [x, y] = at(p.x, p.z).split(' ').map(Number), left = x > WIDE * 0.78, name = p.name.replace(/&/g, '&amp;');
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${r > 9 ? '#a3301c' : '#43261f'}" stroke="#f7ecd3" stroke-width="3"/>${font ? `<text x="${left ? x - r - 7 : x + r + 7}" y="${y + font * 0.32}" text-anchor="${left ? 'end' : 'start'}" font-family="Barlow Condensed, Arial Narrow, DejaVu Sans Condensed, sans-serif" font-weight="700" font-size="${font}" fill="${r > 9 ? '#7c1f10' : '#43261f'}" stroke="#f6e9cd" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${name}</text>` : ''}`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${HIGH}"><g fill="none" stroke-linejoin="round"><path d="${lines.road}" stroke="#43261f" stroke-width="2.6"/><path d="${lines.road}" stroke="#f3dfb4" stroke-width="1.1"/><path d="${lines.highway}" stroke="#43261f" stroke-width="5"/><path d="${lines.highway}" stroke="#d9622b" stroke-width="3"/></g>${dots.join('')}</svg>`;
  // (sharp would shrink the ground before laying the lines on it.)
  const whole = await sharp(Buffer.from(image.buffer), { raw: { width: WIDE, height: HIGH, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
  await sharp(whole).resize(800).webp({ quality: 80 }).toFile(file);
}
