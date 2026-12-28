import * as THREE from 'three';
import { adobeShape, ground, painted, tinted, type Adobe } from '../architecture/clay/masonry';
import { box, capsule, carve, ellipsoid, fuse, lathe, noise, outline, rect, rule, torus, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, thrown, type Builder, type Look, type P2, type P3, type Tone } from '../architecture/mesh';
import { Hull, smooth } from './hull';

/** What Port-à-Sec is made of: plates, ropes, tarred wood, salt. Nothing here was made for the use it has. */
export const H = {
  wine: 0x7c2b2c, verdigris: 0x6f9c90, ink: 0x363c4c, white: 0xe6dccb, crane: 0xb9782c, brick: 0xd3bfc2, lemon: 0xe6cf8f, door: 0x7fa9b5, rust: 0x7b4a2e, tar: 0x4b3a33, cloth: 0x8f3026,
  bulb: 0xffb45a, salt: 0xe6dde0, faded: 0x7d9db5, flaked: 0xddd5c8, minium: 0xb5533c, water: 0x2f55a4, hand: 0xf0b81e, brass: 0xc9973f, iron: 0x43352f, wood: 0x7d5334, dark: 0x4a3024, grey: 0x9a8b7c,
  rope: 0xb3925f, jar: 0x3b4a9a, copper: 0xb8744a, glass: 0x274047, agave: 0x5f8560, stone: 0xb9a596, slab: 0x8d6a62,
} as const;
/** Salt in the open. */
export const SNOW = 0xf5f0e2;
/** m over the quay: where the sea used to stop. The same everywhere. */
export const TIDE = 2.1;
const TAU = Math.PI * 2, WOOD: Look = { color: H.wood, kind: 'wood', wear: 0.2 }, IRON: Look = { color: H.iron, kind: 'metal', wear: 0.25 };
const everywhere: Shape['bounds'] = [-1e3, -1e3, -1e3, 1e3, 1e3, 1e3];
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const v3 = (p: P3) => new THREE.Vector3(...p), p3 = ({ x, y, z }: THREE.Vector3): P3 => [x, y, z];
export const small = (b: Builder, shape: Shape, look: Look | Tone, cell = 0.03) => b.clay(shape, look, { cell, error: cell * 0.12, care: 0.4, bump: 0.08 });
const mixed = (a: number, c: number, t: number): number => new THREE.Color(a).lerp(new THREE.Color(c), t).getHex();

// --- Walls that the sea has known ---------------------------------------------------------------------------------

/** Paint of a wall: bleached under the old line, a crust of salt on it. `tide`: m over the foot of the shape. */
export const tided = (color: number, tide: number, look: Omit<Partial<Look>, 'color'> = {}): Tone => (x, y, z) => {
  const line = tide + 0.05 * noise(x * 1.3, 2, z * 1.3), crust = Math.exp(-(((y - line) / 0.085) ** 2)), under = y < line ? 0.24 + 0.12 * noise(x * 2, y * 2, z * 2) : 0;
  return { color: mixed(mixed(color, 0xcdb9b2, Math.max(0, under)), 0xf6efec, Math.min(1, crust * 1.2)), wear: 0.12, ...look };
};
/** `adobe` (masonry.ts) with the line of the sea on it. */
export function mud(b: Builder, plan: Adobe & { tide?: number; kind?: Look['kind'] }): void {
  const seed = Math.floor(b.random() * 997), { shape, scars, tools, trims } = adobeShape(plan, seed), { look, foot, reveal, trim, bare = { color: 0xa86b52, kind: 'brick' }, cell = 0.085, tide = TIDE, kind } = plan, zones: { in: Shape; look: Look | Tone }[] = [];
  const line = rule((x, y, z) => (Math.abs(y - tide - 0.05 * noise(x * 1.3, 2, z * 1.3)) - 0.045 - 0.035 * noise(x * 4, y * 4, z * 4)) * 0.6, everywhere, 1.4);
  if (tide > 0) zones.push({ in: line, look: { color: 0xf4eceb, kind: 'sand', wear: 0 } });
  if (reveal && tools) zones.push({ in: tools.grow(0.012), look: reveal });
  if (trims && trim) zones.push({ in: trims.grow(0.012), look: trim });
  if (scars) zones.push({ in: scars, look: bare });
  if (foot) zones.push({ in: painted(foot.h, seed), look: foot.look });
  b.clay(shape, tided(look.color, tide, { kind: kind ?? look.kind, wear: look.wear }), { cell, error: cell * 0.09, zones, among: ground(), floor: -0.15 });
}
/** Salt blown against what stands there: steep behind, long before, a soft crest, ripples. `w` along x, `d` toward +z, `h` high, about the origin. */
export function drift(b: Builder, w: number, d: number, h: number, seed = 1): void {
  const nu = b.far ? 7 : Math.min(26, 8 + Math.round(w * 2)), nv = b.far ? 5 : Math.min(18, 7 + Math.round(d * 3)), o = seed * 3.17, long = d * 1.7;
  b.sheet((a, v) => {
    const u = 1 - a, side = smooth(0, 0.42, u) * smooth(1, 0.55, u), reach = 0.72 + 0.34 * noise(u * 3 + o, 1, o), x = (u - 0.5) * w * (1.12 - 0.22 * v), z = -d * 0.32 + v * long * reach;
    const rise = v < 0.2 ? smooth(-0.1, 0.2, v) : (1 - (v - 0.2) / 0.8) ** 1.9, y = h * side * rise * (0.86 + 0.34 * noise(x * 0.8 + o, 2, z * 0.8)) + 0.012 * Math.sin(z * 17 + 2 * noise(x, o, 1)) * side * rise;
    return [x, Math.min(v > 0.985 || u < 0.01 || u > 0.99 ? -0.1 : 9, y - 0.05), z];
  }, nu, nv, 0.02, { color: SNOW, kind: 'sand', ghost: h < 0.7 }, undefined, (a, v) => mixed(0xe4d3c6, SNOW, Math.min(1, Math.max(0, 0.6 + 0.5 * noise(a * w, v * d, o)))));
}
/** Stones of quays, large, eaten: a block about the origin, standing on y = 0. */
export function rock(b: Builder, r: number, color: number = H.stone): void {
  b.clay(ellipsoid(r, r * 0.7, r * 0.8).at(0, r * 0.2, 0).uneven(r * 0.2, r * 0.7, Math.floor(b.random() * 99), 2), (x, y) => ({ color: mixed(tinted(b, color, 0), SNOW, smooth(r * 0.35, r * 0.85, y + 0.1 * noise(x * 3, y, 2))), kind: 'rock', wear: 0 }), { cell: Math.max(0.05, r / 9), error: r * 0.012, floor: -0.1, bump: r * 0.1 });
}

// --- Beams --------------------------------------------------------------------------------------------------------

/** A great squared beam, lighter in triangles than `timber`: the props of a hull. Its foot bleached under the line of the sea when it starts lower. */
export function balk(b: Builder, from: P3, to: P3, w = 0.6, h = w, look: Look = { color: H.rust, kind: 'wood', wear: 0.22 }, tide = -1e3): void {
  if (Math.max(w, h) < 0.38) {
    // Thin ones are sawn: four faces, soft edges.
    const own: Look = { ...look, color: tinted(b, look.color, 0.1) };
    bar(b, [from[0], from[1] - h / 2 + 0.0, from[2]], [to[0], to[1] - h / 2, to[2]], w, own, h);
    return;
  }
  const a = v3(from), way = v3(to).sub(a), long = way.length(), flat = Math.hypot(way.x, way.z), up = way.y / long, seed = Math.floor(b.random() * 99), own = tinted(b, look.color, 0.1), base = from[1];
  b.at(p3(a.addScaledVector(way, 0.5)), Math.atan2(way.x, way.z), () => b.clay(box(w, h, long, Math.min(w, h) * 0.06).at(0, -h / 2, 0).uneven(Math.min(w, h) * 0.022, 0.9, seed, 2), (_x, _y, z) => { const y = base + (z + long / 2) * up, crust = Math.exp(-(((y - tide) / 0.12) ** 2)), under = y < tide ? 0.16 : 0; return { ...look, color: mixed(mixed(own, 0xb9a59c, under), 0xf4ecea, Math.min(1, crust)) }; }, { cell: Math.max(0.05, Math.min(w, h) * 0.19), error: 0.014, care: 0.3, bump: 0.12 }), -Math.atan2(way.y, flat));
}
/** Bolted plates where beams meet. Faces +z, about the origin. */
export function gusset(b: Builder, w = 0.9, h = 0.7, look: Look = { color: H.rust, kind: 'metal', wear: 0.35 }): void {
  b.at([0, 0, 0], 0, () => b.slab(rectangle(w, h, 0.1), 0.05, { ...look, bevel: 0.012, ghost: true }));
  for (const x of [-1, 0, 1]) for (const y of [-1, 1]) b.at([x * w * 0.34, y * h * 0.3, 0.05], 0, () => b.lathe([[0.06, 0], [0.05, 0.035], [0, 0.045]], 6, { ...IRON, ghost: true, fine: true }), Math.PI / 2);
}
/** A plain straight bar, few triangles: lattices. */
export function bar(b: Builder, from: P3, to: P3, w: number, look: Look, h = w): void {
  const a = v3(from), way = v3(to).sub(a), long = way.length();
  b.at(p3(a.addScaledVector(way, 0.5)), Math.atan2(way.x, way.z), () => b.at([0, 0, -long / 2], 0, () => b.slab(rectangle(w, h), long, { ...look, bevel: Math.min(0.012, w * 0.15) })), -Math.atan2(way.y, Math.hypot(way.x, way.z)));
}
/** Plates of tin with waves, hung side by side: from y = 0 up to `h`, along x, facing +z. */
export function tin(b: Builder, w: number, h: number, colors: readonly number[], { each = 0.86, wear = 0.3, tide }: { each?: number; wear?: number; tide?: number } = {}): void {
  const count = Math.max(1, Math.round(w / each));
  for (let k = 0; k < count; k++) {
    const x0 = -w / 2 + (k * w) / count, wide = w / count + 0.05, low = b.between(-0.04, 0.03), top = h + b.between(-0.05, 0.05), hue = tinted(b, b.pick(colors), 0.1), lean = b.between(-0.012, 0.012), out = (k % 2) * 0.018;
    b.sheet((u, v) => [x0 + u * wide + lean * v * h, low + (top - low) * v, out + 0.024 * Math.sin(u * 4 * TAU)], b.far ? 4 : 16, tide ? 6 : 1, 0.008, { color: hue, kind: 'metal', wear: wear + b.between(-0.1, 0.2), ghost: k % 3 > 0 }, undefined, tide ? (_u, v) => { const y = low + (top - low) * v; return y < tide ? mixed(hue, 0xe9dedd, 0.35) : hue; } : undefined);
  }
}

// --- Ropes --------------------------------------------------------------------------------------------------------

export const slack = (from: P3, to: P3, sag: number, parts = 12): P3[] => Array.from({ length: parts + 1 }, (_, k) => { const t = k / parts; return [lerp(from[0], to[0], t), lerp(from[1], to[1], t) - sag * 4 * t * (1 - t), lerp(from[2], to[2], t)]; });
export function rope(b: Builder, from: P3, to: P3, sag = 0, r = 0.016, color: number = H.rope, fine = false): void { b.tube(sag ? slack(from, to, sag) : [from, to], r, 5, { color, kind: 'straw', ghost: true, fine }, false); }
/** Coiled on the ground or on a hook: flat on y = 0. */
export function coil(b: Builder, r = 0.3, turns = 5, thick = 0.03, color: number = H.rope): void {
  const n = turns * 16; b.tube(Array.from({ length: n + 1 }, (_, k) => { const a = (k / 16) * TAU, own = r * (0.62 + 0.38 * Math.abs(((k / 16) % 2) - 1)); return [Math.cos(a) * own, thick + (k / n) * turns * thick * 1.1, Math.sin(a) * own] as P3; }), thick, 6, { color, kind: 'straw', ghost: true }, true);
}
/** Links, alternately turned, from one point to another. */
export function chain(b: Builder, from: P3, to: P3, size = 0.1, look: Look = { color: H.rust, kind: 'metal', wear: 0.45 }, sag = 0): void {
  const line = slack(from, to, sag, 24), long = line.reduce((s, p, k) => (k ? s + v3(p).distanceTo(v3(line[k - 1])) : 0), 0), count = Math.max(1, Math.round(long / (size * 1.45)));
  for (let k = 0; k < count; k++) {
    const t = ((k + 0.5) / count) * 24, i = Math.min(23, Math.floor(t)), a = v3(line[i]), way = v3(line[i + 1]).sub(a), p = a.clone().addScaledVector(way, t - i); way.normalize();
    b.at(p3(p), Math.atan2(way.x, way.z), () => b.at([0, 0, 0], 0, () => b.at([0, 0, 0], 0, () => b.tube(Array.from({ length: 14 }, (_, n) => { const q = (n / 12) * TAU; return [Math.cos(q) * size * 0.52, 0, Math.sin(q) * size * 0.95] as P3; }), size * 0.19, b.far ? 3 : 6, { ...look, ghost: true }, false), 0, k % 2 ? Math.PI / 2 : 0)), -Math.asin(Math.max(-1, Math.min(1, way.y))));
  }
}
/** A block with its wheel, hanging under y = 0, seen from the side along z. */
export function pulley(b: Builder, r = 0.2): void {
  b.tube([[0, 0.08, 0], [0, -r * 0.4, 0]], r * 0.14, 6, { ...IRON, ghost: true });
  small(b, fuse(0.02, box(r * 0.5, r * 2.5, r * 0.14, 0.02).at(0, -r * 2.6, r * 0.34), box(r * 0.5, r * 2.5, r * 0.14, 0.02).at(0, -r * 2.6, -r * 0.34), box(r * 0.5, r * 0.4, r * 0.8, 0.03).at(0, -r * 0.6, 0)), { color: H.crane, kind: 'metal', wear: 0.3, ghost: true }, Math.max(0.02, r * 0.1));
  b.at([0, -r * 1.5, -r * 0.22], 0, () => b.lathe([[0, 0], [r, 0], [r * 1.02, r * 0.08], [r * 0.82, r * 0.2], [r * 1.02, r * 0.34], [r, r * 0.44], [0, r * 0.44]], 18, { color: H.brass, kind: 'metal', wear: 0.2, ghost: true }), Math.PI / 2);
}
/** Rope tied in diamonds around a round load whose middle is at the origin; its four ends meet at `hook` m above. */
export function netting(b: Builder, r = 0.5, hook = 1.3, thick = 0.022): void {
  const rows = 6, cols = 12, point = (row: number, col: number): P3 => { const v = row / rows, a = ((col + (row % 2) * 0.5) / cols) * TAU, up = lerp(-0.96, 0.62, v), own = Math.sqrt(1 - up * up) * r * 1.05 * (v > 0.9 ? 0.92 : 1); return [Math.cos(a) * own, up * r * 1.02, Math.sin(a) * own]; };
  const cord: Look = { color: 0xc4a26b, kind: 'straw', ghost: true };
  for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) for (const s of [0, 1]) { const p = point(row, c), q = point(row + 1, c + (row % 2 ? s : s - 1)); b.tube([p, [(p[0] + q[0]) * 0.52, (p[1] + q[1]) / 2, (p[2] + q[2]) * 0.52], q], thick, 4, { ...cord, fine: s === 1 && row % 2 === 1 && false }, false); }
  for (let c = 0; c < cols; c++) { const p = point(rows, c); b.tube([p, [p[0] * 0.5, lerp(p[1], hook, 0.62), p[2] * 0.5], [p[0] * 0.05, hook, p[2] * 0.05]], thick * 1.05, 4, cord, false); }
  b.at([0, hook - 0.06, 0], 0, () => b.lathe([[0.03, -0.12], [0.06, -0.08], [0.055, 0.02], [0.075, 0.06], [0.03, 0.12]], 8, cord));
}
/** A net left to dry between points: squares that sag. */
export function curtain(b: Builder, a: P3, c: P3, drop: number, { sag = 0.3, mesh = 0.24, color = 0x8a8f80, corks = true }: { sag?: number; mesh?: number; color?: number; corks?: boolean } = {}): void {
  const top = slack(a, c, sag, 24), long = v3(a).distanceTo(v3(c)), nu = Math.round(long / mesh), nv = Math.round(drop / mesh), at = (u: number, v: number): P3 => { const k = u * 24, i = Math.min(23, Math.floor(k)), f = k - i, d = drop * (0.8 + 0.2 * Math.sin(u * 7 + 1)); return [lerp(top[i][0], top[i + 1][0], f) + 0.05 * Math.sin(u * 21 + v * 4) * v, lerp(top[i][1], top[i + 1][1], f) - d * v - 0.12 * Math.sin(u * Math.PI) * v, lerp(top[i][2], top[i + 1][2], f) + 0.07 * Math.sin(u * 15 + v * 5) * v]; }, cord: Look = { color, kind: 'straw', ghost: true };
  b.tube(top, 0.02, 5, { ...cord, color: H.rope }, false);
  const step = b.far ? 2 : 1;
  for (let k = -nv; k <= nu; k += step) for (const s of [1, -1]) { const line: P3[] = []; for (let j = 0; j <= nv; j += 2) { const u = (s > 0 ? k + j : nu - k - j) / nu; if (u >= 0 && u <= 1) line.push(at(u, j / nv)); } if (line.length > 1) b.tube(line, 0.007, 3, cord, false); }
  if (corks) for (let k = 1; k < nu; k += 2) b.at(top[Math.round((k / nu) * 24)], b.random() * 3, () => b.lathe([[0, -0.05], [0.055, -0.04], [0.055, 0.04], [0, 0.05]], 7, { color: b.pick([0xc98a4a, 0xb5533c, 0xd8cdb8]), kind: 'plain', ghost: true, fine: true }), Math.PI / 2);
}
/** Bulbs on a wire. `reach`: m that each third one lights. */
export function bulbs(b: Builder, from: P3, to: P3, { sag = 0.35, each = 0.85, level = 0.55, reach = 4.5, size = 1 }: { sag?: number; each?: number; level?: number; reach?: number; size?: number } = {}): void {
  const long = v3(from).distanceTo(v3(to)), n = Math.max(1, Math.round(long / each)), line = slack(from, to, sag, 16);
  b.tube(line, 0.011, 4, { color: 0x2c2320, kind: 'plain', ghost: true }, false);
  for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * 16, i = Math.min(15, Math.floor(t)), f = t - i, p: P3 = [lerp(line[i][0], line[i + 1][0], f), lerp(line[i][1], line[i + 1][1], f), lerp(line[i][2], line[i + 1][2], f)]; bulb(b, p, size); if (k % 2 === (n > 2 ? 1 : 0)) b.lamp([p[0], p[1] - 0.2, p[2]], reach, level); }
}
export function bulb(b: Builder, at: P3, size = 1): void {
  const s = size;
  b.at(at, 0, () => { b.lathe([[0.03 * s, 0.0], [0.034 * s, -0.07 * s], [0.026 * s, -0.09 * s]], 6, { color: 0x2c2320, kind: 'metal', ghost: true, fine: true }); b.lathe([[0, -0.245 * s], [0.045 * s, -0.232 * s], [0.074 * s, -0.18 * s], [0.06 * s, -0.12 * s], [0.028 * s, -0.08 * s]], b.far ? 7 : 12, { color: 0xffb45a, kind: 'lamp', glow: 1, ghost: true }); });
}
/** A ship's lamp in its cage, under y = 0. */
export function shipLamp(b: Builder, s = 1, level = 1, reach = 7): void {
  const iron: Look = { color: 0x4d3b2e, kind: 'metal', wear: 0.15, ghost: true };
  b.lathe([[0.15 * s, -0.1 * s], [0.16 * s, -0.07 * s], [0.09 * s, 0], [0.04 * s, 0.05 * s], [0, 0.06 * s]], 10, iron);
  b.lathe([[0, -0.41 * s], [0.12 * s, -0.4 * s], [0.13 * s, -0.36 * s], [0.1 * s, -0.35 * s]], 10, iron);
  b.lathe([[0.095 * s, -0.36 * s], [0.12 * s, -0.23 * s], [0.1 * s, -0.1 * s]], 10, { color: H.bulb, kind: 'lamp', glow: 1, ghost: true });
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; b.tube([[Math.cos(a) * 0.115 * s, -0.37 * s, Math.sin(a) * 0.115 * s], [Math.cos(a) * 0.14 * s, -0.23 * s, Math.sin(a) * 0.14 * s], [Math.cos(a) * 0.12 * s, -0.09 * s, Math.sin(a) * 0.12 * s]], 0.011 * s, 4, { ...iron, fine: true }, false); }
  b.lamp([0, -0.3 * s, 0], reach, level);
}

// --- Small craft --------------------------------------------------------------------------------------------------

/** A boat of planks, its keel on y = 0, along x, its stem toward -x. `tired`: 0..1, planks that have gone. */
export function boat(b: Builder, { long = 4, beam = 1.5, deep = 0.62, paint = H.faded as number, band = H.flaked as number, tired = 0, thwarts = 2 }: { long?: number; beam?: number; deep?: number; paint?: number; band?: number; tired?: number; thwarts?: number } = {}): Hull {
  const hull = new Hull({ long, beam, depth: deep, rake: long * 0.12, counter: long * 0.03, sheer: [deep * 0.5, deep * 0.22], bow: [0.55, 0.5], run: [0.42, 0.24], bilge: deep * 0.62, flare: 0.3 }), rows = b.far ? 4 : 7, thick = 0.022;
  for (const side of [1, -1] as const) for (let row = 0; row < rows; row++) {
    const u0 = row / rows, u1 = (row + 1) / rows, top = row === rows - 1, hue = tinted(b, top ? band : paint, 0.1);
    // A plank may stop where it broke.
    const from = tired && b.random() < tired * 0.6 && row > 1 ? b.between(0.1, 0.5) : 0, to = tired && b.random() < tired * 0.5 && row > 1 ? b.between(0.6, 0.92) : 1;
    b.sheet((fu, v) => { const t = from + (to - from) * (side > 0 ? fu : 1 - fu) + (fu > 0.98 || fu < 0.02 ? 0.02 * Math.sin(v * 9) * (tired ? 1 : 0) : 0), sprung = tired * 0.05 * Math.sin(t * 9 + row * 2) ** 2 * (1 - v); return hull.at(t, u0 + (u1 - u0) * v, side, 0.02 * (1 - v) + sprung); }, b.far ? 10 : 20, 1, thick, { color: hue, kind: 'wood', wear: 0.36 + tired * 0.3 }, { color: H.grey, kind: 'wood', wear: 0.5 });
  }
  const rim: Look = { color: tinted(b, 0x8d6a4a, 0.1), kind: 'wood', wear: 0.35, ghost: true };
  for (const side of [1, -1] as const) b.tube(Array.from({ length: 21 }, (_, k) => { const p = hull.at(k / 20, 1, side); return [p[0], p[1] + 0.015, p[2]] as P3; }), Math.max(0.026, long * 0.008), 6, rim);
  // Stem, keel, ribs.
  b.tube([...Array.from({ length: 9 }, (_, k) => { const p = hull.at(0, (8 - k) / 8); return [p[0] - 0.02, p[1] + (k ? 0 : 0.12), 0] as P3; }), [long * 0.5, -0.015, 0], [hull.at(1, 0)[0], 0, 0]], Math.max(0.035, long * 0.011), 6, { color: H.wood, kind: 'wood', wear: 0.3, ghost: true });
  for (let k = 1; k < 8; k++) for (const side of [1, -1]) { const t = 0.1 + (k / 8) * 0.82; b.tube(Array.from({ length: 7 }, (_, n) => { const p = hull.at(t, 0.04 + (n / 6) * 0.95, side, -0.035); return p; }), 0.02 + long * 0.002, 4, { color: H.wood, kind: 'wood', wear: 0.4, ghost: true, fine: true }); }
  for (let k = 0; k < thwarts; k++) { const t = 0.36 + 0.3 * k, w = hull.half(t, deep * 0.72); b.at([t * long, deep * 0.72, 0], b.between(-0.04, 0.04), () => b.box(0.24, 0.035, w * 1.96, { ...WOOD, color: tinted(b, 0x9a7a5a, 0.1), bevel: 0.01, wear: 0.4, ghost: true })); }
  return hull;
}

// --- What stands on the quay --------------------------------------------------------------------------------------

/** A jar of clay with its cloth or its lid, on y = 0. */
export function jar(b: Builder, h = 0.7, color: number = H.jar, lid: 'cloth' | 'wood' | 'none' = 'cloth'): void {
  const r = h * 0.36;
  b.lathe([[r * 0.55, 0], ...thrown([[r * 0.62, h * 0.03], [r * 0.95, h * 0.3], [r, h * 0.48], [r * 0.86, h * 0.7], [r * 0.56, h * 0.85], [r * 0.52, h * 0.9]], b.far ? 1 : 2), [r * 0.64, h * 0.95], [r * 0.6, h], [r * 0.46, h * 0.97], [0, h * 0.94]], 24, { color: tinted(b, color, 0.1), kind: 'terracotta', wear: 0.12 });
  if (lid === 'cloth') { b.lathe([[r * 0.72, h * 0.86], [r * 0.7, h * 0.95], [r * 0.6, h * 1.02], [r * 0.4, h * 1.045], [0, h * 1.05]], 20, { color: tinted(b, 0xd8c4a0, 0.1), kind: 'cloth', ghost: true }); b.at([0, h * 0.9, 0], 0, () => b.tube(Array.from({ length: 13 }, (_, k) => [Math.cos((k / 12) * TAU) * r * 0.68, 0, Math.sin((k / 12) * TAU) * r * 0.68] as P3), 0.012, 4, { color: H.rope, kind: 'straw', ghost: true, fine: true }, false)); }
  if (lid === 'wood') b.at([0, h, 0], b.random() * 3, () => b.lathe([[r * 0.66, 0], [r * 0.66, 0.03], [0, 0.03]], 12, { ...WOOD, ghost: true }));
}
/** Staves and hoops. */
export function barrel(b: Builder, h = 0.8, r = 0.3, fill?: number): void {
  const n = b.far ? 9 : 14, hue = tinted(b, 0x8a5e3c, 0.1);
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, own = tinted(b, hue, 0.12); b.sheet((u, v) => { const t = a + (u - 0.5) * (TAU / n) * 0.97, g = r * (0.84 + 0.17 * Math.sin(v * Math.PI)); return [Math.sin(t) * g, v * h, Math.cos(t) * g]; }, 1, b.far ? 2 : 5, 0.02, { color: own, kind: 'wood', wear: 0.2, ghost: k % 2 > 0 }); }
  for (const y of [0.12, 0.34, 0.68, 0.9]) { const g = r * (0.845 + 0.17 * Math.sin(y * Math.PI)) + 0.006; b.lathe([[g, y * h - 0.02], [g + 0.006, y * h], [g, y * h + 0.02]], 16, { color: H.iron, kind: 'metal', wear: 0.3, ghost: true }); }
  b.at([0, h * 0.94, 0], 0, () => b.lathe([[r * 0.84, 0], [0, 0.005]], 14, { color: fill ?? 0x6b4a30, kind: fill ? 'sand' : 'wood', ghost: true }));
}
/** A cone of something on a tray. */
export function cone(b: Builder, r: number, h: number, color: number, kind: Look['kind'] = 'sand'): void { b.clay(lathe(outline([[-0.01, 0], [r, 0], [r * 0.55, h * 0.45], [r * 0.16, h * 0.92], [-0.01, h]])).uneven(r * 0.05, r * 0.5, Math.floor(b.random() * 90)), { color, kind, ghost: true }, { cell: Math.max(0.025, r / 6), error: 0.006, floor: 0.002 }); }
/** An agave as a town of salt grows them: thick, blue, two spans wide. On y = 0. */
export function agave(b: Builder, r = 0.5, count = 17): void {
  for (let k = 0; k < (b.far ? 9 : count); k++) { const t = k / count, a = k * 2.399; b.blade([Math.sin(a) * r * 0.06, 0, Math.cos(a) * r * 0.06], a, 0.35 + t * 1.05, r * b.between(1.25, 1.6) * (1 - 0.25 * t), r * 0.36, 0.42 - 0.3 * t, 0x47705f, 0x8fb39a, 5); }
}
/** A post of the quay: a stump of mast, its lantern, a rope that goes to the next. */
export function lampPost(b: Builder, h = 1.35, s = 1.15): void {
  small(b, box(0.34, 0.42, 0.34, 0.05).uneven(0.012, 0.3, Math.floor(b.random() * 90)), { color: tinted(b, H.stone, 0.08), kind: 'stone', wear: 0.2 }, 0.05);
  balk(b, [0, 0.36, 0], [0, h, 0], 0.15, 0.15, { color: H.wood, kind: 'wood', wear: 0.25 });
  b.at([0, h, 0], 0, () => b.box(0.24, 0.04, 0.24, { ...IRON, ghost: true, bevel: 0.01 }));
  b.at([0, h + 0.46 * s, 0], 0, () => shipLamp(b, s, 0.6, 7));
}
/** A bollard of cast iron. */
export function bollard(b: Builder, h = 0.62): void { small(b, lathe(outline([[-0.1, 0], [0.26, 0], [0.25, 0.07], [0.15, 0.13], [0.13, h * 0.58], [0.2, h * 0.76], [0.21, h * 0.9], [0.13, h], [-0.1, h + 0.02]])), { color: H.iron, kind: 'metal', wear: 0.35 }, 0.035); }
/** A rail of square posts and two bars along a line on the floor, each post where the line has a point. */
export function fence(b: Builder, line: P3[], h = 0.82, look: Look = { color: 0x6b4630, kind: 'wood', wear: 0.3 }): void {
  line.forEach((p, k) => {
    b.at(p, 0, () => b.at([0, -0.1, 0], b.random(), () => b.box(0.11, h + 0.14 + b.between(-0.03, 0.05), 0.11, { ...look, color: tinted(b, look.color, 0.12), bevel: 0.015 }), b.between(-0.04, 0.04), b.between(-0.04, 0.04)));
    if (!k) return;
    const q = line[k - 1];
    for (const y of [h * 0.86, h * 0.45]) bar(b, [q[0], q[1] + y, q[2]], [p[0], p[1] + y + b.between(-0.02, 0.02), p[2]], 0.055, { ...look, color: tinted(b, look.color, 0.12), ghost: y < h * 0.6 }, 0.075);
  });
}
/** A round window of a ship in its brass. In the plane z = 0, facing +z. */
export function porthole(b: Builder, r = 0.24, lit = 0.9, rim: number = H.brass): void {
  b.at([0, 0, 0], 0, () => b.lathe([[r * 0.98, -0.05], [r * 1.38, -0.03], [r * 1.36, 0.03], [r * 1.16, 0.065], [r, 0.05]], b.far ? 14 : 18, { color: rim, kind: 'metal', wear: 0.25, ghost: true }), Math.PI / 2);
  b.at([0, 0, 0], 0, () => b.lathe([[r * 1.04, 0], [r * 0.6, 0.02], [0, 0.026]], 14, { color: lit > 0.5 ? 0xf3b65a : 0x2a3b42, kind: 'glass', glow: lit, ghost: true }), Math.PI / 2);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; b.at([Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24, 0.05], 0, () => b.lathe([[0.022, 0], [0, 0.02]], 5, { ...IRON, ghost: true, fine: true }), Math.PI / 2); }
}
/** Washing on a line. */
export function washing(b: Builder, from: P3, to: P3, colors: readonly number[], sag = 0.18): void {
  rope(b, from, to, sag, 0.01);
  const line = slack(from, to, sag, 24), long = v3(from).distanceTo(v3(to)), n = Math.max(1, Math.floor(long / 0.62)), yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  for (let k = 0; k < n; k++) { const p = line[Math.round(((k + 0.5) / n) * 24)], w = b.between(0.3, 0.5), h = b.between(0.4, 0.75), wind = b.random() * 6; b.at(p, yaw, () => b.sheet((u, v) => [(u - 0.5) * w * (1 - 0.06 * v), -v * h, 0.05 * Math.sin(u * 7 + wind) * v + 0.08 * v * v], 5, 4, 0.012, { color: tinted(b, b.pick(colors), 0.08), kind: 'cloth', wear: 0.15, ghost: true })); }
}
export const ring = (r: number, thick: number): Shape => torus(r, thick);
export { box, capsule, carve, curve, ellipsoid, fuse, lathe, noise, outline, rect, rule, tinted, WOOD, IRON, TAU, mixed };
export type { P2, P3 };
/** Rock: larger cells, no care for small light. */
export const smoothClay = (b: Builder, shape: Shape, tone: Tone, cell: number) => b.clay(shape, tone, { cell, error: cell * 0.09, floor: -0.3, care: 0.5, bump: 0.2 });

const KINDS = ['plaster', 'metal', 'wood', 'glass', 'stone', 'cloth', 'lamp', 'plain', 'water', 'brick', 'paving', 'copper', 'terracotta', 'rock', 'sand', 'straw'];
/** A surface worked out point by point, seen from one side only (where du × dv points): sharp wherever it bends by more than `crease` (cosine). `null`: no surface there. */
export function relief(b: Builder, nu: number, nv: number, at: (i: number, j: number) => { p: P3; color: number; open?: number }, { kind = 'rock' as NonNullable<Look['kind']>, crease = 0.8, wear = 0, solid = true, /** Rows and columns taken: one in two in the far model, unless `at` already thins them out itself. */ step = b.far ? 2 : 1 } = {}): void {
  const us = Array.from({ length: Math.ceil(nu / step) + 1 }, (_, k) => Math.min(nu, k * step)), vs = Array.from({ length: Math.ceil(nv / step) + 1 }, (_, k) => Math.min(nv, k * step)), w = us.length, pts = vs.flatMap((j) => us.map((i) => at(i, j)));
  const flat: number[][] = [], soft = pts.map(() => [0, 0, 0]), quads: number[][] = [], tone = new THREE.Color();
  for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < w; i++) {
    const q = [j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i], [a, c, d, e] = q.map((k) => pts[k].p), x1 = d[0] - a[0], y1 = d[1] - a[1], z1 = d[2] - a[2], x2 = e[0] - c[0], y2 = e[1] - c[1], z2 = e[2] - c[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n);
    if (l < 1e-5) continue;
    quads.push(q); flat.push(n.map((v) => v / l)); for (const k of q) for (let c0 = 0; c0 < 3; c0++) soft[k][c0] += n[c0];
  }
  for (const n of soft) { const l = Math.hypot(...n) || 1; for (let c = 0; c < 3; c++) n[c] /= l; }
  const out = { position: [] as number[], normal: [] as number[], tint: [] as number[], traits: [] as number[], cavity: [] as number[], index: [] as number[], marks: [0], root: [] as number[], count: 0 }, shared = new Map<number, number>(), piece = b.random();
  const put = (k: number, n: number[]) => { const { p, color, open = 1 } = pts[k]; tone.setHex(color).convertLinearToSRGB(); out.position.push(...p); out.normal.push(...n); out.tint.push(tone.r, tone.g, tone.b, wear); out.traits.push(KINDS.indexOf(kind) / 16, 0, 0, piece); out.cavity.push(open); return out.count++; };
  quads.forEach((q, f) => { const n = flat[f], id = q.map((k) => { const s = soft[k]; if (s[0] * n[0] + s[1] * n[1] + s[2] * n[2] < crease) return put(k, n); let one = shared.get(k); if (one === undefined) shared.set(k, one = put(k, s)); return one; }); out.index.push(id[0], id[1], id[2], id[0], id[2], id[3]); });
  const none = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [], root: [], count: 0 };
  b.paste({ solid: out, plants: none, hull: solid ? { position: pts.flatMap(({ p }) => p), index: quads.flatMap(([a, c, d, e]) => [a, c, d, a, d, e]) } : { position: [], index: [] }, lamps: [] });
}
