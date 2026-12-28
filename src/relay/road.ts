import { box, carve, cylinder, ellipsoid, fuse, type Shape } from '../architecture/clay/sdf';
import { curve, type Builder, type P3 } from '../architecture/mesh';
import { crown, GREENS } from '../quarter/trees';
import { drop } from './works';
import { tinted } from '../architecture/clay/masonry';

/**
 * The road that arrives: an avenue planted by people who believed in it, and three stones that count the drops.
 * Each in its own frame, foot at 0: src/relay/village.ts sets them on whatever land there is.
 */
const TAU = Math.PI * 2, BARK = 0x6d5442;

const BOUGHS: P3[][] = [
  [[0.05, 2.5, 0], [0.8, 3.5, 0.3], [1.3, 4.7, 0.2], [1.2, 5.8, 0.5]], [[-0.05, 2.2, 0], [-0.9, 3.1, 0.2], [-1.5, 4.0, -0.2], [-1.7, 5.0, -0.1]], [[0, 2.9, 0.05], [0.1, 4.0, 0.8], [-0.2, 5.0, 1.3], [-0.1, 5.9, 1.2]],
  [[0, 3.1, -0.05], [0.2, 4.3, -0.7], [0.5, 5.4, -1.0], [0.3, 6.5, -1.2]], [[0, 3.2, 0], [-0.2, 4.6, 0.1], [0.0, 5.9, 0.0], [-0.2, 7.0, 0.2]],
];
/** A plane tree that has had no water for eleven years, all bent the way of the wind. */
export function snag(b: Builder): void {
  const bark = { color: BARK, kind: 'wood' as const, wear: 0.35 };
  b.tube(curve([[0, -0.4, 0], [0.06, 0.9, 0.03], [-0.04, 2.1, 0], [0, 3.3, 0]], 14), (t) => 0.34 - 0.17 * t + 0.16 * Math.max(0, 0.12 - t) * 6, 11, bark);
  for (const bough of BOUGHS) {
    const path = curve(bough, 10); b.tube(path, (t) => 0.13 * (1 - 0.78 * t), 7, bark);
    for (let k = 3; k < path.length; k += 2) { const [x, y, z] = path[k], a = b.random() * TAU, long = b.between(0.4, 0.95); b.tube([[x, y, z], [x + Math.sin(a) * long * 0.5 + 0.1, y + long * 0.5, z + Math.cos(a) * long * 0.5], [x + Math.sin(a) * long * 0.8 + 0.3, y + long * 0.8, z + Math.cos(a) * long * 0.8]], (t) => 0.035 * (1 - 0.8 * t), 4, { ...bark, ghost: true }); }
  }
  for (let k = 0; k < 4; k++) { const a = k * 1.7; b.tube(curve([[Math.sin(a) * 0.2, 0.35, Math.cos(a) * 0.2], [Math.sin(a) * 0.6, 0.06, Math.cos(a) * 0.6], [Math.sin(a) * 1.15, -0.12, Math.cos(a) * 1.15]], 7), (t) => 0.13 * (1 - 0.6 * t), 6, bark); }
}
/** What comes back on it. */
export function leafage(b: Builder): void { crown(b, BOUGHS.flatMap((line, k) => [{ at: line[3], r: 1.0 + 0.12 * (k % 3), tall: 0.8 }, { at: line[2], r: 0.8, tall: 0.75 }]), { ...GREENS.broad, core: 0 }); }
/** A stone by the road, that says how many drops are left before the relay. */
export function mile(b: Builder, drops: number): void {
  b.clay(carve(0.02, fuse(0.12, box(0.86, 1.15, 0.42, 0.12).at(0, -0.25, 0), cylinder(0.43, 0.42).at(0, 0.9, -0.21, 0, Math.PI / 2)), ellipsoid(0.2, 0.13, 0.2).at(0.44, 0.98, 0.16)).uneven(0.018, 0.3, drops + 2), (_, y) => ({ color: y < 0.2 ? 0xb58a5e : 0xe3d3b2, kind: 'stone', wear: 0.25 }), { cell: 0.05 });
  const at = [[[0, 0.86]], [[-0.17, 0.82], [0.17, 0.82]], [[-0.2, 0.7], [0.2, 0.7], [0, 1.0]]][drops - 1];
  for (const [x, y] of at) b.at([x, y - 0.03, 0.222], 0, () => b.slab(drop(0.145), 0.02, { color: 0x2f8f93, kind: 'plain', wear: 0.4, ghost: true, front: true, bevel: 0.006 }));
}
/** A hill of red rock, for a land that has none: 44 m wide, its foot in its own rubble. */
export function butte(b: Builder): void {
  // Beds of stone, hard ones that stand out and soft ones that the wind has eaten, split from top to bottom.
  const beds: Shape[] = []; let y = 2;
  for (let k = 0; k < 11; k++) { const hard = k % 2 === 0, h = hard ? b.between(1.9, 3.4) : b.between(0.8, 1.3), r = (15.4 - 0.42 * k) * (hard ? 1 : 0.94); beds.push(cylinder(r, h + 0.5, 0.35).at(b.between(-0.5, 0.5), y, b.between(-0.5, 0.5))); y += h; }
  const cracks = Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * TAU + b.between(-0.14, 0.14), far = 15.2 + b.between(-0.6, 1.2), w = b.between(0.8, 2.4); return box(w, 40, b.between(2.4, 5), 0.3).at(Math.sin(a) * far, k % 3 ? -2 : 9, Math.cos(a) * far, a + b.between(-0.3, 0.3)); });
  b.clay(carve(0.3, fuse(0.25, ...beds), ...cracks).uneven(0.85, 4.2, 3), (p, h) => ({ color: tinted(b, [0xa9573a, 0xc87a4e, 0xb4633f, 0xd9966a, 0x9c4f37][Math.floor(Math.abs(h * 0.8 + 0.4 * Math.sin(p * 0.3))) % 5], 0.05), kind: 'rock', wear: 0.2 }), { cell: 0.55, error: 0.07 });
  b.sheet((u, v) => { const a = (1 - u) * TAU, r = 12 + v * (13 + 2.5 * Math.sin(a * 3 + 1) + 1.5 * Math.sin(a * 7)); return [Math.sin(a) * r, 7.6 * (1 - v) ** 1.35 + 0.5 * Math.sin(a * 11) * (1 - v) - 0.8 * v, Math.cos(a) * r]; }, 54, 10, 0.4, { color: 0xc07a50, kind: 'sand', ghost: true });
}
