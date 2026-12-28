import { tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, lathe, type Shape } from '../../architecture/clay/sdf';
import { type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { basket, bracket, foliage, heap, HUE, jug, lantern, plaque, pot, valve } from '../../quarter/fittings';
import { rope, trickle } from '../../quarter/parts-C';
import { bowl, earthCone, hat, litter } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { copperLeaf, parasol, patched, pool, rug, scales, stool } from '../../quarter/parts-e';
import { bag, beam, BRASS, floorboards, hip, IRON, lerp, mast, painted, pipe, side, slats, TAU, toward, trough, trunk, urn } from '../civic';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const STONEWORK: Look = { color: HUE.pale, kind: 'stone', wear: 0.15 }, EARTHS = [0x7a4a2c, 0xc27a3e, 0x3d2c26, 0xa85a3a, 0xd3a25c, 0x8c7a4a] as const, FALLEN = [0xc65a32, 0xd98a2b, 0xa8382c, 0x9aa84e] as const, CLOTHS = [0xa83a2c, 0x2f55a4, 0xd9a441, 0x2f8f86, 0xefd9ae, 0x7a3f5c] as const;
const tile = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
/** A basket under a leaf: what one brings, what one takes away. */
const SHADE = [{ box: [-0.55, -0.05, 0.55, 0.5] as [number, number, number, number], d: (x: number, y: number) => { const q = Math.hypot(x / 1.15, y - 0.02) - 0.42, scallop = 0.05 * Math.abs(Math.sin(x * 7.5)); return Math.max(q, -(y - 0.02 - scallop)); } }, { box: [-0.05, -0.5, 0.05, 0.1] as [number, number, number, number], d: (x: number, y: number) => Math.max(Math.abs(x) - 0.04, Math.abs(y + 0.2) - 0.28) }];
const sign = (b: Builder, own: Own): void => bracket(b, 1.0, () => plaque(b, 0.74, 0.78, own.alive ? 0x7a3a2a : 0x8f7462, SHADE));
const hangLamp = (b: Builder, own: Own, at: P3, drop = 0.3): void => b.at(at, 0, () => lantern(b, drop, 0.95, own.alive ? 1 : 0, 6));
const cloths = (own: Own): readonly number[][] => { const { dress } = own, pale = toward(HUE.ivory, dress.cloth[1], 0.5); return [[dress.cloth[0], pale, dress.cloth[0]], [pale, toward(HUE.chevron, pale, 0.25), pale], [toward(dress.door, pale, 0.3), pale, toward(dress.door, pale, 0.15)], [pale, dress.cloth[0], pale]].map((l) => l.map((c) => (own.alive ? c : toward(c, 0xcbb592, 0.55)))); };

/** What is on a counter `w` wide, its top at y = 0, for whoever stands at +z. Nothing here ever had eyes: it fell this morning. */
function goods(b: Builder, own: Own, w: number, kind: number): void {
  if (!own.alive) { if (kind % 2) b.at([w * 0.2, 0, 0], 0.4, () => basket(b, 0.2, 0.2)); b.at([-w * 0.15, -0.01, 0], 0, () => drift(b, w * 0.5, 0.09, 0.4)); return; }
  const n = Math.max(1, own.some(Math.round(w / 0.52), 1)), at = (k: number): number => ((k + 0.5) / n - 0.5) * w;
  if (kind === 0) for (let k = 0; k < n; k++) b.at([at(k), 0, b.between(-0.04, 0.06)], 0, () => { b.lathe([[0.19, 0], [0.24, 0.07], [0.225, 0.075], [0, 0.03]], 12, { color: 0x9a6a3e, kind: 'wood', ghost: true }); b.at([0, 0.05, 0], 0, () => earthCone(b, 0.2, b.between(0.2, 0.32), EARTHS[(k * 2 + own.design.seed) % 6], k % 3 === 1 ? 0.8 : 0)); });
  if (kind === 1) for (let k = 0; k < n; k++) b.at([at(k), 0, b.between(-0.06, 0.06)], 0, () => urn(b, b.between(0.3, 0.52), CLOTHS[(k + own.design.seed) % 4], HUE.ivory, false));
  if (kind === 2) for (let k = 0; k < n; k++) for (let j = 0; j < 2 + (k % 2); j++) b.at([at(k), 0.075 + (j === 2 ? 0.13 : 0), j === 2 ? 0 : (j - 0.5) * 0.17], 0, () => { b.at([-0.2, 0, 0], 0, () => b.lathe([[0, 0], [0.05, 0.004], [0.078, 0], [0.078, 0.4], [0.05, 0.396], [0, 0.4]], 10, { color: tinted(b, CLOTHS[(k * 2 + j) % 6], 0.08), kind: 'cloth', ghost: true }), 0, -Math.PI / 2); });
  if (kind === 3) for (let k = 0; k < n; k++) b.at([at(k), 0.02, 0], 0, () => { trough(b, w / n - 0.05, 0.5, 0.17, own.wood); b.at([0, 0.1, 0], 0, () => heap(b, w / n - 0.14, 0.42, 0.076, [FALLEN[k % 4], toward(FALLEN[k % 4], FALLEN[(k + 1) % 4], 0.4)])); }, 0.13);
  if (kind === 4) for (let k = 0; k < n; k++) b.at([at(k), 0, 0], b.between(-0.5, 0.5), () => { for (let j = 0; j < 1 + (k % 3); j++) b.at([0.01 * j, j * 0.07, 0], j, () => hat(b, 0.21, [0xd9b36a, 0x6b4630, 0xefd9ae][(k + j) % 3], CLOTHS[(k + j) % 4])); });
}
/** A table of boards on two trestles, a cloth in front of it. Its front edge at z = 0. */
function table(b: Builder, own: Own, w: number, kind: number, cloth: number | null, h = 0.84): void {
  for (const x of [-1, 1]) for (const z of [-1, 1]) beam(b, [x * (w / 2 - 0.2) + z * 0.03, 0, -0.34 + z * 0.3], [x * (w / 2 - 0.2), h - 0.03, -0.34 + z * 0.12], 0.06, 0.07, own.wood);
  b.at([0, h, -0.34], Math.PI / 2, () => floorboards(b, 0.72, w, own.wood, 0.24));
  if (cloth !== null) b.sheet((u, v) => [(u - 0.5) * (w - 0.12), h - 0.02 - v * (0.5 + 0.03 * Math.sin(u * 9)), 0.03 + 0.03 * Math.sin(u * w * 9) * v] as P3, Math.round(w * 6), 2, 0.012, { color: cloth, kind: 'cloth', wear: 0.12, ghost: true }, undefined, (_, v) => (v < 0.3 ? HUE.ivory : cloth));
  b.at([0, h, -0.33], 0, () => goods(b, own, w - 0.2, kind));
}
/** The best place: swept every morning, a stool, a folded cloth, nobody. One walks around it. */
function kept(b: Builder, own: Own, w: number, d: number): void {
  const line: Look = { ...STONEWORK, color: HUE.chalk };
  for (const [x, z, long, turn] of [[0, -d / 2, w, 0], [0, d / 2, w, 0], [-w / 2, 0, d, 1], [w / 2, 0, d, 1]] as const) for (let k = 0, n = Math.round(long / 0.34); k < n; k++) { const t = ((k + 0.5) / n - 0.5) * long; b.at([x + (turn ? 0 : t), -0.02, z + (turn ? t : 0)], b.between(-0.2, 0.2), () => b.box(0.15, 0.06, 0.12, { ...line, bevel: 0.02, soft: true, ghost: true })); }
  b.at([w * 0.05, 0, -d * 0.12], 0.3, () => { stool(b, 0.42, 0.19); own.lived(b, () => b.at([0, 0.425, 0], 0.2, () => { b.box(0.3, 0.05, 0.24, { color: own.dress.cloth[0], kind: 'cloth', bevel: 0.02, ghost: true }); b.at([0, 0.05, 0], 0.08, () => b.box(0.28, 0.045, 0.23, { color: HUE.ivory, kind: 'cloth', bevel: 0.018, ghost: true })); }), () => drift(b, 0.5, 0.12, 0.4)); });
}
/** Baskets on the ground, things not unpacked yet. */
function clutter(b: Builder, own: Own, n: number, span: number): void { for (let k = 0; k < n; k++) b.at([(k - (n - 1) / 2) * span, 0, b.between(-0.12, 0.12)], b.random() * 5, () => { const what = (k + own.design.seed) % 3; if (what === 0) basket(b, 0.24, 0.26, () => own.lived(b, () => foliage(b, [{ at: [0, 0.05, 0], r: 0.2 }], { leaf: 0.13 }))); else if (what === 1) bag(b, 0.58, 0xc7ae80, EARTHS[k % 6]); else trough(b, 0.6, 0.42, 0.28, own.wood); }); }

/** Seven masts, the sails of ships that wait for the water. Nothing else: one hires the shade by the hour. */
function sails(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), up = 0.85 + floors * 0.15, X = (t: number) => s * t * w, front = new Front(b, own), tints = cloths(own);
  // Counters of clay, warm at the back, cool under the hand.
  front.hole({ flat: { box: [-0.55, 0, 0.55, 0.5], d: (x, y) => Math.max(Math.abs(x) - 0.55, Math.abs(y - 0.25) - 0.25) }, at: [X(-0.31), 0.12, -2.05], deep: 0.45, flare: 0.04 });
  front.raise([{ w: w * 0.3, h: 0.86, d: 0.75, at: [X(-0.31), 0, -2.42], round: 0.14, batter: 0.06 }, { w: 0.75, h: 0.86, d: 2.2, at: [X(0.4), 0, -3.3], round: 0.14, batter: 0.06 }, { w: w * 0.36, h: 1.3, d: 0.45, at: [X(0.02), 0, -6.1], round: 0.18, batter: 0.1 }], { chips: 6 });
  b.at([X(-0.31), 0.87, -2.42], 0, () => goods(b, own, w * 0.27, 0)); b.at([X(0.4), 0.87, -3.3], -s * Math.PI / 2, () => goods(b, own, 2.0, 1));
  const posts: [number, number, number, number][] = [[-0.47, -0.55, 2.75, -0.05], [-0.13, -0.3, 3.35, 0.03], [0.21, -0.45, 2.7, 0.04], [0.47, -0.8, 3.5, 0.05], [-0.45, -5.0, 3.7, -0.06], [0.04, -5.4, 6.3, 0.02], [0.46, -5.1, 4.1, 0.06]];
  const head = posts.map(([t, z, h, lean]) => [X(t) + s * lean * h, h * up, z] as P3);
  posts.forEach(([t, z], k) => { const big = k === 5, top = head[k]; b.tube([[X(t), -0.1, z], [lerp(X(t), top[0], 0.5) + 0.03, top[1] * 0.5, z], [top[0], top[1] + 0.25, top[2]]], (q) => (big ? 0.15 : 0.085) * (1.1 - 0.4 * q), 9, wood); b.at([X(t), -0.15, z], k, () => b.lathe([[0.3, 0], [0.32, 0.2], [0.24, 0.3], [0.1, 0.31]], 9, { ...STONEWORK, color: tinted(b, HUE.pale, 0.08) })); b.at([top[0], top[1] + 0.25, top[2]], 0, () => b.lathe([[0.05, -0.03], [0.11, 0.02], [0.09, 0.1], [0, 0.14]], 9, BRASS)); });
  // Three heights: the low one for those who sit, the high one for the air.
  const low = (p: P3, y: number): P3 => [p[0], p[1] - y, p[2]], opt = { patches: own.some(3, 1), ropes: 0.22 };
  patched(b, [low(head[0], 0.05), low(head[1], 0.75), [X(0.03), 3.15 * up, -3.9], low(head[4], 1.0)], tints[0], 0.75, opt);
  if (alive) patched(b, [low(head[2], 0.02), low(head[3], 0.55), low(head[6], 0.5), [X(0.07), 3.55 * up, -4.4]], tints[2], 0.8, opt);
  else b.at([lerp(head[2][0], head[3][0], 0.5), 2.7, head[2][2]], 0, () => rug(b, 1.9, 1.6, tints[2], 0xcbb592));
  patched(b, [[X(-0.3), 4.0 * up, -1.5], [X(0.3), 4.3 * up, -1.3], [X(0.36), 4.62 * up, -5.25], [X(-0.27), 4.7 * up, -5.25]], tints[1], 0.95, opt);
  behind(b, own, [X(0.02), 0, -6.4], 1.25, w * 0.36);
  // The great mast keeps its yard, and the stays go down to what is heaviest.
  const m = head[5]; beam(b, [m[0] - w * 0.27, 4.72 * up, m[2] + 0.12], [m[0] + w * 0.33, 4.62 * up, m[2] + 0.12], 0.13, 0.14, wood);
  for (const [t, z] of [[-0.49, 0.05], [0.49, -0.1]] as const) { const k = t < 0 ? 0 : 3; rope(b, head[k], [X(t), 0.12, z + 0.25], 0.02, 0.016); b.at([X(t), 0, z + 0.25], 1, () => b.box(0.34, 0.24, 0.3, { ...STONEWORK, bevel: 0.05, soft: true })); }
  for (const [k, y] of [[4, 0.1], [6, 0.1], [1, 0.5], [2, 0.3]] as const) rope(b, [m[0], m[1] - 0.1, m[2]], low(head[k], y), 0.12, 0.013);
  own.lived(b, () => { for (let k = 0; k < own.some(9, 3); k++) { const t = (k + 0.7) / 10, a: P3 = [m[0], m[1] - 0.1, m[2]], c = head[1]; const p: P3 = [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - 0.12 * 4 * t * (1 - t), lerp(a[2], c[2], t)]; b.at(p, 0.6, () => b.slab([[-0.1, 0], [0.1, 0], [0, -0.26]], 0.01, { color: alive ? CLOTHS[k % 5] : toward(CLOTHS[k % 5], 0xcbb592, 0.6), kind: 'cloth', bevel: 0, ghost: true })); } });
  // --- Shade by the hour: a rail of brass, parasols on wheels, a glass that counts.
  const ra: P3 = [X(-0.13), 2.35, -0.3], rc: P3 = [X(0.21), 2.32, -0.42]; b.tube([ra, [lerp(ra[0], rc[0], 0.5), 2.31, -0.36], rc], 0.035, 8, BRASS);
  own.lived(b, () => { for (let k = 0, n = own.some(3, 1); k < n; k++) { const t = [0.22, 0.8, 0.52][k]; b.at([lerp(ra[0], rc[0], t), 1.62, -0.36], k, () => { parasol(b, k === 1 ? 0.62 : 0.72, [dress.cloth[0], dress.door, HUE.chevron][k], HUE.ivory, 0.55, 0.42); }); } });
  b.at([X(-0.075), 0, -0.75], 0, () => { b.at([0, 0, 0], 0, () => b.box(0.34, 0.78, 0.34, { ...wood, bevel: 0.02, soft: true })); b.at([0, 0.78, 0], 0.3, () => hourglass(b, alive)); });
  // --- Tables, and the place nobody takes.
  b.at([X(-0.33), 0, -4.35], 0, () => table(b, own, w * 0.22, 2, tints[3][1])); b.at([X(0.02), 0, -5.1], 0, () => table(b, own, w * 0.26, 3, dress.door)); b.at([X(0.2), 0, -2.6], -s * 0.2, () => table(b, own, w * 0.15, 4, null));
  b.at([X(0.03), 0, -2.0], 0, () => kept(b, own, w * 0.2, 1.7));
  b.at([X(-0.31), 0, -1.7], 0, () => clutter(b, own, own.some(3, 1), 0.7)); b.at([X(0.42), 0, -1.55], 0.4, () => clutter(b, own, own.some(2, 1), 0.65));
  b.at([X(0.21) + s * 0.05, 2.05, -0.38], 0, () => sign(b, own)); for (const k of [0, 3]) { const y = 2.45, x = lerp(X(posts[k][0]), head[k][0], y / head[k][1]), z = posts[k][1]; beam(b, [x, y, z], [x + (k ? -s : s) * 0.55, y + 0.12, z - 0.1], 0.07, 0.08, wood); hangLamp(b, own, [x + (k ? -s : s) * 0.48, y + 0.06, z - 0.09], 0.12); }
  if (alive) b.lamp([X(0), 2.4, -4.6], 6, 0.9); else b.at([X(0.1), 0, -1.0], 0, () => drift(b, w * 0.5, 0.35, 1.4));
}
/** Behind a wall one unloads: a rug to beat over its top, what came this morning. `at`: the foot of the wall, outside. */
function behind(b: Builder, own: Own, at: P3, h: number, w: number): void {
  own.extra(b, 0.3, () => b.at(at, Math.PI, () => { b.at([w * 0.22, h, 0.06], 0, () => rug(b, 1.0, h * 0.72, [CLOTHS[own.design.seed % 4], HUE.ivory, CLOTHS[(own.design.seed + 2) % 4]], HUE.chevron, { teeth: 3 })); b.at([-w * 0.18, 0, 0.45], 0, () => clutter(b, own, own.some(3, 1), 0.68)); }));
}
/** The hour, in sand: what one buys here. */
function hourglass(b: Builder, alive: boolean): void {
  const wood: Look = { color: 0x7a4c2e, kind: 'wood', wear: 0.1, ghost: true };
  for (const y of [0, 0.5]) b.at([0, y, 0], 0, () => b.lathe([[0, 0], [0.15, 0], [0.15, 0.04], [0, 0.04]], 12, wood)); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.tube([[Math.sin(a) * 0.125, 0.03, Math.cos(a) * 0.125], [Math.sin(a) * 0.125, 0.5, Math.cos(a) * 0.125]], 0.012, 5, wood); }
  const q = (t: number) => 0.02 + 0.085 * Math.abs(Math.sin((t - 0.5) * Math.PI)) ** 0.7; b.lathe(Array.from({ length: 11 }, (_, k) => [q(k / 10), 0.04 + 0.046 * k] as P2), 12, { color: 0xcfe3dc, kind: 'glass', wear: -0.2, ghost: true });
  b.lathe([[0.085, 0.045], [0.08, alive ? 0.08 : 0.16], [0, alive ? 0.13 : 0.2]], 10, { color: 0xc98f4a, kind: 'sand', ghost: true }); if (alive) b.lathe([[0.02, 0.3], [0.07, 0.37], [0, 0.375]], 10, { color: 0xc98f4a, kind: 'sand', ghost: true });
}

/** A great roof on ten forked trunks; what must stay cool is hoisted into its beams. */
function hall(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), d = 5.6, zc = -d / 2 - 0.55, H = 2.45 + floors * 0.3, front = new Front(b, own), bays = w > 11.5 ? 4 : 3, X = (t: number) => t * (w - 1.1);
  // A step all around, hollow where one comes in; at the back, a wall to lean on, its niche, its water.
  front.hole({ flat: { box: [-0.7, 0, 0.7, 1.2], d: (x, y) => Math.max(Math.hypot(x, Math.max(0, y - 0.5)) - 0.7, -y) }, at: [-s * w * 0.18, 0.55, zc - d / 2 + 0.43], deep: 0.3, flare: 0.05, frame: [0.13, 0.05] });
  front.raise([{ w: w - 0.2, h: 0.2, d: d + 0.75, at: [0, 0, zc], round: 0.25, batter: 0.05 }, { w: w * 0.62, h: 1.95, d: 0.5, at: [-s * w * 0.1, 0.1, zc - d / 2 + 0.2], round: 0.18, batter: 0.1, worn: 0.5 }], { foot: { h: 0.23, look: { ...own.foot, color: toward(own.foot.color, HUE.pale, 0.55), kind: own.wall.kind === 'plaster' ? 'plaster' : own.wall.kind } }, cut: [box(1.3, 0.2, 0.7, 0.09).at(s * w * 0.07, 0.13, -0.1)], cell: 0.1 });
  b.at([0, 0.2, zc], 0, () => {
    // Trunks as they came, on stones; the one of the corner has started again.
    for (const z of [-1, 1]) for (let k = 0; k <= bays; k++) { const x = X(k / bays - 0.5), zz = z * (d / 2 - 0.15); b.at([x, 0, zz], b.between(-0.2, 0.2), () => b.box(0.5, 0.3, 0.5, { ...STONEWORK, color: tinted(b, HUE.pale, 0.1), bevel: 0.05, soft: true })); trunk(b, [x, 0.28, zz], [x, H + 0.04, zz], 0.145, wood, k === 0 || k === bays ? 0 : 0.5); if (k === 0 || k === bays) beam(b, [x, H - 0.75, zz], [x + (k ? -0.62 : 0.62), H - 0.08, zz], 0.1, 0.12, wood); beam(b, [x, H - 0.7, zz], [x, H - 0.06, zz - z * 0.6], 0.09, 0.11, wood); }
    for (const z of [-1, 1]) beam(b, [-w / 2 + 0.1, H + 0.08, z * (d / 2 - 0.15)], [w / 2 - 0.1, H + 0.1, z * (d / 2 - 0.15)], 0.2, 0.22, wood);
    for (let k = 0; k <= bays; k++) { const x = X(k / bays - 0.5); beam(b, [x, H + 0.26, -d / 2 - 0.15], [x, H + 0.26, d / 2 + 0.2], 0.17, 0.2, wood); }
    const rh = 1.75, uw = w * 0.4, ud = 1.75, uy = H + 0.22 + rh * 0.62;
    b.at([0, H + 0.24, 0], 0, () => hip(b, w + 0.55, d + 0.95, rh, tile(own), { tile: 0.42, step: 0.64, hollow: 0.3, moss: alive ? 0.14 : 0.04 }));
    // The lantern: louvres on its sides, the heat leaves by there.
    b.at([0, uy, 0], 0, () => { for (const x of [-1, 0, 1]) for (const z of [-1, 1]) beam(b, [x * (uw / 2 - 0.1), -0.25, z * (ud / 2 - 0.08)], [x * (uw / 2 - 0.1), 0.98, z * (ud / 2 - 0.08)], 0.13, 0.13, wood);
      for (const z of [0, Math.PI]) b.at([0, 0, 0], z, () => { for (const q of [-1, 1]) b.at([q * uw * 0.245, 0.94, ud / 2 - 0.02], 0, () => slats(b, uw * 0.44, 0.72, { color: dress.door, kind: 'wood', wear: 0.2 }), alive ? -0.5 : q > 0 ? -0.08 : 0, !alive && q > 0 ? 0.16 : 0); });
      for (const x of [-1, 1]) b.at([x * (uw / 2 - 0.06), 0.94, 0], x * Math.PI / 2, () => slats(b, ud - 0.25, 0.72, { color: dress.door, kind: 'wood', wear: 0.2 }), alive ? -0.4 : 0);
      b.at([0, 0.97, 0], 0, () => hip(b, uw + 0.7, ud + 0.7, 0.8, tile(own), { tile: 0.34, step: 0.46, moss: 0.1 })); b.at([s * uw * 0.32, 1.7, 0], 0, () => { mast(b, 1.0, 0.045, wood); b.at([0.02, 0.86, 0], s * 0.5, () => copperLeaf(b, 0.8, 0.4, { lift: 0.1, droop: 0.15 }), 0, 0.1); }); });
    // --- Up in the beams: the store. Each rope has its cleat, each basket its owner.
    for (let k = 0, n = own.some(5, 2); k < n; k++) b.apart(() => { const x = X((k + 0.5) / n - 0.5) + b.between(-0.2, 0.2), z = b.between(-1.2, 1.5), y = alive ? H - b.between(0.5, 1.05) : k === 1 ? 0.03 : H - 0.8; b.at([x, y, z], b.random() * 3, () => { basket(b, 0.25, 0.26, () => own.lived(b, () => foliage(b, [{ at: [0, 0.06, 0], r: 0.21 }], { leaf: 0.13 }))); if (y > 0.1) for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.25, 0.27, Math.cos(a) * 0.25], [0, 0.55, 0]], 0.009, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); }); if (y > 0.1) b.tube([[x, y + 0.54, z], [x, H + 0.2, z]], 0.012, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); });
    // --- The scales of everybody, over a round stone: the only thing here that is never moved.
    b.at([s * w * 0.07, 0, 0.2], 0, () => { b.lathe([[0.62, 0], [0.55, 0.06], [0.34, 0.14], [0.32, 0.58], [0.6, 0.68], [0.64, 0.78], [0.6, 0.82], [0, 0.82]], 18, STONEWORK); b.at([0, 0.82, 0], 0, () => own.lived(b, () => { b.at([-0.2, 0, 0.1], 0, () => bowl(b, 0.16, CLOTHS[3], EARTHS[1])); b.at([0.25, 0, 0], 0, () => jug(b, 0.24, 0x56697f)); })); b.at([0, H + 0.1, 0], 0, () => { b.tube([[0, 0, 0], [0, -0.55, 0]], 0.012, 5, BRASS); b.at([0, -0.55, 0], 0, () => scales(b, 0.95, alive ? 0.16 : 0.42)); }); });
    const c = cloths(own);
    b.at([-s * w * 0.31, 0, d / 2 - 0.65], 0, () => table(b, own, w * 0.26, 3, c[0][0])); b.at([-s * w * 0.39, 0, -0.5], s * Math.PI / 2, () => table(b, own, 1.9, 0, null)); b.at([s * w * 0.4, 0, -0.9], -s * Math.PI / 2, () => table(b, own, 2.4, 1, c[2][0])); b.at([-s * w * 0.02, 0, -1.7], 0, () => table(b, own, w * 0.2, 2, c[3][1]));
    b.at([s * w * 0.3, 0, d / 2 - 1.0], 0, () => kept(b, own, w * 0.2, 1.5));
    b.at([-s * w * 0.13, 0, d / 2 - 0.5], 0, () => clutter(b, own, own.some(2, 1), 0.6));
    if (alive) own.extra(b, 0.25, () => { const x = X(-s * 0.5); foliage(b, [{ at: [x, H + 0.05, d / 2 + 0.1], r: 0.42 }, { at: [x - s * 0.3, H + 0.4, d / 2 + 0.35], r: 0.38 }, { at: [x, H - 0.45, d / 2 + 0.02], r: 0.28 }], { leaf: 0.19, flower: 0.12 }); });
    // A bell opens it, and a cloth keeps the sun off the west side.
    b.at([s * (w / 2 - 0.55), H - 0.05, d / 2 + 0.25], 0, () => { b.tube([[0, 0.12, 0], [0, -0.12, 0]], 0.012, 4, IRON); b.lathe([[0.17, -0.42], [0.15, -0.38], [0.11, -0.24], [0.08, -0.14], [0, -0.11]], 14, BRASS); b.tube([[0, -0.3, 0], [0.01, -0.62, 0], [0.03, -1.0, 0.02]], 0.01, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); });
    own.extra(b, 0.35, () => b.at([-s * (w / 2 - 0.1), H - 0.05, 0.4], Math.PI / 2, () => rug(b, 1.7, 1.45, [c[0][0], c[0][1], c[0][0]], HUE.chevron, { teeth: 5 })));
    hangLamp(b, own, [-s * w * 0.22, H - 0.02, 1.2]); hangLamp(b, own, [s * w * 0.24, H - 0.02, 0.6], 0.45); if (alive) b.lamp([0, H - 0.4, -1.4], 7, 1.0);
  });
  b.at([X(s * 0.5) - s * 0.05, H - 0.35, -0.6], 0, () => sign(b, own));
  behind(b, own, [-s * w * 0.1, 0.02, zc - d / 2 - 0.12], 1.98, w * 0.6);
  // The water of the wall.
  const xf = -s * w * 0.18, zf = zc - d / 2 + 0.45; b.at([xf, 0.2, zf + 0.35], 0, () => { b.clay(carve(0.04, box(1.5, 0.5, 0.7, 0.1), box(1.24, 0.6, 0.46, 0.1).at(0, 0.2, 0)), STONEWORK, { cell: 0.08, error: 0.012 }); if (alive) b.at([0, 0.38, 0], 0, () => b.slabFlat(1.28, 0.5, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true })); });
  pipe(b, [[xf, 2.0, zf - 0.6], [xf, 2.0, zf + 0.08], [xf, 1.25, zf + 0.08], [xf, 1.2, zf + 0.3]], 0.07, painted(own, HUE.water)); b.at([xf, 1.6, zf + 0.14], 0, () => valve(b, 0.2, 0.12)); if (alive) trickle(b, [xf, 1.15, zf + 0.32], 0.58, 0.03);
  if (!alive) b.at([0, 0, 0], 0, () => drift(b, w * 0.7, 0.32, 1.0));
}

/** One mast, a wheel of cloth: each opens its own slice. The slice of the best place has stayed furled. */
function velum(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(5.3, w * 0.385), H = 4.5 + floors * 0.7, rim = 2.35, zc = -R - 0.7, n = 10, front = new Front(b, own), tints = cloths(own);
  // Four arcs of clay under it: one goes in between them, by the front, by the sides.
  const ring: Shape = lathe({ box: [R * 0.72 - 0.4, -0.3, R * 0.72 + 0.4, 0.95], d: (x, y) => Math.max(Math.abs(x - R * 0.72) - 0.34 - 0.07 * Math.exp(-Math.max(0, y) / 0.2), y - 0.86, -0.3 - y) }).at(0, 0, zc), gaps: Shape[] = [0, 1.45, -1.45, 3.0].map((a, k) => box(k ? 1.15 : 2.0, 3, 2.4, 0.1).at(Math.sin(a) * R * 0.72, -0.5, zc + Math.cos(a) * R * 0.72, a));
  front.raise([{ w: w * 0.5, h: 1.5, d: 0.45, at: [0, 0, zc - R * 0.93], round: 0.2, batter: 0.1 }], { more: [carve(0.12, ring, ...gaps), cylinder(1.0, 0.62, 0.12).at(0, 0, zc)], cut: [carve(0, cylinder(0.78, 0.6, 0.05).at(0, 0.34, zc), cylinder(0.34, 1, 0.05).at(0, 0, zc))], soft: 0.06, cell: 0.1 });
  if (alive) b.at([0, 0.5, zc], 0, () => pool(b, 0.3, 0.8));
  b.at([0, 0, zc], 0, () => {
    b.tube([[0, 0.3, 0], [0.04, H * 0.5, 0.02], [0, H + 0.55, 0]], (t) => 0.21 - 0.09 * t, 11, wood);
    for (const y of [1.1, 1.5]) b.at([0.02, y, 0], 0, () => b.lathe([[0.19, 0], [0.235, 0.01], [0.235, 0.09], [0.19, 0.1]], 14, IRON));
    const a0 = (k: number) => ((k - 0.5) / n) * TAU + (s * TAU) / n * 0.6, rib = (k: number, v: number): P3 => { const q = lerp(0.3, R * 1.08, v), a = a0(k); return [Math.sin(a) * q, lerp(H, rim, v ** 0.8), Math.cos(a) * q]; };
    // Its crown: a hoop of wood on ropes, a wheel to turn it all toward the sun.
    b.at([0, H + 0.02, 0], 0, () => { b.lathe([[0.26, -0.07], [0.38, -0.06], [0.38, 0.06], [0.26, 0.07]], 18, wood); }); b.at([0, H + 0.55, 0], 0, () => { b.lathe([[0.1, 0], [0.2, 0.06], [0.16, 0.16], [0, 0.22]], 12, BRASS); for (let k = 0; k < 7; k++) { const a = k * 0.9; b.at([Math.sin(a) * 0.1, 0.1, Math.cos(a) * 0.1], a, () => copperLeaf(b, 0.75, 0.42, { lift: 0.75, droop: alive ? 0.35 : 0.9, cup: 0.2, color: alive ? HUE.copper : 0x8fa08a, under: 0x4f9683 }), -0.25); } });
    for (let k = 0; k < n; k++) { // Posts and ribs.
      const foot = rib(k, 1), out = 1.0; b.tube([[foot[0] * out * 0.98, -0.05, foot[2] * out * 0.98], [foot[0] * out, rim * 0.5, foot[2] * out], [foot[0], rim + 0.16, foot[2]]], (t) => 0.075 - 0.018 * t, 7, wood); b.at([foot[0], rim + 0.16, foot[2]], 0, () => b.lathe([[0.04, 0], [0.085, 0.04], [0.06, 0.12], [0, 0.15]], 8, BRASS));
      b.tube(Array.from({ length: 7 }, (_, i) => { const p = rib(k, i / 6); return [p[0], p[1] - 0.03 - 0.12 * Math.sin((i / 6) * Math.PI), p[2]] as P3; }), 0.026, 5, { color: 0xb08a58, kind: 'straw', ghost: true });
    }
    for (let k = 0; k < n; k++) b.apart(() => {
      const c = tints[k % 2 ? 1 : (k / 2) % 3 === 1 ? 2 : 0][k % 2], shut = k === 0 || (!alive && (k === 1 || k === 6 || k === 8));
      if (shut) { // Rolled along its rib, tied in five places.
        b.tube(Array.from({ length: 11 }, (_, i) => { const p = rib(k, 0.05 + 0.93 * (i / 10)); return [p[0], p[1] - 0.12 - 0.13 * Math.sin((i / 10) * Math.PI), p[2]] as P3; }), (t) => 0.1 + 0.035 * Math.sin(t * 28) + 0.03 * t, 9, { color: c, kind: 'cloth', wear: 0.2, ghost: true }); return;
      }
      const sag = b.between(0.24, 0.36), edge = b.between(-0.02, 0.03), drop = 0.34;
      const form = (u: number, v: number): P3 => { const p = rib(k, Math.min(1, v)), q = rib(k + 1, Math.min(1, v)), t = u * 0.985 + 0.007, belly = Math.sin(t * Math.PI) * sag * Math.min(1, v) ** 1.1 + 0.12 * Math.sin(Math.min(1, v) * Math.PI) - 0.03; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) - belly, lerp(p[2], q[2], t)]; };
      b.sheet((u, v) => form(u, 1 - v), 6, 8, 0.016, { color: tinted(b, c, 0.06), kind: 'cloth', wear: 0.15, ghost: true });
      // Its hem, in scallops.
      b.sheet((u, v) => { const p = form(u, 1), h = drop * (1 - v) * (0.62 + 0.38 * Math.abs(Math.sin(u * Math.PI * 3))) + edge; return [p[0] * (1 + 0.01 * (1 - v)), p[1] - h, p[2] * (1 + 0.01 * (1 - v))]; }, 12, 1, 0.014, { color: tinted(b, k % 2 ? tints[0][0] : tints[1][0], 0.06), kind: 'cloth', wear: 0.15, ghost: true });
    });
    // --- On the arcs, what there is today.
    ([[0.72, 0], [-0.72, 3], [2.2, 1], [-2.2, 4]] as const).forEach(([a, kind]) => b.at([Math.sin(a) * R * 0.72, 0.87, Math.cos(a) * R * 0.72], a, () => goods(b, own, R * 0.42, kind)));
    ([[0.72, 0.95], [-0.72, 0.95]] as const).forEach(([a]) => own.extra(b, 0.3, () => b.at([Math.sin(a) * (R * 0.72 + 0.62), 0, Math.cos(a) * (R * 0.72 + 0.62)], a, () => clutter(b, own, own.some(2, 1), 0.62))));
    own.extra(b, 0.25, () => { for (const [k, q] of [[2, 0], [8, 1], [4, 2]] as const) { const p = rib(k, 1), a = a0(k), a2 = a0(k + 1), p2 = rib(k + 1, 1); b.at([(p[0] + p2[0]) / 2, rim - 0.12, (p[2] + p2[2]) / 2], (a + a2) / 2, () => { b.tube([[-0.62, 0.02, 0], [0.62, 0.02, 0]], 0.022, 5, wood); rug(b, 0.95, 1.0, [CLOTHS[q], HUE.ivory, CLOTHS[q + 2]], HUE.chevron, { teeth: 3 }); }); } });
    // The dry well: one draws with a wheel, the bucket has not touched anything for long.
    b.at([0.02, 1.25, 0.26], 0, () => valve(b, 0.26, 0.16));
    for (const [k, v] of [[1, 0.42], [9, 0.5]] as const) { const p = rib(k, v); hangLamp(b, own, [p[0], p[1] - 0.14, p[2]], 0.5); } if (alive) b.lamp([0, 2.2, 1.4], 7, 1.1);
  });
  behind(b, own, [0, 0, zc - R * 0.93 - 0.3], 1.45, w * 0.5);
  b.at([0, 0, -0.95], 0, () => kept(b, own, 1.7, 1.25));
  const px = -s * (w / 2 - 0.55); b.at([px, 0, -0.5], 0, () => { mast(b, 2.7, 0.06, wood); b.at([0, 2.45, 0.02], 0, () => sign(b, own)); });
  own.extra(b, 0.2, () => { const from: P3 = [px, 2.66, -0.5], to: P3 = [-s * R * 0.62, 2.55, zc + R * 0.86]; rope(b, from, to, 0.3, 0.012); for (let k = 0; k < 6; k++) { const t = (k + 0.6) / 6.2; b.at([lerp(from[0], to[0], t), lerp(from[1], to[1], t) - 0.3 * 4 * t * (1 - t), lerp(from[2], to[2], t)], 0.2, () => b.slab([[-0.1, 0], [0.1, 0], [0, -0.26]], 0.01, { color: alive ? CLOTHS[k % 5] : toward(CLOTHS[k % 5], 0xcbb592, 0.6), kind: 'cloth', bevel: 0, ghost: true })); } }); own.extra(b, 0.35, () => b.at([px + s * 0.5, 0, -0.55], 0, () => pot(b, 0.26, 0.45, tile(own), alive ? 'agave' : 'none')));
  own.extra(b, 0.4, () => b.at([s * (w / 2 - 0.75), 0, -1.0], -s * 0.5, () => { trough(b, 1.0, 0.6, 0.3, wood); b.at([0.1, 0.22, 0], 0.4, () => bag(b, 0.5, 0xc7ae80, EARTHS[4])); }));
  if (!alive) { b.at([s * 0.6, 0, -1.6], 0, () => drift(b, w * 0.45, 0.35, 1.3)); litter(b, 40, () => ({ at: [b.between(-0.4, 0.4) * w, 0.02, b.between(-3, 0)], turn: b.random() * 6, rise: 0.1 }), 0.14); }
  vine(b, own, [[-w * 0.2, 0.2, zc - R * 0.93 + 0.25], [-w * 0.18, 1.1, zc - R * 0.93 + 0.25], [-w * 0.05, 1.6, zc - R * 0.93 + 0.2], [w * 0.15, 1.6, zc - R * 0.93 + 0.2]], 0.35, 0.3);
}

/** No wall: what is sold here first is the shade. */
export const TYPE: Typology = {
  name: 'Marché couvert', floors: [1, 3], width: [9, 14], deep: 8.5, matters: ['adobe', 'stone', 'brick', 'lime'], dresses: ['petals', 'belt', 'gardens', 'pistil', 'harbour', 'edge'],
  plans: ['Les voiles', 'La halle', 'La roue d’ombre'],
  draw(b, own) { [sails, hall, velum][own.plan](b, own); },
};
