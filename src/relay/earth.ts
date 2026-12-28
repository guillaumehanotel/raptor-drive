import { boulder, stone, tinted } from '../architecture/clay/masonry';
import { ellipsoid } from '../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { lerp, TAU } from '../quarter/parts-a';
import { shape, type Site } from './site';

/** What lies on the land of the relay, always from the height of the land under it. The dry land has its drifts; the other one was swept. */
const HERE: Site = { at: { x: 0, y: 0, z: 0 } as Site['at'], heading: 0 };
export type Land = (x: number, z: number) => number;
export const swept: Land = (x, z) => shape(HERE, x, z, 0, 0), dusty: Land = (x, z) => shape(HERE, x, z, 0, 1, false);
export const EARTH = 0xc99a63, RED_ROCK = 0xbd6f49, PALE = [0xd3b083, 0xc79c6c, 0xb98658, 0xc9a67a] as const;
const sand = (color = EARTH): Look => ({ color, kind: 'sand', wear: 0, ghost: true });
const soft = (t: number) => t * t * (3 - 2 * t);

/** Sand the wind has pushed: its back at (x, z) against a wall, its toe `d` further along `yaw`; every edge goes to nothing. `crest` > 0: it stands free. */
export function bank(b: Builder, x: number, z: number, yaw: number, w: number, d: number, h: number, { crest = 0, land = dusty, color = EARTH }: { crest?: number; land?: Land; color?: number } = {}): void {
  const c = Math.cos(yaw), s = Math.sin(yaw), seed = b.random() * 9;
  b.sheet((q, v) => {
    const p = 1 - q * 2, side = Math.max(0, 1 - Math.abs(p) ** 2.4), lx = (p * w) / 2, lz = v * d * (0.5 + 0.5 * side) * (1 + 0.14 * Math.sin(p * 4.3 + seed)), up = crest ? (v < crest ? soft(v / crest) ** 0.8 : (1 - (v - crest) / (1 - crest)) ** 1.9) : (1 - v) ** 1.8;
    const X = x + lx * c + lz * s, Z = z - lx * s + lz * c, y = h * soft(side) * up * (1 + 0.2 * Math.sin(p * 5.1 + seed * 2) + 0.06 * Math.sin(p * 13 + v * 5)) + 0.012 * Math.sin((lz + 0.3 * Math.sin(lx * 2)) * 21) * side * Math.min(1, v * 5) * (1 - v) - 0.04 * (1 - side * (1 - v));
    return [X, land(X, Z) + y, Z];
  }, Math.max(12, Math.round(w * 6)), Math.max(8, Math.round(d * 7)), 0.03, sand(color));
}
/** Sand at the foot of something round. */
export function skirt(b: Builder, x: number, z: number, r: number, h = 0.3, out = 0.8, land: Land = swept, color = EARTH): void {
  const wind = b.random() * TAU;
  b.sheet((u, v) => { const a = (1 - u) * TAU, far = lerp(r * 0.7, r * 1.02 + out * (0.7 + 0.35 * Math.sin(a * 2 + wind)), v), X = x + Math.sin(a) * far, Z = z + Math.cos(a) * far; return [X, land(X, Z) + h * (0.62 + 0.38 * Math.cos(a - wind)) * (1 - v) ** 1.9 - 0.04 * v, Z]; }, Math.min(40, Math.max(14, Math.round(r * 14))), 5, 0.03, sand(color));
}
export function pebble(b: Builder, x: number, z: number, r: number, color: number = b.pick([0xb87a50, 0xc08a5e, 0x9d6446, 0xcaa078]), land: Land = swept): void {
  b.at([x, land(x, z) - r * 0.18, z], x * 5, () => b.clay(ellipsoid(r * b.between(0.9, 1.45), r * 0.72, r).uneven(r * 0.18, r * 1.4, Math.floor(b.random() * 99)), { color: tinted(b, color, 0.12), kind: 'rock', ghost: r < 0.2 }, { cell: r * 0.55, error: r * 0.09 }));
}
/** A great stone sunk in the ground, sand on its feet, and what has come off it. */
export function seated(b: Builder, x: number, z: number, r: number, { yaw = x, tall = 1, sink = 0.24, color = RED_ROCK as number, fallen = 4 }: { yaw?: number; tall?: number; sink?: number; color?: number; fallen?: number } = {}): void {
  let low = swept(x, z);
  for (let k = 0; k < 10; k++) low = Math.min(low, swept(x + Math.sin(k * 0.628) * r, z + Math.cos(k * 0.628) * r));
  b.at([x, low - r * sink * tall, z], yaw, () => boulder(b, r, { color, kind: 'rock', wear: 0 }), 0, 0, [1, tall, 1]);
  skirt(b, x, z, r * 0.86, Math.min(0.55, 0.12 + r * 0.2), Math.min(1.8, 0.35 + r * 0.5));
  for (let k = 0; k < fallen; k++) { const a = b.random() * TAU, far = r * b.between(1.05, 1.5) + 0.1; pebble(b, x + Math.sin(a) * far, z + Math.cos(a) * far, Math.min(0.34, r * b.between(0.1, 0.24)), color); }
}
/** Stones set along a line, two high where nobody has leaned on them. `gone`: where it has fallen, in shares of its length. */
export function lowWall(b: Builder, line: P3[], gone: readonly number[] = [], rows = 2): void {
  const path = curve(line, 60), long = path.reduce((sum, p, k) => (k ? sum + Math.hypot(p[0] - path[k - 1][0], p[2] - path[k - 1][2]) : 0), 0);
  const at = (s: number): [P2, number] => { const t = Math.min(0.999, Math.max(0, s / long)) * (path.length - 1), k = Math.floor(t), p = path[k], q = path[k + 1]; return [[lerp(p[0], q[0], t - k), lerp(p[2], q[2], t - k)], Math.atan2(-(q[2] - p[2]), q[0] - p[0])]; };
  for (let row = 0; row < rows; row++) for (let s = row * 0.27; s < long;) {
    const w = b.between(0.36, 0.74) * (row ? 0.85 : 1), h = b.between(0.25, 0.34), d = b.between(0.32, 0.46) * (row ? 0.88 : 1), [[x, z], yaw] = at(s + w / 2), off = b.between(-0.04, 0.04), t = s / long, dice = b.random(); s += w * 0.97;
    const broken = gone.some((one) => Math.abs(t - one) < 0.07);
    if (row && (broken || dice < 0.16 * row || t < 0.05 * row || t > 1 - 0.05 * row)) { if (broken && dice < 0.7) pebble(b, x + b.between(-0.7, 0.7), z + b.between(0.4, 0.9), b.between(0.12, 0.2), 0xc39a6a); continue; }
    b.at([x + off, swept(x, z) + (row ? 0.2 + (row - 1) * 0.28 : -0.1), z + off], yaw + b.between(-0.07, 0.07), () => stone(b, w, h + (row ? 0 : 0.1), d, { color: tinted(b, b.pick(PALE), 0.08), kind: 'stone', wear: 0.05 }, {}, { cell: 0.085, error: 0.012 }), 0, b.between(-0.05, 0.05));
  }
}
/** Dry grass, all leaning the way the wind goes. */
export function straw(b: Builder, x: number, z: number, count = 18, r = 0.24, tall = 0.5, land: Land = swept): void {
  for (let k = 0; k < (b.far ? count >> 1 : count); k++) { const X = x + b.between(-r, r), Z = z + b.between(-r, r) * 0.8, y = land(X, Z) - 0.02, a = b.random() * TAU, up = b.between(0.75, 1.42), long = tall * b.between(0.45, 1.05); b.tube([[X, y, Z], [X + Math.sin(a) * Math.cos(up) * long * 0.4, y + long * 0.62, Z + Math.cos(a) * Math.cos(up) * long * 0.4], [X + Math.sin(a) * Math.cos(up) * long + long * 0.16, y + long * Math.sin(up), Z + Math.cos(a) * Math.cos(up) * long]], (t) => 0.009 * (1 - 0.75 * t), 3, { color: b.pick([0xc9b27a, 0xb39c62, 0xdcc48a, 0xa08c56]), kind: 'straw', ghost: true }, false); }
}
/** A ball of twigs that the wind has set down. */
export function brush(b: Builder, x: number, z: number, r: number, land: Land = swept): void {
  const y = land(x, z);
  for (let k = 0; k < (b.far ? 12 : 30); k++) { const a = b.random() * TAU, up = b.between(0.25, 1.35), long = r * b.between(0.8, 1.7), s = Math.sin(a) * Math.cos(up) * long, c = Math.cos(a) * Math.cos(up) * long; b.tube([[x, y - 0.02, z], [x + c * 0.5, y + Math.sin(up) * long * 0.62, z + s * 0.5], [x + c, y + Math.sin(up) * long * 0.95, z + s]], (t) => 0.011 * (1 - 0.6 * t), 3, { color: b.pick([0xb59a6a, 0x9a8258, 0xc9ae7c, 0x86724e]), kind: 'straw', ghost: true }, false); }
}
/** Thick leaves in a rose. */
export function agave(b: Builder, x: number, z: number, s = 1, low = 0x567c62, high = 0xa3bd84, y = swept(x, z)): void {
  const n = b.far ? 9 : 22;
  for (let k = 0; k < n; k++) { const t = k / n; b.blade([x, y - 0.03, z], k * 2.399, 0.22 + t * 1.12, s * b.between(0.62, 0.8) * (1 - 0.28 * t), s * 0.17, 0.42 - 0.3 * t, low, high, 5); }
}
/** Green grass, fresh from the water. */
export function tuft(b: Builder, x: number, z: number, tall = 0.5, { y = swept(x, z), count = 12, flower = 0, low = 0x4f6b32, high = 0xa3b658 }: { y?: number; count?: number; flower?: number; low?: number; high?: number } = {}): void {
  for (let k = 0; k < (b.far ? count >> 1 : count); k++) b.blade([x + b.between(-0.14, 0.14), y - 0.03, z + b.between(-0.14, 0.14)], b.random() * TAU, b.between(0.8, 1.4), tall * b.between(0.5, 1.05), 0.055, 0.7, low, high, 3);
  if (flower) for (let k = 0; k < 3; k++) { const X = x + b.between(-0.16, 0.16), Z = z + b.between(-0.16, 0.16); const up = tall * b.between(0.55, 0.85); b.blade([X, y - 0.02, Z], b.random() * TAU, 1.5, up + 0.05, 0.022, 0.04, low, high, 2); b.bud([X, y + up, Z], 0.045, 0.06, flower, [X, y, Z]); } // each on its stem
}
/** Rushes with their feet in the water. */
export function reed(b: Builder, x: number, y: number, z: number, tall: number): void { for (let k = 0; k < 7; k++) b.blade([x + b.between(-0.16, 0.16), y, z + b.between(-0.16, 0.16)], b.random() * TAU, b.between(1.22, 1.5), tall * b.between(0.7, 1), 0.06, 0.32, 0x47682f, 0x9db253, 4); if (!b.far) for (const s of [-0.05, 0.08]) b.bud([x + s, y + tall * 0.88, z], 0.03, 0.2, 0x7a4a2a, [x + s, y, z]); }
