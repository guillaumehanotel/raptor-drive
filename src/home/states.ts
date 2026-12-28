import * as THREE from 'three';
import { boulder, rect } from '../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse, prism } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type P2, type P3 } from '../architecture/mesh';
import { awning, basket, climber, crate, foliage, HUE, jug, lantern, parcel, pot, roundLoaf, shelf, timber } from '../quarter/fittings';
import { blossom, chain, chair, chevrons, cup, drum, lerp, log, rope, slack, stool, table, TAU, throwOver, tyre, washingLine } from '../quarter/parts-a';
import { cushion, hat as felt } from '../quarter/parts-b';
import { bundle, envelope, handcart, hung, sunflower } from '../quarter/parts-C';
import { collar, demijohn, pottedCactus, suitcase } from '../quarter/parts-d';
import { jar, parasol, rug } from '../quarter/parts-e';
import { bank, EARTH } from './ground';
import { on, photo } from './inside';
import { cloth, metal, paint, plate, TONE, wood } from './iron';
import { brim, CARAVAN, DOOR, HALL, homeLand } from './plan';
import { face, leaf, limb, LIMBS, LINE, PUMP, SIGN, TANK, TRENCH } from './yard';

const F = HALL.floor, W = HALL.w;
/** A bulb on its wire, at y = 0. */
const bulb = (b: Builder, lit = true): void => { b.lathe([[0.022, -0.05], [0.026, -0.02], [0.02, 0], [0, 0.005]], 8, metal(TONE.iron)); b.lathe([[0, -0.145], [0.036, -0.12], [0.044, -0.09], [0.024, -0.05]], 9, { color: lit ? 0xffc873 : 0x8a7f6c, kind: lit ? 'lamp' : 'glass', glow: lit ? 1 : 0, ghost: true }); };
/** A string of them. */
function string(b: Builder, from: P3, to: P3, sag: number, each = 0.62, lit = true, flags = false): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = Math.max(2, Math.round(long / each)), path = slack(from, to, sag, n * 3), yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  b.tube(path, 0.011, 4, { color: 0x3a2a24, kind: 'plain', ghost: true });
  for (let k = 1; k < n; k++) b.at(path[k * 3], yaw, () => { if (flags && k % 2) b.slab([[-0.13, 0], [0.13, 0], [0.0, -0.25]], 0.008, { ...cloth([TONE.red, TONE.chevron, 0x3f8f83, 0xefe3c6][Math.floor(k / 2) % 4]), bevel: 0 }); else bulb(b, lit); });
}
/** Pompoms of light round the hat: `share` of them. */
function pompoms(b: Builder, every: number, lit = true): void { for (let k = 0; k < 40; k++) { if (k % every) continue; const p = brim((k / 40) * TAU, 1.0); b.at([p[0], p[1] - 0.1, p[2]], 0, () => bulb(b, lit)); } }
/** Hangs from the arm of the post by two chains, or by the one that is left. */
const sign = (b: Builder, loose: boolean, more: () => void = () => {}): void => b.at([SIGN.x, 0, SIGN.z], SIGN.yaw, () => b.at([SIGN.out, SIGN.y, 0], 0, () => {
  if (loose) { chain(b, [0.62, 0.86, 0], [0.55, 0.42, 0], 0.045); chain(b, [-0.62, 0.86, 0], [-0.62, 0.4, 0.02], 0.045); b.at([0.42, -0.6, 0], 0, () => face(b), 0, 0.72); }
  else { for (const s of [-1, 1]) chain(b, [s * 0.62, 0.86, 0], [s * 0.62, 0.55, 0], 0.045); b.at([0, -0.3, 0], 0, () => { face(b); more(); }, 0, 0.03); }
}));
const web = (b: Builder, k: number): void => { const dry = 0xa88a56; b.at([0, 0.3, 0], k, () => { for (let n = 0; n < 26; n++) { const a = n * 2.4, y = 1 - (2 * (n + 0.5)) / 26, f = Math.sqrt(1 - y * y), r = 0.33, p: P3 = [Math.sin(a) * f * r, y * r * 0.85, Math.cos(a) * f * r], q: P3 = [Math.sin(a + 1.5) * f * r * 0.9, y * r * 0.5 + 0.1, Math.cos(a + 1.5) * f * r * 0.9]; b.tube(curve([p, [(p[0] + q[0]) * 0.62, (p[1] + q[1]) * 0.62, (p[2] + q[2]) * 0.62], q], 6), 0.0075, 3, { color: n % 3 ? dry : 0x8a6d42, kind: 'straw', ghost: true }); } }); };

// --- 0. Nobody has come for a long time ---------------------------------------------------------------------------------

/** Where the water of the pump was lost: two torn ends, the ground that has forgotten it. */
function torn(b: Builder): void {
  const [p, q, yaw] = trench();
  for (const [at, s] of [[p, 1], [q, -1]] as const) b.at([at[0], 0.0, at[1]], yaw + (s < 0 ? Math.PI : 0), () => { b.tube([[0, -0.02, -0.12], [0, 0, 0.16]], 0.085, 14, metal(HUE.water, 0.2)); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; b.blade([Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0.14], Math.sin(a) * 1.1, Math.cos(a) * 0.9, b.between(0.07, 0.15), 0.07, 0.3, 0x2f4f84, 0xa3623c, 2); } }, s * 0.06);
  b.sheet((u, v) => { const a = (1 - u) * TAU, r = v * (0.75 + 0.16 * Math.sin(a * 3) + 0.08 * Math.sin(a * 7)), x = lerp(p[0], q[0], 0.5) + Math.sin(a) * r * 1.2, z = lerp(p[1], q[1], 0.5) + Math.cos(a) * r; return [x, homeLand(x, z) + 0.018 - 0.03 * v ** 4, z]; }, 26, 3, 0.02, { color: 0x9c7455, kind: 'sand', ghost: true });
}
/** Mended by Pete: a new length of pipe between two red collars, a little water always beside. */
function mended(b: Builder): void {
  const [p, q, yaw] = trench(), long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  b.at([p[0], 0.0, p[1]], yaw, () => { b.tube([[0, -0.02, -0.14], [0, 0.0, long + 0.14]], 0.085, 14, metal(HUE.water, 0.05)); for (const z of [0.06, long - 0.06]) collar(b, [0, 0, z], [0, 0, 1], 0.088, { color: 0xc2352a, kind: 'metal', wear: 0 }); });
  b.sheet((u, v) => { const a = (1 - u) * TAU, r = v * (0.62 + 0.14 * Math.sin(a * 3) + 0.08 * Math.sin(a * 7)), x = lerp(p[0], q[0], 0.5) + 0.12 + Math.sin(a) * r * 1.2, z = lerp(p[1], q[1], 0.5) + Math.cos(a) * r; return [x, homeLand(x, z) + 0.018 - 0.03 * v ** 4, z]; }, 26, 3, 0.02, { color: 0x7d5238, kind: 'sand', ghost: true });
}
/** Both ends of the hole in the row of flat stones, and its way. */
function trench(): [P2, P2, number] { const [a, c] = TRENCH, at = (t: number): P2 => [lerp(a[0], c[0], t), lerp(a[1], c[1], t)]; return [at(0.37), at(0.63), Math.atan2(c[0] - a[0], c[1] - a[1])]; }

export function outSleep(b: Builder): void {
  // The wind has brought the desert to the door; only one way in is swept.
  // Against the walls, over the feet of the sofa, the tyres and the leaf of the door; free dunes in the yard, their backs sharp.
  for (const [x, z, yaw, w, d, h] of [[-3.1, 0.02, 0, 3.4, 1.7, 0.85], [3.2, 0.0, 0.05, 3.2, 1.6, 0.6], [-5.3, -2.95, 0, 3.0, 1.9, 0.8], [6.2, -1.6, 0.1, 4.6, 2.0, 0.4], [-6.42, -5.4, -Math.PI / 2, 5.2, 1.5, 0.85], [-5.0, 0.85, 0.22, 2.5, 1.5, 0.42], [3.95, -4.2, Math.PI / 2, 3.4, 1.3, 0.55], [2.4, 0.9, -0.42, 2.0, 1.2, 0.45]] as const) bank(b, x, z, yaw, w, d, h);
  for (const [x, z, yaw, w, d, h] of [[PUMP.x + 0.2, PUMP.z - 0.9, 0.3, 4.2, 2.9, 0.62], [8.0, 1.1, 0.5, 3.8, 2.4, 0.42], [-8.8, 5.6, 0.7, 5.0, 2.9, 0.5], [3.6, 9.6, -0.35, 4.6, 2.6, 0.36], [-4.6, 8.8, 0.45, 4.2, 2.4, 0.34], [11.5, 7.0, 0.5, 5.4, 3.0, 0.55]] as const) bank(b, x, z, yaw, w, d, h, { crest: 0.34 });
  // What the storms have left on the hat.
  for (const [turn, half, q0, q1, h] of [[0.25, 0.3, 0.52, 0.93, 0.17], [5.4, 0.34, 0.5, 0.94, 0.2], [1.95, 0.4, 0.5, 0.95, 0.22], [3.7, 0.4, 0.5, 0.94, 0.22]] as const) b.sheet((u, v) => { const p = 1 - u * 2, own = brim(turn + p * half * (0.75 + 0.25 * Math.sin(v * 3)), lerp(q0, q1, v)); return [own[0], own[1] + 0.02 + h * Math.max(0, 1 - Math.abs(p) ** 2.2) * Math.sin(Math.PI * v) ** 0.8 - 0.06 * Math.max(Math.abs(p) ** 6, (v * 2 - 1) ** 6), own[2]]; }, 16, 9, 0.02, { color: EARTH, kind: 'sand', ghost: true });
  torn(b);
  // The sign holds by one chain. Its bulbs have gone; the wires are there.
  sign(b, true);
  pompoms(b, 7, false);
  for (const [x, z, s] of [[-1.9, 4.6, 1], [3.7, 1.7, 1.25], [8.5, 4.4, 0.8], [-7.2, 3.4, 1.1], [2.2, 11.6, 0.9]] as const) b.at([x, 0, z], x, () => web(b, z), 0, 0, s);
  // Boards over the window of the caravan, a cloth over the pump.
  b.at([CARAVAN.x0 + 1.25, 1.55, CARAVAN.z1 + 0.05], 0, () => { for (const [y, a] of [[-0.18, 0.1], [0.16, -0.14]] as const) b.at([0, y, 0.03], 0, () => b.slab(rectangle(1.5, 0.2), 0.035, wood(0xb5926a, 0.3)), 0, a); });
  b.at([PUMP.x, 0.27, PUMP.z], -0.35, () => { b.sheet((u, v) => { const a = u * TAU, r = 0.06 + 0.5 * v ** 0.42 + 0.05 * Math.sin(a * 5) * v; return [Math.sin(a) * r * 1.05, 2.05 - 1.55 * v ** 1.5 - 0.06 * Math.sin(a * 5 + 1) * v, Math.cos(a) * r * 0.85]; }, 40, 10, 0.014, cloth(0xb7a582, 0.3), cloth(0x8a7a5e)); b.tube(Array.from({ length: 25 }, (_, k) => [Math.sin((k / 24) * TAU) * 0.5, 0.95 + 0.02 * Math.sin(k), Math.cos((k / 24) * TAU) * 0.4] as P3), 0.016, 5, cloth(0x7a5a38), false); });
  leaf(b, false);
  b.at([LINE.x, 0, LINE.z], 0, () => rope(b, [-0.08, 2.2, -0.3], [0.5, 0.05, 0.5], 0.1, 0.01));
  // One sock on the ground, letters under the door.
  b.at([-0.75, 0.02, 1.15], 0.6, () => envelope(b, 0.2, HUE.red), -Math.PI / 2); b.at([-0.4, 0.03, 0.95], 2.2, () => envelope(b, 0.19, HUE.red, 0xe4c890), -Math.PI / 2);
}
export function inSleep(b: Builder): void {
  const sheet = 0xe9dcc0;
  // White cloths on what nobody asks for any more.
  on(b, 'right', -2.55, () => b.sheet((u, v) => { const x = lerp(-1.72, 0.5, u), t = v * 1.9, over = 0.86, y = t < over ? 0.92 + 0.12 * Math.exp(-(((x + 1.1) / 0.22) ** 2)) + 0.05 * Math.sin(x * 6) : 0.92 - (t - over) * 0.75; return [x, y, t < over ? 0.05 + t : 0.92 + 0.045 * Math.sin(x * 13) * (t - over) * 1.4]; }, 44, 16, 0.014, cloth(sheet, 0), cloth(0xb7a582, 0)));
  // Over a chair: one sees its back, its seat, its four feet.
  b.at([-2.25, F, -7.1], 0.5, () => {
    chair(b, 0x8a6a48);
    b.sheet((q, v) => { const a = (1 - q) * TAU, s = Math.sin(a), c = Math.cos(a), rim = 0.235 / Math.max(Math.abs(s), Math.abs(c), 0.78), in1 = Math.min(1, v / 0.42), x = s * rim * in1, z = c * rim * in1 - 0.01, back = THREE.MathUtils.smoothstep(-z, 0.09, 0.19) * (1 - 0.25 * Math.max(0, Math.abs(x) - 0.17) * 8), top = 0.45 + 0.43 * back + 0.012 * Math.sin(x * 22 + z * 9), t = Math.max(0, v - 0.42) / 0.58; return [x + s * (0.13 * t + 0.045 * t * Math.sin(a * 9)), lerp(top, 0.13 + 0.05 * Math.sin(a * 3 + 1), t ** 0.9), z + c * (0.13 * t + 0.045 * t * Math.sin(a * 9))]; }, 72, 16, 0.012, cloth(sheet, 0), cloth(0xb7a582, 0));
  });
  // Sand has come in and has been swept in a heap; the broom waits for the rest.
  bank(b, 0.2, -0.05, Math.PI, 3.2, 2.2, 0.15, { land: () => F }); bank(b, 3.45, -7.9, -Math.PI / 2, 2.2, 1.2, 0.5, { land: () => F }); bank(b, -3.4, -1.6, Math.PI / 2, 1.8, 0.8, 0.2, { land: () => F });
  b.at([2.5, F, -7.55], 0.8, () => { b.tube([[0, 0.24, 0], [0.12, 1.5, -0.1]], 0.02, 7, wood(0xa9744a)); for (let k = 0; k < 14; k++) b.tube([[0, 0.28, 0], [b.between(-0.17, 0.17), 0.0, b.between(-0.05, 0.07)]], 0.009, 4, { color: 0xc9a35e, kind: 'straw', ghost: true }); });
  // An empty rack, an empty shelf. One parcel whose addressee has left.
  parcels(b, 0); on(b, 'back', 2.2, () => b.at([-0.45, 0.5, 0.2], 0.2, () => parcel(b, 0.3, 0.2, 0.26)));
  b.at([0.75, F, -7.35], 0.1, () => { chair(b, 0x8a6a48); b.at([0, 0.42, 0], 0.4, () => felt(b, 0.2, 0x8a6a48, TONE.red)); });
}

// --- 1. Somebody has stopped, then somebody else --------------------------------------------------------------------------

export function outWake(b: Builder): void {
  sign(b, false, () => { for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU; b.at([Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0], 0, () => b.lathe([[0, -0.045], [0.034, -0.03], [0.042, 0], [0.03, 0.03], [0, 0.045]], 8, { color: 0xffc873, kind: 'lamp', glow: 1, ghost: true })); } b.lamp([0, -1.3, 0.8], 7, 1); });
  pompoms(b, 2);
  // An earring: it lights whoever comes, and leaves his nose alone.
  const ear = brim(0.6, 0.97); lamp(b, [ear[0], ear[1] - 0.1, ear[2]], 0.42, 1.25, 1.1, 8.5); b.lamp([0, 2.5, 1.6], 6.5, 0.7); lamp(b, [-5.05, 2.95, -1.9], 0.25, 0.8, 0.8, 5.5); lamp(b, [6.0, 2.75, -2.1], 0.2, 0.8, 0.8, 5.5); b.at([PUMP.x, 0, PUMP.z], 0, () => b.lamp([0, 2.1, 0.5], 5, 0.8));
  leaf(b, true);
  // The line is full again.
  washingLine(b, [LINE.x - 0.05, 2.2, LINE.z - 0.1], [-6.0, 2.42, -2.9], 0.28, [['sock', 0xe6d2ab, TONE.red], ['sock', 0x7fa39a, 0xe6d2ab], ['shirt', 0xc9743f], ['towel', 0xefe3c6, TONE.red], ['sock', TONE.chevron, TONE.red], ['pants', 0x5f7f8a]]);
  // Tyres have become gardens, tins too.
  for (const [x, z, k] of [[-3.05, 1.55, 0], [3.1, 2.55, 1], [8.5, 5.0, 2]] as const) b.at([x, 0, z], k, () => { tyre(b, 0.4, 0.26); b.at([0, 0.2, 0], 0, () => b.lathe([[0.26, 0], [0.1, 0.05], [0, 0.06]], 12, { color: 0x5f4030, kind: 'sand', ghost: true })); if (k === 1) b.at([0, 0.12, 0], 0, () => pottedCactus(b, 0.75, 0.13)); else foliage(b, [{ at: [0, 0.45, 0], r: 0.3 }, { at: [0.2, 0.36, 0.1], r: 0.2 }], { leaf: 0.13, thick: 1.4, flower: 0.4, tints: k ? [0xf0a03a, 0xf7cf6a, 0xe6733a] : [0xe0558c, 0xf6a4c0, 0xc22f92] }); });
  b.at([-6.05, 0, 0.55], 0, () => pot(b, 0.26, 0.42, 0x3f6f7c, 'agave')); b.at([4.55, 0, 0.55], 0, () => pot(b, 0.2, 0.34, 0xb5623f, 'flower'));
  // A tray of parcels at the door, a cart that brought them.
  b.at([-2.45, 0, 2.4], -0.5, () => handcart(b, () => { b.at([0, 0, -0.2], 0.1, () => parcel(b, 0.46, 0.3, 0.36)); b.at([0.05, 0, 0.24], -0.2, () => parcel(b, 0.4, 0.24, 0.3)); b.at([-0.02, 0.3, -0.18], 0.4, () => parcel(b, 0.3, 0.2, 0.26)); }));
  b.at([3.0, 0, 0.78], 0.1, () => { table(b, 0.9, 0.5, 0.6, 0x7fa39a); b.at([-0.2, 0.61, 0], 0, () => jug(b, 0.28, 0xd8cba8)); for (const x of [0.08, 0.24]) b.at([x, 0.61, 0.08], 0, () => cup(b, 0.045, x > 0.1 ? TONE.red : 0xefe3c6)); });
  mended(b); crown(b, 1); leaves(b);
}
/** A round lamp of enamel, hung. */
function lamp(b: Builder, [x, y, z]: P3, drop: number, size: number, level: number, reach: number): void { b.at([x, y, z], 0, () => lantern(b, drop, size, level, reach)); }
/** The tree has leaves; behind the caravan, a bush. */
function leaves(b: Builder): void { for (const line of LIMBS.map((one) => limb(...one))) { const end = line[line.length - 1], mid = line[Math.floor(line.length * 0.6)]; const top = [{ at: end, r: 0.78 }, { at: [end[0] + 0.4, end[1] - 0.16, end[2] - 0.32] as P3, r: 0.56 }, { at: [end[0] - 0.36, end[1] - 0.06, end[2] + 0.34] as P3, r: 0.52 }, { at: [mid[0], mid[1] + 0.3, mid[2]] as P3, r: 0.52 }];
  // Small leaves, in number; the heart of each mass is dark.
  foliage(b, top.map(({ at, r }) => ({ at: [at[0], at[1] - 0.1, at[2]] as P3, r: r * 0.62 })), { leaf: 0.17, thick: 1.0, low: 0x33491f, high: 0x55702c }); foliage(b, top, { leaf: 0.125, thick: 1.5, low: 0x64853a, high: 0xb7b95a }); } }
/** Flowers at the foot of the wall, in number. */
function crown(b: Builder, k: number): void { for (const [x, z] of [[-3.5, 0.62], [-3.75, 0.4], [3.75, 0.5]] as const) b.at([x, 0, z], x, () => sunflower(b, 1.1 + 0.25 * k, 0.2, -x * 0.1)); }

export function inWake(b: Builder): void {
  parcels(b, 1); gifts(b);
  // Order slips pinned under the map, a rug, a bowl of water for who waits.
  on(b, 'back', -0.35, () => { for (let k = 0; k < 6; k++) b.at([-1.0 + k * 0.4, 0.78 + 0.03 * (k % 2), 0.02], 0, () => b.slab(rectangle(0.17, 0.22), 0.004, cloth([0xf3e6c8, 0xe9c98a, 0xf3e6c8, 0xd9c0a0, 0xefd0b0, 0xf3e6c8][k])), 0, b.between(-0.08, 0.08)); });
  b.at([-2.45, F, -7.5], 0.25, () => { b.at([0, 0, 0], 0, () => table(b, 0.62, 0.62, 0.5, 0xb98a5c)); b.at([0.05, 0.51, 0], 0, () => jug(b, 0.24, 0x3f6f7c)); });
  b.at([0.75, F, -7.45], 0.25, () => { chair(b, 0x7fa39a); b.at([0, 0.41, 0], 0, () => cushion(b, 0.34, 0.32, 0.07, TONE.red, TONE.red)); });
  on(b, 'left', -1.95, () => { for (const [x, y, k] of [[-1.42, 2.0, 1], [-1.42, 1.62, 3]] as const) b.at([x, y, 0], 0, () => photo(b, 0.28, 0.22, k)); });
}
/** Pigeonholes to the ceiling, beside the map: a shelf by direction. `full`: 0, 1, 2. */
function parcels(b: Builder, full: number): void {
  on(b, 'back', 2.2, () => {
    const w = 1.75, wd = wood(0xa9784c);
    for (const x of [-w / 2, 0, w / 2]) b.at([x, 0, 0.26], 0, () => b.box(0.05, 1.98, 0.5, wd));
    for (const [k, y] of [0.44, 0.98, 1.5, 1.98].entries()) b.at([0, y, 0.26], 0, () => { b.box(w + 0.08, 0.045, 0.52, wd); b.at([0, 0.0, 0.262], 0, () => { for (const s of [-1, 1]) b.at([s * w * 0.25, 0.02, 0], 0, () => b.slab(rectangle(0.13, 0.075, 0.01), 0.008, paint([TONE.red, 0x3f8f83, TONE.chevron, 0x3f6f7c][(k + (s > 0 ? 2 : 0)) % 4]))); }); });
    if (!full) return;
    [0, 0.485, 1.025, 1.545].forEach((y, row) => { for (const s of [-1, 1]) { if (full < 2 && (row + (s > 0 ? 1 : 0)) % 2) continue; let x = s * w * 0.25 - 0.34; while (x < s * w * 0.25 + 0.2) { const one = b.between(0.2, 0.34), h = b.between(0.16, 0.34); b.at([x + one / 2, y, 0.28 + b.between(-0.05, 0.06)], b.between(-0.1, 0.1), () => (b.random() < 0.24 ? bundle(b, one * 0.9, 6) : parcel(b, one, h, 0.32))); x += one + 0.03; } } });
    if (full > 1) { for (const [x, h] of [[-0.55, 0.3], [0.1, 0.36], [0.6, 0.24]] as const) b.at([x, 2.03, 0.26], b.between(-0.2, 0.2), () => parcel(b, 0.42, h, 0.36)); }
  });
}
/** What was given instead of money: a loaf, a jar named Jean-Pierre, a rock, twenty-three glasses. */
function gifts(b: Builder): void {
  on(b, 'left', -8.15, () => b.at([0, 1.05, 0], 0, () => {
    shelf(b, 1.25, 0.3); b.at([-0.42, 0, 0.15], 0, () => jar(b, 0.3, 0x3b4a9a)); b.at([-0.1, 0, 0.15], 0.4, () => roundLoaf(b)); b.at([0.2, 0, 0.14], 0, () => { b.lathe([[0.08, 0], [0.09, 0.02], [0.09, 0.17], [0.06, 0.21], [0.065, 0.24], [0, 0.24]], 14, { color: 0xe9d2a0, kind: 'glass', ghost: true }); b.at([0, 0.24, 0], 0, () => b.lathe([[0.1, -0.05], [0.085, 0.01], [0, 0.03]], 14, cloth(TONE.red))); }); b.at([0.46, 0, 0.14], 0, () => boulder(b, 0.09, { color: 0x9a86a8, kind: 'rock', ghost: true }));
  }));
}

// --- 2. Everybody knows the way --------------------------------------------------------------------------------------------

export function outKnown(b: Builder): void {
  pompoms(b, 1);
  const post: P3 = [SIGN.x + 0.15, 5.5, SIGN.z], front = brim(0.32, 1), left = brim(5.72, 1), pole: P3 = [10.4, 4.3, 10.4], pump: P3 = [PUMP.x, 2.35, PUMP.z];
  // Between the hat, the sign and a new pole, evenings are lit.
  b.at([pole[0], 0, pole[2]], 0, () => { log(b, [0, -0.4, 0], [-0.05, 4.4, 0], 0.09, 0.07, { ...wood(0x8a5f3f), ghost: false }); b.at([-0.02, 1.6, 0.09], 0, () => { chevrons(b, 0.5, 1.0, { teeth: 2 }); }); });
  string(b, [left[0], left[1], left[2]], post, 1.05, 0.6, true, true); string(b, [front[0], front[1], front[2]], pole, 1.0, 0.6, true, true); string(b, post, pole, 1.35, 0.75, true, true); void pump;
  for (const [x, y, z, l] of [[-3.4, 2.7, 7.5, 0.9], [5.2, 2.7, 6.8, 0.9], [1.4, 3.0, 11.4, 0.8]] as const) b.lamp([x, y, z], 7, l);
  // The bougainvillea found the pipe, then the eye, then the hat.
  climber(b, [[4.25, 0.1, 0.35], [3.75, 1.3, 0.22], [3.45, 2.6, 0.16], [2.9, 3.7, 0.2], [2.3, 4.25, 0.5]], { r: 0.36, hang: 0.6, flower: 0.6 }); climber(b, [[3.95, 1.5, 0.1], [4.12, 2.6, -1.0], [4.15, 3.1, -1.8]], { r: 0.3, hang: 0.5, flower: 0.55 });
  climber(b, [[-6.55, 0.1, -3.4], [-6.5, 1.5, -3.2], [-5.9, 2.45, -3.0], [-4.6, 2.6, -3.0]], { r: 0.28, hang: 0.45, flower: 0.12 });
  // A cloth between the hat and two poles: tables under it, and what is drunk while the wheel is changed.
  cafe(b); stall(b); visitor(b);
  b.at([-1.98, 0, 1.75], 0.3, () => { b.at([0, 0, 0], 0, () => parcel(b, 0.55, 0.4, 0.45)); b.at([0.1, 0.4, 0], 0.4, () => parcel(b, 0.42, 0.28, 0.34)); b.at([-0.5, 0, 0.25], 1.1, () => parcel(b, 0.38, 0.3, 0.34)); }); b.at([-3.4, 0, 2.7], 0.2, () => suitcase(b, 0.6, 0.42, 0.2, 0x3f6f7c));
  // Flowers around the pump and along the wheels.
  for (const [x, z, r] of [[4.9, 5.9, 0.3], [6.9, 6.1, 0.34], [4.2, 9.9, 0.26], [-5.6, 9.7, 0.3], [-7.0, 11.7, 0.36], [7.9, 11.6, 0.3], [-8.9, 7.2, 0.35], [9.7, 3.2, 0.36]] as const) foliage(b, [{ at: [x, r * 0.7, z], r }, { at: [x + r, r * 0.45, z + 0.12], r: r * 0.7 }], { leaf: 0.13, thick: 2.6, flower: 0.4, tints: x < 0 ? [0xe0558c, 0xf6a4c0, 0xc22f92] : [0xf0a03a, 0xf7cf6a, 0xef7f3a] });
  crown(b, 2); for (const x of [-6.3, -4.1]) b.at([x, 0, -2.55], x, () => sunflower(b, 1.7, 0.24, 0.3));
}
function cafe(b: Builder): void {
  b.at([9.0, 0, 7.2], -0.5, () => {
    b.at([0.12, 2.05, 0], 0, () => parasol(b, 1.35, TONE.red, 0xefe3c6, 1.5), 0, 0.09); b.at([0, 0, 0], 0, () => { b.lathe([[0.2, 0], [0.18, 0.04], [0.04, 0.06], [0.035, 0.6]], 14, { ...metal(TONE.iron), ghost: false }); b.at([0, 0.6, 0], 0, () => b.lathe([[0, 0], [0.46, 0], [0.47, 0.02], [0.45, 0.04], [0, 0.04]], 22, { color: 0xefe3c6, kind: 'wood', wear: 0.15 })); });
    for (const [a, c] of [[0.6, 0x7fa39a], [2.7, 0xb0432e], [4.6, 0xd9a441]] as const) b.at([Math.sin(a) * 0.85, 0, Math.cos(a) * 0.85], a + Math.PI, () => chair(b, c)); b.at([0.1, 0.64, 0.06], 0, () => jug(b, 0.26, 0x7fa39a)); for (const a of [0.5, 2.5, 4.4]) b.at([Math.sin(a) * 0.3, 0.64, Math.cos(a) * 0.3], 0, () => cup(b, 0.045, 0xefe3c6));
  });
}
/** The Cousin has set up his cans by the road. Twenty-four, less one. */
function stall(b: Builder): void {
  b.at([-10.3, 0, 11.6], 0.55, () => {
    for (const x of [-1.05, 1.05]) for (const z of [-0.55, 0.55]) log(b, [x, -0.3, z], [x, z > 0 ? 2.05 : 2.3, z], 0.055, 0.045, { ...wood(0x8a5f3f), ghost: false });
    b.at([0, 2.32, -0.62], 0, () => awning(b, 2.35, { out: 1.65, drop: 0.35, a: 0x3f8f83, c: 0xefe3c6, hem: 0.2, arms: 0 }));
    b.at([0, 0, 0.35], 0, () => { b.box(2.1, 0.78, 0.55, { color: 0xb98a5c, kind: 'wood', wear: 0.25, bevel: 0.02, soft: true }); b.at([0, 0.02, 0.28], 0, () => { for (let k = 0; k < 8; k++) b.at([-0.92 + k * 0.263, 0.37, 0], 0, () => b.slab(rectangle(0.24, 0.72), 0.02, wood(k % 2 ? 0x7fa39a : 0xe6d2ab, 0.2))); }); });
    for (let k = 0; k < 11; k++) b.at([-0.85 + (k % 6) * 0.34, 0.78, 0.22 + Math.floor(k / 6) * 0.24], k, () => { b.lathe([[0.06, 0], [0.065, 0.01], [0.065, 0.16], [0.06, 0.17], [0, 0.165]], 12, metal([0xb0432e, 0xd9a441, 0x5fa893][k % 3], 0.1)); });
    b.at([0, 1.75, -0.5], 0, () => { shelf(b, 1.9, 0.24); for (let k = 0; k < 6; k++) b.at([-0.75 + k * 0.3, 0, 0.12], 0, () => (k % 2 ? demijohn(b, 0.3, 0.1, 0x7fc0b8) : pot(b, 0.09, 0.15, HUE.tile, 'herb'))); }); lamp(b, [0.75, 2.08, 0.3], 0.18, 0.8, 0.9, 6);
    b.at([1.5, 0, 0.2], 0.3, () => { crate(b, 0.6, 0.45, 0.32); b.at([0, 0.33, 0], 0.2, () => crate(b, 0.55, 0.42, 0.3)); });
  });
}
/** Somebody has come from far: a small three-wheeler, its cases on the roof. */
function visitor(b: Builder): void {
  b.at([12.4, 0, -4.4], 0.5, () => {
    const skin = { color: 0xd98a3a, kind: 'metal', wear: 0.08 } as const, cream = { color: 0xefe3c6, kind: 'metal', wear: 0.06 } as const;
    b.clay(carve(0.02, fuse(0.09, box(1.25, 0.62, 2.1, 0.2).at(0, 0.36, -0.15), box(1.14, 0.95, 1.3, 0.24).at(0, 0.82, -0.32), ellipsoid(0.42, 0.34, 0.66).at(0, 0.62, 0.95)), box(0.98, 0.75, 1.14, 0.12).at(0, 0.86, -0.32), box(1.5, 0.36, 0.5, 0.08).at(0, 1.12, -0.02), box(1.5, 0.36, 0.42, 0.08).at(0, 1.12, -0.62), prism(rect(0.86, 0.36, 0, 1.3, 0.08), 0, 0.8), prism(rect(0.8, 0.32, 0, 1.3, 0.08), -1.4, -0.6), ...[-1, 1].map((s) => cylinder(0.36, 0.3).at(s * 0.72 - 0.15, 0.3, -0.85, 0, 0, -Math.PI / 2))), (_, y) => (y > 1.02 ? cream : y < 0.46 ? { ...skin, color: 0xa9603a } : skin), { cell: 0.04, error: 0.005, care: 0.7, bump: 0.1 });
    b.at([0, 1.08, 0.42], 0, () => { b.slab(rectangle(0.9, 0.4, 0.08, 0, 0.21), 0.01, { color: 0xdfe8dc, kind: 'glass', glow: 0, bevel: 0 }); }, -0.12); b.tube([[0, 0.98, 0.3], [0, 1.12, 0.12]], 0.015, 6, metal(TONE.iron)); b.at([0, 1.12, 0.12], 0, () => b.tube(Array.from({ length: 17 }, (_, k) => [Math.cos((k / 16) * TAU) * 0.15, 0, Math.sin((k / 16) * TAU) * 0.15] as P3), 0.016, 6, metal(0x3a2a24), false), 1.1);
    b.at([0, 0.62, -0.5], 0, () => cushion(b, 0.95, 0.5, 0.16, TONE.red, TONE.red));
    for (const s of [-1, 1]) { b.at([s * 0.62, 0.3, -0.85], 0, () => b.at([-0.09, 0, 0], 0, () => tyre(b, 0.3, 0.18), 0, -Math.PI / 2)); b.at([s * 0.27, 0.72, 1.38], 0, () => { b.lathe([[0.09, -0.05], [0.1, 0.03], [0.08, 0.04]], 14, metal(0xc9bda2)); b.lathe([[0.08, 0.03], [0, 0.06]], 12, { color: 0xffe2a8, kind: 'glass', glow: 0.6, ghost: true }); }, Math.PI / 2); } b.at([-0.09, 0.28, 1.15], 0, () => tyre(b, 0.28, 0.18), 0, -Math.PI / 2);
    b.at([-0.2, 1.74, -0.3], 0.1, () => b.at([0, 0, 0], 0, () => suitcase(b, 0.7, 0.5, 0.2, 0x8b5a3a), -Math.PI / 2)); b.at([0.3, 1.74, -0.4], 1.4, () => b.at([0, 0, 0], 0, () => suitcase(b, 0.5, 0.36, 0.18, 0x3f6f7c), -Math.PI / 2)); b.at([0.05, 1.94, -0.35], 0.3, () => basket(b, 0.2, 0.2)); rope(b, [-0.58, 1.6, -0.3], [0.58, 1.6, -0.3], -0.42, 0.012);
  });
}

export function inKnown(b: Builder): void {
  // Over the map and the bench, what was given to him: each one is a road.
  const y = 2.9;
  on(b, 'back', -1.2, () => b.at([0, y - 0.05, 0], 0, () => {
    shelf(b, 2.9, 0.3);
    b.at([-1.25, 0, 0.16], 0, () => cupOf(b, 0.34, HUE.brass)); b.at([-0.85, 0, 0.16], 0.4, () => { log(b, [0, 0, 0], [0, 0.1, 0], 0.05, 0.05, wood()); b.at([0, 0.24, 0], 0, () => b.lathe([[0, -0.14], [0.1, -0.1], [0.14, 0], [0.1, 0.1], [0, 0.14]], 16, { color: 0x5fa893, kind: 'copper', ghost: true })); }); b.at([-0.42, 0, 0.16], 0, () => cupOf(b, 0.26, 0xb7ac96));
    b.at([0.0, 0, 0.16], -0.3, () => { b.clay(fuse(0.02, box(0.4, 0.07, 0.12, 0.03).at(0, 0.05, 0), box(0.14, 0.1, 0.09, 0.02).at(-0.1, 0.1, 0)), metal(0xb0432e), { cell: 0.025, error: 0.004 }); b.tube([[0.03, 0.1, 0], [0.03, 0.42, 0]], 0.008, 5, wood()); b.at([0.03, 0.14, 0], 0, () => b.slab([[0.01, 0], [0.17, 0.02], [0.01, 0.26]], 0.006, cloth(0xefe3c6))); }); b.at([0.45, 0, 0.16], 0.2, () => { b.lathe([[0.09, 0], [0.09, 0.03], [0.03, 0.05], [0.03, 0.09]], 12, wood(0x5a3826)); b.at([0, 0.2, 0], 0, () => blossom(b, 0.13, 0xc9973f), 0); }); b.at([0.85, 0, 0.16], 0, () => cupOf(b, 0.38, HUE.brass)); b.at([1.22, 0, 0.16], 0, () => pottedCactus(b, 0.16, 0.05));
  }));
  // Letters from everywhere, on strings across the hall; a garland from the crown.
  for (const [z, sag] of [[-2.7, 0.35], [-6.55, 0.3]] as const) hung(b, [-3.3, 3.55, z], [3.3, 3.6, z], sag, Array.from({ length: 13 }, (_, k) => [(k + 1) / 14, () => b.at([0, -0.09, 0], b.between(-0.15, 0.15), () => (k % 3 === 1 ? photo(b, 0.2, 0.15, k) : envelope(b, 0.21, [HUE.red, 0x3f8f83, HUE.chevron][k % 3], [0xf3e6c8, 0xe9c98a, 0xd6e0cc][k % 3])))] as [number, () => void]));
  string(b, [-3.2, 3.75, -8.6], [0.2, 4.6, -4.6], 0.3, 0.42); string(b, [3.2, 3.75, -0.8], [0.2, 4.6, -4.6], 0.3, 0.42); string(b, [3.2, 3.75, -8.6], [0.2, 4.6, -4.6], 0.3, 0.42); string(b, [-3.2, 3.75, -0.8], [0.2, 4.6, -4.6], 0.3, 0.42); b.lamp([0, 3.4, -4.6], 6, 0.5);
  parcels(b, 2);
  on(b, 'left', -8.15, () => { for (const [x, up, k] of [[-0.42, 1.8, 0], [0.02, 1.86, 4], [0.45, 1.8, 3], [-0.2, 2.25, 2], [0.26, 2.27, 1]] as const) b.at([x, up, 0], 0, () => photo(b, 0.34, 0.27, k), 0, b.between(-0.05, 0.05)); });
  on(b, 'right', -4.05, () => { for (let k = 0; k < 6; k++) b.at([-0.42 + (k % 2) * 0.55, 2.42 + Math.floor(k / 2) * 0.26, 0.01], 0, () => plate(b, k * 5 + 2), 0, b.between(-0.05, 0.05)); });
  // A rug from the Balcons before the map, armchair for whoever tells.
  b.at([-0.5, F, -7.9], 0, () => b.at([0, 0.02, 0], 0, () => rug(b, 2.3, 1.1, [0xb0432e, 0xe6d2ab, 0x2f6a66, 0xd9a441]), -Math.PI / 2));
  b.at([-1.75, F, -6.9], 0.4, () => { b.at([0, 0, 0], 0, () => parcel(b, 0.52, 0.36, 0.42)); b.at([0.02, 0.36, 0], 0.5, () => parcel(b, 0.4, 0.26, 0.34)); }); b.at([1.55, F, -8.05], 0.2, () => { basket(b, 0.24, 0.24, () => { for (let k = 0; k < 4; k++) b.at([b.between(-0.1, 0.1), 0.03 * k, b.between(-0.1, 0.1)], k, () => roundLoaf(b), 0, 0, 0.8); }); });
  void throwOver; void drum; void stool; void timber; void DOOR; void TANK; void W;
}
function cupOf(b: Builder, h: number, color: number): void { b.lathe([[h * 0.26, 0], [h * 0.27, h * 0.05], [h * 0.07, h * 0.14], [h * 0.06, h * 0.36], [h * 0.22, h * 0.52], [h * 0.3, h], [h * 0.26, h], [0, h * 0.6]], 16, metal(color, 0.05)); for (const s of [-1, 1]) b.tube(curve([[s * h * 0.27, h * 0.9, 0], [s * h * 0.48, h * 0.82, 0], [s * h * 0.4, h * 0.56, 0], [s * h * 0.22, h * 0.54, 0]], 9), 0.01, 5, metal(color, 0.05)); }
