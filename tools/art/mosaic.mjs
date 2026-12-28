// node mosaic.mjs out.png cols width files…
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
const [out, cols, width, ...files] = process.argv.slice(2), c = +cols, w = +width;
const pics = await Promise.all(files.map(async (f) => { const b = await sharp(f).resize(w).png().toBuffer(), m = await sharp(b).metadata(); return { b, h: m.height }; }));
const rows = []; for (let i = 0; i < pics.length; i += c) rows.push(pics.slice(i, i + c));
let y = 0; const parts = []; for (const r of rows) { r.forEach((p, i) => parts.push({ input: p.b, left: i * (w + 6), top: y })); y += Math.max(...r.map((p) => p.h)) + 6; }
await sharp({ create: { width: c * (w + 6), height: y, channels: 3, background: '#111' } }).composite(parts).png().toFile(out);
