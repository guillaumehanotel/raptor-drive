// Maps of a town of the drawn world: its land shaded with its contour lines, and over it whatever is asked.
//   node tools/v19-1/map.mjs <plan.json|id> <out.png> [--layers a,b,c] [--width 1800] [--box e0,s0,e1,s1] [--title "…"]
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { bundle } from '../realm-bundle.mjs';

export const lib = await import(await bundle('src/world/index.ts'));
const { World, City, parseWorld, parseCity, heightsOf } = lib;

export function open(plan, worldId = 'la-grande-rigole') {
  const city = new City(parseCity(typeof plan === 'string' ? readFileSync(plan.endsWith('.json') ? plan : `public/world/cities/${plan}.json`, 'utf8') : plan));
  // The map as the town asks it to be: its ring road retraced, its overflow in its gully.
  const spec = lib.suit(parseWorld(readFileSync(`public/world/${worldId}.json`, 'utf8')), city.plan);
  const world = new World(spec, [city.patch]);
  city.settle(world);
  return { spec, world, city };
}

const RAMP = [[96, [156, 170, 122]], [104, [190, 186, 132]], [110, [222, 200, 150]], [118, [226, 186, 138]], [128, [214, 160, 118]], [140, [196, 132, 100]], [152, [176, 112, 90]], [170, [150, 96, 84]]];
const tint = (y) => { let k = 0; while (k + 2 < RAMP.length && RAMP[k + 1][0] < y) k++; const [a, ca] = RAMP[k], [b, cb] = RAMP[k + 1], t = Math.max(0, Math.min(1, (y - a) / (b - a))); return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t]; };

/** The land as a picture: colour by height, light from the north-west, a line every `fine` metres and a stronger one every `bold`. */
export function terrain(world, box, width, { fine = 2, bold = 10, lines = true } = {}) {
  const height = Math.round((width * (box.z1 - box.z0)) / (box.x1 - box.x0)), u = (box.x1 - box.x0) / width, h = heightsOf(world, box, width, height), pixels = new Uint8ClampedArray(width * height * 4);
  const at = (i, j) => h[(j + 1) * (width + 2) + i + 1]; // one more all round
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const y = at(i, j), gx = (at(i + 1, j) - at(i - 1, j)) / (2 * u), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * u), steep = Math.hypot(gx, gz);
    let [r, g, b] = tint(y);
    const light = Math.max(0.55, Math.min(1.22, 1 + 0.95 * (-gx * 0.6 - gz * 0.6)));
    if (steep > 0.55) { const t = Math.min(1, (steep - 0.55) / 0.6); r += (150 - r) * t; g += (84 - g) * t; b += (64 - b) * t; }
    r *= light; g *= light; b *= light;
    if (lines) {
      const cross = (step) => { const a = Math.floor(y / step); return a !== Math.floor(at(i + 1, j) / step) || a !== Math.floor(at(i, j + 1) / step); };
      if (cross(bold)) { r *= 0.52; g *= 0.5; b *= 0.5; } else if (cross(fine)) { r *= 0.86; g *= 0.85; b *= 0.84; }
    }
    const o = (j * width + i) * 4;
    pixels[o] = r; pixels[o + 1] = g; pixels[o + 2] = b; pixels[o + 3] = 255;
  }
  return { pixels, width, height, u, heights: h };
}

export const style = (u) => `<style>text{font-family:'Barlow','Helvetica Neue',Arial,sans-serif;fill:#2a211b;paint-order:stroke;stroke:#fbf3df;stroke-width:${3 * u}px;stroke-linejoin:round}.t{font-size:${13 * u}px}.h{font-size:${24 * u}px;font-weight:700}.q{font-size:${15 * u}px;font-weight:700;letter-spacing:${1.5 * u}px;fill:#3a2a20}.s{font-size:${11 * u}px;font-style:italic;fill:#4a3a2c}</style>`;
export const scaleBar = (box, u, m = 200) => `<g><rect x="${box.x0 + 20 * u}" y="${box.z1 - 26 * u}" width="${m}" height="${4 * u}" fill="#2a211b"/><rect x="${box.x0 + 20 * u}" y="${box.z1 - 26 * u}" width="${m / 2}" height="${4 * u}" fill="#fbf3df" stroke="#2a211b" stroke-width="${u}"/><text class="t" x="${box.x0 + 20 * u + m + 6 * u}" y="${box.z1 - 20 * u}">${m} m</text><path d="M${box.x1 - 30 * u} ${box.z0 + 60 * u}l${7 * u} ${-34 * u}l${7 * u} ${34 * u}l${-7 * u} ${-8 * u}z" fill="#2a211b"/><text class="t" x="${box.x1 - 27 * u}" y="${box.z0 + 76 * u}">N</text></g>`;

/** Writes a map: the land, then the drawing given as SVG in the metres of the world. */
export async function write(out, world, box, width, svg, title, opts) {
  const land = terrain(world, box, width, opts), { u } = land;
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${land.width}" height="${land.height}" viewBox="${box.x0} ${box.z0} ${box.x1 - box.x0} ${box.z1 - box.z0}">${style(u)}${svg(u)}${scaleBar(box, u)}${title ? `<text class="h" x="${box.x0 + 20 * u}" y="${box.z0 + 36 * u}">${title}</text>` : ''}</svg>`;
  await sharp(land.pixels, { raw: { width: land.width, height: land.height, channels: 4 } }).composite([{ input: Buffer.from(sheet) }]).toFile(out);
  return land;
}
