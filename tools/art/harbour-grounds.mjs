// The two floors of Port-à-Sec, drawn once and for all: node tools/art/harbour-grounds.mjs [flags|salt]
// public/textures/harbour/<name>.form.webp: normal x, normal y, height. <name>.tone.webp: value, own number of the stone or the plate, open joint.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const SIDE = 1024, OUT = 'public/textures/harbour', TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (v, n) => ((v % n) + n) % n;
/** Soft noise that repeats, -1..1. u, v in 0..1. */
function noise(u, v, cells, s) { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), at = (m, n) => hash(wrap(m, cells), wrap(n, cells), s); return (mix(mix(at(i, j), at(i + 1, j), p), mix(at(i, j + 1), at(i + 1, j + 1), p), q) - 0.5) * 2; }
const fbm = (u, v, cells, s, n = 3) => { let sum = 0, w = 0.5, c = cells; for (let k = 0; k < n; k++) { sum += w * noise(u, v, c, s + k); w *= 0.5; c *= 2; } return sum; };

/** What a height in metres looks like: its slopes, over `meters` a side. */
async function save(name, meters, height, value, own, gap, scale) {
  const px = meters / SIDE, form = Buffer.alloc(SIDE * SIDE * 3), tone = Buffer.alloc(SIDE * SIDE * 3), at = (x, y) => height[wrap(y, SIDE) * SIDE + wrap(x, SIDE)];
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const k = y * SIDE + x, dx = (at(x - 1, y) - at(x + 1, y)) / (2 * px), dy = (at(x, y - 1) - at(x, y + 1)) / (2 * px), l = Math.hypot(dx, dy, 1);
    form[k * 3] = Math.round((dx / l * 0.5 + 0.5) * 255); form[k * 3 + 1] = Math.round((dy / l * 0.5 + 0.5) * 255); form[k * 3 + 2] = Math.round(clamp(0.5 + height[k] * scale) * 255);
    tone[k * 3] = Math.round(clamp(value[k]) * 255); tone[k * 3 + 1] = Math.round(clamp(own[k]) * 255); tone[k * 3 + 2] = Math.round(clamp(gap[k]) * 255);
  }
  const raw = { raw: { width: SIDE, height: SIDE, channels: 3 } };
  await sharp(form, raw).webp({ lossless: true, effort: 6 }).toFile(`${OUT}/${name}.form.webp`);
  await sharp(tone, raw).webp({ quality: 90, smartSubsample: true, effort: 6 }).toFile(`${OUT}/${name}.tone.webp`);
}

/** Flagstones, 8 m a side: rows across the road (u along the road), thin joints, faces nearly flat. */
async function flags() {
  const M = 8, height = new Float32Array(SIDE * SIDE), value = new Float32Array(SIDE * SIDE), own = new Float32Array(SIDE * SIDE), gap = new Float32Array(SIDE * SIDE);
  // Rows: how wide, then the cuts in each. Next to one another, no joint goes on.
  const share = (n, s, low) => { const w = Array.from({ length: n }, (_, k) => low + hash(k, n, s)), sum = w.reduce((a, b) => a + b); let at = 0; return w.map((v) => (at += (v / sum) * M)); };
  const rows = share(9, 11, 0.9), cuts = rows.map((_, r) => share([7, 8, 7, 6, 8, 7, 7, 8, 6][r], 40 + r, 0.75).map((v) => v + hash(r, 3, 8) * 1.1));
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const k = y * SIDE + x, u = x / SIDE, v = y / SIDE, wob = 0.05 * noise(u, v, 6, 3) + 0.02 * noise(u, v, 17, 4), wub = 0.05 * noise(u, v, 6, 5) + 0.02 * noise(u, v, 19, 6), a = wrap(u * M + wob, M), c = wrap(v * M + wub, M);
    let r = 0; while (r < rows.length - 1 && rows[r] < a) r++;
    const a0 = r ? rows[r - 1] : 0, a1 = rows[r], list = cuts[r], shift = list[list.length - 1] - M, q = wrap(c - shift, M) + shift; let n = 0; while (n < list.length - 1 && list[n] < q) n++;
    const c0 = n ? list[n - 1] : shift, c1 = list[n], id = hash(r, n, 77), other = hash(r, n, 78), half = [(a1 - a0) / 2, (c1 - c0) / 2], px = Math.abs(a - (a0 + a1) / 2), py = Math.abs(q - (c0 + c1) / 2), round = 0.03 + 0.05 * other, joint = 0.008 + 0.007 * hash(r, n, 79);
    const ex = px - half[0] + joint + round, ey = py - half[1] + joint + round; let d = -(Math.hypot(Math.max(ex, 0), Math.max(ey, 0)) + Math.min(Math.max(ex, ey), 0) - round); // m inside the stone
    d -= 0.012 * Math.max(0, noise(u, v, 60, 9)); // chipped here and there
    // One stone in twenty has split.
    const lx = a - (a0 + a1) / 2, ly = q - (c0 + c1) / 2; let crack = 1;
    if (id > 0.93) { const turn = other * TAU, line = Math.abs(lx * Math.cos(turn) + ly * Math.sin(turn) + 0.05 * noise(u, v, 23, 12)); crack = smooth(0.002, 0.009, line); }
    const stone = smooth(-0.004, 0.006, d) * crack, tilt = 0.006 * ((hash(r, n, 81) - 0.5) * lx + (hash(r, n, 82) - 0.5) * ly) / 0.5, sunk = id < 0.05 ? -0.012 : 0;
    // Rounded over the last three centimetres; straight strokes of the chisel, nearly gone.
    const turn = hash(r, n, 83) * 0.9 - 0.45, stroke = (lx * Math.cos(turn) + ly * Math.sin(turn)) * 95, chisel = 0.0007 * Math.sin(stroke + 2 * noise(u, v, 40, 13)) * smooth(-0.1, 0.5, noise(u, v, 9, 14)) * (other > 0.55 ? 1 : 0.15);
    const wear = 0.0035 * fbm(u, v, 14, 15, 3) + 0.0014 * noise(u, v, 90, 18);
    const edge = 0.014 * (1 - Math.sqrt(clamp(1 - clamp(1 - d / 0.032) ** 2)));
    height[k] = mix(-0.02 + 0.002 * noise(u, v, 80, 21), 0.0 + tilt + sunk + chisel + wear - edge, stone);
    value[k] = mix(0.3, 0.5 + 0.13 * (id - 0.5) * 2 + 0.05 * fbm(u, v, 20, 24, 3) + 0.035 * noise(u, v, 130, 27) - 0.09 * clamp(1 - d / 0.03), stone);
    own[k] = other; gap[k] = 1 - stone;
  }
  await save('flags', M, height, value, own, gap, 12);
}

/** Dry salt, 10 m a side: plates of 0.8 to 3 m whose rims have curled up as they dried. */
async function salt() {
  const M = 10, N = 7, height = new Float32Array(SIDE * SIDE), value = new Float32Array(SIDE * SIDE), own = new Float32Array(SIDE * SIDE), gap = new Float32Array(SIDE * SIDE);
  /** The two nearest of a set of points that repeats: distance to the line between them. */
  const cells = (u, v, n, s, jitter) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = [9e9, 0, 0, 0], list = [];
    for (let q = j - 2; q <= j + 2; q++) for (let p = i - 2; p <= i + 2; p++) { const c = wrap(p, n), d = wrap(q, n), px = p + 0.5 + (hash(c, d, s) - 0.5) * jitter, py = q + 0.5 + (hash(c, d, s + 1) - 0.5) * jitter, far = (px - x) ** 2 + (py - y) ** 2; list.push([far, px, py, hash(c, d, s + 2)]); if (far < a[0]) a = list[list.length - 1]; }
    let edge = 9e9; for (const b of list) if (b !== a) { const ex = b[1] - a[1], ey = b[2] - a[2], l = Math.hypot(ex, ey); if (l > 1e-6) edge = Math.min(edge, ((a[1] + b[1]) / 2 - x) * ex / l + ((a[2] + b[2]) / 2 - y) * ey / l); }
    return { edge, id: a[3], dx: x - a[1], dy: y - a[2] };
  };
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const k = y * SIDE + x, u = x / SIDE, v = y / SIDE, wu = u + 0.006 * noise(u, v, 13, 1) + 0.0022 * noise(u, v, 41, 2), wv = v + 0.006 * noise(u, v, 13, 3) + 0.0022 * noise(u, v, 41, 4);
    const big = cells(wu, wv, N, 5, 1.25), few = cells(wu, wv, 23, 31, 1), d = (big.edge / N) * M, e = (few.edge / 23) * M; // m to the rim of the plate, of the shard
    // Shards only where the plate gave way: along its rim, some plates more than others.
    const broken = smooth(0.62, 0.8, big.id + 0.25 * noise(u, v, 9, 8)) * smooth(0.45, 0.16, d), wide = 0.008 + 0.02 * hash(Math.floor(big.id * 999), 1, 9) + 0.012 * Math.max(0, noise(u, v, 11, 10));
    const open = Math.max(1 - smooth(wide * 0.5, wide * 1.3, d), broken * (1 - smooth(0.004, 0.012, e)));
    const curl = (0.02 + 0.035 * hash(Math.floor(big.id * 999), 2, 9)) * Math.exp(-Math.max(0, d - wide) / 0.13) * (0.55 + 0.6 * noise(u, v, 12, 11)), shard = broken * 0.012 * ((few.id - 0.5) * 2 + few.dx * (few.id > 0.5 ? 1 : -1));
    const grain = 0.0022 * fbm(u, v, 32, 12, 4) + 0.006 * fbm(u, v, 8, 16, 2), crumbs = 0.004 * smooth(0.45, 0.8, noise(u, v, 120, 19)) * smooth(0.3, 0.02, d);
    height[k] = mix(curl + shard + grain + crumbs, -0.03 + 0.4 * grain, open);
    value[k] = 0.5 + 0.1 * (big.id - 0.5) * 2 + 0.09 * fbm(u, v, 10, 22, 4) + 0.05 * noise(u, v, 110, 25) + 0.16 * Math.exp(-d / 0.07) * (1 - open) + 0.06 * broken * (few.id - 0.5) * 2 - 0.2 * open;
    own[k] = big.id; gap[k] = open;
  }
  await save('salt', M, height, value, own, gap, 6);
}
await mkdir(OUT, { recursive: true });
const asked = process.argv[2];
if (!asked || asked === 'flags') await flags();
if (!asked || asked === 'salt') await salt();
