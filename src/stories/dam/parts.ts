import { archway, stone, tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse, noise, prism, torus } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { bush, GREENS, poplarTree } from '../../quarter/trees';
import { banner, boards, crate, HUE, lantern, main, pot, sack, shelf, timber, valve } from '../../quarter/fittings';
import { boots, jar, planks, railing, stool, WATER } from '../../quarter/parts-e';
import { ARM, BALCONY, BARREL, BASIN, FIST, FLOOR, GATE, GUTTER, LIFT, pave, PIPE, PORTAL, ROOM, TANK, TAP } from './plan';
import { BRICK, CUT, LIME, TAU, tuft } from './wall';

const PIPED: Look = { color: HUE.water, kind: 'metal', wear: 0.2 }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.3 }, YELLOW: Look = { color: HUE.hand, kind: 'metal', wear: 0.1 }, OAK: Look = { color: 0x8a5a36, kind: 'wood', wear: 0.2 };

// ---- Roots -------------------------------------------------------------------------------------------------------
/** Living wood: a body that swells and thins, strands wound about it that leave it at times, hairs. One skin, which ./root.ts bends along `line`. */
function root(b: Builder, line: readonly P3[], [from, to]: readonly [number, number], { strands = 7, seed = 1, knots = 1, gourds = [], hairs = 1 }: { strands?: number; seed?: number; knots?: number; /** Where it kept what it drank: 0..1 along it, half length, m more. */ gourds?: readonly (readonly [number, number, number])[]; hairs?: number } = {}): void {
  b.reseed(seed);
  let long = 0;
  for (let k = 1; k < line.length; k++) long += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1], line[k][2] - line[k - 1][2]);
  const parts = Math.min(150, Math.max(26, Math.round(long / (from * 0.32)))), way = curve([...line], parts), size = (t: number) => (from + (to - from) * t ** 0.85) * (1 + knots * (0.2 * noise(t * long / from * 0.34, seed, 1) + 0.07 * noise(t * long / from * 1.3, seed, 4))) + gourds.reduce((sum, [c, w, r]) => sum + r * Math.exp(-(((t - c) / w) ** 2)), 0);
  b.tube(way, (t) => size(t) * 0.82, b.far ? 9 : 16, { color: 0xb06c3c, kind: 'wood', wear: 0.04, ghost: true });
  const beside = (t: number, a: number, r: number): P3 => {
    const n = Math.min(way.length - 2, Math.floor(t * (way.length - 1))), f = t * (way.length - 1) - n, p = way[n], q = way[n + 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, [x, y, z] = d.map((v) => v / l), flat = Math.hypot(x, z) || 1, side: P3 = [-z / flat, 0, x / flat], up: P3 = [side[1] * z - side[2] * y, side[2] * x - side[0] * z, side[0] * y - side[1] * x];
    return [0, 1, 2].map((c) => p[c] + (q[c] - p[c]) * f + (side[c] * Math.cos(a) + up[c] * Math.sin(a)) * r) as P3;
  };
  for (let k = 0; k < strands; k++) {
    const own = b.between(0.26, 0.44), t0 = k < 4 ? 0 : b.between(0, 0.2), t1 = k < 4 ? 1 : b.between(0.7, 1), turns = b.between(0.7, 1.5) * (long / from / 14) * (k % 2 ? 1 : -1), a0 = (k / strands) * TAU, steps = Math.round(parts * (b.far ? 0.5 : 1.1) * (t1 - t0));
    b.tube(Array.from({ length: steps + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / steps; return beside(t, a0 + t * turns * TAU, size(t) * (0.7 + 0.16 * Math.sin(t * long * 0.6 / from + k * 2))); }), (t) => size(t0 + (t1 - t0) * t) * own * (0.95 + 0.25 * Math.sin(t * 19 + k)) * (t1 < 1 ? Math.min(1, (1 - t) * 8 + 0.1) : 1), b.far ? 5 : 9, { color: b.pick([0xc47c48, 0xa5623a, 0xd48d56, 0xb87042]), kind: 'wood', wear: 0.03, ghost: true });
  }
  if (b.far) return;
  // Hairs, that feel the air.
  for (let k = 0; k < Math.round(long * 0.9 * hairs); k++) {
    const t = b.between(0.12, 1), a = b.random() * TAU, r = size(t), reach = b.between(0.5, 1.3) * Math.max(0.35, r * 0.7), p = beside(t, a, r * 0.8), q = beside(Math.min(1, t + reach * 0.4 / long), a + 0.3, r + reach * 0.6), s = beside(Math.min(1, t + reach * 1.1 / long), a + b.between(0.3, 0.9), r + reach * 0.8);
    b.tube(curve([p, q, s, [s[0], s[1] - reach * 0.25, s[2]]], 7), (u) => 0.05 * Math.max(0.4, r) * (1 - u) + 0.008, 5, { color: b.pick([0xc88a56, 0xb87546]), kind: 'wood', wear: 0.05, ghost: true, fine: true });
  }
}
/** What it became on the side of the lake, where it had the place: gourds as large as houses, and nothing left to drink. */
export function gourds(b: Builder): void {
  root(b, [[4, -22.4, 0], [-5, -22.6, 0], [-11, -21, 3], [-17, -28, 8], [-23, -41, 15], [-32, -50, 24], [-46, -53.5, 33]], [2.7, 0.7], { seed: 41, strands: 7, hairs: 0.08, gourds: [[0.36, 0.075, 3.4], [0.6, 0.06, 2.6], [0.78, 0.04, 1.2]] });
  root(b, [[-6, -23, -1], [-12, -19, -9], [-17, -27, -20], [-24, -41, -32], [-34, -51, -42], [-50, -52, -50]], [1.9, 0.5], { seed: 42, strands: 7, hairs: 0.08, gourds: [[0.34, 0.07, 2.9], [0.6, 0.05, 1.8]] });
  root(b, [[-6, -22.5, 3], [-11, -14, 13], [-10.5, -12.5, 30], [-11.4, -16.5, 45], [-10.4, -13, 55], [-9.5, -8.6, 57.2]], [1.4, 1.15], { seed: 43, strands: 7, hairs: 0.2, gourds: [[0.33, 0.06, 1.6], [0.72, 0.06, 1.8]] });
  root(b, [[-14, -26, 5], [-22, -33, -3], [-31, -45, -8], [-46, -52, -6], [-64, -53, 2]], [1.5, 0.4], { seed: 44, strands: 6, hairs: 0.08, gourds: [[0.42, 0.06, 1.9]] });
  for (let n = 0; n < 16; n++) { const a = b.between(-1.2, 1.2), x = -36 - b.random() * 10, z = b.between(-44, 30); b.tube(curve([[x, -50, z], [x - 4, -52.4, z + 4 * a], [x - 9 - 3 * b.random(), -53, z + 9 * a], [x - 15, -54, z + 12 * a + b.between(-3, 3)]], 9), (t) => 0.42 * (1 - t) + 0.06, 7, { color: tinted(b, 0xa5623a), kind: 'wood', wear: 0.1, ghost: true }); }
}
export const arm = (b: Builder): void => root(b, ARM.line, ARM.thick, { seed: 5, strands: 8 });
export const tap = (b: Builder): void => root(b, TAP.line, TAP.thick, { seed: 8, strands: 9 });
export const fist = (b: Builder): void => root(b, FIST.line, FIST.thick, { seed: 3, strands: 5 });
/** A band of iron somebody put round a root once, with its ring: what the cable takes. About the axis of the root, x along it. */
export const collar = (r: number) => (b: Builder): void => {
  for (const s of [-1, 1]) b.clay(torus(r, 0.07).at(s * 0.17, 0, 0, 0, 0, Math.PI / 2), IRON, { cell: 0.05, error: 0.008 });
  b.clay(carve(0.01, cylinder(r + 0.05, 0.42, 0.03).at(0.21, 0, 0, 0, 0, Math.PI / 2), cylinder(r - 0.04, 2).at(1, 0, 0, 0, 0, Math.PI / 2)), { ...YELLOW, ghost: true }, { cell: 0.05, error: 0.008 });
  b.clay(torus(0.26, 0.055).at(0, r + 0.27, 0, 0, Math.PI / 2), { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true }, { cell: 0.035, error: 0.006 });
};
/** What opens on a root that has drunk: great leaves and a flower, from its own foot. */
export function bloom(b: Builder): void {
  b.reseed(4);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, s = b.between(0.8, 1.25), tone = b.pick([0x7d9a3a, 0x93ab45, 0x648436]); b.sheet((u, v) => { const t = v, w = Math.sin(Math.min(1, t * 1.08 + 0.02) * Math.PI) ** 0.8 * 0.42 * s, x = (u - 0.5) * 2 * w, out = t * 1.5 * s; return [Math.sin(a) * out + Math.cos(a) * x, 0.1 + 0.95 * s * Math.sin(t * 2.3) + Math.abs(u - 0.5) * 0.34 * w, Math.cos(a) * out - Math.sin(a) * x]; }, 6, 9, 0.025, { color: tone, kind: 'plain', ghost: true }); }
  for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 7 - ring; k++) { const a = (k / (7 - ring)) * TAU + ring * 0.4, lift = 0.5 + ring * 0.35; b.sheet((u, v) => { const w = Math.sin(Math.min(1, v * 0.86 + 0.08) * Math.PI) ** 0.7 * (0.3 - ring * 0.05), x = (u - 0.5) * 2 * w, out = 0.08 + Math.cos(lift) * v * (0.85 - ring * 0.16); return [Math.sin(a) * out + Math.cos(a) * x, 0.95 + Math.sin(lift) * v * 0.8 + 0.4 * (u - 0.5) ** 2, Math.cos(a) * out - Math.sin(a) * x]; }, 4, 6, 0.02, { color: [0xd23a86, 0xe25f9c, 0xf08fb8][ring], kind: 'plain', ghost: true }); }
  b.at([0, 0.98, 0], 0, () => { b.clay(ellipsoid(0.17, 0.13, 0.17), { color: 0xf0b81e, kind: 'plain', ghost: true }, { cell: 0.05, error: 0.01 }); });
}

// ---- On the crest ------------------------------------------------------------------------------------------------
/** The leaf of the spillway, about its hinge at the bottom. x out, z along. */
export function gate(b: Builder): void {
  const { wide, tall } = GATE, w = wide - 0.3;
  for (const y of [0.18, tall / 2, tall - 0.12]) b.at([0, y, 0], 0, () => b.box(0.2, 0.2, w, { ...IRON, bevel: 0.03, ghost: true }));
  for (let k = 0; k <= 16; k++) b.at([0, 0.05, (k / 16 - 0.5) * (w - 0.12)], 0, () => b.box(0.1, tall + 0.25 * Math.sin((k / 16) * Math.PI), 0.1, { ...IRON, bevel: 0.02, ghost: true }));
  for (const s of [-1, 1]) b.at([0.08, 0.25, s * w / 4], Math.PI / 2, () => b.slab([[-2, 0], [2, 0], [2, 1.55], [-2, 1.55]].map(([x, y]) => [x * 0.98, y] as [number, number]), 0.06, { color: 0x3f8f83, kind: 'metal', wear: 0.35, bevel: 0.02, ghost: true }));
  b.at([0.16, 1.05, 0], Math.PI / 2, () => b.clay(prism({ box: [-0.6, -0.7, 0.6, 0.7], d: (x, y) => { const r = Math.hypot(x, y + 0.15); return y > 0 ? Math.max(Math.abs(x) * 0.9 + (y - 0.62) * 0.55, -9) : r - 0.42; } }, 0, 0.09), YELLOW, { cell: 0.05, error: 0.01 }));
}
/** Where he works: a counter of planks on crates, a stamp as large as a hand, and what is waiting to leave. x along the counter, its front toward +z. */
export function desk(b: Builder): void {
  b.reseed(6);
  for (const x of [-1.05, 1.05]) b.at([x, 0, 0], 0, () => crate(b, 0.62, 0.62, 0.72));
  b.at([0, 0.74, 0], 0, () => planks(b, 2.9, 0.86, HUE.wood, 0.22, 0.06));
  b.at([0, 0.02, 0.42], 0, () => b.at([-1.4, 0, 0], 0, () => boards(b, 2.8, 0.74, { color: HUE.door, kind: 'wood', wear: 0.35 }, { bars: false })));
  b.at([0, 0.36, 0.48], 0, () => banner(b, 0.9, 0.3, HUE.red, HUE.ivory));
  // Post, lantern, awning of an old mailbag.
  for (const x of [-1.6, 1.6]) timber(b, [x, 0, -0.55], [x, 2.75, -0.55], 0.12); timber(b, [-1.8, 2.72, -0.55], [1.8, 2.72, -0.55], 0.12);
  for (const x of [-1.6, 1.6]) timber(b, [x, 2.62, -0.55], [x, 2.32, 1.15], 0.08);
  b.sheet((u, v) => [(u - 0.5) * 3.6, 2.72 - v * 0.42 - 0.16 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.03 * Math.sin(u * 21), -0.6 + v * 1.95], 14, 8, 0.02, { color: 0xd9a441, kind: 'cloth', wear: 0.2 });
  for (let k = 0; k < 12; k++) b.at([-1.8 + (k + 0.5) * 0.3, 2.28, 1.36], 0, () => b.slab([[-0.14, 0], [0, -0.24], [0.14, 0]], 0.015, { color: k % 2 ? HUE.red : HUE.ivory, kind: 'cloth', ghost: true }));
  b.at([1.25, 2.4, 0.5], 0, () => lantern(b, 0.3, 1.1));
  // The stamp, its pad, and the pebbles: sorted by size, then by who they are for.
  b.at([0.25, 0.8, 0.1], 0.3, () => b.lathe([[0.1, 0], [0.11, 0.05], [0.05, 0.1], [0.035, 0.2], [0.07, 0.26], [0.02, 0.32]], 14, { color: 0xa83a2c, kind: 'wood', wear: 0.1 }));
  b.at([0.62, 0.8, 0.12], 0.2, () => b.box(0.3, 0.05, 0.22, { color: 0x2f3f66, kind: 'cloth', bevel: 0.02 }));
  const heap = (x: number, z: number, count: number, r: number, y: number) => { for (let k = 0, up = 0; k < count; k++) { const size = r * (1 - k * 0.07); b.at([x + b.between(-0.02, 0.02), y + up, z + b.between(-0.02, 0.02)], b.random() * 6, () => pebble(b, size, k)); up += size * 0.78; /* each lies on the one below */ } };
  heap(-0.95, 0.05, 4, 0.13, 0.86); heap(-0.6, 0.15, 5, 0.1, 0.84); heap(-0.3, -0.05, 3, 0.12, 0.85); heap(1.0, -0.02, 3, 0.11, 0.85);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 9 - row * 2; k++) heap(-2.6 + k * 0.42 + row * 0.2, 1.3 + row * 0.5 + 0.1 * Math.sin(k * 3), 2 + ((k + row) % 4), 0.17 - row * 0.02, 0.1);
  b.at([-2.15, 0, -0.1], 0.4, () => shelf(b, 0.1)); b.at([2.2, 0, 0.2], -0.5, () => sack(b, 0.7)); b.at([2.5, 0, 0.75], 0.6, () => sack(b, 0.55, 0xb98a5a)); b.at([0.1, 0, -0.95], 0, () => stool(b, 0.46, 0.2)); b.at([-2.3, 0, -0.5], 0, () => pot(b, 0.24, 0.4, 0x3b5f9a, 'agave'));
}
/** One stone as he posts them: a stamp in red, two lines of address. */
export function pebble(b: Builder, r = 0.13, k = 0): void {
  b.stamp(`pebble ${k % 4}`, (s) => s.at([0, 0, 0], 0, () => { s.clay(ellipsoid(0.13, 0.066, 0.1).uneven(0.012, 0.12, k), { color: [0xcfc3ac, 0xb9a88c, 0xdacdb2, 0xa99a86][k % 4], kind: 'stone', wear: 0 }, { cell: 0.03, error: 0.004, zones: [{ in: cylinder(0.034, 0.1).at(0.05, 0.03, 0.0), look: { color: 0xb03326, kind: 'plain' } }, { in: box(0.09, 0.2, 0.012).at(-0.035, 0.05, 0.016), look: { color: 0x3a3a44, kind: 'plain' } }, { in: box(0.07, 0.2, 0.012).at(-0.04, 0.05, -0.016), look: { color: 0x3a3a44, kind: 'plain' } }] }); }, 0, 0, r / 0.13));
}
/** Rain of three years in a barrel on legs, its tap, and the trough the arm lies in. */
export function barrel(b: Builder): void {
  b.reseed(2);
  const [x, y, z] = BARREL;
  b.at([x, y, z], Math.PI / 2, () => {
    for (const s of [-1, 1]) for (const t of [-1, 1]) timber(b, [s * 0.62, 0, t * 0.45], [s * 0.5, 0.95, t * 0.4], 0.13);
    b.at([0, 0.95, 0], 0, () => planks(b, 1.5, 1.2, HUE.wood, 0.2, 0.08));
    b.at([0, 1.03, 0], 0, () => { b.lathe([[0.56, 0], [0.66, 0.3], [0.69, 0.65], [0.66, 1.0], [0.56, 1.3], [0.5, 1.3], [0.5, 1.2], [0, 1.2]], 22, { color: 0x9a6238, kind: 'wood', wear: 0.2 }); for (const [h, r] of [[0.16, 0.63], [0.45, 0.7], [0.86, 0.7], [1.15, 0.63]]) b.lathe([[r, h - 0.04], [r + 0.025, h - 0.03], [r + 0.025, h + 0.03], [r, h + 0.04]], 22, { ...IRON, ghost: true }); });
    b.at([0, 2.0, -0.4], 0, () => main(b, [[0, 0.4, 0], [0, 1.9, 0], [0, 2.1, -1.4]], 0.09, { every: 1.4 }));
    b.at([0, 1.2, 0.66], 0, () => { b.tube([[0, 0, 0], [0, 0, 0.24], [0, -0.14, 0.26]], 0.045, 9, { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true }); b.at([0, 0.1, 0.14], 0, () => b.box(0.22, 0.03, 0.05, { ...YELLOW, ghost: true })); });
  });
}
export function trough(b: Builder): void {
  b.reseed(5);
  const outer = box(1.5, 0.78, 2.5, 0.16).at(0, -0.03, 0).uneven(0.03, 0.5, 2);
  b.clay(carve(0.05, outer, box(1.02, 0.7, 2.0, 0.14).at(0, 0.22, 0)), CUT, { cell: 0.08, error: 0.012, zones: [{ in: box(2, 0.2, 3).at(0, 0.36, 0), look: BRICK }] });
}
/** What he carries water in; its handle stands. About its foot. */
export function bucket(b: Builder): void {
  b.lathe([[0.17, 0], [0.23, 0.36], [0.245, 0.37], [0.245, 0.39], [0.225, 0.39], [0.15, 0.03], [0, 0.03]], 20, { color: 0x4f7fa8, kind: 'metal', wear: 0.3 });
  for (const h of [0.08, 0.3]) b.lathe([[0.18 + h * 0.16, h - 0.012], [0.197 + h * 0.16, h], [0.18 + h * 0.16, h + 0.012]], 20, { color: 0x3c617f, kind: 'metal', wear: 0.4, ghost: true });
  b.tube(Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * Math.PI; return [Math.cos(a) * 0.235, 0.36 + Math.sin(a) * 0.24, 0] as P3; }), 0.012, 6, { ...IRON, ghost: true });
}
export function bucketWater(b: Builder): void { b.lathe([[0, 0.31], [0.2, 0.31], [0.2, 0.3], [0, 0.3]], 18, { ...WATER, ghost: true }); }

// ---- In the wall -------------------------------------------------------------------------------------------------
/** The balcony, and all that he has in the room behind it. */
export function gallery(b: Builder): void {
  b.reseed(14);
  const { x: [x0, x1], y, z: [z0, z1], door } = ROOM, [g0, g1] = BALCONY.z, mid = (g0 + g1) / 2;
  // The slab, on brackets of stone.
  b.clay(box(BALCONY.x - 8.2, 0.5, g1 - g0, 0.08).at((BALCONY.x + 8.2) / 2, y - 0.5, mid).uneven(0.03, 0.9, 2), CUT, { cell: 0.2, error: 0.02, zones: [{ in: box(20, 0.2, 40).at(8, y - 0.55, mid), look: BRICK }] });
  for (let k = 0; k < 5; k++) b.at([10.4, y - 0.5, g0 + 1.4 + k * ((g1 - g0 - 2.8) / 4)], 0, () => b.clay(fuse(0.1, box(4.6, 0.55, 0.7, 0.1).at(1.2, -0.5, 0), box(3.0, 0.6, 0.7, 0.1).at(0.4, -1.02, 0), box(1.8, 0.65, 0.7, 0.1).at(-0.2, -1.6, 0)), LIME, { cell: 0.14, error: 0.02 }));
  b.at([BALCONY.x - 0.12, y, mid - 0.1], Math.PI / 2, () => railing(b, g1 - g0 - 0.4, 0.95, 0x3f8f83, 0.34, 0));
  b.at([(BALCONY.x + 9.9) / 2, y, g0 + 0.12], 0, () => railing(b, BALCONY.x - 10, 0.95, 0x3f8f83, 0.34, 0));
  // Floor of the room: tiles, two colours, some gone.
  const long = z1 - z0 + 0.5, deep = x1 - x0 + 2.6, across = Math.round(deep / 0.82), along = Math.round(long / 0.82);
  b.at([(x0 + x1 + 2.2) / 2, y - 0.22, (z0 + z1) / 2], 0, () => b.box(deep, 0.17, long, { color: 0x8f6f55, kind: 'stone', wear: 0.2 }));
  for (let i = 0; i < across; i++) for (let k = 0; k < along; k++) { if (b.random() < 0.05) continue; b.at([x0 - 0.1 + (i + 0.5) * 0.82, y - 0.06, z0 - 0.25 + (k + 0.5) * 0.82], 0, () => b.box(0.79, 0.07, 0.79, { color: tinted(b, (i + k) % 2 ? 0xc27b4e : 0xe0c08c, 0.08), kind: 'terracotta', wear: 0.15, bevel: 0.02, ghost: true, loose: 0.01 })); }
  // Frame of the wide door, on the balcony.
  b.at([9.15, y, door], Math.PI / 2, () => b.clay(carve(0.03, prism(archway(4.3, 4.3), -0.45, 0.5, 0.06), prism(archway(3.4, 3.75), -2, 2)).uneven(0.02, 0.6, 3), { ...BRICK, color: 0xb8623c }, { cell: 0.12, error: 0.015, floor: 0.01 }));
  // His bed: a mailbag for a blanket, boots with nobody in them, a lamp.
  b.at([5.4, y, 23.0], 0, () => { b.clay(box(2.3, 0.36, 1.15, 0.05), OAK, { cell: 0.08, error: 0.012 }); b.clay(box(2.2, 0.26, 1.06, 0.12).at(0, 0.34, 0).uneven(0.03, 0.3, 4), { color: HUE.linen, kind: 'cloth', wear: 0.1 }, { cell: 0.06, error: 0.01, zones: [{ in: box(1.45, 1, 3).at(0.4, 0, 0), look: { color: 0x9a6f43, kind: 'cloth', wear: 0.2 } }, { in: box(0.1, 1, 3).at(-0.4, 0, 0), look: { color: HUE.red, kind: 'cloth' } }] }); b.at([-0.85, 0.56, 0], 0.1, () => b.clay(box(0.5, 0.2, 0.8, 0.1).uneven(0.02, 0.2, 3), { color: HUE.chalk, kind: 'cloth' }, { cell: 0.05, error: 0.01 })); b.at([1.6, 0, 0.6], -0.5, () => boots(b, 0)); });
  b.at([3.4, y + 2.9, 22.4], 0, () => lantern(b, 0.35, 1.2));
  // Pigeonholes up to the vault, a pebble in each: the post of three years.
  b.at([1.6, y, z0 + 0.32], 0, () => { b.clay(carve(0.02, box(3.6, 2.7, 0.5, 0.03).at(0, 0.05, 0), ...Array.from({ length: 24 }, (_, n) => box(0.5, 0.52, 0.8, 0.02).at(-1.47 + (n % 6) * 0.588, 0.24 + Math.floor(n / 6) * 0.63, 0.3))), OAK, { cell: 0.07, error: 0.01 }); for (let n = 0; n < 24; n++) if (b.random() < 0.85) b.at([-1.47 + (n % 6) * 0.588, 0.32 + Math.floor(n / 6) * 0.63, 0.1], b.random() * 6, () => pebble(b, 0.17, n)); });
  // The tank of somebody else: a name on it, a glass that tells what is left.
  b.at([TANK.at[0], y, TANK.at[2]], 0, () => {
    const { r, h } = TANK;
    for (const a of [0.6, 2.2, 3.8, 5.4]) b.at([Math.sin(a) * r * 0.7, 0, Math.cos(a) * r * 0.7], 0, () => stone(b, 0.4, 0.62, 0.4, BRICK));
    b.at([0, 0.62, 0], 0, () => { b.lathe([[r * 0.94, 0], [r, 0.08], [r, h - 0.1], [r * 0.94, h], [r * 0.6, h + 0.34], [0.3, h + 0.5], [0.28, h + 0.7], [0, h + 0.72]], 30, { color: 0x5aa892, kind: 'copper', wear: 0.3 }); for (const y1 of [0.35, h / 2, h - 0.35]) b.lathe([[r, y1 - 0.07], [r + 0.05, y1 - 0.05], [r + 0.05, y1 + 0.05], [r, y1 + 0.07]], 30, { color: 0x3f8474, kind: 'copper', wear: 0.4, ghost: true }); });
    b.at([Math.sin(1.05) * (r + 0.03), 2.1, Math.cos(1.05) * (r + 0.03)], 1.05, () => { b.at([0, 0, 0], 0, () => b.box(0.3, 1.3, 0.07, { color: HUE.brass, kind: 'metal', wear: 0.1, bevel: 0.03 })); b.at([0, 0.12, 0.05], 0, () => b.box(0.16, 1.06, 0.03, { color: 0x3fb8bd, kind: 'lamp', glow: 0.35 })); });
    b.at([Math.sin(2.35) * (r + 0.02), 2.3, Math.cos(2.35) * (r + 0.02)], 2.35, () => { b.slab([[-0.62, -0.3], [0.62, -0.3], [0.62, 0.3], [-0.62, 0.3]], 0.05, { color: HUE.ivory, kind: 'metal', wear: 0.2, bevel: 0.02 }); });
  });
  // The gutter, on small piers: a fork, the drain in the floor, the trough of the root.
  const gut = (from: P3, to: P3) => { const dx = to[0] - from[0], dz = to[2] - from[2], l = Math.hypot(dx, dz); b.at([from[0], GUTTER.y, from[2]], Math.atan2(dx, dz), () => { b.clay(carve(0.02, box(0.56, 0.34, l + 0.5, 0.05).at(0, 0, l / 2), box(0.36, 0.4, l + 0.9, 0.12).at(0, 0.14, l / 2)).uneven(0.012, 0.4, l), CUT, { cell: 0.07, error: 0.01 }); for (const s of [0.12, 0.88]) b.at([0, y - GUTTER.y, l * s], 0, () => stone(b, 0.36, GUTTER.y - y - 0.15, 0.3, BRICK)); }); };
  gut(GUTTER.start, GUTTER.fork); gut(GUTTER.fork, GUTTER.drain); gut(GUTTER.fork, GUTTER.trough);
  b.at([GUTTER.drain[0] + 0.25, y - 0.02, GUTTER.drain[2] + 0.3], 0, () => { b.clay(carve(0.02, box(1.1, 0.1, 1.1, 0.03), ...[-0.33, -0.11, 0.11, 0.33].map((x) => box(0.1, 1, 0.85, 0.03).at(x, 0, 0))), IRON, { cell: 0.05, error: 0.008 }); });
  b.at([-1.15, y, 26.75], 0, () => b.clay(carve(0.04, cylinder(0.72, 0.62, 0.08).uneven(0.02, 0.4, 4), cylinder(0.54, 1).at(0, 0.3, 0)), { ...CUT, color: 0xc99a68 }, { cell: 0.07, error: 0.01 }));
  // The seat of the wheel, and the pipe it closes.
  b.at([x0 + 0.05, y + 1.65, 26.2], Math.PI / 2, () => { b.clay(fuse(0.08, cylinder(0.8, 0.34, 0.06).at(0, 0, 0, 0, Math.PI / 2), torus(0.86, 0.1).at(0, 0, 0.1, 0, Math.PI / 2)), PIPED, { cell: 0.07, error: 0.01 }); });
  main(b, [[x0 + 0.1, y + 1.65, 25.2], [x0 + 0.25, y + 1.65, 22.6], [x0 + 0.3, y + 4.2, 22.5]], 0.34, { every: 1.6 }); main(b, [[x0 + 0.25, y + 1.65, 27.2], [x0 + 0.25, y + 1.65, 28.6], [x0 + 0.25, y - 0.2, 28.6]], 0.34, { every: 1.6 });
  // A speaking tube beside the bed, a chair, a washing line of mailbags, a plant nobody waters.
  b.at([7.0, y, 25.2], 0, () => { b.tube([[0, 3.4, -0.1], [0, 1.6, -0.1], [-0.15, 1.45, 0]], 0.05, 8, { color: HUE.brass, kind: 'metal', wear: 0.15, ghost: true }); b.at([-0.18, 1.43, 0.02], -Math.PI / 2, () => b.lathe([[0.05, 0], [0.09, 0.08], [0.2, 0.18]], 14, { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true }), Math.PI / 2); });
  b.at([3.4, y, 36.4], 2.6, () => jar(b, 0.95, 0x3b4a9a)); b.at([4.7, y, 36.7], 0, () => sack(b, 0.6)); b.at([6.6, y, 36.2], 0.3, () => crate(b, 0.7, 0.5, 0.36)); b.at([13.7, y, g0 + 0.8], 0, () => pot(b, 0.32, 0.5, 0xb8623c, 'agave')); b.at([13.7, y, 33.8], 0, () => pot(b, 0.28, 0.44, 0x3b5f9a, 'flower')); b.at([12.4, y, 23.2], 0.4, () => stool(b, 0.44));
  b.at([(x0 + x1) / 2 + 1, y + 4.7, 31], 0, () => lantern(b, 0.5, 1.4));
  b.at([-1.5, y + 4.4, 26.9], 0, () => lantern(b, 0.9, 1.3)); b.at([0.3, y + 4.4, 35.2], 0, () => lantern(b, 0.8, 1.3));
}
/** The plate that sends the water one way or the other: about its pin. Its length along +z. */
export function vane(b: Builder): void {
  b.at([0, 0.1, 0.3], 0, () => b.box(0.06, 0.42, 0.72, { ...IRON, color: 0x8d4b32, bevel: 0.02, ghost: true })); b.at([0, 0.1, 0], 0, () => b.lathe([[0.05, -0.1], [0.05, 0.86], [0.09, 0.88], [0.09, 0.98], [0, 1.0]], 9, { ...IRON, ghost: true }));
  // An arrow as long as an arm, on edge: from the door one reads where the water goes.
  const gold: Look = { ...YELLOW, wear: 0.04, bevel: 0.015, ghost: true };
  b.at([0, 1.16, 0], -Math.PI / 2, () => { b.at([0, -0.05, 0], 0, () => b.box(0.9, 0.1, 0.07, gold)); b.slab([[0.36, -0.24], [0.84, 0], [0.36, 0.24]], 0.07, gold); b.slab([[-0.62, -0.17], [-0.36, -0.05], [-0.36, 0.05], [-0.62, 0.17]], 0.07, gold); });
}
/** The great wheel, about its axle, which is z. */
export function wheel(b: Builder): void { b.at([0, 0, 0], 0, () => valve(b, 1.05, 0.3, 6)); }
export function tapWheel(b: Builder): void { valve(b, 0.24, 0.16, 5); }

// ---- The cage, the pipe, the foot --------------------------------------------------------------------------------
/** Two rails down the wall, the crane that holds them, and the landing. */
export function rails(b: Builder): void {
  b.reseed(8);
  const { stops, z } = LIFT, back = 1.45;
  for (const s of [-0.95, 0.95]) b.tube(curve(stops.map(([x, y]) => [x - back, y, z + s] as P3), 40), 0.11, 8, PIPED);
  const way = curve(stops.map(([x, y]) => [x - back, y, z] as P3), 26);
  for (let k = 1; k < way.length; k++) { const [x, y] = way[k]; timber(b, [x, y, z - 1.15], [x, y, z + 1.15], 0.16, 0.16, IRON); if (k % 2) for (const s of [-1, 1]) timber(b, [x, y, z + s * 1.0], [x - 2.6, y - 0.5, z + s * 1.0], 0.13, 0.13, IRON); }
  // The head: a gallows, a drum, a bell.
  for (const s of [-1.35, 1.35]) { timber(b, [9.3, FLOOR - 0.4, z + s], [9.3, 4.3, z + s], 0.24); timber(b, [9.3, 4.2, z + s], [12.9, 4.2, z + s], 0.22); timber(b, [9.3, 2.3, z + s], [11.3, 4.1, z + s], 0.16); }
  timber(b, [12.6, 4.3, z - 1.7], [12.6, 4.3, z + 1.7], 0.24); timber(b, [9.3, 4.35, z - 1.7], [9.3, 4.35, z + 1.7], 0.24);
  b.at([11.95, 4.25, z - 0.5], 0, () => b.clay(carve(0.02, cylinder(0.44, 1.0, 0.04).at(0, 0, 0, 0, Math.PI / 2), torus(0.5, 0.12).at(0, 0, 0.5, 0, Math.PI / 2)), { ...YELLOW }, { cell: 0.06, error: 0.01 }));
  b.at([9.3, 4.6, z], 0, () => b.lathe([[0.9, 0], [0.86, 0.12], [0.4, 0.55], [0.08, 0.8], [0.06, 1.1], [0.14, 1.2], [0.02, 1.4]], 14, { color: 0x5aa892, kind: 'copper', wear: 0.3 }));
  b.at([9.0, pave(z - 1), z - 1.0], 0, () => { b.box(0.5, 1.0, 0.5, { ...IRON, color: 0x3f8f83 }); b.at([0.05, 1.0, 0], Math.PI / 2, () => b.at([0, 0.1, 0.0], 0, () => valve(b, 0.24, 0.12, 4))); });
  // The landing.
  const [x, y] = stops[2];
  b.clay(box(8.6, 2.4, 6.6, 0.14).at(x + 0.9, y - 2.5, z).uneven(0.05, 1.1, 3), CUT, { cell: 0.24, error: 0.03, zones: [{ in: box(30, 0.24, 30).at(x, y - 0.4, z), look: BRICK }] });
  for (let k = 0; k < 4; k++) b.at([x + 5.45 + k * 0.6, y - 0.6 - k * 0.34, z], 0, () => stone(b, 0.75, 0.5, 4.2, CUT, { bites: 5 }));
  b.at([x + 3.6, y - 0.1, z - 2.7], 0, () => { timber(b, [0, 0, 0], [0, 3.1, 0], 0.16); b.at([0.1, 2.95, 0], 0, () => lantern(b, 0.25, 1.2)); });
  tuftsAt(b, [[x - 2.6, y, z - 2.6], [x + 4, y, z + 2.7]]);
}
const tuftsAt = (b: Builder, list: P3[]): void => { for (const at of list) b.at(at, b.random() * 6, () => tuft(b, b.between(0.6, 0.9))); };
/** What goes up and down. About the middle of its floor. */
export function cage(b: Builder): void {
  const h = LIFT.half, tall = 2.55;
  b.at([0, -0.1, 0], 0, () => planks(b, h * 2, h * 2, HUE.wood, 0.22, 0.09));
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * (h - 0.06), -0.05, z * (h - 0.06)], 0, () => b.box(0.1, tall, 0.1, { ...IRON, color: 0x3f8f83, bevel: 0.02, ghost: true }));
  for (const y of [0.5, 0.98]) b.at([0, y, h - 0.06], 0, () => b.box(h * 2, 0.07, 0.06, { ...YELLOW, bevel: 0.015, ghost: true }));
  b.at([h - 0.06, 0.5, 0], 0, () => b.box(0.06, 0.07, h * 2, { ...YELLOW, ghost: true })); b.at([h - 0.06, 0.98, 0], 0, () => b.box(0.06, 0.07, h * 2, { ...YELLOW, ghost: true }));
  b.at([0, tall, 0], 0, () => { b.lathe([[1.62, -0.12], [1.6, 0], [0.9, 0.42], [0.2, 0.68], [0.16, 0.86], [0.03, 1.0]], 12, { color: HUE.red, kind: 'metal', wear: 0.25, ghost: true }); b.lathe([[1.63, -0.2], [1.66, -0.2], [1.66, -0.06], [1.63, -0.06]], 12, { ...YELLOW, ghost: true }); b.tube([[0, 0.9, 0], [0, 1.4, 0]], 0.05, 6, { ...IRON, ghost: true }); });
  b.at([0.7, tall - 0.12, 0.7], 0, () => lantern(b, 0.2, 0.8, 1, 4));
}
/** Blue, with a yellow band at each joint, from the gallery to the basin. */
export function pipe(b: Builder): void {
  b.reseed(3);
  main(b, [[8.4, -23.6, 21.4], ...PIPE], 0.34, { every: 4.4, mended: 3 });
  for (let k = 0; k < 5; k++) { const x = 34.5 + k * 5.2, z = 19.6 - (x - 31.5) * 0.2; for (const s of [-1, 1]) timber(b, [x, -62.6, z + s * 0.9], [x, -57.85, z + s * 0.16], 0.17); timber(b, [x, -60.2, z - 0.6], [x, -60.2, z + 0.6], 0.12); }
  b.at([59.2, -57.6, 13.2], 0, () => { for (const [x, z] of [[-0.8, 0.8], [0.8, 0.8], [0, -0.7]]) timber(b, [x, -5, z], [0, -0.3, 0], 0.18); b.at([0, 0.34, 0], 0, () => b.at([0, 0, 0], 0, () => valve(b, 0.42, 0.3, 5), -Math.PI / 2)); });
}
/** The bowl of its share, at the foot. */
export function basin(b: Builder): void {
  b.reseed(17);
  const { r, h } = BASIN;
  b.clay(carve(0.06, cylinder(r + 0.5, h + 1, 0.14).at(0, -1, 0).uneven(0.05, 0.9, 6), cylinder(r - 0.15, 3).at(0, 0.18, 0)), CUT, { cell: 0.13, error: 0.02, zones: [{ in: carve(0, cylinder(r + 2, 0.28).at(0, h - 0.26, 0)), look: BRICK }, { in: cylinder(r - 0.05, 2).at(0, 0.1, 0), look: { color: 0x7f9c93, kind: 'terracotta', wear: 0.2 } }] });
  for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU; b.at([Math.sin(a) * (r + 0.18), h - 0.03, Math.cos(a) * (r + 0.18)], a, () => stone(b, 0.94, 0.2, 0.78, { ...BRICK, color: tinted(b, k % 2 ? 0xb4603c : 0xd9b784) }, { bites: 3, cell: 0.1 }, { error: 0.015 })); }
}
/** The box it had its end in. Red, its door open. About its foot. */
export function letterbox(b: Builder): void {
  const red: Look = { color: 0xb23a2a, kind: 'metal', wear: 0.25 };
  // `box` and `cylinder` stand on their foot: it lies on the sand, not over it.
  b.clay(carve(0.02, fuse(0.02, box(0.8, 1.0, 0.6, 0.05), cylinder(0.4, 0.6, 0.05).at(0, 1.0, -0.3, 0, Math.PI / 2)), box(0.54, 0.5, 0.5, 0.04).at(0, 0.16, 0.12), box(0.5, 0.07, 0.4, 0.02).at(0, 1.0, 0.2)), red, { cell: 0.045, error: 0.007, zones: [{ in: box(1, 0.1, 1).at(0, 0.78, 0), look: { color: HUE.ivory, kind: 'metal', wear: 0.2 } }] });
  b.at([0, 1.1, 0.29], 0, () => b.box(0.62, 0.05, 0.1, { color: HUE.brass, kind: 'metal', wear: 0.1, bevel: 0.01, ghost: true }));
  b.at([-0.27, 0.16, 0.31], -1.9, () => b.at([0.27, 0, 0], 0, () => b.box(0.54, 0.5, 0.03, { ...red, bevel: 0.012, ghost: true })));
  for (const x of [-0.12, 0.1]) b.at([x, 0.17, 0.12], x * 4, () => pebble(b, 0.13, x > 0 ? 1 : 2));
}
/** A rowing boat with nowhere to row: clinker, two benches, the oars shipped, a crate of stones to deliver. About its keel, its bow toward +z. */
export function boat(b: Builder): void {
  b.reseed(31);
  const L = 2.5, beam = (v: number) => 0.92 * Math.max(0.02, 1 - Math.abs(v) ** (v > 0 ? 2.3 : 4.2)) ** 0.62, rim = (v: number) => 0.74 + 0.3 * Math.max(0, v) ** 2 + 0.1 * v * v, keel = (v: number) => 0.34 * Math.max(0, v) ** 5;
  const hull = (from: number, to: number, out: number) => (u: number, v: number): P3 => { const t = v * 2 - 1, s = from + (to - from) * u, a = Math.abs(s), k = beam(t) + out; return [Math.sign(s) * k * Math.min(1, a * 1.02) ** 0.62, keel(t) + (rim(t) - keel(t)) * a ** 2.1 - out * 0.4, t * L]; };
  b.sheet(hull(-1, 1, 0), 18, 26, 0.05, { color: 0xb23a2a, kind: 'wood', wear: 0.3 }, { color: 0x9a6a42, kind: 'wood', wear: 0.25 });
  for (const s of [-1, 1]) { b.sheet(hull(s * 0.78, s * 1.0, 0.025), 3, 26, 0.03, { color: HUE.ivory, kind: 'wood', wear: 0.3, ghost: true }); b.tube(Array.from({ length: 25 }, (_, n) => hull(s, s, 0.02)(1, n / 24)), 0.05, 7, { color: 0x3f8f83, kind: 'wood', wear: 0.2, ghost: true }); for (const h of [0.45, 0.62]) b.tube(Array.from({ length: 21 }, (_, n) => hull(s * h, s * h, 0.02)(1, 0.05 + 0.9 * n / 20)), 0.018, 5, { color: 0x8a2c20, kind: 'wood', wear: 0.3, ghost: true }); }
  for (const z of [-1.0, 0.45]) b.at([0, 0.5, z], 0, () => b.box(beam(z / L) * 1.86, 0.06, 0.34, { ...OAK, bevel: 0.02 }));
  b.at([0, 0.42, -L + 0.12], 0, () => b.box(1.0, 0.72, 0.07, { color: 0x3f8f83, kind: 'wood', wear: 0.3, bevel: 0.02 }));
  for (const s of [-1, 1]) { b.tube([[s * 0.5, 0.58, -1.7], [s * 0.62, 0.86, 0.6], [s * 0.34, 1.02, 2.05]], 0.035, 7, { ...OAK, ghost: true }); b.at([s * 0.31, 1.04, 2.25], s * -0.14, () => b.box(0.19, 0.035, 0.62, { color: 0xf0b81e, kind: 'wood', wear: 0.2, bevel: 0.015, ghost: true })); }
  b.at([0.1, 0.18, -0.35], 0.3, () => { crate(b, 0.62, 0.62, 0.4); for (let k = 0; k < 7; k++) b.at([b.between(-0.2, 0.2), 0.42 + 0.04 * k * 0.5, b.between(-0.2, 0.2)], k * 2.1, () => pebble(b, 0.13, k)); });
  // A lantern on its mast, for the evening.
  timber(b, [0, 0.4, -1.55], [0, 2.3, -1.6], 0.09); timber(b, [0, 2.24, -1.6], [0, 2.3, -1.1], 0.07); b.at([0, 2.26, -1.12], 0, () => lantern(b, 0.16, 0.95, 1, 4));
}
/** Stone round the great gate. x out of the wall. */
export function portal(b: Builder): void {
  b.reseed(19);
  const { wide, tall } = PORTAL, r = wide / 2, ring = 13;
  b.clay(carve(0.08, prism(archway(wide + 3.4, tall + 1.6, 0, -3), -1.8, 1.1, 0.12), prism(archway(wide, tall, 0, -0.2), -9, 9)).at(0, 0, 0, Math.PI / 2).uneven(0.06, 1.2, 4), LIME, { cell: 0.24, error: 0.03 });
  for (let k = 0; k < ring; k++) { const a = ((k + 0.5) / ring) * Math.PI; b.at([1.05, tall - r - 0.2 + Math.sin(a) * (r + 0.7), -Math.cos(a) * (r + 0.7)], 0, () => b.at([0, 0, 0], 0, () => b.box(0.6, 1.1, ((r + 0.7) * Math.PI) / ring - 0.06, { ...(k % 2 ? BRICK : CUT), color: tinted(b, k % 2 ? 0xb8623c : 0xd9b784), bevel: 0.08 }), Math.PI / 2 - a)); }
  for (const s of [-1, 1]) for (let y = 0; y < tall - r - 0.4; y += 0.95) b.at([1.05, y - 0.2, s * (r + 0.72)], 0, () => stone(b, 0.62, 0.92, 1.45, { ...(Math.round(y) % 2 ? BRICK : CUT) }, { bites: 5, cell: 0.12 }, { error: 0.02 }));
  for (const s of [-1, 1]) b.at([1.3, 0, s * (r + 1.9)], 0, () => { stone(b, 1.5, 2.6, 1.5, LIME, { bites: 6, cell: 0.16 }, { error: 0.02 }); b.at([0, 2.6, 0], 0, () => b.lathe([[0.95, 0], [0.9, 0.2], [0.3, 0.9], [0.1, 1.4], [0.02, 1.7]], 12, { color: 0x5aa892, kind: 'copper', wear: 0.35 })); });
}
/** Its leaf: bars as thick as an arm in a frame, bent where the root squeezed. About the bottom of it. */
export function leaf(b: Builder): void {
  b.reseed(23);
  const { wide, tall } = PORTAL, w = wide - 0.3, r = w / 2, top = (z: number) => tall - 0.35 - r + Math.sqrt(Math.max(0, r * r - z * z));
  for (let k = 0; k <= 9; k++) { const z = (k / 9 - 0.5) * (w - 0.3), bend = 0.42 * Math.exp(-((z / 1.5) ** 2)); b.tube(Array.from({ length: 9 }, (_, n) => { const t = n / 8; return [bend * Math.sin(t * Math.PI), t * top(z), z] as P3; }), 0.13, 8, { ...IRON, ghost: true }); }
  for (const y of [0.3, 2.6, 5.0]) b.tube(Array.from({ length: 9 }, (_, n) => { const z = (n / 8 - 0.5) * w; return [0.4 * Math.exp(-((z / 1.5) ** 2)) * Math.sin((y / top(z)) * Math.PI) + 0.04, y, z] as P3; }), 0.2, 8, { color: 0x3f8f83, kind: 'metal', wear: 0.4, ghost: true });
  b.tube(Array.from({ length: 17 }, (_, n) => { const a = (n / 16) * Math.PI; return [0, tall - 0.35 - r + Math.sin(a) * r, -Math.cos(a) * r] as P3; }), 0.2, 8, { color: 0x3f8f83, kind: 'metal', wear: 0.4, ghost: true });
  b.at([0.55, 2.6, 0], Math.PI / 2, () => valve(b, 0.7, 0.2, 6));
}
/** Reeds and a few flowers: what comes back first along water. */
export function reeds(b: Builder): void {
  b.reseed(31);
  for (let k = 0; k < 20; k++) { const a = b.random() * TAU, r = b.random() * 0.55, h = b.between(0.7, 1.5); b.blade([Math.sin(a) * r, -0.1, Math.cos(a) * r], b.random() * TAU, b.between(1.15, 1.45), h, 0.075, 0.35, 0x4f7038, 0xa9c05a, 3); }
  for (let k = 0; k < 5; k++) { const a = b.random() * TAU, r = b.random() * 0.45, h = b.between(1.0, 1.6); b.tube([[Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * 1.25, h, Math.cos(a) * r * 1.25]], 0.016, 4, { color: 0x7d9a3a, kind: 'plain', ghost: true }); b.at([Math.sin(a) * r * 1.25, h, Math.cos(a) * r * 1.25], 0, () => b.lathe([[0.012, 0], [0.05, 0.04], [0.05, 0.24], [0.01, 0.29]], 7, { color: 0x7a4628, kind: 'cloth', ghost: true })); }
  for (let k = 0; k < 4; k++) { const a = b.random() * TAU, r = 0.3 + b.random() * 0.4; b.bud([Math.sin(a) * r, 0.35 + 0.2 * b.random(), Math.cos(a) * r], 0.09, 0.14, b.pick([0xd23a86, 0xe9a93a, 0xf0e0d0])); }
}
/** What stands along the river, a hundred times over: drawn once, seen from the crest. */
export const bank = {
  bush(b: Builder): void { b.reseed(12); bush(b, [{ at: [0, 0.45, 0], r: 0.85 }, { at: [0.95, 0.3, 0.35], r: 0.6 }, { at: [-0.65, 0.25, 0.7], r: 0.5 }], { ...GREENS.broad, leaf: 0.34, bloom: 0.12 }); },
  poplar(b: Builder): void { b.reseed(5); poplarTree(b, 7.5); },
};
