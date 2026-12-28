import * as THREE from 'three';
import { stone, tinted } from '../architecture/clay/masonry';
import { box, capsule, carve, cylinder, ellipsoid, fuse, lathe, outline, prism, rect, type Flat, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P3, type Tone } from '../architecture/mesh';
import { bracket, foliage, HUE, plaque, timber } from '../quarter/fittings';
import { rim, tool, tyre } from '../quarter/parts-a';
import { FALLEN } from '../quarter/parts-b';
import type { Own } from './design';

/** Shared by the trades: the bakery, the garage, the workshop, the warehouse. */
export const TAU = Math.PI * 2;
export const IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.2 };
/** Paint that changes from place to place, where `Adobe` asks for one look: `Builder.clay` takes both. */
export const toned = (tone: Tone): Look => tone as unknown as Look;
/** Tiles are never of copper. */
export const tileOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);

/** Turned about y, its radius given at each height: a kiln, a cone, a tank. `steep`: how much the radius changes per metre, at the most. */
export function turnedBy(r: (y: number) => number, y0: number, y1: number, most: number, steep = 0.5): Shape {
  const k = 1 / Math.sqrt(1 + steep * steep);
  return lathe({ box: [-most, y0, most, y1], d: (x, y) => Math.max((x - r(y)) * k, y0 - y, y - y1) });
}
/** Straight between points [height, radius], every turn softened. */
export function profile(points: readonly (readonly [y: number, r: number])[]): (y: number) => number {
  return (y) => {
    if (y <= points[0][0]) return points[0][1];
    for (let k = 1; k < points.length; k++) if (y <= points[k][0]) { const [y0, r0] = points[k - 1], [y1, r1] = points[k], t = (y - y0) / (y1 - y0); return r0 + (r1 - r0) * t * t * (3 - 2 * t) * 0.6 + (r1 - r0) * t * 0.4; }
    return points[points.length - 1][1];
  };
}
/** A flat iron hoop about y, its middle at y = 0. */
export function hoop(b: Builder, r: number, h = 0.1, look: Look = IRON): void { b.lathe([[r - 0.08, -h / 2], [r + 0.035, -h / 2], [r + 0.045, -h / 2 + 0.012], [r + 0.045, h / 2 - 0.012], [r + 0.035, h / 2], [r - 0.08, h / 2]], 30, { ...look, ghost: true }); }

// --- Fire ---------------------------------------------------------------------------------------------------------

/** Logs, embers, three depths of flame over the origin, `wide` along x; or, when nobody has lit it, ash and one black log. */
export function hearth(b: Builder, wide: number, tall: number, lit = true): void {
  if (lit) {
    const tongue = (x: number, z: number, h: number, w: number, color: number, glow: number) => { const lean = b.between(-0.1, 0.1), turn = b.random() * 6; b.tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [x + lean * t + 0.09 * h * Math.sin(t * 5 + turn) * (0.2 + t), h * t, z + 0.03 * Math.sin(t * 4 + turn)] as P3; }), (t) => w * Math.sin(Math.PI * Math.min(1, 0.24 + 0.76 * t)) ** 0.85 + 0.001, 7, { color, kind: 'lamp', glow, ghost: true }, false); };
    const row = (list: readonly number[], z: number, span: number, w: number, color: number, glow: number) => list.forEach((h, k) => tongue(((k + 0.5) / list.length - 0.5) * wide * span + b.between(-0.03, 0.03), z + b.between(-0.03, 0.03), tall * h, wide * w, color, glow));
    row([0.42, 0.78, 0.6, 1, 0.66, 0.86, 0.38], -0.16, 1, 0.13, 0xb81e00, 0.17);
    row([0.36, 0.62, 0.8, 0.5, 0.66, 0.3], -0.04, 0.86, 0.1, 0xff4a08, 0.33);
    row([0.26, 0.5, 0.34, 0.44], 0.06, 0.6, 0.085, 0xff7a18, 0.8);
  }
  for (const [x, z, a] of (lit ? [[-0.2, 0.1, 0.35], [0.22, 0.12, -0.3], [0.02, 0.16, 0.05]] : [[0.1, 0.05, 0.4]]) as [number, number, number][]) b.at([x * wide, 0.05, z], a, () => b.clay(capsule([-0.27 * wide, 0, 0], [0.27 * wide, 0, 0], 0.055, 0.045).uneven(0.012, 0.08, 3), (px) => ({ color: Math.abs(px) > 0.2 * wide ? 0x6b4a38 : 0x2a1812, kind: 'wood', ghost: true }), { cell: 0.03, error: 0.005 }));
  for (let k = 0; k < 14; k++) b.at([b.between(-0.5, 0.5) * wide, 0.015, b.between(0.02, 0.24)], b.random() * 6, () => b.lathe([[0, 0], [0.035, 0.004], [0.03, 0.03], [0, 0.036]], 6, lit && k % 3 ? { color: 0xff5010, kind: 'lamp', glow: 0.35, ghost: true } : { color: lit ? 0x3a2018 : 0x8a7a6c, kind: 'rock', ghost: true }), 0, 0, b.between(0.7, 1.4));
}
/** Smoke of eleven years over something: from `base` to black, `t` 0..1. */
export function smoked(base: number, t: number): number { return new THREE.Color(base).lerp(new THREE.Color(0x3a241b), Math.min(0.86, Math.max(0, t))).getHex(); }

// --- What says the trade ------------------------------------------------------------------------------------------

/** A sign on its iron arm, out of a wall at z = 0; `lost`: it holds by one hook. */
export function sign(b: Builder, out: number, w: number, h: number, color: number, drawing: Flat[], { lost = false, paint = HUE.ivory as number }: { lost?: boolean; paint?: number } = {}): void {
  bracket(b, out, () => b.at([0, 0, lost ? 0.3 : 0], 0, () => { plaque(b, w, h, color, drawing, paint); for (const z of lost ? [0.3] : [-w * 0.33, w * 0.33]) b.tube([[0, 0.12, z], [0, -0.12, z]], 0.016, 6, { ...IRON, ghost: true }); }, lost ? 0.42 : 0));
}
/** An arm of wood out of a wall at z = 0, and its brace. */
export function arm(b: Builder, out: number, look: Look, w = 0.12, under = 0.55): void { timber(b, [0, 0, -0.1], [0, 0.02, out], w, w * 1.15, look); timber(b, [0, -under, 0.0], [0, -w * 0.5, out * 0.72], w * 0.75, w * 0.8, look); }

// --- Leaves that have fallen --------------------------------------------------------------------------------------

/** Dead leaves over a rectangle on y = 0, `h` thick in its middle: a tray, a cart, a bin. */
export function fallen(b: Builder, w: number, d: number, h: number, many = 60, green = 0): void {
  const top = (x: number, z: number) => h * (1 - 0.7 * Math.max(Math.abs(x) / (w / 2), Math.abs(z) / (d / 2)) ** 2), dark = new THREE.Color(FALLEN.low), light = new THREE.Color(FALLEN.high), tone = new THREE.Color();
  b.sheet((u, v) => { const x = (u - 0.5) * w, z = (0.5 - v) * d; const edge = Math.min(1, (0.5 - Math.abs(u - 0.5)) * 9) * Math.min(1, (0.5 - Math.abs(v - 0.5)) * 6); return [x, top(x, z) * (0.12 + 0.88 * edge) * (0.82 + 0.2 * Math.sin(x * 5.1 + z * 3) + 0.12 * Math.sin(x * 12.7)), z]; }, Math.max(4, Math.round(w / 0.16)), Math.max(3, Math.round(d / 0.16)), 0.01, { color: FALLEN.low, kind: 'straw', ghost: true, front: true }, undefined, (u, v) => tone.copy(dark).lerp(light, 0.6 + 0.35 * Math.sin(u * 47 + v * 31)).getHex());
  for (let k = 0; k < (b.far ? many * 0.2 : many); k++) {
    const x = b.between(-0.49, 0.49) * w, z = b.between(-0.49, 0.49) * d, hue = b.random() < green ? b.pick([0x8f9a3c, 0x9fae52]) : b.pick(FALLEN.tints), size = b.between(0.09, 0.17) * (b.far ? 2 : 1);
    b.blade([x, top(x, z), z], b.random() * 6.3, b.between(-0.3, 0.9), size, size * 0.62, b.between(-0.4, 0.9), hue, new THREE.Color(hue).lerp(new THREE.Color(0xe0b050), 0.35).getHex(), 2);
  }
}
/** A seedling: 0 bare earth .. 1 a flower. Stands on y = 0, in its pot of radius `r`. */
export function seedling(b: Builder, r: number, age: number, color: number, alive = true): void {
  const h = r * 1.5;
  b.lathe([[r * 0.68, 0], [r * 0.92, h * 0.76], [r * 1.1, h * 0.79], [r * 1.12, h], [r * 0.96, h], [r * 0.9, h * 0.86], [0, h * 0.88]], 12, { color: tinted(b, color, 0.1), kind: 'terracotta', wear: 0.12, ghost: true });
  if (!alive) { b.tube(curve([[0, h * 0.85, 0], [0.01, h + r * age, 0], [r * 0.7, h + r * 1.6 * age, 0]], 6), 0.007, 4, { color: 0x8a7048, kind: 'wood', ghost: true, fine: true }); return; }
  if (age < 0.12) return;
  const tall = r * (0.5 + 2.7 * age);
  b.tube([[0, h * 0.86, 0], [0.012, h + tall * 0.5, 0], [0, h + tall, 0]], 0.009 + 0.008 * age, 5, { color: 0x6f8f3e, kind: 'plain', ghost: true });
  for (let k = 0, n = 2 + Math.round(age * 6); k < n; k++) { const t = (k + 1) / n; b.blade([0, h + tall * t * 0.96, 0], k * 2.4 + 0.6, b.between(0.3, 0.8), r * (1 + 1.1 * age) * (1.2 - 0.5 * t), r * (0.55 + 0.4 * age), 0.8, HUE.leaf, HUE.young, 3); }
  if (age > 0.75) for (let k = 0; k < 6; k++) b.blade([0, h + tall, 0], (k / 6) * TAU, 0.5, r * 0.85, r * 0.6, 0.7, 0xe07a3a, 0xf5c25a, 2);
}
/** A basket for the far corners: the look of a woven one for a quarter of its triangles. */
export function creel(b: Builder, r: number, h: number, fill: () => void = () => {}): void {
  const rows = 6, ring: [number, number][] = [[r * 0.6, 0]];
  for (let k = 0; k < rows; k++) { const own = r * (0.8 + (0.24 * k) / rows); ring.push([own, (h * (k + 0.08)) / rows], [own + 0.02, (h * (k + 0.5)) / rows], [own, (h * (k + 0.92)) / rows]); }
  b.lathe([...ring, [r * 0.98, h], [r * 0.92, h * 0.72], [0, h * 0.7]], 14, { color: tinted(b, 0xb98548, 0.08), kind: 'straw', ghost: true }, TAU, (turn, along) => 0.86 + 0.14 * Math.sin(turn * TAU * 14 + Math.floor(along * 18) * Math.PI));
  b.at([0, h * 0.72, 0], 0, fill);
}
/** Bread as big as a hat: round with its cross, or long along x with its cuts, opened by the fire. */
export function loaf(b: Builder, long = false, size = 1): void {
  const look: Look = { color: 0xc27a36, kind: 'plain', ghost: true };
  b.at([0, 0, 0], 0, () => b.stamp(long ? 'loaf long' : 'loaf round', (o) => {
    if (!long) { o.lathe([[0.15, 0], [0.19, 0.03], [0.197, 0.065], [0.17, 0.11], [0.12, 0.138], [0.06, 0.15], [0, 0.154]], 16, look, TAU, (turn, along) => { const side = Math.abs(((turn * 4) % 1) - 0.5); return along < 0.2 ? 0.62 : side > 0.4 && along > 0.55 ? 1.75 : 1.06 - 0.3 * along; }); return; }
    const rows: [number, number][] = Array.from({ length: 13 }, (_, k) => { const t = k / 6 - 1; return [0.088 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 3.2)), t * 0.3]; });
    o.at([0, 0.062, 0], 0, () => o.lathe(rows, 10, look, TAU, (turn, along) => { const up = Math.cos((turn - 0.25) * TAU); return up < -0.3 ? 0.62 : up > 0.5 && Math.round(along * 12 + (turn - 0.25) * 6) % 3 === 0 ? 1.65 : 1.05 - 0.22 * up; }), 0, Math.PI / 2);
  }), 0, 0, size);
}
/** A big jar by the door: two bands of slip, a line of scales; water in it when somebody fills it. */
export function jar(b: Builder, r: number, h: number, color: number, full = true): void {
  const rows: [number, number][] = [[r * 0.56, 0], [r * 0.68, h * 0.08], [r * 0.9, h * 0.28], [r, h * 0.46], [r * 0.985, h * 0.54], [r * 0.95, h * 0.62], [r * 0.9, h * 0.72], [r * 0.72, h * 0.86], [r * 0.7, h * 0.9], [r * 0.84, h * 0.97], [r * 0.84, h], [r * 0.72, h * 0.99], [r * 0.6, h * 0.88]];
  b.lathe(rows, 22, { color, kind: 'terracotta', wear: 0.08 }, TAU, (turn, along) => { const k = Math.round(along * 12); return k === 4 || (k === 6 && Math.round(turn * 22) % 2) ? 1.9 : 1; });
  if (full) b.at([0, h * 0.89, 0], 0, () => b.slabRound(r * 0.64, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true }));
}

// --- Wheels and tools ---------------------------------------------------------------------------------------------

/** A picture for a sign out of a drawing of parts-a, turned. */
export function drawn(points: readonly (readonly [number, number])[], size: number, turn = 0): Flat { const c = Math.cos(turn), s = Math.sin(turn); return outline(points.map(([x, y]) => [(x * c - y * s) * size, (x * s + y * c) * size])); }
/** An old truck, its nose toward +z, its wheels on y = 0. `shoe`: one wheel is off, bricks hold it. */
export function truck(b: Builder, color: number, shoe = true, bed = false): void {
  b.at([0, 0.32, 0], 0, () => {
    const paint: Look = { color, kind: 'metal', wear: 0.24 }, fenders: Shape[] = [];
    for (const s of [-1, 1]) fenders.push(ellipsoid(0.27, 0.36, 0.56).at(s * 0.72, 0.42, 0.62), box(0.36, 0.2, 1.1, 0.08).at(s * 0.74, 0.16, -0.7));
    const arches = [-1, 1].map((s) => cylinder(0.4, 0.8).at(s * 0.98 - 0.4, 0.2, 0.62, 0, 0, -Math.PI / 2));
    b.clay(carve(0.03, fuse(0.07, box(1.42, 0.94, 1.1, 0.16).at(0, 0.22, -0.7), box(1.24, 0.72, 0.94, 0.17).at(0, 0.98, -0.78), box(0.98, 0.62, 1.3, 0.2).at(0, 0.3, 0.45), ...fenders), ...arches, prism(rect(1.02, 0.4, 0, 1.34, 0.08), -0.55, 0.6), box(1.05, 0.62, 0.8, 0.08).at(0, 0.9, -0.8), box(2, 0.42, 0.58, 0.08).at(0, 1.13, -0.78), prism(rect(0.72, 0.44, 0, 0.56, 0.06), 1.03, 2)),
      (_, y, z) => (y > 1.36 ? { ...paint, color: HUE.pale, wear: 0.08 } : z > 1.02 && y > 0.3 && y < 0.8 ? { color: 0x3a302b, kind: 'metal', wear: 0.3 } : paint), { cell: 0.075, error: 0.009, care: 0.8, bump: 0.12 });
    for (let k = 0; k < 5; k++) b.at([0, 0.39 + k * 0.088, 1.05], 0, () => b.box(0.7, 0.03, 0.03, { color: 0xc9bda2, kind: 'metal', wear: 0.35, ghost: true, bevel: 0 }));
    for (const s of [-1, 1]) b.at([s * 0.56, 0.62, 1.0], 0, () => { b.lathe([[0.15, -0.1], [0.155, 0.02], [0.13, 0.045], [0.118, 0.02], [0.07, 0.045], [0, 0.052]], 14, { color: 0xd9ccae, kind: 'metal', wear: 0.2, ghost: true }); }, Math.PI / 2);
    timber(b, [-0.92, 0.18, 1.24], [0.9, 0.12, 1.22], 0.14, 0.09, { color: 0xb7ac96, kind: 'metal', wear: 0.4 });
    const wheel = (x: number, z: number, s: number) => b.at([x, 0.02, z], 0, () => { tyre(b, 0.34, 0.22); rim(b, 0.19, 0.22, HUE.pale); }, 0, s * -Math.PI / 2);
    wheel(0.68, 0.62, 1); if (!shoe) wheel(-0.68, 0.62, -1); else for (let k = 0; k < 3; k++) b.at([-0.72, -0.27 + k * 0.1, 0.6], k * 0.3, () => b.box(0.34, 0.09, 0.26, { color: 0xa8573a, kind: 'terracotta', bevel: 0.012 }));
    wheel(0.68, -1.5, 1); wheel(-0.68, -1.5, -1);
    if (bed) b.at([0, 0.36, -2.2], 0, () => { b.box(1.5, 0.09, 1.9, { color: 0x7d5538, kind: 'wood', wear: 0.3 }); for (const s of [-1, 1]) for (const y of [0.2, 0.42]) b.at([s * 0.74, y, 0], 0, () => b.box(0.045, 0.16, 1.9, { color: tinted(b, 0x9a6a48, 0.1), kind: 'wood', wear: 0.3 })); });
    for (const s of [-1, 1]) b.tube([[s * 0.3, 0.12, 0.9], [s * 0.3, 0.12, -2.9]], 0.05, 6, { color: 0x4a3a32, kind: 'metal', wear: 0.4 });
  });
}
/** A chassis whose owner has not come back, along x, its nose toward -x. Where the engine was, a plant has grown; dry when nobody waters it. */
export function chassis(b: Builder, alive: boolean, flower: number, light: number): void {
  const rust: Look = { color: 0x8a4e34, kind: 'metal', wear: 0.55 };
  for (const s of [-1, 1]) b.at([0, 0.42, s * 0.36], 0, () => b.tube(curve([[-1.55, 0.06, 0], [-1.0, 0.1, 0], [-0.4, 0, 0], [0.7, 0, 0], [1.15, 0.12, 0], [1.5, 0.08, 0]], 14), 0.055, 6, rust));
  for (const x of [-1.45, -0.5, 0.45, 1.4]) timber(b, [x, 0.45, -0.38], [x, 0.45, 0.38], 0.08, 0.08, rust);
  for (const [x, z, on] of [[-1.05, 0.62, 1], [1.05, 0.62, 1], [-1.05, -0.62, 1], [1.05, -0.62, 0]] as const) if (on) b.at([x, 0.33, z], 0, () => b.at([0, 0, z > 0 ? -0.11 : 0.11], 0, () => { tyre(b, 0.33, 0.22); rim(b, 0.18, 0.22, 0xb7ac96); }, z > 0 ? Math.PI / 2 : -Math.PI / 2)); else b.at([x, 0, z], 0.3, () => stone(b, 0.3, 0.34, 0.26, { color: 0xb98d62, kind: 'stone' }));
  b.at([-1.4, 0.45, 0], -Math.PI / 2, () => { b.slab(rectangle(0.66, 0.62, 0.1, 0, 0.32), 0.1, { color: 0x6f6a5a, kind: 'metal', wear: 0.4, bevel: 0.02 }, [rectangle(0.5, 0.46, 0.05, 0, 0.32)]); b.slab(rectangle(0.5, 0.46, 0, 0, 0.32), 0.05, { color: 0x3a302b, kind: 'metal', ghost: true, bevel: 0 }); });
  b.tube([[0.12, 0.45, 0.16], [0.42, 1.02, 0.16]], 0.022, 7, rust);
  b.at([0.43, 1.04, 0.16], Math.PI / 2, () => { b.tube(Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * TAU; return [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0] as P3; }), 0.02, 6, { color: 0x3a2a24, kind: 'plain', ghost: true }, false); for (const a of [0.5, 2.6, 4.7]) b.tube([[0, 0, 0], [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0]], 0.012, 4, rust, false); }, 0.5);
  b.at([0.78, 0.47, 0.05], -Math.PI / 2, () => { b.box(0.9, 0.16, 0.42, { color: 0x8a5038, kind: 'plain', wear: 0.4, bevel: 0.05, soft: true, ghost: true }); b.at([0, 0.14, -0.22], 0, () => b.slab(rectangle(0.9, 0.48, 0.08, 0, 0.24), 0.12, { color: 0x8a5038, kind: 'plain', wear: 0.4, bevel: 0.03, ghost: true }), -0.2); });
  if (alive) foliage(b, [{ at: [-0.75, 0.85, 0], r: 0.55 }, { at: [-0.35, 1.3, 0.1], r: 0.38 }, { at: [-1.0, 1.2, -0.1], r: 0.32 }, { at: [-0.2, 0.62, 0.42], r: 0.3 }, { at: [-1.2, 0.55, 0.45], r: 0.24 }, { at: [0.35, 0.72, -0.1], r: 0.24 }], { leaf: 0.18, thick: 1, flower: 0.36, tints: [flower, light, flower], low: 0x6d8a38, high: 0xa3b048 });
  else for (let k = 0; k < 7; k++) { const a = k * 0.9, l = b.between(0.6, 1.1); b.tube(curve([[-0.75, 0.45, 0], [-0.75 + 0.2 * Math.cos(a), 0.45 + l * 0.7, 0.2 * Math.sin(a)], [-0.75 + 0.62 * l * Math.cos(a), 0.45 + l * 0.75, 0.6 * l * Math.sin(a)]], 7), (t) => 0.022 - 0.016 * t, 5, { color: 0x8a7048, kind: 'wood', ghost: true }); }
}
/** The board of the tools: every one has its drawing, one drawing has no tool; when they left they took all but one. */
export function toolBoard(b: Builder, w: number, alive: boolean, shadow: number): void {
  const n = Math.max(3, Math.round(w / 0.44)), h = 1.3, list = ['wrench', 'hammer', 'pliers', 'saw', 'shears', 'trowel'] as const, lost = n + 1;
  b.slab(rectangle(w, h, 0.03), 0.03, { color: 0xead9b0, kind: 'wood', wear: 0.18, bevel: 0.01, ghost: true, front: true });
  for (let k = 0; k < n * 2; k++) { const which = list[(k * 5 + (k >= n ? 2 : 0)) % 6], x = ((k % n) + 0.5) / n * w - w / 2, y = k < n ? 0.31 : -0.32, long = b.between(0.4, 0.5); b.at([x, y, 0.034], b.between(-0.05, 0.05), () => { tool(b, which, long * 1.14, { color: shadow, kind: 'plain', bevel: 0 }); if (alive ? k !== lost : k === lost) b.at([0.01, 0, 0.02], 0, () => tool(b, which, long, { color: k % 3 ? 0x8d8780 : 0xa5603f, kind: 'metal', wear: 0.25 })); }); }
}
/** Somebody who moves house: a crown of leaves over its ball of earth and roots, in two slings from the hook at the origin. */
export function moving(b: Builder, alive: boolean, flower: number, size = 1): void {
  const sling: Look = { color: 0xc9a35e, kind: 'cloth', ghost: true };
  if (!alive) { b.tube([[-0.16, -0.05, 0], [-0.12, -0.75, 0.05], [0.1, -0.8, 0], [0.15, -0.04, 0]], 0.018, 5, sling); return; }
  b.at([0, -1.15 * size, 0], 0, () => {
    b.clay(ellipsoid(0.36, 0.32, 0.36).uneven(0.05, 0.16, 5), { color: 0x5a3826, kind: 'sand', wear: 0.2 }, { cell: 0.07, error: 0.01 });
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = b.between(0.12, 0.3); b.tube(curve([[Math.sin(a) * r, -0.12, Math.cos(a) * r], [Math.sin(a) * r * 1.3, -0.42, Math.cos(a) * r * 1.3], [Math.sin(a + 0.5) * r, b.between(-0.85, -0.55), Math.cos(a + 0.5) * r]], 6), (t) => 0.02 - 0.015 * t, 4, { color: 0xc9a583, kind: 'wood', ghost: true }, false); }
    for (const s of [-1, 1]) b.tube(curve([[0, 1.1, 0], [s * 0.42, 0.25, 0.1], [s * 0.34, -0.12, 0.12], [0, -0.33, 0.1 * s], [-s * 0.3, -0.16, -0.1]], 14), 0.022, 5, sling);
    b.tube([[0, 0.25, 0], [0.04, 0.62, 0], [0, 1.0, 0]], 0.045, 7, { color: 0x7a5a3a, kind: 'wood', ghost: true });
    foliage(b, [{ at: [0, 0.78, 0], r: 0.42 }, { at: [0.3, 0.55, 0.12], r: 0.26 }, { at: [-0.32, 0.6, 0.05], r: 0.28 }], { leaf: 0.17, thick: 1.05, flower: 0.3, tints: [flower], low: 0x6d8a38, high: 0xa9b54e });
  }, 0.03, 0.05, size);
}
/** The pot that had become too tight, broken; the new one, and the spade in the earth. */
export function repotting(b: Builder, color: number, alive: boolean): void {
  for (const [turn, at, lie] of [[0.9, [0.02, 0.05, 0.2], -1.35], [-1.8, [-0.18, 0, -0.25], 0.1]] as [number, P3, number][]) b.at(at, turn, () => b.sheet((u, v) => { const a = (u - 0.5) * 2.9, r = 0.17 + 0.09 * v + 0.012 * Math.sin(u * 17) * v; return [Math.sin(a) * r, v * (0.42 + 0.06 * Math.sin(u * 13)), Math.cos(a) * r]; }, 10, 4, 0.03, { color: 0xb4623f, kind: 'terracotta', wear: 0.2, ghost: true }, { color: 0x8a4a32, kind: 'terracotta' }), lie);
  b.at([0.95, 0, 0.05], 0, () => { b.clay(ellipsoid(0.5, 0.36, 0.42).uneven(0.05, 0.2, 7, 2), { color: alive ? 0x4a2f20 : 0x8a6a4c, kind: 'sand', wear: 0.2 }, { cell: 0.08, error: 0.01, floor: 0 }); if (alive) b.at([0, 0.25, 0.08], 0.5, () => { b.tube([[0, 0, 0], [0.1, 1.05, 0.1]], 0.024, 7, { color: 0xa5733f, kind: 'wood', ghost: true }); b.slab([[-0.12, -0.22], [0.12, -0.22], [0.13, 0.05], [-0.13, 0.05]], 0.02, { color: 0x8d8780, kind: 'metal', wear: 0.4, bevel: 0.006, ghost: true }); }); });
  if (alive) b.at([-0.85, 0, 0.1], 0, () => jar(b, 0.34, 0.62, color, false));
}
