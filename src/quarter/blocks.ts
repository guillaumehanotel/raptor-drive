import * as THREE from 'three';
import { adobe, type Body, type Hole } from '../architecture/clay/masonry';
import { archway, box, capsule, ellipsoid, fuse, noise, rect } from '../architecture/clay/sdf';
import type { Builder, Look, P3, Tone } from '../architecture/mesh';
import { awning, banner, foliage, HUE } from './fittings';

/** Houses seen from afar, on the hill and in the plain: each a true mass, sculpted, a few thousand triangles. */
interface Plan { hue: number; bodies: Body[]; holes: [x: number, y: number, z: number, w: number, h: number, round?: boolean, yaw?: number][]; more?: (b: Builder) => void }
/** Paint of a crown: deep under, light on top, never quite even. */
const green = (low: number, high: number, from: number, to: number): Tone => { const a = new THREE.Color(low), c = new THREE.Color(high), t = new THREE.Color(); return (x, y, z) => ({ color: t.copy(a).lerp(c, Math.min(1, Math.max(0, (y - from) / (to - from) + 0.4 * noise(x * 1.7, y * 1.7, z * 1.7)))).getHex(), kind: 'plain', wear: -0.3 }); };
/** A crown as a mass, as one paints it; from close by, leaves stand out of it. */
function crown(b: Builder, lumps: { at: P3; r: number; tall?: number }[], leaf: number, low = 0x35522a, high = 0x7f9c3c, flower = 0): void {
  const big = Math.max(...lumps.map(({ r }) => r)), from = Math.min(...lumps.map(({ at, r }) => at[1] - r)), to = Math.max(...lumps.map(({ at, r, tall = 1 }) => at[1] + r * tall));
  b.clay(fuse(big * 0.12, ...lumps.map(({ at: [x, y, z], r, tall = 1 }) => ellipsoid(r, r * tall, r).at(x, y, z))).uneven(big * 0.17, big * 0.3, Math.floor(b.random() * 90), 2), green(low, high, from, to), { cell: big * 0.13, error: big * 0.02, care: 0.5, bump: 1 });
  if (!b.far) foliage(b, lumps.map(({ at, r }) => ({ at, r: r * 1.12 })), { leaf: leaf * 0.85, thick: 0.95 * (0.16 / leaf) ** 1.4, flower, low, high });
  else if (flower) foliage(b, lumps.map(({ at, r }) => ({ at, r: r * 1.02 })), { leaf: leaf * 1.3, thick: 0.22, flower: 1, low, high });
}
const tree = (b: Builder, [x, y, z]: P3, r: number, tall = r * 1.5, flower = 0): void => { b.tube([[x, y - 0.4, z], [x + 0.25, y + tall * 0.5, z], [x, y + tall, z]], (t) => 0.32 * (r / 3) * (1.4 - t * 0.7), 6, { color: HUE.dark, kind: 'wood' }); crown(b, [{ at: [x, y + tall + r * 0.25, z], r: r * 0.8 }, { at: [x + r * 0.6, y + tall, z + r * 0.2], r: r * 0.55 }, { at: [x - r * 0.6, y + tall + r * 0.05, z - r * 0.3], r: r * 0.58 }, { at: [x + r * 0.05, y + tall - r * 0.05, z + r * 0.62], r: r * 0.5 }, { at: [x - r * 0.1, y + tall + r * 0.7, z - r * 0.15], r: r * 0.5 }], 0.3, 0x35522a, 0x86a040, flower); };
const cypress = (b: Builder, [x, y, z]: P3, h: number): void => crown(b, [{ at: [x, y + h * 0.3, z], r: h * 0.095, tall: 3.1 }, { at: [x + h * 0.02, y + h * 0.55, z], r: h * 0.075, tall: 4 }, { at: [x, y + h * 0.78, z], r: h * 0.042, tall: 5 }], 0.26, 0x26401f, 0x55732f);
const shrub = (b: Builder, spots: { at: P3; r: number }[], flower = 0): void => crown(b, spots.map(({ at, r }) => ({ at, r, tall: 0.8 })), 0.24, 0x3f5f2a, 0x8fa945, flower);
/** Rows of tiles from afar: one wave each. */
const tiles = (b: Builder, w: number, run: number, drop: number): void => { const n = Math.round(w / 0.42) * 2; b.sheet((u, v) => { const k = Math.round(u * n); return [(u - 0.5) * w, (k % 2 ? 0.1 : 0) - drop * v + 0.12, -run * 0.3 + run * 1.15 * v]; }, n * 2, 2, 0.12, { color: HUE.tile, kind: 'terracotta', wear: 0.15 }); };
const dome = (b: Builder, at: P3, r: number): void => b.at(at, 0, () => b.lathe([[r * 1.05, 0], [r * 1.05, r * 0.18], [r * 0.95, r * 0.22], [r * 0.82, r * 0.55], [r * 0.5, r * 0.84], [r * 0.14, r * 0.96], [r * 0.1, r * 1.15], [0, r * 1.2]], 18, { color: 0x4f9f8c, kind: 'copper', wear: 0.2 }));
const glasshouse = (b: Builder, [x, y, z]: P3, w: number, d: number, h: number): void => b.at([x, y, z], 0, () => {
  const rib = (t: number): P3 => [Math.cos(Math.PI * (1 - t)) * (w / 2), Math.max(0, Math.sin(Math.PI * t)) ** 0.7 * h, 0], n = Math.round(d / 1.6);
  b.sheet((u, v) => { const [px, py] = rib(u); return [px, py, (0.5 - v) * d]; }, 12, 2, 0.05, { color: 0x8fc0b4, kind: 'glass' });
  for (let k = 0; k <= n; k++) b.tube(Array.from({ length: 11 }, (_, i) => { const [px, py] = rib(i / 10); return [px, py, d * (k / n - 0.5)] as P3; }), 0.09, 4, { color: 0xc9cfc0, kind: 'metal' }, false);
  foliage(b, Array.from({ length: Math.round(d / 2) }, (_, k) => ({ at: [b.between(-0.25, 0.25) * w, h * 0.25, (k + 0.5) * 2 - d / 2] as P3, r: h * 0.3 })), { leaf: 0.5, thick: 0.4 });
});
const body = (w: number, h: number, d: number, at: P3 = [0, 0, -d / 2], yaw = 0): Body => ({ w, h, d, at, yaw, parapet: [0.5, 0.4], batter: 0.18, round: 0.35 });

export const BLOCKS: readonly Plan[] = [
  { hue: HUE.cream, bodies: [body(9, 4, 8), body(5, 7, 5, [-1.5, 0, -4.5])], holes: [[-2.6, 0, 0, 1.6, 2.4, true], [1.8, 1, 0, 0.9, 1.3], [3.4, 1, 0, 0.8, 1.2], [-1.6, 5, -2, 0.9, 1.3, true], [4.5, 1.2, -4, 1, 1.4, true, 1.57]], more: (b) => { b.at([1.9, 2.8, 0.1], 0, () => awning(b, 3.4, { out: 1.4 })); tree(b, [7.5, 0, -2], 2.6); } },
  { hue: HUE.apricot, bodies: [body(12, 4.6, 7), body(6, 8, 6, [3, 0, -4])], holes: [[-4.4, 0, 0, 2.2, 3.1, true], [-1.6, 0, 0, 2.2, 3.1, true], [1.2, 0, 0, 2.2, 3.1, true], [4, 0, 0, 1.4, 2.4, true], [2, 5.4, -1, 0.9, 1.4], [4, 5.4, -1, 0.9, 1.4], [6, 5.2, -4, 1, 1.5, true, 1.57]], more: (b) => { b.at([-1.8, 5, 0.3], 0, () => tiles(b, 8.6, 2.6, 0.8)); cypress(b, [-7.6, 0, -3], 11); cypress(b, [-8.8, 0, -5], 9); } },
  { hue: HUE.chalk, bodies: [body(8, 5, 8), body(4, 3.2, 6, [5.6, 0, -3.6])], holes: [[0, 0, 0, 2, 3, true], [-2.7, 1.3, 0, 0.8, 1.2], [2.7, 1.3, 0, 0.8, 1.2], [5.6, 0.8, 0, 1.3, 1.5, true], [-4, 1.4, -4, 1, 1.5, true, -1.57]], more: (b) => { dome(b, [0, 5, -4], 3.1); shrub(b, [{ at: [5, 3.6, -1.2], r: 1 }, { at: [6.4, 3.2, 0.1], r: 0.9 }], 0.7); } },
  { hue: HUE.rose, bodies: [body(7, 9.4, 7), body(9, 4.2, 6, [6.5, 0, -3.4])], holes: [[0, 0, 0, 1.7, 2.8, true], [-1.8, 3.8, 0, 0.8, 1.3], [1.8, 3.8, 0, 0.8, 1.3], [0, 6.6, 0, 2.6, 1.8, true], [5.2, 0, 0, 2, 2.9, true], [8.4, 0, 0, 2, 2.9, true], [-3.5, 5.4, -3.4, 1, 1.4, true, -1.57], [-3.5, 1.4, -3.4, 0.9, 1.3, false, -1.57]], more: (b) => { b.at([0, 9.4, -3.5], 0, () => b.lathe([[1.7, 0], [1.7, 2.4], [2, 2.5], [1.5, 3.2], [0, 3.9]], 14, { color: 0x4f9f8c, kind: 'copper', wear: 0.25 })); b.at([2.9, 8.6, 0.15], 0, () => banner(b, 1, 3.4)); tree(b, [12.6, 0, -1], 2.2, 3, 0.4); } },
  { hue: HUE.pale, bodies: [body(15, 5.2, 9)], holes: [[-5.6, 0, 0, 2.5, 3.8, true], [-2, 0, 0, 2.5, 3.8, true], [1.6, 0, 0, 2.5, 3.8, true], [5.2, 0, 0, 2.5, 3.8, true], [-7.5, 1, -4.4, 1.6, 2.4, true, -1.57], [7.5, 1, -4.4, 1.6, 2.4, true, 1.57]], more: (b) => { glasshouse(b, [0, 5, -4.6], 6.5, 13, 3.4); shrub(b, [-6, -4, 5, 6.6].map((x) => ({ at: [x, 5.3, -0.5] as P3, r: 0.9 })), 0.5); } },
  { hue: HUE.gold, bodies: [body(6.5, 3.8, 6.5), body(6, 3.2, 5, [-6, 0, -3.4], 0.2)], holes: [[0.9, 0, 0, 1.3, 2.3, true], [-1.5, 1.1, 0, 0.9, 1.1], [-6, 0.9, -0.9, 1.2, 1.4, true, 0.2], [3.25, 1.2, -3.2, 0.9, 1.2, false, 1.57]], more: (b) => { b.at([0, 4.2, 0.4], 0, () => tiles(b, 7.2, 3.4, 1)); b.at([-1.4, 2.7, 0.1], 0, () => awning(b, 2.6, { out: 1.3 })); tree(b, [6.4, 0, -1.6], 3); tree(b, [-10.5, 0, -4], 2.3); } },
  { hue: HUE.cream, bodies: [body(10, 3.6, 7), body(7, 6.6, 5.4, [-0.6, 0, -4.4]), body(3.4, 9.8, 3.4, [2.8, 0, -5])], holes: [[-3, 0, 0, 1.9, 2.7, true], [0, 0, 0, 1.9, 2.7, true], [3, 0, 0, 1.9, 2.7, true], [-2.2, 4.4, -1.7, 0.9, 1.3, true], [0.2, 4.4, -1.7, 0.9, 1.3, true], [2.8, 7.4, -3.3, 1.3, 1.6, true]], more: (b) => { b.at([2.8, 9.8, -5], 0, () => tiles(b, 3.9, 2.2, 0.8)); cypress(b, [7, 0, -3], 10); shrub(b, [{ at: [-4.6, 3.6, -0.5], r: 1 }, { at: [-3.6, 3.3, 0.2], r: 0.8 }], 0.7); } },
  { hue: HUE.olive, bodies: [body(8, 4.4, 9)], holes: [[-1.8, 0, 0, 2.6, 3.2, true], [2.2, 1.2, 0, 1, 1.4], [4, 1.2, -3, 0.9, 1.3, false, 1.57], [4, 1.2, -6, 0.9, 1.3, false, 1.57], [-4, 1.2, -5, 1.2, 1.5, true, -1.57]], more: (b) => { b.at([-1.6, 4.4, -5.6], 0, () => b.lathe([[1.7, 0], [1.7, 2.9], [1.86, 3], [1.5, 3.5], [0, 3.9]], 16, { color: 0xa84a34, kind: 'metal', wear: 0.35 })); b.tube([[4.4, 0, 0.5], [4.4, 4.9, 0.5], [4.4, 4.9, -9]], 0.24, 8, { color: HUE.water, kind: 'metal', wear: 0.2 }); tree(b, [-7, 0, -2], 2.7); } },
];
const FOOT: Look = { color: HUE.foot, wear: 0.2 };
export function block({ hue, bodies, holes, more }: Plan, b: Builder): void {
  const cut: (Hole & { at: P3; yaw?: number })[] = holes.map(([x, y, z, w, h, round, yaw = 0]) => ({ flat: round ? archway(w, h) : rect(w, h, 0, h / 2, 0.08), at: [x, y, z], yaw, deep: h > 2.2 ? 1.3 : 0.4 }));
  adobe(b, { look: { color: hue, wear: 0.15 }, foot: { h: 0.9, look: FOOT, out: 0.05 }, bodies, holes: cut, reveal: { color: 0x7d5a42, wear: 0.2 }, more: [box(1.6, 0.5, 0.7, 0.12).at(2.4, -0.05, 0.3)], soft: 0.08, hand: 0.07, cell: 0.16 });
  for (const { at: [x, y, z], yaw = 0 } of cut) b.lamp([x + Math.sin(yaw) * -0.6, y + 1.2, z - Math.cos(yaw) * 0.6], 3, 0.5);
  more?.(b);
}

/** Green between the houses: what the water of the terraces is for. */
export const GROVES: readonly ((b: Builder) => void)[] = [
  (b) => { tree(b, [0, 0, 0], 2.8, 3.4); tree(b, [5, 0, 1.6], 2.2, 2.8); tree(b, [-4.2, 0, 2.4], 2.4, 3); shrub(b, [{ at: [2.4, 0.4, 3], r: 1 }, { at: [-1.6, 0.3, 3.6], r: 0.8 }]); },
  (b) => { cypress(b, [0, 0, 0], 11); cypress(b, [2.6, 0, 0.5], 9); cypress(b, [-2.4, 0, -0.4], 12.5); shrub(b, [{ at: [-1, 0.4, 2], r: 0.9 }, { at: [1.4, 0.4, 2.2], r: 1.1 }], 0.5); },
  (b) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) tree(b, [(i - 1) * 4.6 + b.between(-0.5, 0.5), 0, (j - 0.5) * 4.6 + b.between(-0.5, 0.5)], 1.75, 1.7); },
  (b) => { for (let j = 0; j < 5; j++) b.clay(capsule([-5.6, 0.1, (j - 2) * 2.1], [5.6, 0.1, (j - 2) * 2.1], 0.6).uneven(0.22, 0.8, j, 2), green(0x466b2a, 0x9ab84e, -0.2, 0.8), { cell: 0.14, error: 0.03 }); b.at([0, 0.35, 5.6], 0, () => b.box(13, 0.7, 0.4, { color: HUE.pale })); },
  (b) => { tree(b, [0, 0, 0], 3.6, 4.6); shrub(b, [{ at: [3, 0.5, 1.5], r: 1.2 }, { at: [-2.8, 0.4, 1.8], r: 1.1 }, { at: [0.6, 0.4, 3], r: 0.9 }], 0.75); },
];
