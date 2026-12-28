import * as THREE from 'three';
import { adobeShape, ground, painted, stone, tinted, type Adobe } from '../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse, type Shape } from '../architecture/clay/sdf';
import { curve, type Builder, type Clay, type Look, type P2, type P3, type Tone } from '../architecture/mesh';
import { foliage, HUE, timber } from './fittings';

/** Hardware shared by the depot, the pruning salon, the grocer of earths and the Rest. Each piece in its own frame, y up. */
const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.12, ghost: true }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.18, ghost: true }, TAU = Math.PI * 2;

/** `adobe` with more than one coat: each of `coats` keeps to its own shape, the first one wins. */
export function walls(b: Builder, plan: Adobe, coats: { in: Shape; look: Look | Tone }[] = []): void {
  const seed = Math.floor(b.random() * 997), { shape, scars, tools } = adobeShape(plan, seed), zones: NonNullable<Clay['zones']> = [];
  if (scars) zones.push({ in: scars, look: plan.bare ?? { color: 0xb4553c, kind: 'brick' } });
  if (plan.foot) zones.push({ in: painted(plan.foot.h, seed), look: plan.foot.look });
  if (plan.reveal && tools) zones.push({ in: tools.grow(0.012), look: plan.reveal });
  b.clay(shape, plan.look, { cell: plan.cell ?? 0.08, error: (plan.cell ?? 0.08) * 0.09, zones: [...zones, ...coats], among: ground(), floor: -0.12 });
}

export interface Roof {
  /** m, along the slope seen from above, and how much it comes down. */
  run: number; drop: number;
  /** m, how much its back has sunk in the middle. */
  sag?: number;
  /** m, how much lower the eave is at an end: a corner that has given way. `u`: 0..1 along x. */
  droop?: (u: number, t: number) => number;
  color?: number;
  /** Tiles that came from another roof. */
  other?: number; share?: number;
  tile?: number; step?: number; moss?: number;
  /** m between two rafters, 0 = none; how thick; how far they pass the tiles; where they start, 0..1 down the slope. */
  rafters?: number; thick?: number; past?: number; from?: number;
  ridge?: boolean;
  /** m, the board on the ends of the rafters, under the first tiles. */
  board?: number;
}
/** Big round tiles by hand on a roof that has moved: from y = 0 at its back down along +z, over boards and heavy rafters. */
export function roofing(b: Builder, w: number, { run, drop, sag = 0.08, droop = () => 0, color = HUE.tile, other = HUE.tile, share = 0.06, tile = 0.3, step = 0.46, moss = 0.2, rafters = 0.62, thick = 0.13, past = 0.12, from = 0, ridge = true, board = 0.15 }: Roof): void {
  const long = Math.hypot(run, drop), cols = Math.round(w / tile), rows = Math.ceil(long / step), phase = b.random() * 9, green = new THREE.Color(HUE.moss), own = new THREE.Color();
  const lie = (u: number, t: number): number => -drop * t - sag * Math.sin(u * Math.PI) * (1 - 0.4 * t) - droop(u, t) + 0.018 * Math.sin(u * w * 1.7 + phase) + 0.012 * Math.sin(t * 9 + u * w);
  b.sheet((u, v) => [(u - 0.5) * w, lie(u, 1 - v) - 0.05, (1 - v) * run], Math.round(w / 0.6), 6, 0.05, { ...WOOD, color: HUE.dark, ghost: false });
  for (let row = 0; row < rows; row++) for (let k = 0; k < cols; k++) {
    const last = row === rows - 1;
    if (b.random() < 0.012 && !last) continue;
    const u = (k + 0.5) / cols, t = Math.min(1, (row + 0.5) / rows), lean = Math.atan2(lie(u, t - 0.04) - lie(u, t + 0.04), 0.08 * run), roll = Math.atan2(lie(u + 0.01, t) - lie(u - 0.01, t), 0.02 * w), r = (w / cols) * 0.57, out = last ? 0.07 : 0, slid = b.random() < 0.03 ? 0.07 : 0;
    const tone = own.setHex(tinted(b, b.random() < share ? other : color, 0.17)).lerp(green, b.random() < moss ? b.between(0.15, 0.6) : 0).getHex();
    b.at([(u - 0.5) * w + b.between(-0.014, 0.014), lie(u, t) + 0.012 + b.between(0, 0.014), t * run + out + slid], b.between(-0.05, 0.05), () => b.sheet((p, q) => { const a = (0.02 + p * 0.96) * Math.PI, wide = r * (0.84 + 0.18 * q); return [Math.cos(a) * wide, Math.sin(a) * wide * 0.74 - 0.045, (q - 0.5) * (step + 0.12)]; }, b.far ? 2 : last ? 6 : 4, 1, last ? 0.034 : 0.024, { color: tone, kind: 'terracotta', wear: 0.12, ghost: true }), lean + 0.05, roll);
  }
  if (ridge) for (let k = 0, n = Math.round(w / 0.42); k < n; k++) { const u = (k + 0.5) / n; b.at([(u - 0.5) * w, lie(u, 0) + 0.05, 0.02], b.between(-0.05, 0.05), () => b.sheet((p, q) => { const a = (0.02 + p * 0.96) * Math.PI, wide = 0.15 * (0.9 + 0.12 * q); return [(q - 0.5) * 0.5, Math.sin(a) * wide * 0.9 - 0.02, -Math.cos(a) * wide * 1.2]; }, 1, 6, 0.03, { color: tinted(b, color, 0.14), kind: 'terracotta', wear: 0.1, ghost: true })); }
  // Mortar closes the mouths of the tiles; the board carries them.
  b.tube(Array.from({ length: 25 }, (_, k) => [(k / 24 - 0.5) * (w - 0.06), lie(k / 24, 1) + 0.0, run - 0.02] as P3), 0.07, 5, { color: 0x5c4636, kind: 'plaster', ghost: true });
  if (board) b.sheet((u, v) => [(0.5 - u) * w, lie(1 - u, 1) - 0.07 - v * board, run + 0.03 - 0.02 * v], 24, 1, 0.07, WOOD);
  if (rafters) for (let k = 0, n = Math.max(2, Math.round(w / rafters)); k < n; k++) {
    const u = (k + 0.5 + b.between(-0.05, 0.05)) / n, low = thick * 0.6 + 0.09 + board * 0.75, end = 1 + (past + b.between(-0.03, 0.05)) / run;
    timber(b, [(u - 0.5) * w, lie(u, from) - low, from * run], [(u - 0.5) * w, lie(u, 1) - low - (end - 1) * drop, end * run], thick, thick * 1.2, WOOD);
  }
}

/** Stuffed, sat on every day: a hollow in its middle. Lies on y = 0. */
export function cushion(b: Builder, w = 0.5, d = 0.42, h = 0.12, color: number = HUE.red, band: number = HUE.chevron): void {
  b.clay(carve(0.05, box(w, h, d, h * 0.48).uneven(0.012, 0.16, Math.floor(b.random() * 99)), ellipsoid(w * 0.3, h * 0.3, d * 0.3).at(0, h * 1.12, 0)), (x) => ({ color: Math.abs(Math.abs(x) - w * 0.3) < 0.026 ? band : color, kind: 'cloth', wear: 0.18, ghost: true }), { cell: 0.03, error: 0.004, care: 0.5, floor: 0 });
}
/** Hangs between two points by its own weight. */
export function rope(b: Builder, from: P3, to: P3, sag = 0.2, r = 0.012, look: Look = { color: 0xb08a55, kind: 'straw' }): (t: number) => P3 {
  const at = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  b.tube(Array.from({ length: 13 }, (_, k) => at(k / 12)), r, 5, { ...look, ghost: true });
  return at;
}
/** A cloth held by its upper edge between `a` and `c`, on a line. */
export function hung(b: Builder, a: P3, c: P3, long: number, color: number, stripe = 0): void {
  const phase = b.random() * 9, wide = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, nx = -(c[2] - a[2]) / wide, nz = (c[0] - a[0]) / wide;
  b.sheet((u, v) => { const s = 1 - u, f = (0.03 * Math.sin(s * 9 + phase) + 0.05 * Math.sin(v * 2 + phase)) * v; return [a[0] + (c[0] - a[0]) * s + nx * f, a[1] + (c[1] - a[1]) * s - v * long, a[2] + (c[2] - a[2]) * s + nz * f]; }, 7, 7, 0.012, { color, kind: 'cloth', wear: 0.1, ghost: true }, undefined, stripe ? (_, v) => (Math.abs(v - 0.78) < 0.05 || Math.abs(v - 0.92) < 0.03 ? stripe : color) : undefined);
}
/** A sock for five roots, hung by its top. */
export function rootSock(b: Builder, color: number, tip: number, size = 1): void {
  const knit: Look = { color, kind: 'cloth', wear: 0.05, ghost: true }, s = size;
  b.tube([[0, 0.01, 0], [0, -0.13 * s, 0.004], [0.012, -0.24 * s, 0.01]], (t) => (0.052 - 0.012 * t) * s, 9, knit);
  b.tube([[0, 0.015, 0], [0, -0.03 * s, 0]], 0.058 * s, 9, { ...knit, color: tip });
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.38, l = (0.13 - Math.abs(k - 2) * 0.014) * s; b.tube([[0.012 + Math.sin(a) * 0.02, -0.22 * s, 0.01], [0.012 + Math.sin(a) * l * 0.7, -0.24 * s - Math.cos(a) * l * 0.6, 0.012], [0.012 + Math.sin(a) * l, -0.24 * s - Math.cos(a) * l, 0.02 * (k % 2)]], (t) => 0.021 * s * (1 - 0.35 * t), 6, { ...knit, color: tip }); }
}
/** A hat on its hook or on a cushion: its crown pinched, its brim curled. */
export function hat(b: Builder, r = 0.24, color = 0x6b4630, band: number = HUE.red): void {
  b.sheet((u, v) => { const a = u * TAU, d = r * (0.42 + 0.58 * v), curl = 0.26 * r * Math.abs(Math.sin(a)) ** 1.5 * v * v; return [Math.cos(a) * d * 0.9, 0.012 + curl, -Math.sin(a) * d]; }, 26, 4, 0.014, { color, kind: 'cloth', wear: 0.2, ghost: true });
  b.clay(carve(0.04, fuse(0.02, ellipsoid(r * 0.5, r * 0.62, r * 0.56).at(0, r * 0.12, 0), cylinder(r * 0.5, r * 0.4, 0.02)), box(r * 0.16, r * 0.3, r * 1.1, 0.03).at(0, r * 0.62, 0)), (_, y) => ({ color: y < r * 0.22 && y > r * 0.06 ? band : color, kind: 'cloth', wear: 0.15, ghost: true }), { cell: 0.022, error: 0.003, care: 0.4, floor: 0.005 });
}
/** A bowl of glazed earth. */
export function bowl(b: Builder, r = 0.12, color: number = HUE.water, fill?: number): void {
  b.lathe([[r * 0.45, 0], [r * 0.5, r * 0.08], [r * 0.95, r * 0.5], [r, r * 0.72], [r * 0.93, r * 0.72], [r * 0.7, r * 0.34], [0, r * 0.24]], 14, { color, kind: 'terracotta', wear: 0.05, ghost: true });
  if (fill !== undefined) b.lathe([[r * 0.88, r * 0.52], [r * 0.5, r * 0.56], [0, r * 0.6]], 12, { color: fill, kind: 'plain', ghost: true });
}
/** A forked stick, its fork wrapped in cloth: what an old plant leans on. */
export function prop(b: Builder, h = 1.1, lean = 0, cloth: number = HUE.red): void {
  const top: P3 = [Math.sin(lean) * h, Math.cos(lean) * h, 0];
  b.tube(curve([[0, 0, 0], [top[0] * 0.45 + 0.02, h * 0.5, 0.015], top], 8), (t) => 0.034 - 0.008 * t, 7, { ...WOOD, color: 0x8a6440 });
  for (const s of [-1, 1]) b.tube(curve([top, [top[0] + s * 0.07, top[1] + 0.05, 0], [top[0] + s * 0.12, top[1] + 0.16, 0]], 6), 0.027, 7, { color: cloth, kind: 'cloth', wear: 0.2, ghost: true });
}
/** Two boards on two blocks, polished by those who wait. */
export function bench(b: Builder, w = 1.5, h = 0.42, d = 0.4): void {
  for (const s of [-1, 1]) b.at([s * (w / 2 - 0.2), 0, 0], 0, () => stone(b, 0.24, h - 0.06, d * 0.8, { color: 0xc7a679, kind: 'stone', wear: 0.1 }));
  for (const s of [-1, 1]) timber(b, [-w / 2, h - 0.03, (s * d) / 4], [w / 2, h - 0.03, (s * d) / 4], d / 2 - 0.015, 0.07, { ...WOOD, color: 0x91603a });
}
/** Peg rail: things hung in a row by who draws them. */
export function pegs(b: Builder, w: number, count: number, hang: (k: number) => void): void {
  b.at([0, 0, 0.012], 0, () => b.box(w, 0.09, 0.03, { ...WOOD, bevel: 0.01, soft: true }));
  for (let k = 0; k < count; k++) { const x = ((k + 0.5) / count - 0.5) * w; b.tube([[x, 0.045, 0.02], [x, 0.06, 0.11]], 0.014, 6, IRON); b.at([x, 0.055, 0.1], 0, () => hang(k)); }
}
/** Water that falls from a mouth, `h` m down: strands that part, and the rings it makes. */
export function pour(b: Builder, h: number, r = 0.09, out = 0.05): void {
  // One body of water, its skin in ropes, then a few strands that have left it.
  b.sheet((u, v) => { const a = u * TAU, own = r * (1 - 0.3 * Math.sqrt(v)) * (1 + 0.16 * Math.sin(a * 5 + v * 5) + 0.1 * Math.sin(a * 3 - v * 11)); return [Math.cos(a) * own, -h * v, Math.sin(a) * own + out * Math.sqrt(v)]; }, 22, 8, 0.01, { color: 0xbfe9ee, kind: 'water', ghost: true });
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, top = b.between(0, 0.4); b.tube(Array.from({ length: 6 }, (_, n) => { const t = top + (1 - top) * (n / 5), d = r * (0.95 + 0.35 * t); return [Math.cos(a) * d + 0.01 * Math.sin(t * 8 + k), -h * t, Math.sin(a) * d + out * Math.sqrt(t)] as P3; }), (t) => 0.004 + 0.011 * Math.sin(Math.PI * Math.min(0.9, t)), 5, { color: 0xf2fbfa, kind: 'plain', ghost: true, fine: true }); }
  for (let k = 0; k < 14; k++) { const a = k * 2.399, d = r * b.between(0.9, 2.3); b.at([Math.cos(a) * d, -h + b.between(0, 0.03), out + Math.sin(a) * d], 0, () => b.lathe([[0, -0.01], [0.03, 0], [0.022, 0.02], [0, 0.03]], 6, { color: 0xeefaf8, kind: 'plain', ghost: true, fine: true }), 0, 0, b.between(0.5, 1.2)); }
  // Broken rings: a full one would look drawn.
  for (const [d, from, turn] of [[2.3, 0.2, 2.2], [2.5, 3.1, 2.4], [3.7, 1.4, 1.7], [4.0, 4.2, 1.3]]) b.tube(Array.from({ length: 13 }, (_, n) => { const a = from + (n / 12) * turn, own = r * d * (1 + 0.07 * Math.sin(a * 4)); return [Math.cos(a) * own, -h + 0.002, out + Math.sin(a) * own * 0.92] as P3; }), (t) => 0.002 + 0.008 * Math.sin(Math.PI * t), 4, { color: 0xc9f0ee, kind: 'plain', ghost: true, fine: true }, false);
}

// --- What the trees drop -------------------------------------------------------------------------------------------

export const FALLEN = { low: 0x7a4a22, high: 0xc98a36, tints: [0x9a5a26, 0xb8742c, 0xd09a3c, 0x8a3f22, 0xa88a3a, 0x6f4a28] } as const;
/** Dead leaves lying on something: `at` gives a place over it, `out` how far they stand from it. */
export function litter(b: Builder, count: number, at: () => { at: P3; turn: number; rise: number }, size = 0.13): void {
  for (let k = 0; k < (b.far ? count * 0.25 : count); k++) { const { at: from, turn, rise } = at(), hue = b.pick(FALLEN.tints), own = size * b.between(0.7, 1.35) * (b.far ? 1.9 : 1); b.blade(from, turn, rise, own, own * 0.62, b.between(-0.6, 0.9), hue, new THREE.Color(hue).lerp(new THREE.Color(0xe0b050), 0.35).getHex(), 2); }
}
/** Leaves pressed and tied: what a family gathers in a week. Stands on y = 0. */
export function bale(b: Builder, kind = 0): void {
  b.stamp(`bale ${kind % 3}`, (s) => {
    const w = 0.62, h = 0.4, d = 0.44, tone = new THREE.Color();
    s.clay(box(w, h, d, 0.07).uneven(0.03, 0.12, 3 + kind, 2), (x, y, z) => ({ color: tone.setHex(0x9a6428).lerp(new THREE.Color(kind % 3 === 1 ? 0x7f7a34 : 0xc48a38), 0.5 + 0.5 * Math.sin(y * 52 + Math.sin(x * 11) * 1.6 + z * 9)).getHex(), kind: 'straw', wear: 0.05, ghost: true }), { cell: 0.045, error: 0.006, care: 0.6, floor: 0 });
    for (const x of [-0.17, 0.17]) { s.tube([[x, 0.01, d / 2 + 0.018], [x + 0.01, h * 0.5, d / 2 + 0.024], [x, h - 0.01, d / 2 + 0.01], [x, h + 0.018, d / 2 - 0.04], [x - 0.01, h + 0.014, 0], [x, h + 0.018, -d / 2 + 0.04], [x, h - 0.01, -d / 2 - 0.01], [x, 0.01, -d / 2 - 0.018]], 0.013, 5, { color: 0xd9b87c, kind: 'straw', ghost: true }); }
    litter(s, 46, () => { const side = s.random() * 4, u = s.between(-0.46, 0.46), y = s.between(0.03, h); if (side < 1) return { at: [u * w, h, s.between(-0.4, 0.4) * d], turn: s.random() * 6, rise: 0.5 }; if (side < 2.6) return { at: [u * w, y, d / 2], turn: s.between(-0.9, 0.9), rise: s.between(-0.6, 0.8) }; const r = side < 3.3; return { at: [(r ? 0.5 : -0.5) * w, y, u * d], turn: (r ? 1 : -1) * Math.PI / 2 + s.between(-0.8, 0.8), rise: s.between(-0.6, 0.8) }; }, 0.1);
  });
}
/** A sieve: a hoop of bent wood, its net at the bottom. Flat, its foot on y = 0. */
export function sieve(b: Builder, r = 0.36, mesh = 0.06, wood = 0xa8733c): void {
  b.lathe([[r, 0], [r + 0.012, 0.005], [r + 0.012, 0.12], [r, 0.125], [r - 0.012, 0.12], [r - 0.012, 0.0]], 26, { color: wood, kind: 'wood', wear: 0.1, ghost: true });
  const n = Math.round(r / mesh);
  for (let k = -n; k <= n; k++) { const at = k * mesh, half = Math.sqrt(Math.max(0, r * r - at * at)); if (half < 0.04) continue; for (const turned of [false, true]) b.tube(turned ? [[at, 0.018, -half], [at, 0.008, 0], [at, 0.018, half]] : [[-half, 0.02, at], [0, 0.01, at], [half, 0.02, at]], 0.0045, 3, { color: 0x6e5636, kind: 'straw', ghost: true, fine: true }, false); }
}
/** Accounts without a word: a string to a household, a knot or a leaf to a basket. Hangs from y = 0. */
export function tallies(b: Builder, w: number, count: number): void {
  b.tube([[-w / 2, 0, 0.03], [w / 2, 0.01, 0.03]], 0.018, 6, { ...WOOD, color: 0x91603a });
  for (let k = 0; k < count; k++) {
    const x = ((k + 0.5) / count - 0.5) * w * 0.94, long = b.between(0.28, 0.72), hue = b.pick([0xc9a86a, 0xa8452f, 0x56697f, 0xb98548, 0x6d8a5a, 0xe2cfa4]);
    b.tube([[x, 0.02, 0.05], [x + 0.01, -long * 0.5, 0.045], [x, -long, 0.04]], 0.008, 4, { color: hue, kind: 'straw', ghost: true, fine: true });
    for (let y = b.between(0.06, 0.12); y < long; y += b.between(0.05, 0.13)) { if (b.random() < 0.6) b.at([x, -y, 0.046], 0, () => b.lathe([[0, -0.018], [0.018, 0], [0, 0.018]], 6, { color: hue, kind: 'straw', ghost: true, fine: true })); else b.blade([x, -y, 0.05], b.between(-0.6, 0.6), b.between(-1, 0), 0.075, 0.045, 0.4, b.pick(FALLEN.tints), FALLEN.high, 2); }
  }
}
/** A heap of dead leaves about the origin, `r` wide and `h` high: a body that hides what is under it, its skin of leaves. */
export function leafHeap(b: Builder, r = 0.4, h = 0.25, thick = 1, size = 0.13): void {
  const phase = b.random() * 9, dark = new THREE.Color(FALLEN.low), light = new THREE.Color(FALLEN.high), tone = new THREE.Color();
  const lie = (a: number, d: number): P3 => { const own = r * d * (1 + 0.1 * Math.sin(a * 3 + phase) + 0.06 * Math.sin(a * 7)); return [Math.sin(a) * own, h * (1 - d ** 2.2) * (1 + 0.12 * Math.sin(a * 2 + phase + d * 4)), Math.cos(a) * own]; };
  b.sheet((u, v) => lie(u * TAU, 1 - v), 16, 5, 0.01, { color: FALLEN.low, kind: 'straw', ghost: true, front: true }, undefined, (u, v) => tone.copy(dark).lerp(light, 0.3 + 0.35 * v + 0.3 * Math.sin(u * 60 + v * 23)).getHex());
  litter(b, Math.round(260 * thick * r * (r + h)) + 14, () => { const a = b.random() * TAU, d = Math.sqrt(b.random()); return { at: lie(a, d * 0.98), turn: a + b.between(-1.4, 1.4), rise: b.between(-0.5, 0.7) - d * 0.4 }; }, size);
}

// --- Earths -------------------------------------------------------------------------------------------------------

/** Earth poured in a cone, as spices are: grain, small slides, the bite of the scoop. Stands on y = 0. */
export function earthCone(b: Builder, r: number, h: number, color: number, bite = 0): void {
  const phase = b.random() * 9, base = new THREE.Color(color), pale = base.clone().lerp(new THREE.Color(0xf0dcb4), 0.28), deep = base.clone().multiplyScalar(0.72), tone = new THREE.Color();
  b.sheet((u, v) => {
    const a = u * TAU, d = 1 - v, slide = 0.05 * Math.sin(a * 5 + phase) + 0.03 * Math.sin(a * 8 + phase * 2 - v * 2), dent = bite * Math.exp(-(((Math.sin((a - 0.5) / 2) * 2) / 0.55) ** 2) - ((v - 0.52) / 0.24) ** 2);
    const own = r * d * (1 + slide * (1 - v)) * (1 - dent * 0.42); return [Math.sin(a) * own, h * (1 - d ** 0.94) * (1 - dent * 0.1) + (v === 0 ? 0 : 0.006 * Math.sin(a * 7 + v * 9)), Math.cos(a) * own];
  }, r > 0.25 ? 32 : r > 0.15 ? 18 : 12, r > 0.25 ? 10 : h > 0.1 ? 5 : 3, 0.004, { color, kind: 'sand', wear: 0.04 }, undefined, (u, v) => tone.copy(deep).lerp(base, 0.35 + 0.65 * v).lerp(pale, Math.max(0, 0.5 * Math.sin(u * 31 + phase) * Math.sin(v * 9 + u * 12))).getHex());
  // The coarse grains roll down to the foot.
  if (!b.far && r > 0.25) for (let k = 0; k < 16; k++) { const a = b.random() * TAU, own = r * b.between(0.92, 1.06), s = r * b.between(0.035, 0.07); b.at([Math.sin(a) * own, s * 0.4, Math.cos(a) * own], a, () => b.lathe([[0, -s], [s, -s * 0.2], [s * 0.7, s * 0.7], [0, s]], 5, { color: tone.copy(base).lerp(pale, b.random()).getHex(), kind: 'sand', ghost: true, fine: true })); }
}
/** A length of ground taken out with its layers, kept in a net like a ham. Hangs from y = 0. */
export function core(b: Builder, layers: readonly number[], long = 0.7, r = 0.085): void {
  const top = -0.16, profile: P2[] = [[0, top - long], [r * 0.75, top - long + 0.01]];
  let y = top - long + 0.02; const cuts = layers.map(() => b.between(0.6, 1.4)), whole = cuts.reduce((a, c) => a + c, 0);
  b.tube([[0, 0, 0], [0.01, top * 0.5, 0], [0, top + 0.02, 0]], 0.009, 5, { color: 0xc9a86a, kind: 'straw', ghost: true });
  layers.forEach((color, k) => { const h = (cuts[k] / whole) * (long - 0.03), own = r * b.between(0.93, 1.07); b.lathe([[r * 0.9, y - 0.004], [own, y + h * 0.2], [own * 1.01, y + h * 0.75], [r * 0.92, y + h + 0.002]], 14, { color, kind: 'sand', wear: 0.08, ghost: true }); y += h; });
  b.lathe([[r * 0.9, y - 0.003], [r * 0.6, y + 0.03], [0, y + 0.045]], 12, { color: layers[layers.length - 1], kind: 'sand', ghost: true }); b.lathe(profile, 12, { color: layers[0], kind: 'sand', ghost: true });
  for (const turn of [1, -1]) for (let k = 0; k < 5; k++) b.tube(Array.from({ length: 10 }, (_, n) => { const t = n / 9, a = (k / 5) * TAU + turn * t * 3.4, own = (r + 0.008) * (t < 0.06 ? 0.5 : 1); return [Math.sin(a) * own, top - long + 0.01 + t * long, Math.cos(a) * own] as P3; }), 0.0055, 3, { color: 0xd9c090, kind: 'straw', ghost: true, fine: true }, false);
}
/** The big scoop of the shop, bowl of copper, long handle. Its handle goes up from the origin, its bowl is at the foot. */
export function ladle(b: Builder, long = 0.7, r = 0.1): void {
  b.tube([[0, 0, 0], [0.01, long * 0.5, 0], [0, long, 0]], 0.017, 7, { color: 0x8a5a36, kind: 'wood', ghost: true });
  b.at([0, 0, r * 0.8], 0, () => b.lathe([[0, -r * 0.8], [r * 0.7, -r * 0.55], [r, 0], [r * 0.95, 0.004], [r * 0.62, -r * 0.45], [0, -r * 0.66]], 18, { color: 0xb8693c, kind: 'copper', wear: 0.16 }));
}

// --- Pruning ------------------------------------------------------------------------------------------------------

const CLIPPED = { low: 0x4d6b34, high: 0x86a648 };
/** A small tree cut to a pattern, in its pot: 0 ball, 1 pear with a turn, 2 three balls, 3 flat brush, 4 crest, 5 never cut. About 0.55 m. */
export function topiary(b: Builder, kind: number, clay = 0xb5694a, size = 1): void {
  b.at([0, 0, 0], 0, () => {
    b.lathe([[0.075, 0], [0.085, 0.01], [0.105, 0.13], [0.115, 0.135], [0.115, 0.16], [0.1, 0.16], [0.09, 0.14], [0, 0.14]], 16, { color: clay, kind: 'terracotta', wear: 0.14, ghost: true });
    b.tube([[0, 0.13, 0], [0.008, 0.22, 0], [0, 0.4, 0]], 0.013, 6, { color: 0x7a5a3c, kind: 'wood', ghost: true });
    if (kind === 5) { foliage(b, [{ at: [0, 0.4, 0], r: 0.15 }, { at: [0.11, 0.33, 0.04], r: 0.1 }, { at: [-0.12, 0.36, 0], r: 0.11 }, { at: [0.02, 0.54, 0], r: 0.1 }], { leaf: 0.075, thick: 1.8, low: CLIPPED.low, high: CLIPPED.high }); return; }
    const shapes: Shape[] = kind === 0 ? [ellipsoid(0.135, 0.13, 0.135).at(0, 0.38, 0)] : kind === 1 ? Array.from({ length: 15 }, (_, k) => { const t = k / 14, a = t * 13, own = 0.075 * (1 - t); return ellipsoid(0.075 - 0.045 * t, 0.045, 0.075 - 0.045 * t).at(Math.sin(a) * own, 0.25 + t * 0.36, Math.cos(a) * own); }) : kind === 2 ? [ellipsoid(0.115, 0.095, 0.115).at(0, 0.29, 0), ellipsoid(0.085, 0.07, 0.085).at(0, 0.45, 0), ellipsoid(0.055, 0.05, 0.055).at(0, 0.565, 0)] : kind === 3 ? [box(0.25, 0.2, 0.2, 0.05).at(0, 0.27, 0), box(0.22, 0.05, 0.18, 0.015).at(0, 0.46, 0)] : [ellipsoid(0.1, 0.1, 0.1).at(0, 0.33, 0), cylinder(0.16, 0.05, 0.02).at(0, 0.4, -0.025, 0, Math.PI / 2)];
    b.clay(fuse(0.012, ...shapes).uneven(0.012, 0.035, kind + 3, 2), (x, y, z) => ({ color: new THREE.Color(CLIPPED.low).lerp(new THREE.Color(CLIPPED.high), Math.min(1, Math.max(0, 0.5 + 0.5 * Math.sin(x * 70 + y * 40) * Math.sin(z * 65 - y * 50) + (y - 0.4) * 1.2))).getHex(), kind: 'straw', ghost: true }), { cell: 0.026, error: 0.005, care: 0.4 });
  }, 0, 0, size);
}
/** Shears as long as an arm, open. Their pivot at the origin, points up. */
export function shears(b: Builder, long = 0.62, open = 0.42, color: number = 0xaab0ae): void {
  for (const s of [-1, 1]) b.at([0, 0, s * 0.008], 0, () => {
    const w = long * 0.09;
    b.slab([[-w * 0.5, -w * 0.6], [w * 0.5, -w * 0.6], [w * 0.62, w], [w * 0.5, long * 0.4], [0, long * 0.62], [-w * 0.3, long * 0.4], [-w * 0.5, w]], 0.012, { color, kind: 'metal', wear: 0.12, bevel: 0.003, ghost: true });
    b.tube(curve([[0, -w * 0.4, 0], [s * w * 0.8, -long * 0.18, 0], [s * w * 0.4, -long * 0.42, 0]], 7), (t) => 0.014 + 0.007 * t, 7, (s > 0 ? { color: HUE.red, kind: 'wood', ghost: true } : { color: HUE.red, kind: 'wood', ghost: true }));
  }, 0, (s * open) / 2);
  b.at([0, 0, 0.012], 0, () => b.lathe([[0.02, 0], [0.016, 0.012], [0, 0.015]], 8, { color: HUE.brass, kind: 'metal', ghost: true }), Math.PI / 2);
}
/** Green cuttings carried by a stream, on a channel along z from `z0` to `z1`, `w` wide. */
export function cuttings(b: Builder, count: number, at: () => P3, size = 0.11): void {
  for (let k = 0; k < (b.far ? count / 4 : count); k++) { const own = size * b.between(0.6, 1.4) * (b.far ? 1.8 : 1); b.blade(at(), b.random() * TAU, b.between(-0.15, 0.55), own, own * b.between(0.3, 0.6), b.between(-0.5, 0.7), b.pick([0x55753a, 0x6f8f3e, 0x48683a]), b.pick([0x9cb84a, 0xb9c45c, 0x7fa04a]), 2); }
}
