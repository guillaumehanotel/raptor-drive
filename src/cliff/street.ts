import { adobe, stone, tinted, worn } from '../architecture/clay/masonry';
import { archway, box, ellipsoid } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';
import { basket, crate, foliage, heap, jug, lantern, pot, sack, shutters, sash, towel } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { gable } from './homes';
import { barrel, DARK, decking, fruit, IRON, leafDoor, railing, rope, shade, timber, TONE, tresses, WOOD } from './kit';
import { BRIDGE, CHANNEL } from './plan';

/**
 * The street of the bridge, in its frame: the houses are on the side of the arrival, the channel on that of the evening.
 * Between them one walks, 3 to 5 m wide: what is here stands every six or eight metres, never twice in line.
 */
const HALF = BRIDGE.wide / 2, SLAB: Look = { color: 0xcf9d72, kind: 'stone', wear: 0.14 };
/** z of the edge of the channel, on the side of the street. */
export const BANK = CHANNEL.z + CHANNEL.half + 0.24;

/** The two walls of the channel, stone after stone, low enough to sit on. */
export function channel(b: Builder, x0: number, x1: number, gaps: readonly [number, number][] = []): void {
  for (const side of [1, -1]) for (let x = x0; x < x1;) { const w = Math.min(x1 - x, b.between(1.1, 2)), middle = x + w / 2; if (side < 0 || !gaps.some(([a, c]) => middle > a && middle < c)) b.at([middle, 0, CHANNEL.z + side * (CHANNEL.half + 0.13)], 0, () => stone(b, w + 0.02, 0.46 * b.between(0.94, 1.08), 0.28, { color: tinted(b, 0xc99767, 0.06), kind: 'stone', wear: 0.2 }, { bites: 4, deep: 0.05, cell: 0.1 })); x += w; }
}
/** Two or three slabs across the channel: one steps over it to lean on the parapet. */
function crossing(b: Builder, x: number, w = 1.5): void {
  const deep = 2 * CHANNEL.half + 0.75;
  for (const s of [-0.5, 0.5]) b.at([x + s * w * 0.5, 0.42, CHANNEL.z], b.between(-0.03, 0.03), () => stone(b, w * 0.5 - 0.02, 0.17, deep, { ...SLAB, color: tinted(b, SLAB.color, 0.07) }, { bites: 5, deep: 0.05, cell: 0.07 }));
  b.at([x + b.between(-0.1, 0.1), 0, BANK + 0.32], 0, () => stone(b, w * 0.8, 0.22, 0.42, { ...SLAB, color: tinted(b, SLAB.color, 0.07) }, { bites: 5, deep: 0.05, cell: 0.07 }));
}
/** A bench: a plank on two stones. */
function bench(b: Builder, long = 1.7): void { for (const x of [-0.36, 0.36]) b.at([x * long, 0, 0], 0, () => stone(b, 0.32, 0.4, 0.38, { ...SLAB, color: tinted(b, 0xb98662, 0.06) }, { cell: 0.08 })); timber(b, [-long / 2, 0.45, 0], [long / 2, 0.45, 0], 0.42, 0.08, WOOD); }
/** Where the linen of the bridge is washed: a trough beside the channel, its sloping stones, buckets. Along x, against the bank. */
function washing(b: Builder): void {
  adobe(b, { look: { color: 0xd3a273, kind: 'stone', wear: 0.2 }, cell: 0.08, chips: 3, bodies: [{ w: 3.4, h: 0.66, d: 1.25, at: [0, 0, 0.6], round: 0.14, batter: 0.05, parapet: [0.4, 0.2] }] });
  b.at([0, 0.5, 0.6], 0, () => b.box(3, 0.04, 0.85, { color: 0x6fb8bc, kind: 'water', ghost: true }));
  for (const x of [-1, 0.1, 1.15]) b.at([x, 0.6, 1.12], 0, () => b.clay(worn(b, box(0.85, 0.12, 0.62, 0.04), { bites: 4, deep: 0.03 }), { ...SLAB, color: tinted(b, 0xe0b98f, 0.05) }, { cell: 0.05 }), -0.32);
  timber(b, [-1.35, 0.34, -0.34], [-1.35, 0.72, 0.5], 0.2, 0.09, WOOD);
  b.at([-1, 0.7, 1.15], 0.1, () => b.clay(ellipsoid(0.26, 0.09, 0.2).uneven(0.04, 0.12, 3, 2), { color: TONE.linen, kind: 'cloth' }, { cell: 0.035 }));
  for (const [x, z] of [[2.1, 0.8], [2.45, 1.3], [-2.1, 1.1]]) b.at([x, 0, z], x, () => { b.lathe([[0.17, 0], [0.22, 0.34], [0.2, 0.34], [0.16, 0.05], [0, 0.05]], 14, { color: 0x8a5a34, kind: 'wood', wear: 0.2 }); for (const y of [0.07, 0.27]) b.at([0, y, 0], 0, () => b.lathe([[0.185 + y * 0.13, -0.02], [0.2 + y * 0.13, -0.02], [0.2 + y * 0.13, 0.02], [0.185 + y * 0.13, 0.02]], 14, IRON)); b.tube([[-0.21, 0.32, 0], [-0.13, 0.5, 0.02], [0.13, 0.5, 0.02], [0.21, 0.32, 0]], 0.013, 5, IRON); });
}
/** Linen over the street, from the gutter of a house to a post of the parapet. */
function lines(b: Builder, x: number, z: number, high: number, n = 6): void {
  timber(b, [x, 0, -HALF + 0.55], [x, high + 0.25, -HALF + 0.5], 0.13, 0.13, DARK);
  const from: P3 = [x, high + 0.1, -HALF + 0.5], to: P3 = [x + 0.3, high, z], at = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.9 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  b.tube(Array.from({ length: 12 }, (_, k) => at(k / 11)), 0.016, 5, { color: 0x9a7448, kind: 'straw', ghost: true });
  for (let k = 0; k < n; k++) if (b.random() < 0.9) b.at(at((k + 0.8) / (n + 0.6)), Math.PI / 2 + 0.05, () => towel(b, b.between(0.5, 0.85), b.between(0.6, 1.05), b.pick([TONE.linen, 0xdfe3e6, 0xe7c9b4, 0x8fa3c4, 0xd9a05a, 0xc86a4a]), b.pick([TONE.indigo, TONE.linen, TONE.pale])));
}
/** A hand cart loaded for the market. */
function cart(b: Builder, goods: number): void {
  for (const x of [-0.4, 0, 0.4]) timber(b, [x, 0.62, -0.75], [x, 0.62, 0.75], 0.39, 0.06, WOOD);
  for (const x of [-0.6, 0.6]) { timber(b, [x, 0.66, -0.78], [x, 0.66, 1.9], 0.08, 0.1, DARK); timber(b, [x, 0.94, -0.78], [x, 0.94, 0.76], 0.05, 0.12, WOOD); timber(b, [x, 0.6, -0.74], [x, 1, -0.74], 0.07, 0.07, DARK); timber(b, [x, 0, 1.0], [x, 0.62, 0.7], 0.08, 0.08, DARK); }
  timber(b, [-0.66, 0.94, -0.76], [0.66, 0.94, -0.76], 0.05, 0.12, WOOD);
  for (const s of [-1, 1]) b.at([s * 0.74, 0.44, -0.2], Math.PI / 2, () => { const r = 0.42; b.tube(Array.from({ length: 21 }, (_, k) => [Math.cos(k * 0.31416) * r, Math.sin(k * 0.31416) * r, 0] as P3), 0.045, 6, { ...DARK, ghost: true }); for (let k = 0; k < 8; k++) b.tube([[0, 0, 0], [Math.cos(k * 0.785) * r, Math.sin(k * 0.785) * r, 0]], 0.024, 5, { ...WOOD, ghost: true }); });
  timber(b, [-0.8, 0.44, -0.2], [0.8, 0.44, -0.2], 0.09, 0.09, DARK);
  b.at([-0.28, 0.66, -0.3], 0.1, () => crate(b, 0.55, 0.42, 0.24, () => { for (let k = 0; k < 9; k++) fruit(b, [-0.18 + (k % 3) * 0.18, 0.2, -0.12 + Math.floor(k / 3) * 0.12], 0.085, goods); }));
  b.at([0.28, 0.66, 0.2], -0.1, () => basket(b, 0.26, 0.26, () => heap(b, 0.34, 0.34, 0.08, [0x8fae3e, 0x6f9636])));
}
/** Two gates of the street that one goes through: a house over the way, its passage along x. Its foot at the origin, `d` across. */
function passage(b: Builder): void {
  const w = 4.6, d = 8.4, h = 6.3, wide = 3.5, tall = 3.35, look: Look = { color: 0xe9cf96, kind: 'plaster', wear: 0.18 };
  // From the houses to the bank of the channel; the arch is where the way is.
  const middle = -0.85;
  b.at([0, 0, 5 - d / 2], 0, () => {
    const arch = middle - (5 - d / 2);
    adobe(b, {
      look, bare: { color: 0xb8793c, kind: 'stone', wear: 0.2 }, reveal: { color: 0xa8744c, wear: 0.2 }, soft: 0.1, chips: 7, cell: 0.1, bodies: [{ w, h, d, at: [0, 0, 0], round: 0.28, batter: 0.14 }],
      holes: [
        ...[-1, 1].map((s) => ({ flat: archway(wide, tall, 0, 0, 1.25), at: [(s * w) / 2, 0, arch] as P3, yaw: (s * Math.PI) / 2, deep: w * 0.55, flare: 0.02, frame: [0.3, 0.05] as [number, number] })),
        ...[-1, 1].flatMap((s) => [{ flat: archway(0.85, 1.15, 0, 0, 0.2), at: [(s * w) / 2, 4.15, arch + s * 0.6] as P3, yaw: (s * Math.PI) / 2, deep: 0.32, frame: [0.1, 0.04] as [number, number] }, { flat: archway(0.42, 0.7), at: [(s * w) / 2, 4.3, arch - s * 1.35] as P3, yaw: (s * Math.PI) / 2, deep: 0.3 }, { flat: archway(0.9, 1.95), at: [(s * w) / 2, 0, arch + 3.2] as P3, yaw: (s * Math.PI) / 2, deep: 0.4, frame: [0.1, 0.04] as [number, number] }]),
        { flat: archway(1.1, 1.3, 0, 0, 0.3), at: [-0.9, 3.9, d / 2], deep: 0.32, frame: [0.1, 0.05] }, { flat: archway(0.5, 0.8), at: [1.2, 4, d / 2], deep: 0.3 }, { flat: archway(0.6, 0.95), at: [0.8, 1.2, d / 2], deep: 0.3 },
      ],
      scars: [{ at: [w / 2, 2.6, arch + 2.5], size: 0.9, tall: 0.7 }, { at: [-w / 2, 5.2, arch + 2.2], size: 0.8, tall: 0.5 }, { at: [-w / 2, 1, arch - 2.4], size: 0.8, tall: 0.6 }],
    });
    for (const s of [-1, 1]) b.at([(s * w) / 2, 0, 0], (s * Math.PI) / 2, () => {
      const z = (v: number): number => -s * v;
      b.at([z(arch + s * 0.6), 4.15, -0.26], 0, () => { sash(b, 0.85, 1.15, { lit: 0.75 }); b.at([0, 0, 0.26], 0, () => shutters(b, 0.85, 1.12, s < 0 ? TONE.green : TONE.pale, [0.2, 0.5])); b.at([0, -0.06, 0.3], 0, () => tresses(b, 1, 0.9, { flower: 0.45, tints: [0xd8379a, 0xe9b23a] })); });
      b.at([z(arch - s * 1.35), 4.3, -0.24], 0, () => sash(b, 0.42, 0.7, { lit: 0.3, bars: [1, 2] }));
      b.at([z(arch + 3.2), 0, -0.34], 0, () => leafDoor(b, 0.86, 1.92, s < 0 ? TONE.indigo : 0x8a5a34, s < 0 ? 0.9 : 0));
      // Under the vault, a lantern on its two links.
      b.at([z(arch), tall - 0.1, -w / 2], 0, () => { if (s > 0) lantern(b, 0.45, 1.25, 1.5, 9); });
    });
    b.at([-0.9, 3.9, d / 2 - 0.26], 0, () => { sash(b, 1.1, 1.3, { lit: 0.85, bars: [3, 2] }); b.at([0, 0, 0.26], 0, () => shutters(b, 1.1, 1.25, TONE.green, [0.15, 0.4])); }); b.at([1.2, 4, d / 2 - 0.24], 0, () => sash(b, 0.5, 0.8, { lit: 0.5, bars: [1, 2] })); b.at([0.8, 1.2, d / 2 - 0.24], 0, () => sash(b, 0.6, 0.95, { lit: 0.4 }));
    b.at([0, 0, d / 2], 0, () => gable(b, w, h, d, 1.15));
  });
}
/** Stairs of planks along a gable, up to a door under the roof. From the foot at the origin, toward +z. */
function ladder(b: Builder, rise: number, go: number): void {
  const n = Math.round(rise / 0.26);
  for (const x of [-0.42, 0.42]) timber(b, [x, -0.05, -0.1], [x, rise - 0.1, go], 0.09, 0.22, DARK);
  for (let k = 0; k < n; k++) b.at([0, ((k + 1) * rise) / n - 0.05, ((k + 0.5) * go) / n], 0, () => b.box(0.86, 0.06, go / n + 0.06, { ...WOOD, color: tinted(b, TONE.wood, 0.1) }));
  timber(b, [-0.46, 0.9, 0], [-0.46, rise + 0.9, go], 0.07, 0.08, WOOD); for (const t of [0, 0.5, 1]) timber(b, [-0.46, rise * t, go * t], [-0.46, rise * t + 0.95, go * t], 0.07, 0.07, WOOD);
}
/** A post of the parapet with its lantern: weak lights, one every fifteen metres. */
function lamppost(b: Builder, x: number, z = -HALF + 0.5): void { b.at([x, 0, z], 0, () => { timber(b, [0, 0, 0], [0, 2.75, 0], 0.15, 0.15, DARK); timber(b, [0, 2.55, 0], [0, 2.6, 0.85], 0.09, 0.1, IRON); timber(b, [0, 2.1, 0.04], [0, 2.52, 0.5], 0.06, 0.07, IRON); b.at([0, 2.56, 0.76], 0, () => lantern(b, 0.16, 1, 0.8, 6)); }); }
const planted = (b: Builder, x: number, z: number, r = 0.34, kind: 'agave' | 'herb' | 'flower' = 'herb'): void => b.at([x, 0, z], x * 3, () => pot(b, r, r * 1.5, tinted(b, 0x9a5f42, 0.1), kind));

/** From the south to the tavern. */
export function streetSouth(b: Builder): void {
  channel(b, -8, 46.6, [[25.2, 29.2]]);
  for (const x of [4.6, 19.2, 33.2]) crossing(b, x, b.between(1.4, 1.8));
  // The first corner: a cloth over the door, who sells there.
  b.at([12.7, 0, 1.0], Math.PI, () => { b.at([0.9, 2.5, 0], 0, () => shade(b, 2.2, { out: 1.25, a: 0xb8553a })); b.at([1.0, 0, 0.75], 0, () => { b.box(1.7, 0.08, 0.7, WOOD); }); });
  b.at([11.8, 0, 0.2], 0, () => { for (const x of [-0.75, 0.75]) for (const z of [-0.25, 0.25]) timber(b, [x, 0, z], [x, 0.78, z], 0.08, 0.08, DARK); b.at([0, 0.78, 0], 0, () => { b.box(1.8, 0.07, 0.72, WOOD); b.at([-0.5, 0.07, 0], 0, () => heap(b, 0.55, 0.5, 0.085, [0xd8432b, 0xe58a2e])); b.at([0.15, 0.07, 0.02], 0, () => heap(b, 0.5, 0.5, 0.08, [0x6a3a86, 0x8a4a96])); b.at([0.65, 0.07, 0], 0, () => jug(b, 0.3)); }); });
  b.at([6.0, 0, 1.55], 0.1, () => { sack(b, 0.6); b.at([0.1, 0, -0.55], 1, () => sack(b, 0.5)); }); planted(b, 13.4, 1.7, 0.36, 'agave');
  b.at([15.5, 0, -1.3], 0.35, () => cart(b, 0xe58a2e));
  lines(b, 21.6, 1.7, 3.7, 6);
  b.at([27.2, 0, BANK - 0.24], 0, () => washing(b)); timber(b, [24.6, 0, -2.4], [24.6, 1.9, -2.4], 0.11, 0.11, DARK); timber(b, [30.6, 0, -2.6], [30.6, 1.9, -2.6], 0.11, 0.11, DARK);
  rope(b, [24.6, 1.8, -2.4], [30.6, 1.8, -2.6], 0.12, 0.014); for (let k = 0; k < 4; k++) b.at([25.6 + k * 1.3, 1.62 + 0.04 * Math.abs(k - 1.5), -2.44 - 0.03 * k], 0.03, () => towel(b, 0.8, b.between(0.7, 1.05), b.pick([TONE.linen, 0xdfe3e6, 0xe7c9b4]), b.pick([TONE.indigo, TONE.pale])));
  b.at([33.9, 0, 0.7], Math.PI, () => { bench(b); b.at([1.3, 0, 0.1], 0, () => barrel(b, 0.32, 0.8)); }); planted(b, 32.2, 0.9, 0.32, 'flower');
  b.at([39.9, 0, 0], 0, () => passage(b));
  b.at([43.3, 0, 2.2], 0.2, () => { crate(b, 0.8, 0.6, 0.5); b.at([0.1, 0.5, 0], 0.3, () => crate(b, 0.62, 0.5, 0.36)); b.at([0.9, 0, 0.2], 0, () => barrel(b)); });
  b.at([18.1, 0, 1.2], 0, () => { ladder(b, 2.7, 1.9); b.at([0, 2.73, 2.7], 0, () => { decking(b, 0.98, 1.6, { joists: 2 }); railing(b, [[0.46, 0, -0.75], [0.46, 0, 0.78], [-0.46, 0, 0.78]], 0.85, 0.3, { solid: false }); }); });
  for (const x of [2, 16.6, 31]) lamppost(b, x);
  climbing(b, [6.42, 0, 2.6]);
}
/** A plant that has its foot in a hole of the paving and goes up a gable. */
function climbing(b: Builder, [x, y, z]: P3): void {
  b.tube([[x, y, z], [x + 0.03, y + 0.9, z + 0.15], [x, y + 1.9, z - 0.1], [x + 0.02, y + 2.9, z + 0.3]], (t) => 0.06 * (1 - 0.6 * t), 7, { color: 0x6d5138, kind: 'wood', ghost: true });
  foliage(b, [[1.5, 0.1, 0.3], [2, -0.2, 0.42], [2.5, 0.25, 0.5], [2.9, -0.25, 0.42], [3.1, 0.6, 0.4], [2.7, 0.9, 0.36]].map(([up, along, r]) => ({ at: [x - 0.12, y + up, z + along] as P3, r })), { leaf: 0.12, thick: 1.5, flower: 0.4, low: 0x4d7030, high: 0x9ab53f, tints: [0xd8379a, 0xe25aa8, 0xc42a68] });
}
/** From the tavern to the plateau. */
export function streetNorth(b: Builder): void {
  channel(b, 58.8, 82); channel(b, 86.6, 118);
  for (const x of [67.4, 92.2, 104.5]) crossing(b, x, b.between(1.4, 1.8));
  b.at([64.6, 0, 1.0], Math.PI, () => b.at([0, 2.45, 0], 0, () => shade(b, 2, { out: 1.1, a: TONE.indigo, c: 0xe9d5a8 })));
  b.at([62.6, 0, 0.6], 0.1, () => { sack(b, 0.6); b.at([0.6, 0, 0.2], 0, () => basket(b, 0.32, 0.36, () => heap(b, 0.4, 0.4, 0.09, [0xe58a2e, 0xd8432b]))); });
  lines(b, 69.4, 1.2, 3.5, 6);
  b.at([74.4, 0, -1.5], -0.3, () => cart(b, 0x6a3a86));
  b.at([78.6, 0, 1.6], Math.PI, () => { bench(b, 2); b.at([-1.4, 0, 0], 0, () => jug(b, 0.4)); }); planted(b, 80, 1.9, 0.36, 'agave');
  // What the water carries off is caught by a grid before the breach: baskets, a rake.
  for (let k = 0; k < 6; k++) timber(b, [81.3, 0.1, CHANNEL.z - 0.5 + k * 0.2], [81.55, 0.75, CHANNEL.z - 0.5 + k * 0.2], 0.035, 0.05, IRON);
  b.at([80.3, 0, -2.6], 0.4, () => basket(b, 0.36, 0.42)); timber(b, [80.9, 0, -2.4], [81.15, 1.9, -3.3], 0.05, 0.05, WOOD);
  b.at([91.8, 0, 0.6], 0.2, () => { crate(b, 0.8, 0.6, 0.5); b.at([0.2, 0.5, 0], 0.4, () => crate(b, 0.6, 0.45, 0.3, () => heap(b, 0.4, 0.3, 0.07, [0xd8432b]))); });
  b.at([98.5, 0, 1.2], Math.PI, () => { bench(b); }); planted(b, 99.8, 1.4, 0.34, 'flower'); lines(b, 97.4, 1.3, 3.8, 5);
  for (const x of [60.6, 77, 90.2, 106]) lamppost(b, x);
  climbing(b, [92.42, 0, 2.3]);
}
/** Who lives in the street: groups around something to do, on the way from one end to the other. */
export const STREET: Dweller[] = [
  { who: 'tomato', at: [11.7, 0, 0.85], face: Math.PI, act: 'serve' }, { who: 'leek', at: [11.2, 0, -0.75], face: 0.2, act: 'haggle' }, { who: 'garlic', at: [12.6, 0, -0.7], face: -0.5, act: 'scoff', size: 0.9 },
  { who: 'onion', at: [26.3, 0, -1.55], face: Math.PI, act: 'knead' }, { who: 'potato', at: [28.4, 0, -1.55], face: Math.PI + 0.2, act: 'knead' }, { who: 'beet', at: [29.9, 0, -1.6], face: -1.9, act: 'laugh' },
  { who: 'pear', at: [33.5, 0, 0.5], face: Math.PI + 0.3, act: 'chat' }, { who: 'aubergine', at: [34.5, 0, 0.5], face: Math.PI - 0.3, act: 'hark' }, { who: 'mushroom', at: [33.2, 0.6, -4.35], face: Math.PI, act: 'watch' },
  { who: 'pumpkin', at: [48.2, 0, -1.2], face: 1.2, act: 'tell' }, { who: 'carrot', at: [49.6, 0, -1.4], face: -1.3, act: 'laugh' },
  { who: 'onion', at: [78.2, 0, 1.4], face: Math.PI, act: 'sip' }, { who: 'leek', at: [80.6, 0, -1.7], face: Math.PI + 0.6, act: 'fret' }, { who: 'garlic', at: [92, 0, -1], face: 0.5, act: 'sweep', holds: 'broom' },
];
/** Those who cross it: x along the bridge, z across. */
export const WALKERS: readonly { who: Who; pace: number; size: number; stops: readonly [x: number, z: number, act?: Act, time?: number, holds?: Thing][] }[] = [
  { who: 'beet', pace: 0.8, size: 1.05, stops: [[24, -0.6, 'carry', 0, 'crate'], [36, -1, 'carry', 0, 'crate'], [46, -1.4, 'carry', 4, 'crate'], [36, -1.2], [18, -0.2, 'stand', 5]] },
  { who: 'carrot', pace: 2, size: 0.72, stops: [[4, -0.6, 'hop'], [9, -1.8, 'run'], [18.5, -2, 'wave', 3], [22, 0.4, 'run'], [8, 0]] },
  { who: 'pumpkin', pace: 0.7, size: 1, stops: [[58.6, -1.4, 'carry', 0, 'loaf'], [72, -0.4, 'carry', 0, 'loaf'], [79, -0.4, 'talk', 9], [66, -1.6]] },
];
