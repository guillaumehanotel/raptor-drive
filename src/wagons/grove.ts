import { capsule, ellipsoid, fuse, type Shape } from '../architecture/clay/sdf';
import { tinted } from '../architecture/clay/masonry';
import { curve, type Builder, type P3 } from '../architecture/mesh';
import { HUE, lantern, timber } from '../quarter/fittings';
import { log, rope } from '../quarter/parts-a';
import { cushion, hat } from '../quarter/parts-b';
import { crown, GREENS } from '../quarter/trees';
import { axles, bar, beam, BRASS, cloth, fan, hit, IRON, lerp, TAU, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('grove');
const LINEN = 0xece0c6, BARK = 0x8a6448;
/** The boat of earth: half its length and width at the edge, where it stands. */
const LONG = 1.62, WIDE = 0.74, LOW = 1.0, EDGE = 1.62, MID = 0.1;
const ring = (a: number, t: number): P3 => { const swell = lerp(0.8, 1, Math.sin(t * Math.PI * 0.5) ** 0.7), q = 0.72; return [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** q * WIDE * swell, lerp(LOW, EDGE + 0.12 * Math.abs(Math.cos(a)) ** 3, t), MID + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** q * LONG * swell]; };

/** Here nobody is buried: one is planted. The old one leaves with its earth, its hat and its shawl, at walking pace, and the family sits behind and looks at the road already done. */
export function grove(b: Builder, rolling = false): void {
  tub(b); elder(b); frame(b);
  bar(b, [0, 0.3, 0], 2.05, 1.5, 3.7);
  if (!rolling) axles(b, AXLES);
}

function tub(b: Builder): void {
  const staves = b.far ? 20 : 32;
  for (let k = 0; k < staves; k++) { const a0 = (k / staves) * TAU, a1 = ((k + 0.94) / staves) * TAU; b.sheet((u, v) => ring(lerp(a0, a1, u), v), 1, b.far ? 2 : 4, 0.045, wood(k === 6 ? 0xc49a62 : tinted(b, 0x9d6a42, 0.12), 0.3)); }
  for (const t of [0.14, 0.86]) b.tube(Array.from({ length: (b.far ? 25 : 41) }, (_, k) => { const p = ring((k / (b.far ? 24 : 40)) * TAU, t), out = 1.03; return [p[0] * out, p[1], MID + (p[2] - MID) * (1 + 0.03 * 0.5)] as P3; }), 0.022, b.far ? 3 : 5, IRON, false);
  b.tube(Array.from({ length: (b.far ? 25 : 41) }, (_, k) => { const p = ring((k / (b.far ? 24 : 40)) * TAU, 1); return [p[0], p[1] + 0.01, p[2]] as P3; }), 0.045, 6, wood(0x7a4c2e, 0.2), false);
  b.at([0, LOW, MID], 0, () => b.box(WIDE * 1.5, 0.06, LONG * 1.56, wood(0x7a4c2e, 0.3)));
  // Its own earth, brought with it.
  b.clay(ellipsoid(WIDE * 0.95, 0.24, LONG * 0.95).at(0, EDGE - 0.06, MID).uneven(0.035, 0.3, 6, 2), { color: 0x7a5238, kind: 'sand', wear: 0.2, ghost: true }, { cell: 0.09, error: 0.012 });
  // White linen all around, pinned up by hand, with the fan the family has always had.
  const folds = 13;
  b.sheet((u, v) => { const a = -u * TAU, p = ring(a, 0.94), drop = 0.1 + 0.2 * Math.abs(Math.sin(u * folds * Math.PI)) ** 0.8, out = 1.07 + 0.02 * Math.sin(u * folds * 4 * Math.PI) * v; return [p[0] * out, p[1] - v * drop, MID + (p[2] - MID) * (1 + (out - 1) * 0.5)]; }, b.far ? 39 : 91, b.far ? 1 : 2, 0.012, cloth(LINEN, 0.08));
  for (let k = 0; k < folds; k += 2) { const p = ring(-(k / folds) * TAU, 0.93); b.at([p[0] * 1.095, p[1], MID + (p[2] - MID) * 1.055], -(k / folds) * TAU, () => { for (let n = 0; n < 5; n++) { const q = (n / 5) * TAU; b.at([Math.cos(q) * 0.034, Math.sin(q) * 0.034, 0.012], 0, () => b.lathe([[0.03, 0], [0.024, 0.014], [0, 0.018]], 6, { color: k % 3 ? 0xd9a441 : 0xb5603f, kind: 'plain', ghost: true, fine: true }), Math.PI / 2); } b.at([0, 0, 0.018], 0, () => b.lathe([[0.022, 0], [0, 0.02]], 6, { color: 0x7a4c2e, kind: 'plain', ghost: true, fine: true }), Math.PI / 2); }); }
  for (const s of [-1, 1]) fan(b, 0.27, HUE.chevron, (x, y) => { const a = s * Math.PI / 2 - s * (x / 1.4) * (s > 0 ? 1 : 1), p = ring(a, Math.min(1, Math.max(0, 0.02 + y / 0.62))); return [p[0] + s * 0.055, p[1], p[2]]; });
  // Neighbours leave a flower as it goes by.
  for (let k = 0; k < (b.far ? 0 : 20); k++) { const a = k * 2.4, d = 0.55 + 0.35 * b.random(), x = Math.sin(a) * WIDE * d, z = MID + Math.cos(a) * LONG * d; for (let n = 0; n < 3; n++) b.blade([x, EDGE + 0.1, z], a + n * 2.1, 0.8, b.between(0.12, 0.24), 0.05, 0.6, HUE.leaf, HUE.young, 2); if (k % 2) b.at([x, EDGE + b.between(0.22, 0.32), z], a, () => b.lathe([[0.01, -0.03], [0.05, 0.01], [0.03, 0.035], [0, 0.03]], 6, { color: [0xf2ead9, 0xd9a441, 0xcc7a5c][k % 3], kind: 'plain', ghost: true })); }
}

/** An old tree that was somebody. Eyes closed: it is only going home. */
function elder(b: Builder): void {
  const z = MID - 0.12, trunk: Shape = fuse(0.13,
    capsule([0, EDGE - 0.05, z], [0.03, 2.63, z + 0.03], 0.36, 0.27), capsule([0.03, 2.58, z + 0.03], [-0.04, 3.23, z - 0.06], 0.28, 0.2), ellipsoid(0.33, 0.36, 0.3).at(0.02, 2.58, z + 0.08),
    capsule([-0.04, 3.13, z - 0.06], [-0.52, 3.83, z - 0.22], 0.17, 0.09), capsule([-0.02, 3.13, z - 0.04], [0.46, 3.9, z - 0.3], 0.16, 0.08), capsule([0, 3.08, z], [0.1, 3.78, z + 0.5], 0.13, 0.07),
    capsule([0.26, 2.4, z + 0.02], [0.68, 2.56, z + 0.2], 0.085, 0.05), capsule([0.68, 2.56, z + 0.2], [0.84, 2.9, z + 0.3], 0.05, 0.034), capsule([-0.24, 2.38, z + 0.02], [-0.56, 2.24, z + 0.3], 0.08, 0.045),
    ...[0.4, 1.5, 2.6, 3.7, 4.8, 5.8].map((a) => capsule([Math.sin(a) * 0.2, EDGE + 0.12, z + Math.cos(a) * 0.2], [Math.sin(a) * 0.56, EDGE - 0.02, z + Math.cos(a) * 0.8], 0.13, 0.05)),
    ellipsoid(0.075, 0.11, 0.1).at(0.02, 2.52, z + 0.4), capsule([-0.2, 2.77, z + 0.31], [-0.06, 2.74, z + 0.36], 0.04), capsule([0.1, 2.74, z + 0.36], [0.24, 2.78, z + 0.31], 0.04)).uneven(0.016, 0.17, 8, 2);
  b.clay(trunk, { color: BARK, kind: 'wood', wear: 0.2, ghost: true }, { cell: 0.06, error: 0.009, care: 0.6 });
  // Its lids, its mouth: three lines.
  const line = (from: [number, number], to: [number, number], sag: number, r = 0.012) => b.tube(Array.from({ length: 7 }, (_, k) => { const t = k / 6, p = hit(trunk, [lerp(from[0], to[0], t), lerp(from[1], to[1], t) - sag * Math.sin(t * Math.PI), z + 2], [0, 0, -1]); return [p[0], p[1], p[2] + 0.004] as P3; }), r, 5, { color: 0x4a3226, kind: 'plain', ghost: true });
  line([-0.2, 2.67], [-0.06, 2.66], 0.035); line([0.1, 2.66], [0.24, 2.68], 0.035); line([-0.08, 2.35], [0.14, 2.36], 0.028, 0.011);
  // A moustache of lichen, a shawl for the road.
  { const [x, y, d] = hit(trunk, [0.02, 2.44, z + 2], [0, 0, -1]); b.at([x, y - 0.02, d], 0, () => b.clay(fuse(0.02, ...[-1, 1].flatMap((k) => [capsule([0, 0, 0.01], [k * 0.1, -0.025, 0], 0.034, 0.028), capsule([k * 0.1, -0.025, 0], [k * 0.19, 0.02, -0.05], 0.028, 0.008)])).uneven(0.006, 0.04, 3, 2), { color: 0xd9d9b4, kind: 'plain', wear: 0.1, ghost: true }, { cell: 0.03, error: 0.006 })); }
  b.sheet((u, v) => { const a = (u - 0.5) * TAU * 0.94 + Math.PI, y = 2.28 - v * 0.3 - 0.05 * Math.sin(u * Math.PI * 3) * v, p = hit(trunk, [Math.sin(a) * 1.4, y, z + Math.cos(a) * 1.4], [-Math.sin(a), 0, -Math.cos(a)]), out = 0.03 + 0.045 * v + 0.015 * Math.sin(u * 34); return [p[0] + Math.sin(a) * out, y, p[2] + Math.cos(a) * out]; }, b.far ? 14 : 26, 4, 0.014, cloth(0x7d3f38, 0.1), undefined, (_, v) => (v > 0.7 && v < 0.8 ? 0xefd9ae : 0x7d3f38));
  b.at([0.86, 2.88, z + 0.3], 0, () => hat(b, 0.17, 0x7a5a40, 0xb5603f), 0.2, -0.3);
  crown(b, [{ at: [-0.6, 4.06, z - 0.24], r: 0.62 }, { at: [0.54, 4.16, z - 0.34], r: 0.6 }, { at: [0.1, 4.1, z + 0.56], r: 0.5 }, { at: [-0.02, 4.6, z - 0.16], r: 0.62 }], GREENS.broad);
  // Straps: one for each child.
  for (const [s, dz] of [[-1, 0.42], [1, 0.42], [-1, -0.9], [1, -0.9]] as const) rope(b, [s * 0.2, 3.02, z - 0.04], [s * WIDE * 0.96, EDGE + 0.04, MID + dz], 0.03, 0.016);
}

function frame(b: Builder): void {
  // Tall thin wheels, long soft springs: not one leaf must fall.
  for (const s of [-1, 1]) timber(b, [s * 0.44, 0.9, -1.75], [s * 0.44, 0.9, 1.75], 0.1, 0.14, wood(0x6b4630, 0.25));
  for (const z of [-1.7, -0.6, 0.6, 1.7]) timber(b, [-0.62, 0.92, z], [0.62, 0.92, z], 0.1, 0.1, wood(0x6b4630, 0.25));
  beam(b, AXLES[0], 0.84, 1.2, 0.5); beam(b, AXLES[1], 0.87, 1.2, 0.5);
  // Four lamps at the corners: lit by day too, on such a day.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 0.74, z0 = MID + sz * 1.52; b.tube(curve([[sx * 0.5, 0.94, z0], [x + sx * 0.02, 1.2, z0 + sz * 0.05], [x, 2.05, z0 + sz * 0.05], [x + sx * 0.05, 2.2, z0 + sz * 0.05], [x + sx * 0.16, 2.2, z0 + sz * 0.05]], 12), 0.02, 6, IRON); b.at([x + sx * 0.16, 2.2, z0 + sz * 0.05], 0, () => lantern(b, 0.04, 0.75, 0.8, 0)); }
  // The bench of the family, its back to the way ahead.
  b.at([0, 0, -2.12], 0, () => {
    b.at([0, 0.98, 0], 0, () => b.box(1.36, 0.06, 0.42, { ...wood(0x9d6a42, 0.35), bevel: 0.015, soft: true }));
    for (const s of [-1, 1]) { timber(b, [s * 0.58, 0.9, 0.5], [s * 0.58, 0.9, -0.2], 0.09, 0.1, wood(0x6b4630, 0.25)); b.tube([[s * 0.64, 1.02, -0.16], [s * 0.66, 1.28, -0.14], [s * 0.66, 1.3, 0.2]], 0.024, 6, wood(0x7a4c2e, 0.2)); }
    b.at([-0.3, 1.04, 0], 0.1, () => cushion(b, 0.44, 0.34, 0.1, 0xb5603f)); b.at([0.32, 1.04, 0.01], -0.1, () => cushion(b, 0.42, 0.34, 0.1, 0x5f7f78));
    b.at([0, 0.5, -0.24], 0, () => b.box(1.0, 0.045, 0.24, wood(0x9d6a42, 0.35))); for (const s of [-1, 1]) b.tube([[s * 0.44, 0.52, -0.2], [s * 0.5, 0.9, 0.05]], 0.02, 5, IRON);
  });
  // No engine and no seat for a driver: a shaft, and room for eight hands. It rests on the road when they rest.
  const root: P3 = [0, 0.62, 1.7], end: P3 = [0, 0.16, 3.36];
  b.tube([root, end], 0.05, 8, wood(0x8a5a38, 0.2));
  for (const s of [-1, 1]) b.tube([[s * 0.44, 0.86, 1.5], [0, 0.54, 2.0]], 0.032, 7, wood(0x8a5a38, 0.2));
  log(b, [-0.56, 0.17, 3.26], [0.56, 0.17, 3.26], 0.032, 0.03, wood(0xb57a45, 0.12)); log(b, [-0.48, 0.32, 2.8], [0.48, 0.32, 2.8], 0.032, 0.03, wood(0xb57a45, 0.12));
  b.at([0, 0.16, 3.38], 0, () => b.tube(Array.from({ length: 13 }, (_, k) => [Math.cos((k / 12) * TAU) * 0.07, 0, 0.05 + Math.sin((k / 12) * TAU) * 0.07] as P3), 0.016, 5, BRASS, false));
}
