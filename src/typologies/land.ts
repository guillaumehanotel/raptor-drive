import * as THREE from 'three';
import { tinted } from '../architecture/clay/masonry';
import { box, carve, cylinder, fuse, outline, prism } from '../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE } from '../quarter/fittings';
import { drum, tyre } from '../quarter/parts-a';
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
