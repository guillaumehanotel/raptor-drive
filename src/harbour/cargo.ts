import { flange, main } from '../quarter/fittings';
import type { Builder, Look, P2, P3 } from '../architecture/mesh';
import * as THREE from 'three';
import { deck, gunwale, Hull, liner, onHull, plate, smooth, type Weep } from './hull';
import { balk, bar, barrel, boat, box, bulbs, carve, chain, cone, curtain, drift, ellipsoid, fence, fuse, gusset, H, jar, lerp, mixed, noise, outline, porthole, rope, shipLamp, small, TAU, tin, tinted, lathe, washing, coil } from './kit';
import { aboard, bedLevel, CARGO, GATE, QUAY } from './plan';

/** The great cargo. Frame: x from the stem, y from the keel, +z the side that the sun of the evening sees. */
export const SHIP = new Hull(CARGO.form);
const { long: LONG } = CARGO.form, DECK = CARGO.form.depth;
const STEEL: Look = { color: H.rust, kind: 'metal', wear: 0.3 }, WHITE: Look = { color: H.white, kind: 'metal', wear: 0.16 };
/** Wine under the water line that was, verdigris over it, then the ink of the last coat, toward the stern. */
const LINE = (x: number) => 0.665 + 0.12 * smooth(46, 6, x);
const coat = (u: number, x: number): number => {
  // One long line, worn by the water; over it the green goes to ink along thirty metres, by streaks.
  const low = LINE(x), aft = smooth(30, 64, x + 7 * noise(x * 0.11, u * 26, 4)), worn = 0.012 * noise(x * 0.7, 2, 1) + 0.006 * noise(x * 2.3, 3, 1), sun = smooth(0.9, 1, u) * 0.3;
  const under = mixed(mixed(0x7c2226, 0x561b20, smooth(0.42, 0, u) * 0.7), 0x8f3f30, 0.45 * Math.max(0, noise(x * 0.12, u * 9, 7))), over = mixed(mixed(0x5f9488, 0x36435f, aft), 0xb9c4b4, sun + 0.2 * Math.max(0, noise(x * 0.17, u * 14, 9)));
  return mixed(under, over, smooth(low - 0.004, low + 0.006, u + worn));
};
const weeps: Weep[] = [
  { x: 15.8, y: 11.6, wide: 1.1, long: 9, much: 1 }, { x: 13.4, y: 9, wide: 0.5, long: 8 }, { x: 17, y: 11, wide: 0.3, long: 6 },
  ...[21, 27, 33.5, 41, 49, 71, 77, 84, 90, 97, 104, 110].map((x, k) => ({ x: x + Math.sin(k * 7) * 1.4, y: 15.4 + Math.sin(k * 3), wide: 0.35 + 0.25 * Math.abs(Math.sin(k * 5)), long: 5 + 5 * Math.abs(Math.sin(k * 2.3)), much: 0.75 })),
  ...[24, 46, 69, 80, 101].map((x, k) => ({ x, y: 9.6, wide: 0.5, long: 6 + (k % 3) * 1.4, much: 0.7 })),
];
export const PORTS: [x: number, y: number][] = [[24.5, 13.4], [27, 13.35], [31, 13.3], [33.6, 13.25], [36.2, 13.2], [40.6, 13.1], [43.2, 13.1], [48, 13], [53, 13], [56, 13], [71, 13], [74, 13], [79, 13], [82, 13], [85, 13], [90, 13], [95, 13.1], [98, 13.2], [103, 13.4]];

/** Repairs, each with the paint there was that day. */
const MENDED = [[19.5, 5.2, 0x8f4a36], [33, 8.4, 0x6b4a3a], [44.5, 3.6, 0x9a5a40], [30, 14.2, 0x8fae9a], [51, 11.8, 0x7a4436], [82, 7, 0x8f4a36], [95, 12.6, 0x5f7f86]] as const;
for (const [k, [x, y]] of PORTS.entries()) weeps.push({ x: x + 0.12 * Math.sin(k * 3), y: y - 0.42, wide: 0.2 + 0.1 * Math.abs(Math.sin(k * 2.1)), long: 1.6 + 2.6 * Math.abs(Math.sin(k * 1.7)), much: 0.85 });

/** A third of the skin, and what is bolted on it. */
function skin(b: Builder, a: number, c: number): void {
  plate(b, SHIP, { strakes: b.far ? 15 : 19, each: 6.4, paint: coat, weeps, span: [a, c], wear: 0.02, lap: 0.075, cut: LINE, tide: 1.1, patches: MENDED, gaps: [{ side: 1, x0: GATE.x - GATE.wide / 2, x1: GATE.x + GATE.wide / 2, y0: GATE.low - 0.2, y1: GATE.high }], rivets: { from: 8, to: 52, under: 0.72 }, fine: b.far ? 0.8 : 1.1 });
  const [g0] = SHIP.find(GATE.x - GATE.wide / 2 - 1, 5), [g1] = SHIP.find(GATE.x + GATE.wide / 2 + 1, 5), [, v0] = SHIP.find(GATE.x, 0.4), [, v1] = SHIP.find(GATE.x, GATE.high + 0.4);
  liner(b, SHIP, a, c, { color: 0x3a201c, kind: 'metal' }, (t, u, side) => side > 0 && t > g0 - 0.01 && t < g1 + 0.01 && u > v0 - 0.04 && u < v1 + 0.04);
  // The fender that ran along it, and the bulwark over the deck.
  for (const side of [1, -1] as const) {
    const line = (up: number, out: number, n = 26) => gunwale(SHIP, a, c, side, up, out, n);
    b.tube(line(0.02, 0.05), 0.17, 6, { ...STEEL, color: 0x4a3530, ghost: true });
    const top = line(1.05, 0.02), low = line(0, 0.02);
    // Bulwark at the bow only; then rails.
    const wall = Math.min(c, 0.2);
    if (a < wall) b.sheet((u, v) => { const t = lerp(a, wall, side > 0 ? u : 1 - u), p = SHIP.at(t, 1, side); return [p[0], p[1] + v * 1.15, p[2] + side * 0.1 * v]; }, 20, 1, 0.06, { ...STEEL, color: H.verdigris, wear: 0.35 }, { ...STEEL, color: H.white, wear: 0.4 });
    if (a < wall) b.tube(gunwale(SHIP, a, wall, side, 1.17, 0.1, 20), 0.07, 6, { color: H.wood, kind: 'wood', wear: 0.3, ghost: true });
    if (c > wall) { const from = Math.max(a, wall), n = Math.round(((c - from) * LONG) / 1.7), posts = gunwale(SHIP, from, c, side, 0, -0.12, n); posts.forEach((p, k) => { b.tube([p, [p[0], p[1] + 1.05, p[2]]], 0.035, 5, { ...WHITE, ghost: true }, false); if (k) for (const y of [0.38, 0.72, 1.06]) { const q = posts[k - 1]; b.tube([[q[0], q[1] + y, q[2]], [p[0], p[1] + y, p[2]]], y > 1 ? 0.034 : 0.018, 5, { ...WHITE, ghost: true, fine: y < 1 && y > 0.5 }, false); } }); }
    void top; void low;
  }
  for (const [x, y] of PORTS) if (x >= a * LONG && x < c * LONG) for (const side of [1, -1] as const) onHull(b, SHIP, x, y, side, () => { const lit = side > 0 && Math.abs(Math.sin(x * 3.3)) > 0.3; porthole(b, 0.36, lit ? 1 : 0.15); if (lit && side > 0) b.lamp([0, 0, 0.7], 3.4, 0.5); });
  deck(b, SHIP, Math.max(a, 0.02), Math.min(c, 0.985), 0.08, { color: 0x8a7462, kind: 'wood', wear: 0.4 }, 10);
}
export function bow(b: Builder): void {
  skin(b, 0, 0.36);
  // The keel and the stem: a bar of forged steel.
  b.tube([...Array.from({ length: 13 }, (_, k): P3 => { const p = SHIP.at(0, 1 - k / 12); return [p[0] - 0.05, p[1], 0]; }), [20, -0.12, 0], [44, -0.12, 0]], 0.22, 7, { ...STEEL, color: 0x54302b });
  // Hawse pipe, anchor and the chain that nobody ever weighed again.
  onHull(b, SHIP, 16.2, 11.7, 1, () => {
    small(b, fuse(0.1, lathe(outline([[0.42, -0.2], [0.72, -0.2], [0.86, 0.1], [0.74, 0.3], [0.5, 0.26], [0.42, 0.1]])).at(0, 0, 0, 0, Math.PI / 2)), { ...STEEL, color: 0x3d2f2b, wear: 0.4 }, 0.09);
    b.at([0, 0, 0.02], 0, () => b.lathe([[0.45, 0], [0, 0.01]], 14, { color: 0x140c0a, kind: 'plain', ghost: true }), Math.PI / 2);
  });
  const hang = SHIP.at(...SHIP.find(16, 11.7), 1, 0.62);
  const link: Look = { ...STEEL, color: 0x5c3c2e, wear: 0.35 };
  b.at([hang[0], hang[1] + 0.05, hang[2]], 0, () => chain(b, [0, 0, 0], [0.25, -19.2, 0.6], 0.36, link));
  // It came down in a heap, and the market grew around it: children sit there.
  b.at([hang[0] + 0.25, QUAY - CARGO.keel - 0.02, hang[2] + 0.6], 0, () => { for (let k = 0; k < 15; k++) { const a = k * 1.13, r = k < 9 ? 0.72 : 0.36, y = k < 9 ? 0.08 : 0.24; b.at([Math.sin(a) * r, y, Math.cos(a) * r], 0, () => chain(b, [-Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26], [Math.cos(a) * 0.26, 0.04, -Math.sin(a) * 0.26], 0.36, link)); } });
  onHull(b, SHIP, 13.4, 11.9, 1, () => anchor(b, 1.3), true);
  // The mast of the bow, its derricks at rest, the windlass.
  const y = SHIP.deckAt(0.16);
  mast(b, 24, DECK + 0.4, 15, 1);
  b.at([11, y - 0.1, 0], 0, () => { for (const z of [-1.3, 1.3]) b.at([0, 0.7, z], 0, () => { b.at([0, 0, -0.7], 0, () => b.lathe([[0.55, 0], [0.55, 0.12], [0.3, 0.2], [0.3, 1.2], [0.55, 1.3], [0.55, 1.4]], 14, STEEL), Math.PI / 2); }); });
  // Those who live there dry their linen on the deck.
  washing(b, [27, DECK + 3.2, 8.6], [36, DECK + 3, 8.8], [0xd8c8a8, 0xa8483a, 0x7d9db5, 0xe6dccb, 0xc9973f], 0.4);
  for (const x of [27, 36]) balk(b, [x, DECK, 8.7], [x, DECK + 3.3, 8.7], 0.14, 0.14, { color: H.wood, kind: 'wood', wear: 0.3 });
}
export function waist(b: Builder): void { skin(b, 0.36, 0.68); gate(b); pipes(b); hold(b); }
export function stern(b: Builder): void {
  skin(b, 0.68, 1);
  // The transom, the rudder, the shaft without its screw: the other ship has it.
  b.sheet((u, v) => { const p = SHIP.at(1, v, 1), z = (u * 2 - 1) * p[2]; return [p[0] + 0.02, p[1], z] as P3; }, 4, 14, 0.06, { ...STEEL, color: 0x6b2a2a, wear: 0.35 });
  small(b, fuse(0.12, box(2.6, 8.2, 0.42, 0.18).at(LONG - 6.2, 0.1, 0), box(0.5, 9.6, 0.5, 0.2).at(LONG - 7.6, 0.1, 0)).uneven(0.03, 1.2, 3), { ...STEEL, color: 0x7b3a2c, wear: 0.4 }, 0.16);
  b.at([LONG - 12, 3.4, 0], Math.PI / 2, () => b.at([0, 0, -1.4], 0, () => b.lathe([[0, 0], [0.42, 0], [0.42, 2.2], [0.75, 2.3], [0.75, 2.8], [0, 3.1]], 14, { ...STEEL, color: H.brass, wear: 0.3 }), Math.PI / 2));
  mast(b, 101, DECK + 3.4, 11, -1);
}
/** An iron anchor with its stock, its ring at the top, hanging in the plane z = 0. */
export function anchor(b: Builder, s = 1): void {
  const look: Look = { color: 0x4d3b38, kind: 'metal', wear: 0.4 };
  b.at([0, 0, 0.3 * s], 0, () => {
    small(b, fuse(0.12 * s, box(0.36 * s, 2.7 * s, 0.3 * s, 0.1 * s).at(0, -2.5 * s, 0), box(2 * s, 0.44 * s, 0.44 * s, 0.16 * s).at(0, -2.75 * s, 0), box(0.34 * s, 1.5 * s, 0.26 * s, 0.1 * s).at(-0.9 * s, -2.6 * s, 0, 0, 0, 0.18), box(0.34 * s, 1.5 * s, 0.26 * s, 0.1 * s).at(0.9 * s, -2.6 * s, 0, 0, 0, -0.18), ellipsoid(0.3 * s, 0.3 * s, 0.2 * s).at(0, 0.25 * s, 0)).uneven(0.02, 0.6, 4), look, 0.09 * s);
    b.at([0, 0.5 * s, 0], 0, () => b.tube(Array.from({ length: 15 }, (_, k): P3 => { const a = (k / 14) * TAU; return [0, Math.cos(a) * 0.36 * s, Math.sin(a) * 0.36 * s]; }), 0.08 * s, 7, { ...look, ghost: true }, false));
  });
}
/** A mast of steel with its crosstrees and two booms. `way`: where they point along the ship. */
function mast(b: Builder, x: number, y: number, tall: number, way: number): void {
  b.at([x, y - 0.4, 0], 0, () => {
    b.lathe([[0.42, 0], [0.38, tall * 0.5], [0.24, tall], [0, tall + 0.2]], 12, { color: 0xb07a4a, kind: 'metal', wear: 0.3 });
    b.at([0, tall * 0.72, 0], 0, () => b.box(0.3, 0.2, 5.4, { ...STEEL, bevel: 0.03 }));
    for (const z of [-2.2, 2.2]) {
      const end: P3 = [way * tall * 0.62, tall * 0.62 + z * 0.4, z * 1.6]; b.tube([[0.3 * way, 1.4, z * 0.2], end], (t) => 0.17 - 0.05 * Math.abs(t * 2 - 1), 8, { color: 0xc08a3a, kind: 'metal', wear: 0.3 });
      rope(b, end, [0, tall * 0.8, z], 0.1, 0.03, 0x5d4a3c); rope(b, end, [end[0], 1.2, end[2]], 0, 0.025, 0x5d4a3c);
    }
    for (const z of [-1, 1]) for (const dx of [-5, -2.5, 2.5, 5]) rope(b, [0, tall * 0.94, 0], [dx, 0.4, z * 9], 0.15, 0.025, 0x4a3d34);
    b.at([0, tall * 0.5, 0.42], 0, () => shipLamp(b, 1.5, 0.8, 9));
  });
}

// --- The door cut in the side ------------------------------------------------------------------------------------

function gate(b: Builder): void {
  const { x, wide, low, high } = GATE, z = 11.35, w = wide / 2, wood: Look = { color: 0x6b4128, kind: 'wood', wear: 0.25 };
  // The frame that holds what the torch has cut: posts, a lintel, another over it with its braces.
  for (const s of [-1, 1]) { balk(b, [x + s * (w + 0.25), low - 0.4, z], [x + s * (w + 0.05), high + 0.9, z], 0.62, 0.62, wood); balk(b, [x + s * (w - 0.1), high - 1.9, z + 0.1], [x + s * (w - 2), high - 0.1, z + 0.1], 0.3, 0.3, wood); }
  balk(b, [x - w - 0.9, high + 0.55, z + 0.05], [x + w + 0.9, high + 0.55, z + 0.05], 0.66, 0.66, wood);
  balk(b, [x - w - 0.6, high - 1.25, z + 0.12], [x + w + 0.6, high - 1.25, z + 0.12], 0.34, 0.34, wood);
  for (let k = 0; k < 8; k++) { const px = x - w + ((k + 0.5) / 8) * wide; balk(b, [px, high - 1.1, z + 0.1], [px, high + 0.1, z + 0.1], 0.18, 0.18, wood); }
  // The piece of hull that was there, hung as a porch.
  b.sheet((u, v) => [x - w - 0.7 + u * (wide + 1.4), high + 1.75 - v * 0.75, z - 0.1 + v * 3], 12, 3, 0.05, { ...STEEL, color: 0x7c2b2c, wear: 0.4 }, { ...STEEL, color: H.rust });
  for (const s of [-1, 1]) { balk(b, [x + s * (w + 0.4), high - 0.9, z + 0.2], [x + s * (w + 0.4), high + 0.95, z + 2.8], 0.22, 0.22, wood); }
  bulbs(b, [x - w, high + 0.75, z + 2.7], [x + w, high + 0.75, z + 2.7], { sag: 0.5, each: 0.9, level: 0.45, reach: 7, size: 1.2 });
  for (const s of [-1, 1]) b.at([x + s * (w + 0.35), high - 1.2, z + 0.75], 0, () => shipLamp(b, 1.7, 0.8, 9));
  // Chevron of the harbour, on a cloth as tall as a house.
  onHull(b, SHIP, 52.4, 14.2, 1, () => { const wide = 2.5, tall = 6.4; b.at([0, 0.2, 0.35], 0, () => { b.tube([[-wide * 0.62, 0, 0], [wide * 0.62, 0, 0]], 0.07, 6, { color: H.wood, kind: 'wood', ghost: true });
    b.sheet((u, v) => { const x = (0.5 - u) * wide, y = -v * tall * (1 - 0.13 * (1 - Math.abs(u * 2 - 1))) ; return [x, y, 0.1 + 0.14 * Math.sin(v * 5 + u * 3) * v]; }, 14, 40, 0.02, { color: 0xa03028, kind: 'cloth', wear: 0.15, ghost: true }, undefined, (u, v) => { const y = v * tall - Math.abs(u - 0.5) * -1.5, c = 0xa03028; for (const at of [2.1, 3.5]) if (Math.abs(y - at - 0.75 + 1.5 * Math.abs(u - 0.5) * 2 * 0.5) < 0.34) return 0xe3a93c; return Math.abs(u - 0.5) > 0.455 ? 0xd9a441 : c; }); }); }, true);
}
/** Water of the whole town, in and out by the side: it comes from the copper sheets on the deck. */
function pipes(b: Builder): void {
  const y0 = GATE.low, z = 12.1;
  // To the right of the door: out of the hull, down to the landing, away under it.
  main(b, [[69.5, 7.4, 10.4], [69.5, 7.4, 12.6], [69.5, 1.6, 12.6], [69.5, 1.6, 15], [69.5, 0.2, 15]], 0.56, { every: 2.6 });
  main(b, [[72.4, 5.6, 10.4], [72.4, 5.6, 12.2], [72.4, 2.7, 12.2], [70, 2.7, 12.4]], 0.38, { every: 2.4 });
  // To the left, toward the water house.
  main(b, [[55.2, 5.2, 10.4], [55.2, 5.2, 12.4], [55.2, y0 + 0.3, 12.4], [50.2, -1.2, 12.9], [47.4, -1.2, 13.2]], 0.5, { every: 2.4 });
  for (const [x, y] of [[69.5, 7.4], [72.4, 5.6], [55.2, 5.2]] as P2[]) flange(b, [x, y, 11.05], new THREE.Vector3(0, 0, 1), 0.5, { color: H.brass, kind: 'metal', wear: 0.3 });
}

// --- The hold, where ships' things become houses' things ----------------------------------------------------------

function hold(b: Builder): void {
  const { x, wide, floor, deep, high } = GATE, z1 = 11, z0 = z1 - deep, w = wide / 2 + 2.4, wood: Look = { color: 0x7a5236, kind: 'wood', wear: 0.35 };
  for (let k = 0; k < 22; k++) { const a = x - w + (k / 22) * w * 2; b.at([a + w / 22, floor, (z0 + z1 + 0.6) / 2], 0, () => b.at([0, -0.14, 0], 0, () => b.box((w * 2) / 22 - 0.02, 0.14 + b.between(-0.012, 0.012), deep + 0.8, { ...wood, color: tinted(b, 0x80583c, 0.1), bevel: 0.012 }))); }
  // Bulkheads with their ribs; the light of the lamps on old red lead.
  const wall = (from: P2, to: P2) => { const long = Math.hypot(to[0] - from[0], to[1] - from[1]), yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]), n = Math.round(long / 2.4); b.at([from[0], floor, from[1]], yaw, () => { for (let k = 0; k < n; k++) for (let r = 0; r < 3; r++) b.sheet((u, v) => [((k + u) / n) * long, (r + v) * 3, 0.02 * (r % 2)], 1, 1, 0.04, { ...STEEL, color: tinted(b, [0xa8583c, 0xcf9468, 0xe0b888][r], 0.09), wear: 0.08 }); for (let k = 0; k <= n; k++) b.at([(k / n) * long, 0, 0.16], 0, () => b.box(0.14, 9, 0.3, { ...STEEL, color: 0x8a5240, bevel: 0.02 })); }); };
  wall([x - w, z1 - 0.8], [x - w, z0]); wall([x - w, z0], [x + w, z0]); wall([x + w, z0], [x + w, z1 - 0.8]);
  for (let k = 0; k < 5; k++) balk(b, [x - w, floor + 8.6, z1 - 2 - k * 3.4], [x + w, floor + 8.6, z1 - 2 - k * 3.4], 0.34, 0.5, wood);
  b.sheet((u, v) => [x - w + u * w * 2, floor + 9, z0 + (1 - v) * deep], 4, 4, 0.08, { ...STEEL, color: 0x5d3a30 }, { ...STEEL, color: 0x7a4c3c });
  // Ribs of the ship, left as arches.
  for (let k = 0; k < 4; k++) { const z = z1 - 2.6 - k * 4, n = 14; for (const s of [-1, 1]) b.tube(Array.from({ length: n + 1 }, (_, i): P3 => { const v = i / n; return [x + s * (w - 0.35 - (w * 0.75) * Math.max(0, (v - 0.45) / 0.55) ** 2.2), floor + 8.7 * Math.sin((Math.min(1, v * 1.06) * Math.PI) / 2), z]; }), 0.2, 7, { ...STEEL, color: 0x6f3f30 }); }
  // A travelling beam, its hoist, the engine it has lifted an inch off its blocks: it will be a mill.
  const crane: Look = { color: H.crane, kind: 'metal', wear: 0.15 };
  for (const s of [-1, 1]) balk(b, [x + s * (w - 0.6), floor + 6.4, z1 - 1], [x + s * (w - 0.6), floor + 6.4, z0 + 0.6], 0.3, 0.42, crane);
  balk(b, [x - w + 0.5, floor + 6.8, 4.6], [x + w - 0.5, floor + 6.8, 4.6], 0.4, 0.6, crane);
  b.at([x + 0.6, floor + 6.2, 4.6], 0, () => { b.box(1, 0.55, 0.7, { ...STEEL, color: 0x3f5560, bevel: 0.04 }); for (const s of [-1, 1]) b.at([s * 0.3, 0.62, -0.4], 0, () => b.lathe([[0, 0], [0.17, 0], [0.17, 0.8], [0, 0.8]], 12, { ...STEEL, color: 0x3f5560, ghost: true }), Math.PI / 2); });
  for (const s of [-1, 1]) chain(b, [x + 0.6 + s * 0.1, floor + 6.2, 4.6], [x + 0.6 + s * 1.15, floor + 2.95, 4.6], 0.12);
  b.at([x + 0.6, floor + 0.62, 4.6], 0.22, () => engine(b));
  for (const dx of [-0.9, 1.9]) b.at([x + dx, floor, 4.6], 0.22, () => b.box(0.4, 0.55, 1.5, { ...wood, bevel: 0.03 }));
  // The long bench by the door, its tools on the wall, each in the outline of itself.
  b.at([x - w + 0.75, floor, 7.4], Math.PI / 2, () => { bench(b, 4.8); b.at([0, 1.35, -0.42], 0, () => tools(b)); });
  b.at([x + w - 0.8, floor, 7.6], -Math.PI / 2, () => bench(b, 3)); b.at([x + w - 1.2, floor, 0.4], -Math.PI / 2, () => bench(b, 2.8));
  // Blades of propellers in a heap: they become signs, doors, shields against the sun.
  for (let k = 0; k < 6; k++) b.at([x + w - 1.5 - 0.17 * k, floor + 0.1, 4.0 - 0.32 * k], -0.9 + 0.12 * k, () => b.sheet((u, v) => { const s = (v - 0.5) * 1.15 * Math.sin(Math.min(1, u * 0.95 + 0.1) * 2.75); return [s, u * 2.3, 0.35 * (v - 0.5) * (1 - u) + 0.1 * Math.sin(u * 3)]; }, 9, 6, 0.045, { color: tinted(b, [0xb08a4a, 0x8a6a3a, 0x7fa08a][k % 3], 0.1), kind: 'copper', wear: 0.3, ghost: k > 0 }), -0.34);
  // Half a floor at the back: somebody sleeps over the engines.
  b.at([x, floor + 3.7, z0 + 1.7], 0, () => { b.box(w * 2 - 0.4, 0.14, 3.2, { ...wood, bevel: 0.02 }); fence(b, Array.from({ length: 7 }, (_, k): P3 => [-w + 0.4 + (k * (w * 2 - 0.8)) / 6, 0.14, 1.5]), 0.85, wood); b.at([2.8, 0.14, -0.7], 0, () => { b.box(2.1, 0.45, 0.95, { ...wood, bevel: 0.03 }); b.at([0, 0.45, 0], 0, () => small(b, box(2, 0.2, 0.9, 0.08).uneven(0.03, 0.4, 3), { color: 0x8f3026, kind: 'cloth', wear: 0.1 }, 0.06)); }); b.at([2.6, 1.2, -1.5], 0, () => { b.box(1.2, 0.9, 0.08, { color: 0x7a4c30, kind: 'wood', bevel: 0.02 }); b.at([0, 0.12, 0.05], 0, () => b.box(1, 0.66, 0.05, { color: 0xff8a30, kind: 'lamp', glow: 0.48, bevel: 0.01 })); b.lamp([0, 0.4, 0.9], 5, 0.7); }); });
  for (const px of [x - 4.4, x + 4.4]) balk(b, [px, floor, z0 + 3.1], [px, floor + 3.7, z0 + 3.1], 0.26, 0.26, wood);
  b.at([x - 1.4, floor, z0 + 3.4], 0, () => { for (const s of [-0.3, 0.3]) balk(b, [s, 0, 0.9], [s, 4.4, 0], 0.08, 0.1, wood); for (let k = 1; k < 13; k++) b.at([0, k * 0.3, 0.9 - k * 0.0615], 0, () => b.box(0.6, 0.05, 0.07, { ...wood, ghost: true })); });
  for (const px of [x - 4, x + 1.8]) b.at([px, floor, z0 + 0.7], 0, () => rack(b, 3.6, 2.4));
  // Each lamp from its beam. Where feet and oil have passed, the floor is black.
  for (let k = 0; k < 5; k++) { const px = x - 3.4 + k * 1.7, z = z1 - 2 - [0, 1, 0, 1, 2][k] * 3.4, y = floor + 4.5 - 0.35 * (k % 2); b.tube([[px, y, z], [px, floor + 8.1, z]], 0.02, 4, { color: 0x2c2320, kind: 'plain', ghost: true }, false); b.at([px, y, z], 0, () => shipLamp(b, 1.5, 0.75, 8)); }
  for (const [dx, dz, r] of [[0, 8.6, 1.5], [0.3, 6.6, 1.2], [0.8, 4.2, 1.9], [-2.5, 7.6, 1]]) b.at([x + dx, floor + 0.008, dz], dx, () => b.sheet((u, v) => { const a = v * TAU, q = u * r * (0.8 + 0.25 * noise(Math.cos(a) * 1.5, Math.sin(a) * 1.5, r)); return [Math.sin(a) * q, 0, Math.cos(a) * q * 0.7]; }, 4, 32, 0.002, { color: 0x5a3d2a, kind: 'wood', wear: 0, ghost: true }, undefined, (u) => mixed(0x4a3022, 0x80583c, smooth(0.35, 1, u))));
  for (const [dx, dz] of [[-3, 8], [3, 8], [0, 2]]) b.lamp([x + dx, floor + 4, dz], 11, 1);
  yard(b);
  for (const [px, pz] of [[x + 3.4, 9.4], [x + 4.0, 8.9]] as P2[]) b.at([px, floor, pz], b.random(), () => barrel(b, 0.9, 0.34));
  b.at([x + 2.9, floor, 8.2], 0, () => coil(b, 0.5, 6, 0.045));
}
/** The rest of the yard: a boat that somebody is making whole again, wheels on the wall, sails to dry, a string of bulbs. */
function yard(b: Builder): void {
  const { x, wide, floor } = GATE, w = wide / 2 + 2.4, wood: Look = { color: 0x9a6a42, kind: 'wood', wear: 0.2 };
  // Half her planks are new.
  b.at([x - 3.9, floor, 1.6], 1.32, () => { for (const s of [-1.1, 1.1]) { b.at([s, 0, 0], 0, () => { b.box(0.14, 0.72, 0.14, { ...wood, bevel: 0.02 }); for (const z of [-0.5, 0.5]) balk(b, [0, 0, z], [0, 0.72, z * 0.3], 0.09, 0.11, wood); b.at([0, 0.68, 0], 0, () => b.box(0.16, 0.12, 1.3, { ...wood, bevel: 0.02 })); }); } b.at([0, 0.76, 0], 0, () => boat(b, { long: 4.2, beam: 1.5, deep: 0.7, paint: 0xc9925a, band: 0x5f9a92, tired: 0.12, thwarts: 2 })); b.lamp([0, 2.6, 0], 5, 0.8); });
  // Wheels of machines, by size, on the wall that everybody sees on coming in.
  const cog = (r: number, color: number) => { const own: Look = { color, kind: 'metal', wear: 0.12 }; b.lathe([[r * 0.78, 0], [r, 0], [r, 0.12], [r * 0.78, 0.12], [r * 0.78, 0]], 30, own); b.lathe([[0.03, -0.02], [r * 0.24, -0.02], [r * 0.24, 0.16], [0.03, 0.16]], 14, own); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; b.tube([[Math.cos(a) * r * 0.2, 0.06, Math.sin(a) * r * 0.2], [Math.cos(a) * r * 0.82, 0.06, Math.sin(a) * r * 0.82]], r * 0.06, 6, { ...own, ghost: true }, false); } const n = Math.round(r * 26); for (let k = 0; k < n; k++) { const a = (k / n) * TAU; b.at([Math.cos(a) * r * 1.04, 0, Math.sin(a) * r * 1.04], -a, () => b.box(r * 0.13, 0.12, (r * TAU) / n / 2.1, { ...own, ghost: true, bevel: 0.01 })); } };
  for (const [z, y, r, c] of [[6.4, 4.2, 1.25, 0xb8863a], [4.0, 5.3, 0.8, 0x4f7a74], [3.7, 3.3, 0.7, 0x9a4a34], [1.6, 4.4, 1.0, 0x5c6a7a]] as const) b.at([x + w - 0.36, floor + y, z], -Math.PI / 2, () => b.at([0, 0, 0], 0, () => cog(r, c), Math.PI / 2));
  // Sails hauled up to dry under the beams: what the wind had left of them serves for the awnings of the market.
  for (const [px, z, long, c] of [[x - 4.6, -1.4, 3.4, 0xe2cfa6], [x + 2.6, -2.2, 3.8, 0xb5533c]] as const) { balk(b, [px - long / 2, floor + 8, z], [px + long / 2, floor + 8, z], 0.12, 0.12, wood); b.sheet((u, v) => { const e = 1 - 0.34 * v; return [px + (u - 0.5) * long * e, floor + 7.9 - v * 3.2 - 0.2 * Math.sin(u * Math.PI) * v, z + 0.22 * Math.sin(u * 8 + v * 2) * (0.3 + v)]; }, 16, 10, 0.02, { color: c, kind: 'cloth', wear: 0.15, ghost: true }, undefined, (u, v) => (Math.abs(((u * 4) % 1) - 0.5) > 0.47 ? mixed(c, 0x6b4a30, 0.5) : mixed(c, 0xf0e0c0, 0.2 * Math.max(0, noise(u * 4, v * 4, 2))))); }
  bulbs(b, [x - w + 0.7, floor + 6.1, 9.6], [x + w - 0.7, floor + 6.1, 9.6], { sag: 0.9, each: 0.95, level: 0.5, reach: 6, size: 1.1 }); bulbs(b, [x - w + 0.7, floor + 6.3, 1.2], [x + w - 0.7, floor + 6.3, 1.2], { sag: 0.8, each: 1.05, level: 0.45, reach: 6, size: 1.1 });
  // Where one drinks at the end of the day: a drum, three seats, the pot that never leaves the fire.
  b.at([x + 4.6, floor, 1.4], 0.3, () => { barrel(b, 0.85, 0.42); b.at([0, 0.85, 0], 0, () => { b.lathe([[0, 0], [0.12, 0], [0.15, 0.1], [0.11, 0.2], [0.05, 0.23], [0, 0.25]], 14, { color: 0x4668ae, kind: 'metal', ghost: true }); for (const a of [0.4, 2.2, 4.4]) b.at([Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27], 0, () => b.lathe([[0.04, 0], [0.05, 0.09], [0.042, 0.09], [0, 0.02]], 9, { color: 0xe6dccb, kind: 'terracotta', ghost: true })); }); for (const a of [0.2, 2.4, 4.3]) b.at([Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05], a, () => small(b, box(0.42, 0.42, 0.4, 0.04), { color: tinted(b, 0xa5733f, 0.12), kind: 'wood', wear: 0.2 }, 0.06)); });
}
/** What hangs over the bench, and the paint around each: one sees at once what has been borrowed. */
function tools(b: Builder): void {
  b.at([0, 0.62, 0], 0, () => b.box(4.4, 1.35, 0.05, { color: 0xc9b08a, kind: 'wood', wear: 0.2, bevel: 0.01 }));
  const iron: Look = { color: 0x4a4648, kind: 'metal', wear: 0.2, ghost: true }, haft: Look = { color: 0x9a6a40, kind: 'wood', wear: 0.2, ghost: true };
  for (let k = 0; k < 9; k++) b.at([-1.9 + k * 0.47, 1.85, 0.06], 0, () => { const gone = k === 3 || k === 7, l = 0.55 + 0.3 * ((k * 5) % 3) / 2, turn = k % 2;
    b.at([0, -l / 2 - 0.02, 0], 0, () => b.box(turn ? 0.36 : 0.2, l + 0.1, 0.006, { color: 0x8a3a2c, kind: 'plain', ghost: true, bevel: 0 })); if (gone) return;
    b.tube([[0, 0.02, 0.03], [0, -l * 0.72, 0.03]], 0.022, 6, haft); if (turn) b.at([0, -l * 0.8, 0.03], 0, () => b.box(0.28, 0.12, 0.08, { ...iron, bevel: 0.015 })); else { b.tube([[0, -l * 0.7, 0.03], [0, -l, 0.03]], 0.028, 6, iron); b.tube(Array.from({ length: 8 }, (_, i): P3 => { const a = (i / 7) * 4.6 - 0.75; return [Math.cos(a) * 0.075, -l - 0.05 + Math.sin(a) * -0.075, 0.03]; }), 0.024, 5, iron); } });
}
/** An old engine of three cylinders, one side open: rods, a crank, a flywheel with its spokes. */
function engine(b: Builder): void {
  const cast: Look = { color: 0x4f6b62, kind: 'metal', wear: 0.12 }, bright: Look = { color: 0xb9ada0, kind: 'metal', wear: 0.08, ghost: true };
  small(b, carve(0.05, fuse(0.08, box(3.4, 0.5, 1.4, 0.12), box(3.1, 1.5, 1, 0.12)), box(2.7, 0.86, 1.2, 0.1).at(0, 0.42, 0.7)).uneven(0.015, 0.9, 2), cast, 0.08);
  b.tube([[-1.75, 0.8, 0.1], [2.1, 0.8, 0.1]], 0.085, 8, bright);
  for (const [x, a] of [[-0.95, 0.3], [0, 2.4], [0.95, 4.5]]) { const y = 0.8 + 0.24 * Math.cos(a), z = 0.1 + 0.24 * Math.sin(a); b.at([x, (0.8 + y) / 2 - 0.2, (0.1 + z) / 2], 0, () => b.box(0.14, 0.44, 0.3, { ...bright, color: 0x8a7a6c, bevel: 0.03 })); b.tube([[x, y, z], [x, 1.62, 0.1]], 0.055, 7, bright); b.at([x, 1.48, 0], 0, () => { b.lathe([[0.4, 0], [0.4, 0.72], [0.48, 0.76], [0.48, 0.88], [0.2, 0.96], [0, 0.98]], 16, { ...cast, color: x ? 0x5d7a6e : H.brass }); for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; b.at([Math.cos(q) * 0.42, 0.88, Math.sin(q) * 0.42], 0, () => b.lathe([[0.04, 0], [0.04, 0.05], [0, 0.06]], 6, { ...bright, fine: true })); } b.tube([[0, 0.7, -0.42], [0, 0.7, -0.62], [0, -0.1, -0.7]], 0.07, 7, { color: H.brass, kind: 'copper', ghost: true }); }); }
  b.tube([[-1.3, 1.38, -0.7], [1.3, 1.38, -0.7], [1.75, 1.38, -0.7], [1.75, 2.1, -0.7]], 0.1, 8, { color: H.brass, kind: 'copper', ghost: true });
  b.at([2.1, 0.8, 0.1], Math.PI / 2, () => { b.tube(Array.from({ length: 29 }, (_, k): P3 => [Math.cos((k / 28) * TAU) * 0.95, Math.sin((k / 28) * TAU) * 0.95, 0]), 0.1, 7, { color: H.wine, kind: 'metal', wear: 0.12 }, false); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; b.tube([[0, 0, 0], [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0]], 0.05, 6, { color: H.wine, kind: 'metal', wear: 0.12, ghost: true }, false); } b.at([0, 0, -0.14], 0, () => b.lathe([[0.18, 0], [0.18, 0.28], [0, 0.3]], 12, bright), Math.PI / 2); });
}
function bench(b: Builder, w = 2.8): void {
  const wood: Look = { color: 0x8a6040, kind: 'wood', wear: 0.2 }, h = w / 2 - 0.15;
  b.at([0, 0.72, 0], 0, () => b.box(w, 0.1, 0.85, { ...wood, bevel: 0.02 })); for (const x of w > 3.5 ? [-h, 0, h] : [-h, h]) for (const z of [-0.33, 0.33]) b.at([x, 0, z], 0, () => b.box(0.12, 0.72, 0.12, { ...wood, bevel: 0.015 })); b.at([0, 0.2, 0], 0, () => b.box(w - 0.2, 0.05, 0.7, { ...wood, bevel: 0.01 }));
  for (let x = -h + 0.3, k = 0; x < h; x += b.between(0.55, 0.95), k++) { b.at([x, 0.82, b.between(-0.12, 0.15)], b.random(), () => { const what = (k * 7 + Math.round(w)) % 5; if (what === 0) jar(b, 0.4, 0xb8744a, 'none'); else if (what === 1) small(b, fuse(0.03, box(0.5, 0.1, 0.18, 0.03), box(0.16, 0.26, 0.2, 0.03)), { color: 0x4f6b62, kind: 'metal' }, 0.035); else if (what === 2) cone(b, 0.2, 0.14, 0x9a6a4a); else if (what === 3) b.lathe([[0.1, 0], [0.22, 0], [0.22, 0.09], [0.1, 0.09]], 14, { color: H.brass, kind: 'copper', ghost: true }); else b.box(0.4, 0.22, 0.28, { ...wood, color: 0x8f3026, bevel: 0.02, ghost: true }); }); if (k % 2) b.at([x, 0.25, 0], k, () => b.box(0.45, 0.32, 0.36, { ...wood, color: tinted(b, 0xa5733f, 0.1), bevel: 0.015, ghost: true })); }
  b.at([w * 0.2, 2.0, 0.1], 0, () => { b.tube([[0, 0, 0], [0, 0.8, 0], [0, 1.1, -0.3]], 0.02, 4, { color: 0x2c2320, kind: 'plain', ghost: true }, false); shipLamp(b, 1, 0.6, 4.5); });
}
/** Shelves and what waits on them. */
export function rack(b: Builder, w = 3, h = 2.4): void {
  const wood: Look = { color: 0x74492e, kind: 'wood', wear: 0.35 }, rows = Math.round(h / 0.75);
  for (const x of [-w / 2, 0, w / 2]) for (const z of [-0.2, 0.2]) b.at([x, 0, z], 0, () => b.box(0.075, h + b.between(-0.04, 0.1), 0.075, { ...wood, color: tinted(b, 0x74492e, 0.12), bevel: 0.01 }));
  for (const s of [-1, 1]) balk(b, [s * w * 0.5, 0.25, -0.24], [s * w * 0.03, h - 0.12, -0.24], 0.05, 0.08, { ...wood, ghost: true });
  for (let r = 0; r < rows; r++) { const y = 0.12 + r * 0.75; b.at([0, y, 0], 0, () => b.box(w, 0.05, 0.5, { ...wood, bevel: 0.01, color: tinted(b, 0x82563a, 0.1) })); for (let x = -w / 2 + 0.25; x < w / 2 - 0.15; ) { const s = b.between(0.24, 0.5); if (b.random() < 0.8) b.at([x + s * 0.3, y + 0.05, b.between(-0.06, 0.06)], b.random() * 3, () => (b.random() < 0.65 ? jar(b, s, b.pick([H.jar, 0xb8744a, H.verdigris, 0xc9a66a, 0x8f3026]), b.random() < 0.5 ? 'cloth' : 'wood') : barrel(b, s, s * 0.36))); x += s * 0.85; } }
}

// --- What stands on the deck -------------------------------------------------------------------------------------

/** Walls of white sheets around a rounded plan, plate after plate. y from 0 to `h`. */
function quarters(b: Builder, x0: number, x1: number, half: number, h: number, { lit = 0.6, round = 1.4, ports = false, each = 2.3, color = H.white as number }: { lit?: number; round?: number; ports?: boolean; each?: number; color?: number } = {}): void {
  const line: P2[] = [], corner = (cx: number, cz: number, a: number) => { for (let k = 0; k <= 4; k++) { const t = a + (k / 4) * (Math.PI / 2); line.push([cx + Math.cos(t) * round, cz + Math.sin(t) * round]); } };
  corner(x1 - round, half - round, 0); corner(x0 + round, half - round, Math.PI / 2); corner(x0 + round, -half + round, Math.PI); corner(x1 - round, -half + round, Math.PI * 1.5); line.push(line[0]);
  const far = [0]; for (let k = 1; k < line.length; k++) far.push(far[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  const long = far[far.length - 1], at = (s: number): [P2, P2] => { let k = 0; while (k + 2 < far.length && far[k + 1] < s) k++; const f = (s - far[k]) / (far[k + 1] - far[k] || 1), p = line[k], q = line[k + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [[lerp(p[0], q[0], f), lerp(p[1], q[1], f)], [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]]; };
  const n = Math.round(long / each);
  for (let k = 0; k < n; k++) {
    const s0 = (k / n) * long, s1 = ((k + 1) / n) * long, hue = tinted(b, color, 0.07), out = (k % 2) * 0.02, seed = b.random() * 50, straight = Math.abs(at((s0 + s1) / 2)[1][1]) > 0.99 || Math.abs(at((s0 + s1) / 2)[1][0]) > 0.99;
    // Rust comes from the top and from the feet: where water stood.
    b.sheet((u, v) => { const [[x, z], [nx, nz]] = at(lerp(s1, s0, u)); return [x - nx * out, v * h, z - nz * out]; }, straight ? 4 : 5, 5, 0.03, { color: hue, kind: 'metal', wear: 0.1 }, undefined, (u, v) => { const streak = Math.max(0, noise(u * 5, 0, seed)) * smooth(0.1, 1, v) ** 2 + 0.6 * smooth(0.22, 0, v) * (0.6 + 0.4 * noise(u * 4, 2, seed)); return mixed(hue, 0x8f5638, Math.min(0.75, streak * 0.8)); });
    const [[x, z], [nx, nz]] = at((s0 + s1) / 2), out2 = -1;
    if (!straight || k % 5 === 3) continue;
    const on = b.random() < lit;
    b.at([x + nx * out2 * -0.0 - nx * 0.05, h * 0.6, z - nz * 0.05], Math.atan2(-nx, -nz), () => (ports ? porthole(b, 0.24, on ? 1 : 0.1) : window(b, 0.62, 0.8, on)));
    if (on && k % 2 && z > 0) b.lamp([x - nx * 0.6, h * 0.6, z - nz * 0.6], 3.5, 0.45);
  }
}
/** A square window of a ship in its frame. */
function window(b: Builder, w: number, h: number, on: boolean): void {
  b.at([0, -h / 2, 0], 0, () => { for (const s of [-1, 1]) b.at([s * (w / 2 + 0.03), -0.05, 0.02], 0, () => b.box(0.07, h + 0.1, 0.08, { color: 0x7a5236, kind: 'wood', ghost: true, bevel: 0.01 })); for (const y of [-0.06, h - 0.01, h * 0.5]) b.at([0, y, 0.02], 0, () => b.box(w + 0.1, 0.06, 0.07, { color: 0x7a5236, kind: 'wood', ghost: true, bevel: 0.01 })); });
  b.sheet((u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0.015], 1, 1, 0.01, { color: on ? 0xf6bd62 : 0x33474e, kind: 'glass', glow: on ? 1 : 0.05, ghost: true });
}
/** A deck that overhangs its house, on stanchions, with its rail. */
function gallery(b: Builder, x0: number, x1: number, half: number, y: number, under: number, rail = true): void {
  b.at([(x0 + x1) / 2, y, 0], 0, () => b.box(x1 - x0, 0.16, half * 2, { color: 0xcdbfa8, kind: 'metal', wear: 0.3, bevel: 0.03 }, 0.8));
  b.at([(x0 + x1) / 2, y + 0.16, 0], 0, () => b.box(x1 - x0 - 0.3, 0.03, half * 2 - 0.3, { color: 0x8f7257, kind: 'wood', wear: 0.4 }, 0.8));
  const line: P3[] = [], n = Math.round((x1 - x0) / 2.1), m = Math.max(2, Math.round((half * 2) / 2.1));
  for (let k = 0; k <= n; k++) line.push([lerp(x0 + 0.2, x1 - 0.2, k / n), y, half - 0.12]);
  for (let k = 1; k < m; k++) line.push([x1 - 0.2, y, lerp(half - 0.12, -half + 0.12, k / m)]);
  for (let k = n; k >= 0; k--) line.push([lerp(x0 + 0.2, x1 - 0.2, k / n), y, -half + 0.12]);
  for (let k = m - 1; k > 0; k--) line.push([x0 + 0.2, y, lerp(half - 0.12, -half + 0.12, k / m)]);
  line.push(line[0]);
  line.forEach((p, k) => { if (!k) return; const q = line[k - 1]; if (rail) { b.tube([[p[0], y + 0.16, p[2]], [p[0], y + 1.12, p[2]]], 0.035, 5, { ...WHITE, ghost: true }, false); for (const h of [0.5, 0.8, 1.12]) b.tube([[q[0], y + h, q[2]], [p[0], y + h, p[2]]], h > 1 ? 0.035 : 0.018, 5, { ...WHITE, ghost: true, fine: h === 0.8 }, false); } if (under && k % 2) b.tube([[p[0], y - under, p[2]], [p[0], y, p[2]]], 0.055, 6, { ...WHITE, ghost: true }, false); });
}
/** A boat for those who believed it would still serve, under its cloth, between two davits. */
function davits(b: Builder, x: number, y: number, z: number, cloth: number): void {
  b.at([x, y, z], 0, () => {
    small(b, fuse(0.3, ellipsoid(3.1, 0.95, 1.1).at(0, 0.95, 0)), (_x, py) => (py > 1.15 ? { color: cloth, kind: 'cloth' } : { color: 0xe0d4c0, kind: 'wood', wear: 0.35 }), 0.16);
    for (const s of [-1, 1]) b.tube([[s * 2.4, -0.1, -1.5], [s * 2.4, 2.1, -1.4], [s * 2.4, 2.8, -0.8], [s * 2.4, 2.8, 0], [s * 2.4, 2.2, 0.05]], 0.09, 7, { ...WHITE, ghost: true });
  });
}
/** Where the wind went down to the engines. */
function cowl(b: Builder, x: number, y: number, z: number, s = 1, yaw = 0): void {
  b.at([x, y, z], yaw, () => { b.lathe([[0.34 * s, 0], [0.34 * s, 1.5 * s]], 12, { ...WHITE }); small(b, ellipsoid(0.62 * s, 0.6 * s, 0.62 * s).at(0, 1.8 * s, 0), WHITE, 0.12 * s); b.at([0, 1.85 * s, 0.4 * s], 0, () => b.lathe([[0.5 * s, 0], [0.66 * s, 0.34 * s], [0.6 * s, 0.36 * s], [0.1, 0.1]], 14, { color: 0xa8402f, kind: 'metal', wear: 0.2 }), Math.PI / 2); }, 0, 0);
}
export function decks(b: Builder): void {
  const y1 = DECK, y2 = y1 + 3, y3 = y2 + 2.9, y4 = y3 + 2.9;
  b.at([0, y1 - 0.1, 0], 0, () => quarters(b, 45, 109, 8, 3.1, { ports: true, lit: 0.7 }));
  gallery(b, 43.6, 110.5, 9.9, y2, 2.9);
  b.at([0, y2 + 0.16, 0], 0, () => quarters(b, 47, 80, 6.6, 2.8, { lit: 0.75 }));
  b.at([0, y2 + 0.16, 0], 0, () => quarters(b, 87, 105, 6.4, 2.8, { lit: 0.6 }));
  gallery(b, 45.8, 81.4, 8.3, y3, 2.8); gallery(b, 85.8, 106.4, 8, y3, 2.8);
  b.at([0, y3 + 0.16, 0], 0, () => quarters(b, 49, 61.5, 5.6, 2.8, { lit: 0.9, each: 1.5 }));
  gallery(b, 47.6, 63.4, 9.2, y4, 0);
  // The wheelhouse, all windows, where the harbour master has her breakfast.
  b.at([0, y4 + 0.16, 0], 0, () => quarters(b, 50, 57.5, 3.6, 2.5, { lit: 1, each: 1.15, color: 0xdcc7a4 }));
  b.at([53.8, y4 + 2.66, 0], 0, () => b.box(9, 0.2, 8.6, { color: 0x8f3026, kind: 'metal', wear: 0.3, bevel: 0.05 }, 1.2));
  // The funnel: hoops of paint, the rust that comes from its lip.
  const FX = 71, FY = y3 + 0.1, tall = 17, r = 4.9;
  b.at([FX, FY, 0], 0, () => {
    const colors: [number, number][] = [[0.3, 0xe2d6c4], [0.5, 0x3c4f78], [0.7, 0xe2d6c4], [0.9, 0xa3332c], [1.1, 0x3a2b28]];
    for (let row = 0; row < 10; row++) for (let k = 0; k < 12; k++) {
      const a0 = ((k + (row % 2) * 0.5) / 12) * TAU, a1 = a0 + TAU / 12, v0 = row / 10, v1 = (row + 1) / 10, hue = tinted(b, colors.find(([v]) => (v0 + v1) / 2 < v)![1], 0.09), out = (row % 2) * 0.04, seed = row * 13 + k;
      b.sheet((u, v) => { const a = lerp(a0, a1, u), h = lerp(v0, v1, v), own = r * (1.06 - 0.1 * h) + out + (h > 0.93 ? 0.16 : 0); return [Math.sin(a) * own * 1.06 - h * 1.5 * -1, h * tall, Math.cos(a) * own]; }, 3, 3, 0.06, { color: hue, kind: 'metal', wear: 0.2 }, { color: 0x2a1f1c, kind: 'metal' }, (u, v) => { const h = lerp(v0, v1, v), a = lerp(a0, a1, u); return mixed(hue, 0x5d3526, Math.min(0.85, Math.max(0, noise(a * 5, h * 0.8, 3)) * smooth(0.25, 1, h) + 0.25 * Math.max(0, noise(a * 9, h * 5, seed)))); });
    }
    for (const h of [0.32, 0.52, 0.72, 0.92]) b.at([h * 1.5, h * tall, 0], 0, () => b.lathe([[r * (1.06 - 0.1 * h) * 1.03, -0.1], [r * (1.06 - 0.1 * h) * 1.03 + 0.12, 0], [r * (1.06 - 0.1 * h) * 1.03, 0.1]], 28, { ...STEEL, color: 0x5d3a30, ghost: true }));
    // A steam pipe along it, a ladder, two stays.
    b.tube([[-r * 1.05, 0, 0.8], [-r * 0.98 + 0.9, tall * 0.7, 0.8], [-r * 0.98 + 1.4, tall * 1.06, 0.8]], 0.24, 8, { color: H.copper, kind: 'copper', wear: 0.2 });
    for (const s of [-1, 1]) for (const dx of [-9, 9]) rope(b, [1.2, tall * 0.88, s * r], [dx, -2.6, s * 7.6], 0.2, 0.035, 0x4a3d34);
  });
  b.at([FX, y3 + 0.16, 0], 0, () => small(b, fuse(0.4, box(13, 1.6, 10, 0.5)), { ...WHITE, color: 0xd9cbb4 }, 0.35));
  for (const [x, z, h] of [[79, 3, 7.5], [84, -2, 5], [91, 3.4, 6.4]] as const) b.at([x, y2 + 2.8, z], 0, () => { b.lathe([[0.55, 0], [0.5, h * 0.9], [0.62, h * 0.92], [0.6, h], [0.42, h]], 14, { color: x > 85 ? 0x8f3b2c : 0xa8573a, kind: 'metal', wear: 0.4 }); });
  // Boats in their davits along the light side; copper sheets that catch the night's water.
  davits(b, 66, y3 + 0.4, 8.6, 0x8f3026); davits(b, 75.5, y3 + 0.4, 8.6, 0x5d7a86); davits(b, 92, y3 + 0.4, 8.3, 0x8f3026);
  for (const z of [-5, 0, 5]) cowl(b, 83.4, y2 + 0.2, z, 1.35, z * 0.1 + 0.8);
  cowl(b, 44.8, y1, 5.6, 1.5, 1.2); cowl(b, 42.4, y1, -3, 1.7, 0.3);
  for (let k = 0; k < 4; k++) b.at([89 + k * 4.4, y3 + 2.5, 0], 0, () => { b.at([0, 0, 0], 0, () => b.sheet((u, v) => [(u - 0.5) * 3.6, 0.5 - 1.1 * Math.sin(v * Math.PI) * 0.5, (v - 0.5) * 8], 1, 6, 0.04, { color: 0x6fae9d, kind: 'copper', wear: 0.35 })); for (const x of [-1.6, 1.6]) for (const z of [-3.8, 3.8]) b.tube([[x, -2.4, z], [x, 0.5, z]], 0.06, 5, STEEL, false); });
  // Garlands, linen, a net that dries: people live up there.
  bulbs(b, [47, y3 + 2.4, 8.1], [63, y3 + 2.2, 8.1], { sag: 0.7, each: 1.1, level: 0.6, reach: 5, size: 1.5 });
  bulbs(b, [86, y3 + 2.4, 7.8], [104, y3 + 2.6, 7.8], { sag: 0.9, each: 1.2, level: 0.6, reach: 5, size: 1.5 });
  washing(b, [81, y2 + 2, 9], [87, y2 + 2.1, 9], [0xe6dccb, 0x8f3026, 0x7d9db5, 0xc9973f], 0.3);
  curtain(b, [107, y3 + 1.2, 7.9], [110, y3 + 1.1, 3], 2.8, { mesh: 0.5 });
  // Awnings of patched cloth over the promenade.
  for (const [x, w, c] of [[50, 5, 0x9a3a2c], [57, 6, 0xd3bd96], [96, 7, 0x9a3a2c]] as const) b.sheet((u, v) => [x + u * w, y3 + 0.1 - 2.9 + 2.7 - 0.7 * v - 0.12 * Math.sin(u * Math.PI * 3), 9.6 + v * 1.7], 9, 3, 0.02, { color: c, kind: 'cloth', wear: 0.3, ghost: true });
}

// --- What it stands on ------------------------------------------------------------------------------------------

/** m, under the keel: the ground there. */
const foot = (x: number, z: number) => bedLevel(...aboard(x, z)) - CARGO.keel;
const PROP: Look = { color: 0x9a5a34, kind: 'wood', wear: 0.24 };
/** Four posts that lean toward one another, crossed on their four sides: what holds a ship when the sea stops doing it. */
function tower(b: Builder, x: number, z: number, side: number): void {
  const y0 = Math.min(foot(x - 2, z), foot(x + 2, z), foot(x, z + side * 2)) - 0.25, top = (dz: number) => { const [t] = SHIP.find(x, 1), w = Math.abs(z + dz); let y = 0; while (y < 9 && SHIP.half(t, y) < w) y += 0.1; return y - 0.45; };
  const feet: [number, number][] = [[-2.7, -2.1 * side], [2.7, -2.1 * side], [2.7, 2.7 * side], [-2.7, 2.7 * side]], heads: [number, number][] = [[-1.5, -1.5 * side], [1.5, -1.5 * side], [1.5, 1.35 * side], [-1.5, 1.35 * side]];
  const up = Math.min(top(-1.5 * side), top(1.35 * side)), post = (k: number, t: number): P3 => { const h = k < 2 ? up : Math.max(up, top(1.35 * side)); return [x + lerp(feet[k][0], heads[k][0], t), lerp(y0, h, t), z + lerp(feet[k][1], heads[k][1], t)]; };
  const tide = 2.1 + 3 - CARGO.keel;
  for (let k = 0; k < 4; k++) balk(b, post(k, 0), post(k, 1), 0.92, 0.92, PROP, tide);
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4, face = Math.atan2(post(k, 0.5)[0] + post(n, 0.5)[0] - 2 * x, post(k, 0.5)[2] + post(n, 0.5)[2] - 2 * z);
    for (const [a, c] of [[0.08, 0.86], [0.86, 0.08]]) balk(b, post(k, a), post(n, c), 0.34, 0.5, PROP, tide);
    balk(b, post(k, 0.9), post(n, 0.9), 0.5, 0.6, PROP, tide);
    const p = post(k, 0.47), q = post(n, 0.47); b.at([(p[0] + q[0]) / 2 + Math.sin(face) * 0.3, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + Math.cos(face) * 0.3], face, () => gusset(b, 0.95, 0.95, { ...STEEL }));
    const h = post(k, 0.9); b.at([h[0] + Math.sin(face) * 0.5, h[1] - 0.2, h[2] + Math.cos(face) * 0.5], face, () => gusset(b, 1.1, 0.8, { ...STEEL }));
    // A shoe of stone, and the salt that the wind leaves against it.
    const f = post(k, 0); b.at([f[0], y0 - 0.1, f[2]], b.between(-0.1, 0.1), () => small(b, box(1.7, 0.75, 1.7, 0.14).uneven(0.05, 0.8, k + 1), { color: tinted(b, H.stone, 0.07), kind: 'stone', wear: 0.25 }, 0.13));
  }
  // The head: beams across, wedges.
  balk(b, [x - 2.6, up + 0.35, z - 1.5 * side], [x + 2.6, up + 0.35, z - 1.5 * side], 0.7, 0.7, PROP);
  balk(b, [x - 2.6, Math.max(up, top(1.35 * side)) + 0.35, z + 1.35 * side], [x + 2.6, Math.max(up, top(1.35 * side)) + 0.35, z + 1.35 * side], 0.7, 0.7, PROP);
  b.at([x + 0.8, y0 + 0.2, z + 1.2 * side], 0.4, () => drift(b, 5.4, 2.6, 0.55, x));
}
export const ROWS = [17, 29, 41, 52.5, 75, 87, 98, 109] as const;
/** `from`, `to`: which rows of ROWS. */
export function cradle(b: Builder, from: number, to: number): void {
  for (let k = from; k < to; k++) for (const side of [1, -1]) b.apart(() => tower(b, ROWS[k], side * (k === 0 ? 4.3 : 6.4), side));
  // Blocks under the keel, between the towers.
  for (let k = from; k < to; k++) b.apart(() => { const x = ROWS[k] + 5.6, y0 = foot(x, 0) - 0.2, h = -y0 - 0.2; for (let n = 0, y = y0; y < y0 + h; n++, y += 0.62) balk(b, n % 2 ? [x, y + 0.3, -1.7] : [x - 1.4, y + 0.3, -0.75], n % 2 ? [x, y + 0.3, 1.7] : [x + 1.4, y + 0.3, -0.75], 0.62, 0.62, PROP), n % 2 || balk(b, [x - 1.4, y + 0.3, 0.75], [x + 1.4, y + 0.3, 0.75], 0.62, 0.62, PROP); });
}
