import { arch, curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT, IRON: Look = { color: P.rust, kind: 'metal', wear: 0.2 };
/** What the sea left behind: hulls one lives in, cranes, containers, lighthouses. */

export interface Hull { long: number; beam: number; tall: number; paint?: number }
/** Half of its width at `t` (0 at the stern, 1 at the bow) and `v` (0 at the deck, 1 at the keel). */
export function halfBeam({ beam }: Hull, t: number, v: number): number {
  const plan = t < 0.14 ? 0.8 + 0.2 * Math.sin((t / 0.14) * 1.57) : t < 0.6 ? 1 : Math.max(0.015, 1 - ((t - 0.6) / 0.4) ** 2.1), flare = Math.max(0, (t - 0.6) / 0.4);
  return (beam / 2) * plan * (1 - 0.9 * v ** 5) * (1 - 0.55 * flare * v ** 0.8);
}
const sheer = (t: number) => 3.4 * Math.max(0, (t - 0.55) / 0.45) ** 2 + 0.9 * Math.max(0, (0.18 - t) / 0.18) ** 2;
/** A point of the hull. `side`: +1 toward +z. The bow points to +x, the keel lies at y = 0, the deck at `tall`. */
export function onHull(hull: Hull, t: number, v: number, side: number): P3 {
  const { long, tall } = hull, top = tall + sheer(t), rake = 7 * Math.max(0, (t - 0.8) / 0.2) * (1 - v) ** 1.2;
  return [(t - 0.5) * long + rake, top * (1 - v), side * halfBeam(hull, t, v)];
}
export function hull(b: Builder, one: Hull): void {
  const { paint = P.turquoise } = one, skin: Look = { color: paint, kind: 'metal', wear: 0.2 }, seed = b.between(0, 9);
  for (const side of [-1, 1]) b.sheet((u, v) => onHull(one, side > 0 ? 1 - u : u, v, side), 44, 16, 0.3, skin, { color: P.adobe, kind: 'metal' }, (u, v) => (v > 0.5 && v < 0.57 ? P.chalk : v < 0.57 ? paint : Math.sin(u * 31 + seed) > 0.75 ? P.red : P.brick));
  // The stern, the deck, the rail around it.
  b.sheet((u, v) => { const [x, y, z] = onHull(one, 0, v, 1); return [x, y, z * (u * 2 - 1)]; }, 6, 12, 0.3, skin, skin, (_, v) => (v > 0.57 ? P.brick : v > 0.5 ? P.chalk : paint));
  b.sheet((u, v) => { const [x, y, z] = onHull(one, v, 0, 1); return [x, y - 0.75, z * (u * 2 - 1)]; }, 2, 40, 0.3, { color: P.plank, kind: 'wood', wear: 0.1 });
  for (const side of [-1, 1]) {
    b.tube(Array.from({ length: 45 }, (_, k) => onHull(one, k / 44, 0, side)), 0.2, 6, { color: P.chalk, kind: 'metal', ghost: true });
    b.tube(Array.from({ length: 45 }, (_, k) => { const [x, y, z] = onHull(one, k / 44, 0.3, side); return [x, y, z + side * 0.04]; }), 0.13, 5, { ...IRON, ghost: true });
    for (let t = 0.05; t < 0.93; t += 3.1 / one.long) for (const v of [0.14, 0.4]) {
      if (v > 0.3 && b.random() < 0.3) continue;
      const [x, y, z] = onHull(one, t, v, side), [x1, , z1] = onHull(one, t + 0.01, v, side);
      b.at([x, y, z + side * 0.02], Math.atan2(x1 - x, z1 - z) - (side * Math.PI) / 2, () => { b.slab(disc(0.55, 0, 0, 16), 0.09, { color: P.rust, kind: 'metal', ghost: true, bevel: 0.03 }, [disc(0.38, 0, 0, 14)]); b.slab(disc(0.38, 0, 0, 14), 0.03, { color: P.glass, kind: 'glass', glow: b.random() < 0.6 ? 0.8 : 0, bevel: 0, ghost: true, front: true }); });
    }
    // Plates, seen by their seams.
    for (let t = 0.08; t < 0.95; t += 0.085) b.tube(Array.from({ length: 9 }, (_, k) => { const [x, y, z] = onHull(one, t, k / 9, side); return [x, y, z + side * 0.01]; }), 0.035, 4, { color: P.iron, kind: 'metal', ghost: true, fine: true }, false);
    { const [x, y, z] = onHull(one, 0.9, 0.24, side); b.at([x, y, z + side * 0.25], 0, () => anchor(b, 2.4)); }
  }
}
export function anchor(b: Builder, h: number): void {
  b.tube([[0, 0, 0], [0, -h, 0]], h * 0.05, 6, IRON);
  b.tube([[-h * 0.24, -h * 0.16, 0], [h * 0.24, -h * 0.16, 0]], h * 0.04, 6, IRON);
  b.tube(curve([[-h * 0.42, -h * 0.62, 0], [-h * 0.26, -h * 0.94, 0], [0, -h * 1.02, 0], [h * 0.26, -h * 0.94, 0], [h * 0.42, -h * 0.62, 0]], 12), (t) => h * (0.03 + 0.04 * Math.sin(t * Math.PI)), 6, IRON);
}
/** The hole the roots came out of: torn plates about the dark. In the xy plane, facing +z. */
export function breach(b: Builder, w: number, h: number): void {
  const edge = Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * 6.2832, r = b.between(0.82, 1.08); return [Math.cos(a) * w * 0.5 * r, Math.sin(a) * h * 0.5 * r] as P2; });
  b.slab(edge, 0.06, { color: 0x2a1d1a, kind: 'plain', bevel: 0, ghost: true, front: true });
  edge.forEach(([x, y], k) => { const [x1, y1] = edge[(k + 1) % edge.length]; b.at([(x + x1) / 2, (y + y1) / 2, 0.03], 0, () => b.at([0, 0, 0], 0, () => b.slab([[-0.9, 0], [0.9, 0], [0.5, b.between(0.7, 1.7)], [-0.3, b.between(0.5, 1.2)]], 0.08, { color: k % 2 ? P.rust : P.brick, kind: 'metal', ghost: true, wear: 0.4 }), 0, 0), 0, Math.atan2(y, x) - Math.PI / 2); });
}

/** A lattice girder between two points. */
export function girder(b: Builder, from: P3, to: P3, w: number, tint: number = P.gold): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = Math.max(2, Math.round(long / (w * 1.5))), level = Math.hypot(to[0] - from[0], to[2] - from[2]) > 1e-3, look: Look = { color: tint, kind: 'metal', wear: 0.25, ghost: true };
  const d = [0, 1, 2].map((c) => (to[c] - from[c]) / long), side = level ? [d[2] / Math.hypot(d[0], d[2]), 0, -d[0] / Math.hypot(d[0], d[2])] : [1, 0, 0], up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
  const at = (t: number, i: number): P3 => { const s = (i === 0 || i === 3 ? -1 : 1) * w * 0.5, q = (i < 2 ? -1 : 1) * w * 0.5; return [0, 1, 2].map((c) => from[c] + (to[c] - from[c]) * t + side[c] * s + up[c] * q) as P3; };
  for (let i = 0; i < 4; i++) { b.tube([at(0, i), at(1, i)], w * 0.07, 5, { ...look, ghost: false }); for (let k = 0; k < n; k++) b.tube([at(k / n, k % 2 ? i : (i + 1) % 4), at((k + 1) / n, k % 2 ? (i + 1) % 4 : i)], w * 0.04, 4, look, false); }
}
/** On four legs, its arm out along +x. */
export function crane(b: Builder, tall: number, reach: number, load?: () => void): void {
  for (const x of [-3.2, 3.2]) for (const z of [-3.2, 3.2]) girder(b, [x, 0, z], [x * 0.55, tall * 0.62, z * 0.55], 0.7, P.wood);
  for (const y of [0.25, 0.45]) { const w = 3.2 * (1 - 0.72 * y); for (const s of [-1, 1]) { b.tube([[-w, tall * y, s * w], [w, tall * y, s * w]], 0.13, 5, IRON); b.tube([[s * w, tall * y, -w], [s * w, tall * y, w]], 0.13, 5, IRON); } }
  b.at([0, tall * 0.62, 0], 0, () => {
    b.box(5, 0.5, 5, { color: P.rust, kind: 'metal' });
    b.at([-1, 0.5, 0], 0, () => { b.box(4.6, 3, 3.6, { color: P.gold, kind: 'metal', wear: 0.25, bevel: 0.08 }); b.at([2.32, 0.7, 0], Math.PI / 2, () => parts.glazing(b, rectangle(2.6, 1.7, 0.1, 0, 0.85), { bars: [3, 1], lit: 1, frame: P.iron })); });
    b.at([-4, 1, 0], 0, () => b.box(2.2, 2, 3, { color: P.iron, kind: 'metal' }));
    const tip: P3 = [reach, tall * 0.42, 0];
    girder(b, [1.4, 2, 0], tip, 1.3, P.wood); girder(b, [-1.4, 3.4, 0], [-0.6, tall * 0.4, 0], 0.9, P.wood);
    for (const z of [-0.4, 0.4]) { b.tube([[-0.6, tall * 0.4, z], [reach * 0.98, tall * 0.42 + 0.6, z]], 0.06, 4, { ...IRON, ghost: true }); b.tube([[-0.6, tall * 0.4, z], [-4.6, 2.6, z]], 0.06, 4, { ...IRON, ghost: true }); }
    const down = tall * (0.42 + 0.62) * 0.45;
    b.tube([tip, [reach, tall * 0.42 - down, 0]], 0.05, 4, { ...IRON, ghost: true });
    b.at([reach, tall * 0.42 - down - 2.9, 0], 0.5, () => (load ? load() : container(b, P.turquoise)));
  });
}
/** 6 m of corrugated iron. A home when `lived`. Its long side at z = +1.25 looks along +z. */
export function container(b: Builder, tint: number, lived = false): void {
  b.box(6, 2.6, 2.4, { color: tint, kind: 'metal', wear: 0.2, bevel: 0.05 });
  if (!b.far) for (const s of [-1, 1]) for (let k = 0; k < 14; k++) if (!lived || s < 0 || k % 14 < 1 || k > 12) b.at([-2.7 + k * 0.415, 0.2, s * 1.21], 0, () => b.box(0.16, 2.2, 0.06, { color: tint, kind: 'metal', wear: 0.25, bevel: 0.02, ghost: true, fine: true }));
  for (const x of [-2.94, 2.94]) for (const z of [-1.16, 1.16]) b.at([x, 0, z], 0, () => b.box(0.18, 2.66, 0.18, { color: P.rust, kind: 'metal', ghost: true }));
  if (!lived) return;
  b.at([-1.7, 0.05, 1.2], 0, () => b.slab(arch(1, 2.15, 0, 0, 0.4, 10), 0.07, { color: b.pick([P.red, P.gold, P.blue]), kind: 'wood', ghost: true }));
  b.at([1, 1.35, 1.2], 0, () => parts.glazing(b, rectangle(2.5, 1.2, 0.2), { bars: [4, 1], lit: b.random() < 0.7 ? 1 : 0.2, frame: P.chalk }));
  b.at([1, 0.45, 1.5], 0, () => parts.bed(b, 2.4, 0.45, 0.8));
  b.at([1, 2.3, 1.2], 0, () => parts.awning(b, 2.9, 1.1, 0.4, b.pick([P.red, P.gold, P.turquoise])));
}
export function lighthouse(b: Builder, h: number): void {
  const r = h * 0.115, bands = 6;
  b.lathe([[r * 1.9, -1], [r * 1.8, h * 0.05], [r * 1.25, h * 0.08]], 24, { color: P.stone, kind: 'stone' });
  for (let k = 0; k < bands; k++) { const t0 = k / bands, t1 = (k + 1) / bands, w = (t: number) => r * (1.12 - 0.5 * t ** 0.8); b.lathe([[w(t0), h * (0.07 + 0.75 * t0)], [w(t1), h * (0.07 + 0.75 * t1)]], 28, { color: k % 2 ? P.red : P.chalk, wear: 0.12 }); if (k) b.at([-w(t0) * 0.98, h * (0.07 + 0.75 * (t0 + 0.07)), 0], -Math.PI / 2, () => parts.glazing(b, arch(0.9, 1.6, 0, 0, 0.4, 8), { bars: [2, 2], lit: 1, frame: P.wood })); }
  b.at([0, h * 0.82, 0], 0, () => {
    b.lathe([[r * 0.6, -0.6], [r * 1.05, 0], [r * 1.05, 0.3], [0, 0.32]], 24, { color: P.chalk });
    b.lathe([[r * 1.02, 1.3], [r * 1.02, 1.42]], 24, { ...IRON, ghost: true }); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832; b.tube([[Math.sin(a) * r, 0.3, Math.cos(a) * r], [Math.sin(a) * r, 1.4, Math.cos(a) * r]], 0.04, 4, { ...IRON, ghost: true }); }
    b.lathe([[r * 0.5, 0.3], [r * 0.5, h * 0.09]], 12, { color: 0xffdf9c, kind: 'lamp', glow: 1, ghost: true }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.2832; b.tube([[Math.sin(a) * r * 0.54, 0.3, Math.cos(a) * r * 0.54], [Math.sin(a) * r * 0.54, h * 0.09, Math.cos(a) * r * 0.54]], 0.07, 4, { ...IRON, ghost: true }); }
    b.lathe([[r * 0.74, h * 0.088], [r * 0.7, h * 0.1], [r * 0.3, h * 0.14], [r * 0.06, h * 0.155], [r * 0.05, h * 0.2], [0, h * 0.2]], 18, { color: P.turquoise, kind: 'metal' });
  });
}
/** The mast of a great windmill: its wheel is drawn apart, to turn. */
export function mast(b: Builder, tall: number): void {
  const w = tall * 0.085;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([[x * w, 0, z * w], [x * 0.3, tall, z * 0.3]], 0.14, 5, { color: P.wood, kind: 'metal', wear: 0.2 });
  for (let k = 0; k < 6; k++) { const at = (t: number) => w + (0.3 - w) * t, a = at(k / 6), c = at((k + 1) / 6), y = (tall * k) / 6, y1 = (tall * (k + 1)) / 6; for (const s of [-1, 1]) { b.tube([[-a, y, s * a], [c, y1, s * c]], 0.06, 4, { ...IRON, ghost: true }, false); b.tube([[s * a, y, a], [s * c, y1, -c]], 0.06, 4, { ...IRON, ghost: true }, false); if (k) { b.tube([[-a, y, s * a], [a, y, s * a]], 0.06, 4, { ...IRON, ghost: true }, false); b.tube([[s * a, y, -a], [s * a, y, a]], 0.06, 4, { ...IRON, ghost: true }, false); } } }
  b.at([0, tall, 0], 0, () => { b.box(1.1, 1, 2.6, { color: P.rust, kind: 'metal' }); b.at([-0.05, 0.5, 1.2], -Math.PI / 2, () => b.slab([[0, -0.2], [3.4, -1.3], [3.4, 1.3], [0, 0.2]], 0.1, { color: P.red, kind: 'metal' })); });
}
/** Turns about z. */
export function wheel(b: Builder, r: number, blades = 11): void {
  b.lathe([[0, -0.3], [0.5, -0.2], [0.5, 0.2], [0, 0.4]], 10, { ...IRON, ghost: true });
  for (let k = 0; k < blades; k++) b.at([0, 0, 0], 0, () => { b.tube([[0, 0, 0], [0, r * 0.95, 0]], 0.07, 4, { ...IRON, ghost: true }); b.at([0, 0, 0.05], 0.22, () => b.slab([[-r * 0.05, r * 0.3], [r * 0.05, r * 0.3], [r * 0.19, r], [-r * 0.19, r]], 0.07, { color: k % 3 ? P.brick : P.clay, kind: 'metal', ghost: true, wear: 0.2, bevel: 0.02 })); }, 0, (k / blades) * Math.PI * 2);
  for (const t of [0.42, 0.8]) b.tube(Array.from({ length: 41 }, (_, k) => [Math.sin((k / 40) * 6.2832) * r * t, Math.cos((k / 40) * 6.2832) * r * t, 0] as P3), 0.06, 4, { ...IRON, ghost: true }, false);
}
export function buoy(b: Builder, r: number, tint: number = P.red): void {
  b.lathe([[0, 0], [r * 0.7, r * 0.12], [r, r * 0.6], [r, r * 0.95], [r * 0.7, r * 1.2], [0, r * 1.3]], 16, { color: tint, kind: 'metal', wear: 0.3 });
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; b.tube([[Math.sin(a) * r * 0.5, r * 1.2, Math.cos(a) * r * 0.5], [Math.sin(a) * r * 0.16, r * 2.7, Math.cos(a) * r * 0.16]], r * 0.04, 5, IRON); }
  b.at([0, r * 2.65, 0], 0, () => b.lathe([[r * 0.24, 0], [r * 0.26, r * 0.4], [0, r * 0.55]], 10, { color: P.gold, kind: 'metal' }));
}
