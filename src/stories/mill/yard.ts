import { boulder, ground, rubble, stone, tinted } from '../../architecture/clay/masonry';
import { box, ellipsoid, fuse, leaf, noise, rule, type Shape } from '../../architecture/clay/sdf';
import { type Builder, type P3 } from '../../architecture/mesh';
import { agave, pipe, tuft } from '../../architecture/parts';
import { strand } from '../../home/iron';
import { crate, HUE, lantern, pot, sack, sheaf, timber } from '../../quarter/fittings';
import { bench } from '../../quarter/parts-b';
import { pool, tool, washing, WATER } from '../../quarter/parts-e';
import { around, CELLAR, HATCH, inner, LANDING, outer, SAILS, SKYLIGHT, TROUGH } from './plan';
import { onWall, upside } from './tower';

const SAND = 0xe9bf80;
/** Blown sand: no edge, it dies out in the ground. */
const dune = (w: number, h: number, d: number, seed: number): Shape => rule((x, y, z) => { const q = (x / w) ** 2 + (z / d) ** 2 * (1 + 0.5 * Math.sin(x * 1.1 + seed)); return (y + 0.05 - h * Math.exp(-2.6 * q) * (1 + 0.16 * noise(x * 0.9, seed, z * 0.9))) * 0.75; }, [-w * 1.45, -0.4, -d * 1.45, w * 1.45, h * 1.25, d * 1.45], 1.3);

/** The ditch the sails have dug, or rather its two banks, the drift against the tower, the way in. */
export function sand(b: Builder): void {
  const bank = (side: number): Shape => rule((x, y, z) => { const t = x / 8.6, h = 0.62 * Math.sqrt(Math.max(0, 1 - t * t)) * (0.85 + 0.25 * noise(x * 0.9, 4, side * 7)), c = (side > 0 ? SAILS.z + 1.75 : SAILS.boards - 1.35) + 0.12 * noise(x * 0.7, side, 2), w = side > 0 ? 1.3 : 0.75, q = (z - c) / w; return (y - h * Math.exp(-q * q * 1.6) + 0.05) * 0.8; }, [-9, -0.4, side > 0 ? 8.2 : 4.6, 9, 0.9, side > 0 ? 13.2 : 8.4], 1.3);
  // Lower where one steps on a board, or off it.
  const gate = (shape: Shape): Shape => rule((x, y, z) => Math.max(shape.d(x, y, z), y - 0.05 - 0.6 * Math.min(1, Math.max(0, Math.abs(Math.abs(x) - LANDING) - 0.9) / 1.4)), shape.bounds, 1.5);
  for (const side of [1, -1]) b.clay(gate(bank(side)).uneven(0.03, 0.4, 4, 2), { color: SAND, kind: 'sand', wear: 0 }, { cell: 0.13, error: 0.014, floor: 0.0, bump: 0.05 });
  // The way in: sand blown up to the sill of the skylight, trodden hard.
  b.at([0, 0, 0], SKYLIGHT.a, () => b.clay(rule((x, y, z) => { const out = z - outer(0.5) + 0.35, top = 0.76 * Math.min(1, Math.max(0, 1 - (out - 0.5) / 3.6)), side = Math.max(0, Math.abs(x) - 1.0); return Math.max((y - top + 0.32 * side * side) * 0.85, -out * 0.9 - 0.4); }, [-3.4, -0.3, 4.1, 3.4, 1.0, 9.4], 1.3).uneven(0.03, 0.5, 6, 2), { color: SAND, kind: 'sand', wear: 0 }, { cell: 0.1, error: 0.01, floor: 0.0, bump: 0.04 }));
  // The drift on the weather side.
  for (const [a, r, w, h, d] of [[2.75, 6.1, 3.2, 1.5, 1.6], [-2.85, 6.3, 2.6, 1.0, 1.5], [0.72, 6.0, 1.5, 0.55, 0.9]] as const) { const [x, , z] = around(a, r, 0); b.at([x, 0, z], a, () => b.clay(dune(w, h, d, a), { color: SAND, kind: 'sand', wear: 0 }, { cell: 0.13, error: 0.014, floor: 0.0, bump: 0.04 })); }
}

/** What he has around him: everything right, and everything on its head. */
export function yard(b: Builder): void {
  // The sign by the road.
  b.at([5.2, 0, 14.5], -0.28, () => {
    for (const x of [-1.25, 1.25]) timber(b, [x, 0, 0], [x * 0.98, 3.0, 0], 0.17, 0.17, { color: 0x6b432b, kind: 'wood', wear: 0.3 });
    timber(b, [-1.6, 2.85, 0], [1.6, 2.9, 0], 0.16, 0.18);
    // The board hangs the wrong way up: its mill therefore stands as his does.
    b.at([0, 1.05, 0.02], 0, () => upside(b, 1.45, () => { b.slab([[-1.05, 0], [1.05, 0], [1.05, 0.95], [0.75, 1.3], [0, 1.42], [-0.75, 1.3], [-1.05, 0.95]], 0.07, { color: 0x4f6b3a, kind: 'wood', wear: 0.25, bevel: 0.02 }); b.at([0, 0.18, 0.07], 0, () => { b.slab([[-0.24, 0], [0.24, 0], [0.16, 0.62], [-0.16, 0.62]], 0.03, { color: 0xefd9ae, kind: 'plain', wear: 0.2, bevel: 0.01, ghost: true }); b.slab([[-0.2, 0.64], [0.2, 0.64], [0, 0.9]], 0.03, { color: HUE.red, kind: 'plain', wear: 0.2, bevel: 0.01, ghost: true }); for (let k = 0; k < 4; k++) b.at([0, 0.66, 0.035], 0, () => b.slab([[0.03, -0.03], [0.46, -0.06], [0.48, 0.06], [0.03, 0.03]], 0.02, { color: 0xd9a441, kind: 'plain', wear: 0.2, bevel: 0.006, ghost: true }), 0, k * Math.PI / 2 + 0.6); }); }));
    for (const x of [-0.8, 0.8]) b.tube([[x, 2.5, 0.05], [x, 2.85, 0.05]], 0.018, 6, { color: HUE.iron, kind: 'metal', ghost: true });
  });
  // His washing, hung as he hangs it: by the ground. It stands.
  for (const x of [11.9, 16.1]) b.at([x, 0, 9.4], 0, () => { b.lathe([[0.07, 0], [0.06, 2.0], [0, 2.02]], 8, { color: 0x7a4c2e, kind: 'wood', wear: 0.3 }); });
  b.at([0, 0.05, 9.4], 0, () => b.at([14, 0, 0], 0, () => washing(b, [2.1, 0, 0], [-2.1, 0, 0], ['shirt', 'cloth', 'sock', 'sock', 'shirt'], 0.03), 0, Math.PI));
  // Posts of the way, planted by the tip.
  for (const [x, z, h] of [[-3.2, 15.2, 1.2], [-6.4, 14.1, 1.05], [-9.4, 12.2, 1.25], [8.2, 13.7, 1.1], [11.0, 11.6, 1.2]] as const) b.at([x, 0, z], b.random() * 6, () => { b.lathe([[0.05, -0.1], [0.12, h * 0.7], [0.16, h], [0.1, h + 0.02], [0, h + 0.02]], 9, { color: tinted(b, 0x8a5a38, 0.1), kind: 'wood', wear: 0.3 }); b.at([0, h, 0], 0, () => { for (let k = 0; k < 4; k++) b.tube([[0, -0.05, 0], [Math.sin(k * 1.7) * 0.16, 0.14, Math.cos(k * 1.7) * 0.16], [Math.sin(k * 1.7 + 0.4) * 0.24, 0.2 + 0.1 * (k % 2), Math.cos(k * 1.7 + 0.4) * 0.24]], (t) => 0.045 * (1 - 0.8 * t), 6, { color: 0x6b432b, kind: 'wood', ghost: true }); }); });
  // The plan, nailed beside the way in, where the wind has never dared turn it.
  onWall(b, 1.12, 1.15, () => { b.at([0, 0, 0.72], 0, () => {
    b.slab([[-0.72, 0], [0.72, 0], [0.72, 1.75], [-0.72, 1.75]], 0.05, { color: 0x6b432b, kind: 'wood', wear: 0.25, bevel: 0.015 });
    for (const x of [-0.62, 0.62]) timber(b, [x, -1.2, -0.02], [x, 0.1, -0.02], 0.1, 0.1);
    b.sheet((u, v) => [(u - 0.5) * 1.24, 0.13 + v * 1.48, 0.075 + 0.05 * Math.max(0, u + v - 1.7)], 10, 10, 0.006, { color: 0xf2e6c4, kind: 'plain', wear: 0.05, ghost: true });
    // As it was read: the cap below. Whoever turns his head sees a mill.
    const ink = (points: [number, number][], w = 0.018) => { for (let k = 0; k + 1 < points.length; k++) b.tube([[points[k][0], points[k][1], 0.088], [points[k + 1][0], points[k + 1][1], 0.088]], w / 2, 4, { color: 0x2b3a63, kind: 'plain', ghost: true }); };
    ink([[-0.2, 0.62], [-0.33, 1.42], [0.33, 1.42], [0.2, 0.62], [-0.2, 0.62]]); ink([[-0.22, 0.6], [-0.1, 0.36], [0, 0.3], [0.1, 0.36], [0.22, 0.6]]); ink([[-0.1, 1.42], [-0.1, 1.18], [0, 1.12], [0.1, 1.18], [0.1, 1.42]]); ink([[-0.45, 0.2], [0.45, 0.92]]); ink([[-0.45, 0.92], [0.45, 0.2]]); ink([[-0.56, 1.46], [0.56, 1.46]], 0.03); ink([[0.46, 0.35], [0.46, 1.4]], 0.01); ink([[0.42, 1.32], [0.46, 1.42], [0.5, 1.32]], 0.012);
    for (const [x, y] of [[-0.55, 1.54], [0.55, 1.54], [-0.55, 0.2]]) b.at([x, y, 0.08], 0, () => b.lathe([[0.028, 0], [0.02, 0.015], [0, 0.02]], 8, { color: HUE.brass, kind: 'metal', ghost: true }), Math.PI / 2);
  }); });
  // By the way in: the mat, which is on the wall above, sacks, a crate, a rake, a lamp.
  onWall(b, SKYLIGHT.a + 0.42, 0, () => { b.at([0, 0, 1.15], 0.3, () => { b.stamp('mill yard sack', (s) => sack(s, 0.8)); b.at([0.7, 0, 0.25], 0, () => b.stamp('mill yard sack 2', (s) => sack(s, 0.62, 0xb99a6c))); b.at([0.15, 0, 0.75], 1, () => crate(b, 0.7, 0.5, 0.4, () => sheaf(b, 12, 0.5, 0.35))); }); b.at([-0.35, 0, 0.75], 0, () => tool(b, 'rake', 1.6), -0.2); });
  b.at([around(SKYLIGHT.a - 0.3, 6.7, 0)[0], 0, around(SKYLIGHT.a - 0.3, 6.7, 0)[2]], 0, () => { timber(b, [0, 0, 0], [0, 2.7, 0], 0.13, 0.13); timber(b, [0, 2.6, 0], [0.55, 2.65, 0], 0.1, 0.1); b.at([0.48, 2.55, 0], 0, () => lantern(b, 0.18, 1.2, 1, 7)); });
  // A bench on its back, or so he was told; an old stone, a wheel; the pots of the walk, their plants underneath.
  b.at([-4.2, 0, 13.2], 0.35, () => b.at([0, 0.46, 0], 0, () => bench(b, 1.7), Math.PI));
  b.at([8.2, 0, 12.6], 0.7, () => b.at([0, 0.72, 0], 0, () => b.lathe([[0.16, -0.14], [0.8, -0.14], [0.84, -0.1], [0.84, 0.1], [0.8, 0.14], [0.16, 0.14], [0.16, -0.14]], 30, { color: 0xcdbb98, kind: 'stone', wear: 0.15 }), 1.25));
  for (const [x, z] of [[2.6, 14.6], [-1.2, 15.4]]) b.at([x, 0, z], b.random() * 6, () => { b.lathe([[0.06, 0], [0.06, 0.62]], 8, { color: 0x6b432b, kind: 'wood' }); b.at([0, 0.6, 0], 0, () => upside(b, 0.42, () => pot(b, 0.24, 0.4, HUE.tile, 'none'))); });
  // The trough of the donkey he sent back, and the pipe that has promised it water for eleven years.
  b.at(TROUGH, Math.PI / 2, () => {
    for (const s of [-1, 1]) { b.at([0, 0, s * 0.62], 0, () => stone(b, 3.4, 0.62, 0.24, { color: 0xc9b088, kind: 'stone' }, { bites: 7, cell: 0.07 })); b.at([s * 1.6, 0, 0], 0, () => stone(b, 0.26, 0.62, 1.1, { color: 0xc0a57c, kind: 'stone' }, { bites: 5, cell: 0.07 })); }
    b.at([0, 0, 0], 0, () => b.box(3.0, 0.14, 1.05, { color: 0x8a6a4a, kind: 'stone', bevel: 0.01 }));
  });
  const a = 1.9, [px, , pz] = around(a, outer(CELLAR) + 0.02, CELLAR), foot = outer(1.6) + 0.55, [qx, , qz] = around(a, foot, 1.6);
  pipe(b, [[px - 0.4 * Math.sin(a), CELLAR + 0.42, pz - 0.4 * Math.cos(a)], [px + 0.42 * Math.sin(a), CELLAR + 0.42, pz + 0.42 * Math.cos(a)], [qx + 0.62 * Math.sin(a), 1.75, qz + 0.62 * Math.cos(a)], [TROUGH[0], 1.75, TROUGH[2] - 0.9], [TROUGH[0], 1.45, TROUGH[2] - 0.9]], 0.15);
  for (const y of [3.6, 7.4]) onWall(b, a, y, () => b.box(0.5, 0.1, 0.55, { color: HUE.iron, kind: 'metal', wear: 0.3, bevel: 0.02, ghost: true }));
  timber(b, [TROUGH[0], 0, TROUGH[2] - 1.35], [TROUGH[0], 1.62, TROUGH[2] - 1.35], 0.14, 0.14);
  // What was sown, and will come up when it is watered: along the runnel, at the foot of the wall, round the sign.
  const bed = (x: number, z: number, w: number, d: number, yaw = 0) => b.at([x, 0, z], yaw, () => { const n = Math.round(Math.min(w, d) / 0.45), long = w > d; b.clay(fuse(0.12, ...Array.from({ length: n }, (_, k) => { const at = ((k + 0.5) / n - 0.5) * Math.min(w, d); return ellipsoid(long ? w / 2 : 0.2, 0.17, long ? 0.2 : d / 2).at(long ? 0 : at, 0, long ? at : 0); })).uneven(0.05, 0.25, Math.round(x * 3), 2), { color: 0xa8744a, kind: 'sand', wear: 0, ghost: true }, { cell: 0.075, error: 0.01, floor: 0, among: ground() }); const round = Math.round((w + d) * 1.7); for (let k = 0; k < round; k++) { const a = (k / round) * Math.PI * 2; if (b.random() < 0.18) continue; b.at([Math.sin(a) * (w / 2 + 0.18), 0, Math.cos(a) * (d / 2 + 0.18)], a * 3, () => b.stamp(`mill edge ${k % 4}`, (s) => stone(s, 0.36, 0.2, 0.26, { color: [0xd6a878, 0xc98f63, 0xe0bd8c, 0xb97a52][k % 4], kind: 'stone', ghost: true }, { bites: 5, cell: 0.06 }))); } });
  for (const [x, z, w, d, yaw] of [[11.4, 1.6, 1.3, 4.2, 0], [11.6, -3.4, 1.4, 3.6, 0.2], [7.3, -4.6, 2.6, 1.3, 0.5]] as const) { bed(x, z, w, d, yaw); b.at([x, 0.12, z], yaw, () => { for (let k = 0; k < 34; k++) { const u = b.between(-0.42, 0.42) * w, v = b.between(-0.44, 0.44) * d; for (let j = 0; j < 3; j++) b.blade([u, 0.05, v], b.random() * 6.28, b.between(1.15, 1.5), b.between(0.7, 1.15), 0.05, b.between(0.2, 0.7), 0x7d9a3a, 0xe0b85a, 4); if (k % 2) b.bud([u + b.between(-0.1, 0.1), b.between(0.75, 1.0), v], 0.045, 0.2, 0xe6bd5a, [u, 0, v]); } }); }
  for (const [x, z, s] of [[7.4, 2.6, 0.9], [6.3, -3.9, 1.1], [-6.6, -3.6, 1], [-6.9, 3.4, 0.8], [6.2, 14.9, 0.8], [3.9, 14.9, 0.6], [-5.6, 13.9, 0.7], [10.5, -5.6, 1.2]] as const) agave(b, [x, 0, z], s);
  for (let k = 0; k < 26; k++) { const t = b.between(0, 6.28), r = b.between(6.3, 12.5), x = Math.sin(t) * r, z = Math.cos(t) * r; if (z > 5.8 && z < 11.5) continue; tuft(b, [x, 0, z], b.between(0.25, 0.5), b.pick([0x8ba05a, 0x6f8d52, 0xa8b04a]), b.random() < 0.4 ? 1 : 0); }
  for (const [x, z, r] of [[-9.2, 5.2, 0.9], [-8.3, -5.4, 1.2], [12.8, 7.4, 0.7]] as const) b.at([x, -0.1, z], b.random() * 6, () => boulder(b, r));
  for (const [x, z] of [[-6.6, 1.2], [6.6, -2.0]] as const) b.at([x, 0, z], 0, () => rubble(b, 1.1, 6, 0.3, { color: 0xc48a63, kind: 'rock' }));
  // What a dry root does to a wall, under the window.
  onWall(b, HATCH.a, 0, () => b.at([0.4, 0, 1.0], 0, () => rubble(b, 0.9, 7, 0.32, { color: 0xb5553a, kind: 'brick' })));
  void inner; void fuse; void box; void leaf;
}

/** The root outside: out of the ground behind, round the tower, through the gallery and in by the door. */
export function root(b: Builder): void {
  const line: P3[] = [[-3.6, -0.6, -8.6], [-3.4, 0.55, -7.4]];
  for (let k = 0; k <= 12; k++) { const t = k / 12, a = -2.75 + t * 1.95, y = 1.2 + t * 10.4; line.push(around(a, outer(y) + 0.42 - 0.08 * t + 0.1 * Math.sin(t * 19), y + 0.35 * Math.sin(t * 9))); }
  line.push([-2.9, 12.35, 6.7], [-1.9, 12.05, 6.95], [-1.45, 12.02, 6.7]);
  const bark = (x: number, y: number, z: number) => ({ color: Math.sin(x * 4 + y * 5 + z * 4) > 0.5 ? 0xb47a5c : 0x945a44, kind: 'wood' as const, wear: 0.05 });
  b.clay(fuse(0.08, strand(line, (t) => 0.84 - 0.36 * t + 0.05 * Math.sin(t * 40), 110), ...[[[-3.5, 0.3, -7.6], [-2.2, 0.5, -8.6], [-0.6, -0.3, -9.4]], [[-3.6, 0.4, -7.7], [-5.6, 0.45, -7.6], [-7.6, -0.4, -7.0]], [[-3.5, 0.2, -8.0], [-4.2, 0.3, -9.8], [-4.0, -0.4, -11.2]]].map((own) => strand(own as P3[], (t) => 0.55 - 0.3 * t, 20))).uneven(0.07, 0.5, 6, 3), bark, { cell: 0.13, error: 0.014, floor: -0.3, bump: 0.07 });
  // Its small ones, which hold the wall as fingers do.
  for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13, a = -2.75 + t * 1.95, y = 1.2 + t * 10.4, s = k % 2 ? 1 : -1, own: P3[] = []; for (let n = 0; n < 5; n++) { const q = n / 4, a1 = a + s * q * 0.34 * (1 + (k % 3) * 0.3), y1 = y + (k % 2 ? 1 : -0.8) * q * 1.3; if (Math.hypot((a1 - HATCH.a) * 5, y1 - HATCH.y - 0.8) < 1.35) break; own.push(around(a1, outer(y1) + 0.12 - 0.14 * q, y1)); } if (own.length > 2) b.tube(own, (q) => 0.17 * (1 - 0.8 * q), 7, { color: 0x9a5f48, kind: 'wood', wear: 0.05, ghost: true }); }
  // A few leaves, once there is water.
  for (let k = 0; k < 60; k++) { const t = b.random(), a = -2.75 + t * 1.95 + b.between(-0.08, 0.08), y = 1.6 + t * 10.4, at = around(a, outer(y) + 0.95 - 0.3 * t, y + 0.3); b.blade(at, a + b.between(-1, 1), b.between(0.2, 1.1), b.between(0.3, 0.55), 0.17, 0.6, 0x5f7f3a, 0xa8b04a, 3); }
}

/** Water where there was none. */
export function wet(b: Builder): void {
  b.at([TROUGH[0], 0.5, TROUGH[2]], 0, () => b.sheet((u, v) => [(u - 0.5) * 1.02, 0, (0.5 - v) * 2.98], 4, 10, 0.02, WATER));
  // It runs over, along its little ditch, towards the beds.
  const line: P3[] = [[10.0, 0.05, 1.0], [10.6, 0.05, 2.2], [10.4, 0.05, 4.0], [11.2, 0.05, 5.4], [12.6, 0.04, 6.2]];
  for (let k = 0; k + 1 < line.length; k++) { const [a, c] = [line[k], line[k + 1]], l = Math.hypot(c[0] - a[0], c[2] - a[2]) + 0.12, yaw = Math.atan2(c[0] - a[0], c[2] - a[2]); b.at([(a[0] + c[0]) / 2, 0.055, (a[2] + c[2]) / 2], yaw, () => b.sheet((u, v) => [(u - 0.5) * 0.42, 0, (0.5 - v) * l], 2, 4, 0.02, WATER)); }
  for (let k = 0; k < 20; k++) { const t = (k / 19) * (line.length - 1.001), i = Math.floor(t), f = t - i, x = line[i][0] + (line[i + 1][0] - line[i][0]) * f, z = line[i][2] + (line[i + 1][2] - line[i][2]) * f; for (const s of [-1, 1]) b.at([x + s * 0.34, 0, z + 0.08 * s], k, () => stone(b, 0.28, 0.13, 0.26, { color: 0xc48a63, kind: 'rock', ghost: true }, { bites: 4, cell: 0.05 })); }
  b.at([12.9, 0.045, 6.6], 0, () => pool(b, 0, 0.9));
}
/** Sacks that leave: what a mill that turns has at its door. */
export function flour(b: Builder): void {
  for (const [x, z, n, y] of [[8.2, 1.9, 0, 0], [8.95, 2.2, 1, 0], [8.6, 2.75, 2, 0], [9.5, 2.75, 0, 0], [8.75, 2.35, 1, 0.68]] as const) b.at([x, y, z], n * 1.7 + x, () => b.stamp(`mill flour ${n}`, (s) => sack(s, 0.82 - n * 0.05, 0xe2d2ae, 0xfaf4e6)));
  b.at([8.7, 0.02, 2.3], 0, () => b.lathe([[1.5, 0], [0.9, 0.02], [0, 0.03]], 18, { color: 0xf0e4cc, kind: 'sand', ghost: true }));
}
