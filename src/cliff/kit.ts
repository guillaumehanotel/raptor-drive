import { chimney, STONE, tinted, worn } from '../architecture/clay/masonry';
import { archway, box, capsule, carve, ellipsoid, fuse, noise, outline, prism, rule, torus, type Shape } from '../architecture/clay/sdf';
import type { Builder, Look, P2, P3 } from '../architecture/mesh';
import { boards, foliage, HUE, timber } from '../quarter/fittings';

/** What only Les Balcons have: seamed copper, struts, rails, yellow rings, the lemon parapet. */
export const TONE = {
  rock: 0xb5533a, plaster: 0xe3c08c, lemon: 0xc9b84e, copper: 0x5a9c86, green: 0x6f9b63, cream: 0xefdfb8, collar: 0xd98a2b, lime: 0xefc9ae, pale: 0xcc7a5c, indigo: 0x46548c, linen: 0xf0e8d8,
  gold: 0xd99a48, hut: 0xe0b054, wet: 0x7d3d30, moss: 0x6f8a3a, water: 0x2f55a4, hand: 0xf0b81e, red: 0xa83a2c, chevron: 0xd9a441, key: 0xb0503a, wood: 0x74452a, dark: 0x543322, iron: 0x3f4658, tomato: 0xd8432b, bean: 0x8fae3e,
} as const;
export const WOOD: Look = { color: TONE.wood, kind: 'wood', wear: 0.14 }, DARK: Look = { color: TONE.dark, kind: 'wood', wear: 0.14 }, ROPE: Look = { color: 0x9a7448, kind: 'straw', ghost: true }, IRON: Look = { color: 0x46362f, kind: 'metal', wear: 0.2, ghost: true };
/** Iron painted in the blue of the company: cramps, straps. */
export const STRAP: Look = { color: 0x3f5488, kind: 'metal', wear: 0.3, ghost: true };

/** A roof of copper sheets laid by hand, that comes down along +z from the wall: standing seams, an edge that is not straight, rafters under it. Its top at the origin. */
export function copper(b: Builder, w: number, run: number, drop: number, { each = 0.62, rafters = Math.max(2, Math.round(w / 1.15) + 1), color = TONE.copper as number, sag = 0.06, corbels = true }: { each?: number; rafters?: number; color?: number; sag?: number; corbels?: boolean } = {}): void {
  if (b.far) { each *= 1.7; rafters = 0; }
  const n = Math.max(2, Math.round(w / each)), one = w / n, seed = b.random() * 30;
  for (let k = 0; k < n; k++) {
    const x0 = -w / 2 + k * one, long = run * b.between(0.97, 1.05), lift = b.between(-0.012, 0.02), look: Look = { color: tinted(b, b.random() < 0.14 ? 0x7fae93 : color, 0.09), kind: 'copper', wear: b.between(0, 0.22) };
    const at = (u: number, v: number): P3 => { const x = x0 + u * one, t = v; return [x, -drop * t - sag * Math.sin(t * Math.PI) + lift - 0.035 * Math.sin(u * Math.PI) + 0.03 * noise(x * 0.8, seed, 1) - (v > 0.94 ? 0.02 : 0), t * long]; };
    b.sheet((u, v) => at(1 - u, v), b.far ? 1 : 3, b.far ? 3 : 7, 0.028, look);
    b.tube(Array.from({ length: b.far ? 3 : 8 }, (_, i) => { const [x, y, z] = at(0, i / (b.far ? 2 : 7)); return [x, y + 0.03, z] as P3; }), b.far ? 0.05 : 0.034, b.far ? 3 : 6, { ...look, ghost: true, color: tinted(b, 0x4b8a76, 0.06) });
  }
  b.tube(Array.from({ length: 4 }, (_, i) => [w / 2, -drop * (i / 3) - sag * Math.sin((i / 3) * Math.PI) + 0.03, (i / 3) * run] as P3), 0.034, 6, { color: 0x4b8a76, kind: 'copper', ghost: true });
  for (let k = 0; k < rafters; k++) {
    const x = -w / 2 + 0.16 + ((w - 0.32) * k) / Math.max(1, rafters - 1), look = { ...WOOD, color: tinted(b, TONE.wood, 0.1), ghost: true };
    timber(b, [x, -0.14, -0.2], [x, -drop * 1.02 - 0.16, run * 1.02], 0.13, 0.16, look);
    if (corbels && k % 2 === 0) timber(b, [x, -drop - 1.0, 0.02], [x, -drop * 0.8 - 0.22, run * 0.72], 0.14, 0.16, look);
  }
  if (corbels) timber(b, [-w / 2 - 0.1, -drop * 0.74 - 0.3, run * 0.72], [w / 2 + 0.1, -drop * 0.74 - 0.3, run * 0.72], 0.16, 0.18, { ...WOOD, ghost: true });
}
/** Posts, a rail one leans on, uprights of any old wood: along points at the level of the feet. */
export function railing(b: Builder, line: P3[], h = 0.92, each = 0.3, { solid = true, look = WOOD }: { solid?: boolean; look?: Look } = {}): void {
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k], c = line[k + 1], long = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, Math.round(long / each)), at = (t: number, up: number): P3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + up, a[2] + (c[2] - a[2]) * t];
    timber(b, at(-0.04 / long, h), at(1 + 0.04 / long, h), 0.11, 0.1, { ...look, ghost: !solid });
    timber(b, at(0, h * 0.18), at(1, h * 0.18), 0.07, 0.07, { ...look, ghost: true });
    for (let i = 0; i <= n; i++) { const post = i === 0 || i === n, t = i / n; if (post && i === n && k + 2 < line.length) continue; timber(b, at(t, post ? -0.12 : h * 0.18), at(t + b.between(-0.02, 0.02) / long, post ? h + 0.12 : h), post ? 0.13 : 0.055, post ? 0.13 : 0.055, { ...look, color: tinted(b, look.color, 0.1), ghost: true }); }
  }
}
/** Planks across a platform `w` by `d`, their top at y = 0, centred, on two joists. */
export function decking(b: Builder, w: number, d: number, { each = 0.24, look = WOOD, joists = 3 }: { each?: number; look?: Look; joists?: number } = {}): void {
  const n = Math.max(2, Math.round(w / each));
  for (let k = 0; k < n; k++) { const x = -w / 2 + ((k + 0.5) * w) / n, long = d + b.between(-0.05, 0.09); timber(b, [x, -0.045 + b.between(-0.012, 0.008), -long / 2], [x, -0.045 + b.between(-0.012, 0.008), long / 2], w / n - 0.02, 0.08, { ...look, color: tinted(b, look.color, 0.12) }); }
  for (let k = 0; k < joists; k++) { const z = -d / 2 + 0.2 + ((d - 0.4) * k) / Math.max(1, joists - 1); timber(b, [-w / 2 - 0.15, -0.19, z], [w / 2 + 0.15, -0.19, z], 0.18, 0.2, { ...DARK, ghost: true }); }
}
/** The yellow ring that Pete's hook takes, at the end of its chain. Hangs from the origin; a beam carries it. */
export function ring(b: Builder, chain = 0.6, r = 0.34): void {
  const links = Math.max(2, Math.round(chain / 0.15));
  for (let k = 0; k < links; k++) b.at([0, -((k + 0.5) * chain) / links, 0], k % 2 ? 0 : Math.PI / 2, () => b.clay(torus(0.06, 0.02).at(0, 0, 0, 0, Math.PI / 2), IRON, { cell: 0.025, error: 0.004, care: 0.3 }), 0, 0, [1, 1.45, 1]);
  b.at([0, -chain - r + 0.03, 0], 0, () => b.clay(torus(r, 0.062).at(0, 0, 0, 0, Math.PI / 2).uneven(0.004, 0.2, 2), { color: TONE.hand, kind: 'metal', wear: 0.04, ghost: true }, { cell: 0.035, error: 0.004, care: 0.5 }));
}
/** A gallows out of a wall: a beam along +z, its strut, the ring at its end. Marked in the list of the hooks. */
export function gibbet(b: Builder, out = 2.6, { chain = 0.6, r = 0.34, tall = 1.5, post = true }: { chain?: number; r?: number; tall?: number; post?: boolean } = {}): void {
  if (post) timber(b, [0, -tall, 0.12], [0, 0.45, 0.12], 0.24, 0.24, DARK);
  timber(b, [0, 0.12, -0.3], [0, 0.16, out], 0.2, 0.24, DARK);
  timber(b, [0, -tall * 0.72, 0.16], [0, 0.02, out * 0.62], 0.15, 0.17, DARK);
  for (const z of [0.12, out - 0.16]) b.at([0, 0.14, z], 0, () => b.box(0.27, 0.3, 0.1, IRON));
  b.at([0, 0.02, out - 0.16], 0, () => ring(b, chain, r));
}
/** One block of the parapet, chipped, along x. */
const lump = (b: Builder, long: number, h: number, thick: number): Shape => worn(b, box(long, h + 0.4, thick, 0.05).at(0, -0.4, 0, b.between(-0.03, 0.03), 0, b.between(-0.03, 0.03)), { bites: 7, deep: 0.1, uneven: 0.012, nicks: 3 });
/** The wall of the corniche, faded lemon and red rock, stone after stone, held by blue iron. `line`: gives the ground of a place `s` m along. */
export function lemonWall(b: Builder, s0: number, s1: number, spot: (s: number) => { at: P3; yaw: number }, { h = 0.86, thick = 0.58, gaps = [] }: { h?: number; thick?: number; /** Where stones are missing: from, to, what is left of its height. */ gaps?: [number, number, number][] } = {}): void {
  let red = 2;
  for (let s = s0; s < s1;) {
    const long = Math.min(s1 - s, b.between(0.85, 1.55)), { at, yaw } = spot(s + long / 2), gap = gaps.find(([a, c]) => s + long / 2 > a && s + long / 2 < c), tall = h * b.between(0.86, 1.16) * (gap?.[2] ?? 1), bare = --red < 0;
    if (bare) red = Math.floor(b.between(3, 7));
    if (tall > 0.12) b.at([at[0], at[1], at[2]], yaw + b.between(-0.02, 0.02), () => {
      const color = tinted(b, bare ? 0xbd5a40 : b.random() < 0.25 ? 0xd3bd5c : TONE.lemon, 0.05), own = lump(b, long - 0.02, tall, thick * b.between(0.94, 1.08));
      // The paint has gone from its edges and where the wheels rub.
      b.clay(own, { color, kind: bare ? 'rock' : 'plaster', wear: bare ? 0 : 0.2 }, { cell: 0.07, error: 0.008, care: 0.6, floor: -0.35, zones: bare ? [] : [{ in: ellipsoid(long * b.between(0.2, 0.34), 0.16, 0.2).at(b.between(-0.3, 0.3), tall * b.between(0.3, 1), thick / 2 * (b.random() < 0.7 ? 1 : -1)).uneven(0.07, 0.16, Math.floor(b.random() * 90), 2), look: { color: 0xb5674a, kind: 'stone', wear: 0.1 } }] });
      // A cramp across the joint, now and then: somebody has put the wall together again.
      if (!gap && b.random() < 0.17) b.at([long / 2, tall - 0.07, 0], 0, () => { b.box(0.17, 0.05, thick + 0.12, STRAP, 0.012); for (const side of [-1, 1]) b.at([0, -0.42, side * (thick / 2 + 0.045)], 0, () => { b.box(0.17, 0.46, 0.05, STRAP, 0.012); for (const y of [0.1, 0.32]) b.at([0, y, side * 0.03], 0, () => b.clay(ellipsoid(0.03, 0.03, 0.02), { ...IRON, fine: true }, { cell: 0.018 })); }); });
    });
    s += long;
  }
}
/** Round fruit: tomatoes on a vine, oranges in a crate. */
export function fruit(b: Builder, at: P3, r: number, color: number): void {
  b.at(at, b.random() * 6, () => { b.lathe([[0, -r * 0.84], [r * 0.42, -r * 0.78], [r * 0.76, -r * 0.54], [r * 0.97, -r * 0.16], [r * 0.98, r * 0.2], [r * 0.8, r * 0.55], [r * 0.46, r * 0.76], [0, r * 0.68]], r > 0.12 ? 18 : 12, { color: tinted(b, color, 0.12), kind: 'plain', wear: -0.08, ghost: true }); for (let k = 0; k < 4; k++) b.blade([0, r * 0.68, 0], k * 1.57, 0.2, r * 0.75, r * 0.34, 0.5, 0x4d7a33, 0x7ba047, 2); });
}
/** The colours of the company, hung from a bar that comes out along +z: two great chevrons on each side, a fringe. `w` wide, `long` m down. */
export function standard(b: Builder, w = 0.9, long = 1.6): void {
  b.tube([[0, 0.02, -0.06], [0, 0.02, w + 0.2]], 0.028, 6, { ...IRON, ghost: true }); b.at([0, 0.02, w + 0.22], 0, () => b.lathe([[0, -0.05], [0.05, 0], [0, 0.05]], 8, { color: TONE.chevron, kind: 'metal', ghost: true }));
  const phase = b.random() * 9, at = (u: number, v: number, off = 0): P3 => [0.05 * Math.sin(v * 4 + phase) * v + 0.02 * Math.sin(u * 8 + phase) * (0.3 + v) + off, -v * long, 0.08 + u * w];
  b.sheet((u, v) => at(u, v), b.far ? 3 : 8, b.far ? 5 : 14, 0.014, { color: TONE.red, kind: 'cloth', wear: 0.12, ghost: true });
  for (const s of [1, -1]) for (const top of [0.16, 0.46]) for (const half of [0, 1]) b.sheet((u, v) => { const x = half ? 0.5 + u * 0.44 : 0.06 + u * 0.44; return at(x, top + 0.27 * (1 - Math.abs(x * 2 - 1)) + v * 0.13, s > 0 ? 0.01 : -0.024); }, b.far ? 1 : 5, 2, 0.002, { color: TONE.chevron, kind: 'cloth', wear: 0.1, ghost: true });
  for (let k = 0, n = b.far ? 5 : 17; k < n; k++) { const [x, y, z] = at((k + 0.5) / n, 1), drop = 0.13 * b.between(0.8, 1.15), half = (w / n) * 0.4; b.sheet((u, v) => [x + 0.004, y - v * drop, z + (u - 0.5) * 2 * half * (1 - 0.3 * v)], 1, 1, 0.012, { color: tinted(b, TONE.chevron, 0.08), kind: 'cloth', ghost: true }); }
}
/** A vine with its tomatoes, that comes down a wall whose face is at z = 0. `line`: where it goes. */
export function tomatoes(b: Builder, line: P3[], { r = 0.42, leaf = 0.2, fruits = 9, size = 0.13 }: { r?: number; leaf?: number; fruits?: number; size?: number } = {}): void {
  const clumps = line.map((p) => ({ at: [p[0] + b.between(-0.12, 0.12), p[1], p[2] + r * 0.35] as P3, r: r * b.between(0.7, 1.15) }));
  foliage(b, clumps, { low: 0x4d7a2c, high: 0x8fb43a, leaf, thick: Math.min(2.2, 1.1 * (0.22 / leaf) ** 2) });
  b.tube(line, (t) => 0.05 * (1 - 0.6 * t), 6, { color: 0x6d5138, kind: 'wood', ghost: true });
  for (let k = 0; k < fruits; k++) { const p = clumps[Math.floor(b.random() * clumps.length)], a = b.between(-1.2, 1.2); fruit(b, [p.at[0] + Math.sin(a) * p.r * 0.95, p.at[1] - b.between(0, 0.8) * p.r, p.at[2] + Math.cos(a) * p.r * 0.85], size * b.between(0.7, 1.15), b.random() < 0.3 ? 0xe58a2e : TONE.tomato); }
}
/** Green that falls from a sill or a deck: long tresses with small flowers. Along x, `w` wide, from the origin. */
export function tresses(b: Builder, w: number, long = 1.2, { flower = 0.14, tints = [0xe9b23a, 0xd8379a, 0xf0cf5a] as readonly number[], thick = 1 }: { flower?: number; tints?: readonly number[]; thick?: number } = {}): void {
  const n = Math.max(2, Math.round((w / 0.34) * thick));
  foliage(b, Array.from({ length: n }, (_, k) => ({ at: [((k + 0.5) / n - 0.5) * w, 0.05, 0.02] as P3, r: b.between(0.2, 0.3) })), { low: 0x55802e, high: 0x9cba42, leaf: 0.13, thick: 1, flower, tints });
  for (let k = 0; k < n * 1.6; k++) {
    const x = b.between(-0.5, 0.5) * w, end = long * b.between(0.35, 1), sway = b.between(-0.12, 0.12);
    for (let d = 0; d < end; d += b.far ? 0.26 : 0.09) { const bloom = b.random() < flower * 0.8, hue = bloom ? b.pick(tints) : 0x6f9636; b.blade([x + sway * d + 0.03 * Math.sin(d * 8 + k), -d, 0.14 - 0.05 * d], b.random() * 6.3, b.between(-0.9, 0.1), (bloom ? 0.11 : 0.15) * (b.far ? 1.8 : 1), 0.09 * (b.far ? 1.8 : 1), 0.7, hue, bloom ? hue : 0xa5c04c, 2); }
  }
}
/** A barrel on its foot. */
export function barrel(b: Builder, r = 0.36, h = 0.9): void {
  const n = 14;
  b.lathe([[r * 0.8, 0], [r * 0.92, h * 0.2], [r, h * 0.5], [r * 0.92, h * 0.8], [r * 0.8, h], [r * 0.72, h], [r * 0.7, h - 0.05], [0, h - 0.05]], n, { color: tinted(b, 0x8a5a34, 0.08), kind: 'wood', wear: 0.18 });
  for (const t of [0.14, 0.36, 0.66, 0.88]) { const own = r * (0.8 + 0.2 * Math.sin(t * Math.PI)) + 0.012; b.at([0, h * t, 0], 0, () => b.lathe([[own - 0.02, -0.03], [own, -0.03], [own, 0.03], [own - 0.02, 0.03]], n, IRON)); }
}
/** A strut from a wall (z = 0) to what it carries, with its iron shoe. */
export function strut(b: Builder, x: number, down: number, out: number, thick = 0.2): void { timber(b, [x, -down, 0.05], [x, -0.12, out], thick, thick * 1.1, DARK); b.at([x, -down, 0.1], 0, () => b.box(thick * 1.7, 0.34, 0.16, IRON)); }
/** Two stacks of the Porch: a pink brick, a flat hat. */
export function stack(b: Builder, h = 1.1, w = 0.5): void { chimney(b, h, w, { color: 0xc77a5e, kind: 'stone', wear: 0.2 }, { color: 0xa85842, kind: 'stone' }); }
/**
 * Steps that go up toward −z from the origin, on a wall of stacked stones that goes down to the ground: `down` m under their
 * foot. High enough, the wall is open: an arch, somebody's store. On the side `side`, a low wall follows them.
 */
export function flight(b: Builder, rise: number, go: number, wide = 1.5, { look = { color: 0xe0bb95, kind: 'stone', wear: 0.12 } as Look, side = 0, down = 1.2, under = down }: { look?: Look; side?: -1 | 0 | 1; down?: number; /** m under the first step, where the arches start: a ledge one walks through. */ under?: number } = {}): void {
  const n = Math.max(2, Math.round(rise / 0.3)), up = rise / n, long = go / n, tilt = rise / go;
  for (let k = 0; k < n; k++) b.at([b.between(-0.03, 0.03), k * up, -(k + 0.5) * long], b.between(-0.02, 0.02), () => b.clay(worn(b, box(wide * b.between(0.98, 1.05), up + 0.35, long + 0.12, 0.05).at(0, -0.35, 0), { bites: 4, deep: 0.06, uneven: 0.014, nicks: 1 }), { ...look, color: tinted(b, look.color, 0.07) }, { cell: 0.085, error: 0.012, care: 0.4, bump: 0.05 }));
  // Rows of rough stones: each row a little out, joints that do not follow each other.
  const half = wide / 2 - 0.02, foot = -down, mass = outline([[0.04, foot - 0.4], [go, foot - 0.4], [go, rise - 0.1], [0.04, -0.1]]), holes: Shape[] = [];
  for (let s = go - 0.55; s > 1.2;) { const w = Math.min(2.6, 1.3 + 0.16 * (s * tilt + down)), h = Math.min((s - w) * tilt + under - 0.75, w * 2.1); if (h < 1.5 || s - w < 0.6) break; holes.push(prism(archway(w, h, s - w / 2, -under), -9, 9).at(0, 0, 0, Math.PI / 2)); s -= w + 0.75; }
  const wall = rule((x, y, z) => {
    const row = Math.floor(y / 0.34 + 0.3 * noise(x * 0.3, 4, z * 0.4)), v = y / 0.34 + 0.3 * noise(x * 0.3, 4, z * 0.4) - row, u = (z + row * 0.37) / (0.62 + 0.1 * Math.sin(row * 2.4)), i = Math.floor(u), own = noise(i * 3.7 + 0.5, row * 2.3 + 0.5, x > 0 ? 1.5 : 8.5), joint = Math.min(v, 1 - v, (u - i) * 1.6, (1 - u + i) * 1.6);
    return Math.max(mass.d(-z, y), Math.abs(x) - half - 0.05 * own + 0.06 * Math.max(0, 1 - joint / 0.16) - 0.05 * Math.min(6, Math.max(0, -z * tilt - y)) * 0.5);
  }, [-half - 0.35, foot - 0.4, -go, half + 0.35, rise, 0.1], 1.5);
  b.clay(holes.length ? carve(0.04, wall, ...holes) : wall, (x, y, z) => { const row = Math.floor(y / 0.34 + 0.3 * noise(x * 0.3, 4, z * 0.4)), i = Math.floor((z + row * 0.37) / (0.62 + 0.1 * Math.sin(row * 2.4))); return STACKED[Math.abs((i * 7 + row * 13) % STACKED.length)]; }, { cell: b.far ? 0.16 : 0.1, error: 0.014, care: 0.4 });
  if (!side) return;
  // One line from the first step to the last, its foot in them; low where one comes in.
  const crest: P2[] = [[-0.15, -0.5], [-0.15, 0.42]]; for (let k = 0; k <= 10; k++) { const s = 0.25 + ((go - 0.25) * k) / 10; crest.push([s, s * tilt + 0.3 + 0.4 * Math.min(1, k / 2)]); } crest.push([go + 0.05, rise + 0.62], [go + 0.05, rise - 0.8]);
  b.at([side * (wide / 2 + 0.08), 0, 0], Math.PI / 2, () => b.clay(prism(outline(crest), -0.17, 0.17, 0.05).uneven(0.03, 0.5, Math.floor(b.random() * 90), 2), { color: tinted(b, 0xe2c4a0, 0.05), kind: 'plaster', wear: 0.2 }, { cell: 0.09, error: 0.011, care: 0.4 }));
}
const STACKED: Look[] = [0xb98568, 0xc9977a, 0xa87058, 0xd0a486, 0xb27a62, 0xc08c70, 0x9c6a56].map((color) => ({ color, kind: 'stone', wear: 0.1 }));
/** Rope from a point to another, that sags. */
export function rope(b: Builder, from: P3, to: P3, sag = 0, r = 0.028, look: Look = ROPE): void { const n = sag ? 12 : 2; b.tube(Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t] as P3; }), r, 6, look); }
export { capsule, carve, ellipsoid, foliage, fuse, HUE, STONE, timber };
/** A cloth over a door, that hangs from y = 0 at the wall toward +z: green and cream, its under side in its own shade. */
export function shade(b: Builder, w: number, { out = 1.15, drop = 0.55, a = TONE.green as number, c = TONE.cream as number, hem = 0.2, band = 0.32 }: { out?: number; drop?: number; a?: number; c?: number; hem?: number; band?: number } = {}): void {
  const n = Math.max(3, Math.round(w / band)) | 1, one = w / n, phase = b.random() * 9;
  const cloth = (x: number, t: number): P3 => { const on = Math.min(1, t), over = Math.max(0, t - 1); return [x, -drop * on - Math.sin(on * Math.PI) * 0.07 - Math.sin((x / w + 0.5) * Math.PI) * 0.06 * on - over, out * on + 0.03 * Math.sin(x * 6 + phase) * Math.min(1, over * 6)]; };
  for (let k = 0; k < n; k++) {
    const x1 = -w / 2 + (k + 1) * one, long = hem * b.between(0.92, 1.08), tone = k % 2 ? c : a;
    b.sheet((u, v) => cloth(x1 - one * u, v < 0.7 ? v / 0.7 : 1 + ((v - 0.7) / 0.3) * long * (0.7 + 0.3 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)))), b.far ? 2 : 4, b.far ? 4 : 9, 0.016, { color: tinted(b, tone, 0.05), kind: 'cloth', wear: 0.14, ghost: true }, { color: k % 2 ? 0xcbb285 : 0x46683f, kind: 'cloth', ghost: true });
  }
  timber(b, [-w / 2 - 0.12, 0.02, 0.06], [w / 2 + 0.12, 0.02, 0.06], 0.13, 0.13, { ...WOOD, ghost: true }); timber(b, [-w / 2 - 0.1, -drop - 0.09, out - 0.06], [w / 2 + 0.1, -drop - 0.09, out - 0.06], 0.075, 0.075, { ...WOOD, ghost: true });
  for (const s of [-1, 1]) timber(b, [s * (w / 2 - 0.1), -drop - 0.7, 0.04], [s * (w / 2 - 0.1), -drop - 0.12, out - 0.08], 0.09, 0.11, { ...WOOD, ghost: true });
}
/** A door with two faces, on its hinges: open or not, it is a hand thick. In a recess whose back is at z = 0. */
export function leafDoor(b: Builder, w: number, h: number, color: number, ajar = 0, { arch = w / 2, frame = TONE.wood as number }: { arch?: number; frame?: number } = {}): void {
  const rim: P3[] = [[-w / 2 - 0.05, 0, 0.05], [-w / 2 - 0.05, h - arch, 0.05]];
  for (let k = 1; k < 12; k++) { const a = Math.PI - (k / 12) * Math.PI; rim.push([Math.cos(a) * (w / 2 + 0.05), h - arch + Math.sin(a) * (arch + 0.05), 0.05]); }
  rim.push([w / 2 + 0.05, h - arch, 0.05], [w / 2 + 0.05, 0, 0.05]); b.tube(rim, 0.06, 6, { color: frame, kind: 'wood', wear: 0.1, ghost: true });
  b.at([-w / 2, 0, 0.06], -ajar, () => b.at([w / 2, 0, 0], 0, () => {
    const look: Look = { color, kind: 'wood', wear: 0.2 };
    boards(b, w, h, look, { arch }); b.at([0, 0, 0], Math.PI, () => boards(b, w, h, { ...look, color: tinted(b, color, 0.06), ghost: true }, { arch }));
    for (const s of [0, Math.PI]) b.at([0, 0, 0], s, () => b.at([(s ? -1 : 1) * w * 0.33, h * 0.46, 0.07], 0, () => b.lathe([[0.02, 0], [0.018, 0.03], [0.036, 0.045], [0.034, 0.07], [0, 0.08]], 9, { color: 0xc99a3c, kind: 'metal', ghost: true }), Math.PI / 2));
  }));
}
