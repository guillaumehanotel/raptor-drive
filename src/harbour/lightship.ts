import type { Builder, Look, P3 } from '../architecture/mesh';
import { anchor } from './cargo';
import { deck, gunwale, Hull, onHull, plate, smooth, type Weep } from './hull';
import { balk, bar, box, bulbs, drift, ellipsoid, fuse, gusset, H, IRON, lerp, mixed, noise, porthole, rope, shipLamp, small, TAU, tinted, washing } from './kit';
import { pot, sash } from './more';
import { harbourLand, LIGHT } from './plan';

/** The second ship. Frame: x from its stem, y from its keel, its lit side is z < 0. */
export const OTHER = new Hull(LIGHT.form);
const { long: LONG, depth: DECK } = LIGHT.form, STEEL: Look = { color: H.rust, kind: 'metal', wear: 0.3 }, WHITE: Look = { color: H.white, kind: 'metal', wear: 0.2 };
const WEEPS: Weep[] = [5, 9, 17, 24, 30, 38, 46, 55, 60].map((x, k) => ({ x, y: 11 + (x < 10 ? 2 : 0), wide: 0.4 + 0.2 * (k % 3), long: 4 + (k * 2.3) % 5, much: 0.8 }));
/** Where the white of its bulwark starts, share of the girth. */
const BAND = (x: number) => 0.855 - 0.03 * smooth(16, 0, x);
export function lightShip(b: Builder): void {
  plate(b, OTHER, { strakes: 11, each: 5.2, paint: (u, x) => mixed(mixed(mixed(0x84343f, 0x7c2a2c, smooth(0.7, 0.2, u)), 0x96504a, 0.5 * Math.max(0, noise(x * 0.14, u * 8, 3))), 0xe6dacb, smooth(-0.012, 0.012, u - BAND(x) + 0.012 * noise(x * 0.8, 1, 5))), weeps: WEEPS, wear: 0.06, lap: 0.09, seen: -1, cut: BAND, fine: 0.8, gone: (t, u, side) => (t > 0.62 && u > 0.45 && side > 0 ? 0.35 : 0) });
  for (const side of [1, -1] as const) { b.tube(gunwale(OTHER, 0, 1, side, 0.02, 0.04, 30), 0.13, 6, { ...STEEL, color: 0x5a3a34, ghost: true }); const posts = gunwale(OTHER, 0.01, 0.99, side, 0, -0.1, 34); posts.forEach((p, k) => { b.tube([p, [p[0], p[1] + 1, p[2]]], 0.035, 4, { ...WHITE, ghost: true }, false); if (k) for (const y of [0.5, 1]) b.tube([[posts[k - 1][0], posts[k - 1][1] + y, posts[k - 1][2]], [p[0], p[1] + y, p[2]]], 0.025, 4, { ...WHITE, ghost: true }, false); }); }
  deck(b, OTHER, 0.02, 0.98, 0.06, { color: 0x8a7462, kind: 'wood', wear: 0.4 }, 14);
  b.tube([...Array.from({ length: 9 }, (_, k): P3 => { const p = OTHER.at(0, 1 - k / 8); return [p[0] - 0.05, p[1], 0]; }), [LONG * 0.5, -0.1, 0], [LONG - 6, -0.1, 0]], 0.18, 6, { ...STEEL, color: 0x54302b });
  for (const [x, y] of [[13, 8.8], [17, 8.7], [21, 8.6], [29, 8.6], [33, 8.6], [41, 8.6], [49, 8.7]]) for (const side of [-1, 1] as const) onHull(b, OTHER, x, y, side, () => porthole(b, 0.3, Math.sin(x * 2) > -0.3 ? 1 : 0.1));
  onHull(b, OTHER, 6.4, 10.6, -1, () => anchor(b, 0.9), true);
  // Rooms on the deck, a derrick that serves to bring oil up to the lamp.
  for (const [x, w, d, h, c] of [[17, 6, 6, 3, 0xd8c6a6], [26, 7, 6.4, 3.4, 0xc99a86], [44, 9, 6.6, 3, 0xd8c6a6], [47, 5, 5, 5.6, 0xa87a68]] as const) b.at([x, DECK - 0.1, 0], 0, () => { b.box(w, h, d, { color: tinted(b, c, 0.05), kind: 'metal', wear: 0.35, bevel: 0.05 }, 0.7); b.at([0, h, 0], 0, () => b.box(w + 0.5, 0.18, d + 0.5, { color: 0x6b4a40, kind: 'metal', wear: 0.4 }, 0.7)); for (let k = -1; k <= 1; k++) b.at([k * w * 0.28, 1.1, -d / 2 - 0.05], Math.PI, () => { sash(b, 0.7, 0.9, { lit: k ? 1 : 0.15, frame: 0x6b4128 }); if (k > 0) b.lamp([0, 0.4, 1], 5, 0.7); }); });
  b.at([36, DECK, 0], 0, () => { for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) bar(b, [x, 0, z], [x * 0.15, 13.5, z * 0.15], 0.2, { ...STEEL, color: 0x5d4038 }); for (let k = 1; k < 6; k++) { const t = k / 6, w = 1.4 * (1 - 0.85 * t); for (const [a, c] of [[[-w, -w], [w, -w]], [[w, -w], [w, w]], [[w, w], [-w, w]], [[-w, w], [-w, -w]]]) bar(b, [a[0], t * 13.5, a[1]], [c[0], t * 13.5 - 1.6, c[1]], 0.1, { ...STEEL, color: 0x5d4038 }); } bar(b, [0, 4, 0], [-11, 12.5, 0], 0.22, { ...STEEL, color: 0x6b4a38 }); rope(b, [0, 13.4, 0], [-11, 12.5, 0], 0.6, 0.04, 0x3d302a); rope(b, [0, 13.4, 0], [16, 1, 0], 1, 0.04, 0x3d302a); });
  bulbs(b, [14, DECK + 3.6, -3.4], [30, DECK + 3.8, -3.4], { sag: 0.7, each: 1.2, size: 1.6, level: 0.4, reach: 5 }); washing(b, [38, DECK + 2.6, -4.6], [44, DECK + 2.6, -4.6], [0xe6dccb, 0x8f3026, 0x7d9db5], 0.3);
  // Its own cradle: raking shores, few, since the salt holds it up to the bilge.
  const foot = (x: number, z: number) => { const c = Math.cos(LIGHT.yaw), s = Math.sin(LIGHT.yaw); return harbourLand(LIGHT.x + x * c + z * s, LIGHT.z - x * s + z * c) - LIGHT.y; };
  for (const x of [9, 16, 24, 32, 40, 48, 56]) for (const side of [1, -1]) { const p = OTHER.at(...OTHER.find(x, 6.2), side as 1 | -1, 0.1), z = p[2] + side * 4.4; balk(b, [x + 0.4, foot(x, z) - 0.3, z], [p[0], p[1], p[2]], 0.5, 0.5, { color: 0x6b4630, kind: 'wood', wear: 0.35 }); balk(b, [x, foot(x, side * 2) - 0.3, side * 2.4], [x, 0.5, side * 2.2], 0.6, 0.6, { color: 0x6b4630, kind: 'wood', wear: 0.35 }); }
  for (let x = 6; x < 62; x += 7) for (const side of [1, -1]) b.at([x, foot(x, side * 6), side * 5.4], side > 0 ? 0 : Math.PI, () => drift(b, 9, 3.6, 0.9, x));
  // The screw of the great one, set up against the flank: when the wind is from the west it hums, and people know the hour.
  b.at([16, 4.6, -9.6], Math.PI, () => { screw(b, 5.2); b.lamp([0, 0, 3.5], 9, 0.8); for (const s of [-1, 1]) balk(b, [s * 2.2, foot(16, -10) - 4.8, 0.9], [s * 0.5, 0.2, -0.3], 0.4, 0.4, { color: 0x6b4630, kind: 'wood', wear: 0.35 }); });
}
/** Four blades of bronze, `r` m, in the plane z = 0. */
export function screw(b: Builder, r: number): void {
  const bronze: Look = { color: 0xc08a48, kind: 'copper', wear: 0.3 };
  b.at([0, 0, -0.5], 0, () => b.lathe([[0, 0], [r * 0.2, 0.04], [r * 0.22, 0.5], [r * 0.19, 0.9], [r * 0.1, 1.2], [0, 1.28]], 18, bronze), Math.PI / 2);
  for (let k = 0; k < 4; k++) b.at([0, 0, 0], 0, () => b.sheet((u, v) => { const t = 0.12 + 0.88 * u, wide = r * 0.36 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.8 * u)) ** 0.7 * (u > 0.94 ? 0.8 : 1), s = (v * 2 - 1) * wide, twist = 0.95 - 0.6 * u; return [Math.cos(0) * t * r - 0.12 * r * u * v, s * Math.cos(twist), s * Math.sin(twist) + 0.1 * r * u * u]; }, b.far ? 8 : 14, b.far ? 4 : 8, 0.07, bronze, undefined, (u, v) => mixed(mixed(0xc8924e, 0x9a5f34, 0.5 + 0.5 * noise(u * 4, v * 3, k)), 0x6fae9d, 0.55 * smooth(0.5, 1, u) * Math.max(0, noise(u * 6, v * 6, k + 5) + 0.4))), 0, (k / 4) * TAU + 0.5);
}

/** The lighthouse on the stem. Frame: its foot on the deck. Red, cream, red; the keeper turns with the lamp. */
export const LAMP = 15.2;
export function lighthouse(b: Builder): void {
  const r = (y: number) => 2.55 - 0.085 * y, rows = 9, tall = 12.8;
  small(b, fuse(0.3, box(7.2, 1.4, 6.4, 0.3), box(6, 2, 5.4, 0.3)), { ...WHITE, color: 0xd9cbb8 }, 0.24);
  for (let row = 0; row < rows; row++) for (let k = 0; k < 9; k++) {
    const y0 = 1.8 + (row / rows) * (tall - 1.8), y1 = 1.8 + ((row + 1) / rows) * (tall - 1.8), a0 = ((k + (row % 2) * 0.5) / 9) * TAU, a1 = a0 + TAU / 9, hue = tinted(b, [0xa8342a, 0xa8342a, 0xefe4d4, 0xefe4d4, 0xefe4d4, 0xa8342a, 0xa8342a, 0xa8342a, 0xefe4d4][row], 0.06), seed = row * 11 + k;
    b.sheet((u, v) => { const a = lerp(a0, a1, u), y = lerp(y0, y1, v), own = r(y) + 0.02 * (row % 2); return [Math.sin(a) * own, y, Math.cos(a) * own]; }, 4, 2, 0.05, { color: hue, kind: 'metal', wear: 0.2 }, undefined, (u, v) => mixed(hue, 0x7b4a2e, 0.5 * Math.max(0, noise(lerp(a0, a1, u) * 3, v * 0.6 + row, 4)) + 0.2 * Math.max(0, noise(u * 4, v * 4, seed))));
  }
  for (const [a, y] of [[Math.PI, 4], [Math.PI + 0.7, 7.2], [Math.PI - 0.6, 10]] as const) b.at([Math.sin(a) * (r(y) + 0.03), y, Math.cos(a) * (r(y) + 0.03)], a, () => { sash(b, 0.6, 0.95, { lit: 1, frame: 0x6b4128 }); b.lamp([0, 0.4, 1], 4, 0.6); });
  // The gallery, the lantern room, its cap of copper.
  b.at([0, tall, 0], 0, () => { b.lathe([[1.4, -0.5], [2.4, -0.05], [2.45, 0.14], [0, 0.16]], 24, { ...STEEL, color: 0x6b4a40 }); for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, c = ((k + 1) / 14) * TAU; bar(b, [Math.sin(a) * 2.3, 0.14, Math.cos(a) * 2.3], [Math.sin(a) * 2.3, 1.15, Math.cos(a) * 2.3], 0.06, { ...WHITE, ghost: true }); for (const y of [0.6, 1.15]) b.tube([[Math.sin(a) * 2.3, y, Math.cos(a) * 2.3], [Math.sin(c) * 2.3, y, Math.cos(c) * 2.3]], 0.03, 4, { ...WHITE, ghost: true }, false); } });
  b.at([0, tall + 0.14, 0], 0, () => { b.lathe([[1.32, 0], [1.34, 0.9], [1.26, 0.95]], 18, { ...STEEL, color: 0xa8342a }); b.lathe([[1.2, 0.95], [1.2, 2.9]], 16, { color: 0xffcf86, kind: 'glass', glow: 1, ghost: true }); b.at([0, 1.6, 0], 0, () => small(b, ellipsoid(0.55, 0.75, 0.55), { color: 0xffe0a0, kind: 'lamp', glow: 1, ghost: true }, 0.12)); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; bar(b, [Math.sin(a) * 1.24, 0.95, Math.cos(a) * 1.24], [Math.sin(a) * 1.24, 2.9, Math.cos(a) * 1.24], 0.07, { ...IRON, ghost: true }); } b.at([0, 2.9, 0], 0, () => b.lathe([[1.55, -0.05], [1.5, 0.1], [1, 0.75], [0.3, 1.2], [0.2, 1.4], [0.28, 1.6], [0.1, 1.8], [0, 2.3]], 18, { color: 0x5fa893, kind: 'copper', wear: 0.3 })); });
  b.lamp([0, LAMP + 0.5, -2.2], 9, 1.4);
  b.at([-2.6, 2, -2.2], 0, () => pot(b, 0.4, 0.6, 0xb8694a, 'agave')); b.at([2.6, 4, -2.8], 0, () => shipLamp(b, 1.4, 1, 7)); void gusset;
}
