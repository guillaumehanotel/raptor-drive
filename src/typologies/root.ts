import * as THREE from 'three';
import { capsule, ellipsoid, noise, type Shape } from '../architecture/clay/sdf';
import { tinted } from '../architecture/clay/masonry';
import { curve, type Builder, type P3 } from '../architecture/mesh';
import { skin, TAU } from './craft';

/** A dead root as large as a beam, and what one does with it: ropes that fit it, walls that swell around it. */
export interface Root {
  long: number;
  /** A point of its bark: `t` 0..1 along it, `a` around it, 0 = above; `out`: m off the bark. */
  on(t: number, a: number, out?: number): P3;
  /** The lowest point of its bark there. */
  under(t: number, out?: number): P3;
}
const turned = (a: number): number => a - TAU * Math.round(a / TAU);

/**
 * It has three sizes of detail: cords as in a rope somebody has wrung, which part and meet again; knots, each a ring
 * around a hollow; plates of bark on the side of the sun. `r`: m, along it, 0..1. Its far end is open and dark.
 */
export function giant(b: Builder, path: P3[], r: (t: number) => number, { cords = 4, knots = 4, free = 2, step = 0.19 }: { cords?: number; knots?: number; free?: number; step?: number } = {}): Root {
  const line = curve(path, Math.max(28, path.length * 8)).map((p) => new THREE.Vector3(...p)), last = line.length - 1;
  let long = 0; for (let k = 0; k < last; k++) long += line[k].distanceTo(line[k + 1]);
  // A frame carried along the line, so that nothing twists but the cords.
  const way = line.map((_, k) => line[Math.min(last, k + 1)].clone().sub(line[Math.max(0, k - 1)]).normalize()), up: THREE.Vector3[] = [], side: THREE.Vector3[] = [];
  for (let k = 0; k <= last; k++) { const n = (k ? up[k - 1] : Math.abs(way[0].y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)).clone(); n.addScaledVector(way[k], -n.dot(way[k])).normalize(); up.push(n); side.push(way[k].clone().cross(n)); }
  const phase = b.random() * 6, spin = (long / 3.4) * TAU, width = (Math.PI / cords) * 1.2;
  const marks = Array.from({ length: knots }, (_, k) => ({ t: (k + b.between(0.25, 0.75)) / knots, a: b.random() * TAU, size: b.between(0.1, 0.2) }));
  const own = (t: number) => r(t) * (1 + 0.07 * Math.sin(t * long * 2.1 + phase) + 0.04 * Math.sin(t * long * 5.3 + phase * 2));
  const crest = (t: number, a: number): number => { let sum = 0; for (let k = 0; k < cords; k++) { const at = (k / cords) * TAU + spin * t + 0.42 * Math.sin(t * long * (1.1 + 0.23 * k) + phase + k * 2.3), q = Math.abs(turned(a - at)) / width; if (q < 1) sum = Math.max(sum, (0.78 + 0.22 * Math.sin(t * long * 0.8 + k * 1.9)) * Math.cos((q * Math.PI) / 2) ** 0.55); } return sum; };
  const knot = (t: number, a: number): [number, number] => { let out = 0, dark = 0; for (const m of marks) { const q = Math.hypot((t - m.t) * long, turned(a - m.a) * r(m.t)) / m.size; if (q > 2) continue; out += m.size * (0.36 * Math.exp(-((q - 0.85) ** 2) * 7) - 0.42 * Math.exp(-q * q * 5)); dark = Math.max(dark, Math.exp(-q * q * 4)); } return [out, dark]; };
  const plate = (t: number, a: number): number => (noise(a * 1.7 + 5, t * long * 1.5, phase) > 0.08 ? 1 : 0) * Math.max(0, Math.cos(a));
  const radius = (t: number, a: number): number => own(t) * (0.66 + 0.4 * crest(t, a)) + knot(t, a)[0] + 0.016 * plate(t, a);
  const put = (t: number, a: number, R: number): P3 => { const q = Math.min(last - 1e-6, Math.max(0, t * last)), k = Math.floor(q), f = q - k, c = Math.cos(a) * R, s = Math.sin(a) * R, g = (of: 'x' | 'y' | 'z') => line[k][of] + (line[k + 1][of] - line[k][of]) * f + (up[k][of] + (up[k + 1][of] - up[k][of]) * f) * c + (side[k][of] + (side[k + 1][of] - side[k][of]) * f) * s; return [g('x'), g('y'), g('z')]; };
  const nv = Math.max(8, Math.round(long / step)), tone = new THREE.Color(), hollow = new THREE.Color(0x3d3027), grey = new THREE.Color(0x92836f), pale = new THREE.Color(0xc2ad8f), brown = new THREE.Color(0x7a5f49);
  skin(b, (u, v) => { const t = Math.min(1, (v * nv) / (nv - 1)), closed = v > (nv - 1) / nv ? (v - (nv - 1) / nv) * nv : 0; return put(t - (closed * 0.12) / long, u * TAU, radius(t, u * TAU) * (1 - 0.94 * closed)); }, 20, nv, { color: 0x92836f, kind: 'wood', wear: 0.28 }, (u, v) => {
    const t = Math.min(1, (v * nv) / (nv - 1)), a = u * TAU, high = crest(t, a);
    tone.copy(hollow).lerp(brown, Math.min(1, high * 1.7)).lerp(grey, Math.max(0, high * 2 - 0.95)); if (plate(t, a) > 0.25) tone.lerp(pale, 0.7);
    return tone.lerp(hollow, v > 0.995 ? 1 : 0.85 * knot(t, a)[1]).getHex();
  });
  const root: Root = { long, on: (t, a, out = 0) => put(t, a, radius(t, a) + out), under: (t, out = 0) => { let low: P3 = [0, Infinity, 0]; for (let k = 0; k < 24; k++) { const p = put(t, (k / 24) * TAU, radius(t, (k / 24) * TAU) + out); if (p[1] < low[1]) low = p; } return low; } };
  // Cords that have come away, and go back into it further on.
  for (let k = 0; k < free; k++) { const t0 = b.between(0.06, 0.5), t1 = Math.min(0.96, t0 + b.between(1.6, 2.8) / long), a0 = b.random() * TAU, turn = b.between(0.8, 1.6); b.tube(Array.from({ length: 12 }, (_, i): P3 => { const q = i / 11; return root.on(lerp(t0, t1, q), a0 + turn * q, -0.05 + 0.13 * Math.sin(q * Math.PI)); }), (q) => r((t0 + t1) / 2) * (0.1 + 0.08 * Math.sin(q * Math.PI)), 6, { color: tinted(b, 0x85725d, 0.08), kind: 'wood', wear: 0.3, ghost: true }, false); }
  return root;
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Rootlets, from one place: they taper, curl, and some fork. `way`: where they would like to go; then they hang. */
export function tuft(b: Builder, at: P3, way: P3, many: number, long: number, from = 0.07): void {
  for (let k = 0; k < many; k++) {
    const l = long * b.between(0.45, 1), out: P3 = [way[0] + b.between(-0.55, 0.55), way[1] + b.between(-0.4, 0.3), way[2] + b.between(-0.45, 0.45)], n = Math.hypot(...out), curl = b.between(-0.5, 0.5), p: P3 = [at[0] + b.between(-from, from), at[1] + b.between(-from, from), at[2] + b.between(-from, from) * 0.5];
    const line = Array.from({ length: 4 }, (_, i): P3 => { const q = i / 3; return [p[0] + (out[0] / n) * l * q + curl * l * q * q * 0.6, p[1] + (out[1] / n) * l * q - l * 0.38 * q * q + 0.1 * l * Math.sin(q * 5 + k), p[2] + (out[2] / n) * l * q + 0.12 * l * Math.sin(q * 6 + k * 2)]; }), path = curve(line, 7), thick = b.between(0.018, 0.034), tone = tinted(b, 0x8f7b66, 0.14);
    b.tube(path, (t) => thick * (1 - t) ** 1.1 + 0.003, 5, { color: tone, kind: 'wood', ghost: true }, false);
    if (k % 2) { const f = path[3], e = path[6]; b.tube(curve([f, [lerp(f[0], e[0], 0.5) - curl * l * 0.3, lerp(f[1], e[1], 0.5) - 0.06, lerp(f[2], e[2], 0.5) + 0.06], [e[0] - curl * l * 0.55, e[1] - 0.05, e[2] + 0.12]], 5), (t) => thick * 0.55 * (1 - t) + 0.003, 4, { color: tone, kind: 'wood', ghost: true, fine: true }, false); }
  }
}
/** Rope around it, turn against turn, pressed into the bark: it follows whatever shape there is. Its knot is below. */
export function lash(b: Builder, root: Root, t: number, turns = 4, look = 0xc4a56c): P3 {
  const each = 0.046 / root.long, n = 13;
  b.tube(Array.from({ length: turns * n + 1 }, (_, k): P3 => root.on(t + (k / n - turns / 2) * each, (k / n) * TAU + Math.PI, 0.008)), 0.025, 5, { color: look, kind: 'straw', ghost: true }, false);
  const low = root.under(t, 0.03);
  b.at(low, 0, () => { b.lathe([[0, -0.05], [0.045, -0.035], [0.058, 0], [0.042, 0.04], [0, 0.05]], 8, { color: look, kind: 'straw', ghost: true }); for (const s of [-1, 1]) b.tube([[0, 0, 0], [s * 0.07, -0.05, 0.03], [s * 0.09, -0.16, 0.04]], 0.014, 4, { color: look, kind: 'straw', ghost: true, fine: true }, false); });
  return low;
}
/** The plaster has swollen where a root goes through a wall: to be fused with it, around the hole. */
export const lip = ([x, y, z]: P3, r: number): Shape => ellipsoid(r * 1.75, r * 1.65, 0.24).at(x, y, z);
/** A root under the plaster: one sees it pass, as a vein under a skin. */
export const vein = (path: P3[], r: number): Shape[] => { const line = curve(path, path.length * 2); return line.slice(1).map((p, k) => capsule(line[k], p, r * (1 - (0.5 * k) / line.length), r * (1 - (0.5 * (k + 1)) / line.length))); };
/** A crack: wide where it starts, it goes by jerks, and forks once. In the plane of a wall at z = 0. */
export function crack(b: Builder, line: [number, number][], wide = 0.022): void {
  const path: P3[] = []; line.slice(1).forEach(([x, y], k) => { const [x0, y0] = line[k]; for (let i = 0; i < 4; i++) path.push([lerp(x0, x, i / 4) + b.between(-0.035, 0.035), lerp(y0, y, i / 4) + b.between(-0.03, 0.03), 0.012]); }); path.push([...line[line.length - 1], 0]);
  const look = { color: 0x40291d, kind: 'plain', ghost: true } as const, mid = path[Math.floor(path.length / 2)], side = b.random() < 0.5 ? -1 : 1;
  b.tube(path, (t) => wide * (1 - t) ** 0.7 + 0.003, 4, look, false); b.tube([mid, [mid[0] + side * 0.1, mid[1] + 0.09, 0.01], [mid[0] + side * 0.2, mid[1] + 0.1, 0.008], [mid[0] + side * 0.31, mid[1] + 0.2, 0]], (t) => wide * 0.55 * (1 - t) + 0.003, 4, { ...look, fine: true }, false);
}
/** A door nobody needed any more, closed with what bricks there were. For a hole 0.16 deep in a wall at z = 0. */
export function blocked(b: Builder, w: number, h: number): void {
  b.at([0, -0.05, -0.15], 0, () => b.box(w + 0.12, h + 0.12, 0.1, { color: 0xa5654a, kind: 'brick', wear: 0.2, bevel: 0 }));
  for (let k = 0; k < 7; k++) b.at([b.between(-w * 0.4, w * 0.4), b.between(0.2, h * 0.72), -0.1], 0, () => b.box(0.24, 0.1, 0.09, { color: tinted(b, k % 3 ? 0xb87453 : 0xd0a070, 0.12), kind: 'rock', wear: 0.2, bevel: 0.012, ghost: true }), 0, b.between(-0.05, 0.05));
}
