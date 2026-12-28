// The painted surfaces of the towns: public/textures/architecture/<layer>.webp, read by src/architecture/skins.ts.
//   node tools/build-skins.mjs [layer…]        all of them without a name. SHEET=<file.jpg>: a picture of every channel, to look at.
// Each layer is a tile that repeats. Shapes that people made (flagstones, bricks, planks, cloth) are drawn here; the crust of
// the plaster, the stone, the cliffs and the earth start from four scans of Poly Haven (CC0), whose grain is then removed by
// a filter that leaves strokes of a brush. One grey picture per layer, seven squares one above the other:
//   value, hue, height, mask | normal x, normal y, curvature
// value and hue: 0.5 = the colour given by the model. curvature: 0.5 = flat, more on a worn edge, less in a crack.
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const N = 1024, M = N - 1, OUT = 'public/textures/architecture', SCANS = process.env.SCANS ?? 'bench-results/materials/scans';
const field = (v = 0) => new Float32Array(N * N).fill(v);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => { let h = Math.imul(x + 1013, 374761393) + Math.imul(y + 7919, 668265263) + Math.imul(s + 1, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const random = (seed) => { let k = 0; return () => hash(k++, 17, seed); };
const each = (f) => { const out = field(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[y * N + x] = f(x, y, y * N + x); return out; };

/** Soft noise which repeats, about 0..1. `cells`: per side, whole numbers. */
function noise(cx, cy, octaves, seed, keep = 0.5) {
  const out = field();
  let share = 1, sum = 0;
  for (let o = 0; o < octaves; o++, cx *= 2, cy *= 2, share *= keep) {
    sum += share;
    const grad = (i, j) => { const a = hash(((i % cx) + cx) % cx, ((j % cy) + cy) % cy, seed + o * 31) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; };
    const table = Array.from({ length: cx * cy }, (_, k) => grad(k % cx, Math.floor(k / cx)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x / N) * cx, v = (y / N) * cy, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * a * (a * (a * 6 - 15) + 10), q = b * b * b * (b * (b * 6 - 15) + 10);
      const at = (m, n) => { const [gx, gy] = table[((j + n) % cy) * cx + ((i + m) % cx)]; return gx * (a - m) + gy * (b - n); };
      out[y * N + x] += share * mix(mix(at(0, 0), at(1, 0), p), mix(at(0, 1), at(1, 1), p), q);
    }
  }
  for (let k = 0; k < out.length; k++) out[k] = 0.5 + (out[k] / sum) * 0.85;
  return out;
}
/** Reads a field anywhere, blended. */
const read = (f, x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, x0 = i & M, x1 = (i + 1) & M, y0 = (j & M) * N, y1 = ((j + 1) & M) * N; return mix(mix(f[y0 + x0], f[y0 + x1], a), mix(f[y1 + x0], f[y1 + x1], a), b); };
const warp = (f, ax, ay, size) => each((x, y, k) => read(f, x + (ax[k] - 0.5) * size, y + (ay[k] - 0.5) * size));
function blur(f, r) {
  let from = Float32Array.from(f), to = field();
  for (let turn = 0; turn < 3; turn++) for (const [step, line] of [[1, N], [N, 1]]) {
    for (let l = 0; l < N; l++) {
      const base = l * line, wide = 2 * r + 1;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += from[base + (i & M) * step];
      for (let i = 0; i < N; i++) { to[base + i * step] = sum / wide; sum += from[base + ((i + r + 1) & M) * step] - from[base + ((i - r) & M) * step]; }
    }
    [from, to] = [to, from];
  }
  return from;
}
/** Every level taken as often as any other: a threshold is then a share of the surface. */
function level(f) {
  const order = Uint32Array.from(f, (_, k) => k).sort((a, b) => f[a] - f[b]), out = field();
  order.forEach((k, i) => { out[k] = i / (N * N); });
  return out;
}
const range = (f, low = 0.005, high = 0.995) => { const sorted = Float32Array.from(f).sort(), a = sorted[Math.floor(low * sorted.length)], b = sorted[Math.floor(high * (sorted.length - 1))]; return f.map((v) => clamp((v - a) / (b - a || 1))); };
/** Around 0.5, with a given spread. */
const about = (f, spread) => { let mean = 0, square = 0; for (const v of f) mean += v; mean /= f.length; for (const v of f) square += (v - mean) ** 2; const k = spread / (Math.sqrt(square / f.length) || 1); return f.map((v) => clamp(0.5 + (v - mean) * k)); };
const join = (f, g, how) => f.map((v, k) => how(v, g[k], k));

/** A brush: every point takes the calmest of eight sectors around it, long along the strokes. Grain goes, borders stay. */
function brush(fields, radius, guide = fields[0]) {
  const soft = blur(guide, 2), xx = field(), xy = field(), yy = field();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, gx = soft[y * N + ((x + 1) & M)] - soft[y * N + ((x - 1) & M)], gy = soft[((y + 1) & M) * N + x] - soft[((y - 1) & M) * N + x]; xx[k] = gx * gx; xy[k] = gx * gy; yy[k] = gy * gy; }
  const [a, b, c] = [xx, xy, yy].map((f) => blur(f, 5)), out = fields.map(() => field()), disc = [];
  for (let j = -radius; j <= radius; j += 1) for (let i = -radius; i <= radius; i += 1) { const r = Math.hypot(i, j); if (r && r <= radius) disc.push([i / radius, j / radius, Math.floor(((Math.atan2(j, i) / Math.PI + 1) * 4 + 0.5) % 8), Math.exp((-r * r) / (radius * radius) * 1.6)]); }
  const w = new Float64Array(8), m = new Float64Array(8), q = new Float64Array(8), sums = fields.map(() => new Float64Array(8));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, turn = 0.5 * Math.atan2(2 * b[k], a[k] - c[k]) + Math.PI / 2, d = Math.hypot(a[k] - c[k], 2 * b[k]) / (a[k] + c[k] + 1e-9), long = radius * (1 + 0.8 * d), thin = radius / (1 + 0.9 * d), cos = Math.cos(turn), sin = Math.sin(turn);
    w.fill(0); m.fill(0); q.fill(0); for (const s of sums) s.fill(0);
    for (const [u, v, s, g] of disc) {
      const i = Math.round(u * long * cos - v * thin * sin), j = Math.round(u * long * sin + v * thin * cos), o = ((y + j) & M) * N + ((x + i) & M), t = guide[o];
      w[s] += g; m[s] += g * t; q[s] += g * t * t;
      for (let f = 0; f < fields.length; f++) sums[f][s] += g * fields[f][o];
    }
    let all = 0;
    for (let s = 0; s < 8; s++) { const mean = m[s] / w[s], spread = Math.max(0, q[s] / w[s] - mean * mean), share = 1 / (1 + (spread * 9000) ** 3); w[s] = share / w[s]; all += share; }
    for (let f = 0; f < fields.length; f++) { let sum = 0; for (let s = 0; s < 8; s++) sum += sums[f][s] * w[s]; out[f][k] = all > 1e-9 ? sum / all : fields[f][k]; }
  }
  return out;
}

/** Strokes of a flat tool, one over the other: each lays its own tone and leaves a small ridge where it stops. */
function dabs(height, value, hue, { count, long, wide, turn, tone = 0.1, tint = 0.1, lift = 0.2, cover = 0.7, seed }) {
  const r = random(seed);
  for (let n = 0; n < count; n++) {
    const cx = r() * N, cy = r() * N, a = turn(r, cx, cy), cos = Math.cos(a), sin = Math.sin(a), l = (long * (0.6 + 0.8 * r())) / 2, w = (wide * (0.6 + 0.8 * r())) / 2, reach = Math.ceil(Math.hypot(l, w) * 1.1), v = (r() - 0.5) * 2 * tone, h = (r() - 0.5) * 2 * tint, up = lift * (0.4 + r()), lean = (r() - 0.5) * lift, phase = r() * 100, bend = (r() - 0.5) * 0.5, here = cover * (0.5 + 0.5 * r());
    const middle = read(height, cx, cy);
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const p = (i * cos + j * sin) / l, t = (-i * sin + j * cos) / w + bend * p * p, ragged = 0.1 * Math.sin(p * 7 + phase) + 0.06 * Math.sin(t * 17 + phase * 3) + 0.05 * Math.sin(p * 23 + t * 5 + phase), edge = 1 + ragged - Math.max(Math.abs(p) ** 2.6 + Math.abs(t) ** 2.6, Math.abs(t));
      if (edge <= 0) continue;
      const k = ((Math.round(cy) + j) & M) * N + ((Math.round(cx) + i) & M), in_ = smooth(0, 0.14, edge) * here;
      height[k] = mix(height[k], middle + lean * p + up * (0.35 * smooth(0.45, 0, edge) * (t > 0 ? 1 : 0.25)), in_ * 0.8);
      value[k] = mix(value[k], 0.5 + v + 0.16 * tone * Math.sin(t * 4 + phase), in_);
      hue[k] = mix(hue[k], 0.5 + h, in_);
    }
  }
}

/** Points spread evenly on the tile, and for each place the two nearest: a floor of flagstones. `flat`: how much longer than wide. */
function cells(count, relax, seed, flat = 1, round = 9) {
  const r = random(seed), points = [];
  const side = Math.sqrt(count);
  for (let j = 0; j < Math.round(side * Math.sqrt(flat)); j++) for (let i = 0; i < Math.round(side / Math.sqrt(flat)); i++) points.push([((i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.9) / Math.round(side / Math.sqrt(flat))) * N, ((j + 0.5 + (r() - 0.5) * 0.9) / Math.round(side * Math.sqrt(flat))) * N]);
  const wrap = (d) => d - N * Math.round(d / N);
  for (let turn = 0; turn < relax; turn++) {
    const sum = points.map(() => [0, 0, 0]);
    for (let y = 0; y < N; y += 8) for (let x = 0; x < N; x += 8) { let best = 1e9, own = 0; points.forEach(([px, py], n) => { const dx = wrap(x - px), dy = wrap(y - py) * flat, d = dx * dx + dy * dy; if (d < best) [best, own] = [d, n]; }); const s = sum[own], [px, py] = points[own]; s[0] += wrap(x - px); s[1] += wrap(y - py); s[2]++; }
    points.forEach((p, n) => { const [a, b, c] = sum[n]; if (c) { p[0] += (a / c) * 0.6; p[1] += (b / c) * 0.6; } });
  }
  return { points, wrap, /** Which stone, and px to its nearest side; corners are rounded. */ at(x, y) {
    let best = 1e9, own = 0;
    for (let n = 0; n < points.length; n++) { const dx = wrap(x - points[n][0]), dy = wrap(y - points[n][1]) * flat, d = dx * dx + dy * dy; if (d < best) [best, own] = [d, n]; }
    const [ox, oy] = points[own], ax = wrap(x - ox), ay = wrap(y - oy) * flat;
    let soft = 0;
    for (let n = 0; n < points.length; n++) {
      if (n === own) continue;
      const bx = wrap(points[n][0] - ox), by = wrap(points[n][1] - oy) * flat, l = Math.hypot(bx, by);
      if (l > N * 0.55) continue;
      const d = l / 2 - (ax * bx + ay * by) / l;
      if (d < 90) soft += Math.exp(-d / round);
    }
    return [own, -round * Math.log(soft + 1e-5)];
  } };
}

/** A scan, its large bumps taken away: they would show how often it repeats. */
async function scan(name, flatten = 90) {
  const file = async (path, grey) => { const { data, info } = await sharp(path).resize(N, N).toColourspace(grey ? 'grey16' : 'srgb').raw({ depth: grey ? 'ushort' : 'uchar' }).toBuffer({ resolveWithObject: true }); return { data: grey ? new Uint16Array(data.buffer, data.byteOffset, data.length / 2) : data, step: info.channels }; };
  const base = `${SCANS}/${name}`;
  if (!existsSync(`${base}/disp.png`)) {
    await mkdir(base, { recursive: true });
    const list = await (await fetch(`https://api.polyhaven.com/files/${name}`)).json();
    for (const [to, url] of [['diff.jpg', list.Diffuse['1k'].jpg.url], ['disp.png', list.Displacement['1k'].png.url]]) await writeFile(`${base}/${to}`, Buffer.from(await (await fetch(url)).arrayBuffer()));
  }
  const color = await file(`${base}/diff.jpg`), deep = await file(`${base}/disp.png`, true);
  const height = each((x, y, k) => deep.data[k * deep.step] / 65535), light = each((x, y, k) => (0.3 * color.data[k * color.step] + 0.59 * color.data[k * color.step + 1] + 0.11 * color.data[k * color.step + 2]) / 255), warm = each((x, y, k) => (color.data[k * color.step] - color.data[k * color.step + 2]) / (color.data[k * color.step] + color.data[k * color.step + 2] + 1));
  const lower = (f) => join(f, blur(f, flatten), (a, b) => a - b * 0.85);
  return { height: range(lower(height)), light: range(lower(light)), warm: range(lower(warm)) };
}

/** Finishes a layer. `deep`: px, from the bottom to the top of the height. */
function skin({ value, hue, height, mask = field(0.5), deep, around = 7, bend = 1, normal }) {
  const nx = field(), ny = field();
  if (normal) [nx.set(normal[0]), ny.set(normal[1])];
  else for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // Sobel, so that a slope does not look like stairs.
    const h = (i, j) => height[((y + j) & M) * N + ((x + i) & M)], k = y * N + x;
    const gx = ((h(1, -1) + 2 * h(1, 0) + h(1, 1) - h(-1, -1) - 2 * h(-1, 0) - h(-1, 1)) / 8) * deep, gy = ((h(-1, 1) + 2 * h(0, 1) + h(1, 1) - h(-1, -1) - 2 * h(0, -1) - h(1, -1)) / 8) * deep, l = Math.hypot(gx, gy, 1);
    nx[k] = 0.5 - (gx / l) * 0.5; ny[k] = 0.5 + (gy / l) * 0.5; // y of the picture goes down, v goes up
  }
  const wide = blur(height, around), tight = blur(height, 2), curve = join(tight, wide, (a, b) => clamp(0.5 + (a - b) * deep * 0.035 * bend));
  return [value, hue, height, mask, nx, ny, curve];
}

const LAYERS = {
  /** What falls off: not a surface but where a coat of paint is thin. height: how long it holds, evenly spread; normal: which way it does. */
  coat() {
    const ragged = (cx, cy, seed, chip) => {
      const base = warp(noise(cx, cy, 5, seed, 0.52), noise(8, 8, 3, seed + 5), noise(8, 8, 3, seed + 6), 90), pieces = cells(chip, 1, seed + 9, 1.2), bits = field();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [own] = pieces.at(x + 9 * Math.sin(y * 0.07), y + 9 * Math.sin(x * 0.06)), [px, py] = pieces.points[own]; bits[y * N + x] = read(base, px, py); }
      return join(base, blur(bits, 1), (a, b) => a * 0.62 + b * 0.38);
    };
    const holds = level(ragged(4, 3, 11, 900)), older = level(ragged(5, 4, 47, 600)), small = level(join(ragged(26, 26, 71, 2600), noise(6, 6, 2, 73), (a, b) => a + 0.55 * b));
    const soft = blur(holds, 2), nx = field(), ny = field();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, gx = soft[y * N + ((x + 2) & M)] - soft[y * N + ((x - 2) & M)], gy = soft[((y + 2) & M) * N + x] - soft[((y - 2) & M) * N + x], l = Math.hypot(gx, gy) + 0.004; nx[k] = 0.5 - (gx / l) * 0.5; ny[k] = 0.5 + (gy / l) * 0.5; }
    const plates = cells(20, 0, 23, 1, 1), wx = noise(7, 7, 4, 31), wy = noise(7, 7, 4, 32), fade = noise(4, 4, 3, 33), cracks = field();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, [, d] = plates.at(x + (wx[k] - 0.5) * 150, y + (wy[k] - 0.5) * 150); cracks[k] = 1 - (1 - smooth(0.6, 3, d)) * smooth(0.4, 0.55, fade[k]); }
    return [older, cracks, holds, small, nx, ny, field(0.5)];
  },
  /** Lime laid by hand: crusts and strokes of the trowel. */
  async plaster() {
    const { height, light, warm } = await scan('sandstone_cracks', 60), [h, v, w] = brush([height, light, warm], 7), lumps = noise(9, 9, 3, 5), rise = join(blur(h, 3), lumps, (a, b) => a * 0.3 + b * 0.7), value = about(v, 0.07), hue = about(w, 0.09);
    dabs(rise, value, hue, { count: 520, long: 150, wide: 58, turn: (r) => -0.5 + (r() - 0.5) * 2.2, tone: 0.1, tint: 0.16, lift: 0.13, cover: 0.72, seed: 3 });
    const soft = brush([rise, value, hue], 5);
    return skin({ value: about(soft[1], 0.075), hue: about(soft[2], 0.11), height: range(soft[0]), deep: 40, around: 9, mask: level(v) });
  },
  /** Flat bricks of adobe, laid by hand. Eight courses. */
  brick() {
    const rows = 8, many = 4, high = N / rows, r = random(9), height = field(), value = field(), hue = field(), mask = field(), wx = noise(12, 12, 3, 2), wy = noise(12, 12, 3, 4), pits = noise(28, 28, 4, 6), tilt = Array.from({ length: 64 }, () => [r(), r(), r(), r(), r()]);
    const cuts = Array.from({ length: rows }, (_, j) => Array.from({ length: many }, (_, i) => ((i + (j % 2) * 0.5 + (r() - 0.5) * 0.24) / many) * N));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, px = x + (wx[k] - 0.5) * 26, py = (y + (wy[k] - 0.5) * 22 + N) % N, j = Math.floor(py / high) % rows, line = cuts[j];
      let i = 0, left = 0, wide = 0;
      for (let c = 0; c < many; c++) { const a = line[c], b = line[(c + 1) % many] + (c === many - 1 ? N : 0), d = ((px - a) % N + N) % N; if (d < b - a) { i = c; left = d; wide = b - a; } }
      const [lean, lift, tone, tint, own] = tilt[j * many + i], dx = Math.min(left, wide - left) - 6 - 4 * own, dy = Math.min(py % high, high - (py % high)) - 6 - 3 * lean, round = 20, ax = Math.max(0, round - dx), ay = Math.max(0, round - dy), inside = round - Math.hypot(ax, ay) + (pits[k] - 0.5) * 11, body = smooth(-2, 15, inside);
      height[k] = body * (0.72 + 0.2 * lift + 0.12 * (lean - 0.5) * ((left / wide) - 0.5) + 0.32 * (pits[k] - 0.5)) + (1 - body) * (0.14 + 0.22 * (pits[k] - 0.5));
      value[k] = mix(0.6, 0.5 + (tone - 0.5) * 0.24 + (pits[k] - 0.5) * 0.16, body);
      hue[k] = mix(0.42, 0.5 + (tint - 0.5) * 0.6, body);
      mask[k] = body;
    }
    const soft = brush([height, value, hue], 4);
    dabs(field(), soft[1], soft[2], { count: 700, long: 60, wide: 26, turn: (q) => (q() - 0.5) * 1.2, tone: 0.08, tint: 0.15, lift: 0, cover: 0.35, seed: 8 });
    return skin({ value: soft[1], hue: soft[2], height: range(soft[0]), mask, deep: 30, around: 10 });
  },
  /** The side of a cut block, or a worn curb. */
  async stone() {
    const { height, light, warm } = await scan('rock_face_03', 50), pits = noise(40, 40, 3, 15), [h, v, w] = brush([height, light, warm], 6), lumps = noise(7, 7, 4, 17), rise = join(join(blur(h, 2), lumps, (a, b) => a * 0.4 + b * 0.6), pits, (a, b) => a - 0.22 * smooth(0.68, 0.76, b)), value = about(v, 0.08), hue = about(w, 0.11);
    dabs(rise, value, hue, { count: 420, long: 150, wide: 66, turn: (r) => 0.4 + (r() - 0.5) * 2.4, tone: 0.12, tint: 0.18, lift: 0.12, cover: 0.62, seed: 13 });
    const soft = brush([rise, value, hue], 5), spots = level(pits);
    return skin({ value: join(about(soft[1], 0.085), spots, (a, b) => a - 0.08 * smooth(0.94, 0.985, b)), hue: about(soft[2], 0.11), height: range(soft[0]), deep: 32, around: 8, mask: spots });
  },
  /** Flagstones of every shape, set by eye. */
  async flags() { return floor(cells(44, 1, 5, 1.5, 4), 21); },
  /** Long slabs in rows: decks of bridges, quays, forecourts. */
  async setts() {
    const r = random(77), rows = [];
    for (let y = 0; y < N - 60;) { const high = Math.min(N - y, 92 + r() * 66), tall = N - y - high < 70 ? N - y : high, stones = []; const shift = r() * N; let x = 0; while (x < N) { let wide = 120 + r() * 190; if (N - x - wide < 110) wide = N - x; stones.push([(x + shift) % N, wide]); x += wide; } rows.push({ y, tall, stones }); y += tall; }
    let count = 0; for (const row of rows) for (const stone of row.stones) stone.push(count++);
    return floor({ at(x, y) {
      y = ((y % N) + N) % N;
      const row = rows.find((one) => y < one.y + one.tall) ?? rows[0];
      for (const [from, wide, own] of row.stones) { const d = (((x - from) % N) + N) % N; if (d < wide) { const dx = Math.min(d, wide - d), dy = Math.min(y - row.y, row.y + row.tall - y), e = 7; return [own, -e * Math.log(Math.exp(-dx / e) + Math.exp(-dy / e) + 1e-6)]; } }
      return [0, 0];
    } }, 33);
  },
  /** Along v. A board is a piece of the model: here only its grain and its knots. */
  wood() {
    const bend = noise(3, 1, 3, 41), slow = noise(2, 2, 2, 42), fibre = noise(96, 3, 3, 43, 0.6), thin = noise(200, 6, 2, 44), r = random(45), knots = Array.from({ length: 5 }, (_, n) => [((n * 0.37 + 0.15 + r() * 0.2) % 1) * N, ((n * 0.21 + 0.1 + r() * 0.08) % 1) * N, 13 + r() * 15]), wrap = (d) => d - N * Math.round(d / N);
    const splits = Array.from({ length: 15 }, () => [r() * N, r() * N, 90 + r() * 230, 2 + r() * 3.4]), height = field(), value = field(), hue = field(), mask = field();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x;
      let u = x + (bend[k] - 0.5) * 130, knot = 0, ring = 0;
      for (const [kx, ky, size] of knots) { const dx = wrap(x - kx), dy = wrap(y - ky) * 0.42, d = Math.hypot(dx, dy) / size; if (d > 9) continue; u += dx * -2.4 * Math.exp(-d * 0.62) * (1 - Math.exp(-d * d)); const k0 = Math.exp(-((d * 0.85) ** 4)); if (k0 > knot) { knot = k0; ring = d; } }
      const wave = u * (12 / N) * 2 * Math.PI + 1.5 * Math.sin((u * 5 * 2 * Math.PI) / N + 1) + 0.9 * Math.sin((u * 7 * 2 * Math.PI) / N), year = 0.5 + 0.5 * Math.sin(wave + 3 * (slow[k] - 0.5) * 6), late = year ** 2.2, line = mix(late, 0.5 + 0.5 * Math.sin(ring * 9), knot);
      let split = 0;
      for (const [sx, sy, long, wide] of splits) { const t = wrap(y - sy) / long; if (Math.abs(t) < 1) split = Math.max(split, smooth(wide * (1 - t * t), 0, Math.abs(wrap(u - sx - 6 * Math.sin(y * 0.02 + sx))))); }
      height[k] = 0.62 - 0.26 * line + 0.42 * (fibre[k] - 0.5) + 0.2 * (thin[k] - 0.5) - 0.55 * split - 0.12 * knot;
      value[k] = 0.58 - 0.17 * line + 0.3 * (fibre[k] - 0.5) + 0.12 * (thin[k] - 0.5) - 0.3 * split - 0.16 * knot + 0.3 * (slow[k] - 0.5);
      hue[k] = 0.46 + 0.16 * line + 0.3 * (slow[k] - 0.5) + 0.12 * knot;
      mask[k] = split;
    }
    const soft = brush([height, value, hue], 3);
    return skin({ value: about(soft[1], 0.115), hue: soft[2], height: range(soft[0]), mask, deep: 26, around: 6 });
  },
  /** Thick paint on cast iron. */
  metal() {
    const height = join(noise(14, 14, 3, 51), noise(60, 60, 2, 52), (a, b) => 0.5 + (a - 0.5) * 0.7 + (b - 0.5) * 0.08), value = noise(5, 5, 3, 53).map((v) => 0.5 + (v - 0.5) * 0.35), hue = noise(4, 4, 3, 54), r = random(55);
    dabs(height, value, hue, { count: 420, long: 190, wide: 44, turn: (q) => Math.PI / 2 + (q() - 0.5) * 0.7, tone: 0.09, tint: 0.16, lift: 0.07, cover: 0.42, seed: 56 });
    for (let n = 0; n < 16; n++) { const cx = r() * N, cy = r() * N, size = 16 + r() * 34, deep = 0.06 + 0.12 * r(); for (let j = -60; j <= 60; j++) for (let i = -60; i <= 60; i++) { const d = Math.hypot(i, j * 0.8) / size; if (d < 1.2) height[((Math.round(cy) + j) & M) * N + ((Math.round(cx) + i) & M)] -= deep * (1 - smooth(0.2, 1.2, d)); } }
    const soft = brush([height, value, hue], 4);
    return skin({ value: about(soft[1], 0.06), hue: about(soft[2], 0.12), height: range(soft[0]), deep: 16, around: 10, mask: level(noise(30, 30, 4, 57)) });
  },
  /** Heavy threads, over and under. */
  cloth() {
    const count = 40, step = N / count, wx = noise(10, 10, 3, 61), wy = noise(10, 10, 3, 62), slub = noise(count, 6, 2, 63), across = noise(6, count, 2, 64), height = field(), value = field(), hue = field(), mask = field();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, u = (x + (wx[k] - 0.5) * 18) / step, v = (y + (wy[k] - 0.5) * 18) / step, i = Math.floor(u), j = Math.floor(v), a = u - i - 0.5, b = v - j - 0.5, over = (i + j) & 1;
      const warpT = Math.sqrt(Math.max(0, 1 - (a / (0.4 + 0.24 * slub[k])) ** 2)) * (over ? 1 : 0.62) * Math.cos(b * (over ? 1.5 : 2.6)), weft = Math.sqrt(Math.max(0, 1 - (b / (0.4 + 0.24 * across[k])) ** 2)) * (over ? 0.62 : 1) * Math.cos(a * (over ? 2.6 : 1.5));
      height[k] = Math.max(warpT, weft); mask[k] = warpT > weft ? 1 : 0;
      value[k] = 0.4 + 0.16 * height[k] + 0.13 * (hash((i % count + count) % count, 3, 65) - 0.5) * (warpT > weft ? 1 : 0) + 0.13 * (hash((j % count + count) % count, 4, 66) - 0.5) * (warpT > weft ? 0 : 1);
      hue[k] = 0.5 + 0.3 * (hash((warpT > weft ? i : j) & 63, 5, 67) - 0.5);
    }
    return skin({ value: about(value, 0.09), hue, height, mask, deep: 9, around: 9 });
  },
  /** Beds of rock, broken into blocks. Up is up. */
  async rock() {
    const { height, light, warm } = await scan('cliff_side', 120), face = await scan('rock_face_03', 60), [h, v, w] = brush([height, light, warm], 9), [f] = brush([face.height], 6), bed = noise(1, 14, 3, 81), wide = noise(3, 5, 3, 82), rise = field(), value = about(v, 0.085), hue = about(w, 0.12);
    for (let k = 0; k < rise.length; k++) { const layer = read(bed, k & M, Math.floor(k / N) + (wide[k] - 0.5) * 60); rise[k] = h[k] * 0.72 + (f[k] - 0.5) * 0.22 + (layer - 0.5) * 0.7; value[k] += (layer - 0.5) * 0.3; hue[k] += (wide[k] - 0.5) * 0.25; }
    dabs(rise, value, hue, { count: 420, long: 130, wide: 42, turn: (r) => (r() - 0.5) * 0.9, tone: 0.1, tint: 0.16, lift: 0.1, cover: 0.42, seed: 83 });
    const soft = brush([rise, value, hue], 4);
    return skin({ value: about(soft[1], 0.095), hue: about(soft[2], 0.14), height: range(soft[0]), deep: 60, around: 12, mask: range(f) });
  },
  /** Trodden earth with its stones. */
  async earth() {
    const { height, light, warm } = await scan('dry_ground_rocks', 60), [h, v, w] = brush([height, light, warm], 5), lumps = noise(8, 8, 4, 91), rise = join(h, lumps, (a, b) => a * 0.4 + b * 0.45), value = about(v, 0.06), hue = about(w, 0.1), mask = field();
    dabs(rise, value, hue, { count: 420, long: 130, wide: 62, turn: (r) => r() * 3.2, tone: 0.08, tint: 0.16, lift: 0.1, cover: 0.5, seed: 93 });
    const r = random(94);
    for (let n = 0; n < 330; n++) {
      const cx = r() * N, cy = r() * N, size = 3.5 + 15 * r() ** 4, turn = r() * 3.2, flat = 0.6 + 0.35 * r(), tone = 0.52 + 0.28 * r(), tint = 0.3 + 0.4 * r(), sides = r() * 6, reach = Math.ceil(size * 1.5);
      for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) { const x = (i * Math.cos(turn) + j * Math.sin(turn)) / size, y = (-i * Math.sin(turn) + j * Math.cos(turn)) / (size * flat), d = Math.hypot(x, y) * (1 + 0.1 * Math.cos(Math.atan2(y, x) * 5 + sides)); if (d > 1) continue; const k = ((Math.round(cy) + j) & M) * N + ((Math.round(cx) + i) & M); rise[k] += (0.1 + size * 0.017) * Math.sqrt(1 - d ** 3); value[k] = tone; hue[k] = tint; mask[k] = 1; }
    }
    return skin({ value, hue, height: range(rise), deep: 30, around: 7, mask });
  },
  /** What the wind lays down: ripples, and a few grains. */
  sand() {
    const bend = noise(3, 3, 3, 101), gaps = noise(5, 5, 3, 102), grain = noise(150, 150, 2, 103), lumps = noise(6, 6, 3, 104), value = field(), hue = field(), rise = each((x, y, k) => { const t = ((y / N) * 11 + (bend[k] - 0.5) * 3.4) % 1, u = t < 0 ? t + 1 : t, wave = u < 0.7 ? smooth(0, 0.7, u) : 1 - smooth(0.7, 1, u); return wave * smooth(0.3, 0.62, gaps[k]) * 0.6 + 0.5 * lumps[k] + 0.07 * grain[k]; });
    for (let k = 0; k < value.length; k++) { value[k] = 0.5 + (rise[k] - 0.55) * 0.22 + (grain[k] - 0.5) * 0.1; hue[k] = 0.5 + (lumps[k] - 0.5) * 0.5; }
    dabs(field(), value, hue, { count: 300, long: 170, wide: 50, turn: (r) => (r() - 0.5) * 0.6, tone: 0.05, tint: 0.14, lift: 0, cover: 0.4, seed: 105 });
    return skin({ value: about(value, 0.05), hue, height: range(rise), deep: 34, around: 9 });
  },
};

/** Stones side by side: worn round at their edges, each with its tone and its slope, sand in the joints. */
async function floor(stones, seed) {
  const { height: scanned, light, warm } = await scan('sandstone_cracks', 45), [s, v, w] = brush([scanned, light, warm], 5), wx = noise(16, 16, 3, seed), wy = noise(16, 16, 3, seed + 1), dents = noise(18, 18, 4, seed + 2), broad = noise(5, 5, 3, seed + 3), sand = noise(70, 70, 2, seed + 4), chips = noise(72, 72, 2, seed + 6);
  const height = field(), value = field(), hue = field(), mask = field(), face = field(0.5), tone = field(0.5), tint = field(0.5), of = (own, n) => hash(own, n, seed);
  dabs(face, tone, tint, { count: 900, long: 88, wide: 34, turn: (r) => 0.2 + (r() - 0.5) * 1.6, tone: 0.15, tint: 0.26, lift: 0.2, cover: 0.7, seed: seed + 5 });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, [own, side] = stones.at(x + (wx[k] - 0.5) * 34, y + (wy[k] - 0.5) * 34), d = side - 2 - 2.5 * of(own, 1) - 16 * Math.max(0, dents[k] - 0.56), body = smooth(-1, 3.5, d), worn = smooth(0, 17, d);
    const lean = ((of(own, 2) - 0.5) * Math.sin((x * 4 * Math.PI) / N + own) + (of(own, 3) - 0.5) * Math.sin((y * 4 * Math.PI) / N + own)) * 0.16;
    height[k] = mix(0.16 + 0.12 * sand[k], 0.5 + 0.22 * Math.sqrt(worn) + 0.14 * of(own, 4) + lean + 0.5 * (face[k] - 0.5) + 0.1 * (s[k] - 0.5) + 0.2 * (dents[k] - 0.5) - 0.045 * smooth(0.6, 0.72, chips[k]), body);
    value[k] = mix(0.33 + 0.12 * sand[k], 0.5 + 0.34 * (of(own, 5) - 0.5) + 0.75 * (tone[k] - 0.5) + 0.14 * (v[k] - 0.5) + 0.16 * (broad[k] - 0.5) - 0.06 * smooth(0.58, 0.72, chips[k]), body);
    hue[k] = mix(0.6, 0.5 + 0.5 * (of(own, 6) - 0.5) + 0.8 * (tint[k] - 0.5) + 0.1 * (w[k] - 0.5), body);
    mask[k] = body * (0.25 + 0.75 * of(own, 7));
  }
  const soft = brush([height, value, hue], 3);
  return skin({ value: soft[1], hue: soft[2], height: range(soft[0]), mask, deep: 30, around: 8 });
}

const asked = process.argv.slice(2), names = Object.keys(LAYERS).filter((name) => !asked.length || asked.includes(name)), shown = [];
await mkdir(OUT, { recursive: true });
let total = 0;
for (const name of names) {
  const start = performance.now(), channels = await LAYERS[name](), sheet = Buffer.alloc(N * N * channels.length);
  channels.forEach((f, c) => { for (let k = 0; k < f.length; k++) sheet[c * N * N + k] = Math.round(clamp(f[k]) * 255); });
  const file = `${OUT}/${name}.webp`;
  await sharp(sheet, { raw: { width: N, height: N * channels.length, channels: 1 } }).webp({ quality: name === 'coat' ? 72 : 62, effort: 6 }).toFile(file);
  const { size } = await stat(file);
  total += size;
  console.log(`${name}: ${Math.round(size / 1024)} Ko, ${Math.round((performance.now() - start) / 1000)} s`);
  if (process.env.SHEET) shown.push(await sharp(sheet, { raw: { width: N, height: N * channels.length, channels: 1 } }).resize(330, 330 * channels.length).png().toBuffer());
}
console.log(`En tout : ${(total / 1048576).toFixed(2)} Mo`);
if (process.env.SHEET) {
  const turned = await Promise.all(shown.map((one) => sharp(one).toBuffer()));
  await sharp({ create: { width: 334 * turned.length, height: 330 * 7, channels: 3, background: '#000' } }).composite(turned.map((input, k) => ({ input, left: k * 334, top: 0 }))).jpeg({ quality: 85 }).toFile(process.env.SHEET);
}
