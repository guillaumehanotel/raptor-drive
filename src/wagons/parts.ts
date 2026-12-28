import { tinted } from '../architecture/clay/masonry';
import { box, ellipsoid, fuse, type Shape } from '../architecture/clay/sdf';
import { rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE, timber } from '../quarter/fittings';
import type { Axle } from './plan';

/** What the wagons of the inhabitants share. Metres, y up, the ground at y = 0; they look along +z, as the vehicles do. */
export const TAU = Math.PI * 2;
export const wood = (color: number = HUE.wood, wear = 0.18): Look => ({ color, kind: 'wood', wear, ghost: true }), metal = (color: number, wear = 0.25): Look => ({ color, kind: 'metal', wear, ghost: true }), cloth = (color: number, wear = 0.12): Look => ({ color, kind: 'cloth', wear, ghost: true });
export const IRON = metal(0x43352f, 0.25), BRASS = metal(HUE.brass, 0.12), DARK = wood(0x5a3826, 0.25), RUBBER: Look = { color: 0x3b3431, kind: 'plain', wear: 0.2, ghost: true };
/** Enamel on sheet iron, dull with sun and dust. (The paint of `metal` chips down to black: on something this small, it looks like holes.) */
export const enamel = (color: number, wear = 0): Look => ({ color, kind: 'plain', wear, ghost: true });
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Stops people and wheels, and shows nothing: a box standing on `at`. All that a wagon has in their way is made of a few of them. */
export function bar(b: Builder, [x, y, z]: P3, w: number, h: number, d: number): void {
  for (const s of [-1, 1]) {
    b.at([x, y + h / 2, z + (s * d) / 2], 0, () => b.stopPlate(w, h));
    b.at([x + (s * w) / 2, y + h / 2, z], Math.PI / 2, () => b.stopPlate(d, h));
  }
  b.at([x, y + h, z], 0, () => b.stopPlate(w, d), Math.PI / 2);
}

/** Where a line first meets a shape: what is nailed on a round body has to be put on it, not near it. */
export function hit(shape: Shape, from: P3, way: P3, most = 6): P3 {
  const long = Math.hypot(...way), [x, y, z] = way.map((v) => v / long);
  let t = 0;
  for (let k = 0; k < 160 && t < most; k++) { const d = shape.d(from[0] + x * t, from[1] + y * t, from[2] + z * t); if (d < 0.0008) break; t += d * 0.7; }
  return [from[0] + x * t, from[1] + y * t, from[2] + z * t];
}

// --- Wheels -------------------------------------------------------------------------------------------------------

/** A wheel at the origin, its axle along x, its face toward +x. */
export function wheel(b: Builder, { kind, r, w, rim }: Pick<Axle, 'kind' | 'r' | 'w' | 'rim'>): void {
  b.at([0, 0, 0], 0, () => (kind === 'spoke' ? spoked(b, r, w) : tyred(b, r, w, rim)), 0, -Math.PI / 2);
}
/** Wood, held by a hot band of iron: a village smith makes one in a day. */
function spoked(b: Builder, r: number, w: number): void {
  // (A lathe halves its sides by itself in the far model.)
  const h = w / 2, sides = 28, felloe = wood(0xb07a3e, 0.22), n = r > 0.55 ? 12 : 9;
  b.lathe([[r * 0.8, -h * 0.8], [r * 0.94, -h * 0.8], [r * 0.94, h * 0.8], [r * 0.8, h * 0.8], [r * 0.79, 0], [r * 0.8, -h * 0.8]], sides, felloe);
  b.lathe([[r * 0.93, -h], [r, -h * 0.9], [r, h * 0.9], [r * 0.93, h]], sides, metal(0x5b4a42, 0.2));
  b.lathe([[0, -h * 1.7], [r * 0.12, -h * 1.7], [r * 0.18, -h * 0.9], [r * 0.2, 0], [r * 0.18, h * 0.9], [r * 0.13, h * 2], [r * 0.1, h * 2.2], [0, h * 2.2]], b.far ? 6 : 10, wood(0x7a4c2e, 0.1));
  for (const y of [-h * 1.05, h * 1.05]) b.lathe([[r * 0.165, y - 0.018], [r * 0.2, y - 0.016], [r * 0.2, y + 0.016], [r * 0.165, y + 0.018]], 12, { ...BRASS, fine: true });
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU; b.tube([[Math.sin(a) * r * 0.14, h * 0.25, Math.cos(a) * r * 0.14], [Math.sin(a) * r * 0.5, h * 0.1, Math.cos(a) * r * 0.5], [Math.sin(a) * r * 0.82, 0, Math.cos(a) * r * 0.82]], (t) => r * (0.052 - 0.018 * Math.sin(t * Math.PI)), b.far ? 4 : 6, { ...felloe, color: tinted(b, 0xb07a3e, 0.08) }, false); }
}
/** Fat rubber on a pressed rim: they came from something heavier. */
function tyred(b: Builder, r: number, w: number, paint = 0xc27a3a): void {
  const h = w / 2, rim = r * 0.6, blocks = Math.round(r * 26);
  b.lathe([[rim, -h * 0.72], [r * 0.7, -h * 0.98], [r * 0.86, -h], [r * 0.955, -h * 0.72], [r * 0.965, 0], [r * 0.955, h * 0.72], [r * 0.86, h], [r * 0.7, h * 0.98], [rim, h * 0.72]], b.far ? 28 : 22, RUBBER);
  if (!b.far) for (let k = 0; k < blocks; k++) for (const s of [-1, 1]) { const a = ((k + (s > 0 ? 0.5 : 0)) / blocks) * TAU; b.at([Math.sin(a) * r * 0.93, s * h * 0.46, Math.cos(a) * r * 0.93], a, () => b.slab(rectangle((TAU * r * 0.62) / blocks, h * 0.86), r * 0.045, { ...RUBBER, color: 0x494039, bevel: 0 }), 0, s * 0.16); }
  b.lathe([[0, h * 0.12], [r * 0.17, h * 0.12], [r * 0.3, h * 0.42], [r * 0.45, h * 0.3], [r * 0.52, h * 0.44], [rim * 0.97, h * 0.86], [rim * 1.05, h * 0.84], [rim * 1.03, h * 0.72]].reverse() as P2[], b.far ? 24 : 16, enamel(paint, 0.1));
  b.lathe([[rim, -h * 0.7], [0, -h * 0.5]].reverse() as P2[], 10, IRON);
  b.lathe([[r * 0.2, h * 0.1], [r * 0.19, h * 0.66], [r * 0.12, h * 0.86], [0, h * 0.9]], b.far ? 6 : 10, BRASS);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; b.at([Math.sin(a) * r * 0.375, h * 0.34, Math.cos(a) * r * 0.375], 0, () => b.lathe([[r * 0.036, 0], [r * 0.032, h * 0.14], [0, h * 0.17]], 6, { ...IRON, fine: true })); }
}
export function axles(b: Builder, list: readonly Axle[]): void {
  for (const one of list) for (const s of one.x ? [-1, 1] : [1]) b.at([s * one.x, one.r, one.z], s < 0 ? Math.PI : 0, () => b.stamp(`wheel ${one.kind} ${one.r} ${one.w} ${one.rim}`, (own) => wheel(own, one)));
}
/** The beam between two wheels, on two packs of blades. */
export function beam(b: Builder, { x, r, z }: Axle, top: number, long = 0.9, apart = x - 0.3): void {
  b.tube([[-x + 0.02, r, z], [x - 0.02, r, z]], 0.052, 8, IRON);
  for (const s of [-1, 1]) for (let k = 0; k < (b.far ? 1 : 3); k++) {
    const own = long * (1 - k * 0.26) / 2, y = top - 0.03 - k * 0.026, deep = Math.max(0.03, top - r - 0.14);
    b.at([s * apart, 0, z], 0, () => b.sheet((u, v) => { const q = v * 2 - 1; return [(0.5 - u) * 0.075, y - deep + deep * ((q * own) / (long / 2)) ** 2, q * own]; }, 1, b.far ? 4 : 6, 0.024, IRON));
  }
}

// --- Small things -------------------------------------------------------------------------------------------------

/** A lamp of brass that looks along +z, on nothing yet. A pale lens behind a guard: a bare dark disc would be an eye, and a dead one. */
export function headlamp(b: Builder, r = 0.13, glass = 0xffe3b0): void {
  b.at([0, 0, 0], 0, () => {
    b.lathe([[0, -r * 1.15], [r * 0.45, -r * 1.05], [r * 0.85, -r * 0.55], [r, 0], [r * 1.12, r * 0.03], [r * 1.12, r * 0.2], [r * 0.95, r * 0.22]], b.far ? 9 : 14, BRASS);
    const flame: Look = { color: glass, kind: 'lamp', glow: 0.9, ghost: true };
    if (r < 0.08) { b.lathe([[r * 0.96, r * 0.12], [r * 0.6, r * 0.27], [0, r * 0.34]], b.far ? 9 : 14, flame); return; }
    b.lathe([[r * 0.96, r * 0.12], [r * 0.74, r * 0.22], [r * 0.6, r * 0.27]], b.far ? 9 : 14, { color: 0xf3e4c4, kind: 'plain', ghost: true });
    b.lathe([[r * 0.6, r * 0.27], [r * 0.3, r * 0.35], [0, r * 0.38]], b.far ? 9 : 12, flame);
    for (const turn of [0, 1, 2]) { const a = (turn / 3) * Math.PI + 0.52, x = Math.cos(a) * r, z = Math.sin(a) * r; b.tube([[-x, r * 0.2, -z], [-x * 0.4, r * 0.46, -z * 0.4], [x * 0.4, r * 0.46, z * 0.4], [x, r * 0.2, z]], r * 0.055, b.far ? 3 : 5, BRASS, false); }
  }, Math.PI / 2);
}
/** Rivets along a line, their heads along `way` turned by `yaw`. */
export function rivets(b: Builder, points: readonly { at: P3; yaw: number; pitch?: number }[], r = 0.016, look: Look = BRASS): void {
  if (!b.far) for (const { at, yaw, pitch = 0 } of points) b.at(at, yaw, () => b.at([0, 0, 0], 0, () => b.lathe([[r, -r * 0.4], [r * 0.8, r * 0.45], [0, r * 0.7]], 6, { ...look, fine: true }), Math.PI / 2), pitch);
}
/** Beaten back into shape more than once: its faces come and go by a finger. */
export const dented = (shape: Shape, by = 0.012, size = 0.42, seed = 3): Shape => shape.uneven(by, size, seed, 2);
/** A steering wheel in its place: it looks back at who holds it. */
export function helm(b: Builder, at: P3, r = 0.19, lean = 0.6): void {
  b.at(at, 0, () => {
    b.tube(Array.from({ length: 19 }, (_, k) => [Math.cos((k / 18) * TAU) * r, Math.sin((k / 18) * TAU) * r, 0] as P3), 0.019, 6, wood(0x6b4128, 0.1), false);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.5; b.tube([[0, 0, 0.02], [Math.cos(a) * r, Math.sin(a) * r, 0]], 0.011, 5, BRASS); }
    b.tube([[0, 0, 0], [0, 0, 0.5]], 0.02, 6, IRON);
  }, lean);
}
/** A seat with a back, its front toward +z, its top at y = 0. */
export function seat(b: Builder, w = 1, color = 0x8a4a34, back = 0.42): void {
  b.clay(fuse(0.04, box(w, 0.13, 0.42, 0.05).at(0, -0.13, 0), box(w, back, 0.12, 0.05).at(0, -0.02, -0.21, 0, -0.18)).uneven(0.008, 0.2, 5), cloth(color, 0.25), { cell: 0.07, error: 0.014, care: 0.3 });
}
/** Two rails and what holds them apart: the back of every wagon. */
export function chassis(b: Builder, from: number, to: number, y: number, apart = 0.42, look: Look = DARK, cross = 4): void {
  for (const s of [-1, 1]) timber(b, [s * apart, y, from], [s * apart, y, to], 0.12, 0.18, look);
  for (let k = 0; k < cross; k++) { const z = lerp(from + 0.12, to - 0.12, k / (cross - 1)); timber(b, [-apart - 0.1, y - 0.01, z], [apart + 0.1, y - 0.01, z], 0.1, 0.12, look); }
}
/** Half a ring of iron over a wheel, `w` wide, centred on x = 0. */
export function fender(b: Builder, r: number, w: number, look: Look, from = 0.12, to = 0.98): void {
  b.sheet((u, v) => { const a = lerp(from, to, v) * Math.PI, s = u * 2 - 1, own = r * (1 + 0.02 * Math.sin(v * 9)) - 0.05 * s * s; return [s * (w / 2), Math.sin(a) * own, Math.cos(a) * own]; }, b.far ? 2 : 4, b.far ? 7 : 10, 0.02, look, { ...look, color: 0x5a4438 });
}
/** The five petals the old round painted on what was its own, laid on a surface: `on` puts a point of the drawing there. Its foot at the origin. */
export function fan(b: Builder, size: number, color: number, on: (x: number, y: number) => P3, petals = 5): void {
  for (let k = 0; k < petals; k++) {
    const a = (k - (petals - 1) / 2) * (petals > 5 ? 0.42 : 0.52), long = size * (1 - 0.1 * Math.abs(k - (petals - 1) / 2)), wide = size * (petals > 5 ? 0.15 : 0.115);
    b.sheet((u, v) => { const t = 0.26 + v * 0.74, half = wide * Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.8, x = (u * 2 - 1) * half, y = t * long; return on(x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)); }, 2, b.far ? 3 : 6, 0.003, { color, kind: 'plain', wear: 0.25, ghost: true, front: true });
  }
}
export const lump = (w: number, h: number, d: number, seed = 1): Shape => ellipsoid(w / 2, h / 2, d / 2).uneven(Math.min(w, h, d) * 0.06, Math.max(w, d) * 0.4, seed, 2);
/** A striped canopy from the origin toward +z: three curved cloths and a scalloped hem. */
export function canopy(b: Builder, w: number, out: number, drop: number, a: number, c: number): void {
  const bands = Math.max(5, Math.round(w / 0.15) | 1), parts = b.far ? 1 : 2;
  for (let k = 0; k < bands; k++) {
    const x0 = (0.5 - k / bands) * w, x1 = (0.5 - (k + 1) / bands) * w, look = cloth(k % 2 ? c : a, 0.08), mid = (x0 + x1) / 2;
    b.sheet((u, v) => [lerp(x1, x0, u), -drop * v - 0.05 * Math.sin(v * Math.PI) - 0.02 * Math.sin(((lerp(x1, x0, u) / w) + 0.5) * Math.PI * 3) * v, v * out], parts, b.far ? 2 : 4, 0.012, look);
    b.sheet((u, v) => { const x = lerp(x1, x0, u), q = (x - mid) / (w / bands / 2); return [x, -drop - 0.02 * Math.sin(((x / w) + 0.5) * Math.PI * 3) - v * 0.12 * Math.sqrt(Math.max(0.12, 1 - q * q)), out + 0.004]; }, b.far ? 2 : 5, 1, 0.01, look);
  }
  b.tube([[-w / 2, -drop, out - 0.01], [w / 2, -drop, out - 0.01]], 0.02, 6, IRON);
  for (const s of [-1, 1]) b.tube([[s * w * 0.47, -drop - 0.16, 0.01], [s * w * 0.47, -drop, out - 0.02]], 0.014, 5, IRON);
}
/** A leaf of beaten copper, its foot at the origin, `long` toward +z, rising and then falling. `inside`: what looks at the sky. */
export function petal(b: Builder, long: number, wide: number, rise: number, fall: number, inside: number, outside: number): void {
  const at = (u: number, v: number): P3 => { const s = u * 2 - 1, half = wide * 0.5 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * v) ** 0.85) ** 0.75 + 0.015; return [s * half, long * (rise * Math.sin(v * 2.2) - fall * v * v) + 0.32 * s * s * half + 0.012 * Math.cos(s * 9), v * long * (1 - 0.12 * v)]; };
  const fine = long > 0.8;
  b.sheet(at, b.far ? 4 : fine ? 8 : 5, b.far ? 6 : fine ? 12 : 7, 0.022, { color: tinted(b, inside, 0.06), kind: 'copper', ghost: true }, { color: outside, kind: 'copper', ghost: true });
  b.tube(Array.from({ length: b.far ? 4 : 8 }, (_, k, all = b.far ? 3 : 7) => { const [x, y, z] = at(0.5, k / all); return [x, y - 0.02, z] as P3; }), (t) => long * 0.045 * (1 - 0.7 * t), 5, { color: outside, kind: 'copper', ghost: true });
}
