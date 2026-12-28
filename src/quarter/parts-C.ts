import * as THREE from 'three';
import { adobeShape, ground, painted, tinted, worn, type Adobe } from '../architecture/clay/masonry';
import { carve, ellipsoid, lathe, outline, prism, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Clay, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE } from './fittings';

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
  b.tube(Array.from({ length: 8 }, (_, k) => [from[0] + 0.006 * Math.sin(k * 2.1), from[1] - (down * k) / 7, from[2] + 0.02 * (k / 7)] as P3), (t) => r * (1 - 0.35 * t), 6, { color: 0x9adfe0, kind: 'water', ghost: true });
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
      s.at([up[0] * 0.86, up[1] * 0.86, up[2] * 0.86], a, () => star(s, s.far ? 0.5 : 0.4, s.far ? 4 : 7, 0.5), -Math.asin(y), k);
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
    for (const [rise, q, n, h] of [[0.12, 0.62, s.far ? 5 : 10, 0], [0.5, 0.42, s.far ? 0 : 7, 0.16]]) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rise; s.at([Math.sin(a) * q, h + 0.1, Math.cos(a) * q], a, () => { star(s, s.far ? 0.62 : 0.4, 7, 0.5, { ...FLUFF, front: false }); }, -Math.PI / 2 + 0.35 + rise * 0.3); s.tube([[0, -0.15, 0], [Math.sin(a) * q, h + 0.1, Math.cos(a) * q]], 0.014, 3, { color: DOWN, kind: 'straw', ghost: true, fine: true }, false); }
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
