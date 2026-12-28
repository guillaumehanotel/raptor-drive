import { tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse } from '../../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../../architecture/mesh';
import { strand } from '../../home/iron';
import { HUE, sack as openSack, timber } from '../../quarter/fittings';
import { cascade, pool } from '../../quarter/parts-e';
import { BOARD, LOWER, SAILS, UPPER, VAT, WHEEL } from './plan';
import { TAU } from './tower';

const IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.25, ghost: true };
const OAK = 0x7a4c2e, DRY = [0xc0a05a, 0xb08c48, 0xcfb06a, 0x9c7a3e, 0xa9954e];

/** One dry palm: folded along its rib, ragged at its edge. From the origin along +x. */
function palm(b: Builder, long: number, wide: number, color: number, droop: number): void {
  b.sheet((u, v) => { const w = wide * Math.sin(Math.min(1, u * 1.5 + 0.12) * Math.PI * 0.5) * (1 - 0.86 * u ** 3) * (1 + 0.1 * Math.sin(u * 38)), s = (v - 0.5) * 2; return [u * long, s * w * 0.5 + droop * u * u, 0.12 * Math.abs(s) * w + 0.1 * u * (1 - u)]; }, 14, 4, 0.014, { color, kind: 'straw', wear: 0.1, ghost: true }, { color: tinted(b, 0x8a6a36), kind: 'straw', ghost: true });
}

/** The four sails, the axle through the wall and the brake wheel behind it. The axle along z, the middle at the origin. Not two of them come from the same mill. */
export function sails(b: Builder): void {
  const { z, long, r } = SAILS;
  b.at([0, 0, -1.75], 0, () => b.lathe([[0, 0], [0.17, 0], [0.17, 0.35], [0.3, 0.42], [0.31, 6.3], [0.34, 6.4], [0.36, z + 1.4], [0.42, z + 1.45], [0.42, z + 2.05], [0.3, z + 2.2], [0, z + 2.25]], 16, { color: OAK, kind: 'wood', wear: 0.22, ghost: true }), Math.PI / 2);
  for (const at of [-0.9, 0.7, 2.4, 4.4, 6.0, 7.6]) b.at([0, 0, at], 0, () => b.lathe([[0.31, 0], [0.36, 0.01], [0.36, 0.12], [0.31, 0.13]], 18, IRON), Math.PI / 2);
  // The brake wheel: eight fellies, four spokes, its pegs.
  b.at([0, 0, WHEEL.z], 0, () => {
    for (let k = 0; k < 8; k++) { const a0 = (k / 8) * TAU, w = TAU / 8 - 0.015; b.at([0, 0, 0], 0, () => b.slab([...Array.from({ length: 6 }, (_, n) => { const a = a0 + (n / 5) * w; return [Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r] as [number, number]; }), ...Array.from({ length: 6 }, (_, n) => { const a = a0 + (1 - n / 5) * w; return [Math.cos(a) * 1.1, Math.sin(a) * 1.1] as [number, number]; })], 0.26, { color: tinted(b, 0x8f5f3a, 0.1), kind: 'wood', wear: 0.2, bevel: 0.02, ghost: true })); }
    for (let k = 0; k < 4; k++) b.at([0, 0, 0.13], 0, () => timber(b, [0, 0.2, 0], [0, 1.15, 0], 0.2, 0.16, { color: 0x6b432b, kind: 'wood', wear: 0.2, ghost: true }), 0, (k / 4) * TAU + 0.4);
    for (let k = 0; k < 32; k++) { const a = (k / 32) * TAU; b.at([Math.cos(a) * 1.27, Math.sin(a) * 1.27, -0.2], 0, () => b.stamp('mill peg', (s) => s.lathe([[0.04, 0], [0.055, 0.03], [0.05, 0.22]], 7, { color: 0xb98a54, kind: 'wood', wear: 0.1, ghost: true })), Math.PI / 2); }
    b.at([0, 0, 0.1], 0, () => b.lathe([[WHEEL.r, -0.02], [WHEEL.r + 0.015, 0], [WHEEL.r + 0.015, 0.1], [WHEEL.r, 0.12]], 40, IRON), Math.PI / 2);
  });
  // The iron cross which holds the arms.
  b.at([0, 0, z], 0, () => { b.clay(fuse(0.06, cylinder(0.44, 0.34, 0.06).at(0, -0.17, 0, 0, 0, 0), box(1.7, 0.3, 0.4, 0.06).at(0, -0.15, 0), box(0.4, 0.3, 1.7, 0.06).at(0, -0.15, 0)), { ...IRON, color: 0x5a4038 }, { cell: 0.07, error: 0.01 }); }, Math.PI / 2);
  for (let k = 0; k < 4; k++) b.at([0, 0, z], 0, () => {
    const end = k === 1 ? long - 0.35 : long, color = [OAK, 0x8a5a38, OAK, 0x3f7f78][k];
    b.at([0, 0, 0], 0, () => timber(b, [0.3, 0, 0], [end, 0, 0], 0.24, 0.26, { color, kind: 'wood', wear: 0.25, ghost: true }));
    if (k === 3) {
      // This one comes from another mill: its lattice, its red canvas, and it turns well all the same.
      const n = 9;
      for (let i = 0; i <= n; i++) { const x = 1.7 + (i / n) * 5.7; b.at([x, 0.68, 0.02], 0, () => b.box(0.075, 1.9, 0.07, { color: 0x3f7f78, kind: 'wood', wear: 0.35, bevel: 0.01, ghost: true }), 0); b.at([x, -0.27, 0.02], 0, () => b.box(0.075, 0.95, 0.07, { color: 0x3f7f78, kind: 'wood', wear: 0.35, bevel: 0.01, ghost: true })); }
      for (const y of [1.6, 0.85]) timber(b, [1.6, y, 0.03], [7.5, y, 0.03], 0.07, 0.07, { color: 0x3f7f78, kind: 'wood', wear: 0.35, ghost: true });
      b.sheet((u, v) => [1.75 + u * 5.55, 0.1 + v * 1.5, 0.09 + 0.17 * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.sin(u * 17)) ], 26, 7, 0.02, { color: 0xa83a2c, kind: 'cloth', wear: 0.25, ghost: true }, { color: 0x8a3226, kind: 'cloth', ghost: true }, (u) => (Math.floor(u * 9) % 2 ? 0xa83a2c : 0xefd9ae));
      b.at([3.6, 0.85, 0.27], 0.02, () => b.slab([[-0.4, -0.3], [0.42, -0.34], [0.38, 0.3], [-0.36, 0.33]], 0.012, { color: 0xd9a441, kind: 'cloth', wear: 0.2, ghost: true }));
    } else {
      // Palms laid like the barbs of a feather, on both sides of the arm.
      const n = b.far ? 9 : 17;
      for (let i = 0; i < n; i++) { const t = i / (n - 1), x = 1.35 + t * (end - 1.9); for (const s of [1, -1]) { if (b.random() < (k === 1 ? 0.2 : 0.07)) continue; const l = (s > 0 ? 1.75 : 1.0) * (0.72 + 0.5 * Math.sin((0.15 + t * 0.8) * Math.PI)) * b.between(0.85, 1.12); b.at([x, s * 0.08, s * 0.03 + 0.06 + 0.02 * (i % 3)], 0, () => palm(b, l, b.far ? 0.72 : 0.5, tinted(b, b.pick(DRY), 0.1), -0.1 * s), b.between(-0.12, 0.12), s * (1.02 + b.between(-0.1, 0.1))); } }
      for (const s of [1, -1]) b.tube([[1.2, s * 0.55, 0.04], [end * 0.6, s * (s > 0 ? 0.95 : 0.6), 0.05], [end - 0.4, s * 0.45, 0.03]], 0.035, 6, { color: 0x6b432b, kind: 'wood', ghost: true });
      for (let i = 0; i < 6; i++) b.at([1.6 + i * 1.05, 0, 0], 0, () => b.lathe([[0.17, 0], [0.19, 0.02], [0.19, 0.12], [0.17, 0.14]], 8, { color: 0xcbb187, kind: 'straw', ghost: true }), 0, -Math.PI / 2);
    }
    // The pin of the board, and the ring at its end, which begs for a hook.
    b.at([r, 0, 0], 0, () => { b.at([0, 0, -1.45], 0, () => b.lathe([[0.055, 0], [0.055, 1.6]], 10, IRON), Math.PI / 2); b.at([0, 0.2, -0.62], 0, () => b.tube(Array.from({ length: 21 }, (_, n) => { const a = (n / 20) * TAU; return [0, Math.cos(a) * 0.2, Math.sin(a) * 0.2] as P3; }), 0.035, 8, { color: HUE.hand, kind: 'metal', wear: 0.2, ghost: true }, false)); });
  }, 0, (k / 4) * TAU);
}

/** What hangs from a pin at the origin: a board for sacks, on four ropes. He stands on it. */
export function board(b: Builder): void {
  const { w, d } = BOARD, y = -SAILS.hang;
  for (let k = 0; k < 5; k++) b.at([0, y - 0.07, (k - 2) * (d / 5)], 0, () => b.box(w - b.between(0, 0.06), 0.07, d / 5 - 0.012, { color: tinted(b, 0xa67a50, 0.12), kind: 'wood', wear: 0.25, bevel: 0.012, ghost: true }));
  for (const s of [-1, 1]) { b.at([s * (w / 2 - 0.1), y - 0.14, 0], 0, () => b.box(0.12, 0.08, d + 0.04, { color: 0x6b432b, kind: 'wood', wear: 0.2, bevel: 0.015, ghost: true })); b.at([s * (w / 2 - 0.02), y - 0.09, 0], 0, () => b.box(0.05, 0.1, d + 0.02, { color: HUE.hand, kind: 'metal', wear: 0.35, bevel: 0.01, ghost: true })); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([[0, 0.02, z * 0.42], [x * (w / 2 - 0.08), y + 0.02, z * (d / 2 - 0.06)]], 0.022, 6, { color: 0xc9a86a, kind: 'straw', ghost: true });
  b.at([0, 0, -0.5], 0, () => b.lathe([[0.06, 0], [0.1, 0.01], [0.1, 1.0], [0.06, 1.01]], 10, { color: HUE.brass, kind: 'metal', wear: 0.2, ghost: true }), Math.PI / 2);
}

/** The upright shaft from its pinion, which the wheel turns, to the stone that runs. Its foot at the origin. */
export function shaft(b: Builder): void {
  b.lathe([[0, 0], [0.09, 0], [0.12, 0.06], [0.16, 0.1], [0.16, 1.9], [0.12, 1.95], [0.1, 2.9], [0, 2.95]], 12, { color: OAK, kind: 'wood', wear: 0.15, ghost: true });
  for (const y of [0.16, 0.86]) b.at([0, y, 0], 0, () => b.lathe([[0, 0], [0.5, 0], [0.52, 0.03], [0.52, 0.08], [0.5, 0.11], [0, 0.11]], 20, { color: 0x8f5f3a, kind: 'wood', wear: 0.2, ghost: true }));
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; b.at([Math.sin(a) * 0.41, 0.24, Math.cos(a) * 0.41], 0, () => b.lathe([[0.045, 0], [0.045, 0.64]], 7, { color: 0xb98a54, kind: 'wood', ghost: true })); }
  // The running stone, dressed with furrows one can see turn.
  b.at([0, 2.42, 0], 0, () => {
    b.clay(carve(0.015, cylinder(1.08, 0.34, 0.05).uneven(0.015, 0.3, 8, 2), cylinder(0.2, 1).at(0, -0.3, 0), ...Array.from({ length: 8 }, (_, k) => box(0.75, 0.08, 0.05, 0.01).at(0.62 * Math.cos((k / 8) * TAU), 0.31, -0.62 * Math.sin((k / 8) * TAU), (k / 8) * TAU + 0.5))), { color: 0xd6c6a4, kind: 'stone', wear: 0.05, ghost: true }, { cell: 0.05, error: 0.007 });
    for (const s of [-1, 1]) b.at([s * 0.16, 0.36, 0], 0, () => b.box(0.34, 0.07, 0.12, IRON));
    b.at([0.86, 0.34, 0.1], 0, () => b.box(0.2, 0.03, 0.2, { color: HUE.red, kind: 'plain', bevel: 0.01, ghost: true }));
  });
}

/** The lever of the brake: its hinge at the origin. */
export function brake(b: Builder): void {
  timber(b, [0, -0.35, 0], [0, 1.35, 0], 0.1, 0.12, { color: 0x8a5a38, kind: 'wood', wear: 0.25, ghost: true });
  b.at([0, 1.3, 0], 0, () => b.lathe([[0.05, 0], [0.075, 0.05], [0.075, 0.22], [0.05, 0.28], [0, 0.29]], 10, { color: HUE.red, kind: 'wood', wear: 0.3, ghost: true }));
  b.at([-0.12, 0, 0], 0, () => b.lathe([[0.09, 0], [0.09, 0.24]], 12, IRON), 0, -Math.PI / 2);
  b.tube([[0, -0.32, 0], [-0.35, -0.55, -0.4], [-0.9, -1.0, -0.9]], 0.02, 6, { color: 0xb08a55, kind: 'straw', ghost: true });
}

/** A wheel to open, its axis along z. */
export function tapWheel(b: Builder): void {
  b.tube(Array.from({ length: 25 }, (_, n) => { const a = (n / 24) * TAU; return [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0] as P3; }), 0.034, 8, { color: HUE.hand, kind: 'metal', wear: 0.18, ghost: true }, false);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; b.tube([[0, 0, 0], [Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0]], 0.022, 6, { color: HUE.hand, kind: 'metal', wear: 0.18, ghost: true }); }
  b.at([0, 0, -0.18], 0, () => b.lathe([[0.05, 0], [0.05, 0.16], [0.075, 0.17], [0.075, 0.24], [0, 0.25]], 10, IRON), Math.PI / 2);
}

/** The water of the vat, at the level of the origin. */
export function level(b: Builder): void { pool(b, 0, VAT.r * 0.93); }

/** The first sack: drawn full, it is stretched as it fills. */
export function sack(b: Builder): void { openSack(b, 1.05, 0xd8c49b, 0xf6efdf); }

const BARK: Look = { color: 0x9a5f48, kind: 'wood', wear: 0.05, ghost: true };
function root(b: Builder, line: P3[], from: number, to: number, seed: number): void {
  const thick = (t: number) => from + (to - from) * t + 0.03 * Math.sin(t * 34 + seed);
  b.clay(strand(line, thick, line.length * (b.far ? 7 : 11)).uneven(0.045, 0.34, seed, 2), (x, y, z) => ({ ...BARK, color: Math.sin(x * 5 + y * 3 + z * 4) > 0.55 ? 0xb47a5c : 0x9a5f48 }), { cell: 0.075, error: 0.009 });
}
export function upper(b: Builder): void { root(b, UPPER, 0.62, 0.3, 3); }
export function lower(b: Builder): void { root(b, LOWER, 0.3, 0.2, 9); }
/** A knot, dry and split: what is under it shows. */
export function knot(b: Builder): void {
  b.clay(ellipsoid(0.36, 0.34, 0.36).uneven(0.06, 0.25, 5, 2), { color: 0x7d4636, kind: 'wood', wear: 0.05, ghost: true }, { cell: 0.045, error: 0.006, zones: [{ in: fuse(0, ...[0, 1, 2, 3].map((k) => box(0.05, 0.9, 0.9, 0.01).at(0, -0.45, 0, k * 0.8 + 0.3, 0.5 * (k % 2)))), look: { color: 0xffa23a, kind: 'lamp', glow: 0.8 } }] });
}
/** What the truck brings back at the end of its cable. */
export function stump(b: Builder): void { root(b, [[-0.6, 0.1, 0], [-0.1, 0.22, 0.1], [0.4, 0.1, -0.05], [0.75, 0.28, 0.1]], 0.24, 0.12, 4); for (const s of [-1, 1]) root(b, [[0.1, 0.18, 0], [0.25, 0.3, s * 0.35], [0.5, 0.2, s * 0.55]], 0.1, 0.04, 6 + s); }

/** The water in the trough, in the runnel, and what falls from the pipe. */
export function stream(b: Builder): void { b.at([0, 0, 0], 0, () => cascade(b, 0.95, 0.13)); }
/** m, of the flour that falls from the sleeve to the mouth of the sack. */
export const DROP = 5.1;
/** Flour: a soft column, and threads that wind about it. Turned about their axis, they come down. */
export function pour(b: Builder): void {
  const cord = (r: number, thick: number, turns: number, k: number, from: number, to: number, color: number) => b.tube(Array.from({ length: 34 }, (_, n) => { const t = from + ((to - from) * n) / 33, w = k * 2.399 + turns * t, own = r * (0.7 + 0.9 * t * t) * (1 + 0.1 * Math.sin(t * 19 + k)); return [Math.sin(w) * own, -DROP * t, Math.cos(w) * own] as P3; }), (t) => thick * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, 0.12 + t))) * (1 + 0.6 * t), 6, { color, kind: 'plain', wear: -0.3, ghost: true }, false);
  cord(0.018, 0.075, 9, 0, 0, 1, 0xf2e8d0); cord(0.03, 0.06, 11, 1, 0, 1, 0xfaf4e6); cord(0.035, 0.05, 8, 2, 0, 1, 0xeadfc4);
  for (let k = 0; k < 16; k++) { const from = b.between(0, 0.5); cord(b.between(0.09, 0.17), b.between(0.007, 0.018), b.between(5, 9), k, from, Math.min(1, from + b.between(0.3, 0.7)), k % 2 ? 0xfffaf0 : 0xf2e8d0); }
}
