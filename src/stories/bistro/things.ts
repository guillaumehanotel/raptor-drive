import { box, capsule, carve, cylinder, ellipsoid, fuse, lathe, outline, torus } from '../../architecture/clay/sdf';
import { tinted } from '../../architecture/clay/masonry';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { boards, HUE, lantern, sack, timber } from '../../quarter/fittings';
import { chair as plain } from '../../quarter/parts-a';
import { bowl } from '../../quarter/parts-b';
import { wheel } from '../../quarter/parts-C';
import { HATCH, POT } from './plan';

const IRON: Look = { color: 0x4a3530, kind: 'metal', wear: 0.2, ghost: true }, WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.2 }, COPPER: Look = { color: 0xb8683a, kind: 'metal', wear: 0.12 };

/** The great pot: it fed the workers of the dam, all of them at once. Copper, dented, pierced with stars by whoever made a lantern of it. Its rim at y = 0. */
export function pot(b: Builder): void {
  const { r, tall } = POT, profile: [number, number][] = [[0, -tall], [r * 0.55, -tall * 0.97], [r * 0.88, -tall * 0.78], [r, -tall * 0.45], [r * 0.97, -tall * 0.14], [r * 0.9, -0.04], [r * 1.02, 0.02], [r * 1.02, 0.08], [r * 0.84, 0.05], [r * 0.9, -tall * 0.2], [r * 0.9, -tall * 0.5], [r * 0.6, -tall * 0.86], [0, -tall * 0.9]];
  b.clay(lathe(outline(profile)).uneven(0.03, 0.55, 7), (_, y) => ({ ...COPPER, color: y < -tall * 0.72 ? 0x6e3f28 : y > -0.06 ? 0xe09a50 : 0xc06a38 }), { cell: 0.07, error: 0.007 });
  // Its holes: three rows, stars and drops, the fire behind them.
  for (let row = 0; row < 3; row++) { const n = [11, 13, 11][row], y = -tall * [0.24, 0.45, 0.66][row], out = r * [0.985, 1.0, 0.95][row]; for (let k = 0; k < n; k++) { const a = ((k + row * 0.5) / n) * 6.283; b.at([Math.sin(a) * out, y, Math.cos(a) * out], a, () => b.slab(row === 1 ? Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 6.283 + 1.571, l = i % 2 ? 0.075 : 0.19; return [Math.cos(t) * l, Math.sin(t) * l]; }) : [[0, 0.17], [0.065, 0], [0.047, -0.08], [0, -0.1], [-0.047, -0.08], [-0.065, 0]], 0.03, { color: 0xffb347, kind: 'lamp', glow: 0.95, front: true, ghost: true }), row === 2 ? 0.5 : row === 0 ? -0.1 : 0.05); } }
  // Handles and the great hoop it hangs by.
  for (const s of [-1, 1]) b.clay(torus(0.2, 0.045).at(s * r * 1.05, -0.32, 0, 0, Math.PI / 2, 0), { ...COPPER, ghost: true }, { cell: 0.04, error: 0.005 });
  b.tube(curve([[-r, 0, 0], [-r * 0.95, 0.75, 0], [-r * 0.5, 1.35, 0], [0, 1.55, 0], [r * 0.5, 1.35, 0], [r * 0.95, 0.75, 0], [r, 0, 0]], 26), 0.055, 8, IRON);
  b.clay(torus(0.13, 0.035).at(0, 1.7, 0, 0, Math.PI / 2, 0), IRON, { cell: 0.03, error: 0.004 });
  b.at([0, -0.35, 0], 0, () => b.lathe([[r * 0.86, 0], [0, 0.02]], 24, { color: 0xffa63a, kind: 'lamp', glow: 0.7, ghost: true }));
}
/** Six chairs, six colours. Its feet at y = −0.42: about the middle of its body. */
export const CHAIR_HUES = [0x3f8f83, 0xb8442e, 0xd9a441, 0x3f6f9f, 0x8a5a36, 0xa8527a] as const;
export const chairOf = (k: number) => (b: Builder): void => b.at([0, -0.42, 0], 0, () => { plain(b, CHAIR_HUES[k], 0.42); b.at([0, 0.425, 0], 0, () => b.clay(fuse(0, box(0.33, 0.05, 0.31, 0.025)).uneven(0.006, 0.1, k), { color: tinted(b, [0xd9b36a, 0xc98a4a, 0xb9583f, 0xe0c48a, 0x8fa06a, 0xd9a66b][k], 0.05), kind: 'straw', wear: 0.2, ghost: true }, { cell: 0.03, error: 0.004 })); for (const y of [0.12, 0.2]) b.tube([[-0.17, y, 0.155], [0.17, y, 0.155]], 0.013, 5, { ...WOOD, color: CHAIR_HUES[k], ghost: true }); });
/** Soup: that of yesterday. */
export function soup(b: Builder): void { b.at([0, -0.06, 0], 0, () => { bowl(b, 0.17, 0x2f55a4, 0xd98a34); for (const [x, z, hue] of [[0.05, 0.03, 0xe0602a], [-0.06, 0.05, 0x7d9a3a], [0.0, -0.07, 0xf0d070]] as const) b.at([x, 0.105, z], x * 20, () => b.lathe([[0.028, 0], [0.022, 0.012], [0, 0.014]], 7, { color: hue, kind: 'plain', ghost: true })); b.at([0.1, 0.12, -0.05], 0.7, () => b.clay(fuse(0.01, capsule([0, 0, 0], [0.2, 0.09, 0], 0.012), ellipsoid(0.04, 0.012, 0.028)), { color: 0xc9b89a, kind: 'wood', ghost: true }, { cell: 0.014, error: 0.002 })); }); }
/** What shuts the kitchen: planks hinged over the opening. Its hinge at y = 0, hanging down along the wall. */
export function shutter(b: Builder): void {
  const { w, h } = HATCH;
  b.at([0, -h - 0.02, 0], 0, () => { for (const s of [-1, 1]) b.at([s * w / 4, 0, 0], 0, () => { boards(b, w / 2 - 0.02, h, { color: 0x3f7f78, kind: 'wood', wear: 0.3 }, { each: 0.24 }); }); });
  for (const s of [-1, 1]) b.at([s * w * 0.3, -0.02, 0.05], 0, () => b.box(0.12, 0.1, 0.06, IRON));
}
/** The handle of the switch, about its hinge. */
export function handle(b: Builder): void { b.clay(fuse(0.02, box(0.045, 0.3, 0.03, 0.01).at(0, 0.15, 0.03), box(0.16, 0.05, 0.05, 0.02).at(0, 0.3, 0.04)), (_, y) => ({ color: y > 0.27 ? 0x9c3a2a : HUE.brass, kind: y > 0.27 ? 'plain' : 'metal', ghost: true }), { cell: 0.022, error: 0.003 }); }
/** A tap wheel, about its axle, which stands up. */
export const tapOf = (color: number) => (b: Builder): void => { const spokes = [0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * 6.283; return capsule([0, 0.3, 0], [Math.cos(a) * 0.27, 0.3, Math.sin(a) * 0.27], 0.024); }); b.clay(fuse(0.02, torus(0.28, 0.042).at(0, 0.3, 0), ellipsoid(0.075, 0.05, 0.075).at(0, 0.3, 0), cylinder(0.045, 0.32, 0.01), ...spokes), { color, kind: 'metal', wear: 0.08, ghost: true }, { cell: 0.026, error: 0.003 }); };
/** The drum of the windlass, its wheel and its rope, about its axle, which lies along x. */
export function drum(b: Builder): void {
  b.at([0, 0, 0], Math.PI / 2, () => {
    b.tube([[0, 0, -1.02], [0, 0, 1.02]], 0.07, 8, IRON);
    b.at([0, 0, 0], 0, () => b.lathe([[0.17, -0.6], [0.3, -0.6], [0.3, -0.54], [0.2, -0.52], [0.2, 0.52], [0.3, 0.54], [0.3, 0.6], [0.17, 0.6]], 16, { ...WOOD, ghost: true }), Math.PI / 2);
    for (let k = 0; k < 13; k++) b.at([0, 0, -0.4 + k * 0.06], 0, () => b.lathe([[0.2, -0.03], [0.245, -0.015], [0.245, 0.015], [0.2, 0.03]], 14, { color: 0xb99a66, kind: 'straw', ghost: true }), Math.PI / 2);
    b.at([0, 0, 0.94], 0, () => { b.clay(torus(0.62, 0.045).at(0, 0, 0, 0, Math.PI / 2), WOOD, { cell: 0.04, error: 0.005 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; b.tube([[0, 0, 0], [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0]], 0.026, 6, { ...WOOD, ghost: true }); } });
  });
}
/** Three finds of the secrets, on the shelf by the door: a ladle, a salted tyre valve, a phosphorescent fish. */
export function trophyLadle(b: Builder): void { b.clay(fuse(0.03, carve(0.015, ellipsoid(0.13, 0.12, 0.13), ellipsoid(0.11, 0.1, 0.11).at(0, 0.04, 0), box(0.4, 0.2, 0.4).at(0, 0.13, 0)), capsule([0.1, 0.02, 0], [0.16, 0.62, 0], 0.018), torus(0.05, 0.014).at(0.17, 0.66, 0, 0, Math.PI / 2, 0)), { color: 0x2f6fae, kind: 'metal', wear: 0.05, ghost: true }, { cell: 0.018, error: 0.002 }); }

// ---- What the guests come in. Their front along +z.
const axle = (b: Builder, z: number, half: number, r: number, color: number): void => { b.tube([[-half, r, z], [half, r, z]], 0.045, 6, IRON); for (const s of [-1, 1]) b.at([s * half, r, z], Math.PI / 2, () => wheel(b, r, 8, color)); };
/** Gaspard: a three-wheeler that is mostly cans. */
export function cans(b: Builder): void {
  axle(b, -0.9, 0.85, 0.42, 0xa8432e); axle(b, 1.25, 0.05, 0.36, 0xa8432e);
  b.at([0, 0.55, -0.6], 0, () => b.box(1.6, 0.1, 2.1, { ...WOOD, color: 0x8a5a36, bevel: 0.02 }));
  for (const x of [-0.78, 0.78]) for (const z of [-1.55, 0.35]) timber(b, [x, 0.55, z], [x, 1.9, z], 0.07, 0.07, WOOD);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { if (j === 2 && (i === 0 || k === 3)) continue; b.at([-0.56 + i * 0.37, 0.65 + j * 0.42, -1.35 + k * 0.45], b.between(-0.1, 0.1), () => b.stamp(`bistro can ${(i + j + k) % 3}`, (s) => { s.clay(fuse(0.02, carve(0.01, box(0.3, 0.36, 0.4, 0.05).at(0, 0.18, 0), box(0.5, 0.05, 0.2, 0.02).at(0, 0.2, 0)), capsule([0, 0.41, -0.11], [0, 0.41, 0.05], 0.022), cylinder(0.035, 0.08, 0.01).at(0, 0.34, 0.13)), { color: [0x2f6fae, 0x3f86c0, 0xb8442e][(i + j + k) % 3], kind: 'metal', wear: 0.25, ghost: true }, { cell: 0.035, error: 0.005 }); })); }
  b.at([0, 0.62, 0.75], 0, () => { b.clay(fuse(0.06, box(0.9, 0.55, 0.7, 0.14).at(0, 0.3, 0.1), box(0.5, 0.35, 0.6, 0.12).at(0, 0.25, 0.55)), { color: 0xd9a441, kind: 'metal', wear: 0.3 }, { cell: 0.06, error: 0.007 }); });
  b.tube(curve([[0, 0.9, 1.2], [0, 1.35, 1.1], [0, 1.45, 0.95]], 8), 0.03, 6, IRON); b.tube([[-0.36, 1.45, 0.92], [0.36, 1.45, 0.92]], 0.025, 6, IRON);
  b.at([0, 1.02, 1.32], 0, () => b.lathe([[0, -0.1], [0.12, -0.05], [0.14, 0.05], [0, 0.06]], 14, { color: 0xffe0a0, kind: 'lamp', glow: 0.4, ghost: true }), Math.PI / 2);
  b.sheet((u, v) => [(u - 0.5) * 1.9, 1.95 + 0.14 * Math.sin(u * 3.14) - 0.05 * Math.sin(v * 9), -1.75 + (1 - v) * 2.3], 8, 8, 0.02, { color: 0xd8c49b, kind: 'cloth', wear: 0.3, ghost: true });
}
/** Philibert: he read that plan the same way. It slides on its hood, its wheels turn above, and they mill something. */
export function upsideCart(b: Builder): void {
  for (const x of [-0.6, 0.6]) b.clay(fuse(0.05, box(0.12, 0.14, 2.7, 0.05).at(x, 0.08, 0), capsule([x, 0.1, 1.3], [x, 0.55, 1.75], 0.065)), WOOD, { cell: 0.05, error: 0.006, floor: 0 });
  b.clay(carve(0.04, box(1.35, 0.9, 2.2, 0.1).at(0, 0.62, 0), box(1.15, 0.8, 2.0, 0.08).at(0, 0.45, 0)).uneven(0.012, 0.3, 4), { color: 0xc9683a, kind: 'wood', wear: 0.25 }, { cell: 0.06, error: 0.007 });
  b.tube([[-0.85, 1.6, -0.65], [0.85, 1.6, -0.65]], 0.05, 6, IRON); b.tube([[-0.85, 1.6, 0.7], [0.85, 1.6, 0.7]], 0.05, 6, IRON);
  for (const z of [-0.65, 0.7]) for (const x of [-0.85, 0.85]) { b.at([x, 1.6, z], Math.PI / 2, () => wheel(b, 0.52, 8, 0x3f8f83)); timber(b, [x * 0.7, 1.05, z], [x * 0.7, 1.62, z], 0.08, 0.08, WOOD); }
  b.at([0, 1.62, 0], 0, () => b.lathe([[0.03, 0], [0.03, 2.1], [0, 2.12]], 6, { ...WOOD, ghost: true }));
  b.sheet((u, v) => [(u - 0.02) * 1.5 * (0.25 + 0.75 * v), 3.62 - v * 1.75, 0.22 * Math.sin(u * 3.1)], 8, 10, 0.016, { color: 0xefd9ae, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (_, v) => (v > 0.4 && v < 0.55 ? HUE.red : 0xefd9ae));
  b.at([0.3, 1.08, 0.2], 0, () => sack(b, 0.5));
}
/** Hector and Célestin: the hand-car of the line, on the wheels of a truck. */
export function handcar(b: Builder): void {
  axle(b, -0.85, 0.8, 0.44, 0x3f3a3a); axle(b, 0.95, 0.8, 0.44, 0x3f3a3a);
  b.at([0, 0.62, 0], 0, () => b.box(1.5, 0.12, 2.7, { ...WOOD, color: 0x7a4c2e, bevel: 0.02 }));
  for (const x of [-0.22, 0.22]) timber(b, [x, 0.7, 0], [x * 0.5, 1.45, 0], 0.09, 0.09, IRON);
  b.at([0, 1.45, 0], 0, () => { b.tube([[0, 0.12, -1.05], [0, 0, 0], [0, -0.12, 1.05]], 0.05, 7, IRON); for (const [z, y] of [[-1.05, 0.12], [1.05, -0.12]] as const) b.tube([[-0.42, y, z], [0.42, y, z]], 0.034, 7, { ...WOOD, ghost: true }); });
  b.at([0.55, 0.74, -1.1], 0, () => { b.lathe([[0.02, 0], [0.02, 1.3], [0, 1.31]], 6, IRON); b.sheet((u, v) => [0.02 + u * 0.55, 1.28 - v * 0.4, 0.05 * Math.sin(u * 5)], 7, 4, 0.012, { color: HUE.red, kind: 'cloth', ghost: true }); });
  b.at([-0.5, 0.74, 1.05], 0.2, () => { b.lathe([[0.14, 0], [0.14, 0.24], [0.06, 0.32], [0.05, 0.38], [0, 0.38]], 12, { color: 0x9c3a2a, kind: 'metal', wear: 0.2, ghost: true }); b.lathe([[0.1, 0.06], [0.1, 0.2]], 12, { color: 0xff5030, kind: 'lamp', glow: 0.6, ghost: true }); });
  b.at([0.35, 0.74, 0.7], 0.3, () => b.clay(box(0.5, 0.32, 0.34, 0.05).at(0, 0.16, 0), { color: 0x8b5a3a, kind: 'plain', wear: 0.2, ghost: true }, { cell: 0.05, error: 0.006 }));
}
/** Ambroise and Léonie: the boat of the dam on two wheels, its letterbox, two lamps that lean on one another. */
export function boat(b: Builder): void {
  axle(b, -0.1, 0.95, 0.5, 0xd9a441);
  const hull = (u: number, v: number, inner = 0): P3 => { const t = v * 2 - 1, wide = (0.72 - inner) * (1 - Math.abs(t) ** 3.2) + 0.03, a = (u - 0.5) * Math.PI; return [Math.sin(a) * wide, 1.08 + 0.28 * Math.abs(t) ** 3 - Math.cos(a) * (0.52 - inner) * (1 - 0.35 * t * t), t * 1.75]; };
  b.sheet((u, v) => hull(1 - u, v), 12, 20, 0.04, { color: 0x3f6f8f, kind: 'wood', wear: 0.3 }, { color: 0xd9b36a, kind: 'wood', wear: 0.25 }, (u) => (u < 0.1 || u > 0.9 ? 0xf0e0c0 : 0x3f6f8f));
  for (const z of [-0.7, 0.35]) b.at([0, 1.0, z], 0, () => b.box(1.2, 0.05, 0.26, { ...WOOD, ghost: true, bevel: 0.01 }));
  timber(b, [0, 0.7, 1.6], [0, 0.35, 2.7], 0.08, 0.08, WOOD); for (const s of [-1, 1]) b.tube([[s * 0.5, 1.15, -0.3], [s * 0.75, 1.3, 1.3]], 0.025, 6, { ...WOOD, ghost: true });
  b.at([0, 1.05, -1.25], 0, () => { b.clay(fuse(0.02, box(0.36, 0.42, 0.3, 0.05).at(0, 0.21, 0), cylinder(0.18, 0.3, 0.02).at(0, 0.42, -0.15, 0, Math.PI / 2)), { color: 0xd9a441, kind: 'metal', wear: 0.15, ghost: true }, { cell: 0.035, error: 0.004 }); });
  for (const s of [-1, 1]) { b.tube(curve([[s * 0.35, 1.1, 0.95], [s * 0.3, 1.9, 0.95], [s * 0.1, 2.15, 0.95]], 8), 0.022, 6, IRON); b.at([s * 0.1, 2.14, 0.95], 0, () => lantern(b, 0.05, 1.0, 0.6, 4)); }
}
/** Gilbert: the bicycle of the administration, its roll of posters, its pot of glue. */
export function bicycle(b: Builder): void {
  for (const z of [-0.52, 0.52]) b.at([0, 0.33, z], Math.PI / 2, () => wheel(b, 0.33, 10, 0x3a3432));
  const tube = (from: P3, to: P3, r = 0.022): void => b.tube([from, to], r, 6, { color: 0x4a6a5a, kind: 'metal', wear: 0.2, ghost: true });
  tube([0, 0.33, -0.52], [0, 0.72, -0.2]); tube([0, 0.72, -0.2], [0, 0.76, 0.36]); tube([0, 0.33, -0.05], [0, 0.72, -0.2]); tube([0, 0.33, -0.05], [0, 0.74, 0.36]); tube([0, 0.33, -0.52], [0, 0.33, -0.05]); tube([0, 0.33, 0.52], [0, 0.95, 0.34]);
  b.tube(curve([[-0.26, 0.9, 0.2], [-0.2, 0.96, 0.34], [0.2, 0.96, 0.34], [0.26, 0.9, 0.2]], 10), 0.018, 6, IRON); b.at([0, 0.76, -0.22], 0, () => b.clay(ellipsoid(0.09, 0.045, 0.14), { color: 0x4a2f22, kind: 'cloth', ghost: true }, { cell: 0.03, error: 0.004 }));
  for (const [x, y, hue] of [[-0.05, 0.62, 0xf0e4c8], [0.05, 0.62, 0xefd9ae], [0, 0.71, 0xf0e4c8]] as const) b.tube([[x, y, -0.9], [x, y, -0.3]], 0.05, 9, { color: hue, kind: 'plain', ghost: true });
  b.at([0.2, 0.5, 0.36], 0, () => { b.lathe([[0.09, 0], [0.1, 0.18], [0.09, 0.18], [0, 0.15]], 12, { color: 0x9b938a, kind: 'metal', wear: 0.3, ghost: true }); b.tube([[0, 0.14, 0], [0.08, 0.42, 0.03]], 0.012, 5, WOOD); });
}
