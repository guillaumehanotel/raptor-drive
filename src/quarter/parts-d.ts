import * as THREE from 'three';
import { boulder, ground, STONE, strata, tinted, worn } from '../architecture/clay/masonry';
import { box, capsule, carve, cylinder, ellipsoid, facets, fuse, lathe, meet, outline, prism, rect, torus, type Flat, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { flange, HUE, timber } from './fittings';

/** What the bar of waters, the old Water Company and the workshop of the fountain maker have in common. Same frame as fittings.ts. */
const TAU = Math.PI * 2;
export const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.12 }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.18, ghost: true }, ZINC: Look = { color: 0x9fa3a0, kind: 'metal', wear: 0.1 };

// --- Under the house ----------------------------------------------------------------------------------------------

/** What a house stands on, down to where the street may slope: from x0 to x1, from z0 (behind) to z1. */
export function footing(b: Builder, x0: number, x1: number, z0: number, z1: number, look: Look, top = 0.02): void {
  b.at([(x0 + x1) / 2, -1.5, (z0 + z1) / 2], 0, () => b.box(x1 - x0, 1.5 + top, z1 - z0, { ...look, bevel: 0.05, soft: true }));
}
/** Sand the wind has left against something: along x, its high side toward -z. */
export function drift(b: Builder, w: number, h: number, d: number, color = 0xc99a63): void {
  b.clay(ellipsoid(w / 2, h, d).uneven(0.05, 0.5, Math.floor(b.random() * 99), 2), { color, kind: 'sand', ghost: true }, { cell: 0.09, error: 0.012, care: 0.5, floor: -0.06, among: ground() });
}
/** Planks laid along x, side by side toward -z, their tops at y = 0. `gone`: share of what has broken off at their ends. */
export function deck(b: Builder, x0: number, x1: number, deep: number, look: Look = { ...WOOD, wear: 0.3 }, each = 0.2): void {
  const count = Math.round(deep / each), step = deep / count;
  for (let k = 0; k < count; k++) {
    // Two lengths a row, their joint never where the last one was.
    const cut = x0 + (x1 - x0) * b.between(0.25, 0.75);
    for (const [a, c] of [[x0 - b.between(0, 0.09), cut - 0.006], [cut + 0.006, x1 + b.between(0, 0.06)]]) b.at([(a + c) / 2, -0.07 + b.between(-0.006, 0.006), -(k + 0.5) * step], b.between(-0.003, 0.003), () => b.box(c - a, 0.07, step - 0.014, { ...look, color: tinted(b, look.color, 0.1), kind: 'wood', bevel: 0.016, soft: true }), b.between(-0.008, 0.008), 0);
  }
}

/** Dressed stones side by side along x, centred, their tops at y = `h`: larger and cleaner than `coping`, seen from farther. */
export function band(b: Builder, w: number, h: number, wide: number, look: Look, each = 1.25): void {
  const count = Math.max(1, Math.round(w / each)), step = w / count;
  for (let k = 0; k < count; k++) b.at([(k + 0.5) * step - w / 2, b.between(-0.005, 0.005), 0], b.between(-0.008, 0.008), () => ashlar(b, step - 0.014, h, wide, look));
}
/** One dressed block standing on y = 0. */
export function ashlar(b: Builder, w: number, h: number, d: number, look: Look, round = 0.03, bites = 2): void {
  b.clay(worn(b, box(w, h * b.between(0.98, 1.02), d + b.between(-0.012, 0.012), Math.min(round, h * 0.3)), { bites, deep: 0.035, uneven: 0.005, nicks: 1 }), { ...look, color: tinted(b, look.color, 0.06) }, { cell: Math.min(0.085, h / 3), error: 0.014, care: 0.2, bump: 0.05 });
}

// --- Left at the door ---------------------------------------------------------------------------------------------

/** One boot, its toe toward +z, 30 cm high: a stamp for each leather. */
export function boot(b: Builder, color: number, size = 1): void {
  b.at([0, 0, 0], 0, () => b.stamp(`boot ${color}`, (s) => {
    const leg = lathe(outline([[0, 0.05], [0.062, 0.05], [0.058, 0.13], [0.07, 0.24], [0.082, 0.31], [0, 0.31]])), foot = capsule([0, 0.062, 0.02], [0, 0.044, 0.175], 0.062, 0.04), upper = fuse(0.03, leg, foot);
    s.clay(carve(0.006, meet(0.004, upper, box(1, 1, 1).at(0, 0.016, 0)), lathe(outline([[0, 0.2], [0.04, 0.2], [0.058, 0.33], [0, 0.33]]))).uneven(0.004, 0.09, 3), (_, y) => ({ color: y > 0.285 ? new THREE.Color(color).multiplyScalar(1.35).getHex() : color, kind: 'plain', wear: 0.2, ghost: true }), { cell: 0.014, error: 0.003, care: 0.4 });
    s.clay(fuse(0, meet(0.004, capsule([0, 0.03, 0.02], [0, 0.03, 0.18], 0.068, 0.046), box(1, 0.024, 1).at(0, 0.004, 0)), box(0.1, 0.034, 0.07, 0.008).at(0, 0, -0.022)), { color: 0x3a2519, kind: 'plain', ghost: true }, { cell: 0.02, error: 0.003, care: 0.4 });
  }), 0, 0, size);
}
export function boots(b: Builder, color: number, size = 1, apart = 0.17): void {
  for (const s of [-1, 1]) b.at([(s * apart * size) / 2, 0, b.between(-0.03, 0.03)], s * b.between(0.02, 0.2), () => boot(b, color, size));
}
/** A sock for a root: five toes, hung by its top at y = 0. */
export function sock(b: Builder, color: number, stripe: number, size = 1): void {
  b.at([0, 0, 0], 0, () => {
    const toes = Array.from({ length: 5 }, (_, k) => { const a = -0.75 + k * 0.375; return capsule([0, -0.27, 0], [Math.sin(a) * 0.15, -0.27 - Math.cos(a) * 0.15, 0], 0.036, 0.016); });
    b.clay(fuse(0.012, capsule([0, -0.03, 0], [0, -0.25, 0], 0.055, 0.05), ...toes).uneven(0.006, 0.08, Math.floor(b.random() * 50)), (_, y) => ({ color: y < -0.29 || Math.abs(y + 0.09) < 0.025 ? stripe : color, kind: 'cloth', ghost: true }), { cell: 0.018, error: 0.003, care: 0.4 });
    b.box(0.03, 0.05, 0.03, { color: 0x9a6638, kind: 'wood', ghost: true, fine: true });
  }, 0, 0, [size, size, size * 0.45]);
}
/** Felt or straw, its brim curled: set on something. */
export function hat(b: Builder, color: number, r = 0.2, band = 0x3a2519): void {
  b.sheet((u, v) => { const a = u * TAU, own = r * (0.5 + 0.55 * v); return [Math.cos(a) * own * 0.92, 0.02 + 0.09 * v * v * Math.cos(a) ** 2 - 0.02 * v, -Math.sin(a) * own * 1.12]; }, 22, 4, 0.014, { color, kind: 'cloth', wear: 0.2, ghost: true });
  b.lathe([[r * 0.56, 0], [r * 0.54, r * 0.42], [r * 0.44, r * 0.66], [r * 0.2, r * 0.6], [0, r * 0.56]], 16, { color, kind: 'cloth', wear: 0.2, ghost: true });
  b.lathe([[r * 0.575, r * 0.03], [r * 0.565, r * 0.2]], 16, { color: band, kind: 'cloth', ghost: true });
}

// --- For drinking -------------------------------------------------------------------------------------------------

/** A stool turned out of one trunk, its seat hollowed by those who come every day. */
export function stool(b: Builder, h = 0.62, r = 0.18): void {
  b.stamp(`stool ${h} ${r}`, (s) => {
    s.clay(carve(0.02, cylinder(r, 0.075, 0.025).at(0, h - 0.075, 0), ellipsoid(r * 0.8, 0.03, r * 0.8).at(0, h + 0.008, 0)).uneven(0.004, 0.12, 2), { color: 0x9a6638, kind: 'wood', wear: 0.1 }, { cell: 0.03, error: 0.004, care: 0.4 });
    for (let k = 0; k < 4; k++) { const a = (k / 4 + 0.125) * TAU, foot: P3 = [Math.cos(a) * r * 1.15, 0, Math.sin(a) * r * 1.15], top: P3 = [Math.cos(a) * r * 0.62, h - 0.06, Math.sin(a) * r * 0.62]; s.tube([foot, top], (t) => 0.03 - 0.006 * t, 7, { ...WOOD, ghost: true }); const n = ((k + 1) / 4 + 0.125) * TAU, q = 0.32 + (k % 2) * 0.12, at = (c: number): P3 => { const f = r * (1.15 - 0.53 * q); return [Math.cos(c) * f, h * q, Math.sin(c) * f]; }; s.tube([at(a), at(n)], 0.016, 6, { ...WOOD, ghost: true }); }
  });
}
/** Thick glass blown in the street, a tap at its foot. `water`: its tint; `full`: 0..1. */
export function demijohn(b: Builder, h: number, r: number, water: number, full = 0.6): void {
  const line = h * 0.76 * full, form = (t: number): number => r * (t < 0.12 ? 0.86 + 0.14 * Math.sin((t / 0.12) * 1.57) : t < 0.62 ? 1 : 1 - 0.7 * ((t - 0.62) / 0.2) ** 1.6), wall: P2[] = [];
  for (let k = 0; k <= 14; k++) { const t = (k / 14) * 0.8; wall.push([form(t), t * h]); }
  const low = wall.filter(([, y]) => y < line), high = wall.filter(([, y]) => y > line), at: P2 = [form(line / h), line], pale = new THREE.Color(water).lerp(new THREE.Color(0xdfe9dc), 0.5).getHex();
  b.lathe([[0, 0], ...low, at], 18, { color: water, kind: 'glass', wear: -0.2 });
  b.lathe([at, ...high, [r * 0.3, h * 0.84], [r * 0.3, h * 0.92], [r * 0.38, h * 0.93], [r * 0.38, h * 0.97], [r * 0.24, h * 0.97], [r * 0.24, h * 0.86]], 18, { color: 0xb9c9bd, kind: 'glass', wear: -0.2, ghost: true });
  b.lathe([[at[0] + 0.001, line - 0.012], [at[0] + 0.004, line], [at[0] + 0.001, line + 0.01]], 24, { color: pale, kind: 'plain', ghost: true, fine: true });
  // A band of light down the left side: what tells glass from a painted pot.
  b.sheet((u, v) => { const t = 0.16 + 0.46 * v, a = -0.75 + (u - 0.5) * 0.16, own = form(t) + 0.004; return [Math.sin(a) * own, t * h, Math.cos(a) * own]; }, 2, 8, 0.002, { color: 0xf6fbf2, kind: 'plain', ghost: true, fine: true });
  tap(b, [0, h * 0.13, r * 0.97], 0.6);
}
/** A brass tap that looks at the street. */
export function tap(b: Builder, at: P3, size = 1, handle: number = HUE.hand): void {
  const brass: Look = { color: HUE.brass, kind: 'metal', wear: 0.05, ghost: true };
  b.at(at, 0, () => {
    b.tube(curve([[0, 0, -0.02], [0, 0, 0.09], [0, -0.01, 0.15], [0, -0.075, 0.165]], 10), 0.026, 9, brass);
    b.tube([[0, 0.0, 0.075], [0, 0.075, 0.075]], 0.017, 7, brass);
    b.tube([[-0.055, 0.08, 0.075], [0.055, 0.08, 0.075]], 0.015, 7, { ...brass, color: handle });
    b.lathe([[0.036, 0], [0.04, 0.012], [0.03, 0.02]], 10, brass);
  }, 0, 0, size);
}
/** A cup of thick glass or of tin, upright on y = 0. */
export function cup(b: Builder, r = 0.045, h = 0.11, color = 0xb9c9bd, water?: number): void {
  b.lathe([[r * 0.78, 0], [r, h], [r * 0.86, h], [r * 0.7, h * 0.7]], 10, { color, kind: color === 0xb9c9bd ? 'glass' : 'metal', ghost: true });
  if (water !== undefined) b.at([0, h * 0.78, 0], 0, () => b.lathe([[r * 0.88, 0], [0, 0.002]], 10, { color: water, kind: 'glass', ghost: true }));
}

// --- Rock ---------------------------------------------------------------------------------------------------------

/** A rock the water goes through, in its net of rope, hung from (0, hang, 0). Its middle is the origin. */
export function hungRock(b: Builder, r: number, hang: number, look: Look): void {
  const seed = Math.floor(b.random() * 99), planes: [number, number, number, number][] = Array.from({ length: 11 }, (_, k) => { const y = 1 - (2 * (k + 0.5)) / 11, a = k * 2.399 + seed, f = Math.sqrt(1 - y * y); return [Math.cos(a) * f, y, Math.sin(a) * f, r * b.between(0.72, 0.98)]; });
  b.clay(meet(0.02, facets(planes, [-r, -r, -r, r, r, r]), ellipsoid(r * 1.12, r * 1.12, r * 1.12)).uneven(r * 0.05, r * 0.4, seed, 2), look, { cell: Math.max(0.035, r / 7), error: r * 0.012, care: 0.5 });
  const rope: Look = { color: 0x7a5a38, kind: 'straw', ghost: true };
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3, path: P3[] = [[0, hang, 0], [Math.cos(a) * r * 0.3, r + (hang - r) * 0.35, Math.sin(a) * r * 0.3]]; for (let j = 0; j <= 7; j++) { const t = 0.5 + (j / 7) * 2.4; path.push([Math.cos(a) * Math.sin(t) * r * 1.03, Math.cos(t) * r * 1.03, Math.sin(a) * Math.sin(t) * r * 1.03]); } b.tube(path, 0.009, 5, rope); }
  for (const y of [-0.45, 0.3]) b.tube(Array.from({ length: 19 }, (_, k) => { const a = (k / 18) * TAU, f = Math.sqrt(1 - y * y) * r * 1.04; return [Math.cos(a) * f, y * r, Math.sin(a) * f] as P3; }), 0.009, 5, rope, false);
}
/** A rock as large as a room, in beds, its foot flat. Stands on y = 0. */
export function sourceRock(b: Builder, w: number, h: number, d: number, tints: number[]): void {
  const seed = Math.floor(b.random() * 99), planes: [number, number, number, number][] = [];
  for (let k = 0; k < 19; k++) { const y = 0.95 - (1.6 * k) / 19, a = k * 2.399 + 0.6, f = Math.sqrt(Math.max(0, 1 - y * y)); planes.push([Math.cos(a) * f, y, Math.sin(a) * f, Math.hypot((Math.cos(a) * f * w) / 2, (y * h) / 2, (Math.sin(a) * f * d) / 2) * b.between(0.86, 1.08)]); }
  const beds = [-0.1]; for (let y = -0.1, k = 0; y < h * 1.2; k++) beds.push((y += h * (k % 3 === 1 ? 0.07 : b.between(0.15, 0.28))));
  const own = meet(0.05, facets(planes, [-w, -h, -d, w, h, d]), box(w, h * 0.98, d, 0.25).taper(0.1).at(0, -h * 0.5, 0)).at(0, h * 0.46, 0), cuts = beds.slice(1, -1).map((y) => torus(w * 0.56, 0.05).at(0, y, 0));
  b.clay(carve(0.05, own, ...cuts).uneven(0.055, 0.5, seed, 3, 2.4), strata(beds, tints, { color: 0, kind: 'rock', wear: 0 }), { cell: 0.09, error: 0.01, floor: 0 });
}

// --- Metal --------------------------------------------------------------------------------------------------------

/** A gutter of folded zinc along x, `w` wide, open on top: its lip at y = 0, the water a little under. Centred. */
export function gutter(b: Builder, long: number, w = 0.3, deep = 0.17, water: number | null = 0x5fa9a4): void {
  const at = (u: number, v: number): P3 => { const a = Math.PI * (1 - v), s = 0.004 * Math.sin(u * long * 5); return [(u - 0.5) * long, -(Math.abs(Math.sin(a)) ** 0.7) * deep + s, -Math.cos(a) * (w / 2) + s]; };
  b.sheet((u, v) => at(u, 1 - v), Math.ceil(long / 0.4), 12, 0.012, ZINC, { ...ZINC, color: 0x7f8582 });
  for (const s of [-1, 1]) b.tube(Array.from({ length: 9 }, (_, k) => [(k / 8 - 0.5) * long, 0.004 * Math.sin(k * 2.1), (s * w) / 2] as P3), 0.016, 7, { ...ZINC, ghost: true });
  if (water !== null) b.at([0, -deep * 0.42, 0], 0, () => b.slab(rectangle(long - 0.04, w * 0.9), 0.004, { color: water, kind: 'water', ghost: true, front: true, bevel: 0 }), -Math.PI / 2);
  // Soldered in lengths.
  for (let k = 1, n = Math.round(long / 1.1); k < n; k++) b.tube(Array.from({ length: 9 }, (_, j) => { const [x, y, z] = at(k / n, j / 8); return [x, y - 0.012, z * 1.05] as P3; }), 0.014, 6, { ...ZINC, color: 0xb9b6a8, ghost: true, fine: true });
}
/** The pipe wrench of Marthe: 0.9 m, red once. Its jaw up, along y, flat in the xy plane; the middle of its jaw at the origin. */
const rod = (x: number, y: number, x0: number, y0: number, x1: number, y1: number, r: number, end: number): number => { const u = x1 - x0, v = y1 - y0, t = Math.min(1, Math.max(0, ((x - x0) * u + (y - y0) * v) / (u * u + v * v))); return Math.hypot(x - x0 - u * t, y - y0 - v * t) - r - (end - r) * t; };
export const WRENCH: Flat[] = [
  { box: [-0.13, -0.8, 0.18, 0.27], d: (x, y) => Math.min(rod(x, y, -0.06, -0.08, -0.075, 0.12, 0.036, 0.04), rod(x, y, -0.075, 0.12, 0.0, 0.2, 0.04, 0.05), rod(x, y, 0.0, 0.2, 0.13, 0.13, 0.05, 0.016), rod(x, y, -0.05, -0.11, 0.1, -0.06, 0.05, 0.026), rod(x, y, -0.05, -0.11, -0.03, -0.62, 0.03, 0.04), Math.abs(Math.hypot(x + 0.027, y + 0.7) - 0.056) - 0.024) },
];
export function wrench(b: Builder, color = 0xa8432e): void {
  b.clay(prism(WRENCH[0], -0.028, 0.028, 0.012).uneven(0.003, 0.1, 4), (_, y) => ({ color: y > -0.13 ? 0x6d625b : color, kind: 'metal', wear: 0.25, ghost: true }), { cell: 0.018, error: 0.003, care: 0.3 });
  b.at([-0.045, -0.02, 0], 0, () => b.lathe([[0.045, -0.02], [0.05, -0.01], [0.05, 0.01], [0.045, 0.02]], 10, { color: HUE.brass, kind: 'metal', ghost: true }));
}
/** A leaf of beaten copper with its ribs, held at its foot: `long` out along +z, rising then falling. `thin`: the sun comes through it. */
export function petal(b: Builder, long: number, wide: number, rise: number, fall: number, tint = 0, thin = false): void {
  const width = (v: number) => wide * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v) ** 1.35) ** 0.75 + 0.05, form = (u: number, v: number): P3 => { const x = (u - 0.5) * width(v), t = v; return [x, rise * Math.sin(t * 1.75) - fall * t * t + 0.55 * (x * x) / Math.max(0.2, wide) + 0.018 * Math.cos(u * 18), long * t * (1 - 0.04 * Math.cos((u - 0.5) * 5))]; };
  const green = tinted(b, tint || HUE.copper, 0.06);
  b.sheet((u, v) => form(1 - u, v), 10, 14, 0.028, { color: green, kind: 'copper', wear: 0.2 }, thin ? { color: tinted(b, 0x5fae9c, 0.06), kind: 'cloth', wear: 0.05 } : { color: HUE.oxide, kind: 'copper', wear: 0.1 });
  for (const k of [-0.32, 0, 0.32]) b.tube(Array.from({ length: 12 }, (_, j) => { const v = 0.02 + (j / 11) * (k ? 0.8 : 0.97), [x, y, z] = form(0.5 + k * (0.25 + 0.75 * v), v); return [x, y - 0.035, z] as P3; }), (t) => 0.03 * (1 - 0.6 * t), 6, { color: HUE.oxide, kind: 'copper', ghost: true });
}
/** One of the `n` panes of a dish that gathers the rain, as the great collector does: glass between ribs of brass, its outer edge a lobe. In the frame of the dish, whose middle is the origin. */
export function pane(b: Builder, k: number, n: number, r: number, rise: number): void {
  const from = 0.09 * r, form = (u: number, v: number): P3 => { const a = ((k + u) / n) * TAU, lobe = 1 + 0.07 * Math.sin(u * Math.PI) * v, own = (from + (r - from) * v) * lobe; return [Math.sin(a) * own, rise * (v ** 1.7) - 0.05 * Math.max(0, v - 0.8) * 5, Math.cos(a) * own]; };
  b.sheet((u, v) => form(u, 1 - v), 6, 7, 0.022, { color: HUE.copper, kind: 'copper', wear: 0.2 }, { color: tinted(b, 0x86d2c2, 0.05), kind: 'glass', wear: 0.05 });
  const rib: Look = { color: 0x9a7440, kind: 'metal', wear: 0.15, ghost: true };
  for (const u of [0, 0.5, 1]) if (u || k === 0) b.tube(Array.from({ length: 8 }, (_, j) => { const [x, y, z] = form(u, j / 7); return [x, y - 0.035, z] as P3; }), (t) => (u === 0.5 ? 0.017 : 0.03) * (1.25 - 0.5 * t), 6, rib);
  b.tube(Array.from({ length: 7 }, (_, j) => { const [x, y, z] = form(j / 6, 1); return [x, y - 0.012, z] as P3; }), 0.026, 6, rib);
  b.tube(Array.from({ length: 5 }, (_, j) => { const [x, y, z] = form(j / 4, 0.55); return [x, y - 0.034, z] as P3; }), 0.013, 5, { ...rib, fine: true });
}
/** A sheet of rusty iron with waves, laid down a slope: `w` across, `run` out, `drop` down. From y = 0 at the wall. */
export function tin(b: Builder, w: number, run: number, drop: number, color: number, wave = 0.1): void {
  const bend = b.between(-0.02, 0.05), curl = b.between(0, 0.05);
  b.sheet((u, v) => [(0.5 - u) * w, -drop * v + 0.018 * Math.cos(((u * w) / wave) * TAU) + bend * Math.sin(v * 3.1) + curl * v ** 6 * Math.sin(u * 4), run * v], Math.max(8, Math.round((w / wave) * 6)), 5, 0.008, { color, kind: 'metal', wear: 0.45 }, { color: 0x6a4433, kind: 'metal', wear: 0.4 });
}
/** Hoops of brass about a pipe that lies along +z. */
export function collar(b: Builder, at: P3, way: P3, r: number, look: Look = { color: HUE.brass, kind: 'metal', wear: 0.1 }): void { flange(b, at, new THREE.Vector3(...way).normalize(), r, look); }

/** Drops caught in the air, one under the other. */
export function drip(b: Builder, from: number, to: number, color = 0x8fc3bf): void {
  for (let y = from, k = 0; y > to; k++) { const long = 0.022 + 0.012 * (k % 3); b.at([0, y, 0], 0, () => b.lathe([[0, -long], [0.008, -long * 0.4], [0.004, long * 0.4], [0, long]], 6, { color, kind: 'glass', ghost: true, fine: true })); y -= 0.09 + 0.05 * k; }
}
export { boulder, cylinder, rect, STONE, timber, worn };
export type { Flat, Shape };

// --- Left in the queue --------------------------------------------------------------------------------------------

/** A tile of clay a customer has signed with a foot: five roots. Stands in the xy plane about the origin, its back at z = 0. */
export function footprint(b: Builder, kind: number, side = 0.42): void {
  b.stamp(`footprint ${kind % 5} ${side}`, (s) => {
    const spread = [0.46, 0.36, 0.52, 0.42, 0.4][kind % 5], long = [0.5, 0.56, 0.42, 0.52, 0.47][kind % 5], heel = [0.15, 0.1, 0.18, 0.12, 0.14][kind % 5], lean = [0.1, -0.12, 0.05, -0.05, 0.2][kind % 5];
    const toes: Shape[] = Array.from({ length: 5 }, (_, k) => { const a = (k - 2) * spread + lean, l = long * (1 - 0.1 * Math.abs(k - 2)); return capsule([0, -0.2 * side, 0], [Math.sin(a) * l * side, (-0.2 + Math.cos(a) * l * 1.1) * side, 0], heel * side * 0.5, side * 0.036); });
    s.clay(carve(0.007, box(side, side, 0.07, 0.02).at(0, -side / 2, 0.035), fuse(0.012, ellipsoid(heel * side * 1.1, heel * side * 1.3, 0.05).at(0, -0.24 * side, 0), ...toes).at(0, 0, 0.072)), (_, __, z) => ({ color: z > 0.055 ? [0xdba27c, 0xe6b592, 0xcf9270, 0xdfaa86, 0xd59b76][kind % 5] : 0x8a5440, kind: 'terracotta', ghost: true }), { cell: 0.028, error: 0.0045, care: 0.35 });
  });
}
/** A case of thick card, its corners in leather, tied with string. */
export function suitcase(b: Builder, w = 0.52, h = 0.36, d = 0.17, color = 0x8b5a3a): void {
  b.at([0, 0, 0], 0, () => b.slab(rectangle(w, h, 0.05, 0, h / 2), d, { color, kind: 'cloth', wear: 0.3, bevel: 0.03, soft: true }));
  for (const s of [-1, 1]) for (const y of [0.05, h - 0.05]) b.at([s * (w / 2 - 0.045), y, d / 2], 0, () => b.box(0.1, 0.1, d + 0.012, { color: 0x4e3326, kind: 'plain', bevel: 0.02, soft: true, ghost: true }, 0), 0, 0, [1, 1, 1]);
  for (const x of [-0.13, 0.15]) b.tube([[x, -0.002, -0.006], [x, h + 0.006, -0.006], [x + 0.01, h + 0.006, d + 0.006], [x + 0.01, 0, d + 0.006]], 0.009, 5, { color: 0xc9b083, kind: 'straw', ghost: true });
  b.tube(curve([[-0.08, h, d / 2], [-0.06, h + 0.05, d / 2], [0.06, h + 0.05, d / 2], [0.08, h, d / 2]], 8), 0.014, 6, { color: 0x4e3326, kind: 'plain', ghost: true });
}
/** A chair with a straw seat, looking along +z. */
export function chair(b: Builder, color = 0x6f8a84): void {
  const look: Look = { color, kind: 'wood', wear: 0.35, ghost: true };
  for (const x of [-0.17, 0.17]) { b.tube([[x, 0, 0.16], [x * 0.96, 0.4, 0.15]], 0.02, 7, look); b.tube([[x, 0, -0.17], [x, 0.4, -0.16], [x * 1.04, 0.86, -0.24]], 0.021, 7, look); }
  for (const y of [0.52, 0.66, 0.8]) b.sheet((u, v) => [(0.5 - u) * 0.35, y + (v - 0.5) * 0.07 + 0.012 * Math.sin(u * 3.14), -0.18 - (y - 0.4) * 0.17 - 0.03 * Math.sin(u * 3.14)], 5, 1, 0.018, look);
  for (const [a, c] of [[[-0.17, 0.2, 0.155], [0.17, 0.2, 0.155]], [[-0.17, 0.24, 0.155], [-0.17, 0.24, -0.165]], [[0.17, 0.24, 0.155], [0.17, 0.24, -0.165]]] as [P3, P3][]) b.tube([a, c], 0.013, 6, look);
  b.at([0, 0.385, 0], 0, () => b.box(0.38, 0.045, 0.36, { color: 0xc09a5c, kind: 'straw', bevel: 0.018, soft: true }));
}
/** A can with a long neck, its rose toward +x. */
export function wateringCan(b: Builder, color = 0x7f9a90): void {
  const look: Look = { color, kind: 'metal', wear: 0.35, ghost: true };
  b.lathe([[0.125, 0], [0.13, 0.02], [0.115, 0.24], [0.12, 0.25], [0.1, 0.24], [0, 0.2]], 16, { ...look, ghost: false });
  b.tube(curve([[0.1, 0.06, 0], [0.24, 0.16, 0], [0.38, 0.33, 0]], 8), (t) => 0.026 - 0.01 * t, 8, look);
  b.at([0.385, 0.335, 0], 0, () => b.lathe([[0.014, -0.03], [0.055, 0.03], [0.05, 0.036], [0, 0.04]], 12, look), 0, -0.85);
  b.tube(curve([[-0.11, 0.05, 0], [-0.24, 0.12, 0], [-0.2, 0.34, 0], [0, 0.38, 0], [0.09, 0.24, 0]], 14), 0.012, 6, look);
}
/** A column of a cactus and its arms, in a pot too small for it. `h`: m, of the plant. */
export function pottedCactus(b: Builder, h: number, r = 0.13, color = 0x6f8d52): void {
  b.lathe([[r * 1.0, 0], [r * 1.35, 0.24], [r * 1.5, 0.25], [r * 1.5, 0.3], [r * 1.3, 0.3], [0, 0.27]], 16, { color: 0xb0623f, kind: 'terracotta', wear: 0.2 });
  const rib = (r0: number, y0: number, y1: number, x = 0, z = 0) => b.sheet((u, v) => { const a = u * TAU, t = v, own = r0 * (1 + 0.13 * Math.cos(a * 9)) * Math.min(1, Math.sqrt(Math.max(0, 1 - ((Math.max(0, t - 0.86) / 0.14) ** 2)))) * (0.9 + 0.1 * Math.sin(t * 9)); return [x + Math.sin(a) * own, y0 + (y1 - y0) * t, z + Math.cos(a) * own]; }, 27, 8, 0.004, { color, kind: 'plain', wear: 0.1 }, { color, kind: 'plain' }, (u) => (Math.cos(u * TAU * 9) > 0.55 ? 0x93a868 : Math.cos(u * TAU * 9) < -0.6 ? 0x4d6a3e : color));
  rib(r, 0.26, 0.26 + h);
  for (const [s, y, up] of [[1, 0.42, 0.42], [-1, 0.58, 0.3]] as const) { b.clay(capsule([s * r * 0.8, 0.26 + h * y, 0], [s * r * 2.1, 0.3 + h * y, 0], r * 0.5), { color, kind: 'plain', ghost: true }, { cell: 0.03, error: 0.004 }); rib(r * 0.6, 0.28 + h * y - 0.03, 0.28 + h * (y + up), s * r * 2.15); }
  b.bud([0.02, 0.24 + h, 0.02], r * 0.32, 0.09, 0xd8587e); b.bud([-r * 2.15 + 0.02, 0.28 + h * 0.88 - 0.01, 0.01], r * 0.26, 0.07, 0xe79ab0);
}
/** A post of brass for a rope. Returns nothing: the rope is drawn from (0, 0.72, 0). */
export function ropePost(b: Builder): void {
  b.lathe([[0.14, 0], [0.14, 0.025], [0.05, 0.05], [0.024, 0.09], [0.022, 0.66], [0.036, 0.68], [0.036, 0.74], [0.02, 0.76], [0.042, 0.81], [0.03, 0.855], [0, 0.87]], 14, { color: 0xc6963c, kind: 'metal', wear: 0.15 });
}
export const rope = (b: Builder, from: P3, to: P3, sag = 0.16, color = 0x7d4a52): void => b.tube(Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t] as P3; }), 0.022, 7, { color, kind: 'cloth', wear: 0.2, ghost: true });
