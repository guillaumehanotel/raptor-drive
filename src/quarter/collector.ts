import { archway, box, capsule, carve, cylinder, fuse, lathe, outline, prism, type Shape } from '../architecture/clay/sdf';
import { coping } from '../architecture/clay/masonry';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { banner, climber, foliage, HUE, main } from './fittings';
import { COURT } from './plan';
import { quads, type Quad } from './quads';
import { veil } from './ramparts';

const TAU = Math.PI * 2, IVORY: Look = { color: 0xefdfc0, kind: 'stone', wear: 0.02 }, BRONZE: Look = { color: 0x9a6b40, kind: 'copper', wear: 0.1 };
/** m above the foot of the town's hill, where the trunk stands: the three rings under it, each a little lower and closer than the one before. */
export const TERRACES = [{ r: 54, y: 0, h: 5.2 }, { r: 42, y: 5.2, h: 4.4 }, { r: 31.5, y: 9.6, h: 3.4 }] as const;
const FOOT = 13, TALL = 96;
interface Cup { x: number; y: number; z: number; r: number; yaw: number; lean: number }
/** The highest in the middle, five about it at four heights: never two alike. The two at its sides are low: whoever walks up the street has a whole one before him. */
export const CUPS: readonly Cup[] = [
  { x: 0, y: FOOT + TALL * 0.83, z: 0, r: 30, yaw: 0, lean: 0 },
  ...[[3.62, 49, 0.69, 27], [2.42, 52, 0.73, 29], [1.3, 49, 0.4, 25], [-0.15, 45, 0.71, 23], [-1.42, 50, 0.47, 25]].map(([a, out, up, r]) => ({ x: Math.sin(a) * out, y: FOOT + TALL * up, z: Math.cos(a) * out, r, yaw: a, lean: 0.13 })),
  // A young one, low: whoever stands at the foot of the climb sees it whole, over the domes.
  { x: Math.sin(-1) * 44, y: FOOT + TALL * 0.14, z: Math.cos(-1) * 44, r: 15.5, yaw: -1, lean: 0.13 },
];
/** From stem to rim: a flower that opens, then lies almost flat. */
const side = (r: number): P2[] => [[r * 0.07, -r * 0.02], [r * 0.13, r * 0.045], [r * 0.27, r * 0.115], [r * 0.5, r * 0.19], [r * 0.75, r * 0.26], [r, r * 0.36]];

/** The trunk and its arms, one clay: the ribs of each arm go down to the ground as roots. */
export function trunk(b: Builder): void {
  const parts: Shape[] = [lathe(outline([[-1, FOOT - 2], [15, FOOT - 2], [12.4, FOOT + 1.5], [9, FOOT + 9], [7, FOOT + 20], [6, FOOT + 36], [5, FOOT + 52], [3.4, FOOT + 66], [2.4, FOOT + TALL * 0.835], [-1, FOOT + TALL * 0.835]]))];
  for (const { x, y, z, r } of CUPS.slice(1)) {
    const out = Math.hypot(x, z), sx = x / out, sz = z / out, at = (d: number, h: number): P3 => [sx * d, h, sz * d], fork = Math.min(FOOT + 33, y - 23), line = y < FOOT + 20 ? curve([at(5, FOOT + 1), at(10, FOOT + 3.4), at(17, y - 7.6), at(out * 0.6, y - 5), at(out * 0.88, y - 1.8), at(out, y + r * 0.02)], 22) : curve([at(16.5, FOOT - 2), at(11, FOOT + 5), at(7.4, Math.min(FOOT + 19, fork - 7)), at(6.6, fork), at(11.5, y - 17), at(out * 0.58, y - 6.5), at(out * 0.9, y - 1.6), at(out, y + r * 0.02)], 22);
    for (let k = 0; k + 1 < line.length; k++) { const w = (t: number) => (t < 0.2 ? 3.3 - 2 * t : 2.9 - 1.3 * (t - 0.2) / 0.8) * (r < 20 ? 0.68 : 1); parts.push(capsule(line[k], line[k + 1], w(k / 22), w((k + 1) / 22))); }
  }
  // The roots cross the last terrace and close on its edge, all but where the water passes.
  for (const [k, out] of [32.6, 25, 33, 27.5, 32.4, 24, 33.2, 28, 32.6, 26, 32.8].entries()) {
    const a = COURT.yaw + 0.42 + (k / 10) * (TAU - 0.84), turn = 0.16 * Math.sin(k * 2.3), at = (d: number, h: number, by = 0): P3 => [Math.sin(a + by) * d, FOOT + h, Math.cos(a + by) * d], over = out > 31;
    const line = curve([at(7.5, 13), at(10.5, 6), at(15.5, 1.9, turn * 0.3), at(out * 0.72, 0.75, turn), at(out - (over ? 1.6 : 0), over ? 0.75 : 0.1, turn * 1.2), ...(over ? [at(out - 0.1, -0.9, turn * 1.2), at(out + 0.05, -3.4, turn * 1.3)] : [])], 16);
    for (let i = 0; i + 1 < line.length; i++) { const w = (t: number) => 2.1 * (1 - t) ** 1.3 + 0.42 + 0.35 * (1 - t); parts.push(capsule(line[i], line[i + 1], w(i / 16), w((i + 1) / 16))); }
  }
  b.clay(fuse(2.2, ...parts).uneven(0.12, 7, 3), (_, y) => ({ ...IVORY, color: y < FOOT + 4 ? 0xe2c9a0 : 0xefdfc0 }), { cell: 1, error: 0.05, bump: 1 });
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

/** Water that falls from the rims, one from each cup, into a basin of the first ring; that of the highest feeds the falls of the forecourt. In the frame of the collector. */
export const THREADS: readonly { from: P3; to: number; wide: number }[] = CUPS.map(({ x, y, z, r, yaw, lean }, k) => {
  const rim = r * 0.985, out = Math.hypot(x, z), land = 48.4, turn = k ? Math.acos((land * land - out * out - rim * rim) / (2 * out * rim)) * (k % 2 ? 1 : -1) : 0, a = k ? yaw + turn : COURT.yaw, up = r * 0.36 - Math.sin(lean) * r * Math.cos(turn);
  return { from: [x + Math.sin(a) * rim, y + up - 0.5, z + Math.cos(a) * rim] as P3, to: k ? TERRACES[1].y + 0.95 : FOOT + 0.9, wide: k ? 4 : 3.6 };
});

/** Where the falls strike, and the mist they raise: the frame of the town, y in the world. */
export const SPRAYS: readonly { at: P3; wide: number; tall: number }[] = ([[0, 25.0, 64.1, 1.5, 1.5], [0, 20.7, 68.3, 2.5, 2.7], [0, 20.8, 68.0, 1.8, 3.6]] as const).map(([x, y, z, wide, tall]) => ({ at: [x * Math.cos(COURT.yaw) + z * Math.sin(COURT.yaw), y, z * Math.cos(COURT.yaw) - x * Math.sin(COURT.yaw)] as P3, wide, tall }));

/** Three rings of arcades, each on the shoulders of the other, with their balustrades, their basins and their cisterns. */
export function terraces(b: Builder): void {
  const STONE: Look = { color: 0xe6cb98, wear: 0.12 }, DARK: Look = { color: 0x5f4030, wear: 0.3, bevel: 0 }, turn = COURT.yaw;
  TERRACES.forEach(({ r, y, h }, level) => {
    const n = [48, 38, 28][level], w = (TAU * r) / n, tint = [0xe3c08a, 0xe9cf9f, 0xefdab2][level], inner = TERRACES[level + 1]?.r ?? 12;
    // Behind the arches, the dark.
    b.lathe([[r - 2.6, y - 0.4], [r - 2.6, y + h]], 48, DARK);
    for (let k = 0; k < n; k++) {
      // One bay in four or so is not an arch: a pair of small ones, a wall with a round window, a wall and its banner.
      const a = turn + (k / n) * TAU, roll = (k * 7 + level * 3) % 11, kind = k === 0 ? 'arch' : roll === 3 || roll === 8 ? 'pair' : roll === 5 ? 'round' : roll === 10 ? 'blind' : 'arch';
      b.at([Math.sin(a) * r, y, Math.cos(a) * r], a, () => {
        b.stamp(`ring ${level} ${kind}`, (s) => {
          const mouths = kind === 'arch' ? [prism(archway(w * 0.64, h * 0.72), -4, 2)] : kind === 'pair' ? [-1, 1].map((d) => prism(archway(w * 0.27, h * 0.56, d * w * 0.2), -4, 2)) : kind === 'round' ? [cylinder(h * 0.17, 5).at(0, h * 0.56, 2.5, 0, -Math.PI / 2)] : [prism(archway(w * 0.4, h * 0.5), -0.35, 2)];
          s.clay(carve(0.1, box(w + 0.4, h + (level ? 0.4 : 3), 1.3, 0.1).at(0, level ? -0.4 : -3, -0.65), ...mouths).wobble(0.05, 2.5, k).uneven(0.03, 0.9, k, 2), { ...STONE, color: tint }, { cell: 0.24, error: 0.018, zones: [{ in: box(w * 2, 0.95, 8).at(0, -0.25, 0), look: { color: HUE.foot } }] });
          if (kind === 'arch') for (const d of [-1, 1]) s.at([d * w * 0.4, h * 0.36, 0.02], 0, () => s.box(w * 0.18, 0.18, 0.3, { color: HUE.foot, kind: 'terracotta', bevel: 0.04 }));
          // Its string of brick, the balustrade over it.
          s.at([0, h - 0.28, 0.02], 0, () => s.box(w + 0.1, 0.26, 0.42, { color: HUE.foot, kind: 'terracotta', bevel: 0.05 }));
          s.clay(carve(0.05, box(w + 0.1, 1.05, 0.42, 0.04).at(0, h - 0.05, -0.12), ...[-1.5, -0.5, 0.5, 1.5].map((d) => prism(archway(w * 0.13, 0.56), -2, 2).at((d * w) / 4, h + 0.18, 0))), { ...STONE, color: 0xf0dcb4 }, { cell: 0.14, error: 0.014 });
          s.at([0, h + 0.96, -0.12], 0, () => s.box(w + 0.1, 0.17, 0.62, { color: HUE.foot, kind: 'terracotta', bevel: 0.05 }));
        });
        if (kind === 'blind') b.at([-0.75, h * 0.96, 0.32], Math.PI / 2, () => banner(b, 1.4, h * 0.72, HUE.red));
        if (k && (k * 5 + level) % 13 < 3) b.at([0, h + 0.9, -0.2], 0, () => foliage(b, [-0.5, -0.17, 0.17, 0.5].map((d) => ({ at: [d * w, b.between(0, 0.4), b.between(-0.2, 0.3)] as P3, r: b.between(0.6, 0.95) })), { flower: k % 3 ? 0.5 : 0.08, leaf: 0.4, thick: 0.75 }));
        if (kind === 'arch' && k % 2 === 0) b.lamp([0, h * 0.5, -1.6], 7, 1);
      });
    }
    b.lathe([[r - 0.1, y + h + 0.03], [inner - 1, y + h + 0.05]], 64, { color: 0xc79a78, kind: 'paving' });
  });
  // The cisterns of the company on the first ring, in twos and threes, never where a fall comes down.
  const lands = THREADS.slice(1).map(({ from: [x, , z] }) => Math.atan2(x, z)), apart = (a: number, c: number) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
  for (const [da, size] of [[0.33, 4.4], [0.56, 3.4], [-0.36, 4.2], [-0.62, 3.6], [1.25, 4.3], [1.5, 3.4], [-1.35, 4.2], [2.2, 4.4], [-2.1, 3.6], [-2.35, 4.4], [2.9, 4]]) {
    let a = turn + da;
    for (const land of lands) if (apart(a, land) < 0.17) a += (apart(a + 0.05, land) > apart(a, land) ? 1 : -1) * (0.18 - apart(a, land));
    b.at([Math.sin(a) * 48, TERRACES[1].y, Math.cos(a) * 48], a, () => {
      b.lathe([[size * 1.08, 0], [size * 1.08, 0.6], [size, 0.62]], 28, { color: HUE.foot, kind: 'terracotta' });
      b.lathe([[size, 0.5], [size, size * 0.62], [size * 1.06, size * 0.64], [size * 1.06, size * 0.74], [size * 0.96, size * 0.8], [size * 0.86, size * 1.05], [size * 0.62, size * 1.3], [size * 0.28, size * 1.44], [size * 0.16, size * 1.46], [size * 0.16, size * 1.62], [0, size * 1.7]], 28, { color: 0x4f9f8c, kind: 'copper', wear: 0.2 });
      for (let k = 0; k < 14; k++) { const t = (k / 14) * TAU; b.tube([[0.96, 0.8], [0.86, 1.06], [0.62, 1.31], [0.28, 1.45]].map(([p, h]) => [Math.sin(t) * p * size, h * size, Math.cos(t) * p * size] as P3), 0.09, 4, BRONZE, false); }
      b.lathe([[size * 1.02, size * 0.3], [size * 1.02, size * 0.4]], 28, BRONZE);
    });
  }
  // A basin of stone under each fall.
  for (const { from: [x, , z] } of THREADS.slice(1)) b.at([x, TERRACES[1].y, z], 0, () => basin(b, 3.1, 1.15));
  // The highest feeds the falls of the street: a basin, then a race across each terrace and over its edge.
  b.at([0, 0, 0], turn, () => {
    b.at([0, FOOT, CUPS[0].r * 0.985], 0, () => basin(b, 2.45, 1.1));
    for (const [z0, z1, y, tall, drop] of [[32.7, 42.35, 9.6, 0.8, 4.5], [43.2, 54.4, 5.2, 0.85, 4.75], [55, 59.2, 0.05, 1.14, 0]] as const) {
      const long = z1 - z0, middle = (z0 + z1) / 2;
      for (const s of [-1, 1]) b.at([s * 1.62, y, middle], 0, () => { b.box(0.5, tall + 0.16, long, { ...IVORY, bevel: 0.08 }); b.at([0, tall + 0.1, 0], 0, () => b.box(0.62, 0.16, long + 0.1, { color: HUE.foot, kind: 'terracotta', bevel: 0.05 })); });
      b.at([0, y - 0.1, middle], 0, () => b.box(3.2, tall - 0.12, long + 0.3, { ...IVORY, bevel: 0.06 }));
      b.at([0, y + tall, middle + 0.1], 0, () => b.box(2.74, 0.02, long, { color: 0x3fb8bd, kind: 'water', ghost: true, bevel: 0 }));
      if (drop) b.at([0, y + tall + 0.02, z1 + 0.2], 0, () => veil(b, 2.5, drop, 0.75));
    }
    b.at([0, FOOT + 0.88, 31.95], 0, () => veil(b, 2, 3.6, 0.85));
  });
  // The mains of the company: from its cisterns down each ring to the bowl of the street.
  b.at([0, 0, 0], turn, () => { for (const s of [-1, 1]) { main(b, [[s * 14.4, 6.1, 45.8], [s * 9, 6.1, 46.5], [s * 7.2, 6.1, 53.2], [s * 7.2, 6.1, 54.9], [s * 7.2, 0.75, 54.9], [s * 7.2, 0.75, 56.4], [s * 3.35, 0.75, 57.4], [s * 3.35, 0.65, 59.4]], 0.3, { every: 5 }); climber(b, [[s * 9.6, 5.9, 54.2], [s * 10.3, 4, 54.4], [s * 10, 2, 54.4]], { flower: 0.6, r: 0.8 }); } });
}
/** A round basin of thick stone, a red foot, its water. */
function basin(b: Builder, r: number, h: number): void {
  b.lathe([[r - 0.1, -0.2], [r, 0], [r, h * 0.36]], 30, { color: HUE.foot, kind: 'stone', wear: 0.15 });
  b.lathe([[r, h * 0.36], [r, h * 0.7], [r + 0.16, h * 0.8], [r + 0.16, h * 0.96], [r + 0.06, h], [r - 0.42, h], [r - 0.5, h * 0.9], [r - 0.5, h * 0.4]], 30, IVORY);
  b.at([0, h * 0.8, 0], 0, () => b.lathe([[r - 0.45, 0], [0, 0.01]], 26, { color: 0x3fb8bd, kind: 'water', ghost: true }));
}

/** One bay of the aqueduct that rings the old town, along x. The town lives under it. */
export const RING = { r: 250, bays: 56, h: 17.5 } as const;
export function bay(b: Builder): void {
  const w = (TAU * RING.r) / RING.bays, { h } = RING, mouth = archway(w * 0.72, h * 0.74);
  // Great stones, the same from one pier to the next: what one sees between them is the mortar. A red foot, and the wedges of the arch.
  b.clay(carve(0.2, fuse(0.1, box(w + 0.4, h + 4, 5.4, 0.15).at(0, -4, 0), ...[-1, 1].map((s) => box(4.2, h + 5, 7, 0.25).at((s * w) / 2, -4, 0))), prism(mouth, -8, 8), box(w * 0.72, 6, 16, 0).at(0, -5, 0)).uneven(0.03, 1.4, 4, 2), { color: 0xb08d5f, kind: 'stone', wear: 0.1 }, { cell: 0.45, error: 0.04, zones: [{ in: box(w * 2, 7.2, 20).at(0, -4, 0), look: { color: 0x9c4f38, kind: 'stone', wear: 0.2 } }] });
  stones(b, w);
  const R = (w * 0.72) / 2, spring = h * 0.74 - R, wedges = b.far ? 13 : 19;
  for (const s of [-1, 1]) for (let k = 0; k < wedges; k++) { const a = ((k + 0.5) / wedges) * Math.PI, key = k === (wedges - 1) / 2; b.at([-Math.cos(a) * R, spring + Math.sin(a) * (R - 0.12), s * 2.72], 0, () => b.box(((R + 0.4) * Math.PI) / wedges - 0.12, key ? 1.75 : 1.3 + 0.12 * (k % 2), 0.5, { color: key ? HUE.foot : k % 2 ? 0xecd0a0 : 0xdfbd88, kind: 'stone', wear: 0.15, bevel: b.far ? 0 : 0.07 }), 0, Math.PI / 2 - a); }
  for (const s of [-1, 1]) b.at([0, h - 0.1, s * 2.7], 0, () => { b.box(w + 0.1, 0.5, 0.9, { color: 0xf0dcb4, kind: 'stone', wear: 0.15 }); b.at([0, 0.5, 0], 0, () => b.box(w + 0.1, 0.7, 0.5, { color: 0xe3c391 })); });
  b.at([0, h + 0.35, 0], 0, () => b.box(w + 0.1, 0.1, 4.6, { color: 0x2f7fc0, kind: 'water', ghost: true }));
  b.at([0, h + 1.5, 2.6], 0, () => b.tube([[-w / 2, 0, 0], [w / 2, 0, 0]], 0.55, 10, { color: HUE.water, kind: 'metal', wear: 0.2 }));
  for (const x of [-w / 2 + 0.4, -w / 6, w / 6]) b.at([x, h + 1.5, 2.6], 0, () => b.tube([[-0.2, 0, 0], [0.2, 0, 0]], 0.78, 10, { color: 0x274a88, kind: 'metal', wear: 0.3 }));
}
/** The faces of a bay, stone by stone: a drawing on the wall is lost at sixty metres, a stone is not. From afar only their faces are left. */
function stones(b: Builder, w: number): void {
  const { h } = RING, tall = 1.24, foot = 3.2, R = w * 0.36, spring = h * 0.74 - R, pier = w / 2 - 2.1, rows = Math.floor((h + 0.9 + 0.1) / tall), dice = (k: number, row: number) => { const v = Math.sin(k * 12.9898 + row * 78.233) * 43758.5453; return v - Math.floor(v); };
  const faces: Quad[] = [], lay = (x0: number, x1: number, row: number, z: number, side: number, k: number) => {
    const y = row * tall - 0.52, own = dice(k, row);
    // (The last course is under the channel: what leaks has browned it.)
    if (x1 - x0 < 0.3) return;
    const red = y + tall / 2 < foot, color = tint(red ? 0xb45f43 : row >= rows - 1 ? 0xc79f6c : 0xdcb985, own);
    if (b.far) { const u = side * (x0 + 0.05), v = side * (x1 - 0.05), low = y + 0.05, high = y + tall - 0.05, out = side * (z + 0.1); faces.push({ at: [[u, low, out], [v, low, out], [v, high, out], [u, high, out]], way: [0, 0, side], color, kind: 'stone' }); return; }
    b.at([side * (x0 + x1) / 2, y + tall / 2, side * z], side > 0 ? 0 : Math.PI, () => b.slab(rectangle(x1 - x0 - 0.09, tall - 0.09), 0.1, { color, kind: 'stone', wear: 0.12, bevel: 0.05, front: true, ghost: true }));
  };
  for (const side of [-1, 1]) for (let row = 0; row < rows; row++) {
    // The piers: two halves and one whole in turn. The bay beside draws the other half, of the same colour.
    for (const s of [-1, 1]) { const cut = row % 2 ? 1.25 : 0, put = (from: number, to: number, k: number) => (s > 0 ? lay(w / 2 - to, w / 2 - from, row, 3.46, side, k) : lay(-w / 2 + from, -w / 2 + to, row, 3.46, side, k)); if (cut) put(-0.045, cut, 60); put(cut, 2.1, 61); }
    // Between them, cut along the wedges.
    const low = Math.max(0, row * tall - 0.4 - spring), out = R + 1.42, open = low < out ? Math.sqrt(out * out - low * low) : 0, shift = row % 2 ? 1.05 : 0;
    for (let k = 0, x = -pier - shift; x < pier; k++) { const long = 1.75 + 0.7 * dice(k, row + 40), x0 = Math.max(-pier, x), x1 = Math.min(pier, x + long); x += long; if (x0 < -open) lay(x0, Math.min(x1, -open), row, 2.66, side, k); if (x1 > open) lay(Math.max(x0, open), x1, row, 2.66, side, k + (x0 < -open ? 30 : 0)); }
  }
  if (faces.length) b.paste(quads(faces));
}
/** A little lighter or darker, a little warmer or greyer: `t` 0..1. */
function tint(hex: number, t: number): number { const k = 0.84 + 0.26 * t, warm = ((t * 7) % 1) * 0.07 - 0.035, c = (v: number, by: number) => Math.min(255, Math.round(v * (k + by))); return (c(hex >> 16, warm) << 16) | (c((hex >> 8) & 255, 0) << 8) | c(hex & 255, -warm); }
/** The bay the street goes through: its flags, its lamps, its flowers. */
export function gate(b: Builder): void {
  bay(b);
  const w = (TAU * RING.r) / RING.bays;
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) for (const z of [-1, 1]) b.at([x, RING.h - 2.2, z * 3.65], z > 0 ? 0 : Math.PI, () => banner(b, 2.3, 7.5, HUE.red));
  climber(b, [[-6, RING.h - 1.5, 2.9], [-7.4, RING.h - 4, 3.1], [-8, RING.h - 7.5, 3.1]], { flower: 0.6, r: 1 });
  b.at([0, RING.h, 0], 0, () => coping(b, 4, 0.8, 0.3));
  // It stands 3 m out of the ring: of the two bays beside it, half a pier and its flank are bare from the street.
  for (const s of [-1, 1]) { const a = (s * TAU) / RING.bays; b.at([Math.sin(a) * RING.r, 0, Math.cos(a) * RING.r - RING.r - 3], a, () => pierEnd(b, (-s * w) / 2, -s)); }
  b.lamp([0, 8, 0], 14, 1.2);
}
/** The stones of a pier that no other bay stands against: the half past `x0`, toward `out`, and its flank. Same courses as `stones`. */
function pierEnd(b: Builder, x0: number, out: number): void {
  const tall = 1.24, half = 2.1, rows = Math.floor((RING.h + 1) / tall), dice = (k: number, row: number) => { const v = Math.sin(k * 12.9898 + row * 78.233) * 43758.5453; return v - Math.floor(v); };
  const put = (at: P3, turn: number, long: number, row: number, k: number) => { const y = row * tall - 0.52; b.at([at[0], y + tall / 2, at[2]], turn, () => b.slab(rectangle(long - 0.09, tall - 0.09), 0.1, { color: tint(y + tall / 2 < 3.2 ? 0xb45f43 : row >= rows - 1 ? 0xc79f6c : 0xdcb985, dice(k, row)), kind: 'stone', wear: 0.12, bevel: 0.05, front: true, ghost: true })); };
  for (let row = 0; row < rows; row++) {
    const cut = row % 2 ? 1.25 : 0;
    for (const [from, to, k] of [[-0.045, cut, 60], [cut, half + 0.06, 61]]) if (to - from > 0.3) put([x0 + (out * (from + to)) / 2, 0, -3.46], Math.PI, to - from, row, k);
    const split = row % 2 ? -2.3 : -1.2;
    for (const [from, to, k] of [[-3.56, split, 62], [split, 0.4, 63]]) put([x0 + out * (half - 0.04), 0, (from + to) / 2], (out * Math.PI) / 2, to - from, row, k);
  }
}

/** A length of the walls that hold the terraces of the hill: 12 m, the earth behind it, its top at y = 0. */
export function hold(b: Builder): void {
  const h = 4.4, niche = archway(2.1, 2.6);
  b.clay(carve(0.12, box(12.5, h + 1.4, 1.5, 0.15).at(0, -h - 1.2, -0.5), ...[-4, 0, 4].map((x) => prism(niche, -0.35, 2).at(x, -h + 0.3, 0))).wobble(0.09, 3, 5).uneven(0.05, 0.9, 6, 2), { color: 0xdcb883, wear: 0.2 }, { cell: 0.3, error: 0.03, zones: [{ in: box(14, 1.6, 6).at(0, -h - 1, 0).uneven(0.2, 1.4, 3, 2), look: { color: HUE.foot, wear: 0.25 } }] });
  b.at([0, 0.12, -0.35], 0, () => b.box(12.5, 0.24, 1.3, { color: HUE.foot, kind: 'terracotta', wear: 0.2 }));
  foliage(b, [[-5, 0.9], [-3.6, 0.6], [1.4, 0.8], [2.6, 1.1], [5.2, 0.7]].map(([x, r]) => ({ at: [x, 0.15 - r * 0.2, 0.2] as P3, r })), { leaf: 0.5, thick: 0.3, flower: 0.35 });
}
