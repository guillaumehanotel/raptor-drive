import * as THREE from 'three';
import { curve, type Builder, type Look, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT;
/** Towns seen from afar: long houses bent along a ring, tunnels of glass, viaducts, tables of rock. Few triangles, strong outlines. */

/** A piece of ring, seen from above: radii, then angles (0 along +z). */
export function sector(r0: number, r1: number, a0: number, a1: number, round = 0): P2[] {
  const n = Math.max(2, Math.ceil(((a1 - a0) * r1) / 9)), ring: P2[] = [], trim = round / ((r0 + r1) / 2);
  // The outline is drawn in x and −z: a plate laid flat turns z over.
  const put = (r: number, a: number) => ring.push([Math.sin(a) * r, -Math.cos(a) * r]);
  for (let k = 0; k <= n; k++) { const t = k / n; put(r1 - (round && (k === 0 || k === n) ? round * 0.6 : 0), a0 + (a1 - a0) * t); if (round && k === 0) put(r1, a0 + trim); if (round && k === n - 1) put(r1, a1 - trim); }
  for (let k = n; k >= 0; k--) { const t = k / n; put(r0 + (round && (k === 0 || k === n) ? round * 0.6 : 0), a0 + (a1 - a0) * t); if (round && k === n) put(r0, a1 - trim); if (round && k === 1) put(r0, a0 + trim); }
  return ring;
}
const flat = (b: Builder, y: number, draw: () => void) => b.at([0, y, 0], 0, draw, -Math.PI / 2);

/** Three or four terraces of pale plaster on an arc, facing the middle of the town. */
export function longHouse(b: Builder, r: number, a0: number, a1: number, depth: number, floors: number, y: number, facing: 1 | -1): number {
  const hue = b.pick([P.cream, P.chalk, P.cream, P.sand, P.ochre, P.rose]), skin: Look = { color: hue, bevel: 0 }, high = 3.2, accent = b.pick([P.red, P.red, P.brick, P.turquoise]);
  let from = a0, to = a1, front = 0, top = y - 2;
  for (let f = 0; f < floors; f++) {
    const h = f ? high : high * 1.25 + 2, d = depth - front, [r0, r1] = facing > 0 ? [r - depth, r - front] : [r + front, r + depth];
    if (d < 4 || (to - from) * r < 8) break;
    flat(b, top, () => b.slab(sector(r0, r1, from, to, 1.4), h, skin));
    // Its windows: one dark band, cut by the light of those who are at home.
    const cuts = Math.max(1, Math.round(((to - from) * r) / b.between(7, 13)));
    for (let k = 0; k < cuts; k++) { const wa = (to - from) / cuts, g = 1.1 / r; flat(b, top + h - 2.35, () => b.slab(sector(r0 - 0.07, r1 + 0.07, from + k * wa + g, from + (k + 1) * wa - g), 1.25, { color: P.glass, kind: 'glass', glow: b.random() < 0.45 ? b.between(0.4, 0.9) : 0, bevel: 0, ghost: true })); }
    top += h;
    flat(b, top - 0.12, () => b.slab(sector(r0 - 0.3, r1 + 0.3, from - 0.3 / r, to + 0.3 / r, 1.6), 0.3, { ...skin, ghost: true }));
    if (f < floors - 1 || b.random() < 0.4) flat(b, top + 0.12, () => b.slab(sector(r0 + 0.5, r1 - 0.5, from + 1 / r, to - 1 / r), 0.22, { color: b.pick([0x8f8b57, 0x7f8a55, 0x9a8a5c]), kind: 'plain', bevel: 0, ghost: true, front: true }));
    front += b.between(1.5, 4.5);
    if (b.random() < 0.6) { const cut = ((to - from) * b.between(0.12, 0.36)); if (b.random() < 0.5) from += cut; else to -= cut; }
  }
  const mid = (from + to) / 2, middle = facing > 0 ? r - depth * 0.62 : r + depth * 0.62;
  const draw = b.random();
  if (draw < 0.3) { const a = b.random() < 0.5 ? from + 3 / r : to - 3 / r; b.at([Math.sin(a) * middle, top, Math.cos(a) * middle], a + Math.PI / 2 + (b.random() < 0.5 ? Math.PI : 0), () => sail(b, b.between(5, 8), b.between(4, 7), accent)); }
  else if (draw < 0.5) b.at([Math.sin(mid) * middle, top, Math.cos(mid) * middle], 0, () => b.lathe([[1.5, 0], [1.6, 2.4], [1.3, 2.8], [0, 3.1]], 9, { color: P.turquoise, kind: 'metal', bevel: 0 }));
  else if (draw < 0.72) { // a red roof bent over the last terrace
    const [r0, r1] = facing > 0 ? [r - depth, r - front + 3] : [r + front - 3, r + depth];
    b.sheet((u, v) => { const a = to + (from - to) * u, d = r0 + (r1 - r0) * v; return [Math.sin(a) * d, top + 0.6 + 1.5 * (facing > 0 ? v : 1 - v) ** 1.6, Math.cos(a) * d]; }, 5, 3, 0.15, { color: P.red, kind: 'metal', ghost: true });
  }
  for (let k = 0; k < 3; k++) { const a = b.between(a0, a1), d = facing > 0 ? r + b.between(0.8, 2) : r - b.between(0.8, 2); if (b.random() < 0.55) tree(b, [Math.sin(a) * d, y, Math.cos(a) * d], b.between(2.5, 6)); }
  return top;
}
/** The red shark fin of the illustrations. */
export function sail(b: Builder, long: number, tall: number, tint: number): void {
  const outline: P2[] = [];
  for (let k = 0; k <= 8; k++) { const t = k / 8; outline.push([long * (0.5 - t) - long * 0.12 * t, tall * t ** 2.1]); }
  for (let k = 7; k >= 1; k--) { const t = k / 8; outline.push([-long * 0.62 + long * 0.2 * Math.sin((1 - t) * Math.PI) - (1 - t) * long * 0.02, tall * t]); }
  outline.push([-long * 0.5, 0]);
  b.at([0, 0, -0.35], 0, () => b.slab(outline.reverse(), 0.7, { color: tint, kind: 'metal', bevel: 0, wear: 0.1 }));
}
/** Stands in for a palm, a tall cactus or an agave. */
export function tree(b: Builder, at: P3, tall: number): void {
  const kind = b.random();
  if (kind < 0.45) { b.bud(at, tall * 0.13, tall, 0x5f8a43); b.bud([at[0] + tall * 0.2, at[1] + tall * 0.4, at[2]], tall * 0.08, tall * 0.4, 0x5f8a43, at); }
  else if (kind < 0.8) for (let k = 0; k < 7; k++) b.blade(at, k * 2.399, b.between(0.5, 1.4), tall * 0.55, tall * 0.13, 0.7, P.green, P.lime, 2);
  else b.bud([at[0], at[1] + tall * 0.25, at[2]], tall * 0.3, tall * 0.6, 0x7b9a48, at);
}
/** Glass over crops, along x or bent on a ring of radius `r` when given. */
export function tunnel(b: Builder, r: number, a0: number, a1: number, w: number, h: number, y: number): void {
  const n = Math.max(6, Math.round(((a1 - a0) * r) / 7)), at = (a: number, t: number): P3 => { const pinch = Math.min(1, 3.2 * Math.sin(((a - a0) / (a1 - a0)) * Math.PI) ** 0.75 + 0.12), out = Math.cos(t * Math.PI) * (w / 2) * Math.min(1, pinch + 0.2), up = 1 + Math.sin(t * Math.PI) ** 0.8 * h * Math.min(1, pinch); return [Math.sin(a) * (r + out), y + up, Math.cos(a) * (r + out)]; };
  flat(b, y - 2, () => b.slab(sector(r - w / 2 - 0.8, r + w / 2 + 0.8, a0 - 1 / r, a1 + 1 / r, 3), 3.4, { color: P.chalk, bevel: 0 }));
  b.sheet((u, v) => at(a0 + (a1 - a0) * u, v), n * 2, 10, 0.1, { color: 0x9cc4b0, kind: 'glass', glow: 0.35 });
  for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * (0.01 + 0.98 * k)) / n; b.tube(Array.from({ length: 11 }, (_, i) => { const [x, yy, z] = at(a, i / 10); return [x * 1.0004, yy + 0.08, z * 1.0004]; }), 0.2, 4, { color: k % 3 ? P.sea : P.chalk, kind: 'metal', ghost: true }, false); }
  for (const t of [0.2, 0.36, 0.5, 0.64, 0.8]) b.tube(Array.from({ length: n + 1 }, (_, k) => { const [x, yy, z] = at(a0 + ((a1 - a0) * (0.01 + 0.98 * k)) / n, t); return [x, yy + 0.08, z]; }), 0.13, 4, { color: P.sea, kind: 'metal', ghost: true }, false);
}
/** A flat ribbon on a ring. */
export function ringBand(b: Builder, r0: number, r1: number, a0: number, a1: number, level: (r: number) => number, up: number, look: Look): void {
  const n = Math.max(2, Math.ceil(((a1 - a0) * r1) / 24));
  b.sheet((u, v) => { const r = r0 + (r1 - r0) * v, a = a1 + (a0 - a1) * u; return [Math.sin(a) * r, level(r) + up, Math.cos(a) * r]; }, n, 1, 0.3, look);
}
/** An elevated road on round arches. `x` runs along it; the deck is at `h`. */
export function viaductBay(b: Builder, long: number, h: number, wide: number): void {
  const half = long / 2, foot = 1.2, pts: P2[] = [[-half, -3], [-half + foot, -3]], rise = Math.min(half - foot, h - 2.2);
  for (let k = 0; k <= 10; k++) { const a = Math.PI - (k / 10) * Math.PI; pts.push([Math.cos(a) * (half - foot), h - 1.4 - rise + Math.sin(a) * rise]); }
  pts.push([half - foot, -3], [half, -3], [half, h], [-half, h]);
  b.at([0, 0, -wide / 2], 0, () => b.slab(pts, wide, { color: P.cream, bevel: 0 }));
  b.at([0, h, 0], 0, () => b.box(long, 0.12, wide - 0.8, { color: 0x6f665f, kind: 'stone', bevel: 0 }));
  for (const s of [-1, 1]) b.at([0, h, s * (wide / 2 - 0.2)], 0, () => b.box(long, 0.95, 0.4, { color: P.cream, bevel: 0 }));
}

export const SANDSTONE = [0x9a5236, 0xae6644, 0x874430, 0xb97a55, 0xa35c3c, 0x7c3f2e];
/** Beds of rock, each with an upright face and a ledge. For v in 0..1: how high (0..1), how far back (0..1), and which bed. */
export function beds(b: Builder, count: number, talus = 0.3): (v: number) => [up: number, back: number, bed: number] {
  const tall = Array.from({ length: count }, () => b.between(0.5, 1.7)), deep = tall.map((_, k) => (k / count < talus ? b.between(1.6, 2.6) : b.random() < 0.25 ? b.between(1.2, 2.2) : b.between(-0.12, 0.6))), up = [0], back = [0];
  for (let k = 0; k < count; k++) { up.push(up[k] + tall[k]); back.push(back[k] + deep[k]); }
  return (v) => { const t = Math.min(count - 1e-6, Math.max(0, v * count)), k = Math.floor(t), f = t - k; return [(up[k] + tall[k] * Math.min(1, f / 0.5)) / up[count], (back[k] + deep[k] * Math.max(0, (f - 0.5) / 0.5)) / back[count], k]; };
}
/** Layered rock standing alone, flat on top. */
export function mesa(b: Builder, r: number, h: number, look: { sides?: number; rows?: number; talus?: number } = {}): void {
  const { sides = 48, rows = 9, talus = 0.3 } = look, p = b.between(0, 9), q = b.between(0, 9), form = beds(b, rows, talus), tints = Array.from({ length: rows }, () => b.pick(SANDSTONE));
  tints.push(tints[rows - 1]);
  const wave = (a: number, up: number) => 1 + 0.17 * Math.sin(a * 2 + p) + 0.1 * Math.sin(a * 5 + q) + 0.05 * Math.sin(a * 11 + p * 2) + (0.045 - 0.02 * up) * Math.abs(Math.sin(a * 13 + q + up)) + 0.03 * Math.sin(a * 23 + p + up * 2);
  const first = b.solid.index.length, faces = sides * rows * 4 * 6;
  b.sheet((u, v) => {
    const a = -u * Math.PI * 2;
    if (v > 0.985) return [0, h * 1.01, 0];
    const [up, back, bed] = form(v / 0.97), own = r * wave(a, up) * (1.62 - 0.72 * back + 0.02 * Math.sin(a * 7 + bed * 2.1));
    return [Math.sin(a) * own, up * h, Math.cos(a) * own];
  }, sides, rows * 4, 0.5, { color: SANDSTONE[0], kind: 'stone', wear: -0.1 }, undefined, (_, v) => tints[Math.min(rows, Math.floor((v / 0.97) * rows))]);
  // Nobody goes inside.
  if (!b.far) b.solid.index.splice(first, faces);
}
/** The leaves of an agave from before, as tall as a house. */
export function giantAgave(b: Builder, size: number): void {
  for (let k = 0; k < 9; k++) {
    const yaw = k * 2.399, rise = 0.75 + 0.075 * k, long = size * b.between(0.75, 1.05), wide = size * 0.3, tint = k % 3 === 1 ? 0xa98a3a : k % 3 ? 0x4f7a58 : 0x6d8a4c;
    b.at([0, 0, 0], yaw, () => b.sheet((u, v) => { const s = u * 2 - 1, w = wide * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * v) ** 0.85) ** 0.8 * 0.5, bend = rise - 0.75 * v * v * (1.3 - rise * 0.5), y = Math.sin(bend) * long * v, z = Math.cos(bend) * long * v; return [-s * w, y + Math.abs(s) ** 1.5 * w * 0.5, z - Math.abs(s) * w * 0.12]; }, 8, 12, size * 0.02, { color: tint, kind: 'plain' }, { color: 0x7f8f5c, kind: 'plain' }, (u, v) => (Math.abs(u - 0.5) > 0.43 || v > 0.93 ? 0x8a5a34 : tint)));
  }
}

/** The great collector of La Corolle: a trunk of pale concrete that opens like a flower. */
export function greatCorolla(b: Builder, tall = 66, r = 17, cups = 6): void {
  const pale: Look = { color: P.chalk, wear: -0.05 };
  b.lathe([[r * 0.86, -2], [r * 0.8, 0], [r * 0.56, tall * 0.035], [r * 0.4, tall * 0.11], [r * 0.31, tall * 0.27], [r * 0.275, tall * 0.46], [r * 0.3, tall * 0.6], [r * 0.42, tall * 0.7], [r * 0.5, tall * 0.735], [0, tall * 0.76]], 40, pale);
  const cup = (size: number) => {
    const side: P2[] = [[size * 0.1, 0], [size * 0.3, size * 0.06], [size * 0.62, size * 0.24], [size * 0.88, size * 0.5], [size, size * 0.74]];
    b.lathe([...side, [size * 0.985, size * 0.76], [size * 0.85, size * 0.53], [size * 0.59, size * 0.28], [size * 0.28, size * 0.11], [0, size * 0.07]], 36, { color: P.turquoise, kind: 'metal', wear: 0.18 });
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; b.tube(side.map(([p, y]) => [Math.sin(a) * p * 1.004, y - 0.03, Math.cos(a) * p * 1.004] as P3), 0.13, 4, { color: 0x2f6e68, kind: 'metal', ghost: true }, false); }
    for (const t of [2, 4]) { const [p, y] = side[t]; b.tube(Array.from({ length: 37 }, (_, k) => [Math.sin((k / 36) * 6.2832) * p, y, Math.cos((k / 36) * 6.2832) * p] as P3), t === 4 ? 0.28 : 0.15, 5, { color: t === 4 ? P.rust : 0x2f6e68, kind: 'metal', ghost: true }, false); }
  };
  for (let k = 0; k < cups; k++) {
    const middle = k === cups - 1, a = (k / (cups - 1)) * Math.PI * 2 + 0.35, out = middle ? 0 : r * 1.32, y = middle ? tall * 1.02 : tall * (0.83 + 0.055 * (k % 2)), size = r * (middle ? 0.72 : 0.92 + 0.08 * (k % 2)), sin = Math.sin(a), cos = Math.cos(a);
    b.tube(curve([[sin * r * 0.12, tall * 0.62, cos * r * 0.12], [sin * out * 0.38, tall * 0.735, cos * out * 0.38], [sin * out * 0.75, y - tall * 0.055, cos * out * 0.75], [sin * out, y + 0.3, cos * out]], 18), (t) => r * (0.17 - 0.1 * t), 14, pale);
    b.at([sin * out, y, cos * out], a, () => {
      cup(size);
      // Struts under the cup, as under a parasol.
      if (!middle) for (let n = 0; n < 6; n++) { const c = (n / 6) * Math.PI * 2; b.tube([[0, -size * 0.12, 0], [Math.sin(c) * size * 0.62, size * 0.23, Math.cos(c) * size * 0.62]], 0.2, 5, { color: P.stone, ghost: true }); }
    }, middle ? 0 : 0.24);
  }
  b.tube([[0, tall * 1.1, 0], [0, tall * 1.42, 0]], (t) => 0.4 * (1 - 0.8 * t), 6, { color: P.rust, kind: 'metal' });
  // A stair winds about the trunk, up to a balcony.
  for (let k = 0; k < 7; k++) b.at([0, tall * 0.12 + k * tall * 0.075, 0], 0, () => b.lathe([[r * 0.33, 0], [r * 0.33 + 0.25, 0.1], [r * 0.33, 0.4]], 28, { color: P.stone, ghost: true }));
}
