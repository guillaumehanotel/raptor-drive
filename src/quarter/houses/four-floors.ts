import { chimney, stairs, vigas } from '../../architecture/clay/masonry';
import { archway, box, ellipsoid, fuse, rect, round, type Shape } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { basket, climber, crate, door, foliage, HUE, jug, lantern, pot, roundLoaf, sash, shutters, sill, tiles, timber, towel } from '../fittings';
import type { House } from '../house';
import { adobeWith, archStones, balcony, bigJar, copperLeaf, hung, louvre, rope, shirt, sock, sunflower, trickle } from '../parts-C';

const OLD: Look = { color: 0xc9a187, wear: 0.24 }, IN: Look = { color: 0xb58a62, wear: 0.2 }, WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.16 }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.15, ghost: true };
/** What each family has painted: as far as its arms go from its window. */
const COATS = { cellar: 0x8a5344, first: 0xe4bd70, second: 0x94a87c, third: 0x86a2ae };

/**
 * One house, four families, one storey added each time a child was born. Everybody repaints his own as far as his arm
 * goes: between two floors, nobody has touched the wall for thirty years. The sunflowers of the roof drink in the street,
 * by a root nine metres long: the neighbours dry their washing on it.
 */
export const house: House = {
  name: 'Le Quatre-Étages', w: 7, deep: 6,
  draw(b: Builder): void { street(b); b.at([0, 0, 0], 0, () => stack(b), 0, LEAN); },
  folk: [
    { who: 'mushroom.1', at: [-0.86, 0.02, -0.4], face: 0.1, act: 'talk', size: 0.72 },
    { who: 'mushroom.4', at: [0.36, -0.06, -0.42], face: -0.35, act: 'stand', size: 0.6 },
    { who: 'tomato', at: [-0.85, 1.5, -0.42], face: 0.2, act: 'watch', size: 0.95 },
    { who: 'leek', at: [-1.36, 3.44, 0.72], face: -0.35, act: 'water', holds: 'watering', size: 0.9 },
    { who: 'garlic.4', at: [-1.42, 5.62, 0.42], face: 0.35, act: 'wave', size: 0.95 },
  ],
};
const LEAN = 0.04;
const reach = (x: number, y: number, z: number, rx: number, ry: number, seed: number): Shape => fuse(0.1, ellipsoid(rx, ry, 2.2).at(x, y, z), ellipsoid(rx * 0.6, ry * 0.75, 2.2).at(x + rx * 0.45, y - ry * 0.12, z)).uneven(0.09, 0.3, seed, 3);

function stack(b: Builder): void {
  adobeWith(b, {
    look: OLD, foot: { h: 0.98, look: { color: 0xb3916a, kind: 'stone', wear: 0.2 }, out: 0.07 }, reveal: IN, soft: 0.05, chips: 6, cell: 0.08,
    bodies: [
      { w: 4.5, h: 3.4, d: 5, at: [-0.45, 0, -2.5], round: 0.2, batter: 0.16 },
      { w: 4.75, h: 2.2, d: 5.2, at: [-0.62, 3.25, -2.32], round: 0.2, batter: 0, yaw: -0.012 },
      { w: 4.3, h: 2.5, d: 4.9, at: [-0.36, 5.35, -2.42], round: 0.22, batter: 0, yaw: 0.025, parapet: [0.42, 0.3], worn: 1 },
      { w: 2.2, h: 1.75, d: 2.4, at: [0.72, 7.35, -3.2], round: 0.18, batter: 0.04 },
    ],
    holes: [
      { flat: archway(0.82, 0.72, 0, 0, 0.3), at: [-0.86, 0.2, 0], deep: 0.5, flare: 0.12 },
      { flat: archway(0.62, 0.6, 0, 0, 0.26), at: [0.36, 0.22, 0], deep: 0.5, flare: 0.12 },
      { flat: archway(0.45, 0.45, 0, 0, 0.2), at: [1.25, 0.28, 0], deep: 0.4, flare: 0.12 },
      { flat: rect(1.25, 1.1, 0, 0.55, 0.1), at: [-0.85, 1.72, 0], deep: 0.5, flare: 0.05 },
      { flat: rect(0.46, 0.62, 0, 0.31, 0.06), at: [0.95, 2.0, 0], deep: 0.3 },
      { flat: archway(0.86, 1.8), at: [-0.35, 3.42, 0.28], deep: 0.42 },
      { flat: rect(0.56, 0.72, 0, 0.36, 0.05), at: [1.02, 4.1, 0.28], deep: 0.3 },
      { flat: archway(0.76, 1.68, 0, 0, 0.2), at: [-1.42, 5.6, 0.03], deep: 0.4 },
      { flat: round(0.31, 0, 0.31), at: [0.75, 6.1, 0.03], deep: 0.3, flare: 0.15, frame: [0.08, 0.04] },
      { flat: archway(0.62, 1.2, 0, 0, 0.2), at: [0.45, 7.42, -2.0], deep: 0.22 },
      { flat: rect(0.6, 0.78, 0, 0.39, 0.06), at: [-2.99, 3.95, -1.5], yaw: -Math.PI / 2, deep: 0.3 },
      { flat: archway(0.5, 0.75, 0, 0, 0.2), at: [-2.5, 5.95, -2.5], yaw: -Math.PI / 2, deep: 0.3 },
    ],
    cut: [box(3.8, 0.95, 2.4, 0.12).at(-0.4, 0.02, -1.55), box(3.4, 1.85, 2.4, 0.15).at(-0.5, 1.3, -1.6)],
    scars: [{ at: [1.75, 5.5, 0.2], size: 1.0, tall: 0.7 }, { at: [-2.95, 3.5, 0.2], size: 1.0, tall: 0.9 }, { at: [1.7, 2.9, 0], size: 0.7, tall: 0.9 }, { at: [0.3, 7.7, 0], size: 0.8, tall: 0.4 }],
  }, [
    { in: fuse(0.1, reach(-0.85, 2.25, 0, 1.3, 0.98, 3), reach(0.95, 2.25, 0, 0.72, 0.8, 5)), look: { color: COATS.first, wear: 0.06 } },
    { in: fuse(0.1, reach(-0.55, 4.3, 0.2, 1.75, 0.98, 8), reach(1.0, 4.4, 0.2, 0.8, 0.82, 9), ellipsoid(1.0, 0.95, 0.98).at(-2.99, 4.35, -1.45).uneven(0.09, 0.3, 31, 3)), look: { color: COATS.second, wear: 0.08 } },
    { in: fuse(0.1, reach(-1.4, 6.4, 0, 1.05, 1.0, 12), reach(0.75, 6.4, 0, 0.72, 0.66, 14), ellipsoid(1.0, 0.8, 0.85).at(-2.5, 6.35, -2.45).uneven(0.09, 0.3, 33, 3)), look: { color: COATS.third, wear: 0.08 } },
  ], [{ in: fuse(0.08, reach(-0.86, 0.45, 0, 0.8, 0.5, 21), reach(0.36, 0.42, 0, 0.62, 0.44, 22)), look: { color: COATS.cellar, wear: 0.05 } }]);

  // --- The cellar: a warm lamp, jars, no daylight please.
  for (const [x, w, h] of [[-0.86, 0.82, 0.92], [0.36, 0.62, 0.82], [1.25, 0.45, 0.73]] as const) b.at([x, 0, 0.05], 0, () => archStones(b, w, h, w * 0.37, { tall: 0.13, deep: 0.16, out: 0.05, each: 0.2, look: { color: 0xc9a675, kind: 'stone' } }));
  b.lamp([-0.3, 0.75, -0.9], 3.6, 1.3);
  b.at([-0.3, 0.92, -1.0], 0, () => b.lathe([[0, -0.12], [0.05, -0.1], [0.05, -0.05], [0, 0]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true }));
  for (const [x, z, h] of [[-1.4, -0.75, 0.3], [-0.45, -1.1, 0.36], [0.75, -0.7, 0.3], [1.2, -0.8, 0.26]] as const) b.at([x, 0.05, z], x, () => jug(b, h, 0x8a6a52));
  b.at([-0.55, 0.2, -0.05], 0, () => towel(b, 0.2, 0.18, 0xc98a6a, HUE.linen));

  // --- First floor: the window from which one knows everything.
  timber(b, [-1.75, 2.9, 0.0], [0.05, 2.92, 0.02], 0.2, 0.17);
  b.at([-0.85, 1.72, 0], 0, () => {
    sill(b, 1.35, 0.5, { color: HUE.pale, kind: 'stone' });
    for (const s of [-1, 1]) b.at([s * 0.63, 0, 0.0], -s * (s < 0 ? 0.32 : 0.12), () => b.at([s * 0.33, 0.02, 0], 0, () => louvre(b, 0.62, 1.08, HUE.door)));
    b.at([0.42, 0, 0.14], 0, () => pot(b, 0.12, 0.19, HUE.tile, 'flower')); b.at([-0.42, 0, 0.15], 0, () => pot(b, 0.1, 0.15, 0x9c5a3a, 'herb'));
    b.at([-0.1, 0, 0.2], 0, () => towel(b, 0.4, 0.36, 0xe8d9b4, 0x3f8f83));
  });
  b.lamp([-0.6, 2.8, -1.0], 4, 1.1);
  b.at([-0.6, 1.3, -2.6], 0, () => { b.at([0, 0.7, 0], 0, () => crate(b, 1.5, 0.35, 0.35, () => { for (let k = 0; k < 4; k++) b.at([-0.5 + k * 0.33, 0.1, 0], k, () => jug(b, 0.28, [0x9a5a40, 0x56697f, 0xb98a52, 0x7d8a5a][k])); })); b.at([0.1, 1.35, 0], 0, () => b.slab(rectangle(0.7, 0.45, 0.03), 0.03, { color: 0x7d9a8a, kind: 'cloth', ghost: true })); });
  b.at([0.95, 2.0, -0.26], 0, () => sash(b, 0.44, 0.6, { frame: HUE.door, lit: 0.6, bars: [2, 2] })); b.at([0.95, 1.99, 0], 0, () => sill(b, 0.5, 0.32, { color: HUE.pale, kind: 'stone' }));

  // --- Second: a leek has long arms and a deep balcony.
  b.at([-0.62, 3.2, 0], 0, () => vigas(b, 4.2, 6, 0.42, 0.085, { color: HUE.dark, kind: 'wood' }));
  b.at([-0.35, 3.44, -0.12], 0, () => door(b, 0.8, 1.76, 0x7a5a3a, { ajar: 0.75, frame: 0x5d7f5c }));
  b.lamp([-0.35, 4.7, 0.5], 3.5, 0.7);
  b.at([-0.62, 3.42, 0.26], 0, () => balcony(b, 2.5, 0.92, 0.55, (long, h) => {
    // Boards cut by the same hand on different days.
    const n = Math.max(2, Math.round(long / 0.21));
    for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * long, w = 0.075, neck = 0.032; if (long > 1 && k === n - 4) continue; b.at([x, 0, 0], b.between(-0.05, 0.05), () => b.slab([[-w, 0], [w, 0], [w, h * 0.3], [neck, h * 0.42], [w * 0.85, h * 0.6], [neck, h * 0.78], [w, h * 0.88], [w, h], [-w, h], [-w, h * 0.88], [-neck, h * 0.78], [-w * 0.85, h * 0.6], [-neck, h * 0.42], [-w, h * 0.3]], 0.03, { ...WOOD, color: [0x5d7f5c, 0x688a62, 0x55745a][k % 3], wear: 0.35, bevel: 0.008, ghost: true })); }
  }, { color: 0x8a5c38 }));
  b.at([1.02, 4.1, 0.02], 0, () => sash(b, 0.54, 0.7, { frame: 0x5d7f5c, lit: 0.45 })); b.at([1.02, 4.09, 0.28], 0, () => { sill(b, 0.6, 0.34, { color: 0xb98a52, kind: 'wood' }); shutters(b, 0.58, 0.74, 0x6f8a5a, [0.5, 0.15]); b.at([0, 0, 0.12], 0, () => pot(b, 0.11, 0.17, HUE.tile, 'herb')); });
  // The brush on its stick: another arm, and the paint went farther.
  b.at([0.42, 3.42, 0.42], 0, () => { b.tube([[0, 0, 0.3], [0.1, 1.5, -0.08]], 0.014, 5, { ...WOOD, ghost: true }); b.at([0.1, 1.5, -0.08], 0, () => b.box(0.13, 0.12, 0.05, { color: COATS.second, kind: 'straw', bevel: 0.01, ghost: true })); });
  b.at([0.3, 3.44, 0.7], 0, () => b.lathe([[0.09, 0], [0.11, 0.2], [0.1, 0.2], [0.085, 0.15], [0, 0.15]], 14, { color: COATS.second, kind: 'metal', wear: 0.3, ghost: true }));

  // The side: the leek and the garlic have a window each, and the wall in between belongs to the weather.
  b.at([-2.72, 3.95, -1.5], -Math.PI / 2, () => { sash(b, 0.58, 0.76, { frame: 0x5d7f5c, lit: 0.6 }); b.at([0, -0.01, 0.27], 0, () => { sill(b, 0.64, 0.34, { color: 0xb98a52, kind: 'wood' }); shutters(b, 0.62, 0.8, 0x6f8a5a, [0.2, 0.7]); b.at([0.08, 0, 0.12], 0, () => pot(b, 0.12, 0.18, 0x9c5a3a, 'flower')); }); });
  b.at([-2.24, 5.95, -2.5], -Math.PI / 2, () => { sash(b, 0.48, 0.74, { frame: HUE.slate, lit: 0.55 }); b.at([0, -0.01, 0.26], 0, () => { sill(b, 0.54, 0.3, { color: HUE.pale, kind: 'stone' }); b.at([-0.05, 0, 0.1], 0, () => towel(b, 0.3, 0.44, 0xe9dcc0, HUE.tile)); }); });
  hung(b, [-3.06, 5.25, -0.35], [-3.06, 5.2, -3.3], 0.16, [[0.1, () => shirt(b, 0.36, 0xb5563c, HUE.linen)], [0.24, () => sock(b, 0.36, 0xe0b45c, HUE.tile)], [0.32, () => sock(b, 0.36, 0xe0b45c, HUE.tile)], [0.8, () => towel(b, 0.6, 0.5, 0xe9dcc0, HUE.door)]]);
  for (const z of [-0.35, -3.3]) timber(b, [-2.7, z > -1 ? 5.25 : 5.2, z], [-3.2, z > -1 ? 5.27 : 5.22, z], 0.08, 0.08);
  for (const [y, n] of [[3.18, 5], [5.42, 4]] as const) for (let k = 0; k < n; k++) b.at([y > 4 ? -2.4 : -2.75, y, -0.7 - k * 0.95 + b.between(-0.1, 0.1)], 0, () => timber(b, [0.2, 0, 0], [-b.between(0.42, 0.6), -0.02, 0], 0.13, 0.13, { color: HUE.dark, kind: 'wood', wear: 0.2 }));
  timber(b, [-2.62, 2.35, -2.2], [-3.05, 3.2, -2.2], 0.13, 0.15);

  // --- Third: a cage of iron with a belly, where one garlic fits.
  b.at([-1.42, 5.6, -0.3], 0, () => { b.slab(rectangle(0.74, 1.62, 0.02, 0, 0.81), 0.02, { color: HUE.glass, kind: 'glass', glow: 0.35, front: true, bevel: 0 }); for (const s of [-1, 1]) b.at([s * 0.37, 0, 0.03], -s * 1.2, () => b.at([-s * -0.18, 0, 0], 0, () => louvre(b, 0.36, 1.55, HUE.slate))); });
  b.at([-1.42, 5.6, 0.0], 0, () => cage(b));
  b.at([-0.42, 6.95, 0.04], 0, () => { timber(b, [0, 0, 0], [0, 0.02, 0.36], 0.05, 0.06, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.32], 0, () => lantern(b, 0.12, 0.8, 1, 5)); });
  b.at([0.75, 6.1, -0.25], 0, () => sash(b, 0.62, 0.62, { round: 1, lit: 0.55, frame: HUE.slate }));
  b.at([-0.36, 7.12, 0.03], 0, () => vigas(b, 3.6, 5, 0.34, 0.075));

  // --- The roof: whoever lives here turns with the sun.
  b.at([0, 7.44, 0], 0, () => {
    ([[-2.05, -0.62, 1.7, 0.4, -0.3, 0.27], [-1.42, -0.95, 2.35, 0.46, -0.45, 0.32], [-0.8, -0.6, 1.45, 0.35, 0.1, 0.25], [-0.25, -1.0, 1.95, 0.42, -0.35, 0.29], [-2.0, -1.65, 2.1, 0.36, -1.3, 0.26], [0.35, -0.62, 1.15, 0.28, 0.7, 0.2]] as const).forEach(([x, z, h, r, yaw, tub], k) => b.at([x, 0, z], 0, () => { pot(b, tub, tub * 1.35, [HUE.tile, 0x9c5a3a, 0x56697f][k % 3], 'none'); b.at([0, tub * 1.15, 0], 0, () => sunflower(b, h, r, yaw, 0.12)); }));
  });
  b.at([0.45, 7.42, -2.2], 0, () => door(b, 0.6, 1.18, HUE.door, { arch: 0.2, ajar: 0.4 }));
  b.at([0.72, 9.22, -2.05], 0, () => b.at([0, 0, 0], 0, () => tiles(b, 2.6, 0.95, 0.42, HUE.tile)));
  b.at([-0.5, 7.4, -3.9], 0, () => chimney(b, 1.9, 0.55, { color: 0xc9a187 }));
  b.at([1.5, 9.05, -3.6], 0, () => { b.tube([[0, -0.2, 0], [0, 0.75, 0]], 0.09, 10, { color: HUE.iron, kind: 'metal', wear: 0.4 }); b.at([0, 0.8, 0], 0, () => b.lathe([[0.17, 0], [0.18, 0.03], [0.02, 0.16], [0, 0.16]], 12, IRON)); });

  // --- The arm and the basket: what goes up is bread, what comes down is news.
  timber(b, [1.35, 8.42, -2.4], [1.35, 8.55, 1.15], 0.13, 0.16); timber(b, [1.35, 7.75, 0.02], [1.35, 8.42, 0.72], 0.09, 0.11); timber(b, [1.35, 7.4, -0.25], [1.35, 8.45, -0.2], 0.12, 0.13);
  b.at([1.35, 8.28, 1.0], Math.PI / 2, () => { const ring = Array.from({ length: 19 }, (_, k) => [Math.cos((k / 18) * 6.283) * 0.13, Math.sin((k / 18) * 6.283) * 0.13, 0] as P3); b.tube(ring, 0.028, 7, { color: HUE.hand, kind: 'metal', ghost: true }, false); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.3; b.tube([[0, 0, 0], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0]], 0.014, 5, { color: HUE.hand, kind: 'metal', ghost: true }); } b.tube([[0, 0, 0], [0, 0.16, 0]], 0.02, 5, IRON); });
  rope(b, [1.35, 8.28, 1.14], [1.35, 5.25, 1.14], 0, 0.013); rope(b, [1.35, 8.28, 0.86], [0.62, 3.98, 1.12], 0.03, 0.011);
  b.at([1.35, 4.78, 1.14], 0.4, () => { basket(b, 0.23, 0.22, () => { b.at([-0.06, 0.02, 0.02], 0.4, () => roundLoaf(b)); foliage(b, [{ at: [0.1, 0.06, -0.04], r: 0.09 }], { leaf: 0.07 }); }); for (const s of [-1, 1]) rope(b, [s * 0.22, 0.22, 0], [0, 0.48, 0], 0, 0.009); });

  landings(b);
  roots(b);
  const line: P3[] = [[0.78, 5.5, 0.35], [2.35, 5.65, 0.05]];
  hung(b, line[0], line[1], 0.1, [[0.2, () => sock(b, 0.4, 0xb5563c, HUE.linen)], [0.36, () => sock(b, 0.36, 0xb5563c, HUE.linen)], [0.72, () => shirt(b, 0.36, 0xe9dcc0, 0x56697f)]]);
  b.at([-0.62, 3.99, 1.16], 0, () => { b.at([0.35, 0.02, 0], 0, () => towel(b, 0.46, 0.62, 0xb8492f, HUE.chevron)); b.at([0.98, -0.02, -0.03], 0, () => pot(b, 0.13, 0.2, HUE.tile, 'flower')); });
  // Somebody cooks with a window open on this side.
  b.at([1.4, 3.0, 0.02], 0, () => { timber(b, [0, 0, 0], [0, 0.02, 0.38], 0.055, 0.065, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.34], 0, () => lantern(b, 0.16, 1.05, 1, 6)); });
}
/** Bars with a belly around a slab of stone. */
function cage(b: Builder): void {
  const w = 1.06, out = 0.55, h = 0.72;
  b.clay(box(w + 0.16, 0.12, out + 0.22, 0.05).at(0, -0.12, out / 2 - 0.05).uneven(0.008, 0.3, 4), { color: HUE.pale, kind: 'stone', wear: 0.1 }, { cell: 0.045, error: 0.006 });
  for (const x of [-0.36, 0.36]) b.clay(ellipsoid(0.09, 0.2, 0.22).at(x, -0.14, 0.05), { color: HUE.pale, kind: 'stone', wear: 0.1, ghost: true }, { cell: 0.04, error: 0.006 });
  const at = (t: number): [number, number, number, number] => { const long = w + out * 2, s = t * long; return s < out ? [-w / 2, s, -1, 0] : s < out + w ? [-w / 2 + s - out, out, 0, 1] : [w / 2, long - s, 1, 0]; };
  for (let k = 0; k <= 15; k++) { const [x, z, nx, nz] = at(0.02 + (k / 15) * 0.96); b.tube(curve([[x, 0, z], [x + nx * 0.13, h * 0.22, z + nz * 0.13], [x + nx * 0.07, h * 0.6, z + nz * 0.07], [x, h, z]], 7), 0.012, 5, IRON); }
  for (const y of [0.015, h]) b.tube([[-w / 2, y, 0], [-w / 2, y, out], [w / 2, y, out], [w / 2, y, 0]], y ? 0.024 : 0.018, 6, IRON);
  b.at([0.3, h, out], 0, () => towel(b, 0.3, 0.42, 0x8ea6b0, HUE.linen));
  b.at([-0.34, 0, out - 0.14], 0, () => pot(b, 0.12, 0.2, 0x9c5a3a, 'flower'));
}
/** The way up: posts, three landings, flights as steep as ladders. A leaf of copper by landing, each pours into the next. */
function landings(b: Builder): void {
  const x0 = 1.98, x1 = 3.25, back = -3.0, floors = [1.05, 3.35, 5.45];
  for (const x of [x0, x1]) for (const z of [0.12, back]) timber(b, [x, -0.5, z], [x + (x > 3 ? -0.05 : 0.02), 7.1, z], 0.15, 0.15);
  floors.forEach((y, k) => {
    const n = 11, wide = x1 - x0 + 0.24;
    for (let i = 0; i < n; i++) if (k === 0 || i < 4 || i > 8) b.at([(x0 + x1) / 2, y - 0.05, 0.16 - (i + 0.5) * ((0.3 - back) / n)], b.between(-0.012, 0.012), () => b.box(wide, 0.05, (0.3 - back) / n - 0.014, { color: [0x8a5c38, 0x7a5234, 0x93683f][i % 3], kind: 'wood', wear: 0.2, bevel: 0.012, soft: true, ghost: i > 0 }));
    for (const x of [x0, x1]) timber(b, [x, y - 0.12, 0.24], [x, y - 0.12, back - 0.1], 0.1, 0.13);
    timber(b, [x0 - 0.2, y - 0.14, 0.12], [x1 + 0.14, y - 0.14, 0.12], 0.11, 0.14);
    // Each storey has its own idea of a rail.
    if (k) {
      timber(b, [x0, y + 0.72, 0.14], [x1, y + 0.72, 0.14], 0.07, 0.07);
      if (k === 1) for (const s of [0, 1]) timber(b, [s ? x0 : x1, y + 0.05, 0.14], [s ? x1 : x0, y + 0.68, 0.14], 0.055, 0.06);
      else for (let i = 1; i < 6; i++) timber(b, [x0 + ((x1 - x0) * i) / 6, y, 0.14], [x0 + ((x1 - x0) * i) / 6 + b.between(-0.02, 0.02), y + 0.72, 0.14], 0.035, 0.035);
      timber(b, [x1, y + 0.72, 0.1], [x1, y + 0.72, back], 0.06, 0.07);
    }
  });
  for (const [low, high] of [[1.05, 3.35], [3.35, 5.45]] as const) {
    for (const x of [2.3, 2.95]) timber(b, [x, low, -2.7], [x, high, -0.95], 0.06, 0.17);
    for (let k = 1; k < 9; k++) b.at([2.625, low + ((high - low) * k) / 9, -2.7 + (1.75 * k) / 9], 0, () => b.box(0.64, 0.04, 0.19, { color: 0x93683f, kind: 'wood', wear: 0.15, bevel: 0.01, soft: true, ghost: true }));
  }
  // Boards over the last landing.
  b.at([(x0 + x1) / 2, 7.25, back + 0.1], 0, () => { for (let k = 0; k < 7; k++) b.at([((k + 0.5) / 7 - 0.5) * 1.66, 0.02 * (k % 2), 1.72], 0, () => b.box(0.25, 0.035, 3.7, { color: [0x9a7a5a, 0x8d7f72, 0xa5503f][k % 3], kind: k % 3 === 2 ? 'metal' : 'wood', wear: 0.3, bevel: 0.01, ghost: true }), 0.1); });
  // From the roof to the jar of the street, by the leaves.
  const leaves: [y: number, x: number, z: number, turn: number, long: number][] = [[6.75, 3.2, 0.14, -1.1, 1.05], [4.75, 2.02, 0.14, 0.95, 1.2], [2.6, 3.24, 0.2, -1.18, 1.25]];
  leaves.forEach(([y, x, z, turn, long], k) => {
    b.tube([[x, y - 0.3, z], [x, y - 0.12, z + 0.12], [x + Math.sin(turn) * 0.2, y - 0.03, z + 0.2]], 0.032, 7, IRON);
    b.at([x, y, z + 0.05], turn, () => copperLeaf(b, long, long * 0.8, 0.2), 0.12);
    const [tx, tz] = [x + Math.sin(turn) * long * 0.96, z + 0.05 + Math.cos(turn) * long * 0.96], under = k < 2 ? leaves[k + 1][0] - 0.18 : 1.02;
    trickle(b, [tx, y - 0.24, tz], y - 0.24 - under, 0.017);
  });
}
/** What the sunflowers drink by. */
function roots(b: Builder): void {
  const skin: Look = { color: 0xd9bf92, kind: 'straw', wear: 0.05, ghost: true }, path: P3[] = [[-2.0, 7.62, -0.6], [-2.35, 7.86, -0.12], [-2.5, 7.55, 0.16], [-2.42, 6.6, 0.14], [-2.56, 5.6, 0.2], [-2.72, 5.2, 0.42], [-2.6, 4.2, 0.4], [-2.72, 3.4, 0.42], [-2.5, 3.0, 0.16], [-2.42, 2.2, 0.16], [-2.55, 1.4, 0.2], [-2.62, 1.02, 0.55], [-2.62, 0.7, 0.62]];
  for (let k = 0; k < 4; k++) { const line = curve(path, 70).map(([x, y, z], i) => { const a = i * 0.26 + k * 1.57, r = 0.05 * (0.8 + 0.4 * Math.sin(i * 0.3)); return [x + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.7] as P3; }); b.tube(line, (t) => [0.04, 0.034, 0.028, 0.022][k] * (1.15 - 0.4 * t), 6, { ...skin, color: [0xd9bf92, 0xc9a878, 0xe2cda4, 0xbf9a68][k] }); }
  // Hairs in the damp corners, a staple where it would swing.
  for (const [x, y, z] of [[-2.5, 3.0, 0.2], [-2.56, 5.5, 0.24], [-2.5, 7.4, 0.2], [-2.42, 2.0, 0.2]] as const) { for (let k = 0; k < 4; k++) b.tube([[x, y, z], [x + b.between(-0.16, 0.2), y - 0.14, z + 0.02], [x + b.between(-0.3, 0.34), y - b.between(0.25, 0.45), z]], (t) => 0.011 * (1 - 0.7 * t), 4, { ...skin, fine: true }); b.tube([[x - 0.12, y + 0.12, z - 0.12], [x - 0.11, y + 0.12, z + 0.06], [x + 0.11, y + 0.12, z + 0.06], [x + 0.12, y + 0.12, z - 0.12]], 0.018, 5, IRON); }
  hung(b, [-2.5, 4.62, 0.5], [-1.82, 4.08, 1.14], 0.04, [[0.3, () => sock(b, 0.32, 0x56697f, HUE.linen)], [0.68, () => sock(b, 0.34, 0x56697f, HUE.linen)]]);
}
/** What stands in the street, upright. */
function street(b: Builder): void {
  b.at([-2.72, 0, 0.62], 0, () => bigJar(b, 0.42, 0.92));
  // The gutter that brings the water of the leaves to them, along the foot of the wall.
  const wood: Look = { ...WOOD, color: 0x8d6a48 };
  b.at([0.3, 1.05, 0.72], 0, () => { b.at([0, 0, 0], 0, () => b.sheet((u, v) => { const a = Math.PI * (1 + u); return [(v - 0.5) * 5.0, Math.sin(a) * 0.085, -Math.cos(a) * 0.1]; }, 6, 8, 0.022, wood), 0, 0.012); b.at([0, -0.035, 0], 0, () => b.slabFlat(4.9, 0.12, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true }), 0, 0.012); });
  for (const x of [-1.7, 0.2, 1.55]) timber(b, [x, 0.92, -0.05], [x, 0.94, 0.86], 0.07, 0.08);
  trickle(b, [-2.22, 0.99, 0.72], 0.2, 0.024);
  // It leans: somebody has seen to it, long ago, for a week.
  timber(b, [-3.35, -0.1, 0.35], [-2.9, 3.1, 0.12], 0.17, 0.19, { color: 0x6a4630, kind: 'wood', wear: 0.2 });
  b.at([2.62, 0, 1.62], 0, () => stairs(b, 6, 1.1, { rise: 0.175, go: 0.27, wall: 0, tread: { color: 0xc9a675, kind: 'stone' }, look: { color: 0xb3916a, kind: 'stone' } }));
  b.at([1.72, 0, 0.75], 0.4, () => crate(b, 0.5, 0.4, 0.3, () => foliage(b, [{ at: [0, 0.06, 0], r: 0.19 }], { low: 0x8a6a2e, high: 0xc98a3a, leaf: 0.11, thick: 1.6 })));
  b.at([-1.75, 0, 0.42], 0, () => pot(b, 0.2, 0.32, HUE.tile, 'agave'));
  climber(b, [[3.38, 0.1, 0.3], [3.36, 1.5, 0.25], [3.3, 2.9, 0.22], [3.2, 4.2, 0.2]], { r: 0.24, hang: 0.4, flower: 0.3 });
}
