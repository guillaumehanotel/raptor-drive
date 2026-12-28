import type { Builder, P3 } from '../architecture/mesh';
import { basket, climber, crate, foliage, heap, HUE, lantern, pot, roundLoaf, sack, sheaf, timber, towel } from '../quarter/fittings';
import { bucket, chair, cup, kettle, rope, shade, stool, table, TAU, washingLine } from '../quarter/parts-a';
import { cushion } from '../quarter/parts-b';
import { sunflower } from '../quarter/parts-C';
import { patched, parasol, steam, watering } from '../quarter/parts-e';
import { crown, GREENS } from '../quarter/trees';
import { batch, COUNTER, storeAwning, threshold } from './bakery';
import { agave, swept, tuft } from './earth';
import { cloth, into, J } from './hamlet';
import { garlandLine, iron, oak, skinAt } from './station';
import { PLACE } from './site';
import { banks, LONG, run } from './works';
import { LIMBS, NOTICE } from './yard';
import { awning } from '../quarter/fittings';

/** What comes back with the water, from its mouth to the last house. Each stage is one file, laid when the water has gone by. */
const bakery = (b: Builder, draw: () => void) => b.at([PLACE.bakery[0], 0, PLACE.bakery[1]], -0.14, draw);
const on = (b: Builder, x: number, z: number, yaw: number, draw: () => void) => b.at([x, swept(x, z), z], yaw, draw);
export function bulbs(b: Builder, from: P3, to: P3, sag: number, each = 0.8, reach = 3.4): void {
  const line = garlandLine(from, to, sag, each);
  b.tube(line, 0.011, 5, iron(0x2f2a28));
  line.slice(1, -1).forEach(([x, y, z], k) => { b.tube([[x, y, z], [x, y - 0.07, z]], 0.018, 6, iron(0x3a2c26)); b.at([x, y - 0.19, z], 0, () => b.lathe([[0, 0], [0.04, 0.02], [0.055, 0.06], [0.03, 0.12], [0, 0.125]], b.far ? 6 : 10, { color: [0xffd9a0, 0xffc98a, 0xffe2b4][k % 3], kind: 'lamp', glow: 0.95, ghost: true })); if (k % 3 === 1) b.lamp([x, y - 0.25, z], reach, 0.55); });
}
const potted = (b: Builder, list: readonly (readonly [x: number, z: number, r: number, kind: 'agave' | 'herb' | 'flower'])[]) => list.forEach(([x, z, r, kind], k) => on(b, x, z, k * 1.7, () => pot(b, r, r * 1.6, [0xb0603c, 0x3f7276, 0xc98a4c, 0x8a4a62][k % 4], kind)));

/** A cord hung from the leaf: an iron eye under its skin, at (`u`, `s`), and the point where the cord starts. */
function eyelet(b: Builder, u: number, s: number, drop = 0.24): P3 { const [x, y, z] = skinAt(u, s), at: P3 = [x, y - drop, z]; b.tube([[x, y + 0.02, z], at], 0.022, 6, iron(0x3a2c26)); b.at(at, 0, () => b.lathe([[0, -0.05], [0.045, -0.02], [0.045, 0.02], [0, 0.05]], 8, iron(0x7c4a34))); return at; }
/** Under the leaf: light first, then a coffee, then somebody to drink it. */
export function station(b: Builder): void {
  const front = eyelet(b, 0.55, 0.9);
  bulbs(b, eyelet(b, 0.12, 0.8), front, 0.95); bulbs(b, front, eyelet(b, 0.95, 0.1), 1.0);
  bulbs(b, [-11.4, 3.55, -2.0], eyelet(b, 0.6, -0.8), 1.1); for (const u of [0.32, 0.62]) { const [x, y, z] = skinAt(u, 0); b.at([x, y - 0.35, z], 0, () => { shade(b, 1.9, 0.42, 0x3f7276, 1.25); b.lamp([0, -2.6, 0], 7.5, 1.5); }); }
  // The steps Josette mends the awning from: two rails, a stay behind, four treads.
  b.at([-5.7, 0, -0.62], Math.PI, () => {
    for (const s of [-1, 1]) { timber(b, [s * 0.34, 0, -0.42], [s * 0.25, 1.4, 0.0], 0.055, 0.09, oak(0xa8744a)); timber(b, [s * 0.3, 0, 0.5], [s * 0.22, 1.36, 0.14], 0.045, 0.06, oak(0x8a5f3f)); }
    [0.3, 0.62, 0.94].forEach((y) => b.at([0, y, -0.42 + 0.3 * y], 0, () => b.box(0.62 - 0.1 * y, 0.045, 0.17, oak(0xb98452)))); b.at([0, 1.375, 0.08], 0, () => b.box(0.6, 0.045, 0.4, oak(0xa8452f)));
    b.tube([[0.27, 0.62, -0.2], [0.27, 0.6, 0.32]], 0.008, 4, iron(0x4c4038));
  });
  // Under the brow of the workshop, for whoever still works at this hour.
  b.lamp([-7.55, 2.5, -4.7], 6.5, 1.5); b.lamp([-10.6, 2.6, -6.4], 5, 1.2);
  on(b, -3.0, -0.5, 0.2, () => { table(b, 0.95, 0.75, 0.74, 0x3f7276); b.at([0, 0.74, 0], 0.3, () => { cloth(b, 0.7, 0.75, 0xd24a35, 0xf0e4c8); }); b.at([0.2, 0.78, 0.05], 0, () => cup(b, 0.05, 0x5f9a94)); b.at([-0.2, 0.78, -0.12], 0, () => kettle(b, 0.12, 0xb8432f)); b.at([0.85, 0, 0.1], -1.4, () => chair(b, 0xd9a441)); b.at([-0.85, 0, 0.15], 1.5, () => chair(b, 0x3f7276)); });
  potted(b, [[-3.6, -1.7, 0.26, 'flower'], [-5.2, -1.65, 0.22, 'agave'], [-10.1, -1.6, 0.3, 'agave'], [-13.9, -1.6, 0.24, 'flower'], [-11.0, 0.4, 0.3, 'herb'], [5.4, 2.9, 0.26, 'flower'], [-0.7, 3.2, 0.24, 'agave']]);
  on(b, 0.6, 2.4, 0, () => { b.at([0, 0, 0], 0.1, () => crate(b, 0.7, 0.5, 0.4, () => heap(b, 0.6, 0.4, 0.09, [0xd24a35, 0xe0782f, 0xd24a35]))); b.at([0.1, 0, 0.62], -0.15, () => crate(b, 0.66, 0.46, 0.3, () => heap(b, 0.56, 0.36, 0.08, [0x86a84c, 0x6f9a3c]))); });
  b.at([-7.55, 3.1, -1.82], 0, () => awning(b, 4.7, { out: 1.25, drop: 0.42, a: 0x3f7f84, arms: 2 }));
}
/** On the square: the table everybody brought a chair to. */
export function court(b: Builder): void {
  on(b, 2.9, -1.7, 0.5, () => {
    for (const x of [-0.85, 0.85]) b.at([x, 0, 0], 0, () => { table(b, 1.68, 0.85, 0.74, 0x9a6a42); }); b.at([0, 0.745, 0], 0, () => { cloth(b, 1.1, 0.86, 0xf0e4c8, 0xd24a35); b.at([0.95, 0.02, 0], 0.3, () => roundLoaf(b, 0.2)); b.at([-0.95, 0, 0.1], 0, () => basket(b, 0.2, 0.12, () => heap(b, 0.24, 0.24, 0.06, [0xe0782f, 0xd9a441]))); for (const [x, z] of [[-0.3, 0.22], [0.25, -0.24], [0.6, 0.25], [-1.3, -0.2], [1.35, 0.2]] as const) b.at([x, 0.03, z], x, () => cup(b, 0.045, x > 0 ? 0x5f9a94 : 0xefe0c0)); });
    for (const [x, z, a, c] of [[-1.2, 0.85, 3.1, 0xd9a441], [-0.2, 0.9, 3.2, 0x3f7276], [0.95, 0.88, 2.9, 0xa8452f], [-0.8, -0.9, 0.1, 0x8a5f3f], [0.45, -0.92, -0.1, 0xd9a441]] as const) b.at([x, 0, z], a, () => chair(b, c)); b.at([2.2, 0, 0.2], 0.3, () => stool(b, 0.44, 0.18, 0xa8452f));
  });
  const [lx, ly, lz] = LIMBS[1][2], knot: P3 = [PLACE.tree[0] + lx, swept(...PLACE.tree) + ly - 0.08, PLACE.tree[1] + lz];
  bulbs(b, eyelet(b, 0.9, -0.5), knot, 1.4); bulbs(b, knot, [1.4, 4.9, -11.6], 0.9);
  on(b, 6.0, -3.4, 2.3, () => { b.at([-0.45, 0.45, 0], 0.1, () => cushion(b, 0.46, 0.4, 0.1, 0xd9a441)); b.at([0.4, 0.45, 0], -0.1, () => cushion(b, 0.46, 0.4, 0.1, 0x3f7276)); });
  on(b, 2.6, -4.2, 0.6, () => { b.at([0, 0, 0], 0, () => bucket(b, 0.16, 0.28, 0x8f9a94, 0x3fb8bd)); b.at([0.42, 0, 0.1], 0, () => watering(b, 1, 0xd9a441)); }); potted(b, [[8.0, -9.4, 0.28, 'flower'], [5.0, -7.8, 0.24, 'herb'], [0.2, -5.4, 0.24, 'flower'], [0.3, -4.0, 0.2, 'herb']]);
  // The stall of who has a garden again; its parasol is patched.
  on(b, 7.6, 0.9, -1.9, () => { b.at([0, 0, 0], 0, () => { for (const [x, fill, y] of [[-0.75, [0xd24a35, 0xc83a2c], 0], [0, [0xe0782f, 0xe89a4c], 0], [0.75, [0x6f9a3c, 0x86a84c], 0]] as const) b.at([x, 0.5 + y, 0], 0, () => b.at([0, 0, 0], 0, () => crate(b, 0.7, 0.55, 0.26, () => heap(b, 0.6, 0.45, 0.085, fill)), 0.25)); for (const x of [-1, 0, 1]) timber(b, [x, 0, -0.2], [x, 0.62, -0.2], 0.08, 0.08, oak()); for (const x of [-1, 0, 1]) timber(b, [x, 0, 0.25], [x, 0.46, 0.25], 0.08, 0.08, oak()); }); b.at([1.35, 0, -0.35], 0, () => { b.tube([[0, 0, 0], [0, 2.3, 0]], 0.03, 7, oak()); b.at([-0.5, 2.05, 0.2], 0.4, () => parasol(b, 1.25, 0xd24a35, 0xf0e4c8, 0.4)); }); b.at([-1.4, 0, 0.1], 0, () => sack(b, 0.5)); });
}
/** The bridge, its boxes; a flower in the notice, that nobody took down. */
export function crossing(b: Builder): void {
  const [x, z] = PLACE.bridge;
  for (const s of [-1, 1]) b.at([x, 0, z + s * 1.16], 0, () => { for (const t of [-0.9, 0.9]) { b.at([t, 0.95, 0], 0, () => b.box(1.1, 0.24, 0.24, { ...oak(0xa8452f), bevel: 0.02 })); foliage(b, [-0.4, 0, 0.4].map((d) => ({ at: [t + d, 1.26, s * 0.05] as P3, r: 0.24 })), { flower: 0.5, tints: s > 0 ? [0xd24a62, 0xe07a90] : [0xe2b13c, 0xf0d07a] }); } });
  bulbs(b, [6.9, 3.65, 5.3], [14.7, 3.65, 3.6], 0.75); on(b, NOTICE.at[0], NOTICE.at[1], NOTICE.yaw, () => climber(b, [[0.78, 0.1, 0.08], [0.76, 1.2, 0.1], [0.7, 2.2, 0.1], [0.1, 2.55, 0.12]], { r: 0.17, hang: 0.3, flower: 0.6 }));
  potted(b, [[15.6, 1.9, 0.3, 'agave'], [15.2, -0.6, 0.25, 'flower'], [9.0, -1.0, 0.26, 'herb']]);
}
export function firstBread(b: Builder): void {
  bakery(b, () => { batch(b); storeAwning(b, false); threshold(b); b.at([-2.3, 5.85, -4.2], 0, () => steam(b, 1.5, 0.3)); b.at([5.0, 0, 1.6], -0.4, () => { b.at([0, 0, 0], 0, () => sheaf(b, 22, 0.95, 0.34)); }); for (const [x, z, r, k] of [[4.55, 0.45, 0.3, 'flower'], [2.45, 0.42, 0.24, 'herb']] as const) b.at([x, 0.02, z], 0, () => pot(b, r * 0.97, 0.47, 0xb0603c, k)); climber(b, [[-5.3, 0.1, 0.35], [-5.1, 1.7, 0.3], [-4.3, 3.0, 0.28], [-3.0, 4.0, 0.3], [-1.4, 4.5, 0.32]], { r: 0.32, hang: 0.55, flower: 0.4 }); });
  bulbs(b, [14.9, 3.7, -8.1], [16.0, 3.9, -4.9], 0.25); bulbs(b, [22.4, 4.3, -4.1], [26.8, 3.1, -1.6], 0.5);
  // The kitchen garden, in the first earth that drank.
  for (const [x, z, w, d, yaw, tall] of [[17.4, 3.9, 4.2, 1.7, -0.1, false], [23.0, 2.4, 3.0, 1.6, -0.25, true]] as const) on(b, x, z, yaw, () => {
    for (const s of [-1, 1]) { timber(b, [-w / 2, 0.16, (s * d) / 2], [w / 2, 0.16, (s * d) / 2], 0.09, 0.36, oak(0x8a6545)); timber(b, [(s * w) / 2, 0.16, -d / 2], [(s * w) / 2, 0.16, d / 2], 0.09, 0.36, oak(0x8a6545)); }
    b.sheet((u, v) => [(0.5 - u) * w, 0.27 + 0.05 * Math.sin(v * TAU * 2 - 1.5), (v - 0.5) * d], 4, 16, 0.03, { color: 0x5a3c28, kind: 'sand', wear: 0, ghost: true });
    for (let p = -w / 2 + 0.3; p < w / 2 - 0.15; p += 0.46) for (const q of [-0.26, 0.26]) {
      if (tall) { b.tube([[p, 0.25, q * d], [p, 1.35, q * d]], 0.013, 4, oak()); for (let k = 0; k < 9; k++) b.blade([p, 0.32 + k * 0.11, q * d], k * 2.4, 0.35, 0.32, 0.2, 0.9, 0x4f7a34, 0x9bb552, 3); for (let k = 0; k < 5; k++) { const a = k * 2.1; b.bud([p + Math.sin(a) * 0.14, 0.55 + k * 0.15, q * d + Math.cos(a) * 0.14], 0.06, 0.1, k % 3 ? 0xd24a35 : 0xe0782f, [p, 0.3, q * d]); } }
      else for (let k = 0; k < 11; k++) b.blade([p, 0.27, q * d], k * 2.4, 0.35 + 0.07 * k, 0.36 - 0.016 * k, 0.22, 0.7, 0x5c8a3c, 0xb8cc74, 3);
    }
  });
  for (const [x, z, h] of [[20.4, 3.4, 1.7], [20.9, 3.8, 1.35], [25.2, 3.2, 1.55]] as const) on(b, x, z, 0, () => sunflower(b, h, 0.22, 0.2));
}
/** Josette first of all hung her own. */
export function mended(b: Builder): void {
  into(b, 'josette', () => { b.at([-1.0, 2.62, 0.08], 0, () => awning(b, 3.5, { out: 1.4, drop: 0.55, a: 0xd9a441 })); for (const { x, y, w } of J) b.at([x, y + 1.32, 0.05], 0, () => awning(b, w + 0.3, { out: 0.55, drop: 0.32, a: 0xb8432f, hem: 0.16, band: 0.2 })); b.at([-3.0, 0, 0.5], 0, () => pot(b, 0.3, 0.5, 0x3f7276, 'flower')); climber(b, [[3.15, 0.1, 0.15], [3.1, 2.0, 0.12], [2.9, 4.2, 0.12], [1.6, 5.1, 0.14]], { r: 0.3, hang: 0.6, flower: 0.5 }); });
  washingLine(b, [-3.1, 4.3, -13.4], [-8.2, 3.0, -16.3], 0.5, [['sheet', 0xf0e4c8, 0xd24a35], ['shirt', 0x5f9a94], ['pants', 0xd9a441], ['towel', 0xd24a35, 0xf0e4c8], ['sock', 0xf0e4c8], ['sock', 0xd9a441]]); patched(b, [[-0.5, 4.9, -11.7], [3.8, 4.7, -11.7], [6.0, 3.9, -8.2], [1.4, 4.6, -7.6]], [0xf0e4c8, 0xd9a441, 0xd98a6a, 0x5f9a94], 0.55);
  into(b, 'tall', () => { for (const x of [-1.2, 1.15]) b.at([x, 3.72, 0.2], 0, () => { b.box(1.0, 0.2, 0.24, oak(0xa8452f)); foliage(b, [-0.3, 0, 0.3].map((d) => ({ at: [d, 0.27, 0.03] as P3, r: 0.22 })), { flower: 0.5 }); }); climber(b, [[2.55, 0.1, 0.15], [2.45, 2.2, 0.12], [2.3, 4.6, 0.12], [1.4, 5.8, 0.15]], { r: 0.32, hang: 0.7, flower: 0.5 }); b.at([-0.4, 0, 0.5], 0, () => pot(b, 0.28, 0.45, 0x3f7276, 'agave')); });
}
export function neighbours(b: Builder): void {
  into(b, 'stairs', () => { b.at([-0.95, 5.25, 0.06], 0, () => awning(b, 1.5, { out: 0.8, drop: 0.35, a: 0x3f7276, hem: 0.2 })); for (const [k, r] of [[2, 0.16], [6, 0.18], [10, 0.15], [13, 0.17]] as const) b.at([-6.05 + k * 0.29, 0.185 * (k + 1), 0.42], k, () => pot(b, r, r * 1.6, [0xb0603c, 0x3f7276, 0xc98a4c][k % 3], k % 4 ? 'flower' : 'herb')); b.at([0.05, 3.55, 1.22], 0.1, () => towel(b, 0.4, 0.7, 0xf0e4c8, 0x3f7276)); climber(b, [[3.05, 0.1, 0.15], [3.0, 2.2, 0.12], [2.6, 4.4, 0.12], [1.2, 5.5, 0.15]], { r: 0.3, hang: 0.7, flower: 0.45 }); b.at([-0.75, 2.6, 0.5], 0, () => lantern(b, 0.3, 0.9, 1, 4.5)); });
  into(b, 'low', () => { patched(b, [[-3.2, 2.95, 0.1], [3.2, 2.95, 0.1], [2.8, 2.35, 2.7], [-2.8, 2.35, 2.7]], [0xd98a6a, 0xf0e4c8, 0xd9a441], 0.3); for (const x of [-2.8, 2.8]) timber(b, [x, 0, 2.7], [x, 2.4, 2.7], 0.09, 0.09, oak()); b.at([-1.2, 0, 1.6], 0.4, () => { table(b, 0.8, 0.8, 0.7, 0x8a4a62); b.at([0.1, 0.7, 0], 0, () => kettle(b, 0.12, 0x3f7276)); b.at([0.9, 0, 0], -1.5, () => chair(b, 0xd9a441)); }); b.at([-0.1, 2.75, 0.4], 0, () => lantern(b, 0.3, 0.9, 1, 4.5)); for (const x of [-3.0, 3.1]) b.at([x, 0, 0.5], x, () => pot(b, 0.3, 0.5, 0xb0603c, 'flower')); });
  into(b, 'depot', () => { bulbs(b, [-3.9, 2.7, 0.15], [3.9, 2.7, 0.15], 0.35, 0.75, 3); b.at([4.4, 0, 0.7], 0, () => pot(b, 0.3, 0.5, 0x3f7276, 'agave')); }); rope(b, [30, 3, 2], [30, 3, 2.01]);
}
export const STAGES: readonly { draw: (b: Builder) => void; /** Metres of canal the water has done. */ at: number }[] = [{ draw: station, at: 3 }, { draw: court, at: 9 }, { draw: crossing, at: 14 }, { draw: firstBread, at: 21 }, { draw: mended, at: 29 }, { draw: neighbours, at: 38 }];

/** All that is green, and grows by itself from where the water passes. */
export function green(b: Builder): void {
  banks(b);
  const [x, z] = PLACE.tree;
  b.at([x, swept(x, z), z], 0, () => { crown(b, LIMBS.flatMap((line, k) => [{ at: line[3] as P3, r: 1.35 + 0.15 * (k % 2), tall: 0.78 }, { at: [line[2][0], line[2][1] + 0.5, line[2][2]] as P3, r: 1.1, tall: 0.75 }]), { ...GREENS.broad, core: 0 }); for (let k = 0; k < 9; k++) { const a = k * 0.7; tuft(b, Math.sin(a) * 1.0, Math.cos(a) * 1.0, 0.4, { y: 0.32, flower: k % 2 ? 0xe2b13c : 0xd24a62 }); } });
  bakery(b, () => { for (const [px, pz, s] of [[-4.6, -2.2, 0.75], [4.9, -2.6, 0.7]] as const) agave(b, px, pz, s, 0x567c62, 0xa3bd84, px < 0 ? 2.9 : 2.6); });
  // Grass comes back in patches, close to walls and to feet of things.
  for (const [px, pz, w, d, n] of [[-13, -1.4, 2.8, 0.4, 9], [-16.3, 1.6, 0.9, 0.9, 6], [0.6, 4.2, 1.2, 0.6, 5], [15.2, -3.0, 0.8, 1.4, 8], [25.9, -2.6, 1.0, 1.4, 8], [3.6, -11.3, 1.6, 0.5, 6], [-26.4, -4.8, 2.6, 0.7, 8], [17.6, 8.0, 3.0, 0.5, 10], [22.6, 7.0, 2.0, 0.5, 6], [-28.6, 2.4, 1.0, 2.6, 8], [-14.8, 14.8, 1.8, 0.8, 6], [12.0, 16.4, 0.5, 0.5, 2], [-17, 9.2, 1.9, 0.5, 6], [-20, 1.9, 1.6, 0.5, 5]] as const) for (let k = 0; k < n; k++) tuft(b, px + b.between(-w, w), pz + b.between(-d, d), b.between(0.25, 0.6), { flower: k % 4 === 1 ? b.pick([0xc83a5e, 0xe2b13c, 0xf1e6cf]) : 0 });
  for (let k = 0; k < 150; k++) { const s = 2 + (LONG - 4) * b.random(), side = b.pick([-1, 1]), p = run(s), off = side * (3.2 + 5 * b.random() ** 1.7), px = p.x + p.nx * off, pz = p.z + p.nz * off; if ((px < 9 && pz < 7 && pz > -12) || Math.hypot(px - 20.8, pz + 6) < 8 || (Math.abs(pz - 0.6) < 1.8 && Math.abs(px - 12) < 6) || pz > 13.5) continue; tuft(b, px, pz, b.between(0.22, 0.6), { count: 8, flower: k % 5 === 0 ? b.pick([0xc83a5e, 0xe2b13c, 0xf1e6cf]) : 0 }); }
  const wall: P3[] = [[-16.05, 0.1, -9.3], [-16.1, 1.9, -8.6], [-16.05, 3.4, -7.2], [-15.6, 4.35, -5.6]]; climber(b, wall, { r: 0.34, hang: 0.8, flower: 0.5 }); climber(b, [[-3.0, 0.1, -9.6], [-2.95, 2.0, -9.0], [-2.95, 3.6, -7.6], [-3.0, 4.3, -5.2]], { r: 0.34, hang: 0.9, flower: 0.5 });
}
export { COUNTER, HUE };
