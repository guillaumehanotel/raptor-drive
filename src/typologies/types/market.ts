import { tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, lathe, type Shape } from '../../architecture/clay/sdf';
import { type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { bracket, foliage, heap, HUE, jug, lantern, plaque, pot, valve } from '../../quarter/fittings';
import { rope, trickle } from '../../quarter/parts-C';
import { bowl, earthCone, hat, litter } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { parasol, patched, pool, rug, scales, stool, tool } from '../../quarter/parts-e';
import { bag, beam, BRASS, floorboards, IRON, lerp, mast, painted, pipe, side, slats, TAU, toward, trough, trunk, urn, WET } from '../civic';
import type { Own, Typology } from '../design';
import { Front } from '../front';

const STONEWORK: Look = { color: HUE.pale, kind: 'stone', wear: 0.15 }, EARTHS = [0x7a4a2c, 0xc27a3e, 0x3d2c26, 0xa85a3a, 0xd3a25c, 0x8c7a4a] as const, FALLEN = [0xc65a32, 0xd98a2b, 0xa8382c, 0x9aa84e] as const, CLOTHS = [0xa83a2c, 0x2f55a4, 0xd9a441, 0x2f8f86, 0xefd9ae, 0x7a3f5c] as const;
const tile = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
/** A basket under a leaf: what one brings, what one takes away. */
const SHADE = [{ box: [-0.55, -0.05, 0.55, 0.5] as [number, number, number, number], d: (x: number, y: number) => { const q = Math.hypot(x / 1.15, y - 0.02) - 0.42, scallop = 0.05 * Math.abs(Math.sin(x * 7.5)); return Math.max(q, -(y - 0.02 - scallop)); } }, { box: [-0.05, -0.5, 0.05, 0.1] as [number, number, number, number], d: (x: number, y: number) => Math.max(Math.abs(x) - 0.04, Math.abs(y + 0.2) - 0.28) }];
const sign = (b: Builder, own: Own): void => bracket(b, 1.0, () => plaque(b, 0.74, 0.78, own.alive ? 0x7a3a2a : 0x8f7462, SHADE));
const hangLamp = (b: Builder, own: Own, at: P3, drop = 0.3): void => b.at(at, 0, () => lantern(b, drop, 0.95, own.alive ? 1 : 0, 6));
const cloths = (own: Own): readonly number[][] => { const { dress } = own, pale = toward(HUE.ivory, dress.cloth[1], 0.5); return [[dress.cloth[0], pale, dress.cloth[0]], [pale, toward(HUE.chevron, pale, 0.25), pale], [toward(dress.door, pale, 0.3), pale, toward(dress.door, pale, 0.15)], [pale, dress.cloth[0], pale]].map((l) => l.map((c) => (own.alive ? c : toward(c, 0xcbb592, 0.55)))); };

/** What one sort of tree lets fall in a night: one colour a crate. */
const SORTS = [[0xe8892b, 0xf0a63a], [0xb93a2b, 0xcf5236], [0xe0b030, 0xefc850], [0x7c2f55, 0x97446c], [0x9db046, 0xb7c45a], [0xd9643a, 0xe88a4e]] as const;
const fruit = (b: Builder, r: number, color: number): void => b.lathe([[r * 0.88, r * 0.35], [r, r * 0.88], [r * 0.84, r * 1.34], [r * 0.45, r * 1.64], [0, r * 1.72]], 7, { color: tinted(b, color, 0.1), kind: 'plain', wear: -0.2, ghost: true });
/** A crate one could not shut: `sort` tells its colour, null when all is sold. */
function crate(b: Builder, own: Own, w: number, d: number, sort: number | null, r = 0.07): void {
  trough(b, w, d, 0.2, { ...own.wood, color: toward(own.wood.color, 0xc99a5e, 0.45) });
  if (sort === null || !own.alive) return;
  const nx = Math.max(2, Math.round((w - 0.06) / (r * 1.95))), nz = Math.max(2, Math.round((d - 0.06) / (r * 1.95))), tints = SORTS[((sort % 6) + 6) % 6];
  b.at([0, 0.1, 0], 0, () => b.box(w - 0.07, 0.07, d - 0.07, { color: toward(tints[0], 0x3a2418, 0.6), kind: 'plain', bevel: 0, ghost: true }));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = ((i + 0.5) / nx - 0.5), z = ((j + 0.5) / nz - 0.5); b.at([x * (w - 0.08), 0.15 + 0.1 * (1 - 4 * x * x) * (1 - 2 * z * z) + b.between(-0.012, 0.02), z * (d - 0.08)], b.random() * 6, () => fruit(b, r * b.between(0.88, 1.1), b.pick(tints)), b.between(-0.4, 0.4), b.between(-0.4, 0.4)); }
}
/** Crates in tiers that lean toward the street, three high, every column of one colour; its front edge at z = 0. */
function tiers(b: Builder, own: Own, w: number, first: number, high = 3, sold = -1): void {
  const n = Math.min(5, Math.max(2, Math.round(w / 0.62))), each = w / n, d = 0.46, lean = 0.44, y0 = 0.34, run = high * (d + 0.02);
  for (const x of [-w / 2 + 0.06, ...(n > 2 ? [0] : []), w / 2 - 0.06]) { const back: P3 = [x, y0 + run * Math.sin(lean) - 0.04, -run * Math.cos(lean)]; beam(b, [x, y0 - 0.05, 0.04], back, 0.06, 0.08, own.wood); beam(b, [x, 0, -0.08], [x, y0 - 0.02, -0.08], 0.07, 0.07, own.wood); beam(b, [x, 0, back[2] + 0.06], [x, back[1], back[2] + 0.06], 0.07, 0.07, own.wood); }
  b.at([0, y0, 0], 0, () => { for (let k = 0; k < n; k++) for (let j = 0; j < high; j++) { if (!own.alive && b.random() < 0.35) continue; b.at([((k + 0.5) / n - 0.5) * w, 0, -(j + 0.5) * (d + 0.02)], b.between(-0.03, 0.03), () => crate(b, own, each - 0.04, d, k === sold || !own.alive ? null : first + k, 0.084 + 0.008 * ((k + j) % 2))); } }, lean);
  // Too many: they roll off, and nobody runs after them.
  if (own.alive) for (let k = 0; k < own.some(9, 2); k++) { const at = b.random(); b.at([(at - 0.5) * w * 1.05, 0, b.between(0.12, 0.55)], b.random() * 6, () => fruit(b, 0.065, SORTS[(first + Math.floor(at * n)) % 6][0]), 0.4); }
}
/** Sold out: the crates are piled up to be taken back. */
function empties(b: Builder, own: Own, count = 4): void { for (let k = 0; k < count; k++) b.at([b.between(-0.05, 0.05), k * 0.215, b.between(-0.04, 0.04)], b.between(-0.16, 0.16), () => trough(b, 0.58, 0.42, 0.2, { ...own.wood, color: toward(own.wood.color, [0xc99a5e, 0x8c5a38, 0xb98a52][k % 3], 0.6) })); b.at([0.42, 0, 0.12], 0.2, () => trough(b, 0.58, 0.42, 0.2, own.wood), 0, 1.2); }
/** A basket of the ground, of plain weave. */
function pannier(b: Builder, own: Own, r: number, h: number, sort: number): void {
  b.lathe([[r * 0.72, 0], [r * 0.92, h * 0.3], [r * 0.97, h * 0.36], [r * 0.95, h * 0.62], [r * 1.02, h * 0.7], [r, h * 0.92], [r * 1.08, h * 0.95], [r * 1.05, h * 1.04], [r * 0.9, h], [r * 0.8, h * 0.75], [0, h * 0.72]], 13, { color: tinted(b, 0xb98548, 0.1), kind: 'straw', ghost: true });
  if (own.alive) for (let k = 0; k < 9; k++) { const a = k * 2.4, q = k ? r * (0.3 + 0.32 * (k % 3) / 1.4) : 0; b.at([Math.sin(a) * q, h * 0.78 + (r - q) * 0.35, Math.cos(a) * q], a, () => fruit(b, r * 0.3, b.pick(SORTS[((sort % 6) + 6) % 6])), b.between(-0.4, 0.4)); }
}
/** Hung by its tail from the origin: pods strung to dry, or a sheaf with its head down. */
function bunch(b: Builder, own: Own, sort: number, long = 0.55): void {
  b.tube([[0, 0.02, 0], [0, -long * 0.8, 0]], 0.01, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true });
  const dry = (c: number) => (own.alive ? c : toward(c, 0x9a8466, 0.6));
  if (sort % 3 === 2) { for (let k = 0; k < 11; k++) { const a = k * 2.4; b.blade([0, -0.1, 0], a, -1.15, long * b.between(0.7, 1), 0.09, 0.5, dry(HUE.deep), dry(HUE.leaf), 3); } b.at([0, -0.12, 0], 0, () => b.lathe([[0.02, -0.03], [0.04, 0], [0.02, 0.03]], 7, { color: 0xc7ad7d, kind: 'straw', ghost: true })); return; }
  for (let k = 0; k < 13; k++) { const t = k / 12, a = k * 2.4; b.at([Math.sin(a) * 0.045, -long * (0.12 + 0.82 * t), Math.cos(a) * 0.045], a, () => b.lathe([[0.012, 0], [0.036, -0.035], [0.028, -0.1], [0, -0.17]], 5, { color: tinted(b, dry(sort % 3 ? 0xe0b040 : 0xb5301f), 0.12), kind: 'plain', wear: -0.2, ghost: true }), -0.55); }
}
/** A cloth over a counter `w` wide and `d` deep whose top is at y = 0; it hangs in front. */
function drape(b: Builder, w: number, d: number, tints: readonly number[], fall = 0.3): void {
  const n = tints.length, phase = b.random() * 9;
  for (let k = 0; k < n; k++) b.sheet((u, v) => { const x = ((k + u) / n - 0.5) * w, t = (1 - v) * (d + fall), over = Math.max(0, t - d); return [x + 0.02 * Math.sin(t * 5 + phase), 0.02 - over - (over > 0 ? 0.03 * Math.abs(Math.sin(x * 4 + phase)) : 0) + 0.006 * Math.sin(x * 9 + t * 4), -d / 2 + Math.min(t, d) + 0.03 + (over > 0 ? 0.04 + 0.035 * Math.sin(x * 11 + phase) * (over / fall) : 0)]; }, 5, 6, 0.012, { color: tinted(b, tints[k], 0.04), kind: 'cloth', wear: 0.1, ghost: true });
}
/** Beaten earth the width of the plot, its edge eaten by the street; `worn`: 0..1, where the feet go. `best`: the place nobody takes, pale from being swept. */
function ground(b: Builder, own: Own, w: number, d: number, worn: (x: number, z: number) => number, best: readonly [x: number, z: number, w: number, d: number]): void {
  const earth = own.alive ? 0xc99667 : 0xcfab7c, dark = toward(earth, 0x7a4a30, 0.6), pale = toward(earth, 0xf0dcb2, 0.75), bites = Array.from({ length: 9 }, () => { const x = b.between(-0.5, 0.5) * w; return ellipsoid(b.between(0.18, 0.5), 0.2, b.between(0.08, 0.2)).at(x, 0.05, 0.02); });
  for (const e of [-1, 1]) for (let k = 0; k < 6; k++) bites.push(ellipsoid(b.between(0.15, 0.4), 0.2, b.between(0.3, 0.8)).at((e * w) / 2, 0.05, -b.between(0.12, 1) * d)); for (let k = 0; k < 8; k++) bites.push(ellipsoid(b.between(0.5, 1.1), 0.2, b.between(0.2, 0.5)).at((k / 7 - 0.5) * w, 0.05, -d));
  b.clay(carve(0.05, box(w, 0.6, d, 0.12).at(0, -0.54, -d / 2).uneven(0.02, 0.9, own.design.seed, 2), ...bites), (x, _, z) => { const [bx, bz, bw, bd] = best, inside = Math.min(1, Math.max(0, 8 * (0.5 * bw - Math.abs(x - bx)))) * Math.min(1, Math.max(0, 8 * (0.5 * bd - Math.abs(z - bz)))); return { color: toward(toward(earth, dark, Math.min(1, worn(x, z))), pale, inside * 0.9), kind: 'plaster', wear: -0.35 }; }, { cell: 0.2, error: 0.012, care: 0.5, floor: -0.2 });
  // Its curb, where there is still one.
  for (let x = -w / 2, k = 0; x < w / 2 - 0.4; k++) { const long = Math.min(w / 2 - x, b.between(0.5, 1.1)); if (k % 4 !== 2) b.at([x + long / 2, 0, 0.02], b.between(-0.03, 0.03), () => b.box(long - 0.03, 0.075, 0.2, { ...STONEWORK, color: tinted(b, 0xcfa677, 0.12), bevel: 0.03, soft: true })); x += long; }
}
const FLOOR = 0.06, path = (d: number, w: number): number => Math.max(0, 1 - Math.max(0, d - w) / 0.45);
/** The best place: studs of brass and shells on its four sides, a stool, a folded cloth, nobody. One walks around it. */
function kept(b: Builder, own: Own, w: number, d: number): void {
  for (const [x, z, long, turn] of [[0, -d / 2, w, 0], [0, d / 2, w, 0], [-w / 2, 0, d, 1], [w / 2, 0, d, 1]] as const) for (let k = 0, n = Math.round(long / 0.19); k <= n; k++) { if (!own.alive && b.random() < 0.3) continue; const t = (k / n - 0.5) * long; b.at([x + (turn ? 0 : t), 0, z + (turn ? t : 0)], b.random() * 6, () => (k % 4 === 0 ? b.lathe([[0.075, 0], [0.065, 0.025], [0.02, 0.045], [0, 0.045]], 7, { color: 0xf3e4c4, kind: 'plain', wear: -0.2, ghost: true }) : b.lathe([[0.034, 0], [0.028, 0.018], [0, 0.026]], 7, BRASS))); }
  b.at([w * 0.05, 0, -d * 0.12], 0.3, () => { stool(b, 0.42, 0.19); own.lived(b, () => b.at([0, 0.425, 0], 0.2, () => { b.box(0.3, 0.05, 0.24, { color: own.dress.cloth[0], kind: 'cloth', bevel: 0.02, ghost: true }); b.at([0, 0.05, 0], 0.08, () => b.box(0.28, 0.045, 0.23, { color: HUE.ivory, kind: 'cloth', bevel: 0.018, ghost: true })); }), () => drift(b, 0.5, 0.12, 0.4)); });
}
/** Baskets on the ground, things not unpacked yet. */
function clutter(b: Builder, own: Own, n: number, span: number): void { for (let k = 0; k < n; k++) b.at([(k - (n - 1) / 2) * span, 0, b.between(-0.12, 0.12)], b.random() * 5, () => { const what = (k + own.design.seed) % 3; if (what === 0) pannier(b, own, 0.26, 0.3, k + own.design.seed); else if (what === 1) bag(b, 0.58, 0xc7ae80, EARTHS[k % 6]); else pannier(b, own, 0.21, 0.24, k + 2); }); }
/** Shade that is not let: rolled, tied twice, its tip down. Hung from the origin. */
function furled(b: Builder, color: number, long = 1.15): void {
  b.sheet((u, v) => { const a = u * TAU, t = 1 - v, r = (0.045 + 0.075 * Math.sin(Math.min(1, t * 1.15) * 2.6)) * (1 + 0.22 * Math.sin(a * 6 + t * 2)) * (Math.abs(t - 0.62) < 0.08 ? 0.72 : 1); return [Math.sin(a) * r, -0.16 - t * long * 0.8, Math.cos(a) * r]; }, 18, 8, 0.012, { color: tinted(b, color, 0.05), kind: 'cloth', wear: 0.15, ghost: true });
  b.at([0, -0.16 - 0.62 * long * 0.8, 0], 0, () => b.lathe([[0.08, -0.02], [0.105, 0], [0.08, 0.02]], 9, { color: 0xb08a58, kind: 'straw', ghost: true })); b.tube([[0, 0, 0], [0, -long - 0.12, 0]], 0.02, 6, { color: 0x8a5d3a, kind: 'wood', ghost: true });
}
/** Its two wheels run on the rail at the origin; the hook hangs under them. */
function runner(b: Builder): void {
  for (const x of [-0.06, 0.06]) b.at([x, 0.055, 0.02], 0, () => b.lathe([[0.02, -0.02], [0.045, -0.02], [0.034, 0], [0.045, 0.02], [0.02, 0.02]], 10, BRASS), Math.PI / 2);
  b.at([0, -0.02, 0.05], 0, () => b.box(0.2, 0.1, 0.018, { ...IRON, bevel: 0.005 })); b.tube([[0, 0, 0.05], [0, -0.1, 0.045], [0.0, -0.17, 0.02], [0.02, -0.2, -0.03], [0.02, -0.17, -0.07], [0.01, -0.13, -0.075]], 0.012, 5, IRON);
}
/** A sail that has let go: it hangs from the origin by one corner, down to the ground at `h`. */
function torn(b: Builder, h: number, wide: number, tints: readonly number[]): void {
  for (let k = 0; k < tints.length; k++) b.sheet((u, v) => { const t = 1 - v, x = (k + u) / tints.length - 0.5, low = h * (0.8 + 0.2 * Math.sin(x * 15 + 1) + 0.1 * Math.sin(x * 37)); return [x * wide * (0.12 + 0.88 * t ** 0.8), -low * t, 0.16 * Math.sin(x * 16) * t ** 0.7 + 0.1 * t]; }, 6, 7, 0.014, { color: tints[k], kind: 'cloth', wear: 0.45, ghost: true });
}
/** Fallen on what was sold here: one still guesses the crates under it. */
function shroud(b: Builder, w: number, d: number, h: number, tints: readonly number[]): void {
  const n = tints.length; for (let k = 0; k < n; k++) b.sheet((u, v) => { const x = (k + u) / n - 0.5, z = 0.5 - v, bump = Math.min(1, 2.6 * Math.max(0, 1 - Math.max(Math.abs(x), Math.abs(z)) * 2)) ** 0.8; return [x * w, h * bump * (0.78 + 0.22 * Math.sin(x * 9 + 1) * Math.cos(z * 7)) + 0.045 * Math.abs(Math.sin(x * 17 + z * 9)) - 0.03, z * d]; }, 5, 9, 0.014, { color: tints[k], kind: 'cloth', wear: 0.4, ghost: true });
  b.at([w * 0.12, -0.05, d * 0.42], 0, () => drift(b, w * 1.05, 0.3, 0.9));
}

/** What is on a counter `w` wide, its top at y = 0, for whoever stands at +z. Nothing here ever had eyes: it fell this morning. */
function goods(b: Builder, own: Own, w: number, kind: number): void {
  if (!own.alive) { if (kind % 2) b.at([w * 0.2, 0, 0], 0.4, () => pannier(b, own, 0.2, 0.2, 0)); b.at([-w * 0.15, -0.01, 0], 0, () => drift(b, w * 0.5, 0.09, 0.4)); return; }
  const n = Math.max(1, own.some(Math.round(w / 0.52), 1)), at = (k: number): number => ((k + 0.5) / n - 0.5) * w;
  if (kind === 0) for (let k = 0; k < n; k++) b.at([at(k), 0, b.between(-0.04, 0.06)], 0, () => { b.lathe([[0.19, 0], [0.24, 0.07], [0.225, 0.075], [0, 0.03]], 12, { color: 0x9a6a3e, kind: 'wood', ghost: true }); b.at([0, 0.05, 0], 0, () => earthCone(b, 0.2, b.between(0.2, 0.32), EARTHS[(k * 2 + own.design.seed) % 6], k % 3 === 1 ? 0.8 : 0)); });
  if (kind === 1) for (let k = 0; k < n; k++) b.at([at(k), 0, b.between(-0.06, 0.06)], 0, () => urn(b, b.between(0.3, 0.52), CLOTHS[(k + own.design.seed) % 4], HUE.ivory, false));
  if (kind === 2) for (let k = 0; k < n; k++) for (let j = 0; j < 2 + (k % 2); j++) b.at([at(k), 0.075 + (j === 2 ? 0.13 : 0), j === 2 ? 0 : (j - 0.5) * 0.17], 0, () => { b.at([-0.2, 0, 0], 0, () => b.lathe([[0, 0], [0.05, 0.004], [0.078, 0], [0.078, 0.4], [0.05, 0.396], [0, 0.4]], 10, { color: tinted(b, CLOTHS[(k * 2 + j) % 6], 0.08), kind: 'cloth', ghost: true }), 0, -Math.PI / 2); });
  if (kind === 3) for (let k = 0; k < n; k++) b.at([at(k), 0.02, 0], 0, () => { trough(b, w / n - 0.05, 0.5, 0.17, own.wood); b.at([0, 0.1, 0], 0, () => heap(b, w / n - 0.14, 0.42, 0.076, [FALLEN[k % 4], toward(FALLEN[k % 4], FALLEN[(k + 1) % 4], 0.4)])); }, 0.13);
  if (kind === 4) for (let k = 0; k < n; k++) b.at([at(k), 0, 0], b.between(-0.5, 0.5), () => { for (let j = 0; j < 1 + (k % 3); j++) b.at([0.01 * j, j * 0.07, 0], j, () => hat(b, 0.21, [0xd9b36a, 0x6b4630, 0xefd9ae][(k + j) % 3], CLOTHS[(k + j) % 4])); });
}
/** A table of boards on two trestles, a cloth in front of it. Its front edge at z = 0. */
function table(b: Builder, own: Own, w: number, kind: number, cloth: number | null, h = 0.84): void {
  for (const x of [-1, 1]) for (const z of [-1, 1]) beam(b, [x * (w / 2 - 0.2) + z * 0.03, 0, -0.34 + z * 0.3], [x * (w / 2 - 0.2), h - 0.03, -0.34 + z * 0.12], 0.06, 0.07, own.wood);
  b.at([0, h, -0.34], Math.PI / 2, () => floorboards(b, 0.72, w, own.wood, 0.24));
  if (cloth !== null) b.sheet((u, v) => [(u - 0.5) * (w - 0.12), h - 0.02 - v * (0.5 + 0.03 * Math.sin(u * 9)), 0.03 + 0.03 * Math.sin(u * w * 9) * v] as P3, Math.round(w * 6), 2, 0.012, { color: cloth, kind: 'cloth', wear: 0.12, ghost: true }, undefined, (_, v) => (v < 0.3 ? HUE.ivory : cloth));
  b.at([0, h, -0.33], 0, () => goods(b, own, w - 0.2, kind));
}
/** Masts, and the sails of ships that wait for the water. Nothing else: one hires the shade by the hour. */
function sails(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), up = 0.85 + floors * 0.15, X = (t: number) => s * t * w, front = new Front(b, own), tints = cloths(own), D = 6.9;
  const best = [X(-0.02), -2.35, Math.min(2.4, w * 0.21), 1.8] as const;
  ground(b, own, w, D, (x, z) => { const u = (s * x) / w; return Math.max(path(Math.abs(Math.hypot((x - best[0]) / 1.25, z - best[1]) - 1.25), 0.22), path(Math.abs(u + 0.02) * w, 0.45) * (z > -1.4 ? 1 : 0), path(Math.abs(z + 1.0), 0.25) * 0.85); }, best);
  b.at([0, FLOOR, 0], 0, () => {
    // Counters of clay under a cloth, low: one is served by people one metre tall.
    front.raise([{ w: 0.8, h: 0.75, d: 2.1, at: [X(0.36), 0, -3.6], round: 0.14, batter: 0.06 }, { w: w * 0.34, h: 1.3, d: 0.45, at: [X(0.02), 0, -6.3], round: 0.18, batter: 0.1 }], { chips: 5 });
    b.at([X(0.36), 0.75, -3.6], -s * Math.PI / 2, () => { drape(b, 1.9, 0.8, [tints[0][1], dress.door, tints[0][1]], 0.3); goods(b, own, 1.7, 1); });
    const posts: [number, number, number, number][] = [[-0.47, -0.55, 2.75, -0.05], [-0.15, -0.3, 3.35, 0.03], [0.17, -0.45, 2.75, 0.02], [0.47, -0.6, 3.5, 0.05], [-0.45, -5.2, 3.7, -0.06], [0.06, -5.6, 6.3, 0.02], [0.46, -5.3, 4.1, 0.06]];
    const head = posts.map(([t, z, h, lean]) => [X(t) + s * lean * h, h * up, z] as P3), at = (k: number, y: number): P3 => [lerp(X(posts[k][0]), head[k][0], y / head[k][1]), y, posts[k][1]];
    posts.forEach(([t, z], k) => { const big = k === 5, top = head[k]; b.tube([[X(t), -0.1, z], [lerp(X(t), top[0], 0.5) + 0.03, top[1] * 0.5, z], [top[0], top[1] + 0.25, top[2]]], (q) => (big ? 0.15 : 0.085) * (1.1 - 0.4 * q), 9, wood); b.at([X(t), -0.1, z], k, () => b.lathe([[0.3, 0], [0.31, 0.14], [0.24, 0.24], [0.1, 0.25]], 9, { ...STONEWORK, color: tinted(b, HUE.pale, 0.08) })); b.at([top[0], top[1] + 0.25, top[2]], 0, () => b.lathe([[0.05, -0.03], [0.11, 0.02], [0.09, 0.1], [0, 0.14]], 9, BRASS)); });
    // Three heights: the low one for those who sit, the high one for the air.
    const low = (p: P3, y: number): P3 => [p[0], p[1] - y, p[2]], opt = { patches: own.some(3, 1), ropes: 0.22 };
    if (alive) { patched(b, [low(head[0], 0.05), low(head[1], 0.75), [X(0.03), 3.15 * up, -4.1], low(head[4], 1.0)], tints[0], 0.75, opt); patched(b, [low(head[2], 0.02), low(head[3], 0.55), low(head[6], 0.5), [X(0.09), 3.55 * up, -4.6]], tints[2], 0.8, opt); }
    else { b.at(low(head[4], 0.1), s * 0.5, () => torn(b, head[4][1] - 0.15, 2.3, tints[0])); b.at([X(-0.31), 0, -2.1], 0.1, () => shroud(b, w * 0.36, 2.6, 0.95, tints[2])); }
    patched(b, [[X(-0.3), 4.0 * up, -1.7], [X(0.3), 4.3 * up, -1.5], [X(0.36), 4.62 * up, -5.45], [X(-0.27), 4.7 * up, -5.45]], tints[1], 0.95, opt);
    behind(b, own, [X(0.02), 0, -6.6], 1.25, w * 0.34);
    // The great mast keeps its yard, and the stays go down to what is heaviest.
    const m = head[5]; beam(b, [m[0] - w * 0.29, 4.72 * up, m[2] + 0.12], [m[0] + w * 0.31, 4.62 * up, m[2] + 0.12], 0.13, 0.14, wood);
    for (const [t, z] of [[-0.49, 0.05], [0.485, -0.05]] as const) { const k = t < 0 ? 0 : 3; rope(b, head[k], [X(t), 0.12, z - 0.12], 0.02, 0.016); b.at([X(t), 0, z - 0.14], 1, () => b.box(0.34, 0.24, 0.3, { ...STONEWORK, bevel: 0.05, soft: true })); }
    for (const [k, y] of [[4, 0.1], [6, 0.1], [1, 0.5], [2, 0.3]] as const) if (alive || k !== 2) rope(b, [m[0], m[1] - 0.1, m[2]], low(head[k], y), 0.12, 0.013);
    own.lived(b, () => { for (let k = 0; k < own.some(9, 3); k++) { const t = (k + 0.7) / 10, a: P3 = [m[0], m[1] - 0.1, m[2]], c = head[1]; b.at([lerp(a[0], c[0], t), lerp(a[1], c[1], t) - 0.12 * 4 * t * (1 - t), lerp(a[2], c[2], t)], 0.6, () => b.slab([[-0.1, 0], [0.1, 0], [0, -0.26]], 0.01, { color: CLOTHS[k % 5], kind: 'cloth', bevel: 0, ghost: true })); } });
    // --- Shade by the hour, along the side: a rail of brass, a glass that counts.
    const ra = at(2, 2.42), rc = at(3, 2.42), long = Math.abs(rc[0] - ra[0]); b.tube([ra, [lerp(ra[0], rc[0], 0.5), 2.4, lerp(ra[2], rc[2], 0.5)], rc], 0.03, 8, BRASS);
    const hang = (t: number, what: () => void): void => b.at([lerp(ra[0], rc[0], t), 2.42 - 0.02 * Math.sin(t * Math.PI), lerp(ra[2], rc[2], t)], 0, () => { runner(b); b.at([0.02, -0.17, -0.03], 0, what); }), mid = 1.2 / long;
    own.lived(b, () => { hang(0.2, () => b.at([0, -0.42, 0], 0.3, () => parasol(b, 0.62, dress.cloth[0], HUE.ivory, 0.75, 0.2))); hang(0.2 + mid, () => b.at([0, -0.74, 0], 0, () => parasol(b, 0.6, dress.door, HUE.ivory, 0.55, 0.52))); hang(0.72, () => furled(b, HUE.chevron)); hang(0.8, () => {}); hang(0.89, () => furled(b, dress.cloth[0], 1.0)); }, () => { hang(0.3, () => {}); hang(0.62, () => furled(b, toward(dress.cloth[0], 0xcbb592, 0.6))); });
    b.at([at(3, 0)[0] - s * 0.5, 0, -0.55], 0, () => { b.box(0.36, 0.78, 0.36, { ...wood, bevel: 0.02, soft: true }); b.at([0, 0.78, 0], 0.3, () => hourglass(b, alive)); });
    // --- What fell last night, and the place nobody takes.
    if (alive) b.at([X(-0.31), 0, -1.75], s * 0.06, () => tiers(b, own, w * 0.27, own.design.seed));
    b.at([X(-0.38), 0, -4.35], s * 0.5, () => table(b, own, Math.min(2.2, w * 0.18), 0, tints[3][1], 0.75)); b.at([X(-0.02), 0, -5.05], 0, () => tiers(b, own, w * 0.24, own.design.seed + 3, 2));
    b.at([X(0.2), 0, -4.6], -s * 0.2, () => { trough(b, 0.01, 0.01, 0.01, wood); empties(b, own, own.some(5, 3)); }); b.at([X(0.13), 0, -4.9], 0.3, () => empties(b, own, 2));
    b.at([best[0], 0, best[1]], 0, () => kept(b, own, best[2], best[3]));
    b.at([X(-0.31), 0, -0.95], 0, () => { for (const x of [-0.85, 0.0, 0.8]) if (b.random() < 0.85) b.at([x, 0, b.between(-0.1, 0.1)], 0, () => pannier(b, own, b.between(0.22, 0.3), 0.3, own.design.seed + Math.round(x + 1))); }); b.at([X(0.4), 0, -2.05], 0.4, () => clutter(b, own, own.some(2, 1), 0.65));
    // Under the yard one hangs what has to dry.
    const line: [P3, P3] = [at(0, 1.98), at(1, 2.05)]; rope(b, ...line, 0.07, 0.014); for (let k = 0, n = own.some(8, 2); k < n; k++) { const t = (k + 0.6) / (n + 0.2); b.at([lerp(line[0][0], line[1][0], t), lerp(line[0][1], line[1][1], t) - 0.07 * 4 * t * (1 - t), lerp(line[0][2], line[1][2], t)], k, () => bunch(b, own, k + own.design.seed, b.between(0.4, 0.58))); }
    b.at([at(2, 2.05)[0] - s * 0.07, 2.05, -0.4], 0, () => sign(b, own)); for (const k of [0, 3]) { const [x, y, z] = at(k, 2.6), o = k ? -s : s; beam(b, [x, y, z], [x + o * 0.55, y + 0.12, z - 0.14], 0.07, 0.08, wood); hangLamp(b, own, [x + o * 0.48, y + 0.06, z - 0.12], 0.12); }
    if (alive) b.lamp([X(0), 2.4, -4.6], 6, 0.9); else b.at([X(0.1), 0, -1.0], 0, () => drift(b, w * 0.4, 0.3, 1.2));
  });
}
/** Behind a wall one unloads: a rug to beat over its top, what came this morning. `at`: the foot of the wall, outside. */
function behind(b: Builder, own: Own, at: P3, h: number, w: number): void {
  own.extra(b, 0.3, () => b.at(at, Math.PI, () => { b.at([w * 0.22, h, 0.06], 0, () => rug(b, 1.0, h * 0.72, [CLOTHS[own.design.seed % 4], HUE.ivory, CLOTHS[(own.design.seed + 2) % 4]], HUE.chevron, { teeth: 3 })); b.at([-w * 0.18, 0, 0.45], 0, () => clutter(b, own, own.some(3, 1), 0.68)); }));
}
/** The hour, in sand: what one buys here. */
function hourglass(b: Builder, alive: boolean): void {
  const wood: Look = { color: 0x7a4c2e, kind: 'wood', wear: 0.1, ghost: true };
  for (const y of [0, 0.5]) b.at([0, y, 0], 0, () => b.lathe([[0, 0], [0.15, 0], [0.15, 0.04], [0, 0.04]], 12, wood)); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.tube([[Math.sin(a) * 0.125, 0.03, Math.cos(a) * 0.125], [Math.sin(a) * 0.125, 0.5, Math.cos(a) * 0.125]], 0.012, 5, wood); }
  const q = (t: number) => 0.02 + 0.085 * Math.abs(Math.sin((t - 0.5) * Math.PI)) ** 0.7; b.lathe(Array.from({ length: 11 }, (_, k) => [q(k / 10), 0.04 + 0.046 * k] as P2), 12, { color: 0xcfe3dc, kind: 'glass', wear: -0.2, ghost: true });
  b.lathe([[0.085, 0.045], [0.08, alive ? 0.08 : 0.16], [0, alive ? 0.13 : 0.2]], 10, { color: 0xc98f4a, kind: 'sand', ghost: true }); if (alive) b.lathe([[0.02, 0.3], [0.07, 0.37], [0, 0.375]], 10, { color: 0xc98f4a, kind: 'sand', ghost: true });
}

/** One slope of tiles: ridge at the origin, eaves toward +z, `run` out and `drop` down. Mended by four different hands. */
function slope(b: Builder, own: Own, w: number, run: number, drop: number, north: boolean, skip: (x: number, t: number) => boolean): void {
  const base = tile(own), tints = [base, toward(base, 0xf0b27a, 0.4), toward(base, 0x7a3a2a, 0.45), toward(base, 0xb98a5a, 0.5)], long = Math.hypot(run, drop), lean = Math.atan2(drop, run), cols = Math.round(w / (0.36 + Math.max(0, w - 11) * 0.02)), rows = Math.round(long / 0.56), step = long / rows, seed = own.design.seed * 1.7 + (north ? 4 : 0);
  const sag = (x: number, t: number) => -0.12 * Math.cos((x / w) * Math.PI) * (1 - t * 0.85);
  b.sheet((u, v) => { const x = (u - 0.5) * (w - 0.1), t = 1 - v; return [x, -t * drop + sag(x, t) - 0.07, t * run]; }, 6, 2, 0.04, { color: HUE.dark, kind: 'wood', ghost: true });
  for (let row = 0; row < rows; row++) for (let k = 0; k < cols; k++) {
    const x = ((k + 0.5) / cols - 0.5) * w, t = (row + 0.5) / rows; if (skip(x, t) || (row && row < rows - 1 && b.random() < (own.alive ? 0.008 : 0.05))) continue;
    // Each hand has kept to its own corner of the roof.
    const zone = Math.sin(x * 0.9 + seed) + 0.8 * Math.sin(t * 4 + x * 0.5 + seed * 2), hue = tinted(b, tints[zone > 0.9 ? 1 : zone < -0.95 ? 2 : zone < -0.35 ? 3 : 0], 0.09), damp = north ? 0.45 : 0.06, r = (w / cols) * 0.57;
    b.at([x + b.between(-0.012, 0.012), -t * drop + sag(x, t) + b.between(0, 0.014), t * run], b.between(-0.04, 0.04), () => {
      b.sheet((u, v) => { const a = (0.04 + u * 0.92) * Math.PI, wide = r * (0.86 + 0.16 * v); return [Math.cos(a) * wide, Math.sin(a) * wide * 0.72 - 0.05, (v - 0.5) * (step + 0.13)]; }, north ? 3 : 4, 1, 0.02, { color: b.random() < damp ? toward(hue, HUE.moss, b.between(0.3, 0.7)) : hue, kind: 'terracotta', wear: 0.12, ghost: true });
      if (row === rows - 1 && k % 3 !== 1) b.at([0, -0.05, step / 2 + 0.02], 0, () => b.slab([[r * 0.93, 0], [r * 0.65, r * 0.48], [0, r * 0.68], [-r * 0.65, r * 0.48], [-r * 0.93, 0]], 0.03, { color: tinted(b, 0xd8c3a0, 0.08), kind: 'plaster', bevel: 0, ghost: true }));
    }, lean + 0.05);
  }
}
/** A great roof on forked trunks, straight as a barn; what must stay cool is hoisted into its beams. */
function hall(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), d = 5.6, zc = -d / 2 - 0.6, H = 2.5 + floors * 0.3, front = new Front(b, own), bays = w > 11.5 ? 4 : 3, X = (t: number) => t * (w - 1.0), rise = 1.75, over = 0.62, run = d / 2 + over, xf = -s * w * 0.16;
  const best = [s * w * 0.29, zc + d / 2 - 1.15, w * 0.2, 1.5] as const;
  // A step all around, hollow where one comes in; at the back, a wall from post to post, its niche, its water.
  front.hole({ flat: { box: [-0.7, 0, 0.7, 1.2], d: (x, y) => Math.max(Math.hypot(x, Math.max(0, y - 0.5)) - 0.7, -y) }, at: [xf, 0.55, zc - d / 2 + 0.43], deep: 0.3, flare: 0.05, frame: [0.13, 0.05] });
  front.raise([{ w: w - 0.2, h: 0.2, d: d + 0.75, at: [0, 0, zc], round: 0.25, batter: 0.05 }, { w: X(1) * (bays === 3 ? 0.667 : 0.75), h: 1.95, d: 0.46, at: [-s * X(bays === 3 ? 0.1667 : 0.125), 0.1, zc - d / 2 + 0.2], round: 0.14, batter: 0.04, worn: 0.5 }], { chips: 0, scars: [{ at: [-s * w * 0.3, 1.5, zc - d / 2 + 0.43], size: 0.7, tall: 0.7 }], foot: { h: 0.23, look: { ...own.foot, color: toward(own.foot.color, HUE.pale, 0.55), kind: 'stone', wear: 0.1 } }, cut: [box(1.3, 0.2, 0.7, 0.09).at(s * w * 0.07, 0.13, -0.15)], cell: 0.1 });
  b.at([0, 0.2, zc], 0, () => {
    // Trunks as they came, on stones; the one of the corner has started again.
    for (const z of [-1, 1]) for (let k = 0; k <= bays; k++) { const x = X(k / bays - 0.5), zz = z * (d / 2 - 0.15); b.at([x, 0, zz], b.between(-0.2, 0.2), () => b.box(0.5, 0.3, 0.5, { ...STONEWORK, color: tinted(b, HUE.pale, 0.1), bevel: 0.05, soft: true })); trunk(b, [x, 0.28, zz], [x, H + 0.04, zz], 0.145, wood, k === 0 || k === bays ? 0 : 0.5); if (k === 0 || k === bays) beam(b, [x, H - 0.75, zz], [x + (k ? -0.62 : 0.62), H - 0.08, zz], 0.1, 0.12, wood); beam(b, [x, H - 0.7, zz], [x, H - 0.06, zz - z * 0.6], 0.09, 0.11, wood); }
    for (const z of [-1, 1]) beam(b, [-w / 2 + 0.02, H + 0.1, z * (d / 2 - 0.15)], [w / 2 - 0.02, H + 0.1, z * (d / 2 - 0.15)], 0.2, 0.22, wood);
    // Trusses: the frame shows at both ends, one end is boarded against the rain.
    const top = H + 0.26 + rise, eave = H + 0.26 - (rise * over) / (d / 2);
    for (let k = 0; k <= bays; k++) { const x = X(k / bays - 0.5), y = top - 0.24 - 0.12 * Math.cos((x / w) * Math.PI); beam(b, [x, H + 0.24, -d / 2 - 0.1], [x, H + 0.24, d / 2 + 0.1], 0.17, 0.2, wood); beam(b, [x, H + 0.3, 0], [x, y, 0], 0.14, 0.14, wood); for (const z of [-1, 1]) { beam(b, [x, y, 0], [x, eave - 0.18, z * (run - 0.05)], 0.12, 0.15, wood); beam(b, [x, H + 0.75, 0], [x, H + 0.95, z * d * 0.2], 0.08, 0.1, wood); } }
    const north = -s, wall = X(0.5) + 0.02; b.at([north * wall, H + 0.36, 0], north * Math.PI / 2, () => { const n = 15; for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * (d - 0.3), h = (rise - 0.24) * (1 - Math.abs(x) / (d / 2)) + 0.02; if (h > 0.12 && !(k === 4 && !alive)) b.at([x, 0, 0], 0, () => b.box((d - 0.3) / n - 0.012, h, 0.035, { color: tinted(b, k === 9 ? dress.door : wood.color, 0.14), kind: 'wood', wear: 0.25, bevel: 0 }), 0, b.between(-0.012, 0.012)); } });
    // The roof itself, and the vent that lets the heat out, off its middle.
    const vx = s * w * 0.2, vw = 1.5, tin = [-s * w * 0.13, 0.52] as const, rw = w + 0.35, slip = (x: number, t: number, fr: boolean) => (Math.abs(x - vx) < vw / 2 - 0.05 && t < 0.2) || (fr && Math.abs(x - tin[0]) < 0.62 && Math.abs(t - tin[1]) < 0.17);
    b.at([0, top, 0], 0, () => { slope(b, own, rw, run, rise + (rise * over) / (d / 2), false, (x, t) => slip(x, t, true)); }); b.at([0, top, 0], Math.PI, () => slope(b, own, rw, run, rise + (rise * over) / (d / 2), true, (x, t) => slip(-x, t, false)));
    const pitch = Math.atan2(rise, d / 2), fall = (z: number) => top - (z * rise) / (d / 2);
    b.at([tin[0], fall(tin[1] * run) - 0.02, tin[1] * run], 0, () => { for (const [x, z, hue, q] of [[-0.32, 0, 0x7f9aa0, 0.02], [0.33, 0.06, 0x9a6a4a, -0.03]] as const) b.at([x, 0.02 + z * 0.3, z], q, () => b.sheet((u, v) => [(u - 0.5) * 0.74, 0.026 * Math.sin(u * TAU * 5), (0.5 - v) * 1.28], 20, 1, 0.012, { color: hue, kind: 'metal', wear: 0.4, ghost: true })); for (const [x, z] of [[-0.45, 0.45], [0.3, -0.35]]) b.at([x, 0.04, z], b.random(), () => b.box(0.2, 0.12, 0.17, { ...STONEWORK, bevel: 0.04, soft: true })); }, pitch);
    for (let k = 0, n = Math.round(rw / 0.42); k < n; k++) { const x = ((k + 0.5) / n - 0.5) * rw; if (Math.abs(x - vx) < vw / 2) continue; b.at([x, top + 0.015 - 0.12 * Math.cos((x / rw) * Math.PI), 0], b.between(-0.05, 0.05), () => b.sheet((u, v) => { const a = u * Math.PI, r = 0.16 + 0.015 * v; return [(v - 0.5) * 0.5, Math.sin(a) * r * 0.85, -Math.cos(a) * r]; }, 5, 1, 0.024, { color: tinted(b, tile(own), 0.14), kind: 'terracotta', wear: 0.1, ghost: true })); }
    b.at([vx, top - 0.34, 0], 0, () => { const vd = 0.86; for (const x of [-1, 1]) for (const z of [-1, 1]) beam(b, [x * (vw / 2 - 0.06), 0, z * (vd / 2 - 0.05)], [x * (vw / 2 - 0.06), 0.72, z * (vd / 2 - 0.05)], 0.1, 0.1, wood); for (const z of [0, Math.PI]) b.at([0, 0.7, 0], z, () => b.at([0, 0, vd / 2 - 0.02], 0, () => slats(b, vw - 0.18, 0.42, { color: dress.door, kind: 'wood', wear: 0.2 }), alive ? -0.35 : 0)); for (const x of [-1, 1]) b.at([x * (vw / 2 - 0.05), 0.7, 0], x * Math.PI / 2, () => slats(b, vd - 0.14, 0.42, { color: dress.door, kind: 'wood', wear: 0.2 }));
      for (const z of [-1, 1]) b.sheet((u, v) => { const t = z > 0 ? 1 - v : v; return [(u - 0.5) * (vw + 0.4), 1.06 - 0.36 * t + 0.02 * Math.sin(u * 40), z * t * (vd / 2 + 0.26)]; }, 12, 2, 0.025, { color: alive ? HUE.copper : 0x8fa08a, kind: 'copper', wear: 0.25, ghost: true }); b.at([0, 1.05, 0], 0, () => { beam(b, [-vw / 2 - 0.22, 0, 0], [vw / 2 + 0.22, 0, 0], 0.09, 0.06, wood); }); });
    // The hoist: its beam sticks out of the open gable, the whole street knows by it what has come in.
    const hx = s * (w / 2 + 0.1), hy = H + 0.95; beam(b, [s * (w / 2 - 1.6), hy, 0.1], [hx + s * 0.32, hy, 0.1], 0.14, 0.18, wood); b.at([hx + s * 0.16, hy - 0.2, 0.1], Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.lathe([[0.03, -0.03], [0.1, -0.03], [0.075, 0], [0.1, 0.03], [0.03, 0.03]], 12, painted(own, HUE.chevron)), Math.PI / 2)); b.tube([[hx + s * 0.16, hy - 0.12, 0.2], [hx + s * 0.14, alive ? 1.95 : 1.1, 0.2]], 0.013, 5, { color: 0xc7ad7d, kind: 'straw', ghost: true }); b.tube([[hx + s * 0.16, hy - 0.12, 0.0], [X(s * 0.5) + s * 0.1, 1.15, -0.0]], 0.013, 5, { color: 0xc7ad7d, kind: 'straw', ghost: true });
    own.lived(b, () => b.at([hx + s * 0.14, 1.45, 0.2], 0.4, () => { pannier(b, own, 0.26, 0.3, own.design.seed + 1); for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.26, 0.3, Math.cos(a) * 0.26], [0, 0.56, 0]], 0.009, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); }));
    // --- Up in the beams: the store. Each rope has its cleat, each basket its owner.
    for (let k = 0, n = own.some(5, 2); k < n; k++) b.apart(() => { const x = X((k + 0.5) / n - 0.5) + b.between(-0.2, 0.2), z = b.between(-1.2, 1.2), y = alive ? H - b.between(0.4, 0.95) : k === 1 ? 0.03 : H - 0.8; b.at([x, y, z], b.random() * 3, () => { pannier(b, own, 0.25, 0.26, k); if (y > 0.1) for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.25, 0.27, Math.cos(a) * 0.25], [0, 0.55, 0]], 0.009, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); }); if (y > 0.1) b.tube([[x, y + 0.54, z], [x, H + 0.2, z]], 0.012, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); });
    for (let k = 0; k < bays; k++) { const n = own.some(4, 1); if (k === (s > 0 ? bays - 1 : 0)) continue; for (let j = 0; j < n; j++) b.at([X((k + (j + 1) / (n + 1)) / bays - 0.5), H, d / 2 - 0.15], j, () => bunch(b, own, j + k + own.design.seed, b.between(0.42, 0.62))); }
    // --- The scales of everybody, over a round stone: the only thing here that is never moved.
    b.at([s * w * 0.05, 0, 0.1], 0, () => { b.lathe([[0.62, 0], [0.55, 0.06], [0.34, 0.14], [0.32, 0.5], [0.6, 0.6], [0.64, 0.7], [0.6, 0.74], [0, 0.74]], 18, STONEWORK); b.at([0, 0.74, 0], 0, () => own.lived(b, () => { b.at([-0.2, 0, 0.1], 0, () => bowl(b, 0.16, CLOTHS[3], EARTHS[1])); b.at([0.25, 0, 0], 0, () => jug(b, 0.24, 0x56697f)); })); b.at([0, H + 0.1, 0], 0, () => { b.tube([[0, 0, 0], [0, -0.55, 0]], 0.012, 5, BRASS); b.at([0, -0.55, 0], 0, () => scales(b, 0.95, alive ? 0.16 : 0.42)); }); });
    const c = cloths(own);
    b.at([-s * w * 0.3, 0, d / 2 - 0.55], 0, () => tiers(b, own, w * 0.27, own.design.seed + 2, 3)); b.at([-s * w * 0.4, 0, -1.0], s * Math.PI / 2, () => table(b, own, 1.7, 0, c[1][0], 0.75)); b.at([s * w * 0.4, 0, -1.1], -s * Math.PI / 2, () => tiers(b, own, 1.9, own.design.seed + 5, 3)); b.at([s * w * 0.13, 0, -1.75], 0, () => table(b, own, w * 0.16, 2, c[3][1], 0.75)); b.at([s * w * 0.25, 0, -2.15], 0.2, () => empties(b, own, own.some(5, 3)));
    b.at([best[0], 0.005, best[1] - zc], 0, () => kept(b, own, best[2], best[3])); b.at([-s * w * 0.1, 0, d / 2 - 0.35], 0, () => clutter(b, own, own.some(2, 1), 0.6));
    // --- The wall works: a shelf, the prices of the day, what sweeps.
    b.at([-s * w * 0.36, 1.35, -d / 2 + 0.44], 0, () => { b.at([0, 0, 0.11], 0, () => b.box(1.1, 0.04, 0.24, { ...wood, bevel: 0.01, ghost: true })); for (const x of [-0.4, 0.4]) beam(b, [x, -0.22, 0], [x, -0.02, 0.18], 0.04, 0.05, wood); for (let k = 0; k < own.some(4, 1); k++) b.at([-0.38 + k * 0.25, 0.04, 0.1], 0, () => urn(b, b.between(0.18, 0.27), CLOTHS[(k + 1) % 4], HUE.ivory, false)); });
    for (const [x, kind] of [[0.045, 'rake'], [0.075, 'spade']] as const) b.at([s * w * x, 0, -d / 2 + 0.62], 0, () => tool(b, kind, 1.3), -0.12);
    for (const [k, y] of [[1, 1.25], [2, 1.35]] as const) b.at([X(k / bays - 0.5), y, d / 2 - 0.15 + 0.17], 0, () => { b.box(0.34, 0.44, 0.03, { color: 0x3a3f42, kind: 'stone', bevel: 0.01, ghost: true }); for (let j = 0; j < 4; j++) b.at([b.between(-0.03, 0.02), 0.08 + j * 0.085, 0.017], 0, () => b.box(b.between(0.12, 0.24), 0.018, 0.006, { color: 0xe8e2d0, kind: 'plain', bevel: 0, ghost: true })); b.at([0, 0.44, -0.02], 0, () => b.tube([[-0.1, 0, 0.01], [0, 0.12, 0], [0.1, 0, 0.01]], 0.008, 4, IRON)); });
    if (alive) own.extra(b, 0.25, () => { const x = X(-s * 0.5); foliage(b, [{ at: [x, H + 0.0, d / 2 + 0.05], r: 0.36 }, { at: [x, H - 0.45, d / 2 + 0.02], r: 0.28 }, { at: [x + s * 0.4, H - 0.02, d / 2 + 0.05], r: 0.26 }], { leaf: 0.19, flower: 0.12 }); });
    // A bell opens it.
    b.at([s * (w / 2 - 0.75), H, d / 2 - 0.1], 0, () => { b.tube([[0, 0.02, 0], [0, -0.12, 0]], 0.012, 4, IRON); b.lathe([[0.17, -0.42], [0.15, -0.38], [0.11, -0.24], [0.08, -0.14], [0, -0.11]], 14, BRASS); b.tube([[0, -0.3, 0], [0.01, -0.62, 0], [0.03, -1.0, 0.02]], 0.01, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); });
    own.extra(b, 0.35, () => b.at([-s * (w / 2 - 0.3), H - 0.02, 1.1], Math.PI / 2, () => rug(b, 1.5, 1.3, [c[0][0], c[0][1], c[0][0]], HUE.chevron, { teeth: 5 })));
    hangLamp(b, own, [-s * w * 0.22, H - 0.02, 1.2]); hangLamp(b, own, [s * w * 0.24, H - 0.02, 0.6], 0.45); if (alive) b.lamp([0, H - 0.4, -1.4], 7, 1.0);
  });
  b.at([X(s * 0.5) - s * 0.14, H - 0.35, -0.6], 0, () => sign(b, own));
  behind(b, own, [-s * w * 0.12, 0.02, zc - d / 2 - 0.12], 1.98, w * 0.55);
  // The water of the wall.
  const zf = zc - d / 2 + 0.45; b.at([xf, 0.2, zf + 0.35], 0, () => { b.clay(carve(0.04, box(1.5, 0.5, 0.7, 0.1), box(1.24, 0.6, 0.46, 0.1).at(0, 0.2, 0)), STONEWORK, { cell: 0.08, error: 0.012 }); if (alive) b.at([0, 0.38, 0], 0, () => b.slabFlat(1.28, 0.5, WET)); });
  pipe(b, [[xf, 2.0, zf - 0.6], [xf, 2.0, zf + 0.08], [xf, 1.25, zf + 0.08], [xf, 1.2, zf + 0.3]], 0.07, painted(own, HUE.water)); b.at([xf, 1.6, zf + 0.14], 0, () => valve(b, 0.2, 0.12)); if (alive) trickle(b, [xf, 1.15, zf + 0.32], 0.58, 0.03);
  if (!alive) { b.at([0, 0, -0.1], 0, () => drift(b, w * 0.7, 0.32, 1.0)); b.at([-s * w * 0.3, 0.2, -1.2], 0, () => shroud(b, w * 0.3, 2.0, 0.9, c0(own))); }
}
const c0 = (own: Own): readonly number[] => cloths(own)[2];
/** A wheel lying in the sky: eight spokes on one mast, three sails left. One turns it with the sun, and the shade walks around. */
function velum(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(4.5, w * 0.4), H = 3.55 + floors * 0.42, zc = -R - 0.15, cx = -s * (w * 0.05 + Math.max(0, w - 11) * 0.3), front = new Front(b, own), tints = cloths(own), n = 8, D = 8.2;
  const best = [cx + s * R * 0.42, -1.25, 1.8, 1.45] as const, at = (r: number, a: number, y = 0): P3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  ground(b, own, w, D, (x, z) => { const r = Math.hypot(x - cx, z - zc); return Math.max(path(Math.abs(r - 1.62), 0.2), 0.7 * path(Math.abs(x - cx + s * 0.35), 0.35) * (z > zc + 1 ? 1 : 0)); }, best);
  // Two arcs of clay, low, under the sails; a basin around the mast; a wall at the back to lean on.
  const Q = R * 0.68, ring: Shape = lathe({ box: [Q - 0.45, -0.3, Q + 0.45, 0.85], d: (x, y) => Math.max(Math.abs(x - Q) - 0.33 - 0.07 * Math.exp(-Math.max(0, y) / 0.2), y - 0.75, -0.3 - y) }).at(cx, 0, zc), open: Shape[] = [-1, 0, 1, 2].map((k) => { const a = s * (0.25 + k * 0.62); return box(2.2, 3, 2.6, 0.1).at(cx + Math.sin(a) * Q, -0.5, zc + Math.cos(a) * Q, a); });
  open.push(box(1.1, 3, 2.4, 0.1).at(cx + Math.sin(-s * 1.75) * Q, -0.5, zc + Math.cos(-s * 1.75) * Q, -s * 1.75));
  b.at([0, FLOOR, 0], 0, () => {
    front.raise([{ w: w * 0.46, h: 1.45, d: 0.42, at: [cx + s * w * 0.04, 0, -D + 0.35], round: 0.2, batter: 0.08 }], { more: [carve(0.12, ring, ...open), cylinder(1.0, 0.56, 0.12).at(cx, 0, zc)], cut: [carve(0, cylinder(0.78, 0.6, 0.05).at(cx, 0.28, zc), cylinder(0.34, 1, 0.05).at(cx, 0, zc))], soft: 0.06, cell: 0.1 });
    if (alive) b.at([cx, 0.46, zc], 0, () => pool(b, 0.3, 0.8));
    b.at([cx, 0, zc], 0, () => {
      const L = [1, 0.96, 0.8, 0.98, 0.74, 0.9, 0.7, 0.86].map((q) => q * R), a0 = (k: number) => s * (-1.28 + ((k % n) / n) * TAU), tip = (k: number, q: number): P3 => { const r = lerp(0.3, L[((k % n) + n) % n], q), p = at(r, a0(k)); return [p[0], H - 0.29 * r - s * p[0] * 0.05 - p[2] * 0.03, p[2]]; }, high = H + 1.6;
      b.tube([[0, 0.2, 0], [0.05, H * 0.5, 0.02], [0.01, H + 0.4, 0], [-0.04, high, 0]], (t) => 0.22 - 0.12 * t, 11, wood);
      for (const y of [1.75, 2.1]) b.at([0.03, y, 0.01], 0, () => b.lathe([[0.17, 0], [0.225, 0.01], [0.225, 0.08], [0.17, 0.09]], 14, IRON));
      // The hub, and what holds it all: ropes from the head of the mast.
      b.at([0.01, H, 0], 0, () => { b.lathe([[0.2, -0.17], [0.4, -0.13], [0.42, 0.1], [0.3, 0.17], [0.19, 0.2]], 16, { ...wood, color: toward(wood.color, 0x3a2418, 0.25) }); b.at([0, 0.02, 0], 0, () => b.lathe([[0.41, -0.05], [0.445, -0.04], [0.445, 0.04], [0.41, 0.05]], 16, IRON)); });
      b.at([-0.04, high, 0], 0, () => { b.lathe([[0.08, -0.06], [0.17, -0.02], [0.17, 0.05], [0.09, 0.09], [0.12, 0.17], [0.08, 0.26], [0, 0.3]], 12, BRASS); b.at([0, 0.3, 0], 0, () => { b.tube([[0, -0.05, 0], [0, 0.55, 0]], 0.014, 5, IRON); b.at([0, 0.3, 0], s * 0.4, () => b.slab([[0, 0], [0.55, 0.13], [0.5, 0], [0.55, -0.13]], 0.012, { color: dress.cloth[0], kind: 'cloth', bevel: 0, ghost: true })); }); });
      for (let k = 0; k < n; k++) { const from = tip(k, 0), to = tip(k, 1); b.tube([from, [lerp(from[0], to[0], 0.5), lerp(from[1], to[1], 0.5) + 0.05, lerp(from[2], to[2], 0.5)], [to[0] * 1.03, to[1], to[2] * 1.03]], (t) => 0.075 - 0.03 * t, 7, wood); rope(b, [-0.04, high - 0.02, 0], tip(k, 0.82), 0.05, 0.013); b.at(tip(k, 0.82), a0(k), () => b.lathe([[0.05, -0.05], [0.075, 0], [0.05, 0.05]], 8, { color: 0xb08a58, kind: 'straw', ghost: true }), Math.PI / 2); rope(b, tip(k, 0.98), tip(k + 1, 0.98), 0.1, 0.013); if (![0, 1, 3].includes(k)) rope(b, tip(k, 0.55), tip(k + 1, 0.55), 0.05, 0.011); }
      // Three sails, from three ships: a long one, one that is reefed, one that has been let out.
      const sails: [k: number, from: number, to: number, tints: readonly number[], hem: number][] = [[0, 0.1, 0.97, tints[0], 0.75], [1, 0.08, 0.66, [tints[1][1], tints[1][0]], 0.3], [3, 0.1, 0.95, tints[2], 0.5]];
      sails.forEach(([k, from, to, hues, hem], i) => b.apart(() => {
        if (!alive && i !== 2) { if (i === 0) b.at(tip(0, 0.92), a0(0) + 0.6, () => torn(b, tip(0, 0.92)[1] - 0.05, 1.9, hues)); return; }
        const phase = b.random() * 6, form = (u: number, v: number): P3 => { const q = lerp(from, to, v), p = tip(k, q), o = tip(k + 1, q), t = 0.015 + u * 0.97, slack = Math.sin(t * Math.PI), tied = Math.abs(Math.sin(v * Math.PI * 5)); return [lerp(p[0], o[0], t), lerp(p[1], o[1], t) - 0.07 - slack * (0.12 + 0.34 * v) - 0.055 * tied * (1 - slack * 0.6) - 0.03 * Math.sin(t * 13 + phase) * v, lerp(p[2], o[2], t)]; };
        const m = hues.length; for (let j = 0; j < m; j++) { const color = tinted(b, hues[j], 0.05), flip = (u: number) => (s > 0 ? (j + u) / m : (j + 1 - u) / m), look: Look = { color, kind: 'cloth', wear: 0.16, ghost: true }; b.sheet((u, v) => form(flip(u), 1 - v), 4, 15, 0.016, look);
          b.sheet((u, v) => { const t = flip(u), p = form(t, 1), h = hem * (1 - v) * (0.8 + 0.2 * Math.sin(t * 9 + phase)), out = 1 + (0.03 * Math.sin(t * 17 + phase) + 0.02) * (1 - v); return [p[0] * out, p[1] - h, p[2] * out]; }, 6, 3, 0.014, { ...look, color: tinted(b, j % 2 ? hues[0] : toward(hues[(j + 1) % m], HUE.ivory, 0.2), 0.05) }); }
        // Tied to its spokes by turns of cord.
        for (const e of [k, k + 1]) for (let j = 0; j <= 5; j++) b.at(tip(e, lerp(from, to, j / 5)), a0(e), () => b.lathe([[0.06, -0.03], [0.095, 0], [0.06, 0.03]], 7, { color: 0xc7ad7d, kind: 'straw', ghost: true }), Math.PI / 2);
        if (i === 1) b.tube(Array.from({ length: 9 }, (_, j) => { const p = form(j / 8, 1); return [p[0] * 1.02, p[1] - 0.05, p[2] * 1.02] as P3; }), (t) => 0.09 + 0.02 * Math.sin(t * 25), 8, { color: hues[0], kind: 'cloth', wear: 0.2, ghost: true });
      }));
      // The slice of the best place has stayed furled along its spoke.
      b.tube(Array.from({ length: 11 }, (_, i) => { const p = tip(2, 0.12 + 0.82 * (i / 10)); return [p[0], p[1] - 0.15 - 0.03 * Math.abs(Math.sin(i * 1.57)), p[2]] as P3; }), (t) => 0.095 + 0.03 * Math.sin(t * 31), 9, { color: tints[3][0], kind: 'cloth', wear: 0.2, ghost: true }); for (let j = 0; j < 4; j++) b.at(tip(2, 0.2 + 0.22 * j), a0(2), () => b.at([0, 0, 0.09], 0, () => b.lathe([[0.15, -0.02], [0.18, 0], [0.15, 0.02]], 9, { color: 0xc7ad7d, kind: 'straw', ghost: true })), Math.PI / 2);
      // From the bare spokes hangs what may be in the sun; a bag of sand balances the sails.
      for (const [k, q] of [[5, 0.9], [6, 0.9]] as const) hangLamp(b, own, [tip(k, q)[0], tip(k, q)[1] - 0.04, tip(k, q)[2]], 0.7); { const p = tip(7, 0.9); rope(b, p, [p[0], p[1] - 0.75, p[2]], 0, 0.014); b.at([p[0], p[1] - 1.3, p[2]], 0, () => bag(b, 0.58, 0xc7ae80, EARTHS[4])); }
      for (let k = 0, m = own.some(6, 1); k < m; k++) { const p = tip(k < 3 ? 0 : 4, 0.4 + 0.18 * (k % 3)), y = Math.max(0, p[1] - 2.5); if (k < 3) b.tube([[p[0], p[1], p[2]], [p[0], p[1] - y, p[2]]], 0.01, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); b.at([p[0], p[1] - (k < 3 ? y : 0.04), p[2]], k, () => bunch(b, own, k + own.design.seed, 0.55)); }
      // --- What turns it: pegs under a ring, a cage of bars, a yellow wheel for two hands.
      const gy = 1.02, gr = 0.62; b.at([0.03, gy, 0], 0, () => { b.lathe([[0.16, -0.05], [gr + 0.09, -0.05], [gr + 0.09, 0.05], [0.16, 0.05]], 22, { ...wood, color: toward(wood.color, 0xc99a5e, 0.35) }); for (let k = 0; k < 20; k++) b.at(at(gr, (k / 20) * TAU + 0.15), 0, () => b.lathe([[0.028, 0.04], [0.026, 0.17], [0, 0.18]], 6, { color: 0xe0c08a, kind: 'wood', ghost: true })); for (let k = 0; k < 4; k++) b.at([0, 0.07, 0], k * 0.785, () => b.box(gr * 2, 0.05, 0.09, { ...wood, bevel: 0.01 })); });
      const ay = gy + 0.25; b.at([0, ay, gr - 0.06], 0, () => { for (const z of [0, 0.2]) b.at([0, 0, z], 0, () => b.lathe([[0, -0.015], [0.16, -0.015], [0.16, 0.015], [0, 0.015]], 12, wood), Math.PI / 2); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; b.tube([[Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0], [Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.2]], 0.018, 5, { color: 0xe0c08a, kind: 'wood', ghost: true }); } }); b.tube([[0, ay, gr - 0.1], [0, ay, 1.42]], 0.032, 7, IRON); for (const x of [-1, 1]) beam(b, [x * 0.26, 0, 1.2], [x * 0.03, ay + 0.03, 1.2], 0.09, 0.1, wood); b.at([0, ay, 1.4], 0, () => valve(b, 0.36, 0.1));
      // --- On the arcs and before them, what there is today.
      b.at([...at(Q, -s * 1.02, 0)] as P3, 0, () => {}); const spot = (r: number, a: number, draw: () => void) => b.at(at(r, a), a, draw);
      if (alive) spot(Q + 0.95, -s * 0.78, () => tiers(b, own, 2.0, own.design.seed + 1, 3)); else spot(Q + 0.2, -s * 0.85, () => shroud(b, 3.0, 2.2, 0.9, tints[2]));
      spot(Q, -s * 2.35, () => b.at([0, 0.75, 0], 0, () => { drape(b, 1.5, 0.66, [tints[3][1], dress.door], 0.28); goods(b, own, 1.3, 1); })); spot(Q, s * 2.65, () => b.at([0, 0.75, 0], 0, () => goods(b, own, 1.6, 0)));
      spot(Q + 0.5, s * 1.5, () => (alive ? tiers(b, own, 1.9, own.design.seed + 4, 2) : table(b, own, 1.7, 2, tints[0][1], 0.75))); spot(Q + 0.3, s * 2.12, () => empties(b, own, own.some(5, 3)));
      spot(Q + 1.0, -s * 1.42, () => clutter(b, own, own.some(3, 1), 0.62)); if (alive) b.lamp([0, 2.2, 1.6], 7, 1.1);
    });
    behind(b, own, [cx + s * w * 0.04, 0, -D + 0.1], 1.4, w * 0.44);
    b.at([best[0], 0, best[1]], 0, () => kept(b, own, best[2], best[3]));
    const px = s * (w / 2 - 0.45); b.at([px, 0, -0.45], 0, () => { mast(b, 2.7, 0.06, wood); b.at([0, 2.45, 0.02], 0, () => sign(b, own)); });
    own.extra(b, 0.35, () => b.at([px - s * 0.42, 0, -0.75], 0, () => pot(b, 0.26, 0.45, tile(own), alive ? 'agave' : 'none')));
    if (w > 12.4) b.at([s * (w / 2 - 1.5), 0, -3.1], -s * 0.35, () => { tiers(b, own, 1.9, own.design.seed + 2, 2); b.at([-s * 1.5, 0, -0.4], 0.4, () => empties(b, own, own.some(4, 2))); });
    if (!alive) { b.at([cx - s * 1.6, 0, -0.75], 0, () => drift(b, w * 0.36, 0.32, 1.2)); litter(b, 40, () => ({ at: [b.between(-0.4, 0.4) * w, 0.02, b.between(-3, 0)], turn: b.random() * 6, rise: 0.1 }), 0.14); }
  });
}

/** No wall: what is sold here first is the shade. */
export const TYPE: Typology = {
  name: 'Marché couvert', floors: [1, 3], width: [9, 14], deep: 8.5, matters: ['adobe', 'stone', 'brick', 'lime'], dresses: ['petals', 'belt', 'gardens', 'pistil', 'harbour', 'edge'],
  plans: ['Les voiles', 'La halle', 'La roue d’ombre'],
  draw(b, own) { [sails, hall, velum][own.plan](b, own); },
};
