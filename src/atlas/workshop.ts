/** Draws the old road map of the first canton from its real land, for tools/build-atlas.mjs. Nothing of it goes in the game. */
import type { CantonLand } from '../canton/land';
import { CANYON, LAKES, RIVER, type P2 } from '../canton/plan';
import type { Line } from '../canton/roads';
import { fbm, perlin, smoothstep } from '../noise';
import { FOLD, SHEET, SQUARE } from './data';
import { dice, line, smooth, widthOf, write, type Pen } from './letters';
import { BANNER, FRAME, LARGE } from './print';

export { CantonLand, open } from '../canton/land';
export const CELL = 5; // m of one point
export const W = (SHEET.x1 - SHEET.x0) / CELL, H = (SHEET.z1 - SHEET.z0) / CELL;
const px = (x: number) => (x - SHEET.x0) / CELL, pz = (z: number) => (z - SHEET.z0) / CELL;
const inside = (x: number, z: number) => x > FRAME.x0 && x < FRAME.x1 && z > FRAME.z0 && z < FRAME.z1;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Four inks and a paper: nobody printed more in those days. */
export const INK = { black: '#33261f', brown: '#7b4e33', blue: '#2f6f96', red: '#c23f2a', yellow: '#eebf57' } as const;
const PAPER: [number, number, number] = [240, 227, 197];
/** Tints by height, m. */
const TINTS: [number, number, number, number][] = [[-10, 226, 222, 176], [12, 234, 226, 182], [40, 242, 226, 180], [75, 241, 214, 163], [115, 234, 194, 139], [170, 222, 169, 115], [280, 204, 141, 92]];

function blur(from: Float32Array, sigma: number): Float32Array {
  // Three boxes make a bell.
  let a = Float32Array.from(from), b = new Float32Array(a.length);
  const r = Math.max(1, Math.round(sigma * 0.95));
  const pass = (src: Float32Array, out: Float32Array, n: number, m: number, step: number, row: number) => { for (let j = 0; j < m; j++) { const at = j * row; let sum = src[at] * (r + 1); for (let k = 0; k < r; k++) sum += src[at + Math.min(n - 1, k) * step]; for (let i = 0; i < n; i++) { sum += src[at + Math.min(n - 1, i + r) * step] - src[at + Math.max(0, i - r - 1) * step]; out[at + i * step] = sum / (2 * r + 1); } } };
  for (let k = 0; k < 3; k++) { pass(a, b, W, H, 1, W); pass(b, a, H, W, W, 1); }
  return a;
}
/** Points to the closest one where `on`, in points (two sweeps). */
function away(on: (k: number) => boolean): Float32Array {
  const d = new Float32Array(W * H).fill(1e6);
  for (let k = 0; k < d.length; k++) if (on(k)) d[k] = 0;
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let v = d[k]; if (i) v = Math.min(v, d[k - 1] + 1); if (j) { v = Math.min(v, d[k - W] + 1); if (i) v = Math.min(v, d[k - W - 1] + D); if (i < W - 1) v = Math.min(v, d[k - W + 1] + D); } d[k] = v; }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; let v = d[k]; if (i < W - 1) v = Math.min(v, d[k + 1] + 1); if (j < H - 1) { v = Math.min(v, d[k + W] + 1); if (i) v = Math.min(v, d[k + W - 1] + D); if (i < W - 1) v = Math.min(v, d[k + W + 1] + D); } d[k] = v; }
  return d;
}

export interface Print { /** RGBA of the paper, its tints and its shades. */ base: Uint8Array; /** The inks, as one drawing. */ svg: string; /** What time did to it: alpha and tint, over all. */ wear(out: Uint8Array): void }

export function print(land: CantonLand): Print {
  const raw = new Float32Array(W * H), next = dice(42);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) raw[j * W + i] = land.relief(SHEET.x0 + i * CELL, SHEET.z0 + j * CELL);
  const fine = blur(raw, 2), soft = blur(raw, 5), broad = blur(raw, 22);
  const at = (list: Float32Array, i: number, j: number) => list[clamp(Math.round(j), 0, H - 1) * W + clamp(Math.round(i), 0, W - 1)];
  const lake = new Uint8Array(W * H);
  for (const { x, z, long, wide, turn } of LAKES) { const reach = Math.max(long, wide) * 1.25; for (let j = Math.floor(pz(z - reach)); j < pz(z + reach); j++) for (let i = Math.floor(px(x - reach)); i < px(x + reach); i++) if (land.salt(SHEET.x0 + i * CELL, SHEET.z0 + j * CELL) > 0.5) lake[j * W + i] = 1; void turn; }
  // The water behind the dam, as it was: all that is lower than its crest.
  const dam = CANYON.findIndex(([, z]) => z === -5285);
  for (let k = 0; k < dam; k++) { const [ax, az, , ah] = CANYON[k], [bx, bz, , bh] = CANYON[k + 1], n = 60; for (let q = 0; q <= n; q++) { const t = q / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, r = (ah + (bh - ah) * t) * (k || t > 0.15 ? 1 : 0.4 + 4 * t) / CELL; for (let dj = -Math.ceil(r); dj <= r; dj++) for (let di = -Math.ceil(r); di <= r; di++) if (di * di + dj * dj <= r * r) lake[(Math.round(pz(z)) + dj) * W + Math.round(px(x)) + di] = 1; } }
  const shore = away((k) => !lake[k]), land_ = away((k) => !!lake[k]);

  // ---- The paper, its tints, the shade of the relief: light from the north-west, as always on maps
  const base = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = SHEET.x0 + i * CELL, z = SHEET.z0 + j * CELL;
    let r = PAPER[0], g = PAPER[1], b = PAPER[2];
    if (inside(x, z)) {
      const h = soft[k];
      let t = 0; while (t < TINTS.length - 2 && TINTS[t + 1][0] < h) t++;
      const [a, c] = [TINTS[t], TINTS[t + 1]], u = clamp((h - a[0]) / (c[0] - a[0]), 0, 1), dune = land.dune(x, z), wash = land.wash(x, z) * (1 - land.salt(x, z));
      r = a[1] + (c[1] - a[1]) * u; g = a[2] + (c[2] - a[2]) * u; b = a[3] + (c[3] - a[3]) * u;
      r += (247 - r) * dune * 0.55; g += (222 - g) * dune * 0.55; b += (150 - b) * dune * 0.55;
      const green = smoothstep(0.35, 0.8, wash) * 0.5; r += (196 - r) * green; g += (208 - g) * green; b += (150 - b) * green;
      // The high grounds of the west were printed redder.
      const slope = (list: Float32Array, step: number, tall: number) => { const nx = (at(list, i - step, j) - at(list, i + step, j)) * tall / (2 * step * CELL), nz = (at(list, i, j - step) - at(list, i, j + step)) * tall / (2 * step * CELL); return (-0.62 * nx - 0.62 * nz + 0.48) / Math.hypot(nx, 1, nz) / 0.48; };
      const lit = 0.62 * slope(soft, 2, 1.5) + 0.38 * slope(broad, 6, 5), dark = clamp(1 - lit, 0, 1), pale = clamp(lit - 1, 0, 1), grain = 0.9 + 0.2 * next();
      if (lake[k]) {
        const d = shore[k] * CELL; let blue = 0.6 + 0.14 * smoothstep(260, 0, d);
        // Water lines: closer and closer to the shore.
        for (const [n, line] of [11, 26, 45, 69, 99, 136, 182, 240].entries()) blue += (0.62 - n * 0.06) * smoothstep(3.6, 1.2, Math.abs(d + 3 * perlin(x / 60, z / 60, 5) - line));
        blue = clamp(blue * grain, 0, 1.25); r += (156 - r) * Math.min(1, blue) - 60 * Math.max(0, blue - 0.75); g += (200 - g) * Math.min(1, blue) - 40 * Math.max(0, blue - 0.75); b += (204 - b) * Math.min(1, blue) - 20 * Math.max(0, blue - 0.75);
      } else {
        const s = Math.min(0.72, dark * 0.86) * grain; r += (112 - r) * s; g += (80 - g) * s; b += (92 - b) * s;
        const p = pale * 0.6; r += (255 - r) * p; g += (244 - g) * p; b += (214 - b) * p;
      }
    }
    // The fibres of the paper, and a print that did not take everywhere.
    const fibre = 7 * fbm(i / 3.1, j / 2.3, 2, 31) + 9 * fbm(i / 60, j / 60, 3, 32);
    base[k * 4] = clamp(r + fibre, 0, 255); base[k * 4 + 1] = clamp(g + fibre, 0, 255); base[k * 4 + 2] = clamp(b + fibre * 0.9, 0, 255); base[k * 4 + 3] = 255;
  }

  // ---- The inks
  let svg = '';
  const put = (d: string, stroke: string, width: number, more = '') => { svg += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${more.includes('linecap') ? '' : 'stroke-linecap="round"'} stroke-linejoin="round" ${more}/>`; };
  const fill = (d: string, color: string, more = '') => { svg += `<path d="${d}" fill="${color}" ${more}/>`; };
  svg += `<clipPath id="frame"><rect x="${px(FRAME.x0)}" y="${pz(FRAME.z0)}" width="${(FRAME.x1 - FRAME.x0) / CELL}" height="${(FRAME.z1 - FRAME.z0) / CELL}"/></clipPath><g clip-path="url(#frame)">`;
  // Lines of level.
  for (const [step, wide, ink] of [[10, 0.7, 0.42], [50, 1.3, 0.5]] as const) put(levels(soft, step, lake), INK.brown, wide, `opacity="${ink}"`);
  // Hachures: from each level down to the next, thick at the top. The steeper, the blacker.
  const taken = new Map<number, number[]>(), cell = 6;
  let thin = '';
  for (let level = -10; level < 420; level += 11) {
    taken.clear();
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) {
      const k = j * W + i;
      if (lake[k] || !((fine[k] >= level) !== (fine[k + 1] >= level) || (fine[k] >= level) !== (fine[k + W] >= level))) continue;
      const gx = (fine[k + 1] - fine[k - 1]) / (2 * CELL), gz = (fine[k + W] - fine[k - W]) / (2 * CELL), steep = Math.hypot(gx, gz);
      if (steep < 0.34) continue;
      const room = 3.1 - 0.7 * smoothstep(0.5, 1.4, steep), key = Math.floor(j / cell) * 4096 + Math.floor(i / cell);
      let free = true;
      for (let a = -1; a <= 1 && free; a++) for (let b = -1; b <= 1 && free; b++) { const list = taken.get(key + a * 4096 + b); if (list) for (let n = 0; n < list.length; n += 2) if ((list[n] - i) ** 2 + (list[n + 1] - j) ** 2 < room * room) { free = false; break; } }
      if (!free) continue;
      const own = taken.get(key); if (own) own.push(i, j); else taken.set(key, [i, j]);
      let x = i, z = j; const points: P2[] = [[x, z]];
      for (let n = 0; n < 14; n++) { const dx = (at(fine, x + 1, z) - at(fine, x - 1, z)), dz = (at(fine, x, z + 1) - at(fine, x, z - 1)), l = Math.hypot(dx, dz); if (l < 1.2) break; x -= (dx / l) * 1.5; z -= (dz / l) * 1.5; points.push([x, z]); if (at(fine, x, z) < level - 10) break; }
      if (points.length < 2) continue;
      const [a, b] = [points[0], points[points.length - 1]], mid = points[points.length >> 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, half = (0.42 + 0.62 * smoothstep(0.4, 1.7, steep)) * (0.8 + 0.4 * next()), ox = (-(b[1] - a[1]) / l) * half, oz = ((b[0] - a[0]) / l) * half, f = (v: number) => v.toFixed(1);
      thin += `M${f(a[0] - ox)} ${f(a[1] - oz)}L${f(mid[0] - ox * 0.7)} ${f(mid[1] - oz * 0.7)}L${f(b[0])} ${f(b[1])}L${f(mid[0] + ox * 0.7)} ${f(mid[1] + oz * 0.7)}L${f(a[0] + ox)} ${f(a[1] + oz)}Z`;
    }
  }
  fill(thin, '#5e3a29', 'opacity="0.86"');
  // Sand: dots, closer on the slopes that the wind leaves.
  let dots = '';
  for (let n = 0; n < 60000; n++) { const i = next() * W, j = next() * H, x = SHEET.x0 + i * CELL, z = SHEET.z0 + j * CELL, dune = land.dune(x, z); if (dune < 0.15 || lake[Math.floor(j) * W + Math.floor(i)]) continue; const lee = (at(soft, i - 3, j - 3) - at(soft, i + 3, j + 3)) / 6; if (next() < dune * clamp(0.1 + lee * 0.6, 0.03, 0.95)) dots += `M${i.toFixed(1)} ${j.toFixed(1)}h.01`; }
  put(dots, INK.brown, 1.5, 'opacity="0.75"');

  // ---- Water
  put(edges(lake), INK.blue, 2);
  const stream = smooth(RIVER.points.map(([x, z]) => [px(x), pz(z)] as P2), 12), canyon = smooth(CANYON.slice(dam + 1).map(([x, z]) => [px(x) + 2, pz(z)] as P2), 10);
  put(line(canyon), INK.blue, 4.6); put(line(canyon), '#a9cdd0', 2);
  put(line(stream), INK.blue, 13); put(line(stream), '#a9cdd0', 9.6);

  // ---- The town: streets left white in blocks of brick
  town();
  hamlets();
  // ---- The rail, then the roads: the least first
  const lines = new Map(land.roads.lines.map((one) => [one.id, one]));
  const path = (one: Line, a = 0, b = one.count - 1): P2[] => { const out: P2[] = []; for (let k = a; k <= b; k += 2) out.push([px(one.x[k]), pz(one.z[k])]); out.push([px(one.x[b]), pz(one.z[b])]); return out; };
  const rail = lines.get('voie-du-midi');
  if (rail) { const way = path(rail); put(line(way), INK.black, 2.3); let ticks = ''; for (let s = 20; s < rail.long; s += 58) { const { x, z, heading } = rail.at(s), c = Math.cos(heading) * 4.4, q = Math.sin(heading) * 4.4; ticks += `M${(px(x) - c).toFixed(1)} ${(pz(z) + q).toFixed(1)}L${(px(x) + c).toFixed(1)} ${(pz(z) - q).toFixed(1)}`; } put(ticks, INK.black, 1.9); }
  const roads = [...lines.values()].filter(({ kind }) => kind === 'main' || kind === 'road').sort((a, b) => a.rank - b.rank), wet = (p: P2) => !!lake[Math.round(p[1]) * W + Math.round(p[0])] && land_[Math.round(p[1]) * W + Math.round(p[0])] < 1;
  /** Over water there was a ferry, not a road: the sheet is older than the drought. */
  const cut = (way: P2[]): { dry: P2[][]; ferry: P2[][] } => { const dry: P2[][] = [[]], ferry: P2[][] = []; let on = false; for (const p of way) { const now = wet(p); if (now !== on) { on = now; if (on) { ferry.push([p]); } else dry.push([p]); continue; } (on ? ferry[ferry.length - 1] : dry[dry.length - 1]).push(p); } return { dry, ferry }; };
  const sets = roads.map((one) => ({ one, ...cut(path(one)) }));
  const sizes = { main: [9.6, 6.2], road: [7, 4.2] } as Record<string, [number, number]>;
  for (const { one, dry } of sets) for (const way of dry) put(line(way), INK.black, sizes[one.kind][0]);
  // The plate of the red and of the yellow was laid a hair beside.
  svg += '<g transform="translate(0.9 -0.7)">';
  for (const { one, dry } of sets) for (const way of dry) put(line(way), one.kind === 'main' ? INK.red : INK.yellow, sizes[one.kind][1]);
  svg += '</g>';
  for (const { one, ferry } of sets) if (one.kind === 'main') for (const way of ferry) if (way.length > 6) { put(line(way), INK.black, 1.8, 'stroke-dasharray="9 8"'); const [x, y] = way[Math.floor(way.length * 0.62)]; svg += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M-17 1H17L11 9H-10ZM-6 1V-7H7V1M1 -7V-17L12 -10L1 -9" fill="#f4ead0" stroke="${INK.black}" stroke-width="1.8" stroke-linejoin="round"/></g>`; }
  // Bridges and the tunnel.
  for (const { one } of sets) for (const [n, [a, b]] of one.spans.entries()) {
    const kind = one.plan.spans![n].kind, way = path(one, a, b);
    if (kind === 'tunnel') { put(line(way), '#e9c79a', 6.6); put(line(way), INK.black, 6.6, 'stroke-dasharray="3 3.4"'); put(line(way), '#e9c79a', 3.6); }
    else { const [p, q] = [way[0], way[way.length - 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (-(q[1] - p[1]) / l) * 7.6, ny = ((q[0] - p[0]) / l) * 7.6, ux = ((q[0] - p[0]) / l) * 4, uy = ((q[1] - p[1]) / l) * 4; for (const s of kind === 'dam' ? [1] : [1, -1]) put(`M${p[0] + nx * s * 1.7 - ux} ${p[1] + ny * s * 1.7 - uy}L${p[0] + nx * s} ${p[1] + ny * s}L${q[0] + nx * s} ${q[1] + ny * s}L${q[0] + nx * s * 1.7 + ux} ${q[1] + ny * s * 1.7 + uy}`, INK.black, kind === 'dam' ? 6.4 : 2.4); }
  }
  svg += '</g>';
  names();
  margins();
  return { base, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`, wear };

  // ---------------------------------------------------------------------------------------------------------------

  /** Where a layer crosses its levels, as short strokes put end to end. */
  function levels(list: Float32Array, step: number, not: Uint8Array): string {
    let d = '';
    for (let j = 0; j < H - 2; j += 2) for (let i = 0; i < W - 2; i += 2) {
      const k = j * W + i, a = list[k], b = list[k + 2], c = list[k + 2 * W + 2], e = list[k + 2 * W], low = Math.min(a, b, c, e), high = Math.max(a, b, c, e);
      if (not[k] || high - low > 9) continue; // walls have their hachures
      for (let v = Math.ceil(low / step) * step; v < high; v += step) {
        const cross: number[] = [], edge = (p: number, q: number, x0: number, y0: number, x1: number, y1: number) => { if ((p < v) !== (q < v)) { const t = (v - p) / (q - p); cross.push(i + x0 + (x1 - x0) * t, j + y0 + (y1 - y0) * t); } };
        edge(a, b, 0, 0, 2, 0); edge(b, c, 2, 0, 2, 2); edge(c, e, 2, 2, 0, 2); edge(e, a, 0, 2, 0, 0);
        if (cross.length >= 4) d += `M${cross[0].toFixed(1)} ${cross[1].toFixed(1)}L${cross[2].toFixed(1)} ${cross[3].toFixed(1)}`;
      }
    }
    return d;
  }
  function edges(mask: Uint8Array): string {
    let d = '';
    const s = blur(Float32Array.from(mask), 2);
    for (let j = 0; j < H - 2; j += 2) for (let i = 0; i < W - 2; i += 2) { const k = j * W + i, a = s[k], b = s[k + 2], c = s[k + 2 * W + 2], e = s[k + 2 * W], cross: number[] = [], v = 0.5; const edge = (p: number, q: number, x0: number, y0: number, x1: number, y1: number) => { if ((p < v) !== (q < v)) { const t = (v - p) / (q - p); cross.push(i + x0 + (x1 - x0) * t, j + y0 + (y1 - y0) * t); } }; edge(a, b, 0, 0, 2, 0); edge(b, c, 2, 0, 2, 2); edge(c, e, 2, 2, 0, 2); edge(e, a, 0, 2, 0, 0); if (cross.length >= 4) d += `M${cross[0].toFixed(1)} ${cross[1].toFixed(1)}L${cross[2].toFixed(1)} ${cross[3].toFixed(1)}`; }
    return d;
  }

  function town(): void {
    const cx = px(0), cz = pz(0), f = (v: number) => v.toFixed(1), rings = [40, 150, 262, 380, 520, 690, 860, 1030, 1180].map((r) => r / CELL);
    svg += `<circle cx="${cx}" cy="${cz}" r="${1215 / CELL}" fill="#f3e6c8" stroke="${INK.black}" stroke-width="2.6"/><circle cx="${cx}" cy="${cz}" r="${1196 / CELL}" fill="none" stroke="${INK.black}" stroke-width="0.9"/>`;
    for (let n = 1; n < rings.length - 1; n++) {
      const a = rings[n] + 2.1, b = rings[n + 1] - 2.1, count = Math.round((2 * Math.PI * a) / 21 / 8) * 8;
      let d = '', open = '';
      for (let k = 0; k < count; k++) {
        const gap = 1.5 / a, wide = k % (count / 8) === 0 ? 3.6 / a : gap, last = k % (count / 8) === count / 8 - 1 ? 3.6 / a : gap, t0 = (k / count) * 2 * Math.PI + wide - Math.PI / 2, t1 = ((k + 1) / count) * 2 * Math.PI - last - Math.PI / 2, in_ = a + next() * 1.4, out = b - next() * (n > 5 ? 7 : 2), p = (r: number, t: number) => `${f(cx + r * Math.cos(t))} ${f(cz + r * Math.sin(t))}`;
        const block = `M${p(in_, t0)}A${f(in_)} ${f(in_)} 0 0 1 ${p(in_, t1)}L${p(out, t1)}A${f(out)} ${f(out)} 0 0 0 ${p(out, t0)}Z`;
        if (next() < (n > 5 ? 0.45 : 0.1)) open += block; else d += block;
      }
      fill(d, n < 3 ? '#cf7d5b' : '#dd9f77', `stroke="${INK.black}" stroke-width="0.8" stroke-linejoin="round"`);
      fill(open, '#c9cf97', `stroke="${INK.black}" stroke-width="0.6"`);
    }
    // The ring of water and its eight ways out, then the flower.
    let ways = ''; for (let k = 0; k < 8; k++) { const t = (k / 8) * 2 * Math.PI - Math.PI / 2; if (k % 2) ways += `M${f(cx + rings[1] * Math.cos(t))} ${f(cz + rings[1] * Math.sin(t))}L${f(cx + rings[8] * Math.cos(t))} ${f(cz + rings[8] * Math.sin(t))}`; }
    put(ways, INK.blue, 1.7);
    svg += `<circle cx="${cx}" cy="${cz}" r="${f(rings[2])}" fill="none" stroke="${INK.blue}" stroke-width="3"/><circle cx="${cx}" cy="${cz}" r="${f(rings[1] + 8)}" fill="#f3e6c8"/>`;
    for (let k = 0; k < 6; k++) { const t = (k * 60 * Math.PI) / 180 - Math.PI / 2, x = cx + 17 * Math.cos(t), y = cz + 17 * Math.sin(t); svg += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="13.5" ry="9.6" transform="rotate(${k * 60 - 90} ${f(x)} ${f(y)})" fill="#7fb7a2" stroke="${INK.black}" stroke-width="1.6"/>`; }
    svg += `<circle cx="${cx}" cy="${cz}" r="6.5" fill="${INK.red}" stroke="${INK.black}" stroke-width="1.6"/>`;
  }

  /** The two other towns, as blocks of brick: along both edges of the gorge, and on the quay of the lake as it was, with its jetty. */
  function hamlets(): void {
    const f = (v: number) => v.toFixed(1);
    let bricks = '';
    const block = (x: number, y: number, w: number, h: number, turn: number) => { const c = Math.cos(turn), q = Math.sin(turn); bricks += [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b], k) => `${k ? 'L' : 'M'}${f(x + (a * c - b * q) / 2)} ${f(y + (a * q + b * c) / 2)}`).join('') + 'Z'; };
    const [ax, ay, bx, by] = [px(1470), pz(-3862), px(2130), pz(-4004)], along = Math.atan2(by - ay, bx - ax), long = Math.hypot(bx - ax, by - ay), nx = -Math.sin(along), ny = Math.cos(along);
    for (const side of [-1, 1]) for (let s = 6; s < long - 4;) { const w = 8 + next() * 7, away = side * (15 + next() * 2.5); block(ax + Math.cos(along) * (s + w / 2) + nx * away, ay + Math.sin(along) * (s + w / 2) + ny * away, w, 8 + next() * 2.5, along); s += w + 2.4; }
    let shore = Math.round(px(5400)); const mid = Math.round(pz(-2250));
    while (shore > 0 && lake[mid * W + shore]) shore--;
    for (let n = -4; n <= 4; n++) { const y = mid + n * 11; let x = shore + 40; while (lake[y * W + x]) x--; for (const row of n % 3 ? [0, 1] : [0]) block(x - 9 - row * 12.5, y, 9 + next() * 1.6, 7.4 + next() * 1.6, 0); }
    put(`M${shore - 3} ${mid}H${shore + 26}M${shore + 26} ${mid - 8}V${mid + 8}`, INK.black, 5); put(`M${shore - 3} ${mid}H${shore + 26}M${shore + 26} ${mid - 8}V${mid + 8}`, '#f3e6c8', 2.6);
    fill(bricks, '#d58a66', `stroke="${INK.black}" stroke-width="1" stroke-linejoin="round"`);
  }

  /** The large names only. The small ones are drawn over the picture, at the size of the screen (print.ts). */
  function names(): void {
    /** With the paper left around, so that it is read over the hachures. */
    const spread = (words: string, points: readonly (readonly [number, number])[], size: number, wide: number, ink: string, more: Partial<Pen>) => { const d = write(words, { size, along: smooth(points.map(([x, z]) => [px(x), pz(z)] as P2), 8), ...more }); put(d, '#f1e2bd', wide + 5, 'opacity="0.8"'); put(d, ink, wide); };
    // Waters lean; what stands is upright.
    spread('Le Miroir', LARGE[0], 25, 2.9, '#1f5c86', { slant: 0.24, track: 4 });
    spread('Le Lac Blanc', LARGE[1], 26, 2.9, '#1f5c86', { slant: 0.24, track: 2.4 });
    spread('Les Marches', LARGE[2], 23, 2.8, '#6a3f2a', { track: 9, slab: 1.2 });
    spread('La Crête', LARGE[3], 23, 2.8, '#6a3f2a', { track: 17, slab: 1.2 });
    const x = px(BANNER.x), y = pz(BANNER.z), tall = BANNER.tall / 2 / CELL, w = BANNER.half / CELL - tall * 0.8, size = tall * 1.12;
    fill(`M${x - w} ${y - tall}H${x + w}L${x + w + tall * 0.8} ${y}L${x + w} ${y + tall}H${x - w}L${x - w - tall * 0.8} ${y}Z`, '#f5e9cc', `stroke="${INK.black}" stroke-width="2.6"`);
    put(write('La Corolle', { size, x, y: y + size / 2, anchor: 'middle', track: 1.4, slab: 1.35 }), INK.black, 5);
  }

  /** Composed fold by fold: nothing of the heading crosses one, and each part can be read alone. */
  function margins(): void {
    const { x0, x1, z0, z1, band } = FRAME, a = px(x0), b = px(x1), c = pz(z0), d = pz(z1), box = (g: number) => `M${a - g} ${c - g}H${b + g}V${d + g}H${a - g}Z`, wide = band / CELL;
    let grid = ''; for (let k = 1; k < SQUARE.count; k++) { const s = (k * SQUARE.size) / CELL; grid += `M${a + s} ${c}V${d}M${a} ${c + s}H${b}`; }
    put(grid, INK.blue, 1.2, 'opacity="0.5"');
    put(box(1), INK.black, 1.6); put(box(wide), INK.black, 1.4); put(box(wide + 5), INK.black, 4);
    // The scale runs around the frame: 500 m black, 500 m white.
    let ruler = ''; for (let k = 0; k < 24; k += 2) { const s = (k * 500) / CELL, w = 500 / CELL; ruler += `M${a + s} ${c - 3.5}h${w}M${a + s} ${d + 3.5}h${w}M${a - 3.5} ${c + s}v${w}M${b + 3.5} ${c + s}v${w}`; }
    put(ruler, INK.black, 4, 'stroke-linecap="butt"');
    // The band of the old round.
    const top = pz(SHEET.z0) + 13, tall = 15; let gold = '';
    for (let x = a - wide; x < b + wide - 20; x += 24) gold += `M${x + 2} ${top + tall - 2}l10 -${tall - 5}l10 ${tall - 5}`;
    fill(`M${a - wide - 5} ${top}H${b + wide + 5}v${tall}H${a - wide - 5}Z`, '#a83a2c'); put(gold, '#e2ae4c', 3.4);
    const base = c - wide - 15, fold = (n: number) => (n * FOLD.w) / CELL, size = 38, title: Pen = { size, slab: 1.4, track: 0.6 }, right = b + 6, left = right - widthOf('Premier canton', title);
    put(write('Premier canton', { ...title, x: left, y: base }), INK.black, 6.4);
    // The number of the sheet, on its own small plate.
    const mid = (fold(2) + left) / 2, plate = 34; fill(`M${mid - plate} ${base - size - 5}h${plate * 2}v${size + 10}h${-plate * 2}Z`, '#a83a2c'); put(write('42', { size: 31, x: mid, y: base - 3.5, anchor: 'middle', slab: 1.4 }), '#f3e6c8', 6);
    put(write('Édition du lundi', { size: 25, x: fold(1.5), y: base - 6, anchor: 'middle', track: 2 }), INK.black, 3.4);
    put(write('Carte des tournées', { size: 25, x: (a - wide + fold(1)) / 2, y: base - 6, anchor: 'middle', track: 2 }), INK.black, 3.4);
    // A ruler of 2 km, in the last corner.
    const y = d - 26, e = b - 34; put(`M${e - 400} ${y - 8}V${y + 4}H${e}V${y - 8}M${e - 200} ${y - 8}V${y + 4}`, INK.black, 2.6);
  }

  // ---- Twelve years in a glove box
  function wear(out: Uint8Array): void {
    const cols = Array.from({ length: SHEET.cols - 1 }, (_, k) => px(SHEET.x0 + (k + 1) * FOLD.w)), rows = Array.from({ length: SHEET.rows - 1 }, (_, k) => pz(SHEET.z0 + (k + 1) * FOLD.h));
    const ring = [{ x: px(4560), z: pz(-6960), r: 66, gap: 2.3 }, { x: px(4700), z: pz(-6830), r: 65, gap: 5.1 }], tapes = [{ x: cols[cols.length - 1] + 6, z: pz(-3980), w: 106, h: 34, turn: 0.07 }, { x: px(1500), z: rows[1] - 4, w: 34, h: 96, turn: -0.12 }, { x: px(-2900), z: rows[2], w: 32, h: 104, turn: 0.1 }];
    const noise = (i: number, j: number, s: number, seed: number) => fbm(i / s, j / s, 3, seed);
    for (let j = 0; j < H; j++) {
      const row = rows.reduce((m, v) => Math.min(m, Math.abs(j - v - 1.4 * perlin(j / 9, v, 3))), 1e9);
      for (let i = 0; i < W; i++) {
        const k = (j * W + i) * 4, col = cols.reduce((m, v) => Math.min(m, Math.abs(i - v)), 1e9), n = noise(i, j, 9, 41);
        let r = out[k], g = out[k + 1], b = out[k + 2], alpha = 255;
        // Faded by the sun, panel by panel: the outside of the folded map saw more of it.
        const panel = Math.floor(i / (W / SHEET.cols)) + 3 * Math.floor(j / (H / SHEET.rows)), sun = [0.03, 0.05, 0.13, 0.02, 0.09, 0.03, 0.07, 0.03, 0.05, 0.02, 0.06, 0.03][panel] ?? 0;
        r += (238 - r) * sun; g += (222 - g) * sun; b += (186 - b) * sun;
        // A sheet that was folded never lies quite flat: each panel a little hollow, its own way.
        const cw = W / SHEET.cols, ch = H / SHEET.rows, c = SHEET.cols - 1 - Math.floor(i / cw), q = Math.floor(j / ch), u = (i % cw) / cw, v = (j % ch) / ch, da = 0.05 + (0.05 * ((c * 5 + q * 3) % 4)) / 3, db = 0.1 + (0.1 * ((c * 3 + q * 5) % 3)) / 2;
        const deep = 1 - (1 - da * smoothstep(0.16, 0, u)) * (1 - da * smoothstep(0.86, 1, v)), glow = 1 - (1 - db * smoothstep(0.84, 1, u)) * (1 - db * smoothstep(0.13, 0, v));
        r += (60 - r) * deep; g += (34 - g) * deep; b += (16 - b) * deep; r += (255 - r) * glow; g += (246 - g) * glow; b += (214 - b) * glow;
        // The folds: the ink is gone, the paper is bare, broken where two of them meet.
        const fold = Math.min(col, row), worn = smoothstep(7.5, 0.5, fold + 9 * n) * (0.55 + 0.45 * smoothstep(-0.3, 0.3, noise(i, j, 46, 42)));
        r += (246 - r) * worn * 0.9; g += (236 - g) * worn * 0.9; b += (214 - b) * worn * 0.9;
        const line = smoothstep(1.4, 0.2, fold); r -= 46 * line; g -= 50 * line; b -= 50 * line;
        const both = Math.hypot(Math.min(col, 60), Math.min(row, 60)); if (both < 40) { const rub = smoothstep(34, 4, both + 26 * n); r += (247 - r) * rub * 0.8; g += (238 - g) * rub * 0.8; b += (217 - b) * rub * 0.8; if (both + 14 * n < 4.6) alpha = 0; }
        // Hands, damp and years.
        const stain = smoothstep(0.12, 0.42, noise(i, j, 210, 44)) * 0.2; r -= 34 * stain; g -= 52 * stain; b -= 74 * stain;
        const fox = smoothstep(0.52, 0.66, noise(i, j, 7, 45) + 0.35 * noise(i, j, 150, 46)); r -= 22 * fox; g -= 44 * fox; b -= 60 * fox;
        const edge = Math.min(i, j, W - 1 - i, H - 1 - j), ragged = edge + 5 * noise(i, j, 14, 47) + 3 * noise(i, j, 4, 48);
        if (ragged < 2.2) alpha = 0; else if (ragged < 3.4) alpha = 160;
        const brown = smoothstep(46, 0, ragged) * 0.5; r -= 42 * brown; g -= 66 * brown; b -= 86 * brown;
        for (const one of ring) { const dx = i - one.x, dz = j - one.z, d = Math.hypot(dx, dz); if (d > one.r + 9) continue; const t = Math.atan2(dz, dx), open = smoothstep(0.25, 0.9, Math.abs(Math.atan2(Math.sin(t - one.gap), Math.cos(t - one.gap)))), wide = 2.6 + 2.2 * perlin(t * 2.1, one.r, 6), at_ = Math.abs(d - one.r - 1.6 * perlin(t * 1.7, 4, 9)), c = open * (smoothstep(wide, wide * 0.3, at_) * 0.72 + smoothstep(1.2, 0.2, Math.abs(at_ - wide)) * 0.4 + (d < one.r ? 0.13 : 0)); r += (120 - r) * c * 0.8; g += (62 - g) * c * 0.8; b += (26 - b) * c * 0.8; }
        for (const one of tapes) { const dx = i - one.x, dz = j - one.z, c = Math.cos(one.turn), s = Math.sin(one.turn), u = dx * c + dz * s, v = -dx * s + dz * c, jag = 1.8 * Math.abs(((one.w > one.h ? v : u) / 2.6) % 2), hu = one.w / 2 - (one.w > one.h ? jag : 0), hv = one.h / 2 - (one.w > one.h ? 0 : jag); if (Math.abs(u) > hu || Math.abs(v) > hv) { const near = Math.max(Math.abs(u) - hu, Math.abs(v) - hv); if (near < 4 && dx + dz > 0) { const m = 0.86 + 0.035 * near; r *= m; g *= m; b *= m; } continue; } alpha = 255; const shine = 0.05 * perlin(u / 6, v / 50, 8), rim = smoothstep(2.6, 0, Math.min(hu - Math.abs(u), hv - Math.abs(v))); r = r * 0.66 + 226 * (0.34 + shine) - 26 * rim; g = g * 0.66 + 186 * (0.34 + shine) - 34 * rim; b = b * 0.6 + 104 * (0.4 + shine) - 34 * rim; }
        out[k] = clamp(r, 0, 255); out[k + 1] = clamp(g, 0, 255); out[k + 2] = clamp(b, 0, 255); out[k + 3] = alpha;
      }
    }
  }
}

/** What one sees of it folded, in the glove box: one panel, printed on red cloth. */
export function cover(): string {
  const w = FOLD.w / CELL, h = FOLD.h / CELL, f = (v: number) => v.toFixed(1), next = dice(7);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#a83a2c"/>`;
  const put = (d: string, stroke: string, width: number, more = '') => { svg += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`; };
  for (const [y, k] of [[34, 1], [h - 34, -1]] as const) for (const [n, color] of ['#e2ae4c', '#7c241b', '#e2ae4c'].entries()) { let d = `M-20 ${y + n * 16 * k}`; for (let x = -20, up = true; x < w + 40; x += 30, up = !up) d += `L${x + 30} ${y + n * 16 * k + (up ? 20 * k : 0)}`; put(d, color, 8); }
  svg += `<ellipse cx="${w / 2}" cy="${h / 2}" rx="292" ry="188" fill="#f0dfb6" stroke="#33261f" stroke-width="7"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="278" ry="175" fill="none" stroke="#c23f2a" stroke-width="3"/><clipPath id="oval"><ellipse cx="${w / 2}" cy="${h / 2}" rx="276" ry="173"/></clipPath><g clip-path="url(#oval)">`;
  const cx = w / 2, foot = h / 2 + 34;
  svg += `<circle cx="${cx + 128}" cy="${h / 2 - 84}" r="34" fill="#e2ae4c"/><path d="M0 ${foot}L190 ${foot - 34}L240 ${foot - 70}H318L346 ${foot - 22}L${cx + 90} ${foot - 12}L${cx + 130} ${foot - 58}H${cx + 210}L${cx + 236} ${foot - 20}L${w} ${foot}V${h}H0Z" fill="#cf7d5b"/><path d="M0 ${foot + 12}Q${cx} ${foot - 18} ${w} ${foot + 12}V${h}H0Z" fill="#e8bd83"/><path d="M${cx - 12} ${foot}Q${cx + 60} ${foot + 40} ${cx - 30} ${foot + 66}Q${cx - 120} ${foot + 96} ${cx - 60} ${h}H${cx + 80}Q${cx - 20} ${foot + 104} ${cx + 44} ${foot + 74}Q${cx + 130} ${foot + 34} ${cx + 12} ${foot}Z" fill="#5a4136"/>`;
  svg += `<path d="M${cx - 30} ${foot + 6}Q${cx - 12} ${foot - 30} ${cx - 13} ${foot - 84}H${cx + 13}Q${cx + 12} ${foot - 30} ${cx + 30} ${foot + 6}Z" fill="#f3e6c8" stroke="#33261f" stroke-width="5" stroke-linejoin="round"/>`;
  for (const [x, y, r] of [[-66, -86, 46], [66, -86, 46], [0, -112, 56]] as const) svg += `<path d="M${cx} ${foot - 66}Q${cx + x * 0.5} ${foot - 74} ${cx + x} ${foot + y}" fill="none" stroke="#f3e6c8" stroke-width="11"/><path d="M${cx + x - r} ${foot + y - 14}Q${cx + x} ${foot + y - 30} ${cx + x + r} ${foot + y - 14}Q${cx + x + r * 0.5} ${foot + y + 14} ${cx + x} ${foot + y + 16}Q${cx + x - r * 0.5} ${foot + y + 14} ${cx + x - r} ${foot + y - 14}Z" fill="#5fa893" stroke="#33261f" stroke-width="5" stroke-linejoin="round"/>`;
  svg += '</g>';
  const title = (text: string, size: number, y: number, wide: number, ink: string) => put(write(text, { size, x: cx, y, anchor: 'middle', slab: 1.4, track: 1 }), ink, wide);
  svg += `<path d="M${cx - 330} ${h / 2 + 86}H${cx + 330}L${cx + 306} ${h / 2 + 119}L${cx + 330} ${h / 2 + 152}H${cx - 330}L${cx - 306} ${h / 2 + 119}Z" fill="#33261f"/>`;
  title('Premier canton', 35, h / 2 + 137, 6.2, '#f0dfb6');
  put(write('42', { size: 46, x: 62, y: 172, slab: 1.4 }), '#f0dfb6', 8);
  // Rubbed at the corners and along the folds.
  let rub = ''; for (let n = 0; n < 900; n++) { const side = n % 4, t = next(), deep = next() ** 3 * 30, x = side === 0 ? deep : side === 1 ? w - deep : t * w, y = side === 2 ? deep : side === 3 ? h - deep : t * h; rub += `M${f(x)} ${f(y)}l${f(8 * next() - 4)} ${f(8 * next() - 4)}`; }
  put(rub, '#dfa98a', 2.6, 'opacity="0.6"');
  return `${svg}</svg>`;
}

/** What the map is laid on: the bonnet of the truck, out of focus, in the shade of whoever leans over it. RGB. */
export const TABLE = { w: 960, h: 600 } as const;
export function bonnet(): Uint8Array {
  const { w, h } = TABLE, out = new Uint8Array(w * h * 3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w) * 2 - 1, y = j / h, wide = 0.94 + 0.16 * y, u = x / wide;
    // The rib in the middle, the two swells beside it, and the fall towards the wings.
    const rib = smoothstep(0.052, 0.036, Math.abs(u)), swell = Math.cos(Math.min(1, Math.abs(Math.abs(u) - 0.5) / 0.5) * Math.PI * 0.5) ** 0.8, groove = smoothstep(0.012, 0.002, Math.abs(Math.abs(u) - 0.058)) + smoothstep(0.014, 0.003, Math.abs(Math.abs(u) - 0.985)), wing = smoothstep(0.985, 1.03, Math.abs(u));
    // The sky, a band of it, bent by the metal.
    const sky = smoothstep(0.2, 0, Math.abs(y - 0.12 - 0.1 * (1 - swell))) * 0.55 + smoothstep(0.5, 0, y) * 0.22, light = 0.5 + 0.34 * swell + 0.24 * rib - 0.34 * groove - 0.16 * wing;
    const flake = fbm(i / 105 + 0.37 * j / 105, j / 96, 5, 61), edge = 0.3 * smoothstep(0.7, 1, Math.abs(u)) + 0.16 * smoothstep(0.7, 1, y) - 0.2, rust = smoothstep(0.34, 0.5, flake + edge), bare = smoothstep(0.26, 0.34, flake + edge) * (1 - rust), dust = 0.3 + 0.3 * fbm(i / 120, j / 80, 3, 62), sweep = 0.05 * fbm(i / 150, j / 3.4, 2, 63);
    let r = 60 * light + 96 * sky, g = 92 * light + 104 * sky, b = 106 * light + 104 * sky;
    r += (150 * light - r) * bare * 0.6; g += (138 * light - g) * bare * 0.6; b += (118 * light - b) * bare * 0.6;
    const speck = 1 + 0.5 * fbm(i / 5, j / 5, 2, 64); r += (104 * light * speck - r) * rust; g += (56 * light * speck - g) * rust; b += (34 * light * speck - b) * rust;
    r += (170 * light - r) * dust * 0.3; g += (128 * light - g) * dust * 0.3; b += (88 * light - b) * dust * 0.3;
    const dim = (1.12 - 0.5 * Math.hypot(x * 0.8, (y - 0.45) * 1.5)) * (1 + sweep), k = (j * w + i) * 3;
    out[k] = clamp(r * dim, 0, 255); out[k + 1] = clamp(g * dim, 0, 255); out[k + 2] = clamp(b * dim, 0, 255);
  }
  return out;
}
