import { archway, box, capsule, carve, cylinder, fuse, lathe, outline, prism, type Shape } from '../architecture/clay/sdf';
import { coping } from '../architecture/clay/masonry';
import { curve, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { banner, climber, foliage, HUE, main } from './fittings';

const TAU = Math.PI * 2, IVORY: Look = { color: 0xefdfc0, kind: 'stone', wear: 0.02 }, BRONZE: Look = { color: 0x9a6b40, kind: 'copper', wear: 0.1 };
/** m above the foot of the town's hill, where the trunk stands: the two terraces under it. */
export const TERRACES = [{ r: 54, y: 0, h: 7 }, { r: 36, y: 7, h: 6 }] as const;
const FOOT = 13, TALL = 96;
interface Cup { x: number; y: number; z: number; r: number; yaw: number; lean: number }
/** The highest in the middle, five about it at three heights: never two alike. */
export const CUPS: readonly Cup[] = [
  { x: 0, y: FOOT + TALL * 0.83, z: 0, r: 30, yaw: 0, lean: 0 },
  ...[[3.62, 49, 0.69, 27], [2.42, 52, 0.73, 29], [1.12, 47, 0.58, 24], [-0.15, 45, 0.71, 23], [-1.42, 50, 0.56, 25]].map(([a, out, up, r]) => ({ x: Math.sin(a) * out, y: FOOT + TALL * up, z: Math.cos(a) * out, r, yaw: a, lean: 0.13 })),
];
/** From stem to rim: a flower that opens, then lies almost flat. */
const side = (r: number): P2[] => [[r * 0.07, -r * 0.02], [r * 0.13, r * 0.045], [r * 0.27, r * 0.115], [r * 0.5, r * 0.19], [r * 0.75, r * 0.26], [r, r * 0.36]];

/** The trunk and its arms, one clay: the ribs of each arm go down to the ground as roots. */
export function trunk(b: Builder): void {
  const parts: Shape[] = [lathe(outline([[-1, FOOT - 2], [15, FOOT - 2], [12.4, FOOT + 1.5], [9, FOOT + 9], [7, FOOT + 20], [6, FOOT + 36], [5, FOOT + 52], [3.4, FOOT + 66], [2.4, FOOT + TALL * 0.835], [-1, FOOT + TALL * 0.835]]))];
  for (const { x, y, z, r } of CUPS.slice(1)) {
    const out = Math.hypot(x, z), sx = x / out, sz = z / out, at = (d: number, h: number): P3 => [sx * d, h, sz * d], line = curve([at(16.5, FOOT - 2), at(11, FOOT + 5), at(7.4, FOOT + 19), at(6.6, FOOT + 33), at(11.5, y - 17), at(out * 0.58, y - 6.5), at(out * 0.9, y - 1.6), at(out, y + r * 0.02)], 22);
    for (let k = 0; k + 1 < line.length; k++) { const w = (t: number) => (t < 0.2 ? 3.3 - 2 * t : 2.9 - 1.3 * (t - 0.2) / 0.8); parts.push(capsule(line[k], line[k + 1], w(k / 22), w((k + 1) / 22))); }
  }
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + 0.3; parts.push(capsule([Math.sin(a) * 18.5, FOOT - 1.4, Math.cos(a) * 18.5], [Math.sin(a) * 10, FOOT + 6.5, Math.cos(a) * 10], 1.5, 2)); }
  b.clay(fuse(3.4, ...parts).uneven(0.12, 7, 3), (_, y) => ({ ...IVORY, color: y < FOOT + 4 ? 0xe2c9a0 : 0xefdfc0 }), { cell: 1, error: 0.05, bump: 1 });
}

/** Plates of glass and old copper between ribs of bronze. */
export function cups(b: Builder): void {
  for (const { x, y, z, r, yaw, lean } of CUPS) b.at([x, y, z], yaw, () => {
    const line = side(r), n = r > 26 ? 24 : 20, up = (u: number): P2 => { const t = u * (line.length - 1), i = Math.min(line.length - 2, Math.floor(t)), f = t - i; return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]; };
    for (let k = 0; k < n; k++) for (let q = 1; q < line.length - 1; q++) {
      const tone = b.random(), color = tone < 0.1 ? 0x54aebb : tone < 0.5 ? 0x0f82a0 : tone < 0.85 ? 0x1890aa : 0x0c6f90;
      b.sheet((u, v) => { const a = ((k + v) / n) * TAU, [p, h] = up((q + u) / (line.length - 1)); return [Math.sin(a) * p, h - 0.35 * Math.sin(v * Math.PI) * (p / r), Math.cos(a) * p]; }, 2, 3, 0.14, { color, kind: 'cloth', wear: -0.25 });
    }
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU, big = k % 2 === 0; b.tube(line.map(([p, h]) => [Math.sin(a) * p, h - 0.12, Math.cos(a) * p] as P3), big ? 0.3 : 0.17, 5, BRONZE, false); }
    for (const q of [2, 3, 4, 5]) { const [p, h] = line[q]; b.tube(Array.from({ length: n * 2 + 1 }, (_, k) => [Math.sin((k / n / 2) * TAU) * p, h - 0.05, Math.cos((k / n / 2) * TAU) * p] as P3), q === 5 ? 0.42 : 0.16, 6, q === 5 ? { ...BRONZE, color: 0xb98a55 } : BRONZE, false); }
    // The end of the arm holds it like a hand.
    b.clay(fuse(0.6, lathe(outline([[-1, -r * 0.1], [r * 0.055, -r * 0.1], [r * 0.09, 0], [r * 0.17, r * 0.055], [r * 0.12, r * 0.07], [-1, r * 0.06]]))), IVORY, { cell: 0.5, error: 0.04 });
  }, lean);
}

/** Water that falls from the rims, thin, down to the terraces. In the frame of the collector. */
export const THREADS: readonly { from: P3; to: number; wide: number }[] = CUPS.flatMap(({ x, y, z, r, yaw, lean }, k) => (k ? [-0.75, 0.85] : [0.5, 2.6, 4.4]).map((turn, n) => {
  const a = yaw + (k ? turn : turn), rim = r * 0.99, up = r * 0.36 - (k ? Math.sin(lean) * r * Math.cos(turn) : 0), px = x + Math.sin(a) * rim, pz = z + Math.cos(a) * rim, far = Math.hypot(px, pz);
  return { from: [px, y + up - 0.4, pz] as P3, to: far < TERRACES[1].r ? FOOT + 0.3 : far < TERRACES[0].r ? 7.3 : -2, wide: n ? 0.9 : 1.3 };
}));

/** Arcades one above the other, with their balconies, their basins and their cisterns. */
export function terraces(b: Builder): void {
  TERRACES.forEach(({ r, y, h }, level) => {
    const n = level ? 26 : 38, w = (TAU * r) / n, back = r - 4.6;
    b.lathe([[back, y - 3], [back, y + h]], 48, { color: 0xb98d64, kind: 'plaster', wear: 0.25 });
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      b.at([Math.sin(a) * r, y, Math.cos(a) * r], a, () => {
        b.stamp(`arcade ${level} ${k % 3}`, (s) => {
          const mouth = archway(w * 0.66, h * 0.72);
          s.clay(carve(0.12, box(w + 0.5, h + 3, 1.5, 0.12).at(0, -3, -0.75), prism(mouth, -4, 2)).wobble(0.05, 2.5, k).uneven(0.03, 0.9, k, 2), { color: level ? 0xe9cf9f : 0xe0be88 }, { cell: 0.3, error: 0.02, zones: [{ in: box(w * 2, 1.1, 8).at(0, -0.25, 0), look: { color: HUE.foot } }] });
          s.at([0, h - 0.05, 0.1], 0, () => { s.box(w + 0.1, 0.36, 2, { color: 0xf0dcb4, kind: 'stone', wear: 0.1 }); s.at([0, 0.9, 0.62], 0, () => s.box(w + 0.1, 0.2, 0.46, { color: HUE.foot, kind: 'terracotta' })); s.at([0, 0.36, 0.62], 0, () => s.box(w + 0.1, 0.56, 0.28, { color: 0xe9cf9f })); });
        });
        if (k % 5 === 2) b.at([w * 0.5, h * 0.93, 0.12], 0, () => banner(b, 1.4, 4, HUE.red));
        if (k % 3 === 1) b.at([0, h + 1.2, 0.5], 0, () => foliage(b, [{ at: [0, 0, 0], r: 0.9 }, { at: [w * 0.3, -0.4, 0.3], r: 0.7 }], { flower: k % 2 ? 0.5 : 0.1, leaf: 0.4, thick: 0.5 }));
        if (k % 4 === 0) b.lamp([0, h * 0.5, -1.8], 8, 1);
      });
    }
    // The floor of the terrace.
    b.lathe([[r + 0.2, y + h], [TERRACES[level + 1] ? TERRACES[level + 1].r - 6 : 2, y + h + 0.02]], 64, { color: 0xc79a78, kind: 'paving' });
  });
  // Cisterns with their domes of copper, in twos and threes.
  for (const [a, r, size] of [[2.72, 45, 5.2], [2.42, 45.5, 3.8], [3.5, 45, 5.6], [3.86, 45.5, 3.6], [4.6, 45, 5], [1.5, 45, 5.4], [0.4, 45, 4.6], [5.6, 45, 5]]) b.at([Math.sin(a) * r, TERRACES[1].y, Math.cos(a) * r], a, () => {
    b.lathe([[size, 0], [size, size * 0.62], [size * 1.06, size * 0.64], [size * 1.06, size * 0.74], [size * 0.96, size * 0.8], [size * 0.86, size * 1.05], [size * 0.62, size * 1.3], [size * 0.28, size * 1.44], [size * 0.16, size * 1.46], [size * 0.16, size * 1.62], [0, size * 1.7]], 28, { color: 0x4f9f8c, kind: 'copper', wear: 0.2 });
    for (let k = 0; k < 14; k++) { const t = (k / 14) * TAU; b.tube([[0.96, 0.8], [0.86, 1.06], [0.62, 1.31], [0.28, 1.45]].map(([p, h]) => [Math.sin(t) * p * size, h * size, Math.cos(t) * p * size] as P3), 0.09, 4, BRONZE, false); }
    b.lathe([[size * 1.02, size * 0.2], [size * 1.02, size * 0.3]], 28, BRONZE);
  });
  // The petals of brick at the foot of the trunk.
  for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU; b.at([Math.sin(a) * 21, FOOT, Math.cos(a) * 21], a, () => b.slab(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return [Math.cos(t) * 3.5, Math.sin(t) * 3.4] as P2; }), 0.8, { color: k % 2 ? 0xefdfc0 : 0xb4553c, kind: 'terracotta', bevel: 0.12 }), -0.5); }
  b.lathe([[22.5, FOOT - 0.2], [22.5, FOOT + 1.2], [21.6, FOOT + 1.3], [21.4, FOOT + 0.5]], 48, { color: 0xe9cf9f, kind: 'stone' });
  // Toward the street: the water comes down by three basins.
  b.at([0, 0, 0], Math.PI, () => {
    for (const [z, y, w] of [[31, FOOT, 9], [44, 7, 13], [60, -0.6, 17]] as const) {
      b.at([0, y, z], 0, () => { b.clay(carve(0.15, cylinder(w / 2, 1.5, 0.2), cylinder(w / 2 - 0.7, 2).at(0, 0.6, 0)), IVORY, { cell: 0.3, error: 0.03 }); b.at([0, 1.15, 0], 0, () => b.lathe([[w / 2 - 0.65, 0], [0, 0.02]], 24, { color: 0x2f9fa3, kind: 'water', ghost: true })); });
      b.sheet((u, v) => [(u - 0.5) * w * 0.36, y + 1.3 - (y - (y > 10 ? 7 : -0.6)) * Math.max(0, v) ** 1.6 * (y > 0 ? 1 : 0.1), z + w * 0.5 + v * 1.6], 6, 8, 0.1, { color: 0xbfe9ea, kind: 'water', ghost: true });
    }
    for (const s of [-1, 1]) { main(b, [[s * 14, 1.2, 58], [s * 14, 8.6, 58], [s * 14, 8.6, 47], [s * 17, 14.4, 38], [s * 17, 14.4, 24]], 0.8, { every: 6 }); climber(b, [[s * 9, 6.5, 55], [s * 10, 4, 55], [s * 10, 2, 55.2]], { flower: 0.6, r: 1.1 }); }
  });
}

/** One bay of the aqueduct that rings the old town, along x. The town lives under it. */
export const RING = { r: 250, bays: 56, h: 17.5 } as const;
export function bay(b: Builder): void {
  const w = (TAU * RING.r) / RING.bays, { h } = RING, mouth = archway(w * 0.72, h * 0.74);
  b.clay(carve(0.3, fuse(0.2, box(w + 0.4, h + 4, 5.4, 0.2).at(0, -4, 0), ...[-1, 1].map((s) => box(4.2, h + 5, 7, 0.4).at((s * w) / 2, -4, 0))), prism(mouth, -8, 8), box(w * 0.72, 6, 16, 0).at(0, -5, 0)).wobble(0.12, 5, 2).uneven(0.06, 1.4, 4, 2), { color: 0xe3c391, wear: 0.15 }, { cell: 0.45, error: 0.04, zones: [{ in: box(w * 2, 7.2, 20).at(0, -4, 0).uneven(0.35, 1.6, 5, 2), look: { color: HUE.foot, wear: 0.2 } }] });
  for (const s of [-1, 1]) b.at([0, h - 0.1, s * 2.7], 0, () => { b.box(w + 0.1, 0.5, 0.9, { color: 0xf0dcb4, kind: 'stone', wear: 0.15 }); b.at([0, 0.5, 0], 0, () => b.box(w + 0.1, 0.7, 0.5, { color: 0xe3c391 })); });
  b.at([0, h + 0.35, 0], 0, () => b.box(w + 0.1, 0.1, 4.6, { color: 0x2f7fc0, kind: 'water', ghost: true }));
  b.at([0, h + 1.5, 2.6], 0, () => b.tube([[-w / 2, 0, 0], [w / 2, 0, 0]], 0.55, 10, { color: HUE.water, kind: 'metal', wear: 0.2 }));
  for (const x of [-w / 2 + 0.4, -w / 6, w / 6]) b.at([x, h + 1.5, 2.6], 0, () => b.tube([[-0.2, 0, 0], [0.2, 0, 0]], 0.78, 10, { color: 0x274a88, kind: 'metal', wear: 0.3 }));
}
/** The bay the street goes through: its flags, its lamps, its flowers. */
export function gate(b: Builder): void {
  bay(b);
  const w = (TAU * RING.r) / RING.bays;
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) for (const z of [-1, 1]) b.at([x, RING.h - 2.2, z * 3.65], z > 0 ? 0 : Math.PI, () => banner(b, 2.3, 7.5, HUE.red));
  climber(b, [[-6, RING.h - 1.5, 2.9], [-7.4, RING.h - 4, 3.1], [-8, RING.h - 7.5, 3.1]], { flower: 0.6, r: 1 });
  b.at([0, RING.h, 0], 0, () => coping(b, 4, 0.8, 0.3));
  b.lamp([0, 8, 0], 14, 1.2);
}

/** A length of the walls that hold the terraces of the hill: 12 m, the earth behind it, its top at y = 0. */
export function hold(b: Builder): void {
  const h = 4.4, niche = archway(2.1, 2.6);
  b.clay(carve(0.12, box(12.5, h + 1.4, 1.5, 0.15).at(0, -h - 1.2, -0.5), ...[-4, 0, 4].map((x) => prism(niche, -0.35, 2).at(x, -h + 0.3, 0))).wobble(0.09, 3, 5).uneven(0.05, 0.9, 6, 2), { color: 0xdcb883, wear: 0.2 }, { cell: 0.3, error: 0.03, zones: [{ in: box(14, 1.6, 6).at(0, -h - 1, 0).uneven(0.2, 1.4, 3, 2), look: { color: HUE.foot, wear: 0.25 } }] });
  b.at([0, 0.12, -0.35], 0, () => b.box(12.5, 0.24, 1.3, { color: HUE.foot, kind: 'terracotta', wear: 0.2 }));
  foliage(b, [[-5, 0.9], [-3.6, 0.6], [1.4, 0.8], [2.6, 1.1], [5.2, 0.7]].map(([x, r]) => ({ at: [x, 0.15 - r * 0.2, 0.2] as P3, r })), { leaf: 0.5, thick: 0.3, flower: 0.35 });
}
