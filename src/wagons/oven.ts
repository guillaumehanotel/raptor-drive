import { voussoirs } from '../architecture/clay/masonry';
import { archway, box, capsule, carve, ellipsoid, fuse, meet, outline, prism, type Flat } from '../architecture/clay/sdf';
import * as THREE from 'three';
import { curve, type Builder, type P3, type Tone } from '../architecture/mesh';
import { HUE, plaque, roundLoaf, timber } from '../quarter/fittings';
import { log, rope } from '../quarter/parts-a';
import { axles, bar, BRASS, cloth, dented, headlamp, hit, IRON, lerp, metal, TAU, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('oven');
/** m: the hearth, and the middle of the vault over it. */
const HEARTH = 0.84, MID = 0.5;

/** The loaf of the sign of the bakery, in a square of 1. */
const CRUST = outline(curve([[-0.56, -0.15, 0], [-0.6, -0.03, 0], [-0.5, 0.13, 0], [-0.25, 0.25, 0], [0.05, 0.28, 0], [0.32, 0.23, 0], [0.54, 0.09, 0], [0.6, -0.05, 0], [0.53, -0.16, 0], [0, -0.2, 0], [-0.56, -0.15, 0]], 26).slice(0, -1).map(([x, y]) => [x, y]));
const LOAF: Flat[] = [{ box: CRUST.box, d: (x, y) => { let cut = 1; for (const c of [-0.26, 0.0, 0.26]) cut = Math.min(cut, Math.max(Math.abs(x - c - (y - 0.04) * 0.6) - 0.035, Math.abs(y - 0.04) - 0.1)); return Math.max(CRUST.d(x, y), -cut); } }];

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
  // Smoked above its mouth, warmed to brown at its foot, mended with red clay where hands lean: no line between them.
  const lime = new THREE.Color(0xe6b478), soot = new THREE.Color(0x4a3630), foot = new THREE.Color(0xb9764a), mend = new THREE.Color(0xc27248), own = new THREE.Color();
  const near = (x: number, y: number, z: number, at: P3, r: number) => Math.max(0, 1 - Math.hypot(x - at[0], (y - at[1]) * 0.8, z - at[2]) / r);
  const paint: Tone = (x, y, z) => ({ color: own.copy(lime).lerp(foot, 0.5 * Math.max(0, 1 - (y - HEARTH) / 0.35)).lerp(mend, 0.75 * Math.min(1, 2 * near(x, y, z, [0.62, HEARTH + 0.34, MID - 0.2], 0.4))).lerp(soot, 0.9 * Math.min(1, 1.5 * near(x, y, z, [0.04, HEARTH + 0.55, MID + front], 0.42))).getHex(), wear: 0.1 });
  b.clay(carve(0.015, dented(dome, 0.016, 0.34, 5), inside), { color: 0xe6b478, wear: 0.1, ghost: true }, {
    cell: 0.05, error: 0.006, care: 0.7,
    // The bricks of the back are red with heat: that is what lights its mouth, more than the flames.
    zones: [{ in: meet(0, inside.grow(0.02), box(4, 4, 1.1).at(0, 0, MID - 0.25)), look: { color: 0x7a1c08, kind: 'lamp', glow: 0.13 } }, { in: inside.grow(0.02), look: { color: 0x8a4a30, kind: 'brick', wear: 0.2 } }, { in: box(9, 9, 9).at(0, -4, 0), look: paint }],
  });
  // The belt of the old round, chevrons on red: one knows from the end of the street whose oven it is.
  const belt = (v: number, u: number, out: number): P3 => { const a = lerp(0.19, 1.81, u) * Math.PI, y = HEARTH + 0.1 + v * 0.17, p = hit(dome, [Math.sin(a) * 2, y, MID + Math.cos(a) * 2], [-Math.sin(a), 0, -Math.cos(a)]); return [p[0] + Math.sin(a) * out, y, p[2] + Math.cos(a) * out]; }, waves = 13;
  b.sheet((u, v) => belt(v, u, 0.02), b.far ? 32 : 40, 1, 0.012, { color: HUE.red, kind: 'plain', wear: 0.2, ghost: true });
  b.sheet((u, v) => belt(0.2 + 0.32 * (1 - Math.abs(((u * waves) % 1) * 2 - 1)) + 0.26 * v, 0.012 + 0.976 * u, 0.034), waves * (b.far ? 4 : 2), 1, 0.004, { color: HUE.chevron, kind: 'plain', wear: 0.2, ghost: true, front: true });
  b.at([0, HEARTH + 0.02, MID + front], 0, () => voussoirs(b, 0.5, 0.17, { rise: 0.21, tall: 0.12, deep: 0.1, out: 0.05, count: 9, look: { color: 0xa65a3a, kind: 'terracotta', ghost: true }, jambs: 0.15 }));
  // The fire: it always burns.
  b.at([0, HEARTH + 0.03, MID - 0.06], 0, () => { b.clay(ellipsoid(0.36, 0.1, 0.3).uneven(0.035, 0.1, 2, 2), { color: 0xd8380c, kind: 'lamp', glow: 0.27, ghost: true }, { cell: 0.05, error: 0.012 }); for (const s of [-1, 1]) log(b, [s * 0.24, 0.1, 0.1], [-s * 0.1, 0.13, -0.18], 0.045, 0.04, wood(0x3a2a24, 0.3)); });
  b.at([0, HEARTH + 0.24, MID - 0.44], 0, () => b.slab([[-0.38, -0.22], [0.38, -0.22], [0.3, 0.12], [0, 0.2], [-0.3, 0.12]], 0.01, { color: 0xc83208, kind: 'lamp', glow: 0.22, front: true, ghost: true }));
  for (const [x, z, h] of [[-0.2, -0.1, 0.24], [0.0, 0.0, 0.36], [0.19, -0.12, 0.2], [0.1, 0.1, 0.15], [-0.11, 0.1, 0.18]]) b.at([x, HEARTH + 0.09, MID + z], 0, () => b.lathe([[0, 0], [0.06, 0.03], [0.05, h * 0.45], [0.018, h * 0.8], [0, h]], 7, { color: 0xff7a1c, kind: 'lamp', glow: 0.85, ghost: true }), 0.12);
  // The flue leans back, as smoke does when one rides; its hat came from another roof.
  const top: P3 = [0, HEARTH + 1.02, MID - 0.43], lean = -0.33;
  b.at(top, 0, () => {
    b.lathe([[0.185, -0.07], [0.215, -0.05], [0.215, 0.05], [0.18, 0.07], [0.155, 0.46], [0.2, 0.52], [0.2, 0.6], [0.14, 0.6], [0.12, 0.45], [0, 0.4]], 18, { color: HUE.tile, kind: 'terracotta', wear: 0.2, ghost: true });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; b.tube([[Math.sin(a) * 0.17, 0.56, Math.cos(a) * 0.17], [Math.sin(a) * 0.17, 0.76, Math.cos(a) * 0.17]], 0.013, 5, IRON); }
    b.at([0.012, 0.74, 0], 0, () => b.lathe([[0.31, -0.02], [0.32, 0], [0.17, 0.09], [0.06, 0.18], [0.05, 0.24], [0, 0.26]], 16, { color: 0x74bfa8, kind: 'copper', wear: 0.35, ghost: true }), 0.06, 0.07);
  }, lean);
  // Its sign rides behind the flue, over the head of the baker.
  b.at([0, 2.42, -0.08], Math.PI, () => { b.tube([[0, -0.1, -0.03], [0, 0, 0.12], [0, 0.02, 0.92]], 0.02, 6, IRON); b.tube([[0, -0.34, 0.02], [0, 0.0, 0.42]], 0.013, 5, IRON); for (const z of [0.42, 0.78]) b.tube([[0, 0.02, z], [0, -0.12, z]], 0.01, 5, { ...IRON, fine: true }); b.at([0, -0.07, 0.6], 0, () => plaque(b, 0.56, 0.36, HUE.red, LOAF, HUE.ivory)); });
  // Its tongue: the board where the loaf waits for its owner.
  b.at([0, HEARTH + 0.01, MID + front + 0.22], 0, () => {
    b.box(0.92, 0.05, 0.42, { ...wood(0xa5733f, 0.3), bevel: 0.015, soft: true });
    for (const [x, z, size] of [[-0.31, 0.02, 0.78], [0.31, -0.03, 0.88]] as const) b.at([x, 0.05, z], b.random() * 6, () => roundLoaf(b), 0, 0, size);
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
