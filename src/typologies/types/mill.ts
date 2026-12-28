import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, fuse, outline, prism, type Shape } from '../../architecture/clay/sdf';
import { type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { bracket, foliage, HUE, lantern, pot } from '../../quarter/fittings';
import { drum, rope } from '../../quarter/parts-a';
import { footprint } from '../../quarter/parts-e';
import { guard, ladder, planks, trunk } from '../civic';
import { profile, seedling, turnedBy } from '../craft';
import type { Own, Typology } from '../design';
import { cuts, dune, IRON, leaves, lerp, mix, TAU, yard } from '../land';
import { bar, Shell } from '../shell';

const EARTH = 0x4a3022, ROCK = [0xb8674a, 0xc48a63, 0xa9583f];
/** One dead palm for each arm of the wind: its rib is the arm. From the origin up along +y, it faces +z. `bare`: what the wind has kept. */
function palm(b: Builder, long: number, wide: number, { bare = 0, dry = 0xc79a52, from = 0.16, stem = 0.085, each = 0.17 }: { bare?: number; dry?: number; from?: number; stem?: number; /** How far apart its leaves are. */ each?: number } = {}): void {
  const back = (y: number) => -0.32 * (y / long) ** 2 * long * 0.18, n = Math.round((long * (1 - from)) / each), wood: Look = { color: 0x7a5a3a, kind: 'wood', wear: 0.25, ghost: true };
  b.tube(cuts(0, long * 1.0, 7).map((y): P3 => [0, y, back(y)]), (t) => stem * (1 - 0.72 * t), 7, wood);
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    if (b.random() < bare) continue;
    const t = (k + 0.5) / n, y = lerp(long * from, long * 0.985, t), l = wide * Math.sin(Math.PI * (0.2 + 0.72 * t)) ** 0.75 * b.between(0.98, 1.28), a = lerp(0.42, 1.12, t) + b.between(-0.07, 0.07), c = Math.cos(a), i = Math.sin(a), half = each * 0.52, tone = mix(tinted(b, dry, 0.12), b.random() < 0.18 ? 0x8a6a3a : 0xe0bb72, b.random() * 0.4), sag = b.between(0.08, 0.3);
    b.sheet((u, v) => { const w = (u - 0.5) * 2 * half * Math.min(1, 0.45 + v * 3) * (1 - v ** 2.2), p = v * l; return [s * (c * p) - s * i * w * s, y + i * p + c * w * s, back(y) + 0.03 + 0.035 * Math.abs(u - 0.5) * 2 - sag * v * v * l]; }, 2, 3, 0.008, { color: tone, kind: 'straw', wear: 0.2, ghost: true });
  }
  for (const t of [0.4, 0.68]) { const y = long * t, w = wide * 0.62; b.tube([[-w, y + w * 0.5, back(y) + 0.05], [0, y, back(y) + 0.09], [w, y + w * 0.5, back(y) + 0.05]], 0.02, 5, wood); b.at([0, y, back(y)], 0, () => b.lathe([[stem * 1.05, -0.07], [stem * 1.25, 0], [stem * 1.05, 0.07]], 7, { color: 0xa83a2c, kind: 'cloth', ghost: true })); }
}
/** The one that came from another mill, where they believed in cloth: a ladder, a sail, a patch, and a splint to make up the length. */
function lent(b: Builder, long: number, wide: number, own: Own): void {
  const wood: Look = { color: 0x9fb0a6, kind: 'wood', wear: 0.45, ghost: true }, l = long * 0.9, y0 = long * 0.2;
  bar(b, [0, 0, 0], [0.02, l, -0.05], 0.14, 0.12, wood); bar(b, [0.1, -0.05, 0.04], [0.1, long * 0.42, 0.03], 0.09, 0.09, { color: 0x7a5a3a, kind: 'wood', wear: 0.2, ghost: true }); for (const y of [0.12, 0.24, 0.36]) b.at([0.05, y * long, 0.0], 0, () => b.box(0.26, 0.05, 0.2, IRON));
  for (const x of [-0.12, wide]) bar(b, [x, y0, 0.02], [x, l, -0.04], 0.05, 0.05, wood); for (const y of cuts(y0, l, 9)) bar(b, [-0.16, y, 0.01], [wide + 0.05, y + 0.01, 0.01], 0.045, 0.035, wood);
  const cloth = own.alive ? 0x5583a8 : 0x8a96a0, torn = own.alive ? 0.8 : 0.5;
  b.sheet((u, v) => { const y = lerp(l - 0.03, lerp(l, y0, torn), v) - (torn < 1 ? 0.35 * Math.abs(Math.sin(u * 7)) * v : 0); return [lerp(0.04, wide - 0.02, u), y, 0.05 + 0.1 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 4) ** 2]; }, 6, 12, 0.01, { color: cloth, kind: 'cloth', wear: 0.35, ghost: true }, undefined, (u, v) => (v > 0.25 && v < 0.42 && u > 0.3 && u < 0.85 ? 0xb9583f : v > 0.58 && v < 0.75 && u < 0.5 ? 0xd9b36a : v > 0.92 ? HUE.linen : cloth));
}
/** Where all arms meet: an iron box on the end of a trunk. About the origin, looks at +z. `turn`: where the wheel has stopped. */
function wheelOfWind(b: Builder, own: Own, long: number, wide: number, turn: number, arms = 4): void {
  b.at([0, 0, 0], 0, () => { b.lathe([[0, -1.6], [0.2, -1.6], [0.22, -0.1], [0.27, -0.08], [0.27, 0.12], [0.12, 0.24], [0, 0.26]], 12, { color: HUE.wood, kind: 'wood', wear: 0.2, ghost: true }); for (const y of [-0.5, 0.05]) b.at([0, y, 0], 0, () => b.lathe([[0.22, -0.05], [0.29, -0.04], [0.29, 0.04], [0.22, 0.05]], 12, IRON)); }, Math.PI / 2);
  for (let k = 0; k < arms; k++) b.at([0, 0, 0.02 * (k % 2)], 0, () => b.at([0, 0.12, 0], 0.16, () => { if (k === 1) lent(b, long, wide * 0.9, own); else palm(b, long * (own.alive ? 1 : [1, 1, 0.62, 0.9][k]), wide, { bare: own.alive ? 0.03 : [0.45, 0, 0.75, 0.6][k], dry: own.alive ? 0xc79a52 : 0xb39a70 }); }), 0, turn + (k / arms) * TAU);
}
/** A stone that has turned: a hole, grooves, a worn heart. Lies flat on y = 0. */
function millstone(b: Builder, r: number, thick = 0.24): void {
  const look: Look = { color: 0xbdb0a0, kind: 'stone', wear: 0.25, soft: true };
  b.lathe([[r * 0.16, 0.02], [r * 0.16, 0], [r * 0.97, 0], [r, 0.03], [r, thick - 0.03], [r * 0.97, thick], [r * 0.3, thick - 0.03], [r * 0.16, thick - 0.05], [r * 0.16, 0.02]], 30, look);
  for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU, l = k % 3 ? 0.55 : 0.92; b.tube([[Math.sin(a) * r * 0.94, thick - 0.004, Math.cos(a) * r * 0.94], [Math.sin(a + 0.28) * r * (0.94 - l * 0.65), thick - 0.022, Math.cos(a + 0.28) * r * (0.94 - l * 0.65)]], 0.012, 4, { color: 0x6e6258, kind: 'plain', ghost: true, fine: true }); }
  b.at([0, thick / 2, 0], 0, () => b.lathe([[r - 0.005, -0.05], [r + 0.02, -0.045], [r + 0.02, 0.045], [r - 0.005, 0.05]], 30, IRON));
}
/** What is ground here: rock on one side, on the other what has fallen from everybody. */
function stones(b: Builder, r: number, h: number, many = 26, size = 1): void {
  for (let k = 0; k < many; k++) { const q = Math.sqrt(k / many), a = k * 2.4 + b.random() * 0.5, s = b.between(0.12, 0.3) * size * (1.15 - 0.5 * q), y = h * (1 - q) * b.between(0.75, 1), tone = tinted(b, b.pick(ROCK), 0.12); b.at([Math.cos(a) * q * r, y, Math.sin(a) * q * r], b.random() * 6, () => b.lathe([[0, -s * 0.5], [s * 0.7, -s * 0.38], [s, 0.05 * s], [s * 0.62, s * 0.55], [0, s * 0.66]], 6, { color: tone, kind: 'rock', ghost: k > 9 }), b.between(-0.5, 0.5), b.between(-0.5, 0.5), [b.between(0.8, 1.2), 1, b.between(0.7, 1)]); }
}
/** A sack of what comes out: black, damp, and already somebody in one of them. */
function earthSack(b: Builder, h: number, somebody = false, alive = true): void {
  const r = h * 0.4, cloth: Look = { color: tinted(b, 0xb4915f, 0.16), kind: 'cloth', wear: 0.3, ghost: false }, slump = b.between(0.92, 1.08);
  b.lathe([[0, 0], [r * 0.95, 0.0], [r * 1.14 * slump, h * 0.14], [r * 1.12, h * 0.42], [r * 1.0, h * 0.68], [r * 1.06, h * 0.74], [r * 1.1, h * 0.8], [r * 1.02, h * 0.85], [r * 0.9, h * 0.8]], 11, cloth); b.at([0, h * 0.78, 0], 0, () => b.lathe([[r * 0.94, 0], [r * 0.6, 0.1], [r * 0.2, 0.17], [0, 0.18]], 9, { color: alive ? EARTH : 0x8a6a4c, kind: 'sand', ghost: true }));
  if (somebody && alive) { for (let k = 0; k < 5; k++) b.blade([0, h * 0.95, 0], k * 1.26, 0.75, 0.3, 0.17, 0.8, HUE.leaf, HUE.young, 3); }
}
function sacks(b: Builder, own: Own, count: number): void { for (let k = 0; k < count; k++) { const row = k < Math.ceil(count * 0.6) ? 0 : 1; b.at([(k - row * Math.ceil(count * 0.6)) * 0.46 + row * 0.24 + b.between(-0.03, 0.03), row * 0.44, b.between(-0.05, 0.05)], b.random() * 6, () => earthSack(b, b.between(0.5, 0.6), k === count - 1, own.alive), b.between(-0.06, 0.06), b.between(-0.06, 0.06)); } }
/** A sack lying down, the way they are stacked: tied, flat where the next one has sat on it. */
function lying(b: Builder, l: number, tone: number): void {
  const r = l * 0.27, cloth: Look = { color: tone, kind: 'cloth', wear: 0.3 }; b.at([0, r * 0.72, 0], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0, -l * 0.5], [r * 0.6, -l * 0.49], [r * 0.98, -l * 0.36], [r * 1.04, 0], [r * 0.94, l * 0.3], [r * 0.4, l * 0.44], [r * 0.2, l * 0.47], [r * 0.42, l * 0.56], [0, l * 0.54]], 11, cloth), 0, Math.PI / 2, [0.74, 1, 1.08])); b.at([-l * 0.468, r * 0.72, 0], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[r * 0.24, -0.02], [r * 0.3, 0], [r * 0.24, 0.02]], 8, { color: 0x7a4a2c, kind: 'cloth', ghost: true }), 0, Math.PI / 2));
}
/** A pile of them on two boards: three, two, one, and one that did not want to stay. */
function stack(b: Builder, rows: number[]): void {
  for (const z of [-0.28, 0.28]) b.at([0, 0, z], 0, () => b.box(rows[0] * 0.44 + 0.1, 0.09, 0.14, { color: 0x8a6540, kind: 'wood', wear: 0.3 }));
  rows.forEach((n, row) => { for (let k = 0; k < n; k++) b.at([(k - (n - 1) / 2) * 0.44 + b.between(-0.03, 0.03), 0.09 + row * 0.27, b.between(-0.06, 0.06)], Math.PI / 2 + b.between(-0.12, 0.12) + (k % 2) * Math.PI, () => lying(b, b.between(0.78, 0.9), tinted(b, b.pick([0xb4915f, 0xc3a578, 0x9f7c50]), 0.12))); });
}
/** What has fallen, brought in by the armful, and the wooden shovel that waits in it. */
function gathered(b: Builder, w: number, d: number, h: number, many: number, shovel = true): void {
  leaves(b, w, d, h, many * 2.4, 0.16); if (!shovel) return; const wood: Look = { color: 0xb58a55, kind: 'wood', wear: 0.2 };
  b.at([w * 0.2, h * 0.42, d * 0.24], -0.5, () => { b.tube([[0, 0.1, 0], [0.03, 1.02, 0]], 0.021, 6, wood); b.tube([[-0.07, 1.03, 0], [0.13, 1.03, 0]], 0.021, 5, wood); b.sheet((u, v) => [(0.5 - u) * 0.27 * (1 - 0.25 * v ** 3), 0.16 - 0.4 * v, 0.05 * Math.cos((u - 0.5) * 3) - 0.05], 4, 3, 0.018, wood); }, -0.22, -0.16);
}
/** A cart one pushes: two wheels, two arms, three boards. Its load is a day of somebody's back. Goes toward -x, arms toward +x. */
function handcart(b: Builder, own: Own, load: () => void): void {
  const wood = own.wood, floor = 0.5; b.at([0, 0.36, 0], 0, () => { for (const z of [-0.46, 0.46]) b.at([0, 0, z], 0, () => b.at([0, 0, 0], 0, () => { b.lathe([[0.31, -0.03], [0.36, -0.03], [0.36, 0.03], [0.31, 0.03], [0.31, -0.03]], 18, IRON); b.lathe([[0, -0.07], [0.07, -0.06], [0.07, 0.06], [0, 0.07]], 9, wood); for (let k = 0; k < 7; k++) b.at([0, 0, 0], (k * TAU) / 7, () => b.tube([[0, 0, 0], [0.33, 0, 0]], 0.022, 5, wood)); }, Math.PI / 2)); b.tube([[0, 0, -0.5], [0, 0, 0.5]], 0.035, 7, IRON); });
  b.at([0, 0, 0], 0, () => { for (const z of [-0.3, 0.3]) bar(b, [-0.62, floor - 0.06, z], [1.25, floor + 0.12, z * 0.86], 0.06, 0.07, wood); for (let k = 0; k < 5; k++) b.at([-0.48 + k * 0.25, floor + 0.02 * k * 0.5, 0], 0, () => b.box(0.235, 0.035, 0.76, { ...wood, color: tinted(b, wood.color, 0.14) })); for (const z of [-0.37, 0.37]) b.at([0.02, floor + 0.03, z], 0, () => { for (const y of [0, 0.14]) b.at([0, y, 0], 0, () => b.box(1.22, 0.125, 0.03, { ...wood, color: tinted(b, own.dress.door, 0.1) }), 0, 0.03); }); b.at([-0.6, floor, 0], 0, () => b.box(0.03, 0.27, 0.74, { ...wood, color: own.dress.door })); bar(b, [0.62, 0.0, 0], [0.55, floor, 0], 0.07, 0.07, wood); b.at([0, floor + 0.05, 0], 0, load); });
}
/** What comes out, and what comes out of it. */
function heap(b: Builder, own: Own, r: number): void {
  dune(b, r * 2.2, r * 2, r * 0.75, own.alive ? EARTH : 0x9a7650); if (!own.alive) return;
  for (let k = 0; k < 6; k++) { const a = k * 2.4, q = r * b.between(0.15, 0.6), p: P3 = [Math.cos(a) * q, r * 0.75 * (1 - q / r) ** 1.25 - 0.02, Math.sin(a) * q]; for (let i = 0; i < 4; i++) b.blade(p, i * 1.57 + k, 0.8, b.between(0.12, 0.24), 0.09, 0.8, HUE.leaf, HUE.young, 3); }
  b.at([r * 0.35, r * 0.3, 0.05], 0.4, () => { b.tube([[0, 0, 0], [0.12, 1.0, -0.1]], 0.022, 6, { color: 0xa5733f, kind: 'wood', ghost: true }); b.tube([[0.02, 1.0, -0.1], [0.22, 1.0, -0.1]], 0.022, 5, { color: 0xa5733f, kind: 'wood', ghost: true }); });
}
/** Who came out had earth on the soles. */
function steps(b: Builder, own: Own, from: P3, to: P3, count = 7): void { if (own.alive) for (let k = 0; k < count; k++) { const t = k / (count - 1), yaw = Math.atan2(to[0] - from[0], to[2] - from[2]); b.at([lerp(from[0], to[0], t) + (k % 2 ? 0.1 : -0.1) * Math.cos(yaw), lerp(from[1], to[1], t) + 0.006, lerp(from[2], to[2], t)], yaw + Math.PI, () => footprint(b, mix(EARTH, 0x9a6a50, t * 0.7)), 0, 0, 1.6); } }

/** A cone of stone, and on it a hat that turns to look at the wind. */
function tower(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, H = floors > 2 ? 9.2 : 7.55, r0 = Math.min(2.75, w * 0.25), r1 = 1.72, cx = -w * 0.13, cz = -r0 - 0.35, R = profile([[-0.2, r0 + 0.1], [0.6, r0 - 0.06], [H * 0.55, lerp(r0, r1, 0.62)], [H, r1]]), front = new Shell(b, own), deck = 3.0;
  const on = (a: number, y: number, out = 0): P3 => [cx + Math.sin(a) * (R(y) + out), y, cz + Math.cos(a) * (R(y) + out)];
  front.door({ at: on(-0.05, 0), yaw: -0.05, w: 0.95, h: 1.95, ajar: own.alive ? 0.8 : 0.2 }).window({ at: on(0.75, 1.5), yaw: 0.75, w: 0.45, h: 0.6 }).door({ at: on(0.35, deck + 0.02), yaw: 0.35, w: 0.75, h: 1.75, color: own.dress.door, ajar: 0.2 });
  for (const [a, y, s] of [[-0.55, 3.7, 0.52], [-0.12, 5.35, 0.5], [2.6, 1.6, 0.5], [3.4, 4.4, 0.5], [1.5, 5.0, 0.46], ...(floors > 2 ? [[0.3, 7.3, 0.5], [-1.0, 7.0, 0.46]] : [])] as const) front.window({ at: on(a, y), yaw: a, w: s, h: s * 1.45, top: 'arch', frame: a === -0.12, pot: 0.35 });
  // --- The barn that leans on it, for what waits to be ground.
  const bw = w / 2 - (cx + r0) + 0.75, bx = w / 2 - bw / 2, zb = -0.95, bd = 3.3, bh = 2.9;
  front.hole({ flat: archway(Math.min(1.9, bw * 0.56), 2.1, 0, 0), at: [bx + 0.15, 0, zb], deep: 2.2 }).window({ at: [w / 2, 1.2, zb - 1.7], yaw: Math.PI / 2, w: 0.5, h: 0.7 }).window({ at: [bx, 1.1, zb - bd], yaw: Math.PI, w: 0.6, h: 0.8 });
  const cone = turnedBy(R, -0.12, H, r0 + 0.2, 0.3).at(cx, 0, cz);
  front.raise([{ w: bw, h: bh, d: bd, at: [bx, 0, zb - bd / 2], round: 0.4, batter: 0.2, parapet: [0.3, 0.32], worn: 1 }], { more: [cone, cylinder(r1 + 0.13, 0.24, 0.07).at(cx, H - 0.16, cz)], cell: 0.1 });
  // --- The stage: from there one reaches the wings, and one sees the rain that does not come.
  const reach = 0.95, look = own.wood, from = -1.9, to = 1.9, n = 22; for (let k = 0; k < n; k++) { if (!own.alive && (k === 5 || k === 14)) continue; const a = lerp(from, to, (k + 0.5) / n), r = R(deck) + reach / 2; b.at([cx + Math.sin(a) * r, deck - 0.05, cz + Math.cos(a) * r], a, () => b.box(((to - from) / n) * (r + 0.22) - 0.015, 0.06, reach + 0.08, { ...look, color: tinted(b, look.color, 0.14), bevel: 0.008 }, 0)); }
  const rim = Array.from({ length: 11 }, (_, k): P3 => { const a = lerp(from, to, k / 10), r = R(deck) + reach - 0.06; return [cx + Math.sin(a) * r, deck, cz + Math.cos(a) * r]; }); guard(b, rim, 0.72, look, 1.2);
  for (let k = 0; k < 8; k++) { const a = lerp(from + 0.12, to - 0.12, k / 7); bar(b, on(a, deck - 1.0, -0.1), on(a, deck - 0.1, reach - 0.12), 0.11, 0.13, look); bar(b, on(a, deck - 0.1, -0.1), on(a, deck - 0.1, reach), 0.1, 0.12, look); }
  // --- The hat: palm on palm, thicker each year.
  const straw: Look = { color: own.alive ? 0xb98f52 : 0xa8946a, kind: 'straw', wear: 0.25 }, tilt = 0.14, hub: P3 = [cx, H + 0.85, cz + r1 + 1.25];
  b.at([cx, H + 0.02, cz], 0, () => {
    const hat: Shape = fuse(0.18, ellipsoid(r1 + 0.38, 1.75, r1 + 0.5), ellipsoid(0.62, 0.62, 1.5).at(0, 0.72, r1 * 0.8, 0, -tilt), ellipsoid(0.34, 0.4, 1.5).at(0, 1.55, -0.35, 0, 0.12)).uneven(0.05, 0.4, 5, 2);
    b.clay(hat, straw, { cell: 0.12, error: 0.014, floor: -0.12, care: 0.6 });
    for (const [y, r, m] of [[-0.06, r1 + 0.43, 44], [0.55, r1 + 0.32, 34], [1.12, r1 * 0.78, 24]] as const) for (let k = 0; k < m; k++) { const a = (k / m) * TAU + b.between(-0.05, 0.05); if (Math.abs(a - 0) < 0.35 && y > 0 || !own.alive && b.random() < 0.3) continue; const l = b.between(0.42, 0.6), c = Math.cos(a), s = Math.sin(a); b.sheet((u, v) => { const q = (u - 0.5) * 0.34 * (1 - v ** 3), p = r + 0.05 + 0.1 * Math.sin(v * 2) + 0.05 * v; return [s * p + c * q, y + 0.16 - l * v, c * p * 1.05 - s * q]; }, 1, 3, 0.01, { color: tinted(b, straw.color, 0.16), kind: 'straw', wear: 0.3, ghost: true }); }
  });
  b.at(hub, 0, () => wheelOfWind(b, own, floors > 2 ? 4.9 : 4.45, 0.86, 0.42), -tilt);
  // The tail by which one turns it, on a wheel that has dug its own path.
  b.at([cx, 0, cz], 2.75, () => { bar(b, [0, H + 0.35, r1 - 0.1], [0, 0.5, r0 + 2.1], 0.16, 0.18, look); for (const s of [-1, 1]) bar(b, [s * 1.2, H + 0.1, r1 - 0.5], [s * 0.08, 1.6, r0 + 1.7], 0.09, 0.1, look); b.at([0, 0.42, r0 + 2.15], Math.PI / 2, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.36, -0.06], [0.42, -0.05], [0.42, 0.05], [0.36, 0.06], [0.36, -0.06]], 18, IRON), Math.PI / 2); for (let k = 0; k < 6; k++) b.at([0, 0, 0], 0, () => b.tube([[0, 0, 0], [0, 0.38, 0]], 0.03, 5, look), 0, (k * TAU) / 6); }); });
  // --- The barn's own hoist, and what goes up.
  const px = bx + 0.15, load = own.alive ? 1.55 : 0.0; bar(b, [px + 1.35, bh - 0.5, zb - 0.4], [px + 1.35, bh + 0.95, zb - 0.35], 0.13, 0.13, look); bar(b, [px + 1.35, bh + 0.8, zb - 1.1], [px + 1.35, bh + 0.95, zb + 0.95], 0.12, 0.14, look); bar(b, [px + 1.35, bh + 0.2, zb - 0.32], [px + 1.35, bh + 0.85, zb + 0.4], 0.08, 0.08, look);
  b.tube([[px + 1.35, bh + 0.86, zb + 0.82], [px + 1.35, load + 0.55, zb + 0.82]], 0.014, 5, { color: 0xb08a5a, kind: 'cloth', ghost: true }); b.at([px + 1.35, bh + 0.8, zb + 0.82], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0.1, -0.03], [0.07, 0], [0.1, 0.03]], 12, IRON), 0, Math.PI / 2)); b.at([px + 1.35, load, zb + 0.82], 0.4, () => earthSack(b, 0.58, false, own.alive));
  // --- Rock on this side, the fallen on that side; between them the door. What comes out is earth.
  b.at([px - 0.1, 0.03, zb - 0.75], 0, () => { b.at([0, 0, -0.2], 0, () => gathered(b, 1.9, 1.9, 0.95, 110)); own.lived(b, () => b.lamp([0, 1.8, 0.2], 4.5, 0.9)); }); b.at([px - 0.35, 0.02, zb + 0.35], 0, () => leaves(b, 1.8, 0.8, 0.08, 34, 0.5)); if (own.alive) b.at([bx + bw * 0.38, 0.02, zb + 0.22], 0, () => leaves(b, 0.9, 0.36, 0.16, 16, 0.2));
  b.at([cx + 1.3, 0, cz + r0 + 0.3], -0.12, () => sacks(b, own, own.some(3, 5))); b.at([cx + 1.15, 0, cz + r0 + 1.15], 0.1, () => heap(b, own, 0.62));
  // Sacks everywhere: under the stage, on the roof of the barn, and a floor of them where the next cart will stop.
  const lx = Math.max(-w / 2 + 0.75, cx - r0 * 0.86); b.at([lx, 0, cz + r0 - 0.15], -0.5, () => stack(b, own.design.rich > 0.3 ? [3, 2, 1] : [3, 1])); own.extra(b, 0.3, () => b.at([px + 0.3, bh - 0.32, zb - 0.95], 0.12, () => stack(b, own.alive ? [3, 2] : [2])));
  steps(b, own, [cx, 0.02, cz + r0 + 0.35], [cx - 0.5, 0.02, 1.4]);
  own.extra(b, 0.35, () => { b.at([cx + 1.75, deck, cz + R(deck) * 0.35 + 1.15], 0, () => pot(b, 0.17, 0.27, HUE.tile, own.alive ? 'flower' : 'none')); b.at([w / 2 - 0.35, 0, zb + 0.35], 0, () => drum(b, own.dress.door, { r: 0.27, h: 0.75 })); });
  own.extra(b, 0.5, () => { const a = on(-1.75, deck + 0.75, reach - 0.1), c = on(-0.75, deck + 0.75, reach - 0.1); for (const t of [0.3, 0.6]) b.at([lerp(a[0], c[0], t), deck + 0.74, lerp(a[2], c[2], t) + 0.03], -1.2, () => b.sheet((u, v) => [(u - 0.5) * 0.62, 0.02 - v * 0.62, 0.03 * Math.sin(u * 9) + 0.05], 6, 3, 0.012, { color: t < 0.5 ? own.dress.cloth[0] : HUE.linen, kind: 'cloth', wear: 0.2, ghost: true })); });
  own.lived(b, () => b.at([cx + 0.72, 2.12, cz + r0 - 0.16], 0.1, () => bracket(b, 0.42, () => lantern(b, 0.14, 0.85, 1, 6))), () => { b.at([cx, 0.02, cz + r0 + 0.3], 0, () => dune(b, 3.4, 1.8, 0.6)); b.at([px, 0.02, zb], 0.1, () => dune(b, 3.2, 2.4, 0.5)); });
  b.at([bx + 0.2, 0, zb - bd], Math.PI, () => yard(b, own, bw - 0.4, bh - 0.4));
}

/** Four walls as high as the wind, and between them doors that nobody can close. */
function corridors(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, bays = w > 11.5 ? 4 : 3, base = 2.75, H = floors > 2 ? 8.6 : 6.9, dw = 0.62, side = 2.1, room = w - side, gap = (room - dw) / bays, x0 = -w / 2, zf = -0.7, d = 3.7, front = new Shell(b, own);
  const at = (k: number) => x0 + dw / 2 + k * gap;
  // --- Below: one room under each corridor, all of them the same dusk.
  for (let k = 0; k < bays; k++) front.hole({ flat: archway(gap - 0.95, [1.95, 2.12, 2.05, 1.85][k], 0, 0), at: [at(k + 0.5), 0, zf], deep: 2.3 });
  front.door({ at: [w / 2 - side / 2 + 0.1, 0, zf - 0.55], w: 0.82, ajar: own.alive ? 0.4 : 0.1 }).window({ at: [w / 2, 1.1, zf - 2], yaw: Math.PI / 2, w: 0.5, h: 0.7 }); if (floors > 2) front.window({ at: [w / 2 - side / 2, 3.2, zf - 0.55], w: 0.6, h: 0.8, top: 'arch', pot: 0.2, leaves: true });
  for (let k = 0; k < bays; k++) front.window({ at: [at(k + 0.5), 1.2, zf - d], yaw: Math.PI, w: 0.42, h: 0.55 });
  // The walls: thick at the foot, thin where they stop being useful, and no two have weathered alike.
  const wall = (k: number): Shape => { const h = H + [0.1, 0.55, 0.3, 0.75, 0.2][k] * (k === bays ? 0.4 : 1), front2 = 0.3 + 0.12 * (k % 2); return prism(outline([[zf + 0.1, 0], [zf + 0.05 - front2 * 0.3, h * 0.55], [zf - 0.28 - front2, h - 0.25], [zf - 0.6 - front2, h], [zf - d + 1.0, h - 0.12], [zf - d + 0.55, h - 0.5], [zf - d + 0.1, h * 0.5], [zf - d - 0.05, 0]].map(([z, y]): P2 => [-z, y])), -dw / 2, dw / 2, 0.16).at(at(k), 0, 0, Math.PI / 2); };
  front.raise([{ w: room, h: base, d, at: [x0 + room / 2, 0, zf - d / 2], round: 0.3, batter: 0.16 }, { w: side + 0.2, h: floors > 2 ? 4.6 : 2.55, d: 2.9, at: [w / 2 - side / 2 - 0.1, 0, zf - 0.55 - 1.45], round: 0.36, batter: 0.16, parapet: [0.28, 0.3], worn: 1 }], { more: Array.from({ length: bays + 1 }, (_, k) => wall(k)), cell: 0.105 });
  // Tie beams, through the walls, pegged outside: what the wind takes from one it takes from all.
  for (const [y, z] of [[H - 0.55, zf - 1.05], [H - 0.55, zf - d + 1.3], [base + 0.75, zf - 0.5]] as const) if (y > H - 1) bar(b, [x0 - 0.35, y, z], [x0 + room + 0.35, y + 0.05, z], 0.17, 0.17, own.wood);
  // --- In each corridor a trunk that turns, and five palms standing upright around it, with the sky between. One goes down through the floor: the stone hangs on it.
  const mz = zf - 0.95, post: Look = { color: HUE.wood, kind: 'wood', wear: 0.2 };
  for (let k = 0; k < bays; k++) b.at([at(k + 0.5), base, k === 1 ? mz : zf - d / 2 + [0.1, 0, -0.35, 0.3][k]], 0, () => {
    const h = H - base - 0.5, r = (gap - dw) / 2 - 0.07, stopped = [0.5, 0.95, 0.15, 0.72][k], other = k === 2, dead = !own.alive && k === 2, tip = h - 0.12;
    b.tube([[0, -0.3, 0], [0.01, h / 2, 0], [0, h + 0.12, 0]], 0.115, 10, post); for (const y of [0.15, h * 0.52, h - 0.05]) b.at([0, y, 0], 0, () => b.lathe([[0.11, -0.05], [0.165, -0.04], [0.165, 0.04], [0.11, 0.05]], 10, IRON)); b.lathe([[0, 0.02], [0.34, 0.02], [0.36, -0.05], [0, -0.05]], 14, { color: 0xbdb0a0, kind: 'stone', soft: true });
    if (k === 1) { bar(b, [-gap / 2, h + 0.02, 0], [gap / 2, h + 0.05, 0], 0.15, 0.15, own.wood); }
    for (let q = 0; q < 5; q++) { if (dead && q % 2) continue; const lost = k === 0 && q === 0; b.at([0, 0, 0], stopped + (q / 5) * TAU, () => { for (const y of [0.5, h - 0.3]) bar(b, [0, y, 0], [r * 0.92, y + 0.02, 0], 0.06, 0.06, { ...own.wood, ghost: true }); if (lost) return;
      if (other) { const c = q % 2 ? mix(0x6f8fa6, own.dress.cloth[1], 0.2) : own.dress.cloth[0], x0 = r * 0.36; bar(b, [r * 0.94, 0.42, 0], [r * 0.94, tip - 0.1, 0], 0.045, 0.045, { ...own.wood, ghost: true }); b.sheet((u, v) => [lerp(x0, r * 0.95, u), lerp(own.alive ? 0.52 : 0.5 + 0.9 * Math.abs(Math.sin(u * 5 + q)), h - 0.31, v), 0.03 + 0.17 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)], 5, 7, 0.01, { color: c, kind: 'cloth', wear: 0.35, ghost: true }, undefined, (u, v) => (q === 3 && v > 0.3 && v < 0.5 && u > 0.2 && u < 0.8 ? 0xb9583f : c)); }
      else b.at([r * 0.64, 0.24, 0], 0, () => palm(b, tip - 0.12, r * 0.44, { bare: own.alive ? 0.04 : 0.4, dry: own.alive ? 0xd2a658 : 0xb39a70, from: 0.05, stem: 0.05, each: 0.18 })); }); }
  });
  // One has left its peg in the last storm. It waits against the pillar, tied by the waist, for somebody with a ladder.
  b.at([at(1) - 0.1, base + 0.02, zf + 0.06], 0.25, () => { palm(b, H - base - 0.7, 0.42, { bare: own.alive ? 0.08 : 0.5, dry: own.alive ? 0xd2a658 : 0xb39a70, from: 0.05, stem: 0.055, each: 0.19 }); b.tube([[-0.34, 1.35, -0.3], [-0.1, 1.42, 0.07], [0.12, 1.42, 0.07], [0.36, 1.3, -0.3]], 0.018, 5, { color: 0xb9583f, kind: 'cloth', ghost: true }); }, -0.1, -0.13);
  // --- The rooms, by what they hold: rock, the fallen, the stone that turns, earth.
  const floor = 0.03, z = zf - 1.05, grey: Look = { color: 0xbdb0a0, kind: 'stone', wear: 0.25, soft: true };
  for (let k = 0; k < bays; k++) b.at([at(k + 0.5), floor, z], 0, () => { if (k === 0) { // The dresser's: worn ones, one on the other, and the one he is cutting again.
        b.at([-0.1, 0, -0.45], 0.4, () => millstone(b, 0.62, 0.26)); b.at([-0.02, 0.27, -0.5], 1.1, () => millstone(b, 0.55, 0.2)); b.at([-0.2, 0.48, -0.42], 0.2, () => millstone(b, 0.44, 0.16)); own.extra(b, 0.25, () => b.at([0.42, 0, 0.5], 0.5, () => { b.box(0.42, 0.32, 0.36, { color: 0x8a6540, kind: 'wood', wear: 0.3 }); b.tube([[-0.05, 0.36, 0], [0.2, 0.38, 0.05]], 0.018, 5, own.wood); b.at([0.2, 0.35, 0.05], 0.2, () => b.box(0.06, 0.07, 0.15, IRON)); })); }
    else if (k === 1) b.at([0, 0, mz - z], 0, () => { b.lathe([[0, 0], [0.82, 0], [0.86, 0.36], [0.8, 0.4], [0.76, 0.31], [0, 0.31]], 24, { color: own.foot.color, kind: 'stone', wear: 0.2, soft: true }); b.at([0, 0.33, 0], 0, () => b.lathe([[0.76, 0], [0.66, 0.05], [0, 0.03]], 18, { color: EARTH, kind: 'sand', ghost: true })); b.tube([[0, 0.3, 0], [0, base + 0.02, 0]], 0.105, 10, post); b.at([0, 1.42, 0], 0, () => b.lathe([[0.1, -0.05], [0.155, -0.04], [0.155, 0.04], [0.1, 0.05]], 10, IRON)); b.at([0, 0, 0], -0.95, () => { bar(b, [-0.35, 0.89, 0], [0.86, 0.89, 0], 0.09, 0.09, own.wood); b.at([0.56, 0.89, 0], 0, () => b.at([0, 0, 0], 0, () => millstone(b, 0.53, 0.22), 0, -Math.PI / 2)); }); if (own.alive) b.lamp([0.2, 1.9, 0.5], 4.5, 1); })
    else if (k === 2) b.at([0, 0, -0.1], 0, () => gathered(b, gap - 0.85, 2.0, 1.0, 110)); else b.at([-0.35, 0, 0.1], 0.1, () => sacks(b, own, 3)); });
  b.at([at(bays - 0.5) + 0.2, 0.02, zf + 0.62], 0, () => heap(b, own, 0.6));
  b.at([at(2.4), 0.02, zf + 0.35], 0, () => leaves(b, 1.5, 0.7, 0.07, 30, 0.5));
  // Nothing of a stone is lost: whole ones make the threshold, halves make the bench.
  for (const [x, dz, q, yaw] of [[at(1.5) - 0.15, 0.62, 0.62, 0.4], [at(1.5) + 1.1, 0.78, 0.5, 1.3], [at(0.5) + 0.35, 0.85, 0.56, 2.2]] as const) b.at([x, -0.13, zf + dz], yaw, () => millstone(b, q, 0.17), b.between(-0.02, 0.02), b.between(-0.02, 0.02));
  own.extra(b, 0.2, () => b.at([x0 + 0.95, 0, zf + 0.45], 0.06, () => { for (const x of [-0.42, 0.42]) b.at([x, 0, 0], 0.1, () => b.box(0.24, 0.3, 0.32, { ...grey, color: own.foot.color, bevel: 0.03 }, 0.05)); b.at([0, 0.3, -0.2], 0, () => b.at([0, 0.13, 0], 0, () => b.slab([[-0.68, 0], [-0.1, 0], [-0.09, -0.08], [0.09, -0.08], [0.1, 0], [0.66, 0.02], [0.58, -0.3], [0.36, -0.52], [0, -0.63], [-0.38, -0.53], [-0.6, -0.3]], 0.13, { ...grey, bevel: 0.02 }), Math.PI / 2)); }));
  // --- Before it.
  const hx = w / 2 - side / 2; steps(b, own, [at(bays - 0.5), 0.02, zf + 0.2], [hx + 0.3, 0.02, 1.2]); if (bays === 3) b.at([hx - 0.95, 0, zf - 0.2], 0, () => sacks(b, own, 4));
  own.extra(b, 0.35, () => { b.at([hx + 0.75, 0, zf - 0.2], 0, () => pot(b, 0.25, 0.42, HUE.tile, own.alive ? 'agave' : 'none')); }); own.extra(b, 0.45, () => { const y = 2.0; rope(b, [at(0) + 0.1, y + 0.25, zf + 0.22], [at(1), y + 0.35, zf + 0.22], 0.1); for (const t of [0.3, 0.52, 0.74]) b.at([lerp(at(0), at(1), t), y + 0.2, zf + 0.22], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.3, -0.5 * v, 0.02 * Math.sin(u * 9)], 4, 3, 0.012, { color: tinted(b, 0xcbb187, 0.12), kind: 'cloth', wear: 0.3, ghost: true })); });
  ladder(b, [w / 2 - side - 0.15, floors > 2 ? 4.4 : 2.3, zf - 2.6], [at(bays) + 0.36, H * 0.86, zf - 2.3], 0.4, own.wood);
  own.lived(b, () => b.at([hx - 0.42, 2.0, zf - 0.53], 0, () => bracket(b, 0.42, () => lantern(b, 0.14, 0.9, 1, 6))), () => { b.at([at(1), 0.02, zf + 0.2], 0.1, () => dune(b, 4.4, 2.2, 0.7)); b.at([at(2.5), base, zf - 1.2], 0, () => dune(b, gap * 0.8, 2.4, 0.5)); });
  b.at([x0 + room * 0.5, 0, zf - d], Math.PI, () => yard(b, own, room * 0.8, base, false));
}

/** A house on one leg: it turns its back to nobody, for it has a tail. */
function pivot(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, cx = w * 0.12, cz = -3.15, y0 = 2.75, hh = floors > 2 ? 4.4 : 3.3, bw = 2.7, bd = 3.3, turn = 0.22, look: Look = own.wall.kind === 'wood' ? own.wall : { color: own.alive ? 0xa9764a : 0xab9474, kind: 'wood', wear: own.alive ? 0.25 : 0.55 };
  // --- The leg: a cone of dry stone that was a sheepfold before; in it one keeps what does not fear the damp.
  const front = new Shell(b, own), cone = (y: number) => lerp(2.25, 1.15, Math.max(0, y) / 2.3), zc = cz;
  front.hole({ flat: archway(1.15, 1.5, 0, 0), at: [cx - 0.1, 0, zc + cone(0.6)], deep: 1.6 }).window({ at: [cx + Math.sin(1.3) * cone(1.2), 1.0, zc + Math.cos(1.3) * cone(1.2)], yaw: 1.3, w: 0.36, h: 0.46 });
  // --- The house of the one who turns it, on two feet of its own.
  const hx = -w / 2 + 1.75, hw = 3.3, h2 = 2.7, zf = -1.25, d = 3.3;
  front.door({ at: [hx + 0.55, 0, zf], w: 0.84, ajar: own.alive ? 0.5 : 0.1 }).window({ at: [hx - 0.75, 1.0, zf], w: 0.7, h: 0.85, leaves: true, box: 0.2 }).window({ at: [-w / 2 + 0.05, 1.1, zf - 1.7], yaw: -Math.PI / 2, w: 0.5, h: 0.7 }).window({ at: [hx, 1.1, zf - d], yaw: Math.PI, w: 0.6, h: 0.8 });
  front.raise([{ w: hw, h: h2, d, at: [hx, 0, zf - d / 2], round: 0.45, batter: 0.22, parapet: [0.3, 0.34], worn: 1 }], { more: [turnedBy((y) => cone(y) + 0.1 * Math.sin(y * 9) * 0.3, -0.12, 2.3, 2.5, 0.55).at(cx, 0, zc)], cell: 0.09 });
  b.at([hx - 1.05, h2 - 0.35, zf - d + 0.65], 0, () => b.clay(fuse(0.05, box(0.6, 0.98, 0.55, 0.12), box(0.74, 0.16, 0.7, 0.05).at(0, 0.78, 0)), own.wall, { cell: 0.08, error: 0.008 }));
  b.at([cx - 0.1, 0.03, zc + cone(0) - 0.75], 0, () => gathered(b, 1.15, 1.4, 0.65, 60));
  // Four props, chained: all of it stands on what they lean on.
  for (let k = 0; k < 4; k++) { const a = turn + 0.785 + k * 1.571; bar(b, [cx + Math.sin(a) * 1.5, 1.35, zc + Math.cos(a) * 1.5], [cx + Math.sin(a) * 0.25, y0 + 0.35, zc + Math.cos(a) * 0.25], 0.2, 0.22, own.wood); }
  b.at([cx, 2.2, zc], 0, () => b.lathe([[0.55, 0], [0.62, 0.12], [0.5, 0.3], [0.42, 0.75]], 16, { color: HUE.wood, kind: 'wood', wear: 0.2 }));
  // --- The body, a little askew: it has been pulled the same way for eighty years.
  b.at([cx, y0, zc], turn, () => {
    const paint = own.dress.door, side = (x: number, yaw: number, wide: number, z: number, gaps: { x: number; y: number; w: number; h: number }[], hue: Look) => b.at([x, 0, z], yaw, () => planks(b, wide, hh, hue, gaps, { each: 0.27, ragged: 0.06, thick: 0.06 }));
    for (const s of [-1, 1]) bar(b, [s * bw * 0.36, -0.1, -bd / 2 - 0.25], [s * bw * 0.36, -0.1, bd / 2 + 0.25], 0.22, 0.24, own.wood); for (const z of [-1.2, 0, 1.2]) bar(b, [-bw / 2 - 0.1, 0.05, z], [bw / 2 + 0.1, 0.05, z], 0.18, 0.18, own.wood);
    b.at([0, 0.14, 0], 0, () => b.box(bw - 0.1, 0.06, bd - 0.1, own.wood));
    side(0, 0, bw, bd / 2, [{ x: -0.72, y: 1.1, w: 0.5, h: 0.62 }], look); side(0, Math.PI, bw, -bd / 2, [{ x: 0, y: 0.1, w: 0.85, h: 1.75 }], look); side(-bw / 2, -Math.PI / 2, bd, 0, [{ x: 0.5, y: 1.2, w: 0.55, h: 0.6 }], look); side(bw / 2, Math.PI / 2, bd, 0, [{ x: -0.3, y: 1.2, w: 0.55, h: 0.6 }], { ...look, color: mix(look.color, paint, 0.75) });
    b.at([0, 0.2, 0], 0, () => b.box(bw - 0.16, hh - 0.3, bd - 0.16, { color: 0x2a1c18, kind: 'plain', ghost: true }));
    const pane: Look = { color: 0xd8b070, kind: 'glass', glow: own.alive ? 0.65 : 0, bevel: 0, ghost: true, front: true };
    for (const [x, y, z, yaw, wide] of [[-0.72, 1.1, bd / 2 - 0.02, 0, 0.5], [-bw / 2 + 0.02, 1.2, 0.5, -Math.PI / 2, 0.55], [bw / 2 - 0.02, 1.2, 0.3, Math.PI / 2, 0.55]] as const) b.at([x, y, z], yaw, () => { b.slab([[-wide / 2, 0], [wide / 2, 0], [wide / 2, 0.62], [-wide / 2, 0.62]], 0.01, pane); for (const [bx, by, ww, h] of [[0, 0, 0.035, 0.62], [0, 0.3, wide, 0.035], [0, -0.08, wide + 0.2, 0.07], [0, 0.61, wide + 0.2, 0.07]] as const) b.at([bx, by, 0.04], 0, () => b.box(ww, h, 0.08, { ...own.wood, color: paint, ghost: true })); });
    for (const x of [-1, 1]) for (const z of [-1, 1]) bar(b, [x * bw / 2, -0.1, z * bd / 2], [x * bw / 2, hh + 0.05, z * bd / 2], 0.17, 0.17, own.wood); bar(b, [-bw / 2, 0.35, bd / 2 + 0.06], [bw / 2 * 0.2, hh - 0.2, bd / 2 + 0.06], 0.09, 0.12, own.wood);
    // Its back is an upturned hull: rows of palm, each held down by the next, and gables of board.
    const rise = 1.35, roof = (a: number, r = 1): P2 => [Math.sin(a) * (bw / 2 + 0.24) * r, hh - 0.05 + rise * (Math.max(0, Math.cos(a)) ** 0.8) * r]; for (const z of [bd / 2 - 0.02, -bd / 2 + 0.02]) b.at([0, 0, z], 0, () => b.slab([[-bw / 2, hh - 0.1], [bw / 2, hh - 0.1], ...cuts(1.45, -1.45, 10).map((a): P2 => { const [x, y] = roof(a, 0.93); return [x, y]; })], 0.06, { ...look, color: mix(look.color, 0x3a2a20, 0.2) }));
    b.sheet((u, v) => { const [x, y] = roof(lerp(-1.57, 1.57, u), 0.97); return [x, y, lerp(bd / 2 + 0.3, -bd / 2 - 0.3, v)]; }, 14, 6, 0.09, { color: own.alive ? 0xa98148 : 0x9c8a62, kind: 'straw', wear: 0.3 });
    for (let row = 0; row < 5; row++) for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { if (!own.alive && b.random() < 0.35) continue; const a0 = lerp(0.12, 1.2, row / 4), z = lerp(-bd / 2 - 0.12, bd / 2 + 0.12, (k + 0.5 + 0.4 * (row % 2) - 0.2) / 9), tone = tinted(b, own.alive ? 0xb98f52 : 0xa8946a, 0.18); b.sheet((u, v) => { const [x, y] = roof(a0 + 0.42 * v, 1.0 + 0.045 * (1 - v) + 0.02 * v + 0.012 * row); return [s * x, y, z + (u - 0.5) * 0.46 * (1 - 0.55 * v ** 3) * -s]; }, 2, 3, 0.012, { color: tone, kind: 'straw', wear: 0.3, ghost: true }); }
    bar(b, [0, hh + rise + 0.02, -bd / 2 - 0.4], [0, hh + rise + 0.02, bd / 2 + 0.4], 0.14, 0.12, own.wood);
    // Somebody lives in the gears: a shutter open on the day, a lamp, and a sack on its way up.
    b.at([-1.0, 1.08, bd / 2 + 0.05], -2.35, () => b.at([0.29, 0, 0], 0, () => planks(b, 0.52, 0.68, { ...own.wood, color: paint }, [], { each: 0.17, thick: 0.035 }))); own.lived(b, () => { b.lamp([-0.72, 1.45, bd / 2 + 0.35], 3.2, 0.9); b.at([-0.72, 1.62, bd / 2 - 0.02], 0, () => lantern(b, 0.1, 0.8, 1, 5)); });
    b.at([bw / 2, 0, -0.95], 0, () => { bar(b, [-0.6, hh - 0.22, 0], [0.98, hh - 0.1, 0], 0.13, 0.15, own.wood); bar(b, [0.02, hh - 0.85, 0], [0.62, hh - 0.2, 0], 0.08, 0.08, own.wood); b.at([0.86, hh - 0.22, 0], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0.1, -0.03], [0.065, 0], [0.1, 0.03]], 12, IRON), 0, Math.PI / 2)); const y = own.alive ? 0.35 : -y0 + 0.02; b.tube([[0.86, hh - 0.25, 0], [0.86, y + 0.55, 0]], 0.015, 5, { color: 0xc09a66, kind: 'cloth', ghost: true }); b.tube([[0.79, hh - 0.25, 0.03], [0.8, -0.8, 0.12], [0.74, -y0 + 0.25, 0.2]], 0.012, 5, { color: 0xc09a66, kind: 'cloth', ghost: true }); b.at([0.86, y, 0], 0.5, () => earthSack(b, 0.6, false, own.alive), 0, 0.06); });
    // --- Its wings, its tail, its stair that never touches the ground.
    b.at([0, hh * 0.72 + 0.35, bd / 2 + 0.75], 0, () => wheelOfWind(b, own, 4.4, 0.82, 0.62), -0.1);
    bar(b, [0, 0.1, -bd / 2 + 0.2], [0, -y0 + 0.62, -bd / 2 - 2.9], 0.18, 0.2, own.wood); b.at([0, -y0 + 0.45, -bd / 2 - 2.95], 0, () => { for (const s of [-1, 1]) b.at([s * 0.5, 0, 0], 0, () => b.at([0, 0, 0], 0, () => { b.lathe([[0.4, -0.05], [0.46, -0.04], [0.46, 0.04], [0.4, 0.05], [0.4, -0.05]], 18, IRON); for (let k = 0; k < 6; k++) b.at([0, 0, 0], (k * TAU) / 6, () => b.tube([[0, 0, 0], [0.42, 0, 0]], 0.028, 5, own.wood)); }, 0, Math.PI / 2)); b.tube([[-0.55, 0, 0], [0.55, 0, 0]], 0.05, 7, own.wood); });
    for (const s of [-1, 1]) bar(b, [s * 0.48, 0.12, -bd / 2 - 0.02], [s * 0.48, -y0 + 0.55, -bd / 2 - 2.2], 0.07, 0.2, own.wood); for (let k = 1; k < 9; k++) { const t = k / 9; b.at([0, lerp(0.12, -y0 + 0.55, t), lerp(-bd / 2 - 0.02, -bd / 2 - 2.2, t)], 0, () => b.box(0.94, 0.05, 0.24, { ...own.wood, ghost: true })); }
    b.at([0.42, 0.12, -bd / 2 - 0.02], Math.PI - 0.9, () => b.at([0.4, 0, 0], 0, () => planks(b, 0.8, 1.72, { ...own.wood, color: paint }, [], { thick: 0.045 })));
  }, 0, 0.018);
  // The track of the tail: eighty years of the same circle.
  b.sheet((u, v) => { const a = 1.75 + u * 2.9, edge = Math.sin(u * Math.PI) ** 0.45, r = 4.45 + 0.3 * edge * (1 - 2 * v); return [cx + Math.sin(a) * r, 0.012 + 0.05 * Math.abs(v - 0.5) * 2 * edge * (v > 0 && v < 1 ? 1 : 0), zc + Math.cos(a) * r]; }, 24, 4, 0, { color: 0x9c7450, kind: 'sand', ghost: true, front: true });
  // --- On the ground: what comes from the cliff, by the cart; the earth goes out by the same.
  const rx = Math.min(w / 2 - 1.0, cx + 3.0); b.at([rx + 0.15, 0, -3.7], 0, () => stones(b, 1.15, 1.25, 38, 1.15));
  b.at([Math.min(rx - 0.35, w / 2 - 1.35), 0, -0.7], 0.42, () => handcart(b, own, () => { if (own.alive) { stones(b, 0.36, 0.34, 13, 0.62); b.at([0.38, 0, 0.05], 0, () => stones(b, 0.2, 0.16, 5, 0.6)); } else dune(b, 1.0, 0.6, 0.12); }), 0, -0.02); steps(b, own, [cx - 0.1, 0.02, zc + 2.6], [hx + 0.55, 0.02, zf + 0.5]);
  own.extra(b, 0.4, () => b.at([cx - 1.55, 0, zc + 2.0], 0.3, () => earthSack(b, 0.56, true, own.alive)));
  own.extra(b, 0.3, () => b.at([cx - 2.05, 0, -0.4], 0, () => { trunk(b, [-0.1, 0, 0], [-0.1, 1.76, 0], 0.07, own.wood, 0); })); own.extra(b, 0.3, () => { rope(b, [hx + hw / 2 - 0.1, 2.15, zf - 0.1], [cx - 2.15, 1.68, -0.4], 0.2); for (const [t, c] of [[0.35, own.dress.cloth[0]], [0.7, HUE.linen]] as const) b.at([lerp(hx + hw / 2, cx - 2.15, t), lerp(2.15, 1.68, t) - 0.17, lerp(zf - 0.1, -0.4, t)], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.5, -0.6 * v, 0.03 * Math.sin(u * 9)], 5, 3, 0.012, { color: c, kind: 'cloth', wear: 0.2, ghost: true })); });
  own.lived(b, () => { b.at([hx - 0.12, 2.0, zf + 0.02], 0, () => bracket(b, 0.42, () => lantern(b, 0.14, 0.85, 1, 6))); b.at([cx - 0.1, 1.5, zc + cone(1.5) - 0.7], 0, () => { b.lamp([0, 0, 0.2], 5, 0.9); }); b.at([hx + 1.25, 0, zf + 0.3], 0, () => seedling(b, 0.2, 0.9, HUE.tile)); b.at([hx, h2 - 0.2, zf - 0.6], 0, () => foliage(b, [{ at: [-1.42, 0.0, 0.55], r: 0.34 }, { at: [-0.95, 0.12, 0.5], r: 0.3 }, { at: [-0.45, 0.05, 0.52], r: 0.22 }], { leaf: 0.18, flower: 0.25 })); { const px = hx - 1.48, bark: Look = { color: 0x7a5a42, kind: 'wood', wear: 0.2 }; b.at([px, 0, zf + 0.3], 0, () => pot(b, 0.24, 0.4, HUE.tile, 'none')); b.tube([[px, 0.3, zf + 0.3], [px - 0.06, 0.8, zf + 0.17], [px + 0.05, 1.5, zf + 0.09], [px - 0.02, 2.1, zf + 0.08], [px + 0.2, 2.62, zf + 0.0], [px + 0.75, 2.72, zf - 0.08]], (t) => 0.042 * (1 - 0.55 * t), 7, bark); for (const [y, x] of [[1.5, 0.05], [2.1, -0.02]] as const) b.at([px + x, y, zf + 0.09], 0, () => b.box(0.14, 0.03, 0.09, IRON)); } }, () => { b.at([hx + 0.5, 0.02, zf + 0.2], 0, () => dune(b, 3.6, 1.9, 0.55)); b.at([cx, 0.02, zc + 2.4], 0.2, () => dune(b, 3, 1.8, 0.5)); });
  b.at([hx, 0, zf - d], Math.PI, () => yard(b, own, hw - 0.5, h2 - 0.5));
}

/** They grind rock and what has fallen, and what comes out is earth. */
export const TYPE: Typology = {
  name: 'Moulin', floors: [2, 3], width: [10, 13.5], deep: 8, matters: ['stone', 'lime', 'adobe', 'brick', 'wood'], dresses: ['cliff', 'belt', 'gardens', 'edge', 'under'],
  plans: ['La tour au vent', 'Les couloirs du vent', 'Le pivot'],
  draw(b, own) { [tower, corridors, pivot][own.plan](b, own); },
};
