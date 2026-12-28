import { rubble, stone } from '../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse } from '../architecture/clay/sdf';
import { curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { basket, crate, HUE, lantern, parcel, pot, shelf, timber } from '../quarter/fittings';
import { bucket, chain, cup, drum, hoist, kettle, lerp, log, rim, shade, stool, table, TAU, throwOver, tool, tyre, washing } from '../quarter/parts-a';
import { bench, cushion, hat as felt } from '../quarter/parts-b';
import { bundle, envelope } from '../quarter/parts-C';
import { pottedCactus, suitcase } from '../quarter/parts-d';
import { boots } from '../quarter/parts-e';
import { cloth, metal, paint, plate, sheets, TONE, wood, zigzag } from './iron';
import { stores } from './kit';
import { CARAVAN, HALL, hatOver } from './plan';

const { w: W, d: D, wall: T, floor: F } = HALL, RIGHT = W / 2 - T - 0.02, LEFT = -RIGHT, BACK = -D + T + 0.02;
/** Draws against a wall: x along it, seen from the room, z toward the room. */
export const on = (b: Builder, wall: 'right' | 'left' | 'back', along: number, draw: () => void): void => b.at(wall === 'right' ? [RIGHT, F, along] : wall === 'left' ? [LEFT, F, along] : [along, F, BACK], wall === 'right' ? -Math.PI / 2 : wall === 'left' ? Math.PI / 2 : 0, draw);
/** Where each preparation of the truck waits, in the frame of the house: the kit takes them from there (rig.ts). */
export const RACK = { z: -1.95 } as const;

/** Bench, tools, map, telephone: what serves every day. */
export function shop(b: Builder): void {
  bench1(b); board(b); map(b); desk(b); rack(b); engine(b); stores(b);
  for (const [x, z, drop] of [[-1.5, -2.75, 0.62], [1.5, -6.6, 0.62], [2.6, -2.75, 0.8]] as const) b.at([x, 3.62, z], 0, () => shade(b, drop, 0.27, 0x3f6f66, 0.75));
  // What rolls, drags, waits against the walls.
  b.at([3.1, F, -5.35], 0.4, () => drum(b, 0x7fa39a, { r: 0.25, h: 0.74 })); b.at([3.1, F + 0.74, -5.35], 0, () => { b.at([0.05, 0, 0.03], 0.3, () => bucket(b, 0.13, 0.22, 0xa9a196)); });
  b.at([2.1, F, -0.95], -0.5, () => jack(b));
  for (const [x, z, a] of [[1.35, -1.75, 0.2], [-1.05, -5.75, 0.1]] as const) b.at([x, F, z], a, () => b.at([-0.1, 0, 0], 0, () => b.slab([[0, 0], [0.24, 0], [0.24, 0.05], [0.04, 0.16], [0, 0.16]], 0.14, { ...wood(0xb0522e), bevel: 0.01 })));
}
function jack(b: Builder): void {
  b.box(0.2, 0.07, 0.62, { ...metal(0xb0432e), bevel: 0.02, soft: true }); for (const s of [-1, 1]) for (const z of [-0.24, 0.24]) b.at([s * 0.1, 0.045, z], 0, () => b.lathe([[0, 0], [0.045, 0], [0.045, 0.03], [0, 0.03]], 10, metal(0x3b3431)), 0, -Math.PI / 2 * s);
  b.tube([[0, 0.07, -0.2], [0, 0.2, 0.18]], 0.035, 8, metal(TONE.steel)); b.at([0, 0.19, 0.2], 0, () => b.lathe([[0.06, 0], [0.06, 0.03], [0, 0.035]], 12, metal(TONE.steel))); b.tube([[0, 0.09, 0.26], [0.02, 0.62, 0.72]], 0.018, 7, metal(HUE.hand, 0.1));
}
function bench1(b: Builder): void {
  on(b, 'right', -2.55, () => b.at([0, 0, 0.42], 0, () => {
    table(b, 3.3, 0.72, 0.74, 0x9a6a43);
    // Drawers, each with the handle he had that day.
    b.at([1.15, 0, -0.02], 0, () => { b.box(0.72, 0.68, 0.56, { color: 0x7fa39a, kind: 'wood', wear: 0.25, bevel: 0.015, soft: true }); for (let k = 0; k < 3; k++) b.at([0, 0.12 + k * 0.21, 0.28], 0, () => { b.slab(rectangle(0.62, 0.18, 0.01), 0.02, { ...wood([0x8fb0a4, 0xc98f4e, 0x8fb0a4][k]), bevel: 0.008 }); if (k === 0) b.tube([[-0.07, 0, 0.02], [-0.06, 0, 0.06], [0.06, 0, 0.06], [0.07, 0, 0.02]], 0.01, 5, metal(TONE.iron)); else if (k === 1) b.at([0, 0, 0.02], 0, () => b.lathe([[0.02, 0], [0.035, 0.03], [0, 0.045]], 9, metal(HUE.brass)), Math.PI / 2); else b.at([0, -0.03, 0.03], 0, () => tool(b, 'wrench', 0.16, metal(TONE.steel)), 0, Math.PI / 2); }); });
    b.at([-1.32, 0.74, 0.16], 0.25, () => { b.box(0.17, 0.12, 0.2, { ...metal(0x3f6f66, 0.2), bevel: 0.015, soft: true }); b.at([0, 0.1, 0.06], 0, () => b.box(0.3, 0.13, 0.07, { ...metal(0x3f6f66, 0.2), bevel: 0.012, soft: true })); b.at([0, 0.1, 0.17], 0, () => b.box(0.3, 0.13, 0.06, { ...metal(0x3f6f66, 0.2), bevel: 0.012, soft: true })); b.tube([[-0.16, 0.09, 0.26], [0.16, 0.09, 0.26]], 0.012, 6, metal(HUE.hand)); });
    // On it: a carburettor in pieces on a cloth, in the order in which it will go back.
    b.at([-0.42, 0.745, 0.05], 0.06, () => { b.slabFlat(0.72, 0.42, cloth(0xd8c49a)); const parts: [number, number, () => void][] = [[-0.24, 0.02, () => b.clay(carve(0.01, fuse(0.015, box(0.13, 0.13, 0.1, 0.02), cylinder(0.045, 0.2, 0.01).at(0, 0.02, 0)), cylinder(0.032, 0.3).at(0, 0, 0)), metal(0xb0a58e, 0.2), { cell: 0.018, error: 0.003 })], [-0.06, 0.08, () => b.lathe([[0.03, 0], [0.03, 0.02], [0, 0.02]], 10, metal(HUE.brass))], [0.05, -0.06, () => b.lathe([[0.045, 0], [0.045, 0.03], [0.03, 0.03], [0.03, 0]], 12, metal(TONE.steel))], [0.14, 0.07, () => b.tube([[-0.05, 0.012, 0], [0.06, 0.012, 0.01]], 0.01, 6, metal(HUE.brass))], [0.24, -0.02, () => b.lathe([[0.02, 0], [0.02, 0.05], [0.008, 0.06], [0, 0.06]], 8, metal(TONE.steel))], [0.27, 0.11, () => b.lathe([[0.012, 0], [0.012, 0.014], [0, 0.014]], 6, metal(HUE.brass))]]; for (const [x, z, draw] of parts) b.at([x, 0, z], x * 9, draw); });
    b.at([0.22, 0.74, -0.18], 0, () => { for (const [x, r, h, c] of [[0, 0.055, 0.16, 0xc2452e], [0.14, 0.05, 0.13, 0xd9b878], [0.27, 0.06, 0.18, 0x5f7a5f]] as const) b.at([x, 0, b.between(-0.02, 0.03)], 0, () => b.lathe([[r, 0], [r, h], [r * 1.05, h], [r * 1.05, h + 0.02], [0, h + 0.022]], 12, metal(c))); });
    // Jars of screws under a board, as his father did, if he had one.
    b.at([0, 0.42, 0.18], 0, () => { b.box(1.3, 0.03, 0.4, wood(0x8a5f3f)); for (let k = 0; k < 5; k++) b.at([-0.52 + k * 0.26, 0.03, 0.05], k, () => { b.lathe([[0.055, 0], [0.06, 0.02], [0.06, 0.12], [0.045, 0.14], [0.045, 0.15], [0, 0.15]], 12, { color: [0xc9a35e, 0x9c8a72, 0xb0703c, 0x8f8a80, 0xd9c49a][k], kind: 'glass', ghost: true }); b.at([0, 0.15, 0], 0, () => b.lathe([[0.05, 0], [0.05, 0.02], [0, 0.02]], 12, metal([0xc2452e, 0x7fa39a, 0xd9a441, 0xefd9ae, 0x7fa39a][k]))); }); });
    b.at([-0.9, 0, 0.0], 0.1, () => crate(b, 0.5, 0.42, 0.3, () => { for (let k = 0; k < 5; k++) b.at([b.between(-0.16, 0.16), 0.02 * k, b.between(-0.1, 0.1)], k, () => tool(b, b.pick(['wrench', 'pliers', 'hammer'] as const), 0.3, metal(b.pick([TONE.steel, 0xa9603f]))), -Math.PI / 2); }));
  }));
  b.at([2.05, F, -3.25], 0.7, () => { stool(b, 0.42, 0.18, 0xa9744a); b.at([0, 0.42, 0], 0, () => cushion(b, 0.3, 0.3, 0.06, TONE.red, TONE.red)); });
}
/** Each tool has its shadow painted on the board. One shadow has had no tool since the first day. */
function board(b: Builder): void {
  on(b, 'right', -2.0, () => b.at([0, 1.62, 0], 0, () => {
    b.slab(rectangle(2.35, 1.12, 0.04), 0.03, { color: 0xd8bf92, kind: 'wood', wear: 0.12, bevel: 0.01, ghost: true });
    for (const y of [-0.58, 0.58]) b.at([0, y, 0.02], 0, () => b.slab(rectangle(2.42, 0.06), 0.03, wood(0x7a4c2e)));
    (['wrench', 'wrench', 'wrench', 'hammer', 'saw', 'pliers', 'shears', 'trowel', 'wrench', 'hammer'] as const).forEach((which, k) => { const low = k > 4, x = -0.95 + (k % 5) * 0.475, y = low ? -0.27 : 0.27, long = [0.42, 0.36, 0.3, 0.37, 0.42, 0.34, 0.42, 0.4, 0.4, 0.36][k]; b.at([x, y, 0.031], b.between(-0.04, 0.04), () => { b.at([0, 0, 0], 0, () => tool(b, which, long * 1.14, { ...paint(k === 7 ? 0xa83a2c : 0x8c5c3c), fine: false })); if (k !== 7) { b.at([0.008, 0.0, 0.022], 0, () => tool(b, which, long, { color: [0x9a958c, 0xb0a99c, 0x9a958c, 0xa5603f, 0xb7ac96, 0x8d8780, 0x7fa39a, 0, 0xc2452e, 0x8d8780][k], kind: 'metal', wear: 0.2, fine: false })); b.at([0, long * 0.4, 0.02], 0, () => b.lathe([[0.012, 0], [0.012, 0.05], [0, 0.05]], 6, metal(TONE.iron)), Math.PI / 2); } }); });
  }));
  // Over it, what he found along the road, plates of every country he crossed.
  on(b, 'right', -2.0, () => { [[-0.86, 2.42], [-0.32, 2.46], [0.24, 2.41], [0.8, 2.47], [-0.58, 2.7], [0.0, 2.72], [0.55, 2.71]].forEach(([x, y], k) => b.at([x, y, 0.01], 0, () => plate(b, k * 3 + 1), 0, b.between(-0.06, 0.06))); });
}

/** The country, painted by himself: what he knows of it, a pin at each place where he has knocked. */
function map(b: Builder): void {
  on(b, 'back', -0.35, () => b.at([0, 1.72, 0], 0, () => {
    const w = 2.35, h = 1.5, at = (u: number, v: number): P3 => { const x = (u - 0.5) * w, y = (0.5 - v) * h; return [x, y, 0.072 + 0.007 * Math.sin(u * 21) * v + 0.05 * Math.max(0, u + v - 1.72) ** 2 * 6]; };
    b.slab(rectangle(w + 0.22, h + 0.22, 0.02), 0.03, { color: 0x8a5a3c, kind: 'wood', wear: 0.15, bevel: 0.012, ghost: true });
    const river = (u: number) => 0.47 + 0.12 * Math.sin(u * 5.5 + 0.6) - 0.2 * u, high = (u: number) => 0.25 + 0.05 * Math.sin(u * 9) + 0.02 * Math.sin(u * 23);
    b.sheet((u, v) => at(1 - u, v), 40, 28, 0.008, { ...cloth(0xe9d3a2, 0), kind: 'plain' }, undefined, (w1, v) => (Math.min(1 - w1, w1, v, 1 - v) < 0.02 ? 0xcfb27a : 0xe9d3a2));
    // Each land is a coat of paint over the paper, its edge drawn by one stroke; `n`: which coat.
    const coat = (form: (p: number, q: number) => P2, nu: number, nv: number, color: number, n: number) => b.sheet((p, q) => { const [u, v] = form(p, q), one = at(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))); return [one[0], one[1], one[2] + 0.0025 * n]; }, b.far ? Math.ceil(nu / 3) : nu, nv, 0.001, { ...paint(color, 0), ghost: true, fine: n > 2 });
    const isle = (u: number, v: number, r: number, wob: number, color: number, n: number, seed = 0) => coat((p, q) => { const a = p * TAU, own = q * r * (1 + wob * Math.sin(a * 3 + seed) + wob * 0.6 * Math.sin(a * 5 + seed * 2)); return [u + (Math.cos(a) * own) / 1.55, v + Math.sin(a) * own]; }, 44, 1, color, n), stroke = (from: number, to: number, line: (u: number) => number, thick: number | ((u: number) => number), color: number, n: number) => coat((p, q) => { const u = lerp(to, from, p); return [u, line(u) + (q - 0.5) * (typeof thick === 'number' ? thick : thick(u))]; }, 60, 1, color, n);
    coat((p, q) => { const u = lerp(0.965, 0.13 + 0.03 * Math.sin(q * 5), p); return [u, lerp(0.05, high(u), q)]; }, 60, 3, 0xc9784a, 1);
    for (let k = 0; k < 4; k++) stroke(0.17, 0.94, (u) => lerp(0.07, high(u), (k + 0.6) / 4.4), 0.009, 0xa9572f, 2);
    stroke(0.13, 0.965, high, 0.011, 0x7a3d24, 3);
    isle(0.24, 0.75, 0.2, 0.05, 0xe2ab57, 1, 1); for (let k = 0; k < 5; k++) stroke(0.15 + 0.012 * Math.abs(k - 2) * 2, 0.33 - 0.012 * Math.abs(k - 2) * 2, (u) => 0.63 + k * 0.058 - 0.022 * Math.abs(Math.sin((u + k * 0.03) * 38)), 0.008, 0xb87a35, 2);
    isle(0.79, 0.67, 0.205, 0.07, 0xd9cdb8, 1, 2); isle(0.79, 0.67, 0.185, 0.07, 0xf8f0e2, 2, 2); isle(0.52, 0.4, 0.115, 0.08, 0x86a04e, 1, 3); for (let k = 0; k < 3; k++) stroke(0.47, 0.57, (u) => 0.43 + k * 0.022, 0.007, 0x55722f, 2);
    stroke(0.035, 0.965, river, (u) => 0.03 + 0.014 * u, 0x1f5f70, 3); stroke(0.035, 0.965, river, (u) => 0.019 + 0.012 * u, 0x3f98a8, 4);
    // Its border, and the folds of thirty years in a pocket.
    for (const m of [0.03, 0.042]) { const own = m === 0.03 ? 0.006 : 0.0025; stroke(m, 1 - m, () => m, own, 0x9a4a30, 3); stroke(m, 1 - m, () => 1 - m, own, 0x9a4a30, 3); for (const u of [m, 1 - m]) coat((p, q) => [u + (0.5 - p) * own * 0.64, lerp(m, 1 - m, q)], 1, 28, 0x9a4a30, 3); }
    for (const u of [0.25, 0.5, 0.75]) coat((p, q) => [u + (0.5 - p) * 0.004, lerp(0.01, 0.99, q)], 1, 28, 0xc3a36c, 5); stroke(0.01, 0.99, () => 0.5, 0.005, 0xc3a36c, 5);
    // Roads in red wool from pin to pin, and small drawings that he alone understands.
    const spots: [number, number, number][] = [[0.15, 0.42, 0xa83a2c], [0.34, 0.56, 0xf0b81e], [0.52, 0.4, 0x3f8f83], [0.66, 0.22, 0xf0b81e], [0.8, 0.44, 0xa83a2c], [0.77, 0.7, 0x2f55a4], [0.5, 0.78, 0xf0b81e], [0.27, 0.8, 0xa83a2c]], point = (k: number, out = 0.05): P3 => { const p = at(spots[k][0], spots[k][1]); return [p[0], p[1], p[2] + out]; };
    for (const [m, n] of [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [1, 6], [6, 7]]) b.tube([point(m), point(n)], 0.0085, 4, { ...cloth(0xb52f22, 0) });
    spots.forEach(([, , c], k) => b.at(point(k, 0), 0, () => b.lathe([[0.006, 0], [0.006, 0.03], [0.03, 0.035], [0.034, 0.06], [0, 0.08]], 9, { color: c, kind: 'plain', ghost: true }), Math.PI / 2));
    const draw = (u: number, v: number, shapes: P2[][], c: number) => { const p = at(u, v); b.at([p[0], p[1], p[2] + 0.004], 0, () => { for (const one of shapes) b.slab(one, 0.004, { ...paint(c), bevel: 0 }); }); };
    draw(0.15, 0.3, [[[-0.1, 0], [0.1, 0], [0.05, 0.02], [0.04, 0.07], [-0.04, 0.07], [-0.05, 0.02]]], 0x4b2d1f); draw(0.52, 0.31, [disc(0.05, 0, 0.05, 12), rectangle(0.022, 0.09, 0, 0, -0.01)], 0x3f6f3a); draw(0.8, 0.8, [[[-0.09, 0.03], [-0.06, -0.02], [0.06, -0.02], [0.1, 0.03]], [[0, 0.04], [0.05, 0.04], [0, 0.12]]], 0x4b2d1f); draw(0.66, 0.12, [[[-0.08, 0], [0, 0.1], [0.08, 0]]], 0x6b3a24); draw(0.27, 0.68, [zigzag(0.2, 0.05, 2)], 0x8a5a30);
    b.at([0.86, -0.53, 0.05], 0, () => { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, r = k % 2 ? 0.05 : 0.1; b.slab([[0, 0], [Math.cos(a + 0.4) * 0.03, Math.sin(a + 0.4) * 0.03], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a - 0.4) * 0.03, Math.sin(a - 0.4) * 0.03]], 0.005, paint(k ? 0x4b2d1f : 0xa83a2c)); } });
    // The lamp that lights it: weak, but it lights nothing else.
    b.tube([[-0.02, h / 2 + 0.06, 0.02], [-0.02, h / 2 + 0.28, 0.2], [-0.02, h / 2 + 0.26, 0.42]], 0.016, 7, metal(HUE.brass)); b.at([-0.02, h / 2 + 0.24, 0.42], 0, () => { b.sheet((u, v) => { const a = lerp(-0.2, Math.PI + 0.2, u); return [(v - 0.5) * 0.62, Math.sin(a) * 0.075 - 0.01, Math.cos(a) * 0.075]; }, 12, 2, 0.01, metal(0x3f6f66)); b.tube([[-0.24, 0, 0], [0.24, 0, 0]], 0.03, 7, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true }); b.lamp([0, -0.12, 0.05], 3.6, 0.9); });
  }));
}
/** The telephone, the calendar whose days are crossed out, the round's book: where Dédé calls at the same hour each day. */
function desk(b: Builder): void {
  on(b, 'back', -2.72, () => {
    b.at([0, 1.42, 0], 0, () => {
      b.slab(rectangle(0.3, 0.46, 0.05), 0.16, { ...wood(0x7a4227), bevel: 0.03, soft: true });
      for (const s of [-1, 1]) b.at([s * 0.065, 0.13, 0.16], 0, () => b.lathe([[0.045, 0], [0.05, 0.02], [0.03, 0.045], [0, 0.05]], 12, metal(HUE.brass, 0.1)), Math.PI / 2);
      b.at([0, -0.04, 0.16], 0, () => { b.lathe([[0.095, 0], [0.095, 0.02], [0.06, 0.028], [0, 0.03]], 18, metal(0xefe0c0)); for (let k = 0; k < 9; k++) { const a = 0.6 + k * 0.6; b.at([Math.sin(a) * 0.068, 0.022, Math.cos(a) * 0.068], 0, () => b.lathe([[0.014, 0], [0.014, 0.006], [0, 0.006]], 8, { ...paint(0x3a2a20), fine: true })); } }, Math.PI / 2);
      b.tube(curve([[0.2, 0.16, 0.12], [0.235, 0.06, 0.15], [0.235, -0.1, 0.15], [0.2, -0.18, 0.12]], 10), (t) => 0.024 + 0.03 * Math.abs(t * 2 - 1) ** 4, 9, metal(0x2f2a28, 0.05));
      b.tube(Array.from({ length: 60 }, (_, k) => [0.2 - k * 0.0028 + Math.sin(k * 0.9) * 0.018, -0.2 - 0.26 * Math.sin((k / 59) * Math.PI), 0.12 + Math.cos(k * 0.9) * 0.018] as P3), 0.006, 4, { ...metal(0x2f2a28), fine: true });
    });
    // Twelve pictures of the same sunflower; the days are pencil strokes.
    b.at([0.52, 1.62, 0.005], 0.0, () => { b.slab(rectangle(0.42, 0.6, 0.01), 0.014, cloth(0xf3e6c8)); b.at([0, 0.13, 0.014], 0, () => { b.slab(rectangle(0.37, 0.28), 0.004, paint(0x7fb0b4)); b.at([0, -0.09, 0.004], 0, () => b.slab(rectangle(0.37, 0.1), 0.003, paint(0xd99a50))); for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU; b.at([0.04, 0.03, 0.006], 0, () => b.slab([[0, 0], [Math.cos(a - 0.24) * 0.06, Math.sin(a - 0.24) * 0.06], [Math.cos(a) * 0.105, Math.sin(a) * 0.105], [Math.cos(a + 0.24) * 0.06, Math.sin(a + 0.24) * 0.06]], 0.004, paint(HUE.chevron))); } b.at([0.04, 0.03, 0.01], 0, () => b.slab(disc(0.045), 0.005, paint(0x5a3220))); }); for (let k = 0; k < 21; k++) { const x = ((k % 7) - 3) * 0.053, y = -0.09 - Math.floor(k / 7) * 0.065; b.at([x, y, 0.014], 0, () => { b.slab(rectangle(0.04, 0.045), 0.002, paint(k === 16 ? 0xa83a2c : 0xe0cda2)); if (k < 16) for (const s of [-1, 1]) b.at([0, 0, 0.002], 0, () => b.slab(rectangle(0.045, 0.008), 0.002, { ...paint(0x4b2d1f), fine: true }), 0, s * 0.8); }); } }, 0, 0.03);
    // The table under it: the book of the round, a lamp, letters nobody came for.
    b.at([0.12, 0, 0.32], 0, () => { table(b, 1.25, 0.56, 0.72, 0x8a5a3c); b.at([0.1, 0.725, 0.04], 0.12, () => { for (const s of [-1, 1]) b.sheet((u, v) => [s * u * 0.2, 0.014 + 0.018 * Math.sin(u * 2.8), (v - 0.5) * 0.28 * s], 6, 1, 0.012, cloth(0xf3e6c8, 0)); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) b.at([s * 0.1, 0.034, -0.1 + k * 0.033], 0, () => b.box(b.between(0.09, 0.14), 0.002, 0.006, { ...paint(0x5a4030), bevel: 0, fine: true })); b.tube([[0.14, 0.05, 0.1], [0.24, 0.06, 0.02]], 0.007, 5, wood(0xb5452e)); }); b.at([-0.42, 0.72, 0.02], 0.2, () => bundle(b, 0.2, 6)); b.at([-0.38, 0.86, 0.02], 0.7, () => bundle(b, 0.18, 3, 0xe4c890)); b.at([0.48, 0.72, -0.08], 0, () => { b.lathe([[0.075, 0], [0.07, 0.02], [0.02, 0.035], [0.016, 0.26], [0, 0.26]], 12, metal(HUE.brass)); b.at([0, 0.2, 0], 0, () => b.lathe([[0.15, 0], [0.085, 0.14], [0.08, 0.14], [0.145, 0]], 16, { color: 0xe9a95c, kind: 'cloth', glow: 0.8, ghost: true })); b.lamp([0, 0.3, 0.1], 3, 0.6); }); });
    b.at([0.05, 0, 0.98], 2.9, () => { stool(b, 0.42, 0.17, 0x7fa39a); });
  });
}
/** Where what goes on the truck waits: a rack of pipes, each hook with a painted shadow. Its pots of paint are on the shelf. */
function rack(b: Builder): void {
  on(b, 'left', RACK.z, () => {
    b.at([0, 1.45, 0], 0, () => { b.slab(rectangle(2.3, 1.75, 0.03), 0.025, { color: 0xcdb184, kind: 'wood', wear: 0.15, bevel: 0.01, ghost: true }); for (const x of [-0.75, 0, 0.75]) b.at([x, 0, 0.026], 0, () => b.slab(rectangle(0.02, 1.74), 0.004, paint(0x9a7550))); });
    for (const [x, y] of [[-0.95, 2.1], [0.95, 2.1], [-0.95, 1.3], [0.95, 1.3], [-0.3, 1.3], [0.3, 1.3]] as const) b.tube([[x, y, 0.02], [x, y, 0.3], [x, y + 0.07, 0.34]], 0.017, 7, metal(TONE.iron));
    b.at([0, 0.52, 0.02], 0, () => shelf(b, 2.3, 0.42));
  });
}
/** An engine on its chain, for the day when the old one has had enough. */
function engine(b: Builder): void {
  b.at([2.75, 3.7, -6.55], 0, () => { log(b, [-0.1, 0.0, -1.7], [-0.1, 0.02, 1.0], 0.07, 0.065, wood(0x7a5238)); b.at([-0.1, 0, 0.3], 0.3, () => hoist(b, 1.35)); });
}

/** The caravan, from the inside: a bed, a stove, a table for one and a half. */
export function room(b: Builder): void {
  const { x0, x1, z0, z1 } = CARAVAN, xm = (x0 + x1) / 2, y = F + 0.02;
  // The bed fills the far end. The blanket was a gift, the hole in it too.
  b.at([xm + 0.05, y, z0 + 0.83], 0, () => {
    b.box(2.25, 0.34, 1.35, { color: 0xb98a5c, kind: 'wood', wear: 0.15, bevel: 0.02, soft: true });
    for (const x of [-0.55, 0.55]) b.at([x, 0.17, 0.68], 0, () => { b.slab(rectangle(0.95, 0.24, 0.02), 0.02, { ...wood(0x7fa39a), bevel: 0.01 }); b.at([0, 0, 0.02], 0, () => b.lathe([[0.02, 0], [0.03, 0.03], [0, 0.04]], 8, metal(HUE.brass)), Math.PI / 2); });
    b.at([0, 0.34, 0], 0, () => b.clay(box(2.2, 0.2, 1.3, 0.08).uneven(0.018, 0.4, 3, 2), cloth(0xefe3c6), { cell: 0.05, error: 0.006 }));
    b.at([0, 0, 0], 0, () => b.sheet((v, u) => { const x = lerp(-0.45, 1.15, v), z = lerp(-0.62, 0.86, 1 - u), fall = Math.max(0, z - 0.66); return [x, 0.565 - fall * 1.4 + 0.022 * Math.sin(x * 9 + z * 5) + 0.05 * Math.exp(-(((x - 0.1) / 0.25) ** 2)), Math.min(z, 0.7) + 0.02 * Math.sin(x * 12)]; }, 64, 36, 0.03, cloth(TONE.red, 0.05), undefined, (v, u) => { const q = ((v * 5) % 1), zig = Math.abs(((u * 7) % 1) - 0.5) * 0.5 + 0.2; return Math.abs(q - zig) < 0.09 ? TONE.chevron : Math.abs(q - zig - 0.3) < 0.07 ? 0xe6d2ab : v < 0.03 || v > 0.97 ? TONE.teal : TONE.red; }));
    b.at([-0.8, 0.54, -0.08], 0.12, () => cushion(b, 0.5, 0.72, 0.17, 0xefe3c6, 0xefe3c6)); b.at([-0.5, 0.56, 0.35], 0.5, () => cushion(b, 0.36, 0.36, 0.14, 0xd9a441, 0xd9a441));
  });
  // Over it, a shelf and those he knows. In the middle, the two cactuses that look like him.
  b.at([xm, 1.62, z0 + 0.1], 0, () => {
    b.at([0, -0.1, 0.02], 0, () => shelf(b, 1.9, 0.22)); for (let k = 0; k < 7; k++) b.at([-0.8 + k * 0.075, -0.1, 0.12], 0, () => b.box(0.055, b.between(0.17, 0.25), 0.15, cloth(b.pick([TONE.red, 0x3f6f7c, 0xd9a441, 0x5f7a4f, 0xe6d2ab]))), 0, k === 6 ? -0.25 : 0);
    b.at([0.7, -0.1, 0.12], 0.3, () => pot(b, 0.075, 0.12, 0x7fa39a, 'herb')); b.at([0.38, -0.1, 0.12], 0, () => { b.lathe([[0.05, 0], [0.055, 0.02], [0.02, 0.06], [0.05, 0.1], [0.06, 0.18], [0.03, 0.22], [0, 0.23]], 12, metal(0xc9973f)); });
  });
  ([[-0.62, 1.28, 0], [-0.12, 1.3, 1], [0.4, 1.27, 2]] as const).forEach(([x, up, kind]) => b.at([xm + x, up, z0 + 0.09], 0, () => photo(b, 0.34, 0.26, kind), 0, b.between(-0.05, 0.05)));
  // His lamp. It is the last one to go out on this road.
  b.at([xm - 0.95, 1.42, z0 + 0.5], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.05, 0], [0.06, 0.02], [0.055, 0.1], [0.075, 0.14], [0.06, 0.25], [0.03, 0.28], [0, 0.29]], 12, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true })); b.at([0, -0.02, 0], 0, () => b.lathe([[0.08, 0], [0.08, 0.02], [0, 0.02]], 12, metal(HUE.brass))); b.lamp([0.25, 0.05, 0.15], 4.6, 1); });
  // Under the window, the table, one plate, two cups: Dédé might come by.
  b.at([x0 + 0.42, y, -5.5], Math.PI / 2, () => { table(b, 1.05, 0.55, 0.64, 0xb98a5c); b.at([-0.18, 0.645, 0.02], 0, () => { b.lathe([[0.02, 0], [0.07, 0.005], [0.105, 0.022], [0.1, 0.027], [0, 0.012]], 16, metal(0xefe3c6, 0.05)); b.at([0.02, 0.02, 0], 0.4, () => b.lathe([[0.03, 0], [0.045, 0.02], [0.03, 0.04], [0, 0.045]], 9, paint(0xb5452e))); }); for (const x of [0.16, 0.3]) b.at([x, 0.645, 0.06], 0, () => cup(b, 0.04, x > 0.2 ? TONE.red : 0xefe3c6)); b.at([0.3, 0.64, -0.12], 0, () => { b.lathe([[0.06, 0], [0.075, 0.03], [0.075, 0.13], [0.055, 0.16], [0.06, 0.18], [0, 0.18]], 12, { color: 0xe4c890, kind: 'glass', ghost: true }); }); });
  b.at([x0 + 1.02, y, -5.35], -1.4, () => { stool(b, 0.38, 0.17, 0xb98a5c); });
  // The stove and its kettle; the wood is old crates.
  b.at([-5.75, y, -3.75], 0, () => {
    for (const x of [-0.14, 0.14]) for (const z of [-0.12, 0.12]) b.tube([[x, 0, z], [x * 0.9, 0.14, z * 0.9]], 0.02, 6, metal(0x3d3632)); b.at([0, 0.13, 0], 0, () => b.clay(carve(0.02, fuse(0.03, cylinder(0.24, 0.5, 0.05), cylinder(0.27, 0.05, 0.015).at(0, 0.48, 0)), box(0.2, 0.16, 0.2, 0.03).at(0, 0.12, -0.24).at(0, 0, 0, Math.PI)), { color: 0x4a423e, kind: 'metal', wear: 0.25 }, { cell: 0.035, error: 0.004 }));
    b.at([0, 0.33, -0.17], 0, () => b.box(0.17, 0.12, 0.06, { color: HUE.fire, kind: 'lamp', glow: 1, ghost: true })); b.lamp([0.15, 0.4, -0.45], 2.6, 0.7); b.tube([[0, 0.66, 0], [0, 2.3, 0]], 0.08, 10, metal(0x4a423e)); b.at([0.02, 0.665, -0.02], 0.8, () => kettle(b, 0.12, 0x3f6f7c));
  });
  b.at([-5.05, y, -3.62], 0.1, () => crate(b, 0.52, 0.4, 0.3, () => { for (let k = 0; k < 8; k++) b.at([b.between(-0.15, 0.15), 0.03 + 0.03 * (k % 3), 0], b.between(-0.3, 0.3), () => b.box(0.05, 0.05, b.between(0.3, 0.42), wood(b.pick([0xc79a62, 0xa9744a])))); }));
  b.at([-4.5, y, -3.5], 0.4, () => boots(b, 0, 0x7a4a2c)); b.at([-4.35, 1.75, z1 - 0.12], Math.PI, () => { b.tube([[0, 0, 0], [0, 0.02, 0.1]], 0.012, 5, wood()); b.at([0, -0.02, 0.09], 0, () => felt(b, 0.2, 0x8a6a48, TONE.red), 1.35); });
  b.at([-4.55, y, -4.55], 0.05, () => b.sheet((u, v) => [(0.5 - u) * 1.15, 0.018 + 0.006 * Math.sin(u * 19 + v * 9), (v - 0.5) * 1.5], 20, 24, 0.014, cloth(0xb5452e), undefined, (u, v) => (Math.abs(((v * 5) % 1) - 0.5 + 0.3 * Math.abs(((u * 4) % 1) * 2 - 1) - 0.15) < 0.12 ? 0xe6d2ab : v < 0.07 || v > 0.93 ? 0x2f6a66 : 0xb0432e)));
}
/** A photograph in its frame: a sunflower, two who stand close, a truck when it was new. */
export function photo(b: Builder, w: number, h: number, kind: number): void {
  b.slab(rectangle(w + 0.05, h + 0.05, 0.01), 0.025, wood([0xc9973f, 0x7a4227, 0xe6d2ab, 0x7fa39a][kind % 4]), [rectangle(w - 0.01, h - 0.01)]);
  b.at([0, 0, 0.004], 0, () => {
    b.slab(rectangle(w, h), 0.006, paint([0xb9cdb4, 0xe8c890, 0xd9b98a, 0xc4d2c4, 0xe9b98a][kind % 5]));
    b.at([0, -h * 0.3, 0.006], 0, () => b.slab(rectangle(w, h * 0.4), 0.003, paint([0xc98a4e, 0xb8794a, 0xb0703c][kind % 3])));
    b.at([0, 0, 0.009], 0, () => {
      const q = kind % 5;
      if (q === 0) { b.slab(rectangle(0.012, h * 0.5, 0, 0, -h * 0.18), 0.003, paint(0x5f7a3f)); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; b.slab([[0, h * 0.12], [Math.cos(a - 0.25) * h * 0.13, h * 0.12 + Math.sin(a - 0.25) * h * 0.13], [Math.cos(a) * h * 0.24, h * 0.12 + Math.sin(a) * h * 0.24], [Math.cos(a + 0.25) * h * 0.13, h * 0.12 + Math.sin(a + 0.25) * h * 0.13]], 0.004, paint(HUE.chevron)); } b.at([0, h * 0.12, 0.003], 0, () => b.slab(disc(h * 0.1), 0.004, paint(0x5a3220))); }
      if (q === 1) for (const [x, tall, c] of [[-0.05, 0.62, 0x4f6b3e], [0.055, 0.5, 0x6f8d52]] as const) { b.slab(rectangle(0.075, h * tall, 0.036, x, -h * 0.42 + (h * tall) / 2), 0.004, paint(c)); b.at([x, -h * 0.42 + h * tall, 0.004], 0, () => { b.slab([[-0.065, -0.004], [0.065, -0.004], [0.03, 0.008], [0.025, 0.035], [-0.025, 0.035], [-0.03, 0.008]], 0.003, paint(0x6b3f28)); }); b.at([x, -h * 0.42 + h * tall * 0.78, 0.005], 0, () => b.slab([[-0.03, -0.008], [0, 0.006], [0.03, -0.008], [0, -0.002]], 0.002, paint(0x2f1d14))); }
      if (q === 2) { b.slab([[-0.12, -0.05], [0.12, -0.05], [0.12, 0.0], [0.05, 0.01], [0.03, 0.06], [-0.03, 0.06], [-0.035, 0.01], [-0.12, 0.01]], 0.004, paint(0x4b7380)); for (const x of [-0.075, 0.075]) b.at([x, -0.055, 0.003], 0, () => b.slab(disc(0.026), 0.004, paint(0x2f2a28))); }
      if (q === 3) { for (let k = 0; k < 3; k++) b.slab([[-0.12 + k * 0.08, -0.06], [-0.05 + k * 0.08, -0.06], [-0.085 + k * 0.08, 0.02 + 0.03 * (k % 2)]], 0.004, paint([0xb8623c, 0x8f4a30, 0xc97a4c][k])); b.at([0.07, 0.06, 0], 0, () => b.slab(disc(0.025), 0.003, paint(0xf3dca0))); }
      if (q === 4) { b.slab(disc(h * 0.26, 0, -0.01), 0.004, paint(0x7a3f74)); b.at([0, h * 0.27, 0], 0, () => b.slab([[-0.05, 0], [0.05, 0], [0.02, 0.04], [0, 0.02], [-0.02, 0.05]], 0.004, paint(0x4f7038))); for (const s of [-1, 1]) b.at([s * 0.025, 0.01, 0.004], 0, () => b.slab(disc(0.008), 0.002, paint(0x20160f))); }
    });
  });
}
export { bench, cylinder, ellipsoid, envelope, basket, lantern, parcel, pottedCactus, rubble, stone, suitcase, timber, washing, chain, hatOver, sheets, rim };
export type { Look };
