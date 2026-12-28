import { boulder, flags, ground, stone, tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, fuse, noise, prism, rule } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { agave, barrel, cactus, tuft } from '../../architecture/parts';
import { crate, foliage, HUE, lantern, main, pot, timber, towel } from '../../quarter/fittings';
import { bucket } from '../../quarter/parts-a';
import { bench, cushion } from '../../quarter/parts-b';
import { pool, WATER } from '../../quarter/parts-e';
import { BASIN, BENCH, GRIP, ground as earth, HOUSE, lane, PIPE, SPOUT, TABLE, TABLES, YARD } from './plan';
import { BOWL } from './house';

const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.2 }, SAND = 0xc99a63;
/** The edge of the terrace: a soft pebble, wider than the house. */
const inside = (x: number, z: number): boolean => ((x - 0.2) / 9.6) ** 2 + ((z - 1.6) / 8.6) ** 4 < 1 && z > HOUSE.front - 0.3;

/** Flags, tables, the pots at the edge: where one eats. */
export function terrace(b: Builder): void {
  // The bed they lie on: it hides the ground, which is never flat.
  b.clay(rule((x, y, z) => { const e = Math.max(((x - 0.2) / 9.9) ** 2 + ((z - 1.6) / 8.8) ** 4 - 1, (HOUSE.front - 0.5 - z) * 0.3) * 3; return Math.max(y - 0.07 - 0.02 * noise(x, 2, z), e + 0.4 * Math.max(0, y + 0.1)) * 0.6; }, [-10.4, -0.5, -3, 10.8, 0.2, 11], 1.5), { color: 0xb98a5e, kind: 'sand', wear: 0.1 }, { cell: 0.16, error: 0.012, floor: -0.3 });
  b.at([0.2, 0.09, 3.8], 0, () => flags(b, 21, 14, { size: b.far ? 1.3 : 0.86, look: { color: 0xc79473, kind: 'stone', wear: 0.12 }, inside: (x, z) => inside(x + 0.2, z + 3.8) }));
  TABLES.forEach(([x, z], k) => b.at([x, 0.08, z], k * 1.3, () => table(b, k)));
  for (const [x, z] of BENCH.slice(0, 1)) b.at([x - 0.37, 0.08, z + 0.02], 0, () => { bench(b, 1.75, 0.42, 0.42); for (const s of [-0.45, 0.4]) b.at([s, 0.43, 0], 0.1, () => cushion(b, 0.5, 0.4, 0.09, s < 0 ? HUE.red : 0x3f6f8f)); });
  // Under the pot, what somebody laid with broken plates: a sun, blue and cream.
  b.at([0.2, 0.125, 3.0], 0, () => { for (let ring = 0; ring < 5; ring++) { const n = [1, 8, 14, 20, 26][ring], r = ring * 0.31; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + ring * 0.2, ray = ring > 1 && Math.round((a / 6.283) * 40) % 5 < 2; b.at([Math.sin(a) * r, 0, Math.cos(a) * r], a, () => b.slab(ring ? [[-0.125, -0.13], [0.12, -0.135], [0.135, 0.12], [-0.13, 0.13]] : Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.698) * 0.15, Math.sin(i * 0.698) * 0.15]), 0.022, { color: tinted(b, ring === 0 ? HUE.chevron : ray ? HUE.chevron : ring % 2 ? 0x3f6f9f : HUE.ivory, 0.08), kind: 'terracotta', wear: 0.2, bevel: 0.008, ghost: true, front: true }), -Math.PI / 2); } } });
  // Pots along the edge, never two alike, and what climbs from them.
  for (const [x, z, r, plant, hue] of [[-9.0, 5.4, 0.4, 'agave', HUE.tile], [-8.6, 6.5, 0.27, 'flower', 0x3b6a7a], [-4.8, 9.3, 0.34, 'herb', HUE.tile], [4.6, 9.4, 0.42, 'flower', 0xc98a4a], [5.5, 9.1, 0.26, 'agave', 0x8f4a34], [9.3, 5.0, 0.36, 'herb', HUE.tile], [9.1, 6.2, 0.3, 'agave', 0x3b6a7a], [-6.7, HOUSE.front + 0.6, 0.36, 'flower', HUE.tile], [5.4, HOUSE.front + 0.55, 0.38, 'flower', 0xb5623c], [6.1, HOUSE.front + 0.45, 0.25, 'herb', HUE.tile]] as const) b.at([x, 0.08, z], b.random() * 6, () => pot(b, r, r * 1.55, hue, plant));
  // The two posts that take the strings.
  for (const [x, , z] of YARD) b.at([x, 0, z], 0, () => { timber(b, [0, -0.3, 0], [0.04, 3.6, 0], 0.17, 0.17, WOOD); b.at([0.03, 3.62, 0], 0, () => b.lathe([[0.13, 0], [0.09, 0.1], [0, 0.16]], 8, { color: HUE.brass, kind: 'metal', ghost: true })); b.at([0, 0, 0], 0, () => { for (let k = 0; k < 5; k++) { const a = k * 1.26; b.at([Math.sin(a) * 0.32, 0.02, Math.cos(a) * 0.32], k, () => b.stamp(`bistro foot ${k % 3}`, (s) => stone(s, 0.34, 0.26, 0.26, { color: [0xd6a878, 0xb97a52, 0xc98f63][k % 3], kind: 'rock', ghost: true }, { bites: 5, cell: 0.05 }))); } }); });
  b.at([-7.2, 1.7, 11.72], 0, () => slate(b));
}
/** A slab of the old lake bed on a foot of iron, a cloth clipped on it, a jar with one flower, salt. */
function table(b: Builder, k: number): void {
  const { r, h } = TABLE;
  b.lathe([[0.27, 0], [0.24, 0.04], [0.07, 0.09], [0.05, 0.3], [0.075, 0.36], [0.05, 0.42], [0.055, h - 0.12], [0.2, h - 0.07]], 14, { color: [0x4a3530, 0x3f6f63, 0x4a3530, 0x8a3a2a][k], kind: 'metal', wear: 0.25 });
  b.at([0, h - 0.07, 0], k, () => b.clay(cylinder(r + 0.03, 0.07, 0.03).uneven(0.012, 0.25, k), { color: [0xc99772, 0xd9b184, 0xbf8762, 0xd2a27c][k], kind: 'stone', wear: 0.1 }, { cell: 0.035, error: 0.004 }));
  const cloth = [HUE.red, 0x3f6f8f, HUE.chevron, 0xb9583f][k], at = (u: number, v: number): P3 => { const x = (u - 0.5) * 1.02, z = (v - 0.5) * 1.02, far = Math.hypot(x, z), over = Math.max(0, far - r - 0.01); return [x * (1 - over * 0.9 / Math.max(far, 0.1)), h + 0.012 - over * 1.15, z * (1 - over * 0.9 / Math.max(far, 0.1)) + 0.012 * Math.sin(u * 14) * over * 6]; };
  b.sheet((u, v) => at(u, 1 - v), 16, 16, 0.01, { color: HUE.ivory, kind: 'cloth', wear: 0.1, ghost: true }, undefined, (u, v) => ((Math.floor(u * 8) + Math.floor(v * 8)) % 2 ? cloth : HUE.ivory));
  b.at([0.06, h + 0.015, -0.05], 0, () => { b.lathe([[0.035, 0], [0.05, 0.03], [0.04, 0.09], [0.022, 0.11], [0.026, 0.13]], 10, { color: [0x3b6a7a, 0xc98a4a, 0x5f7f6c, 0x9c5238][k], kind: 'terracotta', ghost: true }); b.tube([[0, 0.1, 0], [0.02, 0.2, 0.01], [0.05, 0.27, 0]], 0.006, 4, { color: 0x6f8f4a, kind: 'plain', ghost: true, fine: true }); b.bud([0.05, 0.27, 0], 0.045, 0.06, [HUE.fuchsia, 0xe0a030, 0xf0e0d0, 0xd84a3a][k], [0, 0.1, 0]); });
  b.at([-0.12, h + 0.015, 0.08], 0, () => b.lathe([[0.022, 0], [0.022, 0.05], [0.012, 0.065], [0, 0.066]], 8, { color: HUE.ivory, kind: 'plain', ghost: true, fine: true }));
}
/** The slate of the day: a bowl, and beside it the same bowl, one day older. */
function slate(b: Builder): void {
  b.at([0, 0, 0], 0, () => { b.slab([[-0.36, -0.46], [0.36, -0.46], [0.36, 0.46], [-0.36, 0.46]], 0.05, { color: 0x2f3a3a, kind: 'stone', wear: 0.2, bevel: 0.015, ghost: true }); for (const [w, h, x, y] of [[0.82, 0.08, 0, 0.48], [0.82, 0.08, 0, -0.48], [0.08, 1.0, -0.4, 0], [0.08, 1.0, 0.4, 0]] as const) b.at([x, y - h / 2, 0.03], 0, () => b.box(w, h, 0.07, { ...WOOD, bevel: 0.015, ghost: true })); });
  for (const [x, y, s, hue] of [[-0.02, 0.17, 0.36, 0xf0e6cf], [-0.02, -0.26, 0.36, 0xe0b060]] as const) b.at([x, y, 0.05], 0, () => { for (const one of BOWL) b.clay(prism({ box: one.box.map((v) => v * s) as typeof one.box, d: (u, v) => one.d(u / s, v / s) * s }, 0, 0.014, 0.004), { color: hue, kind: 'plain', ghost: true }, { cell: 0.014, error: 0.002, care: 0.2 }); });
}

/** The great blue pipe that comes from the road, its two taps, the basin of the root. */
export function water(b: Builder): void {
  const { x, y, r, tee } = PIPE;
  // Along the lane it is half buried, for wheels to roll over: standing, it held a truck astride with nothing under its tyres.
  const low = [79, 68, 57, 46, 36].map((z): P3 => { const px = x + 0.3 + (z - 27) * 0.025; return [px, earth(px, z) - 0.03, z]; });
  main(b, [...low, [x + 0.2, earth(x, 27) - 0.12, 27], [x + 0.2, -0.5, 24], [x, -0.5, 15], [x, y, 15], [x, y, GRIP[2] - 3.2], [HOUSE.w / 2 - 0.2, y, GRIP[2] - 3.2 - 0.6]], r, { every: 5 });
  main(b, [[x, y, tee], [BASIN.at[0] - 1.5, y, tee], [BASIN.at[0] - 1.5, 1.05, tee], [BASIN.at[0] - 0.55, 1.05, tee], [BASIN.at[0] - 0.55, 0.86, tee]], 0.13, { every: 2 });
  // Where it is pinched: bent, rubbed bright.
  for (let z = 78; z > -1; z -= 6.4) { if (z > 13.5) continue; const px = x; b.at([px, 0, z], b.random(), () => b.stamp(`bistro cradle ${Math.round(z) % 3}`, (s) => { stone(s, 0.62, y - r + 0.02, 0.42, { color: 0xc99672, kind: 'stone' }, { bites: 7, cell: 0.06 }); })); }
  b.at(BASIN.at, 0, () => { b.clay(carve(0.05, cylinder(BASIN.r, BASIN.h, 0.14), cylinder(BASIN.r - 0.2, 1, 0.12).at(0, 0.16, 0)).wobble(0.03, 0.9, 4).uneven(0.03, 0.4, 5, 2), { color: 0xc98f63, kind: 'stone', wear: 0.25 }, { cell: 0.07, error: 0.007, floor: 0, among: ground() }); });
}
/** What the pour of the house and of the root leave wherever they go: shown once they run. */
export function wetRoot(b: Builder): void { const [x, , z] = BASIN.at; b.at([x, BASIN.h - 0.12, z], 0, () => pool(b, 0, BASIN.r - 0.17)); b.tube([[x - 0.55, 0.86, z], [x - 0.53, 0.5, z]], 0.07, 8, { ...WATER, color: 0x9fd8da }); }
export function wetHouse(b: Builder): void {
  const [x, , z] = SPOUT.at;
  b.at([x, 0.42, z], 0, () => pool(b, 0, SPOUT.r - 0.13)); b.tube([[x, 1.46, z - 0.2], [x, 1.2, z - 0.1], [x, 0.42, z - 0.06]], 0.045, 8, { ...WATER, color: 0xa8dcdc });
  // It overflows along the edge of the terrace, to the pots.
  const line = curve([[x + 0.7, 0.13, z + 0.2], [9.0, 0.1, 2.6], [9.9, 0.05, 4.6], [9.6, 0.05, 6.8], [8.4, 0.06, 8.8], [7.0, 0.06, 10.0], [5.4, 0.06, 10.5]], 40);
  b.sheet((u, v) => { const n = Math.min(line.length - 2, Math.floor(v * (line.length - 1))), p = line[n], q = line[n + 1], a = Math.atan2(q[0] - p[0], q[2] - p[2]), w = (u - 0.5) * (0.34 + 0.1 * Math.sin(v * 22)) * (v > 0.9 ? (1 - v) * 10 + 0.3 : 1); return [p[0] + Math.cos(a) * w, p[1] + 0.012, p[2] - Math.sin(a) * w]; }, 3, 60, 0.004, WATER);
}
/** Stones along that rill, and the garden it waters. */
export function garden(b: Builder): void {
  const line = curve([[8.3, 0.0, 1.7], [9.0, 0.0, 2.6], [9.9, 0.0, 4.6], [9.6, 0.0, 6.8], [8.4, 0.0, 8.8], [7.0, 0.0, 10.0], [5.4, 0.0, 10.5]], 44);
  line.forEach(([x, y, z], k) => { if (k % 2 || k > 42) return; const p = line[Math.min(line.length - 1, k + 1)], a = Math.atan2(p[0] - x, p[2] - z); for (const s of [-1, 1]) b.at([x + s * 0.34 * Math.cos(a), y - 0.02, z - s * 0.34 * Math.sin(a)], k, () => b.stamp(`bistro bank ${k % 4}`, (o) => stone(o, 0.36, 0.2, 0.26, { color: [0xc48a63, 0xd6a878, 0xb97a52, 0xcfa06c][k % 4], kind: 'rock', ghost: true }, { bites: 4, cell: 0.05 }))); });
  const clumps: { at: P3; r: number }[] = [];
  for (let k = 0; k < 16; k++) { const [x, , z] = line[4 + Math.floor((k / 16) * 34)], out = b.between(0.7, 1.5), a = Math.atan2(x - 0.5, z - 2); clumps.push({ at: [x + Math.sin(a) * out, 0.2, z + Math.cos(a) * out], r: b.between(0.25, 0.5) }); }
  foliage(b, clumps, { leaf: 0.2, thick: 0.8, flower: 0.35, tints: [HUE.fuchsia, 0xe8a030, 0xf0e4d0] });
  for (const [x, z, s] of [[10.8, 3.6, 0.8], [11, 8.6, 0.65], [-10.8, 2.2, 0.9], [-9.7, 9.6, 0.6], [16.9, 7.4, 0.7], [18.2, 4.8, 0.8], [-13, 11, 0.7], [8.7, -4, 0.7], [-8.8, -6, 0.8]] as const) agave(b, [x, 0, z], s);
  for (let k = 0; k < 46; k++) { const a = b.random() * 6.283, r = b.between(11.5, 26); const x = Math.sin(a) * r, z = 1 + Math.cos(a) * r; if (Math.abs(x - lane(z)) < 4 && z > 0) continue; tuft(b, [x, 0, z], b.between(0.25, 0.55), b.pick([0x9aa35a, 0xb0a860, 0x7f9a50]), k % 5 ? 0 : 1); }
}
/** What the wind brought, the pipe of somebody who left, stones: round the yard and down the lane. */
export function grounds(b: Builder): void {
  for (const [x, z, r] of [[-15, 15, 0.9], [-16.4, 13.9, 0.5], [18.6, 11.4, 1.1], [17.4, 13.1, 0.45], [-11.5, -9.4, 1.0], [10.2, -8, 0.8], [21, -1, 0.7]] as const) b.at([x, 0, z], r * 7, () => boulder(b, r, { color: b.pick([0xb8674a, 0xc27a56, 0xa85f44]), kind: 'rock' }));
  cactus(b, [-17.6, 0, 1.6], 2.4); cactus(b, [19.4, 0, -4], 2.0); cactus(b, [-12.2, 0, -6.8], 1.5);
  // Broken paving of the crossroads that the root lifted.
  for (let k = 0; k < 9; k++) { const a = 0.4 + k * 0.62, x = -15.6 + Math.sin(a) * b.between(2.4, 4), z = 6 + Math.cos(a) * b.between(2.4, 4), s = b.between(0.5, 1.0); b.at([x, -0.05, z], a, () => b.slab(Array.from({ length: 6 }, (_, i) => { const t = (i / 6) * 6.283, l = s * b.between(0.7, 1); return [Math.cos(t) * l, Math.sin(t) * l]; }), 0.16, { color: 0x6f6660, kind: 'paving', wear: 0.2, bevel: 0.03, ghost: s < 0.7 }), -1.57 + b.between(-0.5, 0.35), b.between(-0.3, 0.3)); }
  b.at([-8.4, 0, -1.2], 0, () => barrel(b)); b.at([-8.9, 0, -2.0], 1, () => barrel(b, 0xa8432e));
  b.at([-8.0, 0, 0.0], 0.3, () => crate(b, 0.62, 0.44, 0.32)); b.at([-8.0, 0.32, 0.0], 0.6, () => crate(b, 0.55, 0.4, 0.28, () => towel(b, 0.3, 0.3))); b.at([6.4, 0, 0.2], 0, () => bucket(b, 0.15, 0.26, 0x7f9a90));
}
/** Two lines of flat stones for the wheels, and small ones at the edge. In the frame of the site, `lay` m over it. */
export const laneOf = (from: number, to: number, lay: (x: number, z: number) => number) => (b: Builder): void => {
  for (let z = from; z < to; z += 0.95) for (const s of [-1, 1]) { if (b.random() < 0.07) continue; const x = lane(z) + s * 0.95 + b.between(-0.12, 0.12), k = Math.floor(b.random() * 5); b.at([x, lay(x, z) - 0.15, z + b.between(-0.1, 0.1)], b.random() * 6, () => b.stamp(`bistro flag ${k}`, (o) => stone(o, 0.86 + k * 0.06, 0.15, 0.7, { color: [0xc99672, 0xb98460, 0xd6a880, 0xbf8a68, 0xcf9f78][k], kind: 'stone', ghost: true, wear: 0.15 }, { bites: 8, cell: 0.07 }))); }
  for (let z = from + 1; z < to; z += 1.7) for (const s of [-1, 1]) { if (b.random() < 0.25) continue; const x = lane(z) + s * b.between(2.2, 2.7), k = Math.floor(b.random() * 4); b.at([x, lay(x, z) - 0.15, z], b.random() * 6, () => b.stamp(`bistro edge ${k}`, (o) => stone(o, 0.4 + k * 0.05, 0.3, 0.32, { color: [0xc48a63, 0xd6a878, 0xb97a52, 0xe0bd8c][k], kind: 'rock', ghost: true }, { bites: 6, cell: 0.06 }))); if (b.random() < 0.35) tuft(b, [x + s * 0.4, lay(x, z), z + 0.5], b.between(0.25, 0.45), 0x9aa35a); }
};
/** A lantern of the lane: a rootlet planted upside down, its lamp at the end. */
export function post(b: Builder): void {
  b.tube(curve([[0, -0.3, 0], [0.05, 0.7, 0.03], [-0.06, 1.7, 0], [0.1, 2.5, 0], [0.42, 2.95, 0], [0.75, 2.85, 0]], 26), (t) => 0.1 * (1 - 0.62 * t) * (1 + 0.12 * Math.sin(t * 30)), 8, { color: 0x7a5238, kind: 'wood', wear: 0.1 });
  b.tube(curve([[0.02, 1.5, 0], [-0.2, 1.8, 0.1], [-0.28, 2.2, 0.05]], 8), (t) => 0.035 * (1 - 0.7 * t) + 0.004, 5, { color: 0x86603f, kind: 'wood', ghost: true });
  b.at([0.72, 2.84, 0], 0, () => lantern(b, 0.1, 1.5, 0.5, 5));
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.3; b.at([Math.sin(a) * 0.26, -0.03, Math.cos(a) * 0.26], k, () => b.stamp(`bistro foot ${k % 3}`, (s) => stone(s, 0.3, 0.22, 0.24, { color: [0xd6a878, 0xb97a52, 0xc98f63][k % 3], kind: 'rock', ghost: true }, { bites: 5, cell: 0.05 }))); }
}
/** At the mouth of the lane: a ladle as tall as a truck, tipped toward the house. */
export function sign(b: Builder): void {
  const oak: Look = { color: 0x7a4c2e, kind: 'wood', wear: 0.2 };
  for (const x of [-1.15, 1.15]) timber(b, [x, -0.4, 0], [x * 0.94, 3.7, 0], 0.22, 0.22, oak);
  timber(b, [-1.65, 3.55, 0], [1.65, 3.62, 0], 0.2, 0.24, oak);
  // The board and its bowl, on both faces.
  b.at([0, 2.25, 0], 0, () => {
    b.clay(box(1.75, 1.75, 0.1, 0.05).at(0, -0.58, 0).uneven(0.012, 0.3, 4), { color: 0x2f3d63, kind: 'plain', wear: 0.02 }, { cell: 0.06, error: 0.006 });
    for (const s of [0, Math.PI]) b.at([0, 0, 0], s, () => b.at([0, 0.02, 0.085], 0, () => { for (const one of BOWL) b.clay(prism({ box: one.box.map((v) => v * 1.25) as typeof one.box, d: (u, v) => one.d(u / 1.25, v / 1.25) * 1.25 }, 0, 0.06, 0.018), { color: 0xf1dcae, kind: 'plain', wear: 0, ghost: true }, { cell: 0.028, error: 0.004, care: 0.3 }); }));
  });
  for (const x of [-0.7, 0.7]) b.tube([[x, 3.1, 0], [x, 3.5, 0]], 0.02, 6, { color: 0x4a3530, kind: 'metal', ghost: true });
  for (const x of [-1.55, 1.55]) b.at([x, 3.48, 0], 0, () => lantern(b, 0.12, 1.5, 0.45, 5));
  // The ladle, over the beam: its handle towards the lane.
  b.at([0, 3.75, 0], 0, () => { b.clay(fuse(0.06, carve(0.03, cylinder(0.52, 0.5, 0.24).at(-0.2, 0.1, 0), cylinder(0.44, 0.6, 0.2).at(-0.2, 0.2, 0))), { color: 0xb8683a, kind: 'metal', wear: 0.04, ghost: true }, { cell: 0.045, error: 0.005 }); b.tube(curve([[0.28, 0.45, 0], [0.7, 0.8, 0], [1.5, 1.7, 0], [2.0, 2.0, 0], [2.3, 1.85, 0], [2.26, 1.65, 0]], 22), 0.055, 8, { color: 0xb8683a, kind: 'metal', wear: 0.04, ghost: true }); });
  for (let k = 0; k < 9; k++) { const a = k * 0.7; b.at([Math.sin(a) * 1.5, -0.05, Math.cos(a) * 0.6], k, () => b.stamp(`bistro foot ${k % 3}`, (s) => stone(s, 0.34, 0.26, 0.26, { color: [0xd6a878, 0xb97a52, 0xc98f63][k % 3], kind: 'rock', ghost: true }, { bites: 5, cell: 0.05 }))); }
  for (const x of [-1.9, 1.75]) agave(b, [x, 0, 0.7], 0.7);
}
