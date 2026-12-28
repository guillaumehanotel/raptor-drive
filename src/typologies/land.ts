import * as THREE from 'three';
import { tinted } from '../architecture/clay/masonry';
import { box, carve, cylinder, fuse, outline, prism } from '../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { foliage, HUE } from '../quarter/fittings';
import { drum, tyre } from '../quarter/parts-a';
import { skin, turnedBy } from './craft';
import type { Own } from './design';

/** What the buildings of the open country have in common: the filling station, the greenhouse, the mill, the farm. */
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mix = (a: number, b: number, t: number): number => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHex();
/** 0 before `a`, 1 after `b`. */
export const ease = (v: number, a: number, b: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.2, ghost: true }, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.12, ghost: true };
const RUST = 0x8a5236;

// --- A leaf one stands under --------------------------------------------------------------------------------------

/** The leaf seen as a roof: its rib from s = 0 to 1, and on each side how wide it is and how much it rises (rad). */
export interface Shade { mid(s: number): P3; wide(s: number, side: 1 | -1): number; lift(s: number, side: 1 | -1): number; /** m, how far its veins lean toward the tip. */ sweep?: number }
export type On = (s: number, q: number, out?: number) => P3;
/**
 * A leaf of copper plates over a rib, `q` from -1 (behind) to 1 (toward the street). Green above, where the dew has run;
 * brown under, where it never did. `gone`: a plate the wind has taken, [vein, side]; `mended`: one put back in tin.
 */
export function shade(b: Builder, leaf: Shade, { veins = 9, alive = true, gone = [], mended = [], rib = 0.13 }: { veins?: number; alive?: boolean; gone?: readonly [number, 1 | -1][]; mended?: readonly [number, 1 | -1][]; rib?: number } = {}): On {
  const { sweep = 0.09 } = leaf, back = leaf.mid(1)[0] < leaf.mid(0)[0], phase = b.random() * 9;
  const on: On = (s, q, out = 0) => {
    const side = q < 0 ? -1 : 1, t = Math.abs(q), way = Math.min(1, s + sweep * t * Math.sin(Math.min(1, s * 1.02) * Math.PI) * 0.9), [x, y, z] = leaf.mid(way), f = (s * veins) % 1, lobe = 1 - 0.07 * Math.abs(f - 0.5) * 2 * t ** 3, w = leaf.wide(s, side) * t * lobe, a = leaf.lift(s, side), bow = 0.1 * Math.sin(t * Math.PI) - 0.05 * Math.sin(f * Math.PI) * t;
    return [x, y + Math.sin(a) * w + bow * Math.min(1, leaf.wide(s, side)) + out, z + side * Math.cos(a) * w];
  };
  const green = alive ? 0x6fc2a8 : 0x93ab93, wet = 0x3f8574, pale = 0xa6dcc6, brown = HUE.oxide, tone = new THREE.Color(), c = (h: number) => new THREE.Color(h);
  const [g, w, p, o] = [green, wet, pale, brown].map(c), plate = Array.from({ length: veins * 2 }, () => b.between(-0.18, 0.22));
  for (const side of [1, -1] as const) for (let k = 0; k < veins; k++) {
    if (gone.some(([i, e]) => i === k && e === side)) continue;
    const tin = mended.some(([i, e]) => i === k && e === side), s0 = k / veins, s1 = (k + 1) / veins, own = plate[k + (side > 0 ? 0 : veins)], form = (u: number, v: number): P3 => { const q = side > 0 ? 1 - v : -v; return on(lerp(s0, s1, back ? 1 - u : u), q * 0.9999, 0.012 * (k % 2)); };
    b.sheet(form, 4, 7, 0.028, { color: green, kind: tin ? 'metal' : 'copper', wear: alive ? 0.12 : 0.3 }, { color: tinted(b, RUST, 0.1), kind: 'copper', wear: 0.1 }, tin ? () => 0xa5503f : (u, v) => {
      const t = side > 0 ? 1 - v : v, run = Math.sin(u * 7 + k * 2.3 + phase) * Math.sin(t * 3 + k);
      tone.copy(g).lerp(own > 0 ? p : w, Math.abs(own) * 1.6).lerp(o, 0.75 * Math.exp(-((t / 0.16) ** 2)) + 0.42 * (t > 0.9 ? 1 : 0) + 0.5 * Math.exp(-((Math.min(u, 1 - u) / 0.12) ** 2)) * (1 - 0.4 * t));
      if (run > 0.55) tone.lerp(p, 0.35); if (run < -0.6) tone.lerp(o, 0.45);
      return tone.getHex();
    });
  }
  const vein: Look = { color: 0x6e4630, kind: 'copper', wear: 0.12, ghost: true }, line = (s: number, side: number, off: number, n = 5): P3[] => Array.from({ length: n + 1 }, (_, i) => on(s, (side * i * 0.985) / n, off));
  for (let k = 1; k < veins; k++) for (const side of [1, -1] as const) { const s = k / veins; b.tube(line(s, side, -0.055), (t) => 0.055 * (1 - 0.65 * t), 6, vein); b.tube(line(s, side, 0.012), 0.016, 4, { ...vein, color: 0x7d5a40 }); }
  b.tube(Array.from({ length: 25 }, (_, i) => on(i / 24, 0, -0.09)), (t) => rib * (1 - 0.8 * t), 8, vein);
  // Rolled over a wire as thick as a finger: that is what one sees of it from the end of the road.
  for (const side of [1, -1] as const) b.tube(Array.from({ length: veins * 5 + 1 }, (_, i) => on(Math.min(0.9999, i / (veins * 5)), side * 0.999, -0.012)), 0.032, 6, { ...vein, color: 0x7d5a40 });
  return on;
}
/** A leaf that lies on the water, though there is no water: round, slit to its heart, its rim turned up. Its stalk comes under the origin. Gives a point of it: `a` around (0 = +z), `t` from its heart. */
export function pad(b: Builder, r: number, { alive = true, slit = 0.6, rim = 0.09, ribs = 13, tilt = [0, 0] as readonly [number, number] }: { alive?: boolean; slit?: number; rim?: number; ribs?: number; /** How much it drops toward +z, and toward +x. */ tilt?: readonly [number, number] } = {}): (a: number, t: number, out?: number) => P3 {
  const open = 0.24, o = b.random() * 9, on = (a: number, t: number, out = 0): P3 => {
    const q = r * t * (1 + 0.025 * Math.sin(a * 5 + o) * t), x = Math.sin(a) * q, z = Math.cos(a) * q;
    return [x, r * (0.05 * t * t + rim * ease(t, 0.8, 1.0)) + 0.02 * r * Math.sin(a * 3 + o) * t * t - tilt[0] * z - tilt[1] * x + out, z];
  };
  const from = slit + open, span = TAU - open * 2, rusty: Look = { color: 0x7a4530, kind: 'copper', wear: 0.12, ghost: true }, green = new THREE.Color(alive ? 0x6fc2a8 : 0x93ab93), pale = new THREE.Color(0xa6dcc6), wet = new THREE.Color(0x3f8574), brown = new THREE.Color(HUE.oxide), tone = new THREE.Color();
  // Near its heart the slit closes.
  const turn = (u: number, t: number) => { const close = 1 - ease(t, 0.12, 0.42); return from + span * u + (u < 0.5 ? -1 : 1) * open * close * Math.abs(u * 2 - 1) ** 6; };
  for (let k = 0; k < ribs; k++) { const u0 = k / ribs, u1 = (k + 1) / ribs, own = b.between(-0.2, 0.25); b.sheet((u, v) => on(turn(lerp(u0, u1, u), 0.03 + 0.97 * (1 - v)), 0.03 + 0.97 * (1 - v), 0.006 * (k % 2)), 3, 8, 0.03, { color: 0x6fc2a8, kind: 'copper', wear: alive ? 0.12 : 0.3 }, { color: tinted(b, 0x9c5038, 0.1), kind: 'copper', wear: 0.08 }, (u, v) => { const t = 1 - v; tone.copy(green).lerp(own > 0 ? pale : wet, Math.abs(own) * 1.5).lerp(brown, 0.8 * Math.exp(-((t / 0.2) ** 2)) + 0.45 * Math.exp(-((Math.min(u, 1 - u) / 0.14) ** 2)) + (t > 0.97 ? 0.4 : 0)); if (Math.sin(t * 11 + k * 2 + o) > 0.7) tone.lerp(pale, 0.4); return tone.getHex(); }); }
  // Under it, what makes it carry a child: ribs that fork, and three hoops.
  for (let k = 0; k <= ribs; k++) { const u = k / ribs; b.tube([0.04, 0.3, 0.55, 0.8, 0.97].map((t) => on(turn(u, t), t, -0.06 + 0.02 * t)), (t) => r * (0.03 - 0.019 * t), 6, rusty); }
  for (const t of [0.36, 0.62, 0.84]) b.tube(Array.from({ length: ribs * 2 + 1 }, (_, k) => on(turn(k / (ribs * 2), t), t, -0.045)), r * 0.011, 5, rusty);
  b.tube(Array.from({ length: ribs * 3 + 1 }, (_, k) => on(turn(k / (ribs * 3), 1), 1, 0)), Math.max(0.022, r * 0.012), 6, { ...rusty, color: 0x8a6440 });
  for (const u of [0, 1]) b.tube([0.42, 0.6, 0.8, 1].map((t) => on(turn(u, t), t, 0)), 0.024, 5, { ...rusty, color: 0x8a6440 });
  return on;
}
/** Bulbs on a cord that goes from point to point; one is dead, and nobody can reach it. Off when nobody is there. */
export function bulbs(b: Builder, points: readonly P3[], own: Own, sag = 0.22, every = 0.62): void {
  points.slice(1).forEach((to, n) => {
    const from = points[n], long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), at = (t: number): P3 => [lerp(from[0], to[0], t), lerp(from[1], to[1], t) - sag * 4 * t * (1 - t), lerp(from[2], to[2], t)], count = Math.max(1, Math.round(long / every)), dead = Math.floor(b.random() * count * 3);
    b.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.009, 4, { color: 0x3a2c28, kind: 'plain', ghost: true });
    for (let k = 0; k < count; k++) b.at(at((k + 0.5) / count), 0, () => { b.lathe([[0.02, -0.05], [0.024, 0], [0, 0.01]], 6, BRASS); b.lathe([[0, -0.16], [0.034, -0.145], [0.05, -0.11], [0.036, -0.07], [0.02, -0.05]], 8, own.alive && k !== dead ? { color: HUE.light, kind: 'lamp', glow: 0.75, ghost: true } : { color: 0x6b6a5e, kind: 'glass', ghost: true }); });
    if (own.alive) b.lamp(at(0.5), 5, 0.55);
  });
}

// --- Fuel and water -----------------------------------------------------------------------------------------------

/** A closed bud of glass between its petals of brass: the lamp over a pump. Stands on y = 0. */
export function budLamp(b: Builder, r: number, own: Own): void {
  b.lathe([[r * 0.5, 0], [r * 0.56, r * 0.12], [r * 0.3, r * 0.22], [r * 0.24, r * 0.4]], 10, BRASS);
  b.at([0, r * 0.35, 0], 0, () => b.lathe([[r * 0.2, 0], [r * 0.7, r * 0.42], [r * 0.82, r * 0.9], [r * 0.6, r * 1.5], [r * 0.2, r * 1.95], [0, r * 2.05]], 12, own.alive ? { color: HUE.light, kind: 'lamp', glow: 0.65, ghost: true } : { color: 0xb9ab8c, kind: 'glass', wear: 0.4, ghost: true }));
  const lost = own.alive ? -1 : 1, gold: Look = { color: own.alive ? 0xd9a84e : 0xa58a5c, kind: 'metal', wear: 0.12, ghost: true };
  for (const [n, out, top, off] of [[5, 0.96, 1.9, 0], [5, 1.04, 1.2, 0.63]] as const) for (let k = 0; k < n; k++) if (k !== lost) b.at([0, r * 0.32, 0], off + (k / n) * TAU, () => b.sheet((u, v) => { const x = (u - 0.5) * 2, half = 0.62 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * v) ** 0.9) ** 0.8, a = x * half, q = r * out * (0.24 + 0.72 * Math.sin(Math.min(1, v * 1.02) * 2.1) ** 0.8) * (v > 0.75 && top < 1.5 ? 1 + (v - 0.75) * 0.7 : 1); return [Math.sin(a) * q, r * top * v, Math.cos(a) * q]; }, 4, 6, 0.012, gold));
  if (own.alive) b.lamp([0, r * 1.4, 0.1], 4, 0.6);
}
const DROP: P2[] = Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * TAU, up = Math.max(0, Math.sin(a)); return [0.27 * Math.cos(a) * (1 - up ** 3 * 0.95), -0.12 + 0.27 * Math.sin(a) + 0.28 * up ** 4]; });
/** A pump as tall as whoever serves you: enamel, a dial, a handle that every elbow has polished. Looks at +z, stands on y = 0. `hose`: where its mouth rests. */
export function pump(b: Builder, own: Own, color: number, { h = 1.5, hose, side = 1, hot = true }: { h?: number; hose?: readonly P3[]; side?: 1 | -1; /** Fuel, or water: what its drop is painted of. */ hot?: boolean } = {}): void {
  const w = 0.6, d = 0.44, t = 0.27, arch = outline([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0], [w / 2 - 0.02, h - t], ...Array.from({ length: 9 }, (_, k): P2 => { const a = (k / 8) * Math.PI; return [Math.cos(a) * (w / 2 - 0.02), h - t + Math.sin(a) * t]; }), [-w / 2 + 0.02, h - t]]);
  const paint: Look = { color, kind: 'metal', wear: own.alive ? 0.2 : 0.42 }, cream: Look = { color: own.alive ? 0xf0e2c2 : 0xcfc0a0, kind: 'metal', wear: 0.2 }, dial = cylinder(0.17, 0.2).at(0, h - 0.36, d / 2 - 0.03, 0, Math.PI / 2);
  b.clay(carve(0.012, fuse(0.03, prism(arch, -d / 2, d / 2, 0.055), box(w + 0.14, 0.14, d + 0.14, 0.04), box(w + 0.05, 0.05, d + 0.05, 0.02).at(0, h * 0.52, 0)), dial, box(0.4, 0.42, 0.1, 0.03).at(0, h * 0.13, d / 2 + 0.03)).uneven(0.004, 0.3, 3), paint, { cell: 0.045, error: 0.005, care: 0.5, floor: -0.05, zones: [{ in: dial.grow(0.01), look: cream }, { in: box(w + 0.2, 0.14, d + 0.2).at(0, 0, 0), look: { color: 0x5a4a44, kind: 'metal', wear: 0.3 } }, { in: box(w + 0.2, 0.09, d + 0.2).at(0, h * 0.51, 0), look: cream }] });
  b.at([0, h - 0.36, d / 2 - 0.02], 0, () => {
    b.at([0, 0, 0], 0, () => b.lathe([[0.17, 0], [0.19, 0.012], [0.185, 0.03], [0.165, 0.028], [0.16, 0.004]], 18, BRASS), Math.PI / 2);
    for (let k = 0; k < 9; k++) { const a = -2.2 + k * 0.55; b.at([Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0], 0, () => b.slab([[-0.007, -0.02], [0.007, -0.02], [0.007, 0.02], [-0.007, 0.02]], 0.006, { color: 0x3a2c28, kind: 'plain', bevel: 0, ghost: true, front: true, fine: true }), 0, -a); }
    b.at([0, 0, 0.008], 0, () => b.slab([[-0.016, -0.03], [0.016, -0.03], [0.004, 0.11], [-0.004, 0.11]], 0.008, { color: 0xb03a26, kind: 'plain', bevel: 0, ghost: true, front: true }), 0, own.alive ? -0.9 : 2.2);
  });
  b.at([0, h * 0.29, d / 2 - 0.02], 0, () => b.slab(DROP.map(([x, y]) => [x * 0.5, y * 0.5]), 0.014, { color: hot ? 0xf0dcae : 0x7fc4cc, kind: 'plain', bevel: 0.004, ghost: true, front: true }));
  // The crank, on the side one stands, and the hose: it knows only one way to fall.
  b.at([-side * (w / 2 - 0.01), h * 0.62, 0], 0, () => { b.tube([[0, 0, 0], [-side * 0.07, 0, 0]], 0.028, 7, BRASS); b.tube([[-side * 0.07, 0.02, 0], [-side * 0.08, 0.27, 0.02]], 0.018, 6, IRON); b.tube([[-side * 0.03, 0.27, 0.02], [-side * 0.17, 0.27, 0.02]], 0.026, 7, { color: HUE.wood, kind: 'wood', ghost: true }); });
  const from: P3 = [side * (w / 2 + 0.01), h * 0.76, 0.02];
  b.at(from, 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0.05, -0.02], [0.05, 0.03], [0.03, 0.05]], 9, BRASS), 0, -side * (Math.PI / 2)));
  const rubber: Look = { color: 0x35292a, kind: 'plain', ghost: true }, hook: P3 = [side * (w / 2 + 0.06), h * 0.52, 0.14];
  const line: readonly P3[] = hose ?? [[side * (w / 2 + 0.2), h * 0.72, 0.03], [side * (w / 2 + 0.29), h * 0.36, 0.06], [side * (w / 2 + 0.2), h * 0.13, 0.12], [side * (w / 2 + 0.1), h * 0.26, 0.15], hook];
  b.tube(curve([from, ...line], 20), 0.027, 7, rubber);
  if (!hose) b.at(hook, 0, () => { b.tube([[0, 0, 0], [0, 0.12, 0.015], [-side * 0.02, 0.2, 0.09]], (v) => 0.026 - 0.01 * v, 7, BRASS); b.box(0.07, 0.03, 0.12, { ...IRON }); });
  b.at([0, h - 0.015, 0], 0, () => budLamp(b, 0.18, own));
}
/** What forty who waited have left on the ground: one stain each, in file, the last ones hardly dry. */
export function stains(b: Builder, line: readonly P3[], count = 40): void {
  const path = curve([...line], count);
  path.slice(0, count).forEach(([x, y, z], k) => { const t = k / count, r = b.between(0.05, 0.1) + 0.09 * t * b.random(), look: Look = { color: mix(0x5a463c, 0x241a1c, 0.35 + 0.6 * t), kind: 'plain', ghost: true }; b.at([x + b.between(-0.04, 0.04), y + 0.004 + 0.0015 * (k % 3), z + (k % 2 ? 0.1 : -0.1) + b.between(-0.08, 0.08)], b.random() * 6, () => b.lathe([[r, 0], [r * 0.6, 0.003], [0, 0.003]], 9, look), 0, 0, [b.between(0.8, 1.3), 1, b.between(0.75, 1.1)]); });
}
/** Tar poured by hand, its border eaten by the sand, grass in the crack. Its top at `h`, about the origin. */
export function apron(b: Builder, w: number, d: number, h: number, color: number, alive: boolean): void {
  const seed = b.random() * 9, ring: P2[] = [], n = 46;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, c = Math.cos(a), s = Math.sin(a), q = 1 / (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (1 / 7), eat = 1 - 0.045 * (1 + Math.sin(a * 5 + seed) + 0.4 * Math.sin(a * 11 + seed * 2)); ring.push([(c * q * w * eat) / 2, (s * q * d * eat) / 2]); }
  b.at([0, h, 0], 0, () => b.at([0, -h - 0.12, 0], 0, () => b.slab(ring, h + 0.12, { color, kind: 'plaster', wear: 0.2, bevel: 0.05, soft: true }), -Math.PI / 2));
  const crack = (from: P2, way: number, long: number) => { let [x, z] = from, a = way; const line: P3[] = [[x, h + 0.003, z]]; for (let k = 0; k < Math.round(long / 0.28); k++) { a += b.between(-0.7, 0.7); x += Math.cos(a) * 0.28; z += Math.sin(a) * 0.28; line.push([x, h + 0.003, z]); a += (way - a) * 0.5; } b.tube(line, (t) => 0.016 * (1 - 0.7 * t), 4, { color: 0x3a302e, kind: 'plain', ghost: true, fine: true }); if (alive) for (let k = 0; k < 7; k++) { const p = line[1 + Math.floor(b.random() * (line.length - 1))]; b.blade(p, b.random() * 6.3, 1.1, b.between(0.09, 0.2), 0.03, 0.5, HUE.deep, HUE.young, 3); } };
  crack([-w * 0.44, d * 0.1], -0.3, w * 0.24); crack([w * 0.46, -d * 0.2], 2.6, w * 0.2); crack([w * 0.08, d * 0.46], -1.4, d * 0.4);
}
/** Sand the wind has left: a long slope on its side (+x), a short one under the lee, ripples, a foot that nobody can find. About the origin. */
export function dune(b: Builder, w: number, d: number, h: number, color = 0xcfa06a): void {
  const o = b.random() * 9;
  b.sheet((u, v) => { const x = (u - 0.5) * 2, z = (0.5 - v) * 2, a = Math.atan2(z, x), q = Math.min(1, Math.hypot(x, z) / (0.86 + 0.13 * Math.sin(a * 3 + o) + 0.06 * Math.sin(a * 7 + o))), lean = x > -0.15 ? (x + 0.15) / 1.15 : (-0.15 - x) / 0.85 * 1.25, y = h * Math.max(0, 1 - Math.hypot(lean, z)) ** 1.25 * (1 - q ** 6); return [(x * w) / 2 + 0.05 * Math.sin(z * 4 + o), y + 0.012 * Math.sin(x * 17 + 3 * Math.sin(z * 3 + o)) * (1 - q) - 0.03 * q, (z * d) / 2]; }, 18, 12, 0, { color, kind: 'sand', ghost: true, front: true });
}
/** Sand that the wind has leant against somebody who does not move. */
export function banked(b: Builder, w: number, h: number): void { b.at([w * 0.5, 0, 0.1], b.between(-0.3, 0.3), () => dune(b, w * 4, w * 2.8, h)); }

/** What one puts behind the house because the road is in front: against a wall that looks at +z, centred. A spout, its butt, wood for the winter, what one will mend. */
export function yard(b: Builder, own: Own, wide: number, high: number, spout = true): void {
  const blue: Look = { color: HUE.water, kind: 'metal', wear: 0.35, ghost: true };
  if (spout) { const x = -wide / 2 + 0.55; b.tube([[x, high - 0.05, -0.12], [x, high - 0.1, 0.12], [x, high - 0.4, 0.12], [x, 1.25, 0.13], [x + 0.1, 0.98, 0.3]], 0.055, 8, blue); for (const y of [high - 0.6, 1.5]) b.at([x, y, 0.06], 0, () => b.box(0.19, 0.05, 0.16, IRON)); b.at([x + 0.12, 0, 0.45], 0.4, () => { drum(b, own.dress.door, { open: true, r: 0.34, h: 0.86 }); if (own.alive) b.at([0, 0.78, 0], 0, () => b.lathe([[0.31, 0], [0, 0.005]], 14, { color: 0x3fb8bd, kind: 'water', ghost: true })); }); }
  own.extra(b, 0.2, () => b.at([wide * 0.14, 0, 0.24], 0, () => { for (let r = 0; r < 4; r++) for (let k = 0; k < 8 - (r % 2); k++) if (own.alive || r < 2) b.at([(k - 3.5) * 0.17 + (r % 2) * 0.085, 0.09 + r * 0.145, b.between(-0.05, 0.05)], 0, () => b.lathe([[0, -0.22], [0.078, -0.22], [0.082, 0], [0.076, 0.22], [0, 0.22]], 7, { color: tinted(b, k % 3 ? 0x8a6242 : 0x9c7a58, 0.14), kind: 'wood', ghost: true }), Math.PI / 2); }));
  own.extra(b, 0.35, () => { for (const [x, y] of [[0, 0], [0.03, 0.21]] as const) b.at([wide * 0.36 + x, y, 0.42], b.random() * 6, () => tyre(b, 0.32, 0.21)); b.at([wide * 0.36 + 0.5, 0.36, 0.2], 0.3, () => tyre(b, 0.34, 0.16), 1.25); });
}

// --- Glass --------------------------------------------------------------------------------------------------------

/** A skin of glass: `s` along it, `t` up it, `out` m away from it. Going along +s then +t, one turns around what is outside. */
export type Skin = (s: number, t: number, out?: number) => P3;
export type Pane = 'full' | 'wash' | 'clean' | 'broken' | 'none';
const SEA = [0x86b8b0, 0x94c4bb, 0x78aca8, 0xa3cdbf], split = (c: number): [number, number, number] => [c >> 16, (c >> 8) & 255, c & 255];
/** Irons at every cut of `ss` and `ts`, and what is left between them. `heavy`: one iron in how many is a true one. */
export function glaze(b: Builder, own: Own, at: Skin, ss: readonly number[], ts: readonly number[], { heavy = 3, r = 0.055, iron, how, fine = 2, lit = 0.12 }: { heavy?: number; r?: number; iron?: number; how?: (k: number, j: number) => Pane | undefined; /** How many points of an iron between two cuts. */ fine?: number; /** What part of the panes keeps the light of the evening. */ lit?: number } = {}): void {
  const look: Look = { color: iron ?? own.dress.door, kind: 'metal', wear: own.alive ? 0.22 : 0.45, ghost: true }, S = ss.length - 1, T = ts.length - 1;
  const along = (list: readonly number[], n: number): number[] => list.flatMap((v, k) => (k === list.length - 1 ? [v] : Array.from({ length: n }, (_, i) => lerp(v, list[k + 1], i / n))));
  ss.forEach((s, k) => b.tube(along(ts, fine).map((t) => at(s, t, k % heavy ? 0 : 0.02)), k % heavy ? r * 0.42 : r, k % heavy ? 4 : 6, look));
  ts.forEach((t, j) => b.tube(along(ss, fine).map((s) => at(s, t)), j === 0 || j === T ? r * 0.8 : r * 0.45, 4, look));
  for (let k = 0; k < S; k++) for (let j = 0; j < T; j++) {
    const roll = b.random(), kind = how?.(k, j) ?? (own.alive ? (roll < 0.24 ? 'full' : roll < 0.34 ? 'wash' : 'clean') : roll < 0.2 ? 'none' : roll < 0.4 ? 'broken' : roll < 0.75 ? 'wash' : 'clean');
    if (kind === 'none') continue;
    const [s0, s1, t0, t1] = [ss[k], ss[k + 1], ts[j], ts[j + 1]], form = (u: number, v: number, out = 0): P3 => at(lerp(s0, s1, u), lerp(t0, t1, v), out), warm = own.alive && b.random() < lit;
    if (kind === 'broken') { const o = b.random() * 9, top = b.random() < 0.4; b.sheet((u, v) => form(u, top ? 1 - (1 - v) * (0.2 + 0.4 * Math.abs(Math.sin(u * 5 + o))) : v * (0.18 + 0.5 * Math.abs(Math.sin(u * 5 + o)))), 6, 1, 0.006, { color: 0xb9cdbb, kind: 'glass', wear: 0.6, ghost: true }); continue; }
    if (kind === 'clean') {
      b.sheet(form, 2, 2, 0.005, { color: 0xbfe0d2, kind: 'glass', wear: own.alive ? 0 : 0.7, ghost: true });
      if (b.random() < 0.6) { const from = b.between(0.1, 0.5), wide = b.between(0.025, 0.06), v0 = b.between(0.12, 0.35), v1 = b.between(0.6, 0.9); b.sheet((u, v) => form(Math.min(0.95, from + wide * u + 0.3 * v), lerp(v0, v1, v), 0.008), 1, 2, 0.002, { color: 0xa9cdc6, kind: 'plain', ghost: true, fine: true }); }
      continue;
    }
    if (kind === 'wash') { b.sheet(form, 2, 2, 0.01, { color: own.alive ? (roll < 0.29 ? 0xe6ead6 : 0xd3dfc8) : tinted(b, 0xc9b48c, 0.08), kind: 'plain', ghost: true }); continue; }
    const low = split(SEA[Math.floor(b.random() * 4)]), a = b.between(0.2, 0.9), wide = b.between(0.12, 0.3);
    b.sheet(form, 2, 3, 0.01, { color: SEA[0], kind: 'glass', wear: 0.04, glow: warm ? 0.5 : 0, ghost: true }, undefined, (u, v) => { const band = Math.max(0, 1 - Math.abs(u * 0.6 + v * 0.7 - a) / wide), dust = Math.max(0, 0.22 - v) * 1.8, to = (c: number, l: number, d: number) => Math.round((c + (l - c) * band * 0.75) * (1 - dust) + d * dust); return (to(low[0], 0xdc, 0xc8) << 16) | (to(low[1], 0xf0, 0xac) << 8) | to(low[2], 0xea, 0x80); });
  }
}
/** `n` equal parts between two values. */
export const cuts = (a: number, z: number, n: number): number[] => Array.from({ length: n + 1 }, (_, k) => lerp(a, z, k / n));

// --- Trees --------------------------------------------------------------------------------------------------------

/** A tree that somebody has pruned for fifty years: a knotted foot, boughs that open like a hand. `leaves` 0 to 1. Gives the tips. */
export function tree(b: Builder, h: number, spread: number, { leaves = 1, thick = h * 0.05, boughs = 5, from = 0.42, lean = 0.1, low = 0x3f6a3c, high = 0x86a348, flower = 0, bark = 0x7a5a44, leaf = Math.max(0.17, spread * 0.12) }: { leaf?: number; leaves?: number; thick?: number; boughs?: number; from?: number; lean?: number; low?: number; high?: number; flower?: number; bark?: number } = {}): P3[] {
  const look: Look = { color: leaves > 0 ? bark : mix(bark, 0xa8937c, 0.6), kind: 'wood', wear: leaves > 0 ? 0.2 : 0.5, ghost: false }, way = b.random() * TAU, top = h * from, head: P3 = [Math.sin(way) * lean * h, top, Math.cos(way) * lean * h], tips: P3[] = [];
  b.tube(curve([[0, -0.15, 0], [-head[0] * 0.5, top * 0.35, -head[2] * 0.4], [head[0] * 0.5, top * 0.75, head[2] * 0.6], head], 14), (t) => thick * (1.05 - 0.35 * t + 1.1 * Math.max(0, 0.18 - t) * 5) * (1 + 0.1 * Math.sin(t * 19)), 10, look);
  for (let k = 0; k < 4; k++) { const a = way + k * 1.6; b.tube(curve([[0, 0.3, 0], [Math.sin(a) * thick * 1.8, 0.1, Math.cos(a) * thick * 1.8], [Math.sin(a) * thick * 4, -0.1, Math.cos(a) * thick * 4]], 5), (t) => thick * 0.6 * (1 - 0.8 * t), 6, look); }
  for (let k = 0; k < boughs; k++) {
    const a = way + 0.4 + (k / boughs) * TAU + b.between(-0.25, 0.25), out = spread * b.between(0.72, 1.05), up = lerp(h * 0.98, h * 0.7, (k % 3) / 2) - 0.1 * h * b.random(), tip: P3 = [head[0] + Math.sin(a) * out, up, head[2] + Math.cos(a) * out], mid: P3 = [head[0] + Math.sin(a + 0.35) * out * 0.42, lerp(top, up, 0.36), head[2] + Math.cos(a + 0.35) * out * 0.42], line = curve([head, mid, [lerp(mid[0], tip[0], 0.6), lerp(mid[1], tip[1], 0.75), lerp(mid[2], tip[2], 0.6)], tip], 10);
    b.tube(line, (t) => thick * (0.62 - 0.5 * t), 7, look); tips.push(tip);
    for (const [i, turn] of [[4, 0.9], [6, -0.8]] as const) { const p = line[i], c = a + turn, l = spread * b.between(0.3, 0.45), q: P3 = [p[0] + Math.sin(c) * l, p[1] + l * b.between(0.4, 0.9), p[2] + Math.cos(c) * l]; b.tube(curve([p, [lerp(p[0], q[0], 0.5), lerp(p[1], q[1], 0.35), lerp(p[2], q[2], 0.5)], q], 6), (t) => thick * (0.26 - 0.2 * t), 5, look); if (leaves <= 0) b.tube([q, [q[0] + Math.sin(c + 0.8) * l * 0.4, q[1] + l * 0.2, q[2] + Math.cos(c + 0.8) * l * 0.4]], (t) => thick * 0.06 * (1.2 - t), 4, look); else if (i === 4) tips.push(q); }
  }
  if (leaves > 0) foliage(b, [...tips.map((p) => ({ at: [p[0], p[1], p[2]] as P3, r: spread * b.between(0.26, 0.4) * (0.6 + 0.4 * leaves) })), { at: [head[0], h * 0.86, head[2]] as P3, r: spread * 0.45 }], { low, high, leaf, thick: 0.5 * leaves, flower });
  return tips;
}
/** A pair of boots for a tenth of what those of the shoemaker cost: a leg, a foot, a sole. Look at +z. */
export function wellies(b: Builder, color: number, size = 1, apart = 0.1): void {
  for (const s of [-1, 1]) b.at([s * apart * size, 0, b.between(-0.03, 0.03)], s * 0.14 + b.between(-0.15, 0.15), () => {
    const own: Look = { color: tinted(b, color, 0.05), kind: 'plain', wear: 0.35, ghost: true };
    b.lathe([[0.085, 0.05], [0.082, 0.2], [0.1, 0.4], [0.112, 0.42], [0.1, 0.43], [0.09, 0.36], [0, 0.34]], 8, own);
    b.at([0, 0.02, 0.05], 0, () => b.lathe([[0.1, 0], [0.105, 0.05], [0.085, 0.11], [0.04, 0.145], [0, 0.15]], 9, own), 0, 0, [0.86, 1, 1.5]); b.at([0, 0, 0.05], 0, () => b.lathe([[0.105, 0], [0.112, 0.012], [0.105, 0.03]], 9, { ...own, color: 0x3a2c28 }), 0, 0, [0.88, 1, 1.52]);
  }, 0, 0, size);
}

// --- Great roofs --------------------------------------------------------------------------------------------------

/** Round tiles for a roof as large as a field, a third of what `tiles` costs: from y = 0 down along +z. `sag`: how tired the ridge is; `gone`: what part has slid. */
export function pantiles(b: Builder, w: number, run: number, drop: number, color: number, { sag = 0.1, moss = 0.2, gone = 0.01, kick = 0, size = 0.31 }: { sag?: number; moss?: number; gone?: number; /** The eave lifts its nose. */ kick?: number; size?: number } = {}): (x: number, z: number) => number {
  const long = Math.hypot(run, drop), rows = Math.max(2, Math.ceil(long / (size * 1.5))), cols = Math.round(w / size), o = b.random() * 9, green = new THREE.Color(HUE.moss), tone = new THREE.Color();
  const y = (x: number, z: number): number => { const t = z / run; return -drop * (t + kick * t * (1 - t)) - sag * Math.sin(Math.PI * (x / w + 0.5)) * (1 - 0.5 * t) + 0.025 * Math.sin(x * 2.1 + o + t * 3); };
  const board: Look = { color: 0x5f4632, kind: 'wood', wear: 0.2 };
  b.sheet((u, v) => { const x = (u - 0.5) * (w - 0.08), z = (1 - v) * (run - 0.04); return [x, y(x, z) - 0.05, z]; }, Math.max(4, Math.round(w)), 5, 0.06, board);
  // A sheet ends on the back of a tile, never in a gutter: there the light would break along the whole roof.
  const cuts: number[] = [0]; for (let c = 12.5; c < cols - 2; c += 12) cuts.push(c); cuts.push(cols);
  for (let row = 0; row < rows; row++) {
    const hue = Array.from({ length: cols + 1 }, () => tone.setHex(tinted(b, color, 0.16)).lerp(green, b.random() < moss ? b.between(0.15, 0.55) : 0).getHex()), off = Array.from({ length: cols + 1 }, () => (b.random() < gone ? -0.3 : b.between(-0.025, 0.02))), z0 = (row / rows) * run, z1 = ((row + 1) / rows) * run + 0.05, wear = b.between(0.1, 0.2);
    for (let i = 1; i < cuts.length; i++) {
      const from = cuts[i - 1], n = cuts[i] - from, tile = (u: number) => Math.min(cols - 1, Math.floor(from + u * n + 1e-6));
      skin(b, (u, v) => { const c = from + u * n, k = tile(u), f = c - k, x = (c / cols - 0.5) * w, z = (v < 0.5 ? z1 : lerp(z1, z0, (v - 0.5) * 2)) + (off[k] < -0.1 ? 0 : off[k]) * (v < 0.6 ? 1 : 0); return [x, y(x, Math.min(run + 0.05, z)) + 0.075 * Math.sin(Math.PI * Math.min(1, Math.max(0, f))) ** 0.7 + (v < 0.99 ? 0.05 : 0) - (v < 0.1 ? 0.055 : 0), z]; }, Math.round(n * 4), 2, { color, kind: 'terracotta', wear }, (u) => hue[tile(u)]);
    }
  }
  // Rafters show their noses.
  for (let k = 0, n = Math.max(2, Math.round(w / 0.7)); k < n; k++) { const x = ((k + 0.5) / n - 0.5) * (w - 0.2); b.tube([[x, y(x, run * 0.72) - 0.15, run * 0.72], [x, y(x, run) - 0.15, run + 0.02]], 0.05, 5, { color: 0x7a5a3e, kind: 'wood', ghost: true }); }
  return y;
}
/** The tiles that ride on a ridge, from one end to the other. */
export function ridge(b: Builder, w: number, color: number, y: (x: number) => number): void {
  for (let k = 0, n = Math.round(w / 0.4); k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w; b.at([x, y(x) + 0.03, 0], Math.PI / 2 + b.between(-0.06, 0.06), () => skin(b, (u, v) => { const a = lerp(Math.PI + 0.35, -0.35, u); return [Math.cos(a) * (0.21 + 0.02 * v), Math.sin(a) * 0.17 - 0.03 + 0.02 * v, (0.5 - v) * 0.47]; }, 6, 1, { color: tinted(b, color, 0.14), kind: 'terracotta', wear: 0.15 })); }
}
/** A hat of palm on a round wall: stands on y = 0, its eave out of `r`. */
export function thatch(b: Builder, r: number, h: number, alive: boolean, lean = 0.12): void {
  const color = alive ? 0xb98f52 : 0xa8946a, prof = (y: number): number => (r - 0.02) * (1 - Math.max(0, y) / h) ** 0.86 + 0.09, shift = (y: number) => lean * (Math.max(0, y) / h) ** 2;
  b.clay(turnedBy(prof, -0.06, h, r + 0.1, 1.2).uneven(0.05, 0.45, 5, 2), { color, kind: 'straw', wear: 0.25 }, { cell: 0.13, error: 0.016, floor: -0.1, care: 0.5 });
  const tiers = Math.max(3, Math.round(h / 0.55)); for (let i = 0; i < tiers; i++) { const y = (i / tiers) * h * 0.86, q = prof(y), n = Math.max(9, Math.round(q * 17)); for (let k = 0; k < n; k++) { if (!alive && b.random() < 0.3) continue; const a = (k / n) * TAU + b.between(-0.06, 0.06), c = Math.cos(a), s = Math.sin(a), l = b.between(0.42, 0.62), slope = Math.atan2(h, r * 1.1); b.sheet((u, v) => { const x = (u - 0.5) * 0.36 * (1 - v ** 3), p = q - 0.02 + (l * v - 0.12) * Math.cos(slope) + 0.06, yy = y + 0.14 - (l * v - 0.0) * Math.sin(slope) - (i ? 0 : 0.1 * v * v); return [s * p + c * x, yy, c * p - s * x]; }, 1, 2, 0.01, { color: tinted(b, color, 0.17), kind: 'straw', wear: 0.3, ghost: true }); } }
  b.at([shift(h) * 0, h * 0.93, 0], 0, () => { b.lathe([[0.2, -0.16], [0.24, -0.06], [0.13, 0.03], [0.15, 0.1], [0.05, 0.3], [0, 0.34]], 9, { color: 0x8a6438, kind: 'straw', wear: 0.2 }); b.lathe([[0.145, 0.0], [0.165, 0.03], [0.145, 0.06]], 9, { color: 0xa83a2c, kind: 'cloth', ghost: true }); });
}

// --- What a farm has where one does not pick ----------------------------------------------------------------------

/** A net stretched around a trunk, hung on stakes: one waits under it. `fresh`: never used, white as a bandage. `full` 0..1: what it holds. */
export function net(b: Builder, r: number, h: number, { fresh = false, full = 0.6, torn = false, stakes = 6, squash = 1 }: { fresh?: boolean; full?: number; torn?: boolean; stakes?: number; /** How much shallower than wide. */ squash?: number } = {}): void {
  const cord: Look = { color: fresh ? 0xf6efdc : 0xa98a5e, kind: 'cloth', wear: fresh ? 0 : 0.35, ghost: true }, o = b.random(), n = stakes * 4, dip = 0.34 + 0.26 * full;
  const at = (a: number, t: number): P3 => { const c = (a / TAU) * stakes - o, near = Math.abs(c - Math.round(c)) * 2, rim = r * (1 - 0.13 * near * near), q = lerp(0.24, rim, t); return [Math.sin(a) * q, h + 0.12 * (1 - near) * t ** 3 + 0.18 * (1 - t) ** 2 - dip * Math.sin(Math.PI * t ** 0.8) ** 1.2 - 0.1 * near * t, Math.cos(a) * q * squash]; };
  const start = (o / stakes) * TAU, hole = (k: number) => torn && k % 7 < 2;
  for (let k = 0; k < n; k++) if (!hole(k)) b.tube(cuts(0, 1, 6).map((t) => at(start + (k / n) * TAU, t)), 0.011, 3, cord);
  for (const t of [0.0, 0.2, 0.36, 0.52, 0.68, 0.84]) b.tube(cuts(0, 1, n).filter((_, k) => !torn || k < n * 0.8).map((q) => at(start + q * TAU, t)), t ? 0.01 : 0.022, 3, cord);
  b.tube(cuts(0, 1, n).map((q) => at(start + q * TAU, 1)), fresh ? 0.028 : 0.022, 5, fresh ? { ...cord, color: 0xd8543a } : cord);
  for (let k = 0; k < stakes; k++) { const a = start + (k / stakes) * TAU, p = at(a, 1), out = 0.34; b.tube([[p[0] + Math.sin(a) * out * 0.2, -0.1, p[2] + Math.cos(a) * out * 0.2], [p[0] + Math.sin(a) * 0.04, p[1] + 0.24, p[2] + Math.cos(a) * 0.04]], 0.042, 6, { color: fresh ? 0xc69a62 : 0x8a6a4a, kind: 'wood', wear: fresh ? 0.05 : 0.35 }); b.tube([p, [p[0] + Math.sin(a) * out * 1.6, 0, p[2] + Math.cos(a) * out * 1.6]], 0.012, 3, cord); if (fresh) b.at([p[0], p[1], p[2]], 0, () => b.lathe([[0, -0.06], [0.06, -0.03], [0.06, 0.03], [0, 0.06]], 8, { color: 0xd8543a, kind: 'plain', ghost: true })); }
  const tints = [0xc8792e, 0xa85a2c, 0xd9a441, 0x8a5a26, 0xb9683a]; if (!fresh) for (let k = 0; k < Math.round(110 * full * r); k++) { const a = b.random() * TAU, t = 0.2 + 0.55 * (b.random() + b.random()) / 2, [x, y, z] = at(a, t), s = b.between(0.18, 0.32), hue = b.pick(tints); b.blade([x, y + b.between(0.02, 0.12), z], b.random() * 6.3, b.between(-0.1, 0.35), s, s * 0.7, b.between(-0.3, 0.8), hue, mix(hue, 0xe0b050, 0.35), 2); }
}
/** Twelve blades on a mast of irons: it asks the ground for water, and gets it one day in two. Stands on y = 0, its wheel looks at `face`. */
export function windpump(b: Builder, own: Own, h: number, face = 0.3, r = 1.05): void {
  const iron: Look = { color: own.alive ? 0x7f8f88 : 0x9a7a62, kind: 'metal', wear: own.alive ? 0.25 : 0.55, ghost: true }, leg = (k: number, t: number): P3 => { const a = 0.785 + k * 1.571, q = lerp(0.95, 0.12, t); return [Math.sin(a) * q, h * t, Math.cos(a) * q]; };
  for (let k = 0; k < 4; k++) b.tube([leg(k, -0.02), leg(k, 1)], 0.045, 5, iron); const levels = [0.04, 0.26, 0.46, 0.64, 0.8, 0.93]; levels.forEach((t, i) => { for (let k = 0; k < 4; k++) { b.tube([leg(k, t), leg(k + 1, t)], 0.025, 4, iron); if (i + 1 < levels.length) { b.tube([leg(k, t), leg(k + 1, levels[i + 1])], 0.016, 4, iron); b.tube([leg(k + 1, t), leg(k, levels[i + 1])], 0.016, 4, iron); } } });
  b.at([0, h * 0.8, 0], 0.4, () => b.box(0.95, 0.05, 0.95, { color: 0x8a6a4a, kind: 'wood', wear: 0.3 })); b.tube([[0, 0.3, 0], [0, h, 0]], 0.02, 5, iron);
  b.at([0, h + 0.12, 0], face, () => {
    b.at([0, 0, 0], 0, () => b.lathe([[0, -0.3], [0.13, -0.26], [0.15, 0.2], [0.09, 0.42], [0, 0.44]], 10, { ...iron, color: own.dress.door }), Math.PI / 2);
    b.at([0, 0, 0.42], 0, () => { for (const q of [0.4, 0.96]) b.tube(cuts(0, TAU, 24).map((a): P3 => [Math.sin(a) * r * q, Math.cos(a) * r * q, 0]), 0.018, 4, iron, false); for (let k = 0; k < 14; k++) { if (!own.alive && k % 5 === 2) continue; b.at([0, 0, 0], 0, () => { b.tube([[0, 0, 0], [0, r * 0.95, 0]], 0.014, 4, iron); b.sheet((u, v) => { const wide = lerp(0.1, 0.36, v) * (r / 1.05), x = (u - 0.5) * wide; return [x, r * (0.32 + 0.72 * v), 0.55 * x + 0.12 * (u - 0.5) ** 2]; }, 3, 2, 0.012, { ...iron, color: k === 5 ? own.dress.cloth[0] : k % 2 ? 0xa9b4aa : 0x93a29a, wear: own.alive ? 0.3 : 0.6 }); }, 0, (k / 14) * TAU + 0.1); } });
    b.tube([[0, 0, -0.2], [0, 0.03, -r * 1.35]], 0.03, 5, iron); b.at([0, 0, -r * 1.3], 0, () => b.at([0, 0, 0], -Math.PI / 2, () => b.slab([[-0.02, -0.12], [r * 0.55, -0.34], [r * 0.85, -0.3], [r * 0.72, 0], [r * 0.85, 0.3], [r * 0.55, 0.36], [-0.02, 0.12]], 0.02, { color: own.dress.cloth[0], kind: 'metal', wear: own.alive ? 0.25 : 0.6, bevel: 0 })));
  }, 0.03);
}
/** Somebody has dug here for his father, who dug for his: a ring of stones worn by ropes, and over it the wheel. */
export function well(b: Builder, own: Own, r = 0.62): void {
  b.clay(carveRing(r), (_, y) => ({ color: y > 0.68 ? 0xd8c4a0 : own.foot.color === 0x6f6058 ? 0xb9a58a : 0xc0a582, kind: 'stone', wear: 0.25 }), { cell: 0.075, error: 0.008, floor: -0.05 });
  b.at([0, own.alive ? 0.3 : 0.12, 0], 0, () => b.lathe([[r - 0.12, 0], [0, 0.004]], 16, own.alive ? { color: 0x3fb8bd, kind: 'water', ghost: true } : { color: 0xb08a5c, kind: 'sand', ghost: true }));
  for (const s of [-1, 1]) b.tube([[s * (r + 0.02), 0, 0], [s * (r - 0.03), 1.0, 0], [s * (r - 0.12), 1.95, 0]], 0.065, 7, own.wood); b.tube([[-r - 0.12, 1.86, 0], [r + 0.12, 1.92, 0]], 0.06, 7, own.wood);
  b.at([0.02, 1.62, 0], 0, () => { b.tube(cuts(0, TAU, 16).map((a): P3 => [0, Math.sin(a) * 0.17, Math.cos(a) * 0.17]), 0.03, 5, IRON, false); b.tube([[0, -0.17, 0], [0, 0.26, 0]], 0.016, 4, IRON); });
  b.tube([[0.02, 1.6, 0.17], [0.03, own.alive ? 1.05 : 0.82, 0.17]], 0.013, 4, { color: 0xb08a5a, kind: 'cloth', ghost: true }); b.at([0.03, own.alive ? 0.74 : 0.8, 0.17], 0.3, () => { b.lathe([[0.1, 0], [0.14, 0.24], [0.15, 0.25], [0.13, 0.25], [0, 0.2]], 10, { color: 0x9b938a, kind: 'metal', wear: 0.3, ghost: true }); b.tube([[-0.13, 0.24, 0], [0, 0.4, 0], [0.13, 0.24, 0]], 0.01, 4, IRON); });
}
const carveRing = (r: number) => carve(0.05, cylinder(r + 0.16, 0.82, 0.08).uneven(0.035, 0.28, 7, 2), cylinder(r - 0.13, 2, 0.03).at(0, 0.05, 0), box(0.13, 0.2, 0.6, 0.05).at(0.06, 0.76, r));
