import * as THREE from 'three';
import { adobeShape, ground, painted, tinted, worn, type Adobe } from '../architecture/clay/masonry';
import { carve, ellipsoid, fuse, lathe, outline, prism, rule, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Clay, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE, timber } from './fittings';

/** Hardware of the post office, the Four Floors, the glass school and the house of the pots. Same frames as fittings.ts. */
const H = HUE, TAU = Math.PI * 2;
export const PAPER = 0xf3e6c8, DOWN = 0xfaf4e6, INK = 0x20160f;
const WOOD: Look = { color: H.wood, kind: 'wood', wear: 0.12 };

/** `adobe`, with the clean-edged paint of several hands over it: the first coat that holds a point wins. */
export function adobeWith(b: Builder, plan: Adobe, coats: { in: Shape; look: Look }[] = [], under: { in: Shape; look: Look }[] = []): void {
  const seed = Math.floor(b.random() * 997), { shape, scars, tools, trims } = adobeShape(plan, seed), { look, foot, reveal, trim, bare = { color: 0xb4553c, kind: 'brick' } as Look, cell = 0.08 } = plan, zones: NonNullable<Clay['zones']> = [...under];
  if (reveal && tools) zones.push({ in: tools.grow(0.012), look: reveal });
  if (trims && trim) zones.push({ in: trims.grow(0.012), look: trim });
  if (scars) zones.push({ in: scars, look: bare });
  if (foot) zones.push({ in: painted(foot.h, seed), look: foot.look });
  zones.push(...coats);
  b.clay(shape, look, { cell, error: cell * 0.09, zones, among: ground(), floor: -0.12 });
}
/** The stones of a flat arch drawn by `archway`: `w` wide, its top at `h`. */
export function archStones(b: Builder, w: number, h: number, rise: number, { tall = 0.24, deep = 0.3, out = 0.05, each = 0.34, look = { color: H.foot, kind: 'terracotta' } as Look }: { tall?: number; deep?: number; out?: number; each?: number; look?: Look } = {}): void {
  const half = w / 2, r = (half * half + rise * rise) / (2 * rise), centre = h - r, open = Math.asin(Math.min(1, half / r)), count = Math.max(5, Math.round((2 * open * r) / each) | 1), at = (a: number, by: number): P2 => [Math.sin(a) * (r + by), centre + Math.cos(a) * (r + by)];
  for (let k = 0; k < count; k++) {
    const a0 = -open + (k / count) * 2 * open + 0.006 / r, a1 = -open + ((k + 1) / count) * 2 * open - 0.006 / r, far = tall * b.between(0.93, 1.08);
    b.clay(worn(b, prism(outline([at(a0, 0), at(a1, 0), at(a1, far), at((a0 + a1) / 2, far), at(a0, far)]), -deep, out + b.between(-0.012, 0.014), 0.03), { bites: 4, deep: 0.035 }), { ...look, color: tinted(b, look.color) }, { cell: 0.055, error: 0.009, care: 0.3, bump: 0.06 });
  }
}

// --- Leaves of copper, water ---------------------------------------------------------------------------------------

/** A leaf of beaten copper that catches the dew: held at the origin, it reaches toward +z, hollow, its rim turned up. */
export function copperLeaf(b: Builder, long = 1.2, wide = 0.9, dip = 0.3): void {
  const form = (u: number, v: number): P3 => {
    const s = u * 2 - 1, t = v, half = (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.12 + 0.86 * t) ** 0.85) ** 0.75 * (1 + 0.05 * Math.sin(t * 34)), up = s * s * half * 0.62;
    return [s * half, up - dip * Math.sin(t * Math.PI * 0.62) + 0.02 * Math.cos(t * 34) * Math.abs(s), t * long];
  };
  b.sheet((u, v) => form(1 - u, v), 10, 16, 0.022, { color: 0x9fdcc6, kind: 'copper', wear: 0.2, ghost: true }, { color: 0x86c4ae, kind: 'copper', wear: 0.3 });
  const rib: Look = { color: H.oxide, kind: 'copper', ghost: true };
  b.tube(Array.from({ length: 12 }, (_, k) => { const [x, y, z] = form(0.5, k / 11); return [x, y - 0.035, z] as P3; }), (t) => 0.034 * (1 - 0.65 * t), 6, rib);
  for (const s of [-1, 1]) for (const v of [0.18, 0.36, 0.54, 0.7]) b.tube([0, 0.4, 0.8].map((q) => { const [x, y, z] = form(0.5 + s * q * 0.5, Math.min(1, v + q * 0.16)); return [x, y - 0.03, z] as P3; }), 0.013, 5, { ...rib, fine: true });
}
/** Water that falls, thin and straight. */
export function trickle(b: Builder, from: P3, down: number, r = 0.018): void {
  // Drops beside the thread: it is what one sees of it from the street.
  for (let k = 0; k < down * 9; k++) { const y = b.between(0.05, 1) * down, s = r * b.between(0.5, 0.95), a = b.random() * 6.3; b.at([from[0] + Math.cos(a) * r * 2.2, from[1] - y, from[2] + Math.sin(a) * r * 2.2], 0, () => b.lathe([[0, -s], [s * 0.8, -s * 0.3], [s * 0.6, s * 0.6], [0, s * 2.2]], 6, { color: 0xd4f2f0, kind: 'plain', ghost: true, fine: true })); }
  b.tube(Array.from({ length: 8 }, (_, k) => [from[0] + 0.006 * Math.sin(k * 2.1), from[1] - (down * k) / 7, from[2] + 0.02 * (k / 7)] as P3), (t) => r * (1 - 0.35 * t), 6, { color: 0xc2ecec, kind: 'plain', ghost: true });
}
/** A hanging line and its slack. */
export function rope(b: Builder, from: P3, to: P3, sag = 0.1, r = 0.011, color = 0x8a6a42): void {
  b.tube(Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t] as P3; }), r, 5, { color, kind: 'straw', ghost: true });
}

// --- Paper, down ---------------------------------------------------------------------------------------------------

const FLUFF: Look = { color: DOWN, kind: 'cloth', wear: -0.1, ghost: true, bevel: 0, front: true };
/** A flat star of down, facing +z. */
const star = (b: Builder, r: number, points: number, deep = 0.42, look = FLUFF): void => b.slab(Array.from({ length: points * 2 }, (_, k) => { const a = (k / points) * Math.PI, q = k % 2 ? r * deep : r; return [Math.cos(a) * q, Math.sin(a) * q] as P2; }), 0.012, look);
/** A dandelion clock of radius 1, centred: opaque enough to be white against the sky. `bare`: the share that the wind has taken, on the side of +x. */
export function clock(b: Builder, r = 0.3, bare = 0): void {
  b.at([0, 0, 0], 0, () => b.stamp(`clock ${bare}`, (s) => {
    const count = s.far ? 18 : 34;
    if (!bare) s.lathe(Array.from({ length: 9 }, (_, k) => [Math.sin((k / 8) * Math.PI) * 0.74, -Math.cos((k / 8) * Math.PI) * 0.74] as P2), 14, { color: 0xeadcbc, kind: 'cloth', ghost: true });
    s.lathe([[0, -0.17], [0.13, -0.11], [0.16, 0.02], [0.1, 0.13], [0, 0.17]], 9, { color: 0xa98a55, kind: 'plain', ghost: true });
    for (let k = 0; k < count; k++) {
      const y = 1 - (2 * (k + 0.5)) / count, a = k * 2.399, f = Math.sqrt(1 - y * y), up: P3 = [Math.sin(a) * f, y, Math.cos(a) * f], gone = up[0] * 0.8 + up[1] * 0.35 > 1 - bare * 1.6 && bare > 0;
      if (gone) continue;
      s.tube([[up[0] * 0.12, up[1] * 0.12, up[2] * 0.12], [up[0] * 0.84, up[1] * 0.84, up[2] * 0.84]], 0.012, 3, { color: 0xd9cba4, kind: 'straw', ghost: true, fine: true }, false);
      s.at([up[0] * 0.86, up[1] * 0.86, up[2] * 0.86], a, () => star(s, s.far ? 0.5 : 0.4, s.far ? 4 : 6, 0.5), -Math.asin(y), k);
    }
  }), 0, 0, r);
}
/** The same, on its stalk, from the ground up. */
export function clockPlant(b: Builder, h: number, r = 0.3, bare = 0, lean: P2 = [0, 0]): void {
  b.tube([[0, 0, 0], [lean[0] * 0.3, h * 0.55, lean[1] * 0.3], [lean[0], h, lean[1]]], (t) => 0.036 - 0.012 * t, 6, { color: 0x93a45c, kind: 'plain', ghost: true });
  b.at([lean[0], h + r * 0.1, lean[1]], 0, () => clock(b, r, bare));
  for (let k = 0; k < 6; k++) b.blade([0, 0, 0], k * 1.05 + 0.3, 0.8, 0.36, 0.11, 1.1, 0x4f7038, 0x8aa045, 3);
}
/** Paper folded and sealed, in the xy plane, centred. */
export function envelope(b: Builder, w = 0.2, seal: number = H.red, tint: number = PAPER): void {
  const h = w * 0.68;
  b.at([0, 0, -0.006], 0, () => {
    b.slab(rectangle(w, h, 0.012), 0.012, { color: tinted(b, tint, 0.05), kind: 'cloth', bevel: 0.003, ghost: true });
    b.at([0, 0, 0.0125], 0, () => b.slab([[-w * 0.49, h * 0.47], [0, -h * 0.08], [w * 0.49, h * 0.47]], 0.004, { color: 0xd9c08e, kind: 'cloth', bevel: 0.001, front: true, ghost: true, fine: true }));
    b.at([0, -h * 0.03, 0.016], 0, () => b.lathe([[w * 0.085, 0], [w * 0.08, 0.008], [0, 0.011]], 9, { color: seal, kind: 'plain', ghost: true, fine: true }), Math.PI / 2);
  });
}
/** One seed under its parachute, `r` wide, a letter tied to it. The parachute is centred on the origin. */
export function flyer(b: Builder, r = 0.3, letter = 0.24, seal: number = H.red): void {
  b.at([0, 0, 0], 0, () => b.stamp('parachute', (s) => {
    // Hairs, not a plate: each is a narrow blade that rises from the hub, and the sky shows between them. Full white, they burnt in the sun.
    for (const [long, lift, n, color] of [[1, 0.36, s.far ? 9 : 15, 0xe9dabb], [0.78, 0.7, s.far ? 0 : 9, 0xd3c096]] as const) for (let k = 0; k < n; k++) {
      const a = ((k + 0.3 * Math.sin(k * 2.3)) / n) * TAU + lift, own = long * (0.88 + 0.12 * Math.sin(k * 4.1)), wide = s.far ? 0.075 : 0.045;
      s.at([0, -0.12, 0], a, () => s.at([0, 0, 0], 0, () => s.slab([[-0.012, 0], [0.012, 0], [wide, own * 0.72], [wide * 0.35, own], [-wide * 0.35, own], [-wide, own * 0.72]], 0.01, { ...FLUFF, color, front: false }), Math.PI / 2 - lift));
    }
    s.lathe([[0, -0.2], [0.05, -0.16], [0.06, -0.08], [0, -0.04]], 7, { color: 0xa98a55, kind: 'plain', ghost: true });
    s.tube([[0, -0.15, 0], [0, -0.95, 0]], 0.022, 4, { color: 0xb9a067, kind: 'straw', ghost: true });
  }), 0, 0, r);
  if (letter) b.at([0, -0.95 * r - letter * 0.34, 0], 0, () => envelope(b, letter, seal), 0, 0.12);
}
/** Letters in a string, lying: what fills a pigeonhole. */
export function bundle(b: Builder, w = 0.2, count = 5, tint: number = PAPER): void {
  for (let k = 0; k < count; k++) b.at([b.between(-0.012, 0.012), k * 0.022, b.between(-0.012, 0.012)], b.between(-0.12, 0.12), () => b.box(w, 0.019, w * 0.66, { color: tinted(b, k % 3 === 1 ? 0xdcc08c : tint, 0.07), kind: 'cloth', bevel: 0, ghost: true }));
  b.at([0, 0, 0], 0, () => b.box(0.014, count * 0.022 + 0.006, w * 0.7, { color: H.red, kind: 'cloth', bevel: 0, ghost: true, fine: true }));
}
/** Two axles, a tongue of iron, what is on it. */
export function handcart(b: Builder, load: () => void): void {
  const wood: Look = { ...WOOD, ghost: true };
  b.at([0, 0.3, 0], 0, () => { b.box(0.62, 0.05, 0.95, { ...wood, bevel: 0.015, soft: true }); for (const s of [-1, 1]) b.at([s * 0.29, 0.05, 0], 0, () => b.box(0.05, 0.13, 0.95, { ...wood, bevel: 0.012, soft: true })); b.at([0, 0.06, 0], 0, load); });
  for (const s of [-1, 1]) b.at([s * 0.37, 0.24, -0.05], Math.PI / 2, () => { wheel(b, 0.24); });
  b.tube([[0, 0.3, 0.45], [0, 0.4, 0.75], [0, 0.82, 1.02], [0, 0.9, 1.04]], 0.022, 6, { color: H.iron, kind: 'metal', ghost: true });
  b.tube([[-0.14, 0.9, 1.04], [0.14, 0.9, 1.04]], 0.024, 7, wood);
}
/** A wheel of wood in its iron, axle along z. */
export function wheel(b: Builder, r = 0.3, spokes = 6, color: number = H.wood): void {
  const ring = Array.from({ length: 21 }, (_, k) => [Math.cos((k / 20) * TAU) * r, Math.sin((k / 20) * TAU) * r, 0] as P3);
  b.tube(ring, 0.032, 7, { color, kind: 'wood', ghost: true }, false);
  b.tube(ring.map(([x, y]) => [x * 1.1, y * 1.1, 0] as P3), 0.014, 5, { color: H.iron, kind: 'metal', ghost: true, fine: true }, false);
  for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU; b.tube([[0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0]], 0.018, 5, { color, kind: 'wood', ghost: true }); }
  b.at([0, 0, -0.05], 0, () => b.lathe([[0, 0], [0.05, 0.01], [0.055, 0.09], [0, 0.1]], 9, { color: H.iron, kind: 'metal', ghost: true }), Math.PI / 2);
}
/** Slats in a frame, its bottom at y = 0. */
export function louvre(b: Builder, w: number, h: number, color: number, pitch = -0.6): void {
  const look: Look = { color: tinted(b, color, 0.06), kind: 'wood', wear: 0.25, bevel: 0.012, soft: true, ghost: true };
  b.at([0, h / 2, 0], 0, () => b.slab(rectangle(w, h, 0.02), 0.045, look, [rectangle(w - 0.15, h - 0.17, 0.01)]));
  for (let k = 0, rows = Math.round((h - 0.17) / 0.1); k < rows; k++) b.at([b.between(-0.004, 0.004), 0.085 + ((k + 0.5) * (h - 0.17)) / rows, 0.022], 0, () => b.slab(rectangle(w - 0.13, 0.1), 0.014, { ...look, bevel: 0.004, soft: false }), pitch + b.between(-0.06, 0.06), k === 2 && w > 1 ? 0.02 : 0);
}
/** Four slopes of round tiles, a little hollow, over a square of `side`: from y = 0 at the eaves to `h`. */
export function tileCap(b: Builder, side: number, h: number, color: number = H.tile): void {
  const half = side / 2, curveOf = (t: number): P2 => [half * (1 - t), h * (t * 0.62 + 0.38 * t * t)], rows = Math.max(3, Math.round(Math.hypot(half, h) / 0.29)), green = new THREE.Color(H.moss);
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], (turn * Math.PI) / 2, () => {
    // The boards under them.
    b.sheet((u, v) => { const [x, y] = curveOf(v); return [(u * 2 - 1) * x, y - 0.05, x]; }, 2, 5, 0.03, { color: H.dark, kind: 'wood', ghost: true });
    for (let row = 0; row < rows; row++) {
      const t = (row + 0.5) / rows, [x, y] = curveOf(t), [x1, y1] = curveOf(Math.min(1, t + 0.5 / rows)), lean = Math.atan2(y1 - y, x - x1), wide = x * 2, cols = Math.max(1, Math.round(wide / 0.225)), step = Math.hypot(half, h) / rows;
      for (let k = 0; k < cols; k++) {
        const tone = new THREE.Color(tinted(b, color, 0.15)).lerp(green, b.random() < 0.2 ? b.between(0.1, 0.5) : 0).getHex(), r = Math.min(0.128, (wide / cols) * 0.56);
        b.at([((k + 0.5) / cols - 0.5) * wide, y + b.between(0, 0.012), x], b.between(-0.05, 0.05), () => b.sheet((u, v) => { const a = (0.04 + u * 0.92) * Math.PI, q = r * (0.86 + 0.16 * v); return [Math.cos(a) * q, Math.sin(a) * q * 0.75 - 0.04, (v - 0.5) * (step + 0.1)]; }, b.far ? 2 : 3, 1, 0.018, { color: tone, kind: 'terracotta', wear: 0.12, ghost: true }), lean);
      }
    }
  });
  // The hips, each under its own row.
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], (turn * Math.PI) / 2 + Math.PI / 4, () => {
    for (let k = 0, n = rows + 1; k < n; k++) { const [x, y] = curveOf((k + 0.4) / n), [x1, y1] = curveOf(Math.min(1, (k + 0.9) / n)), d = Math.SQRT2; b.at([0, y + 0.035, x * d], b.between(-0.05, 0.05), () => b.sheet((u, v) => { const a = u * Math.PI, q = 0.1 * (0.85 + 0.2 * v); return [Math.cos(a) * q, Math.sin(a) * q * 0.8, (v - 0.5) * 0.36]; }, b.far ? 2 : 6, 1, 0.02, { color: tinted(b, color, 0.12), kind: 'terracotta', wear: 0.12, ghost: true }), Math.atan2(y1 - y, (x - x1) * d)); }
  });
}
/** A long basin of stone where one waits with one's feet in the water. Along x, centred, its back at z = 0. Water at `h` - 0.09. */
export function footBath(b: Builder, long: number, deep = 0.5, h = 0.32, look: Look = { color: H.pale, kind: 'stone', wear: 0.1 }): void {
  const seed = Math.floor(b.random() * 99), inner = prism({ box: [-long / 2 + 0.1, -deep / 2 + 0.09, long / 2 - 0.1, deep / 2 - 0.09], d: (x, y) => Math.max(Math.abs(x) - long / 2 + 0.1, Math.abs(y) - deep / 2 + 0.09) }, 0.08, 2, 0.05).at(0, 0, deep / 2, 0, -Math.PI / 2);
  b.clay(carve(0.03, prism({ box: [-long / 2, -deep / 2, long / 2, deep / 2], d: (x, y) => { const u = Math.abs(x) - long / 2 + 0.08, v = Math.abs(y) - deep / 2 + 0.08; return (u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)) - 0.08; } }, -0.3, h, 0.045).at(0, 0, deep / 2, 0, -Math.PI / 2), inner,
    // Worn where one steps over.
    ellipsoid(0.32, 0.035, 0.2).at(long * 0.12, h, deep - 0.03), ellipsoid(0.24, 0.028, 0.2).at(-long * 0.22, h, deep - 0.03)).wobble(0.015, 0.9, seed).uneven(0.007, 0.3, seed, 2), look, { cell: 0.05, error: 0.005, care: 0.5, among: ground(), floor: -0.1, zones: [{ in: inner.grow(0.012), look: { color: 0x7f9a8a, kind: 'stone', wear: 0.1 } }] });
  b.at([0, h - 0.09, deep / 2], 0, () => b.slabFlat(long - 0.18, deep - 0.16, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true }));
}
/** Smooth outline through a few points, for what is turned. */
export const turned = (points: P2[]): P2[] => curve(points.map(([x, y]) => [x, y, 0] as P3), points.length * 4).map(([x, y]) => [Math.max(0, x), y]);
export const jar = (points: P2[]): Shape => lathe(outline([[-0.1, points[0][1]], ...turned(points), [-0.1, points[points.length - 1][1]]]));

// --- Four floors of neighbours ---------------------------------------------------------------------------------------

/** A sunflower in its earth, `h` to the middle of its head, which looks along `yaw` and a little down. */
export function sunflower(b: Builder, h = 1.6, r = 0.24, yaw = 0, lean = 0.08): void {
  const tip: P3 = [Math.sin(yaw) * lean, h, Math.cos(yaw) * lean];
  b.tube(curve([[0, 0, 0], [-tip[0] * 0.5, h * 0.5, -tip[2] * 0.5], [tip[0] * 0.2, h * 0.93, tip[2] * 0.2], tip], 9), (t) => 0.042 - 0.016 * t, 7, { color: 0x71873c, kind: 'plain', ghost: true });
  for (let k = 0; k < 6; k++) { const t = 0.18 + k * 0.125; b.blade([-tip[0] * 0.4 * Math.sin(t * 3), h * t, -tip[2] * 0.4 * Math.sin(t * 3)], yaw + k * 2.4, 0.45, 0.42 - 0.03 * k, 0.24, 1.3, 0x4f7038, 0x8fa347, 4); }
  b.at(tip, yaw, () => {
    b.at([0, 0, 0], 0, () => { b.lathe([[0, -0.05], [r * 0.5, -0.04], [r * 0.62, 0.0], [r * 0.55, 0.045], [r * 0.3, 0.055], [0, 0.04]], 16, { color: 0x4a2c18, kind: 'straw', ghost: true }); b.lathe([[r * 0.42, 0.053], [r * 0.3, 0.064], [0, 0.05]], 14, { color: 0x7a5a24, kind: 'straw', ghost: true, fine: true }); }, Math.PI / 2);
    // Petals: two crowns of thin plates, so that they keep their gold on both sides.
    for (const [n, long, back, tint] of [[15, 0.62, 0.0, 0xe8a820], [13, 0.52, 0.022, 0xf0bb3a]] as const) for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + back * 9 + b.between(-0.06, 0.06), l = r * long * b.between(0.88, 1.12);
      b.at([0, 0, back - 0.01], 0, () => b.at([Math.sin(a) * r * 0.52, Math.cos(a) * r * 0.52, 0], 0, () => b.slab([[-l * 0.12, 0], [l * 0.12, 0], [l * 0.24, l * 0.45], [0, l], [-l * 0.24, l * 0.45]], 0.006, { color: tinted(b, tint, 0.08), kind: 'cloth', bevel: 0, ghost: true, wear: -0.1 }), b.between(-0.05, 0.4), -a));
    }
  }, 0.12);
}
/** A sock for somebody whose foot is five roots, pegged at the origin. */
export function sock(b: Builder, h: number, color: number, band: number): void {
  const ring: P2[] = [[-0.055, 0], [0.055, 0], [0.06, -h * 0.55]];
  for (let k = 0; k < 5; k++) { const a = 0.95 - k * 0.42, out = 0.085, tip = h * 0.42; ring.push([0.005 + Math.sin(a + 0.13) * out, -h * 0.58 - Math.cos(a + 0.13) * out], [Math.sin(a) * tip, -h * 0.58 - Math.cos(a) * tip * 1.15], [0.005 + Math.sin(a - 0.13) * out, -h * 0.58 - Math.cos(a - 0.13) * out]); }
  ring.push([-0.06, -h * 0.55]);
  b.at([0, 0, -0.008], b.between(-0.3, 0.3), () => { b.slab(ring.reverse(), 0.02, { color, kind: 'cloth', wear: 0.1, bevel: 0.006, ghost: true }); b.at([0, -h * 0.16, -0.003], 0, () => b.slab(rectangle(0.122, 0.06), 0.026, { color: band, kind: 'cloth', bevel: 0.004, ghost: true, fine: true })); }, b.between(-0.12, 0.12));
}
/** A shirt pegged by its hem, sleeves down. */
export function shirt(b: Builder, w: number, color: number, band = 0): void {
  const h = w * 1.05, ring: P2[] = [[-w * 0.44, 0], [w * 0.44, 0], [w * 0.4, -h * 0.62], [w * 0.72, -h * 0.98], [w * 0.52, -h * 1.12], [w * 0.3, -h * 0.92], [w * 0.12, -h * 0.95], [0, -h * 0.88], [-w * 0.12, -h * 0.95], [-w * 0.3, -h * 0.92], [-w * 0.56, -h * 1.1], [-w * 0.74, -h * 0.95], [-w * 0.4, -h * 0.62]];
  b.at([0, 0, -0.008], b.between(-0.15, 0.15), () => { b.slab(ring, 0.016, { color, kind: 'cloth', wear: 0.12, bevel: 0.005, ghost: true }); if (band) for (const y of [0.2, 0.36, 0.52]) b.at([0, -h * y, -0.003], 0, () => b.slab(rectangle(w * 0.82, h * 0.06), 0.022, { color: band, kind: 'cloth', bevel: 0, ghost: true, fine: true })); }, b.between(-0.14, 0.06));
}
/** What hangs from a line at the share `t` of it, `sag` as in `rope`. */
export function hung(b: Builder, from: P3, to: P3, sag: number, list: [t: number, draw: () => void][]): void {
  rope(b, from, to, sag);
  const yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  for (const [t, draw] of list) b.at([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t], yaw, () => { draw(); for (const s of [-0.05, 0.05]) b.at([s, 0.012, 0], 0, () => b.box(0.014, 0.06, 0.02, { color: 0xb98a52, kind: 'wood', bevel: 0, ghost: true, fine: true })); });
}
/** A big glazed jar, open. Returns nothing: water at 0.86 of its height. */
export function bigJar(b: Builder, r = 0.42, h = 0.95, color = 0x3b4a9a, band: number = PAPER): void {
  const seed = Math.floor(b.random() * 99);
  const ring = (low: number, high: number, wave = 0): Shape => rule((x, y) => Math.max(y - h * high, h * low - y), [-r * 2, 0, -r * 2, r * 2, h * 2, r * 2], wave || 1), scales = rule((x, y, z) => { const top = h * (0.6 + 0.09 * Math.abs(Math.sin(Math.atan2(x, z) * 4))); return Math.max(y - top, top - h * 0.055 - y) * 0.7; }, [-r * 2, 0, -r * 2, r * 2, h * 2, r * 2], 1.6);
  b.clay(carve(0.02, jar([[r * 0.55, 0], [r * 0.72, h * 0.12], [r, h * 0.48], [r * 0.93, h * 0.74], [r * 0.7, h * 0.88], [r * 0.8, h]]), ellipsoid(r * 0.66, h * 0.3, r * 0.66).at(0, h, 0)).wobble(0.015, 0.6, seed), { color, kind: 'terracotta', wear: 0.05 }, { cell: Math.min(0.03, r * 0.062), error: 0.003, care: 0.6, among: ground(), floor: -0.02, zones: [{ in: fuse(0, scales, ring(0.5, 0.535), ring(0.8, 0.825)), look: { color: band, kind: 'terracotta', wear: 0.05 } }, { in: ring(0.955, 1.2), look: { color: 0x2d3568, kind: 'terracotta' } }] });
  b.at([0, h * 0.86, 0], 0, () => b.slabRound(r * 0.66, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true }));
}
/** Boards, a rail and posts around a floor that sticks out of a wall at y = 0: `w` along x, `out` along z. `draw`: what fills each side, from x = -long/2 to long/2, `h` high. */
export function balcony(b: Builder, w: number, out: number, h: number, fill: (long: number, h: number) => void, { color = H.wood as number, struts = 2, thick = 0.1 }: { color?: number; struts?: number; thick?: number } = {}): void {
  const look: Look = { color, kind: 'wood', wear: 0.16 }, n = Math.max(3, Math.round(w / 0.22));
  for (let k = 0; k < n; k++) b.at([((k + 0.5) / n - 0.5) * w, -0.055, out / 2 + b.between(0, 0.02)], b.between(-0.006, 0.006), () => b.box(w / n - 0.012, 0.055, out + 0.06, { ...look, color: tinted(b, color, 0.1), bevel: 0.012, soft: true, ghost: k > 0 }));
  timber(b, [-w / 2 - 0.06, -0.12, out - 0.05], [w / 2 + 0.06, -0.12, out - 0.05], 0.1, 0.13, look);
  for (let k = 0; k < struts; k++) { const x = (struts > 1 ? k / (struts - 1) - 0.5 : 0) * (w - 0.3); timber(b, [x, -0.13, -0.05], [x, -0.13, out + 0.06], 0.1, 0.12, look); timber(b, [x, -0.72, 0.02], [x, -0.16, out - 0.14], 0.085, 0.1, look); }
  for (const s of [-1, 1]) timber(b, [s * (w / 2 - 0.02), -0.06, out - 0.03], [s * (w / 2 - 0.02), h + 0.09, out - 0.03], 0.085, 0.085, look);
  timber(b, [-w / 2 - 0.06, h, out - 0.03], [w / 2 + 0.06, h + 0.01, out - 0.03], thick, 0.07, look);
  b.at([0, 0, out - 0.05], 0, () => fill(w - 0.1, h - 0.04));
  for (const s of [-1, 1]) { timber(b, [s * (w / 2 - 0.02), h, 0], [s * (w / 2 - 0.02), h, out], 0.07, 0.07, look); b.at([s * (w / 2 - 0.02), 0, out / 2], s * Math.PI / 2, () => fill(out - 0.12, h - 0.04)); }
}

// --- Children in pots ------------------------------------------------------------------------------------------------

export interface Child { r?: number; skin?: number; leaf?: number; pot?: number | null; mood?: 'awake' | 'asleep' | 'asking'; look?: number; scarf?: number; crown?: 'seed' | 'tomato'; tilt?: number }
/** Somebody small, still in his earth: a pot, a head, two first leaves. Looks toward +z. */
export function child(b: Builder, { r = 0.11, skin = 0xd9d59a, leaf = 0x7fa04a, pot: clay = H.tile, mood = 'awake', look = 0, scarf, crown = 'seed', tilt = 0 }: Child = {}): void {
  const h = clay === null ? 0 : r * 1.55;
  if (clay !== null) { b.lathe([[r * 0.72, 0], [r * 0.95, h * 0.78], [r * 1.12, h * 0.8], [r * 1.14, h], [r * 0.98, h], [r * 0.92, h * 0.86], [0, h * 0.88]], 12, { color: tinted(b, clay, 0.08), kind: 'terracotta', wear: 0.12, ghost: true }); b.at([0, h * 0.9, 0], 0, () => b.slabRound(r * 0.95, { color: 0x4a2f1e, kind: 'sand', ghost: true, front: true })); }
  b.at([0, h + r * 0.62, 0], look, () => {
    const tall = crown === 'tomato' ? 0.86 : 1.06, ring: P2[] = Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI; return [Math.max(0, Math.sin(a) * r * (crown === 'seed' ? 1 - 0.12 * Math.cos(a) * -1 : 1)), -Math.cos(a) * r * tall]; });
    b.lathe(ring, 14, { color: skin, kind: 'plain', ghost: true });
    for (const s of [-1, 1]) {
      const x = s * r * 0.36, z = r * 0.89;
      if (mood === 'asleep') b.tube([-1, -0.5, 0, 0.5, 1].map((t) => [x + t * r * 0.17, r * (0.02 + 0.1 * t * t), z + r * 0.05 * (1 - t * t)] as P3), r * 0.035, 5, { color: INK, kind: 'plain', ghost: true });
      else { b.at([x, r * 0.08, z], s * 0.35, () => { b.lathe([[0, 0.0], [r * 0.15, 0.0], [r * 0.125, r * 0.06], [0, r * 0.085]], 8, { color: 0x0d0a09, kind: 'glass', ghost: true }); b.at([r * 0.035, r * 0.06, -r * 0.05], 0, () => b.lathe([[r * 0.036, 0], [0, r * 0.02]], 6, { color: 0xffffff, kind: 'plain', ghost: true })); }, Math.PI / 2); }
      b.at([x + s * r * 0.2, -r * 0.14, r * 0.8], s * 0.6, () => b.lathe([[r * 0.13, 0], [0, r * 0.03]], 8, { color: 0xe79a78, kind: 'plain', ghost: true, fine: true }), Math.PI / 2);
    }
    b.tube([-1, -0.4, 0.4, 1].map((t) => [t * r * 0.13, -r * (0.2 - 0.06 * t * t), r * 0.965] as P3), r * 0.028, 4, { color: INK, kind: 'plain', ghost: true });
    if (scarf !== undefined) { b.at([0, -r * 0.72, 0], 0, () => { b.lathe([[r * 0.7, -r * 0.12], [r * 0.95, 0], [r * 0.82, r * 0.16]], 14, { color: scarf, kind: 'cloth', ghost: true }); }); b.at([r * 0.4, -r * 0.7, r * 0.78], 0.3, () => b.at([0, -r * 0.3, 0], 0, () => b.slab(rectangle(r * 0.34, r * 0.6), 0.012, { color: scarf, kind: 'cloth', ghost: true }))); }
    b.at([0, r * tall * 0.94, 0], 0, () => {
      if (crown === 'tomato') { for (let k = 0; k < 5; k++) b.blade([0, 0, 0], k * 1.257 + 0.3, 0.25, r * 0.95, r * 0.4, 0.7, 0x3f6a34, 0x6f9a42, 3); b.tube([[0, 0, 0], [r * 0.06, r * 0.3, 0]], r * 0.07, 5, { color: 0x4f7a38, kind: 'plain', ghost: true }); return; }
      b.tube([[0, -r * 0.1, 0], [0, r * 0.45, 0]], r * 0.08, 6, { color: leaf, kind: 'plain', ghost: true });
      for (const s of [-1, 1]) { const up = mood === 'asking' && s > 0 ? 1.25 : mood === 'asleep' ? -0.45 : 0.35; b.at([0, r * 0.42, 0], 0, () => b.at([s * r * 0.06, 0, 0], 0, () => b.slab([[-r * 0.1, 0], [r * 0.1, 0], [r * 0.42, r * 0.6], [r * 0.4, r * 0.98], [r * 0.14, r * 1.22], [0, r * 1.12], [-r * 0.14, r * 1.22], [-r * 0.4, r * 0.98], [-r * 0.42, r * 0.6]], r * 0.09, { color: tinted(b, leaf, 0.08), kind: 'plain', bevel: r * 0.03, ghost: true }), -0.25, -s * (Math.PI / 2 - up))); }
    });
  }, 0, tilt);
}
/** A hand mark: a palm and five root fingers, in the plane of a pane. */
export function handMark(b: Builder, r: number, color: number): void {
  const ring: P2[] = [];
  for (let k = 0; k < 5; k++) { const a = -1.15 + k * 0.56, long = r * [0.75, 1, 1.1, 1, 0.7][k]; ring.push([Math.sin(a - 0.17) * r * 0.5, Math.cos(a - 0.17) * r * 0.5], [Math.sin(a - 0.09) * long, Math.cos(a - 0.09) * long], [Math.sin(a + 0.09) * long, Math.cos(a + 0.09) * long], [Math.sin(a + 0.17) * r * 0.5, Math.cos(a + 0.17) * r * 0.5]); }
  ring.push([r * 0.3, -r * 0.4], [-r * 0.3, -r * 0.4]);
  b.slab(ring.reverse(), 0.004, { color, kind: 'cloth', bevel: 0, wear: 0.3, front: true, ghost: true });
}
