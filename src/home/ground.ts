import { boulder, stone, tinted } from '../architecture/clay/masonry';
import { ellipsoid } from '../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { lerp, TAU } from '../quarter/parts-a';
import { homeLand } from './plan';

/** What lies on the land round the house, always from the height of the land under it: nothing floats, nothing is cut. */
export const EARTH = 0xc99b76, RED_ROCK = 0xbd6f49;
const sand = (color = EARTH): Look => ({ color, kind: 'sand', wear: 0, ghost: true });
/** The lowest land under a round foot. */
export function lowest(x: number, z: number, r: number): number { let low = homeLand(x, z); for (let k = 0; k < 12; k++) for (const q of [0.55, 1]) low = Math.min(low, homeLand(x + Math.sin((k / 12) * TAU) * r * q, z + Math.cos((k / 12) * TAU) * r * q)); return low; }

/** A heap the wind has made: its back at (x, z), where a wall may stand, its toe `d` further; every edge goes to nothing. `crest`: 0 leans on a wall, 0.3 stands free with a sharp back. */
export function bank(b: Builder, x: number, z: number, yaw: number, w: number, d: number, h: number, { crest = 0, land = homeLand, color = EARTH }: { crest?: number; land?: (x: number, z: number) => number; color?: number } = {}): void {
  const c = Math.cos(yaw), s = Math.sin(yaw), seed = b.random() * 9, soft = (t: number) => t * t * (3 - 2 * t);
  b.sheet((q, v) => {
    const p = 1 - q * 2, side = Math.max(0, 1 - Math.abs(p) ** 2.4), lx = (p * w) / 2, lz = v * d * (0.5 + 0.5 * side) * (1 + 0.14 * Math.sin(p * 4.3 + seed)), up = crest ? (v < crest ? soft(v / crest) ** 0.8 : (1 - (v - crest) / (1 - crest)) ** 1.9) : (1 - v) ** 1.8;
    const at: P2 = [x + lx * c + lz * s, z - lx * s + lz * c], y = h * soft(side) * up * (1 + 0.2 * Math.sin(p * 5.1 + seed * 2) + 0.06 * Math.sin(p * 13 + v * 5)) + 0.012 * Math.sin((lz + 0.3 * Math.sin(lx * 2)) * 21) * side * Math.min(1, v * 5) * (1 - v) - 0.03 * (1 - side * (1 - v));
    return [at[0], land(at[0], at[1]) + y, at[1]];
  }, Math.max(12, Math.round(w * 7)), Math.max(8, Math.round(d * 9)), 0.03, sand(color));
}
/** Sand gathered at the foot of something round. */
export function skirt(b: Builder, x: number, z: number, r: number, h = 0.3, out = 0.8, color = EARTH): void {
  const wind = b.random() * TAU;
  b.sheet((u, v) => { const a = (1 - u) * TAU, far = lerp(r * 0.7, r * 1.02 + out * (0.7 + 0.35 * Math.sin(a * 2 + wind)), v), X = x + Math.sin(a) * far, Z = z + Math.cos(a) * far; return [X, homeLand(X, Z) + h * (0.62 + 0.38 * Math.cos(a - wind)) * (1 - v) ** 1.9 - 0.03 * v, Z]; }, Math.max(14, Math.round(r * 16)), 5, 0.03, sand(color));
}
/** A great stone sunk in the ground by a quarter, sand on its feet, and what has come off it. */
export function seated(b: Builder, x: number, z: number, r: number, { yaw = x, tall = 1, sink = 0.24, look = { color: RED_ROCK, kind: 'rock', wear: 0 } as Look, fallen = 5 }: { yaw?: number; tall?: number; sink?: number; look?: Look; fallen?: number } = {}): void {
  b.at([x, lowest(x, z, r * 0.95) - r * sink * tall, z], yaw, () => boulder(b, r, look), 0, 0, [1, tall, 1]);
  skirt(b, x, z, r * 0.86, Math.min(0.5, 0.12 + r * 0.22), Math.min(1.6, 0.35 + r * 0.55));
  for (let k = 0; k < fallen; k++) { const a = b.random() * TAU, far = r * b.between(1.05, 1.5) + 0.1, own = Math.min(0.34, r * b.between(0.1, 0.24)); pebble(b, x + Math.sin(a) * far, z + Math.cos(a) * far, own, look.color); }
}
export function pebble(b: Builder, x: number, z: number, r: number, color: number = b.pick([0xb87a50, 0xc08a5e, 0x9d6446, 0xcaa078])): void {
  b.at([x, homeLand(x, z) - r * 0.18, z], x * 5, () => b.clay(ellipsoid(r * b.between(0.9, 1.45), r * 0.72, r).uneven(r * 0.18, r * 1.4, Math.floor(b.random() * 99)), { color: tinted(b, color, 0.12), kind: 'rock', ghost: r < 0.2 }, { cell: r * 0.55, error: r * 0.09 }));
}
/** Stones picked out of the yard and set along its edge, two high where nobody has leaned on them. */
export function lowWall(b: Builder, line: P3[], fallenAt: readonly number[] = []): void {
  const path = curve(line, 60), long = path.reduce((sum, p, k) => (k ? sum + Math.hypot(p[0] - path[k - 1][0], p[2] - path[k - 1][2]) : 0), 0), at = (s: number): [P2, number] => { const t = Math.min(0.999, Math.max(0, s / long)) * (path.length - 1), k = Math.floor(t), p = path[k], q = path[k + 1]; return [[lerp(p[0], q[0], t - k), lerp(p[2], q[2], t - k)], Math.atan2(-(q[2] - p[2]), q[0] - p[0])]; };
  for (let row = 0; row < 2; row++) for (let s = row * 0.27; s < long;) {
    const w = b.between(0.36, 0.74) * (row ? 0.85 : 1), h = b.between(0.24, 0.33), d = b.between(0.3, 0.42) * (row ? 0.88 : 1), [[x, z], yaw] = at(s + w / 2), off = b.between(-0.04, 0.04), t = s / long, dice = b.random(); s += w * 0.97;
    const broken = fallenAt.some((gone) => Math.abs(t - gone) < 0.07);
    if (row && (broken || dice < 0.22 || t < 0.05 || t > 0.94)) { if (broken && dice < 0.7) pebble(b, x + b.between(-0.7, 0.7), z + b.between(0.4, 0.9), b.between(0.12, 0.2), 0xc39a6a); continue; }
    b.at([x + off, homeLand(x, z) + (row ? 0.2 : -0.1), z + off], yaw + b.between(-0.07, 0.07), () => stone(b, w, h + (row ? 0 : 0.1), d, { color: tinted(b, b.pick([0xc79c6c, 0xb98658, 0xd3b083, 0xb5764f]), 0.08), kind: 'stone', wear: 0.05 }, {}, { cell: 0.085, error: 0.012 }), 0, b.between(-0.05, 0.05));
  }
}
/** Thick leaves in a rose. */
export function agave(b: Builder, x: number, z: number, s = 1, low = 0x567c62, high = 0xa3bd84): void {
  const y = homeLand(x, z) - 0.03, n = b.far ? 9 : 26;
  for (let k = 0; k < n; k++) { const t = k / n; b.blade([x, y, z], k * 2.399, 0.22 + t * 1.12, s * b.between(0.62, 0.8) * (1 - 0.28 * t), s * 0.17, 0.42 - 0.3 * t, low, high, 5); }
}
/** Dry grass, all leaning the way the wind goes. */
export function grass(b: Builder, x: number, z: number, count = 22, r = 0.24, tall = 0.5): void {
  for (let k = 0; k < count; k++) { const X = x + b.between(-r, r), Z = z + b.between(-r, r) * 0.8; b.blade([X, homeLand(X, Z) - 0.02, Z], b.random() * TAU, b.between(0.75, 1.42), tall * b.between(0.45, 1.05), 0.034, 0.6, 0x94823c, 0xdcc078, 3); }
}
/** A square of earth somebody digs, ringed with stones. Its middle, half its length, half its width. */
export const GARDEN = { x: -7.7, z: 3.5, a: 1.5, c: 0.95, yaw: 0.25 } as const;
export function garden(b: Builder): void {
  const { x, z, a, c, yaw } = GARDEN;
  b.at([x, homeLand(x, z), z], yaw, () => {
    b.sheet((u, v) => { const p = 1 - u * 2, q = v * 2 - 1; return [p * a, 0.09 * (1 - Math.max(p ** 6, q ** 6)) + 0.045 * Math.cos(q * 9.4) * (1 - q ** 6), q * c]; }, 18, 26, 0.03, { color: 0x6e4731, kind: 'sand', wear: 0, ghost: true });
    const n = 26; for (let k = 0; k < n; k++) { const t = (k / n) * TAU, own = b.between(0.24, 0.36), k2 = (Math.abs(Math.cos(t)) ** 4 + Math.abs(Math.sin(t)) ** 4) ** -0.25; b.at([Math.cos(t) * (a + 0.08) * k2, -0.06, Math.sin(t) * (c + 0.08) * k2], -t + b.between(-0.3, 0.3), () => stone(b, 0.2, b.between(0.2, 0.3), own, { color: tinted(b, b.pick([0xd3b083, 0xc79c6c, 0xb5764f]), 0.08), kind: 'stone', wear: 0 }, {}, { cell: 0.07, error: 0.012 })); }
  });
}
