import * as THREE from 'three';
import { tinted, worn } from '../architecture/clay/masonry';
import { both, box, capsule, carve, cylinder, ellipsoid, fuse, lathe, leaf, outline, prism, type Flat } from '../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { boards, HUE, timber } from './fittings';

/** What the baths, the market, the hotel and the notary share: things of water, of roots and of trade. */
const TAU = Math.PI * 2, H = HUE;
const WOOD: Look = { color: H.wood, kind: 'wood', wear: 0.12, ghost: true }, IRON: Look = { color: H.iron, kind: 'metal', wear: 0.18, ghost: true };
export const WATER: Look = { color: 0x3fb8bd, kind: 'water', ghost: true };
const mixed = (a: number, c: number, t: number): number => new THREE.Color(a).lerp(new THREE.Color(c), t).getHex();

// --- Water --------------------------------------------------------------------------------------------------------

/** Still or running, flat: a ring or a piece of one about the origin. `from`, `to`: rad, 0 = +z, turning toward +x. */
export function pool(b: Builder, r0: number, r1: number, from = 0, to = TAU, look: Look = WATER): void {
  b.sheet((u, v) => { const a = from + (to - from) * u, r = r0 + (r1 - r0) * (1 - v); return [Math.sin(a) * r, 0, Math.cos(a) * r]; }, Math.max(4, Math.round((to - from) * 7)), 1, 0.02, look);
}
/** Falls from the origin: a cord of several strands that opens as it goes down, white where it breaks. */
export function fall(b: Builder, h: number, r = 0.12, strands = 6, push = 0): void {
  for (let k = 0; k < strands; k++) {
    const a = (k / strands) * TAU + b.random(), own = r * b.between(0.35, 0.95), long = h * b.between(0.9, 1), wide = r * b.between(0.35, 0.62);
    b.tube(Array.from({ length: 7 }, (_, n) => { const t = n / 6, out = own * (0.55 + 0.75 * t); return [Math.sin(a) * out, -long * t ** 1.4, Math.cos(a) * out + push * Math.sqrt(t)] as P3; }), (t) => wide * (0.7 + 0.45 * t), 6, { color: k % 3 ? 0x9fe0e0 : 0xf2fbf7, kind: 'plain', wear: -0.3, ghost: true }, false);
  }
  b.at([0, -h, push], 0, () => { for (let k = 0; k < 9; k++) { const a = k * 2.4, d = r * b.between(0.8, 2.6), s = r * b.between(0.18, 0.5); b.at([Math.sin(a) * d, 0, Math.cos(a) * d], 0, () => b.lathe([[s * 1.2, 0], [s, s * 0.5], [0, s * 0.8]], 7, { color: 0xe6f6f2, kind: 'plain', ghost: true, fine: true })); } });
}
/** A thick thread of water from high up: glassy cords that twist, thin out and break into beads, foam where it lands. */
export function cascade(b: Builder, h: number, r = 0.18, cords = 13): void {
  for (let k = 0; k < cords; k++) {
    const a = k * 2.399, own = r * Math.sqrt((k + 0.5) / cords), from = b.between(0, 0.08), to = k < 4 ? 1 : b.between(0.45, 1), wide = r * b.between(0.1, 0.24), turn = b.between(-0.7, 0.7), white = k % 3 === 0;
    b.tube(Array.from({ length: 12 }, (_, n) => { const t = from + ((to - from) * n) / 11, out = own * (1 - 0.35 * Math.sin(Math.min(1, t * 1.6) * Math.PI) + 0.7 * t * t), w = a + turn * t + 0.25 * Math.sin(t * 9 + k); return [Math.sin(w) * out, -h * t, Math.cos(w) * out] as P3; }), (t) => wide * (0.55 + 0.45 * Math.sin(t * 14 + k)) * (1 - 0.55 * t * t) + 0.004, 6, { color: white ? 0xf4fffb : 0x8fe3e2, kind: white ? 'plain' : 'water', wear: -0.3, ghost: true }, false);
    if (to < 1) for (let n = 1; n < 6; n++) { const t = to + n * 0.07; if (t > 0.97) break; const w = a + turn * t, out = own * (1 + 0.7 * t * t); b.at([Math.sin(w) * out, -h * t, Math.cos(w) * out], 0, () => b.lathe([[0, -0.07], [wide * 0.6, -0.03], [wide * 0.5, 0.03], [0, 0.09]], 6, { color: 0xd9f7f3, kind: 'plain', wear: -0.3, ghost: true, fine: true })); }
  }
  // Rings that go away, and foam.
  b.at([0, -h + 0.012, 0], 0, () => {
    for (const [q, w] of [[1.7, 0.05], [2.9, 0.035], [4.4, 0.022]]) b.sheet((u, v) => { const a = u * TAU, own = r * q * (1 + 0.012 * Math.sin(a * 3 + q)) + w * (0.5 - v); return [Math.sin(a) * own, 0, Math.cos(a) * own]; }, 44, 1, 0.006, { color: 0x8fdcd6, kind: 'plain', wear: -0.3, ghost: true, fine: true });
    for (let k = 0; k < 16; k++) { const a = k * 2.399, d = r * (0.5 + 1.1 * Math.sqrt(k / 16)), s = r * b.between(0.2, 0.5); b.at([Math.sin(a) * d, 0, Math.cos(a) * d], 0, () => b.lathe([[s, 0], [s * 0.8, s * 0.16], [0, s * 0.24]], 7, { color: 0xf2fffb, kind: 'plain', wear: -0.3, ghost: true, fine: true })); }
  });
}
/** What a wet foot of five roots leaves on a stone, its toes toward +z. */
export function footprint(b: Builder, color: number = 0x6d4c42): void {
  for (const a of [-0.75, -0.36, 0, 0.36, 0.75]) b.at([0, 0, 0], a, () => b.at([0, 0, 0], 0, () => b.slab([[-0.013, -0.03], [0.013, -0.03], [0.017, 0.07], [0, 0.125 - Math.abs(a) * 0.03], [-0.017, 0.07]].map(([x, y]) => [x, -y] as P2), 0.003, { color, kind: 'plain', bevel: 0, front: true, ghost: true, fine: true }), -Math.PI / 2));
}
/** A great leaf of beaten copper from the origin along +z: ribs, a rolled edge, rust along the middle. */
export function copperLeaf(b: Builder, long: number, wide: number, { lift = 0.3, droop = 0.5, cup = 0.16, color = H.copper as number, under = H.oxide as number }: { lift?: number; droop?: number; cup?: number; color?: number; under?: number } = {}): void {
  const half = (v: number) => wide * 0.5 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v) ** 0.85) ** 0.75 + 0.02, line = (v: number): P2 => [v * long, lift * Math.sin(v * 2.2) * long - droop * v * v * long * 0.8];
  const at = (u: number, v: number, off = 0): P3 => { const s = u * 2 - 1, [z, y] = line(v), w = half(v); return [-s * w, y + cup * s * s * w * 2 + 0.012 * Math.cos(s * 14) + off, z]; };
  b.sheet((u, v) => at(u, v), 12, 10, 0.02, { color: tinted(b, color, 0.06), kind: 'copper', wear: 0.25, ghost: true }, { color: under, kind: 'copper' });
  b.tube(Array.from({ length: 11 }, (_, k) => at(0.5, k / 10, 0.01)), (t) => 0.05 * (1 - 0.7 * t), 6, { color: H.oxide, kind: 'copper', ghost: true });
}

// --- Things people leave ------------------------------------------------------------------------------------------

/** One boot, its toe toward +z. */
export function boot(b: Builder, kind = 0, color: number = 0x6a4128): void {
  const [tall, r] = [[0.24, 0.055], [0.15, 0.062], [0.34, 0.05]][kind % 3], s = 0.13;
  b.clay(carve(0.008, fuse(0.03, capsule([0, 0.05, 0], [0.004, tall, -0.012], r, r * 1.12), ellipsoid(0.06, 0.05, 0.1).at(0, 0.045, s * 0.5), box(0.115, 0.03, 0.24, 0.012).at(0, 0, s * 0.35)), cylinder(r * 0.82, 0.3).at(0, tall - 0.02, -0.012)), (_, y) => ({ color: y < 0.028 ? 0x3a251a : y > tall - 0.01 ? mixed(color, 0xe8c79a, 0.3) : color, kind: 'plain', wear: 0.2, ghost: true }), { cell: 0.03, error: 0.008, care: 0.2, floor: 0 });
}
export function boots(b: Builder, kind = 0, color = 0x6a4128, apart = 0.075): void { const name = `boot${kind}${color}`; for (const s of [-1, 1]) b.at([s * apart, 0, 0], s * 0.12 + b.between(-0.15, 0.15), () => b.stamp(name, (o) => boot(o, kind, color))); }
/** A sock for a foot of five roots, hung by its top at the origin. */
export function rootSock(b: Builder, color: number, stripe: number, s = 1): void {
  const spread = [-0.5, -0.24, 0, 0.24, 0.5];
  b.clay(fuse(0.025, prism(outline([[-0.055, 0], [0.055, 0], [0.065, -0.17], [-0.065, -0.17]]), -0.016, 0.016, 0.012), ...spread.map((a, k) => capsule([a * 0.09, -0.17, 0], [Math.sin(a) * 0.15, -0.17 - Math.cos(a) * (0.12 + 0.03 * (k % 2)), 0.012 * (k % 2)], 0.02, 0.011))), (_, y) => ({ color: y > -0.045 || y < -0.27 ? stripe : color, kind: 'cloth', ghost: true }), { cell: 0.016, error: 0.003, care: 0.3 });
  void s;
}
/** Washing between two points: what each thing is, in order. Shirts, cloths, socks with five toes. */
export function washing(b: Builder, from: P3, to: P3, list: readonly ('shirt' | 'cloth' | 'sock' | 'none')[], sag = 0.22, colors: readonly number[] = [H.linen, 0xb9583f, 0x7d94a8, 0xd9b36a, 0xe6d6bd]): void {
  const at = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t], yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  b.tube(Array.from({ length: 13 }, (_, k) => at(k / 12)), 0.009, 4, { color: 0x8a6a48, kind: 'straw', ghost: true });
  list.forEach((what, k) => { if (what === 'none') return; const t = (k + 0.7) / (list.length + 0.4), c = colors[(k * 2 + 1) % colors.length], lean = b.between(-0.14, 0.14); b.at(at(t), yaw, () => {
    if (what === 'sock') { for (const s of [-0.08, 0.08]) b.at([s, 0, 0], 0, () => rootSock(b, c, k % 2 ? 0xa83a2c : 0xefd9ae), 0, lean * 0.5 + s * 0.4); }
    else if (what === 'cloth') { const w = b.between(0.36, 0.5), h = b.between(0.4, 0.62), p = b.random() * 9; b.sheet((u, v) => [(u - 0.5) * w * (1 - 0.06 * v), 0.02 - v * h - 0.03 * Math.sin(u * Math.PI) * (1 - v), 0.05 * Math.sin(u * 7 + p) * v + lean * v * 0.4], 7, 6, 0.012, { color: c, kind: 'cloth', ghost: true }, undefined, (_, v) => (v > 0.8 && v < 0.92 ? H.red : c)); }
    else { const w = 0.3, p = b.random() * 9, ring: P2[] = [[-w / 2, -0.46], [w / 2, -0.44], [w / 2, -0.17], [w / 2 + 0.13, -0.24], [w / 2 + 0.18, -0.12], [w / 2 - 0.02, 0.0], [0.06, 0.02], [0, -0.03], [-0.06, 0.02], [-w / 2 + 0.02, 0.0], [-w / 2 - 0.18, -0.12], [-w / 2 - 0.13, -0.24], [-w / 2, -0.17]]; b.at([0, 0, 0.01], 0, () => b.slab(ring, 0.03, { color: c, kind: 'cloth', soft: true, bevel: 0.012, ghost: true }), lean, 0.04 * Math.sin(p)); }
    for (const s of what === 'sock' ? [-0.08, 0.08] : [-0.13, 0.13]) b.at([s, 0.02, 0.012], 0, () => b.box(0.018, 0.05, 0.02, { color: 0xb98548, kind: 'wood', bevel: 0.004, ghost: true, fine: true }));
  }); });
}
/** A stool of three legs. */
export function stool(b: Builder, h = 0.4, r = 0.17, color: number = H.wood): void {
  b.at([0, h - 0.05, 0], 0, () => b.lathe([[r * 0.9, 0], [r, 0.015], [r, 0.04], [r * 0.86, 0.052], [0, 0.046]], 14, { color: tinted(b, color), kind: 'wood', wear: 0.15 }));
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.4; b.tube([[Math.sin(a) * r * 1.05, 0, Math.cos(a) * r * 1.05], [Math.sin(a) * r * 0.55, h - 0.04, Math.cos(a) * r * 0.55]], 0.024, 6, { ...WOOD, color }); }
}
/** A big jar for water, the fan of the town painted on its belly. */
export function jar(b: Builder, h = 0.9, color: number = 0x3b4a9a, { fan = true, lid = false }: { fan?: boolean; lid?: boolean } = {}): void {
  const r = h * 0.4, seed = Math.floor(b.random() * 99);
  const own: P2[] = [[0, 0], [r * 0.6, 0], [r * 0.82, h * 0.16], [r, h * 0.42], [r * 0.98, h * 0.6], [r * 0.78, h * 0.78], [r * 0.6, h * 0.86], [r * 0.6, h * 0.91], [r * 0.7, h * 0.95], [r * 0.68, h], [0, h]];
  b.clay(carve(0.02, lathe(outline(own)).uneven(0.008, 0.3, seed), cylinder(r * 0.42, h).at(0, h * 0.84, 0)), { color, kind: 'terracotta', wear: 0.12 }, { cell: Math.min(0.042, h * 0.06), error: 0.006, care: 0.4, floor: 0, zones: [
    ...(fan ? [{ in: prism(both(...[-2, -1, 0, 1, 2].map((k) => { const a = k * 0.6, long = 1.02 - 0.07 * Math.abs(k), at = (d: number): P2 => [Math.sin(a) * d * r, h * 0.27 + Math.cos(a) * d * r]; return leaf(at(0.32), at(long), 0.27 * r); })), 0, r * 2), look: { color: H.ivory, kind: 'terracotta', wear: 0.1 } as Look }] : []),
    { in: box(h * 3, h * 0.13, h * 3), look: { color: 0xb5663f, kind: 'terracotta', wear: 0.12 } }] });
  if (lid) b.at([0, h, 0], 0, () => b.lathe([[r * 0.74, 0], [r * 0.72, 0.03], [r * 0.2, 0.08], [r * 0.12, 0.1], [r * 0.16, 0.14], [0, 0.16]], 14, { color, kind: 'terracotta', wear: 0.1, ghost: true }));
}
/** A cone of earth, poured there an hour ago, on a cloth or in a tray. */
export function mound(b: Builder, r: number, h: number, color: number): void {
  b.clay(lathe({ box: [-r, 0, r, h], d: (x, y) => Math.max((x - r * (1 - (y / h) ** 0.8)) * 0.7, -y) }).uneven(r * 0.07, r * 0.35, Math.floor(b.random() * 99), 2), { color, kind: 'sand', ghost: true }, { cell: r / 5, error: 0.006, care: 0.4, floor: 0 });
}
/** Steps, a floor, a shelf: thick planks along x, laid across, not one like the next. Their tops at y = 0. */
export function planks(b: Builder, w: number, d: number, color: number = H.wood, each = 0.2, thick = 0.05): void {
  const count = Math.max(1, Math.round(d / each));
  for (let k = 0; k < count; k++) b.at([b.between(-0.02, 0.02), -thick, ((k + 0.5) / count - 0.5) * d], b.between(-0.006, 0.006), () => b.box(w + b.between(-0.05, 0.05), thick, d / count - 0.012, { color: tinted(b, color, 0.12), kind: 'wood', wear: 0.2, bevel: 0.012, soft: true, ghost: k % 4 !== 0 }));
}
/** A turned post from y = 0 to `h`, fatter in its middle, on a stone. */
export function post(b: Builder, h: number, r = 0.07, look: Look = { color: H.wood, kind: 'wood', wear: 0.12 }, base = true): void {
  if (base) b.clay(worn(b, box(r * 3.4, 0.22, r * 3.4, 0.03), { bites: 3 }), { color: tinted(b, 0xd9bf92), kind: 'stone', wear: 0.05 }, { cell: 0.05, error: 0.006, care: 0.3 });
  b.lathe([[r, 0.18], [r * 1.06, h * 0.3], [r, h * 0.62], [r * 0.84, h]], 9, { ...look, color: tinted(b, look.color, 0.09) });
}
/** The stones of an arch cut in a round wall of radius `r` about the origin, its middle toward +z. */
export function roundArch(b: Builder, r: number, w: number, spring: number, { rise = w / 2, tall = 0.26, deep = 0.3, out = 0.04, count = 11, look = { color: 0xd4b377, kind: 'stone' } as Look, key, jambs = 0 }: { rise?: number; tall?: number; deep?: number; out?: number; count?: number; look?: Look; key?: Look; jambs?: number } = {}): void {
  const set = (x: number, y: number, roll: number, wide: number, high: number, own: Look, more = 0) => { const turn = Math.asin(Math.max(-1, Math.min(1, x / r))); b.at([Math.sin(turn) * (r + out - deep / 2), y, Math.cos(turn) * (r + out - deep / 2)], turn, () => b.clay(worn(b, prism(outline([[-wide * 0.46, -high / 2], [wide * 0.46, -high / 2], [wide * 0.5, high / 2], [-wide * 0.5, high / 2]]), -deep / 2, deep / 2 + more, 0.03), { bites: 4, deep: 0.03 }), { ...own, color: tinted(b, own.color) }, { cell: 0.048, error: 0.005, care: 0.35, bump: 0.05 }), 0, roll); };
  for (let k = 0; k < count; k++) {
    const a = ((k + 0.5) / count) * Math.PI, middle = k === (count - 1) / 2 && key, high = tall * (middle ? 1.35 : b.between(0.94, 1.08)), step = (Math.PI / count) * (w / 2 + rise + tall) / 2 * 1.04;
    set(-Math.cos(a) * (w / 2 + high / 2 - 0.02), spring + Math.sin(a) * (rise + high / 2 - 0.02), Math.atan2(Math.cos(a) * rise, Math.sin(a) * w / 2) , step, high, middle ? key : look, middle ? 0.05 : 0);
  }
  if (jambs) for (const s of [-1, 1]) { let y = spring; while (y > spring - jambs + 0.08) { const h = Math.min(b.between(0.26, 0.4), y - spring + jambs); set(s * (w / 2 + tall / 2 - 0.02), y - h / 2, 0, tall * b.between(0.9, 1.15), h - 0.012, look); y -= h; } }
}
/** A line of flat drawing: strokes of even width, as `Flat`. */
export const strokes = (lines: P2[][], half: number): Flat => { const xs = lines.flat().map((p) => p[0]), ys = lines.flat().map((p) => p[1]); return { box: [Math.min(...xs) - half, Math.min(...ys) - half, Math.max(...xs) + half, Math.max(...ys) + half], d(x, y) { let e = Infinity; for (const line of lines) for (let k = 0; k + 1 < line.length; k++) { const [ax, ay] = line[k], ex = line[k + 1][0] - ax, ey = line[k + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); e = Math.min(e, Math.hypot(x - ax - ex * t, y - ay - ey * t)); } return e - half; } }; };
/** Warm damp air: a few soft rolls that rise and lean. */
export function steam(b: Builder, h = 1.2, r = 0.3, color = 0xf4efe6): void {
  const parts = Array.from({ length: 6 }, (_, k) => { const t = k / 5, own = r * (0.45 + 0.75 * t) * (1 - 0.35 * t * t); return ellipsoid(own, own * 0.8, own * 0.9).at(0.34 * h * t * t + 0.35 * r * Math.sin(k * 2.3), h * t, 0.3 * r * Math.cos(k * 1.7)); });
  b.clay(fuse(r * 0.5, ...parts).uneven(r * 0.16, r * 0.6, Math.floor(b.random() * 99), 2), { color, kind: 'plain', wear: -0.3, ghost: true }, { cell: r * 0.2, error: r * 0.03, care: 0.5 });
}
// --- A market -----------------------------------------------------------------------------------------------------

/** Cloth of several pieces stretched between four ropes: front left, front right, back right, back left. */
export function patched(b: Builder, corners: [P3, P3, P3, P3], tints: readonly number[], sag = 0.5, { patches = 3, ropes = 0.35 }: { patches?: number; ropes?: number } = {}): void {
  const [a, c, d, e] = corners.map((p) => new THREE.Vector3(...p)), n = tints.length, phase = b.random() * 9;
  const at = (u: number, v: number, off = 0): P3 => {
    // Its edges are drawn in between the corners, its belly hangs and ripples toward them.
    const hold = 0.075, s = u + (0.5 - u) * 4 * hold * v * (1 - v) * 2, t = v + (0.5 - v) * 4 * hold * u * (1 - u) * 2, p = a.clone().lerp(c, s).lerp(e.clone().lerp(d, s), t);
    return [p.x, p.y + off - sag * 16 * s * (1 - s) * t * (1 - t) * 0.7 - 0.05 * Math.sin(u * 13 + phase) * Math.sin(v * Math.PI) * (0.4 + 0.6 * Math.abs(v - 0.5)), p.z];
  };
  const lines = Array.from({ length: n + 1 }, (_, k) => (k === 0 || k === n ? k / n : k / n + b.between(-0.03, 0.03)));
  for (let k = 0; k < n; k++) { const tone = tinted(b, tints[k], 0.05), look: Look = { color: tone, kind: 'cloth', wear: 0.18, ghost: true }; b.sheet((u, v) => at(lines[k] + (lines[k + 1] - lines[k]) * u, v), 3, 12, 0.016, look, { ...look, color: mixed(tone, 0xffffff, 0.06) }); }
  for (let k = 1; k < n; k++) b.tube(Array.from({ length: 11 }, (_, i) => at(lines[k], i / 10, 0.004)), 0.013, 4, { color: mixed(tints[k], 0x3a2418, 0.35), kind: 'cloth', ghost: true, fine: true });
  for (let k = 0; k < patches; k++) { const u0 = b.between(0.12, 0.7), v0 = b.between(0.12, 0.7), w = b.between(0.1, 0.17), h = b.between(0.1, 0.2), lean = b.between(-0.03, 0.03); for (const up of [1, -1]) b.sheet((u, v) => at(u0 + (up > 0 ? u : 1 - u) * w + lean * v, v0 + v * h, up > 0 ? 0.012 : -0.024), 3, 3, 0.004, { color: tinted(b, b.pick([0xb8604a, 0xd9b36a, 0x7d94a8, 0xe6d6bd, 0x8f9a5a]), 0.05), kind: 'cloth', ghost: true, fine: true }); }
  // A rope sewn in the hem; an eye and a knot at each corner.
  for (const side of [(t: number) => at(t, 0), (t: number) => at(1, t), (t: number) => at(1 - t, 1), (t: number) => at(0, 1 - t)]) b.tube(Array.from({ length: 10 }, (_, k) => side(k / 9)), 0.017, 5, { color: 0xb08a58, kind: 'straw', ghost: true });
  const middle = a.clone().add(c).add(d).add(e).multiplyScalar(0.25);
  for (const corner of [a, c, d, e]) { const away = corner.clone().sub(middle).setY(0).normalize().multiplyScalar(ropes); b.tube([[corner.x, corner.y, corner.z], [corner.x + away.x, corner.y + ropes * 0.18, corner.z + away.z]], 0.014, 5, { color: 0xb08a58, kind: 'straw', ghost: true }); }
}
const zig = (t: number): number => { const k = (((t % 1) + 1) % 1); return Math.abs(k * 2 - 1) * 2 - 1; };
/** Hung from y = 0, seen from both sides: bands, and the broken line of the old water round. */
export function rug(b: Builder, w: number, h: number, bands: readonly number[], mark: number = H.chevron, { teeth = 4, folds = 0.05, fringe = true }: { teeth?: number; folds?: number; fringe?: boolean } = {}): void {
  const n = bands.length, phase = b.random() * 9, at = (u: number, y: number, off = 0): P3 => [(u - 0.5) * w, y - 0.03 * Math.sin(u * Math.PI) * (1 + y / h), folds * Math.sin(u * 8 + phase) * (0.35 - y / h) + 0.02 * Math.sin(y * 5 + phase) + off];
  for (let k = 0; k < n; k++) b.sheet((u, v) => at(u, -((k + 1 - v) / n) * h), Math.max(9, Math.round(w * 5)), 2, 0.018, { color: tinted(b, bands[k], 0.04), kind: 'cloth', wear: 0.12, ghost: true });
  for (const [row, tall] of [[0.3, 0.1], [0.62, 0.1]]) for (const s of [1, -1]) b.sheet((u, v) => { const q = s > 0 ? u : 1 - u; return at(0.04 + q * 0.92, -row * h + zig(q * teeth) * h * 0.075 + (0.5 - v) * tall * h, s > 0 ? 0.02 : -0.036); }, teeth * 4, 1, 0.004, { color: mark, kind: 'cloth', ghost: true, fine: s < 0 });
  if (fringe) for (let k = 0; k < Math.round(w / 0.07); k++) { const u = (k + 0.5) / Math.round(w / 0.07), p = at(u, -h); b.tube([p, [p[0] + b.between(-0.02, 0.02), p[1] - 0.09, p[2] + b.between(-0.01, 0.01)]], 0.011, 4, { color: 0xe6d6bd, kind: 'straw', ghost: true, fine: true }, false); }
}
/** Shade for one, its hem at y = 0 or so: gores of two cloths over eight ribs, a fringe. `pole`: m, down to the hand. */
export function parasol(b: Builder, r = 0.8, a: number = H.red, c: number = H.ivory, pole = 1.2, up = 0): void {
  const n = 8, rise = r * 0.42, at = (t: number, v: number): P3 => { const x = r * v * (1 - 0.06 * Math.sin((t * n % 1) * Math.PI) * v); return [Math.sin(t * TAU) * x, rise * (1 - v ** 1.7) - 0.05 * Math.sin((t * n % 1) * Math.PI) * v * v, Math.cos(t * TAU) * x]; };
  for (let k = 0; k < n; k++) {
    b.sheet((u, v) => at((k + u * 0.9995) / n, 1 - v * 0.98), 3, 6, 0.014, { color: tinted(b, k % 2 ? c : a, 0.05), kind: 'cloth', wear: 0.15, ghost: true });
    b.sheet((u, v) => { const p = at((k + u * 0.9995) / n, 1), hang = 0.13 * (1 - v) * (0.65 + 0.35 * Math.sin(u * Math.PI)); return [p[0] * (1 + 0.02 * (1 - v)), p[1] - hang, p[2] * (1 + 0.02 * (1 - v))]; }, 4, 1, 0.012, { color: tinted(b, k % 2 ? a : c, 0.05), kind: 'cloth', ghost: true });
    b.tube([[0, rise * 0.55, 0], ...[0.5, 0.95].map((v) => { const p = at(k / n, v); return [p[0], p[1] - 0.03, p[2]] as P3; })], 0.011, 4, { ...WOOD, fine: true });
  }
  b.tube([[0, rise + 0.08 + up, 0], [0, -pole, 0]], 0.022, 7, WOOD);
  b.at([0, rise, 0], 0, () => b.lathe([[0.05, 0], [0.045, 0.05], [0.02, 0.09], [0, 0.1]], 8, { color: H.brass, kind: 'metal', ghost: true }));
}
/** An open box of thin boards, full to the brim of `fill`. */
export function bin(b: Builder, w = 0.62, d = 0.44, h = 0.3, fill: () => void = () => {}, color: number = 0xa5733f): void {
  const board = (at: P3, yaw: number, long: number, high: number): void => b.at(at, yaw, () => b.slab([[-long / 2, 0], [long / 2, 0], [long / 2, high], [-long / 2, high]], 0.026, { color: tinted(b, color, 0.12), kind: 'wood', wear: 0.12, bevel: 0.007, ghost: true }));
  for (const y of [0.02, 0.53]) for (const s of [-1, 1]) { board([0, y * h, s * d / 2 - 0.013], b.between(-0.01, 0.01), w, h * 0.45); board([s * w / 2 - 0.013, y * h, 0], Math.PI / 2, d - 0.03, h * 0.45); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * (w / 2 - 0.035), h / 2 - 0.01, z * (d / 2 - 0.035)], 0, () => b.box(0.04, h + 0.02, 0.04, { color, kind: 'wood', bevel: 0, ghost: true }));
  b.at([0, h * 0.3, 0], 0, () => b.box(w - 0.05, h * 0.58, d - 0.05, { color: H.dark, kind: 'wood', bevel: 0 }));
  b.at([0, h * 0.62, 0], 0, fill);
}
/** Round fruit in one layer over a hump, in a rectangle. */
export function pile(b: Builder, w: number, d: number, r: number, colors: readonly number[], hump = 0.1): void {
  const nx = Math.max(1, Math.round((w - r) / (r * 1.86))), nz = Math.max(1, Math.round((d - r) / (r * 1.86)));
  b.at([0, -0.02, 0], 0, () => b.box(w * 0.96, 0.03 + hump * 0.4, d * 0.96, { color: 0x4a3024, kind: 'plain', bevel: 0.01, ghost: true }));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const u = (i + 0.5) / nx - 0.5, v = (j + 0.5) / nz - 0.5, own = r * b.between(0.88, 1.1), y = hump * (1 - 4 * u * u) * (1 - 3 * v * v) + b.between(-0.1, 0.25) * r;
    b.at([u * (w - r) + b.between(-0.25, 0.25) * r, y, v * (d - r) + b.between(-0.25, 0.25) * r], b.random() * 6, () => { b.lathe([[0, 0], [own * 0.8, own * 0.35], [own, own * 0.95], [own * 0.68, own * 1.6], [own * 0.12, own * 1.78]], 8, { color: tinted(b, b.pick(colors), 0.12), kind: 'plain', ghost: true }); if (!b.far && b.random() < 0.4) b.blade([0, own * 1.7, 0], 0, 0.5, own * 1.1, own * 0.6, 0.8, H.deep, H.leaf, 2); }, b.between(-0.3, 0.3));
  }
}
/** Two trestles and planks, the top at y = 0.78 or `h`. */
export function trestle(b: Builder, w: number, d = 0.7, h = 0.78, color: number = H.wood): void {
  b.at([0, h, 0], 0, () => planks(b, w, d, color, 0.2, 0.05));
  for (const s of [-1, 1]) { const x = s * (w / 2 - 0.22); timber(b, [x, h - 0.09, -d / 2 + 0.04], [x, h - 0.09, d / 2 - 0.04], 0.07, 0.08, { ...WOOD, color }); for (const z of [-1, 1]) timber(b, [x + s * 0.05, 0, z * (d / 2)], [x, h - 0.08, z * 0.08], 0.06, 0.07, { ...WOOD, color }); timber(b, [x, h * 0.34, -d * 0.34], [x, h * 0.34, d * 0.34], 0.045, 0.05, { ...WOOD, color }); }
}
/** Leaning or hung, its handle up along y, its iron at the foot. */
export function tool(b: Builder, kind: 'rake' | 'spade' | 'fork' | 'crook', long = 1.25): void {
  b.tube([[0, 0.1, 0], [0.008, long * 0.55, 0.01], [0, long, 0]], 0.02, 7, { color: tinted(b, 0xa9743f), kind: 'wood', ghost: true });
  if (kind === 'spade') b.at([0, 0.13, 0], 0, () => b.slab([[-0.09, 0], [-0.085, -0.17], [0, -0.25], [0.085, -0.17], [0.09, 0]], 0.018, { ...IRON, color: 0x6f6a68, bevel: 0.006 }));
  if (kind === 'rake') { b.at([0, 0.09, 0], 0, () => b.box(0.36, 0.035, 0.04, { ...WOOD, bevel: 0.008 })); for (let k = 0; k < 6; k++) b.tube([[-0.15 + k * 0.06, 0.1, 0], [-0.15 + k * 0.06, 0.0, 0.03]], 0.009, 4, { ...IRON, fine: true }); }
  if (kind === 'fork') for (const x of [-0.07, 0, 0.07]) b.tube([[0, 0.18, 0], [x, 0.11, 0.01], [x, -0.1, 0.02]], 0.011, 5, IRON);
  if (kind === 'crook') b.tube([[0, long - 0.02, 0], [0.02, long + 0.1, 0], [0.1, long + 0.15, 0], [0.16, long + 0.08, 0]], 0.018, 6, { ...WOOD, color: 0xa9743f });
}
/** Its spout toward +x. */
export function watering(b: Builder, s = 1, color = 0x7f9aa0): void {
  const tin: Look = { color, kind: 'metal', wear: 0.2, ghost: true };
  b.lathe([[0.11 * s, 0], [0.12 * s, 0.01], [0.115 * s, 0.2 * s], [0.1 * s, 0.22 * s], [0.06 * s, 0.21 * s], [0, 0.19 * s]], 14, tin);
  b.tube([[0.1 * s, 0.05 * s, 0], [0.22 * s, 0.15 * s, 0], [0.3 * s, 0.26 * s, 0]], 0.018 * s, 6, tin);
  b.at([0.31 * s, 0.27 * s, 0], 0, () => b.lathe([[0.018 * s, -0.03 * s], [0.05 * s, 0.01 * s], [0, 0.02 * s]], 9, tin), 0, -0.8);
  b.tube(curve([[-0.1 * s, 0.06 * s, 0], [-0.2 * s, 0.16 * s, 0], [-0.12 * s, 0.3 * s, 0], [0.04 * s, 0.31 * s, 0], [0.07 * s, 0.21 * s, 0]], 12), 0.013 * s, 5, tin);
}
/** Two pans under a beam, hung from the origin; it leans to one side. */
export function scales(b: Builder, w = 0.55, lean = 0.14): void {
  const brass: Look = { color: H.brass, kind: 'metal', wear: 0.15, ghost: true };
  b.tube([[0, 0, 0], [0, -0.14, 0]], 0.012, 5, brass);
  b.at([0, -0.16, 0], 0, () => { b.tube([[-w / 2, 0, 0], [0, 0.02, 0], [w / 2, 0, 0]], 0.014, 6, brass); }, 0, lean);
  for (const s of [-1, 1]) { const x = (s * w * Math.cos(lean)) / 2, y = -0.16 + (s * w * Math.sin(lean)) / 2; b.at([x, y, 0], 0, () => { for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; b.tube([[0, 0, 0], [Math.sin(a) * 0.12, -0.32, Math.cos(a) * 0.12]], 0.005, 4, brass); } b.at([0, -0.36, 0], 0, () => b.lathe([[0.02, 0], [0.09, 0.01], [0.135, 0.045], [0.12, 0.045], [0, 0.02]], 14, brass)); }); }
}
// --- Where one sleeps ---------------------------------------------------------------------------------------------

/** A woven bell let down over a sleeper to make the night, a hole on top for the leaves. Its rim at y = 0. */
export function cloche(b: Builder, r = 0.42, h = 0.95, color = 0xb98548): void {
  const line = (t: number): number => r * (1 - 0.12 * t) * Math.sqrt(Math.max(0, 1 - (t * 0.93) ** 3.2)) + 0.03, rows = b.far ? 5 : 12;
  b.lathe(Array.from({ length: 9 }, (_, k) => [line(k / 8) - 0.012, (k / 8) * h] as P2), 16, { color: mixed(color, 0x4a2c18, 0.55), kind: 'straw', ghost: true });
  b.lathe(Array.from({ length: 9 }, (_, k) => [line(1 - k / 8) - 0.02, (1 - k / 8) * h] as P2), 12, { color: 0x4a2c18, kind: 'straw', ghost: true });
  for (let k = 0; k < rows; k++) { const t = k / (rows - 1); b.tube(Array.from({ length: 17 }, (_, n) => { const a = (n / 16) * TAU, own = line(t) + 0.007 * Math.sin(n * Math.PI + k * Math.PI); return [Math.sin(a) * own, t * h, Math.cos(a) * own] as P3; }), k ? (h / rows) * 0.5 : 0.032, 4, { color: tinted(b, k % 5 === 2 ? 0x9a5a34 : color, 0.1), kind: 'straw', ghost: true }, false); }
  for (const s of [-1, 1]) b.tube([[s * line(0.94), h * 0.94, 0], [s * 0.05, h + 0.2, 0], [0, h + 0.26, 0]], 0.012, 5, { color: 0xb08a58, kind: 'straw', ghost: true });
}
/** A bed: a tub of boards full of earth, a head board. Its foot toward +z. `quilt`: how it is made, null when it is open. */
export function earthBed(b: Builder, w: number, long: number, h: number, quilt: readonly number[] | null, head = 0.5): void {
  const wood = 0x8c5a38;
  for (const s of [-1, 1]) { for (const y of [0.08, 0.5]) { b.at([s * w / 2 - 0.02, y * h, 0], Math.PI / 2, () => b.slab([[-long / 2, 0], [long / 2, 0], [long / 2, h * 0.4], [-long / 2, h * 0.4]], 0.04, { color: tinted(b, wood, 0.1), kind: 'wood', wear: 0.15, bevel: 0.01 })); b.at([0, y * h, s * long / 2 - 0.02], 0, () => b.slab([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.4], [-w / 2, h * 0.4]], 0.04, { color: tinted(b, wood, 0.1), kind: 'wood', wear: 0.15, bevel: 0.01 })); } }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.at([x * w / 2, 0, z * long / 2], 0, () => b.lathe([[0.03, 0], [0.045, 0.03], [0.04, h * 0.9], [0.05, h * 0.96], [0.045, h + (z < 0 ? head : 0.1)], [0.055, h + (z < 0 ? head : 0.1) + 0.05], [0, h + (z < 0 ? head : 0.1) + 0.1]], 9, { color: tinted(b, 0x7a4c2e, 0.08), kind: 'wood', wear: 0.1, ghost: true })); }
  b.at([0, h * 0.95, -long / 2 - 0.02], 0, () => b.slab([[-w / 2, 0], [w / 2, 0], [w / 2, head * 0.7], [w * 0.25, head * 0.95], [0, head * 1.08], [-w * 0.25, head * 0.95], [-w / 2, head * 0.7]], 0.045, { color: tinted(b, wood), kind: 'wood', wear: 0.12, bevel: 0.015, soft: true, ghost: true }));
  b.clay(box(w - 0.06, h * 0.8, long - 0.06, 0.03).at(0, h * 0.1, 0).uneven(0.03, 0.16, Math.floor(b.random() * 99), 2), { color: 0x5b3a28, kind: 'sand', ghost: true }, { cell: 0.07, error: 0.008, care: 0.4, floor: h * 0.4 });
  if (!quilt) return;
  // Tucked in on three sides, folded down before the pillow.
  const rows = quilt.length, z0 = -long * 0.2, over = 0.09, at = (u: number, v: number): P3 => { const s = (u - 0.5) * 2, side = Math.max(0, Math.abs(s) - 0.8) / 0.2, z = z0 + (long / 2 + 0.05 - z0) * Math.min(1, v / 0.84), end = Math.max(0, (v - 0.84) / 0.16); return [Math.sign(s) * Math.min(1, Math.abs(s) / 0.8) * (w / 2 + 0.035 + 0.012 * side), h + over * (1 - 0.8 * Math.min(1, Math.abs(s) / 0.8) ** 4) * (1 - end) - Math.max(side, end) * h * 0.52 + 0.012 * Math.sin(z * 26) * (1 - side), z + 0.015 * end]; };
  for (let k = 0; k < rows; k++) b.sheet((u, v) => at(u, 1 - (k + 1 - v) / rows > 1 ? 1 : (rows - 1 - k + (1 - v)) / rows), 14, 3, 0.03, { color: tinted(b, quilt[k], 0.05), kind: 'cloth', ghost: true });
  b.at([0, h + 0.07, -long / 2 + long * 0.16], 0, () => b.clay(carve(0.05, ellipsoid(w * 0.4, 0.09, long * 0.13), ellipsoid(w * 0.16, 0.06, long * 0.09).at(0, 0.1, 0)), { color: 0xf1e8d6, kind: 'cloth', ghost: true }, { cell: 0.04, error: 0.006, care: 0.4 }));
}
/** From x = 0 to `w`: a rail worn by the hands, balusters that have been replaced one by one. Its feet at y = 0. */
export function railing(b: Builder, w: number, h = 0.72, color: number = H.wood, each = 0.2, gone = 0.05): void {
  timber(b, [0, h, 0], [w, h + b.between(-0.02, 0.02), 0], 0.075, 0.06, { color, kind: 'wood', wear: 0.12, ghost: true }); timber(b, [0, 0.1, 0], [w, 0.1, 0], 0.05, 0.055, { color, kind: 'wood', wear: 0.12, ghost: true });
  for (let k = 1, n = Math.round(w / each); k < n; k++) { if (b.random() < gone) continue; const x = (k / n) * w; b.at([x, 0.1, 0], b.random() * 6, () => b.lathe([[0.02, 0], [0.022, 0.08], [0.032, h * 0.3], [0.02, h * 0.5], [0.026, h * 0.72], [0.018, h - 0.12]], 7, { color: tinted(b, color, 0.14), kind: 'wood', wear: 0.15, ghost: true }), 0, b.between(-0.03, 0.03)); }
  b.at([w / 2, h / 2, 0], 0, () => b.stopPlate(w, h));
}
export { boards, curve, timber, IRON, WOOD };
