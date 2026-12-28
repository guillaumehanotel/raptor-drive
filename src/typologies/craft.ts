import * as THREE from 'three';
import { stone, tinted } from '../architecture/clay/masonry';
import { box, capsule, carve, cylinder, ellipsoid, fuse, lathe, noise, outline, prism, rect, rule, type Flat, type Shape } from '../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P3, type Tone } from '../architecture/mesh';
import { bracket, foliage, HUE, plaque, timber } from '../quarter/fittings';
import { chain, lerp, log, rim, tin, tool, tyre } from '../quarter/parts-a';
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

/** A closed skin, of which nobody will ever see the inside: `Builder.sheet` without the triangles of its under side. */
export function skin(b: Builder, form: (u: number, v: number) => P3, nu: number, nv: number, look: Look, paint?: (u: number, v: number) => number): void {
  const { index } = b.solid, from = index.length, half = (n: number) => (b.far ? Math.max(2, Math.ceil(n / 2)) : n);
  b.sheet(form, nu, nv, 0, look, look, paint);
  index.length = Math.min(index.length, from + half(nu) * half(nv) * 6);
}

// --- Fire ---------------------------------------------------------------------------------------------------------

/**
 * One tongue of fire along `line`, `w` thick at its root: yellow there, red higher, and at its tip the colour of the smoke,
 * where it goes out. In bands, for a light changes from piece to piece only. (The wall shader puts out by day any lamp
 * whose green is over a third of its red: the yellow comes from the glow.)
 */
function tongue(b: Builder, line: P3[], w: number, heat: number): void {
  const path = curve(line, 17), tone = new THREE.Color(), next = new THREE.Color(), bands = 8;
  const at = (v: number): P3 => { const q = Math.min(0.9999, v) * (path.length - 1), k = Math.floor(q), f = q - k; return [0, 1, 2].map((i) => path[k][i] + (path[k + 1][i] - path[k][i]) * f) as P3; };
  const steps: [number, number][] = [[0, 0xff8c1c], [0.3, 0xff7814], [0.55, 0xe2480a], [0.8, 0x8c2208], [1.01, 0x35100a]];
  const hue = (v: number): number => { const q = Math.min(1, v / heat); let k = 0; while (k < 3 && q > steps[k + 1][0]) k++; return tone.setHex(steps[k][1]).lerp(next.setHex(steps[k + 1][1]), (q - steps[k][0]) / (steps[k + 1][0] - steps[k][0])).getHex(); };
  const from = b.random() * 6;
  for (let n = 0; n < bands; n++) {
    const v0 = n / bands, v1 = (n + 1) / bands, middle = Math.min(1, (v0 + v1) / 2 / heat);
    // Flat like a leaf that turns on itself, never round like a drop.
    skin(b, (u, q) => { const v = v0 + (v1 - v0) * q, p = at(v), a = -u * TAU, r = w * (1 + 0.3 * Math.sin(Math.min(1, v * 2.4) * Math.PI)) * (1 - v) ** 1.15 * (1 + 0.14 * Math.sin(v * 17 + from)) + 0.001, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.5, twist = 0.6 * Math.sin(v * 5 + from); return [p[0] + x * Math.cos(twist) - z * Math.sin(twist), p[1], p[2] + x * Math.sin(twist) + z * Math.cos(twist)]; }, 7, 1, { color: 0xffffff, kind: 'lamp', glow: 0.5 * (1 - middle) ** 1.5, ghost: true }, (_, q) => hue(v0 + (v1 - v0) * q));
  }
}
/** Logs and embers over the origin, `wide` along x, and three or four tongues that lean together toward the flue; or, when nobody has lit it, ash and one black log. */
export function hearth(b: Builder, wide: number, tall: number, lit = true): void {
  if (lit) {
    const lean = (b.random() < 0.5 ? -1 : 1) * 0.07 * wide;
    // Three behind, tall and red, and three low before them, where it is hottest.
    for (const [x, h, w, z, heat] of [[-0.04, 0.96, 0.125, -0.16, 0.62], [0.2, 0.7, 0.1, -0.13, 0.55], [-0.25, 0.6, 0.075, -0.1, 0.6], [0.07, 0.42, 0.06, 0.03, 0.95], [-0.13, 0.32, 0.05, 0.05, 1], [0.32, 0.36, 0.05, -0.02, 0.7]]) {
      const x0 = x * wide, top = tall * h * b.between(0.92, 1.08), q = b.between(-0.04, 0.04), out = Math.sign(x) * 0.05 * wide;
      tongue(b, [[x0, -0.07, z], [x0 + out * 1.6 + q, top * 0.3, z - 0.02], [x0 * 0.7 + lean * 1.1 - q, top * 0.6, z - 0.05], [x0 * 0.6 + lean * 0.7 + q, top * 0.82, z - 0.08], [x0 * 0.5 + lean * 1.4, top, z - 0.12]], wide * w, heat);
    }
    // What the fire has left between the logs and all around: one bed of embers, white where it breathes, red at its rim.
    b.at([0, 0.004, 0.04], 0, () => b.sheet((u, v) => { const a = u * TAU, r = 1 - v; return [Math.cos(a) * r * wide * 0.6, 0.11 * v ** 0.6 * (1 + 0.22 * Math.sin(u * 44) * Math.sin(v * 9 + u * 13)), -Math.sin(a) * r * 0.44]; }, 26, 6, 0, { color: 0xffffff, kind: 'lamp', glow: 0.24, ghost: true, front: true }, undefined, (u, v) => { const spark = Math.sin(u * 61 + v * 7) * Math.sin(v * 23 + u * 19); return v < 0.12 ? 0x7a1c06 : spark > 0.3 ? 0x8a2408 : v > 0.45 ? 0xff8216 : 0xd8480c; }));
  }
  for (const [x, z, a] of (lit ? [[-0.2, 0.1, 0.35], [0.22, 0.12, -0.3], [0.02, 0.16, 0.05]] : [[0.1, 0.05, 0.4]]) as [number, number, number][]) b.at([x * wide, 0.05, z], a, () => b.clay(capsule([-0.27 * wide, 0, 0], [0.27 * wide, 0, 0], 0.055, 0.045).uneven(0.012, 0.08, 3), (px) => ({ color: Math.abs(px) > 0.2 * wide ? 0x6b4a38 : 0x2a1812, kind: 'wood', ghost: true }), { cell: 0.03, error: 0.005 }));
  for (let k = 0; k < 14; k++) b.at([b.between(-0.5, 0.5) * wide, 0.015, b.between(0.02, 0.24)], b.random() * 6, () => b.lathe([[0, 0], [0.035, 0.004], [0.03, 0.03], [0, 0.036]], 6, lit && k % 3 ? { color: 0xe03c08, kind: 'lamp', glow: 0.12, ghost: true } : { color: lit ? 0x3a2018 : 0x8a7a6c, kind: 'rock', ghost: true }), 0, 0, b.between(0.7, 1.4));
}
/** The far side of an oven that has its fire: it sends the light back, bright over the embers, dying toward its crown. In the frame of `vault`. */
export function glowing(b: Builder, rx: number, ry: number, rz: number): void {
  const low = new THREE.Color(0xff7a16), high = new THREE.Color(0x4a1408), tone = new THREE.Color();
  // One looks down into it: its floor is seen before its back. Embers all over, hotter toward the logs.
  for (let n = 0; n < 3; n++) b.sheet((u, v) => { const a = u * TAU, r = 1 - (n + v) / 3; return [Math.cos(a) * r * rx * 0.86, 0.012 + 0.02 * Math.sin(u * 31 + n) * Math.sin(v * 5 + u * 17), -Math.sin(a) * r * rz * 1.02]; }, 22, 2, 0, { color: 0xffffff, kind: 'lamp', glow: [0.2, 0.27, 0.36][n], ghost: true, front: true }, undefined, (u, v) => (Math.sin(u * 53 + n * 2) * Math.sin(v * 9 + u * 29) > 0.2 ? 0xa02a06 : [0xe0480a, 0xf0580c, 0xff7014][n]));
  for (let n = 0; n < 4; n++) b.sheet((u, v) => { const a = (n + v) * 0.25 * 1.45, turn = (u - 0.5) * 3.1; return [Math.sin(turn) * Math.cos(a) * rx * 0.8, Math.sin(a) * ry * 0.84 - 0.01, -Math.cos(turn) * Math.cos(a) * rz * 0.8]; }, 14, 2, 0, { color: 0xffffff, kind: 'lamp', glow: 0.13 * (1 - n * 0.27), ghost: true, front: true }, undefined, (_, v) => tone.copy(low).lerp(high, Math.min(1, (n + v) / 3.4)).getHex());
}
/** Smoke of eleven years over something: from `base` to black, `t` 0..1. */
/** The inside of an oven, closed whatever has been dug beside it: half an egg of black bricks around the origin, its mouth toward +z, its floor at y = -0.02. */
export function vault(b: Builder, rx: number, ry: number, rz: number): void {
  const tone = (y: number) => smoked(0xa05c3e, 0.35 + (0.5 * Math.max(0, y)) / ry);
  b.sheet((u, v) => { const a = u * TAU, q = 0.82 + v * (Math.PI - 0.82), flat = Math.sin(q); return [Math.cos(a) * flat * rx, Math.max(-0.02, Math.sin(a) * flat * ry), Math.cos(q) * rz]; }, 16, 8, 0, { color: 0x5a3426, kind: 'brick', wear: 0.2, ghost: true }, { color: 0x2a1812, kind: 'plain', ghost: true }, (u, v) => tone(Math.sin(u * TAU) * Math.sin(0.82 + v * 2.32) * ry));
}
export function smoked(base: number, t: number): number { return new THREE.Color(base).lerp(new THREE.Color(0x3a241b), Math.min(0.86, Math.max(0, t))).getHex(); }

// --- What time does to a wall -------------------------------------------------------------------------------------

/** Water that has run for years: where it leaves, how wide it is, how far down it goes. `green`: it still does. */
export interface Stain { x: number; y: number; z?: number; wide?: number; long?: number; hue?: number }
/** Three scales on one coat: the first metre redder, for the street splashes it; a long stain under each cause; and the strokes of the hand, which the paint already has. */
export function aged(own: Own, stains: readonly Stain[] = [], among: (x: number, y: number, z: number, look: Look) => Look = (_x, _y, _z, look) => look): Look {
  const base = new THREE.Color(own.wall.color), low = new THREE.Color(own.dress.foot), tone = new THREE.Color(), run = new THREE.Color(), strength = 0.55 + own.design.wear * 0.6, strong = own.wall.kind === 'plaster' || !own.wall.kind ? 1 : 0.5;
  return toned((x, y, z) => {
    const n = noise(x * 0.9 + 3, 1.7, z * 0.9), rise = 0.85 + 0.55 * n; tone.copy(base).lerp(low, 0.34 * strength * strong * Math.min(1, Math.max(0, 1.25 - y / rise)));
    for (const { x: sx, y: sy, z: sz, wide = 0.45, long = 1.6, hue = 0x6d6248 } of stains) {
      if (y > sy + 0.05 || (sz !== undefined && Math.abs(z - sz) > 0.7)) continue;
      const down = (sy - y) / long, off = Math.abs(x - sx + 0.12 * noise(x * 2, y * 1.3, z)) / (wide * (0.5 + 0.4 * Math.min(1, down * 2))); if (down < 1.15 && off < 1) tone.lerp(run.setHex(hue), 0.62 * strength * strong * (1 - off * off) * Math.min(1, 1.2 - down));
    }
    return among(x, y, z, { ...own.wall, color: tone.getHex() });
  });
}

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
  b.lathe([[r * 0.68, 0], [r * 0.92, h * 0.76], [r * 1.1, h * 0.79], [r * 1.12, h], [r * 0.96, h], [r * 0.9, h * 0.86], [0, h * 0.88]], r < 0.18 ? 9 : 12, { color: tinted(b, color, 0.1), kind: 'terracotta', wear: 0.12, ghost: true });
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
  const rows: [number, number][] = [[r * 0.56, 0], [r * 0.68, h * 0.08], [r * 0.9, h * 0.28], [r, h * 0.46], [r * 0.985, h * 0.54], [r * 0.95, h * 0.62], [r * 0.9, h * 0.72], [r * 0.72, h * 0.86], [r * 0.7, h * 0.9], [r * 0.84, h * 0.97], [r * 0.84, h], [r * 0.72, h * 0.99], [r * 0.6, h * 0.88]].filter((_, k) => r > 0.2 || ![1, 4, 6, 8, 11].includes(k)) as [number, number][];
  const sides = r < 0.2 ? 11 : 20;
  b.lathe(rows, sides, { color, kind: 'terracotta', wear: 0.08 }, TAU, (turn, along) => { const k = r > 0.2 ? Math.round(along * 12) : -1; return k === 4 || (k === 6 && Math.round(turn * sides) % 2) ? 1.9 : 1; });
  if (full) b.at([0, h * 0.89, 0], 0, () => b.slabRound(r * 0.64, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true }));
}

// --- Wheels and tools ---------------------------------------------------------------------------------------------

/** A picture for a sign out of a drawing of parts-a, turned. */
export function drawn(points: readonly (readonly [number, number])[], size: number, turn = 0): Flat { const c = Math.cos(turn), s = Math.sin(turn); return outline(points.map(([x, y]) => [(x * c - y * s) * size, (x * s + y * c) * size])); }
/** An old truck, its nose toward +z, its wheels on y = 0. `shoe`: one wheel is off, bricks hold it; `open`: its bonnet is up and its engine out; `bed`: planks behind, and what they carry. */
export function truck(b: Builder, color: number, { shoe = false, bed, open = false }: { shoe?: boolean; bed?: () => void; open?: boolean } = {}): void {
  b.at([0, 0.32, 0], 0, () => {
    const paint: Look = { color, kind: 'metal', wear: 0.24 }, fenders: Shape[] = [];
    for (const s of [-1, 1]) fenders.push(ellipsoid(0.27, 0.36, 0.56).at(s * 0.72, 0.42, 0.62), box(0.36, 0.2, 1.1, 0.08).at(s * 0.74, 0.16, -0.7));
    const arches = [-1, 1].map((s) => cylinder(0.4, 0.8).at(s * 0.98 - 0.4, 0.2, 0.62, 0, 0, -Math.PI / 2));
    b.clay(carve(0.03, fuse(0.07, box(1.42, 0.94, 1.1, 0.16).at(0, 0.22, -0.7), box(1.24, 0.72, 0.94, 0.17).at(0, 0.98, -0.78), box(0.98, 0.62, 1.3, 0.2).at(0, 0.3, 0.45), ...fenders), ...arches, prism(rect(1.02, 0.4, 0, 1.34, 0.08), -0.55, 0.6), box(1.05, 0.62, 0.8, 0.08).at(0, 0.9, -0.8), box(2, 0.42, 0.58, 0.08).at(0, 1.13, -0.78), prism(rect(0.72, 0.44, 0, 0.56, 0.06), 1.03, 2), ...(open ? [box(0.72, 0.6, 0.86, 0.06).at(0, 0.56, 0.4)] : [])),
      (_, y, z) => (y > 1.36 ? { ...paint, color: HUE.pale, wear: 0.08 } : z > 1.02 && y > 0.3 && y < 0.8 ? { color: 0x3a302b, kind: 'metal', wear: 0.3 } : paint), { cell: 0.075, error: 0.009, care: 0.8, bump: 0.12, zones: open ? [{ in: box(0.74, 0.32, 0.88, 0.06).at(0, 0.54, 0.4), look: { color: 0x3a2a24, kind: 'metal', wear: 0.4 } }] : [] });
    if (open) { b.at([0, 0.93, -0.08], 0, () => { b.sheet((u, v) => { const x = (u - 0.5) * 0.92; return [x, 0.05 - 0.22 * (x / 0.46) ** 4 * 0.4, (1 - v) * 0.98]; }, 8, 4, 0.03, paint, { color: 0x5a4a40, kind: 'metal', wear: 0.4 }); }, -1.02); b.tube([[0.34, 0.9, 0.62], [0.36, 1.42, 0.24]], 0.014, 5, IRON); for (const [x, y] of [[-0.2, 0.0], [0.14, 0.06]]) b.tube(curve([[x, 0.6, 0.2], [x + 0.06, 0.95 + y, 0.4], [x * 1.4, 0.93, 0.72], [x * 1.7, 0.72, 0.92]], 9), 0.024, 5, { color: x < 0 ? 0x3b3431 : HUE.copper, kind: 'plain', ghost: true }); }
    for (let k = 0; k < 5; k++) b.at([0, 0.39 + k * 0.088, 1.05], 0, () => b.box(0.7, 0.03, 0.03, { color: 0xc9bda2, kind: 'metal', wear: 0.35, ghost: true, bevel: 0 }));
    for (const s of [-1, 1]) b.at([s * 0.56, 0.62, 1.0], 0, () => { b.lathe([[0.15, -0.1], [0.155, 0.02], [0.13, 0.045], [0.118, 0.02], [0.07, 0.045], [0, 0.052]], 14, { color: 0xd9ccae, kind: 'metal', wear: 0.2, ghost: true }); }, Math.PI / 2);
    timber(b, [-0.92, 0.18, 1.24], [0.9, 0.12, 1.22], 0.14, 0.09, { color: 0xb7ac96, kind: 'metal', wear: 0.4 });
    const wheel = (x: number, z: number, s: number) => b.at([x, 0.02, z], 0, () => { tyre(b, 0.34, 0.22); rim(b, 0.19, 0.22, HUE.pale); }, 0, s * -Math.PI / 2);
    wheel(0.68, 0.62, 1); if (!shoe) wheel(-0.68, 0.62, -1); else for (let k = 0; k < 3; k++) b.at([-0.72, -0.27 + k * 0.1, 0.6], k * 0.3, () => b.box(0.34, 0.09, 0.26, { color: 0xa8573a, kind: 'terracotta', bevel: 0.012 }));
    wheel(0.68, -1.5, 1); wheel(-0.68, -1.5, -1);
    if (bed) b.at([0, 0.36, -2.2], 0, () => { b.box(1.5, 0.09, 1.9, { color: 0x7d5538, kind: 'wood', wear: 0.3 }); for (const s of [-1, 1]) for (const y of [0.2, 0.42]) b.at([s * 0.74, y, 0], 0, () => b.box(0.045, 0.16, 1.9, { color: tinted(b, 0x9a6a48, 0.1), kind: 'wood', wear: 0.3 })); b.at([0, 0.09, 0], 0, bed); });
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
  if (alive) foliage(b, [{ at: [-0.75, 0.85, 0], r: 0.55 }, { at: [-0.35, 1.3, 0.1], r: 0.38 }, { at: [-1.0, 1.2, -0.1], r: 0.32 }, { at: [-0.2, 0.62, 0.42], r: 0.3 }, { at: [-1.2, 0.55, 0.45], r: 0.24 }, { at: [0.35, 0.72, -0.1], r: 0.24 }], { leaf: 0.2, thick: 0.8, flower: 0.36, tints: [flower, light, flower], low: 0x6d8a38, high: 0xa3b048 });
  else for (let k = 0; k < 7; k++) { const a = k * 0.9, l = b.between(0.6, 1.1); b.tube(curve([[-0.75, 0.45, 0], [-0.75 + 0.2 * Math.cos(a), 0.45 + l * 0.7, 0.2 * Math.sin(a)], [-0.75 + 0.62 * l * Math.cos(a), 0.45 + l * 0.75, 0.6 * l * Math.sin(a)]], 7), (t) => 0.022 - 0.016 * t, 5, { color: 0x8a7048, kind: 'wood', ghost: true }); }
}
/** m between two teeth, for every wheel that has to meet another. */
const TOOTH = 0.25;
export const cogRadius = (n: number): number => (n * TOOTH) / TAU;
/** Where a tooth of the second wheel must be for the first one to pass: `way` from the first to the second, both in the xy plane. */
export const meshed = (n: number, turn: number, next: number, way: number): number => way + Math.PI - ((turn - way) * cogRadius(n) + TOOTH / 2) / cogRadius(next);
/** A toothed wheel in the xy plane, its axle along z. Of wood, its teeth are pegs: one can be changed, and one always has been. */
export function cog(b: Builder, n: number, turn: number, thick: number, look: Look, { spokes = 6, gone = -1, fresh = -1 }: { spokes?: number; gone?: number; fresh?: number } = {}): void {
  const r = cogRadius(n), rim = r - 0.075, wide = Math.min(0.22, r * 0.3), wooden = look.kind === 'wood', ring = (q: number, m: number): [number, number][] => Array.from({ length: m }, (_, k) => [Math.cos((k / m) * TAU) * q, Math.sin((k / m) * TAU) * q]);
  b.at([0, 0, -thick / 2], 0, () => b.slab(ring(rim, Math.max(20, n)), thick, { ...look, bevel: 0.015, ghost: true }, [ring(rim - wide, Math.max(14, Math.round(n * 0.7)))]));
  for (let k = 0; k < n; k++) { if (k === gone) continue; const a = turn + (k / n) * TAU; b.at([Math.cos(a) * (r - 0.02), Math.sin(a) * (r - 0.02), -thick * 0.42], 0, () => b.slab([[-0.09, -0.062], [0.05, -0.056], [0.095, -0.036], [0.095, 0.036], [0.05, 0.056], [-0.09, 0.062]], thick * 0.84, { ...look, color: k === fresh ? 0xe0b878 : tinted(b, look.color, wooden ? 0.13 : 0.03), bevel: 0.012, ghost: true }), 0, a); }
  for (let k = 0; k < spokes; k++) { const a = turn * 0.5 + (k / spokes) * TAU; timber(b, [0, 0, 0], [Math.cos(a) * (rim - wide * 0.5), Math.sin(a) * (rim - wide * 0.5), 0], Math.max(0.05, r * 0.1), thick * 0.6, { ...look, color: tinted(b, look.color, 0.08), ghost: true }); }
  b.at([0, 0, 0], 0, () => b.lathe([[0, -thick * 0.8], [r * 0.15 + 0.02, -thick * 0.8], [r * 0.17 + 0.03, 0], [r * 0.15 + 0.02, thick * 0.8], [r * 0.08, thick * 0.95], [0, thick * 0.95]], 14, { ...IRON, ghost: true }), Math.PI / 2);
}
/** A belt around two pulleys whose axles are along z. */
export function belt(b: Builder, [x0, y0]: readonly [number, number], r0: number, [x1, y1]: readonly [number, number], r1: number, z: number, wide = 0.1): void {
  const long = Math.hypot(x1 - x0, y1 - y0), way = Math.atan2(y1 - y0, x1 - x0), open = Math.acos((r0 - r1) / long), points: [number, number][] = [];
  for (let k = 0; k <= 8; k++) { const a = way + open + ((TAU - 2 * open) * k) / 8; points.push([x0 + Math.cos(a) * r0, y0 + Math.sin(a) * r0]); }
  for (let k = 0; k <= 8; k++) { const a = way - open + (2 * open * k) / 8; points.push([x1 + Math.cos(a) * r1, y1 + Math.sin(a) * r1]); }
  points.push(points[0]);
  const m = points.length - 1;
  b.sheet((u, v) => { const q = u * m, k = Math.min(m - 1, Math.floor(q)), f = q - k; return [points[k][0] + (points[k + 1][0] - points[k][0]) * f, points[k][1] + (points[k + 1][1] - points[k][1]) * f, z + (0.5 - v) * wide]; }, m, 1, 0.014, { color: 0x6a4030, kind: 'cloth', wear: 0.3, ghost: true });
}
export function pulley(b: Builder, r: number, wide = 0.14, color = 0x8a5a36): void { b.at([0, 0, 0], 0, () => b.lathe([[0, -wide / 2 - 0.02], [r * 0.3, -wide / 2 - 0.02], [r * 0.34, -wide / 2], [r + 0.02, -wide / 2], [r, -wide * 0.3], [r, wide * 0.3], [r + 0.02, wide / 2], [r * 0.34, wide / 2], [r * 0.3, wide / 2 + 0.02], [0, wide / 2 + 0.02]], 18, { color, kind: 'wood', wear: 0.2, ghost: true }), Math.PI / 2); }
/** The arm that turns, and what it holds: a valve, a tree. `h`: m, its post; `reach` along +x from it; `low`: the height of what hangs. */
export function jib(b: Builder, own: Own, h: number, reach: number, low: number, load: () => void, foot = true): void {
  const top = (x: number): number => h - 0.42 + (0.22 * (x + 0.55)) / (reach + 0.55), hx = reach - 0.2, hy = top(hx), knee = reach * 0.66;
  if (foot) b.at([0, 0, 0], 0, () => stone(b, 0.62, 0.3, 0.62, { color: HUE.pale, kind: 'stone', wear: 0.15 }));
  log(b, [0, foot ? 0.22 : -0.1, 0], [0.03, h, 0], 0.15, 0.12, own.wood); timber(b, [-0.55, h - 0.42, 0], [reach, h - 0.2, 0], 0.16, 0.2, own.wood);
  // The brace goes into the post and into the arm; an iron strap holds each end.
  timber(b, [0.0, h - 1.5, 0], [knee, top(knee) - 0.03, 0], 0.12, 0.13, own.wood);
  b.at([knee - 0.06, top(knee) - 0.05, 0], 0, () => b.box(0.1, 0.17, 0.2, { ...IRON, bevel: 0.012, ghost: true }), 0, 0.12); b.at([knee - 0.06, top(knee) + 0.1, 0], 0, () => b.box(0.1, 0.02, 0.2, { ...IRON, bevel: 0.006, ghost: true }), 0, 0.12);
  for (const y of [h - 1.42, h - 0.42]) b.at([0.02, y, 0], 0, () => hoop(b, 0.135, 0.09)); b.tube([[-0.5, h - 0.32, 0], [0.03, h - 0.02, 0], [reach * 0.93, h - 0.13, 0]], 0.016, 5, IRON, false);
  // A stirrup around the arm, its wheel under it, and only then the chain.
  b.at([hx, hy, 0], 0, () => { for (const x of [-0.035, 0.035]) b.tube([[x, 0.12, 0.1], [x, 0.12, -0.1], [x, -0.2, -0.1], [x, -0.3, -0.03], [x, -0.3, 0.03], [x, -0.2, 0.1], [x, 0.12, 0.1]], 0.016, 5, IRON, false); b.at([0, -0.23, 0], 0, () => b.lathe([[0, -0.05], [0.12, -0.05], [0.09, 0], [0.12, 0.05], [0, 0.05]], 14, { color: 0x5f4a3e, kind: 'metal', wear: 0.3, ghost: true }), 0, Math.PI / 2); });
  chain(b, [hx, hy - 0.28, 0], [hx, low, 0], 0.045, HUE.iron);
  b.at([hx, low, 0], 0, load);
}
/** The wood of the winter under a lean-to of tin, against a wall at z = 0: 2.8 m of it along x. */
export function woodpile(b: Builder, own: Own): void {
  for (let k = 0; k < 11; k++) for (let j = 0; j < 4 - (k > 7 ? 2 : 0) - (own.alive ? 0 : 2); j++) b.at([-0.95 + k * 0.19 + (j % 2) * 0.09, 0.1 + j * 0.17, 0.32 + b.between(-0.06, 0.06)], 0, () => b.lathe([[0, 0.26], [0.09, 0.255], [0.092, -0.26], [0, -0.26]].reverse() as [number, number][], 7, { color: tinted(b, k % 4 ? 0x9a7048 : 0xc79a62, 0.12), kind: 'wood', wear: 0.2, ghost: true }), Math.PI / 2);
    for (const x of [-1.2, 1.2]) { timber(b, [x, 0, 0.62], [x, 1.3, 0.62], 0.11, 0.11, own.wood); timber(b, [x, 1.5, -0.12], [x, 1.32, 0.75], 0.09, 0.1, own.wood); } tin(b, (u, v) => [lerp(-1.4, 1.4, u), 1.6 - 0.26 * v - 0.04 * Math.sin(u * 3), lerp(-0.1, 0.9, v)], [3, 1], { waves: 4, colors: [0x9b8f84, 0xa5674c, own.dress.door], nv: 2 });
}
/** A pipe of the water company, for a house: one collar near each end of its long parts, and no more. */
export function pipe(b: Builder, points: P3[], r: number): void {
  const look: Look = { color: HUE.water, kind: 'metal', wear: 0.2 }, from = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Euler();
  b.tube(bent(points, r * 2.3), r, 13, look);
  points.slice(1).forEach((to, k) => {
    from.set(...points[k]); way.set(...to).sub(from); const long = way.length(); if (long < r * 9) return; way.normalize();
    turn.setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way), 'YXZ');
    for (const d of long > 1.6 ? [r * 3, long - r * 3] : [long / 2]) b.at([from.x + way.x * d, from.y + way.y * d, from.z + way.z * d], turn.y, () => b.lathe([[r * 0.9, -r * 0.42], [r * 1.5, -r * 0.42], [r * 1.5, r * 0.42], [r * 0.9, r * 0.42]], 13, { ...look, wear: 0.34, ghost: true }), turn.x, turn.z);
  });
}
/** What a flat roof carries: eight lengths of pipe along x on two bearers, no two alike, one new; roped, for they have already rolled once. */
export function load(b: Builder, long: number, many: number, fresh: number, wood: Look): void {
  const place: [number, number, number][] = [[-0.36, 0, 0.1], [-0.13, 0, 0.115], [0.12, 0, 0.12], [0.36, 0, 0.1], [-0.25, 1, 0.085], [0.0, 1, 0.1], [0.24, 1, 0.075], [0.06, 2, 0.065]];
  for (const s of [-1, 1]) { timber(b, [s * long * 0.27, 0.07, -0.62], [s * long * 0.27, 0.07, 0.62], 0.13, 0.14, wood); for (const z of [-0.54, 0.54]) timber(b, [s * long * 0.27, 0.1, z], [s * long * 0.27 + 0.02, 0.5, z * 1.04], 0.09, 0.09, wood); }
  place.slice(0, many).forEach(([z, row, r], k) => { const l = long * b.between(0.78, 1.08), x = b.between(-0.1, 0.1) * long, y = 0.14 + r + row * 0.185, look: Look = { color: k === 5 ? fresh : b.pick([0x7d6a58, HUE.oxide, 0x9a8f84, 0xa5674c]), kind: 'metal', wear: k === 5 ? 0.02 : 0.35, ghost: true }; b.tube([[x - l / 2, y, z], [x, y - 0.02, z + b.between(-0.02, 0.02)], [x + l / 2, y, z]], r, 10, look, false); for (const s of [-1, 1]) b.at([x + (s * l) / 2, y, z], 0, () => { b.lathe([[r, 0], [r + 0.02, 0.0], [r + 0.02, 0.05], [r, 0.05]], 10, look); b.lathe([[0, -0.06], [r * 0.95, -0.06]].reverse() as [number, number][], 10, { color: 0x2c1f1a, kind: 'metal', ghost: true }); }, 0, (-s * Math.PI) / 2); });
  for (const s of [-1, 1]) for (const e of [0, 0.045]) b.tube(curve([[s * long * 0.2 + e, 0.12, -0.52], [s * long * 0.2 + e, 0.38, -0.44], [s * long * 0.2 + e, 0.38 + 0.19 * Math.min(1, many / 7), 0], [s * long * 0.2 + e, 0.36, 0.44], [s * long * 0.2 + e, 0.12, 0.52]], 12), 0.014, 5, { color: 0xc9a35e, kind: 'straw', ghost: true }, false);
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
/** Good earth tipped from a barrow: it has slumped, its clods have rolled, somebody has walked in it. */
export function soil(b: Builder, r: number, alive: boolean, spade = true): void {
  const tone = alive ? 0x4a2f20 : 0x8a6a4c, h = r * 0.52;
  b.clay(rule((x, y, z) => { const a = Math.atan2(z, x), away = Math.hypot(x, z) / (r * (1 + 0.22 * Math.sin(a * 2 + 0.6) + 0.1 * Math.sin(a * 5))), top = h * Math.max(0, 1 - away) ** 1.35 * (1 + 0.5 * noise(x * 3.2, 0.4, z * 3.2)) + 0.03 * (1 - away) + 0.035 * noise(x * 9, 2, z * 9); return (y - top) * 0.55; }, [-r * 1.35, -0.1, -r * 1.35, r * 1.35, h * 1.6, r * 1.35], 1.6), { color: tone, kind: 'sand', wear: 0.2 }, { cell: 0.07, error: 0.009, floor: 0 });
  for (let k = 0; k < 16; k++) { const a = b.random() * TAU, q = r * b.between(0.55, 1.45), s = b.between(0.02, 0.06) * (k < 4 ? 1.6 : 1); b.at([Math.cos(a) * q, 0.0, Math.sin(a) * q], a * 3, () => b.lathe([[0, 0], [s, s * 0.2], [s * 0.85, s * 0.9], [0, s * 1.2]], 5, { color: tinted(b, tone, 0.14), kind: 'rock', ghost: true, fine: k > 7 }), b.between(-0.3, 0.3), b.between(-0.3, 0.3)); }
  if (spade && alive) b.at([r * 0.1, h * 0.55, 0], 0.5, () => { b.tube([[0, 0, 0], [0.1, 1.0, 0.1]], 0.024, 7, { color: 0xa5733f, kind: 'wood', ghost: true }); b.tube([[0.0, 1.0, 0.1], [0.2, 1.0, 0.1]], 0.024, 6, { color: 0xa5733f, kind: 'wood', ghost: true }); b.slab([[-0.12, -0.22], [0.12, -0.22], [0.13, 0.05], [-0.13, 0.05]], 0.02, { color: 0x8d8780, kind: 'metal', wear: 0.4, bevel: 0.006, ghost: true }); });
}
/** What a truck has instead of a heart, in its slings under the origin. */
export function engine(b: Builder): void {
  const iron: Look = { color: 0x6b5a50, kind: 'metal', wear: 0.5 };
  for (const s of [-1, 1]) b.tube([[0, 0, 0], [s * 0.2, -0.3, 0.05 * s], [s * 0.23, -0.55, 0.02]], 0.014, 5, { color: 0xc9a35e, kind: 'cloth', ghost: true }, false);
  b.at([0, -0.98, 0], 0, () => {
    b.clay(fuse(0.02, box(0.62, 0.36, 0.34, 0.04), box(0.56, 0.16, 0.24, 0.03).at(0, 0.34, 0), box(0.42, 0.14, 0.24, 0.05).at(0.02, -0.12, 0)), iron, { cell: 0.06, error: 0.006 });
    for (let k = 0; k < 4; k++) { b.at([-0.2 + k * 0.135, 0.5, 0], 0, () => b.lathe([[0.035, 0], [0.035, 0.05], [0.012, 0.055], [0.012, 0.1], [0, 0.1]], 7, { color: 0xd9ccae, kind: 'plain', ghost: true })); b.tube(curve([[-0.2 + k * 0.135, 0.28, 0.17], [-0.2 + k * 0.135, 0.25, 0.27], [-0.12 + k * 0.1, 0.12, 0.29]], 6), 0.03, 6, { color: HUE.oxide, kind: 'metal', wear: 0.5, ghost: true }); }
    b.tube([[-0.24, 0.11, 0.29], [0.24, 0.1, 0.29], [0.34, 0.02, 0.24]], 0.04, 7, { color: HUE.oxide, kind: 'metal', wear: 0.5, ghost: true });
    b.at([-0.32, 0.18, 0], 0, () => { b.lathe([[0.03, 0], [0.15, 0.02], [0.13, 0.05], [0.15, 0.08], [0, 0.085]], 14, { color: 0x8d8780, kind: 'metal', wear: 0.4, ghost: true }); for (let k = 0; k < 4; k++) b.at([0, 0.1, 0], k * 1.57, () => b.box(0.05, 0.012, 0.44, { color: 0xa5674c, kind: 'metal', wear: 0.3, bevel: 0.004, ghost: true }), 0, 0.2); }, 0, Math.PI / 2);
  });
}
/** A cloth on the ground, the tools in the order of the work, a kneeling place. */
export function atWork(b: Builder, cloth: number, alive: boolean): void {
  b.sheet((u, v) => [(u - 0.5) * 1.1 + 0.03 * Math.sin(v * 9), 0.05 + 0.014 * Math.sin(u * 17) * Math.sin(v * 13) + 0.02 * (u > 0.93 ? 1 : 0), (0.5 - v) * 0.62], 10, 7, 0.01, { color: cloth, kind: 'cloth', wear: 0.3, ghost: true });
  if (alive) (['wrench', 'pliers', 'hammer', 'wrench', 'saw'] as const).forEach((which, k) => b.at([-0.4 + k * 0.2, 0.085, 0.0], b.between(-0.15, 0.15), () => tool(b, which, k === 3 ? 0.28 : 0.42, { color: k % 2 ? 0xa5603f : 0x8d8780, kind: 'metal', wear: 0.25 }), -Math.PI / 2));
}
/** The pot that had become too tight, broken; the new one, and the spade in the earth. */
export function repotting(b: Builder, color: number, alive: boolean): void {
  for (const [turn, at, lie] of [[0.9, [0.02, 0.05, 0.2], -1.35], [-1.8, [-0.18, 0, -0.25], 0.1]] as [number, P3, number][]) b.at(at, turn, () => b.sheet((u, v) => { const a = (u - 0.5) * 2.9, r = 0.17 + 0.09 * v + 0.012 * Math.sin(u * 17) * v; return [Math.sin(a) * r, v * (0.42 + 0.06 * Math.sin(u * 13)), Math.cos(a) * r]; }, 10, 4, 0.03, { color: 0xb4623f, kind: 'terracotta', wear: 0.2, ghost: true }, { color: 0x8a4a32, kind: 'terracotta' }), lie);
  b.at([1.05, 0, 0.05], 0, () => soil(b, 0.62, alive));
  if (alive) b.at([-0.85, 0, 0.1], 0, () => jar(b, 0.34, 0.62, color, false));
}
