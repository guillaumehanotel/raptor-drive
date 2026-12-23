// Seeded, endless noise. No dependency on three.js: this also runs in workers.

const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 15), 1597334677);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Same as `hash`, as a number in 0..1. */
export const random = (x: number, y: number, seed: number): number => hash(x, y, seed) / 4294967296;

const GRADIENTS = new Float64Array(128);
for (let i = 0; i < 64; i++) {
  GRADIENTS[i * 2] = Math.cos((i / 64) * Math.PI * 2);
  GRADIENTS[i * 2 + 1] = Math.sin((i / 64) * Math.PI * 2);
}

/** End of `hash`, once the coordinates are multiplied: the noises below share these products between their corners. */
function scramble(h: number): number {
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 15), 1597334677);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Perlin gradient noise, about -1..1. Written flat, without a function per corner: most of the generation time is spent here. */
export function perlin(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = x - ix;
  const v = y - iy;
  const x0 = Math.imul(ix, 374761393), x1 = Math.imul(ix + 1, 374761393);
  const k = Math.imul(seed, 1274126177);
  const y0 = Math.imul(iy, 668265263) ^ k, y1 = Math.imul(iy + 1, 668265263) ^ k;
  const a = (scramble(x0 ^ y0) & 63) * 2, b = (scramble(x1 ^ y0) & 63) * 2;
  const c = (scramble(x0 ^ y1) & 63) * 2, d = (scramble(x1 ^ y1) & 63) * 2;
  const na = GRADIENTS[a] * u + GRADIENTS[a + 1] * v;
  const nb = GRADIENTS[b] * (u - 1) + GRADIENTS[b + 1] * v;
  const nc = GRADIENTS[c] * u + GRADIENTS[c + 1] * (v - 1);
  const nd = GRADIENTS[d] * (u - 1) + GRADIENTS[d + 1] * (v - 1);
  const fu = u * u * u * (u * (u * 6 - 15) + 10);
  const fv = v * v * v * (v * (v * 6 - 15) + 10);
  const top = na + (nb - na) * fu;
  return (top + (nc + (nd - nc) * fu - top) * fv) * 1.5;
}

/** Fractal Brownian motion: octaves of Perlin noise, each twice as fine and half as strong. */
export function fbm(x: number, y: number, octaves: number, seed: number): number {
  let sum = 0;
  let total = 0;
  for (let o = 0, f = 1, a = 1; o < octaves; o++, f *= 2.03, a *= 0.5) {
    sum += perlin(x * f, y * f, seed + o * 101) * a;
    total += a;
  }
  return sum / total;
}

/** Worley (cellular) noise: distance to the border between the two nearest cells, 0 on the border. */
export function worleyBorder(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let first = Infinity;
  let second = Infinity;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const px = ix + dx + random(ix + dx, iy + dy, seed);
      const py = iy + dy + random(ix + dx, iy + dy, seed + 1);
      const d = Math.hypot(px - x, py - y);
      if (d < first) [first, second] = [d, first];
      else if (d < second) second = d;
    }
  }
  return second - first;
}

/** Smooth 3D value noise, 0..1. Written flat for the same reason: a rock asks for it a hundred thousand times. */
export function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const x0 = Math.imul(ix, 374761393), x1 = Math.imul(ix + 1, 374761393);
  const y0 = Math.imul(iy, 668265263), y1 = Math.imul(iy + 1, 668265263);
  const near = Math.imul(seed + Math.imul(iz, 7919), 1274126177), far = Math.imul(seed + Math.imul(iz + 1, 7919), 1274126177);
  const a = scramble(x0 ^ y0 ^ near) / 4294967296, b = scramble(x1 ^ y0 ^ near) / 4294967296;
  const c = scramble(x0 ^ y1 ^ near) / 4294967296, d = scramble(x1 ^ y1 ^ near) / 4294967296;
  const e = scramble(x0 ^ y0 ^ far) / 4294967296, f = scramble(x1 ^ y0 ^ far) / 4294967296;
  const g = scramble(x0 ^ y1 ^ far) / 4294967296, h = scramble(x1 ^ y1 ^ far) / 4294967296;
  return lerp(lerp(lerp(a, b, u), lerp(c, d, u), v), lerp(lerp(e, f, u), lerp(g, h, u), v), w);
}

/**
 * Transfer curve through [input, output] points, as Minecraft does from noise to height.
 * Monotone cubic: smooth, and never overshoots between two points.
 */
export function spline(points: [number, number][]): (x: number) => number {
  const n = points.length;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const slopes = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const tangents = xs.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [slopes[i - 1], slopes[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const d = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / d;
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * d * tangents[i]
      + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * d * tangents[i + 1];
  };
}
