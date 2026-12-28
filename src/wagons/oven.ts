import { voussoirs } from '../architecture/clay/masonry';
import { archway, box, capsule, carve, ellipsoid, fuse, meet, prism } from '../architecture/clay/sdf';
import { curve, type Builder, type P3 } from '../architecture/mesh';
import { HUE, roundLoaf, timber } from '../quarter/fittings';
import { log, rope } from '../quarter/parts-a';
import { axles, bar, BRASS, cloth, dented, headlamp, IRON, metal, TAU, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('oven');
/** m: the hearth, and the middle of the vault over it. */
const HEARTH = 0.84, MID = 0.5;

/** An oven that goes to those who cannot come to it. It has no lamp: at five in the morning, its mouth lights the road. */
export function oven(b: Builder, rolling = false): void {
  hearth(b); vault(b); saddle(b); load(b);
  bar(b, [0, 0.25, 0.55], 1.4, 1.35, 1.75); bar(b, [0, 0.25, -0.95], 0.5, 0.95, 1.35);
  if (!rolling) axles(b, AXLES);
}

function hearth(b: Builder): void {
  // A frame of oak, a bed of stone in an iron hoop: all the weight is there, between the two wheels.
  for (const s of [-1, 1]) timber(b, [s * 0.5, HEARTH - 0.17, -0.22], [s * 0.5, HEARTH - 0.17, 1.3], 0.11, 0.14, wood(HUE.wood, 0.25));
  for (const z of [-0.16, 1.12]) timber(b, [-0.58, HEARTH - 0.18, z], [0.58, HEARTH - 0.18, z], 0.1, 0.12, wood(HUE.wood, 0.25));
  b.at([0, HEARTH - 0.1, MID], 0, () => b.lathe([[0, 0], [0.7, 0], [0.73, 0.02], [0.73, 0.1], [0, 0.1]], 28, { color: 0xb88a62, kind: 'stone', wear: 0.2, ghost: true }));
  b.at([0, HEARTH - 0.09, MID], 0, () => b.lathe([[0.735, 0], [0.75, 0.01], [0.75, 0.06], [0.735, 0.07]], 28, IRON));
  const { x, r, z } = AXLES[0];
  b.tube([[-x, r, z], [x, r, z]], 0.035, 8, IRON);
  for (const s of [-1, 1]) for (const dz of [-0.3, 0.3]) b.tube([[s * 0.5, r + 0.02, z], [s * 0.5, HEARTH - 0.22, z + dz]], 0.026, 6, IRON);
  // Tomorrow’s fire, under today’s.
  for (let k = 0; k < 7; k++) { const row = k < 4 ? 0 : 1, at = (row ? k - 5 : k - 1.5) * 0.13; log(b, [-0.36 + b.between(-0.05, 0.05), 0.5 + row * 0.1, 0.06 + at * 0.9], [0.36 + b.between(-0.06, 0.06), 0.5 + row * 0.1, 0.06 + at * 0.9], 0.055, 0.05, wood(0x8a6040, 0.2)); }
  for (const s of [-1, 1]) b.tube([[s * 0.3, HEARTH - 0.2, -0.2], [s * 0.3, 0.42, -0.18], [s * 0.3, 0.42, 0.3], [s * 0.3, HEARTH - 0.2, 0.34]], 0.014, 5, IRON);
}

function vault(b: Builder): void {
  const front = 0.72, dome = meet(0.02, fuse(0.12, ellipsoid(0.7, 0.68, 0.68).at(0, HEARTH + 0.02, MID), capsule([0, HEARTH + 0.36, MID - 0.2], [0, HEARTH + 1.0, MID - 0.42], 0.27, 0.17), prism(archway(0.76, 0.55, 0, HEARTH - 0.02, 0.3), 0.3, front + MID, 0.05)), box(4, 4, 4).at(0, HEARTH, 0));
  const inside = fuse(0.05, prism(archway(0.46, 0.37, 0, HEARTH + 0.02, 0.2), 0, 3), ellipsoid(0.52, 0.42, 0.5).at(0, HEARTH + 0.03, MID));
  b.clay(carve(0.015, dented(dome, 0.016, 0.34, 5), inside), { color: 0xe0a663, wear: 0.16, ghost: true }, {
    cell: 0.05, error: 0.007, care: 0.7,
    // Soot over its mouth, red clay where hands have mended it, and brick inside.
    zones: [{ in: inside.grow(0.02), look: { color: 0x8a4a30, kind: 'brick', wear: 0.2 } }, { in: ellipsoid(0.24, 0.17, 0.2).at(0.03, HEARTH + 0.62, MID + front - 0.05).uneven(0.05, 0.1, 4, 2), look: { color: 0x5e4236, wear: 0.1 } }, { in: ellipsoid(0.24, 0.14, 0.3).at(0.62, HEARTH + 0.26, MID - 0.2).uneven(0.05, 0.12, 9, 2), look: { color: 0xb5603f, wear: 0.05 } }],
  });
  b.at([0, HEARTH + 0.02, MID + front], 0, () => voussoirs(b, 0.47, 0.17, { rise: 0.2, tall: 0.11, deep: 0.08, out: 0.03, count: 9, look: { color: HUE.foot, kind: 'terracotta', ghost: true }, jambs: 0.15 }));
  // The fire: it always burns.
  b.at([0, HEARTH + 0.03, MID - 0.06], 0, () => { b.clay(ellipsoid(0.36, 0.1, 0.3).uneven(0.035, 0.1, 2, 2), { color: 0xff8a2c, kind: 'lamp', glow: 1, ghost: true }, { cell: 0.05, error: 0.012 }); for (const s of [-1, 1]) log(b, [s * 0.24, 0.1, 0.1], [-s * 0.1, 0.13, -0.18], 0.045, 0.04, wood(0x3a2a24, 0.3)); });
  b.at([0, HEARTH + 0.24, MID - 0.44], 0, () => b.slab([[-0.38, -0.22], [0.38, -0.22], [0.3, 0.12], [0, 0.2], [-0.3, 0.12]], 0.01, { color: 0xff9c40, kind: 'lamp', glow: 0.8, front: true, ghost: true }));
  // The flue leans back, as smoke does when one rides; its hat came from another roof.
  const top: P3 = [0, HEARTH + 1.02, MID - 0.43], lean = -0.33;
  b.at(top, 0, () => {
    b.lathe([[0.185, -0.07], [0.215, -0.05], [0.215, 0.05], [0.18, 0.07], [0.155, 0.46], [0.2, 0.52], [0.2, 0.6], [0.14, 0.6], [0.12, 0.45], [0, 0.4]], 18, { color: HUE.tile, kind: 'terracotta', wear: 0.2, ghost: true });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; b.tube([[Math.sin(a) * 0.17, 0.56, Math.cos(a) * 0.17], [Math.sin(a) * 0.17, 0.76, Math.cos(a) * 0.17]], 0.013, 5, IRON); }
    b.at([0.012, 0.74, 0], 0, () => b.lathe([[0.31, -0.02], [0.32, 0], [0.17, 0.09], [0.06, 0.18], [0.05, 0.24], [0, 0.26]], 16, { color: 0x74bfa8, kind: 'copper', wear: 0.35, ghost: true }), 0.06, 0.07);
  }, lean);
  // Its tongue: the board where the loaf waits for its owner.
  b.at([0, HEARTH + 0.01, MID + front + 0.22], 0, () => {
    b.box(0.92, 0.05, 0.42, { ...wood(0xa5733f, 0.3), bevel: 0.015, soft: true });
    for (const [x, z, y] of [[-0.24, 0.02, 0.05], [0.2, 0.0, 0.05]] as const) b.at([x, y, z], b.random() * 6, () => roundLoaf(b), 0, 0, 0.92);
  });
  for (const s of [-1, 1]) b.tube([[s * 0.36, HEARTH, MID + front + 0.36], [s * 0.42, HEARTH - 0.24, MID + front + 0.05]], 0.018, 5, IRON);
}

function saddle(b: Builder): void {
  const tube = metal(0x3f8f83, 0.35), back = AXLES[1];
  // One long bent pipe, from the hearth to the hind wheel.
  b.tube(curve([[0, HEARTH - 0.16, -0.12], [0, 0.56, -0.36], [0, 0.5, -0.62], [0, 0.66, -0.8]], 14), 0.04, 9, tube);
  b.tube([[0, 0.5, -0.6], [0, 1.02, -0.76]], 0.03, 8, tube);
  for (const s of [-1, 1]) { b.tube([[s * 0.03, 0.62, -0.72], [s * 0.1, 0.66, -0.9], [s * 0.1, back.r, back.z]], 0.024, 7, tube); b.tube([[s * 0.03, 0.46, -0.6], [s * 0.1, back.r, back.z]], 0.02, 7, tube); }
  b.at([0, 1.03, -0.78], 0, () => b.clay(fuse(0.05, ellipsoid(0.15, 0.06, 0.13).at(0, 0.03, -0.06), ellipsoid(0.06, 0.05, 0.17).at(0, 0.03, 0.1)).uneven(0.004, 0.1, 2), { color: 0x7a4530, kind: 'cloth', wear: 0.2, ghost: true }, { cell: 0.03, error: 0.004 }));
  // Two arms around the warm vault: one steers with the whole oven.
  for (const s of [-1, 1]) { b.tube(curve([[s * 0.54, HEARTH - 0.1, 0.0], [s * 0.62, 1.08, -0.16], [s * 0.5, 1.26, -0.42], [s * 0.33, 1.25, -0.52]], 12), 0.024, 8, tube); b.tube([[s * 0.46, 1.26, -0.45], [s * 0.27, 1.24, -0.55]], 0.034, 8, wood(0x7a4c2e, 0.1)); }
  b.at([0.55, 1.2, -0.3], 0, () => b.lathe([[0.05, 0], [0.055, 0.02], [0.03, 0.05], [0, 0.055]], 12, BRASS));
  // Pedals, a chain, a guard cut in a tin.
  b.at([0, 0.44, -0.42], 0, () => { for (const s of [-1, 1]) { b.tube([[s * 0.09, 0, 0], [s * 0.1, s * 0.15, s * 0.05]], 0.014, 6, IRON); b.at([s * 0.16, s * 0.15 - 0.012, s * 0.05], 0, () => b.box(0.12, 0.026, 0.09, wood(0x7a4c2e))); } b.tube([[-0.1, 0, 0], [0.1, 0, 0]], 0.022, 7, IRON); });
  b.at([0.06, 0.44, -0.42], 0, () => b.lathe([[0.02, -0.006], [0.1, -0.006], [0.1, 0.006], [0.02, 0.006]], 16, BRASS), 0, -Math.PI / 2);
  for (const y of [0.09, -0.09]) b.tube([[0.06, 0.44 + y, -0.42], [0.06, back.r + y * 0.5, back.z]], 0.009, 4, IRON);
  b.at([0, back.r, back.z], 0, () => b.sheet((u, v) => { const a = (0.12 + v * 0.72) * Math.PI, s = u * 2 - 1; return [s * 0.08, Math.sin(a) * 0.49, Math.cos(a) * 0.49]; }, 3, 10, 0.014, metal(0xa5503f, 0.35)));
  b.at([0, 0.78, -1.66], Math.PI, () => headlamp(b, 0.045, 0xd8452e));
}

function load(b: Builder): void {
  // The round, standing in its basket: the last ones on the list are the smallest.
  const seat: P3 = [0, 0.96, -1.24];
  for (const s of [-1, 1]) { b.tube([[s * 0.1, 0.42, -1.2], [s * 0.2, 0.94, -1.38]], 0.016, 6, IRON); b.tube([[s * 0.05, 0.92, -0.8], [s * 0.2, 0.94, -1.0], [s * 0.2, 0.94, -1.46]], 0.016, 6, IRON); }
  b.at(seat, 0, () => {
    for (let k = 0; k < (b.far ? 3 : 7); k++) { const t = k / 6, r = 0.21 + 0.07 * t; b.tube(Array.from({ length: 15 }, (_, n) => { const a = (n / 14) * TAU; return [Math.cos(a) * r, 0.02 + t * 0.32, Math.sin(a) * r] as P3; }), k === 6 ? 0.026 : 0.028, b.far ? 4 : 5, { color: k % 2 ? 0xb08048 : 0xc49358, kind: 'straw', ghost: true }, false); }
    b.lathe([[0.2, 0], [0.265, 0.33], [0, 0.26]], 14, { color: 0x7a5230, kind: 'straw', ghost: true });
    for (let k = 0; k < (b.far ? 5 : 11); k++) { const a = k * 2.4, d = 0.17 * Math.sqrt((k + 0.5) / 11); b.at([Math.sin(a) * d, 0.42 + b.between(-0.05, 0.08), Math.cos(a) * d], a, () => b.at([0, 0, 0], 0, () => stick(b), 0, Math.PI / 2, k > 8 ? 0.8 : 1.1), b.between(0.06, 0.26)); }
    b.at([0.02, 0.36, 0.285], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.34, -v * 0.3 - 0.03 * Math.sin(u * Math.PI), 0.012 * Math.sin(u * 14 + v * 3)], 8, 4, 0.012, cloth(HUE.red, 0.1), undefined, (_, v) => (v > 0.25 && v < 0.4 ? HUE.ivory : HUE.red)));
  });
  // The peel is longer than the wagon: it is tied along it, and goes first through every door.
  const from: P3 = [-0.68, 0.98, 1.25], to: P3 = [-0.44, 1.62, -1.5];
  b.tube([from, to], 0.021, 7, wood(0xb98a52, 0.2));
  b.at(to, Math.atan2(to[0] - from[0], to[2] - from[2]), () => b.at([0, 0, 0.24], 0, () => b.slab([[-0.17, -0.27], [-0.17, 0.12], [-0.1, 0.25], [0.1, 0.25], [0.17, 0.12], [0.17, -0.27], [0.05, -0.34], [-0.05, -0.34]], 0.02, wood(0xc49a62, 0.25)), Math.PI / 2), -Math.atan2(to[1] - from[1], Math.hypot(to[0] - from[0], to[2] - from[2])));
  rope(b, [-0.66, 1.03, 1.05], [-0.56, HEARTH - 0.1, 1.05], 0, 0.012);
}
/** A stick of bread along x, with its three cuts. */
function stick(b: Builder): void {
  b.stamp('wagon baguette', (own) => {
    own.at([-0.27, 0, 0], 0, () => own.lathe([[0, 0], [0.03, 0.02], [0.05, 0.09], [0.054, 0.27], [0.05, 0.45], [0.03, 0.52], [0, 0.54]], 8, { color: 0xc98a3c, kind: 'plain', wear: 0.15, ghost: true }, TAU, (_, t) => 0.86 + 0.22 * Math.sin(t * Math.PI)), 0, -Math.PI / 2);
    for (const x of [-0.14, 0.02, 0.17]) own.at([x, 0.036, 0.024], 0.5, () => own.box(0.11, 0.02, 0.022, { color: 0xf0d6a0, kind: 'plain', ghost: true, fine: true }));
  });
}
