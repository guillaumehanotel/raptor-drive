// Draws the contour lines of the loading screen, from the noise that shapes the deserts.
//
//   node --experimental-strip-types tools/build-contours.mjs [seed]
//
// Done once: src/contours.svg is kept in the repository, so that loading computes nothing.
import { writeFileSync } from 'node:fs';
import { fbm } from '../src/noise.ts';

const WIDTH = 1300, HEIGHT = 1080, CELL = 12; // px
const HILL = 520; // px, size of the relief
const LEVELS = 15, BOLD = 5; // one line out of five is thicker, as on a real map
const TOLERANCE = 1.2; // px, what simplifying may move
const seed = Number(process.argv[2] ?? 7);

const columns = Math.ceil(WIDTH / CELL) + 1, rows = Math.ceil(HEIGHT / CELL) + 1;
const height = Array.from({ length: rows }, (_, j) => Array.from({ length: columns }, (_, i) =>
  fbm(i * CELL / HILL + 40, j * CELL / HILL + 40, 2, seed)));
const all = height.flat(), low = Math.min(...all), high = Math.max(...all);

/** Marching squares: the segments crossing each cell, joined end to end. */
function linesAt(level) {
  const links = new Map(), at = new Map();
  const cross = (i, j, k, l) => { // each edge has one name, whichever cell asks
    const name = `${i},${j},${k},${l}`;
    if (!at.has(name)) {
      const a = height[j][i], b = height[l][k], t = (level - a) / (b - a);
      at.set(name, [(i + (k - i) * t) * CELL, (j + (l - j) * t) * CELL]);
    }
    return name;
  };
  const link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) links.set(p, [...links.get(p) ?? [], q]); };
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < columns - 1; i++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => height[y][x] > level);
    const edges = [[i, j, i + 1, j], [i + 1, j, i + 1, j + 1], [i, j + 1, i + 1, j + 1], [i, j, i, j + 1]];
    const crossed = edges.filter((_, k) => corners[k] !== corners[(k + 1) % 4]).map((edge) => cross(...edge));
    for (let k = 0; k + 1 < crossed.length; k += 2) link(crossed[k], crossed[k + 1]);
  }
  const lines = [], seen = new Set();
  const walk = (start) => {
    const line = [];
    for (let name = start; name && !seen.has(name); name = links.get(name).find((n) => !seen.has(n))) { seen.add(name); line.push(at.get(name)); }
    return line;
  };
  for (const [name, next] of links) if (next.length === 1 && !seen.has(name)) lines.push({ points: walk(name), closed: false });
  for (const name of links.keys()) if (!seen.has(name)) lines.push({ points: walk(name), closed: true });
  return lines.filter(({ points }) => points.length > 8);
}

/** Douglas-Peucker. */
function simplify(points) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, most = -1;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const d = length < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (d > most) [most, far] = [d, i];
  }
  return most < TOLERANCE ? [a, b] : [...simplify(points.slice(0, far + 1)).slice(0, -1), ...simplify(points.slice(far))];
}

/** Curves through the middles of the segments: smooth, and one point each. */
function draw({ points, closed }) {
  const p = simplify(points), n = (v) => String(Math.round(v)), pair = ([x, y]) => `${n(x)} ${n(y)}`;
  const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) return `M${pair(middle(p.at(-1), p[0]))}${p.map((q, i) => `Q${pair(q)} ${pair(middle(q, p[(i + 1) % p.length]))}`).join('')}Z`;
  return `M${pair(p[0])}${p.slice(1, -1).map((q, i) => `Q${pair(q)} ${pair(i === p.length - 3 ? p.at(-1) : middle(q, p[i + 2]))}`).join('')}${p.length < 3 ? `L${pair(p.at(-1))}` : ''}`;
}

const thin = [], bold = [];
for (let k = 1; k < LEVELS; k++) (k % BOLD ? thin : bold).push(...linesAt(low + (high - low) * k / LEVELS).map(draw));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" fill="none" stroke="#f2efe6"><path stroke-width="1.5" d="${thin.join('')}"/><path stroke-width="3" d="${bold.join('')}"/></svg>\n`;
writeFileSync(new URL('../src/contours.svg', import.meta.url), svg);
console.log(`${thin.length + bold.length} lines, ${(svg.length / 1024).toFixed(1)} KB`);
