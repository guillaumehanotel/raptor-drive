import { stone, tinted } from '../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, prism, rect, round, torus } from '../architecture/clay/sdf';
import { curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { boards, HUE, lantern, timber } from '../quarter/fittings';
import { bucket, cup, lerp, rope, stool, TAU, tyre } from '../quarter/parts-a';
import { bench } from '../quarter/parts-b';
import { suitcase } from '../quarter/parts-d';
import { agave, bank, brush, dusty, lowWall, pebble, seated, skirt, straw, swept } from './earth';
import { into } from './hamlet';
import { PLACE } from './site';
import { iron, oak, paint, skinAt } from './station';
import { write } from './letters';
import { drop, root } from './works';

/** Between the houses: walls to sit on, the square, the notice, the stop of a bus, the tree; then what eleven years have left there. */

/** « Coupure d’eau. Deux heures. » It was new, and straight. */
export const NOTICE = { at: [8.3, 3.4], yaw: 0.35 } as const;
function notice(b: Builder): void {
  b.at([NOTICE.at[0], swept(...(NOTICE.at as unknown as P2)), NOTICE.at[1]], NOTICE.yaw, () => {
    for (const x of [-0.72, 0.72]) { timber(b, [x, -0.2, 0], [x * 0.98, 2.3, 0.02 * x], 0.12, 0.12, { ...oak(0x6b4a34, 0.45), ghost: false }); b.at([x, 0, 0], x, () => stone(b, 0.36, 0.2, 0.36, { color: 0xc9ad80, kind: 'stone' }, {}, { cell: 0.07 })); }
    b.sheet((u, v) => { const p = 1 - u * 2; return [p * 1.05, 2.3 + 0.24 * (1 - Math.abs(p) ** 1.5), -0.24 + v * 0.55]; }, 12, 3, 0.03, { color: 0x79ab97, kind: 'copper', wear: 0.4 }, { color: 0x8a4a2e, kind: 'copper' });
    b.at([0, 1.5, 0.02], 0, () => { b.at([0, -0.62, -0.05], 0, () => boards(b, 1.4, 1.3, oak(0x8a6545, 0.4), { bars: false }));
      b.at([0, 0.04, 0.012], 0, () => { b.sheet((u, v) => [(0.5 - u) * 1.12, (v - 0.5) * 0.92, 0.006 + (u < 0.14 && v < 0.2 ? 0.14 * (1 - u / 0.14) * (1 - v / 0.2) : 0) + 0.008 * Math.sin(u * 9 + v * 5)].map((q, k) => (k === 0 ? -q : q)) as P3, 14, 10, 0.004, { color: 0xeadcb8, kind: 'plain', wear: 0.35, ghost: true });
        b.at([0, 0, 0.022], 0, () => { b.at([0, 0.33, 0], 0, () => b.slab(rectangle(1.02, 0.14), 0.003, paint(0xa83a2c, 0.3))); b.at([0, 0.285, 0.005], 0, () => write(b, 'COUPURE D’EAU', 0.085, 0xf0e4c8, 0.09)); b.at([0, -0.02, 0], 0, () => write(b, 'DEUX', 0.22, 0x2f2622, 0.085)); b.at([0, -0.31, 0], 0, () => write(b, 'HEURES', 0.2, 0x2f2622, 0.085)); b.at([0.4, -0.4, 0], 0, () => b.slab(Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * TAU; return [Math.sin(a) * 0.05, Math.cos(a) * 0.05] as P2; }), 0.003, paint(0x3f7f86, 0.4))); });
        for (const [x, y] of [[-0.52, 0.42], [0.52, 0.42], [0.5, -0.42]] as const) b.at([x, y, 0.01], 0, () => b.lathe([[0.014, 0], [0.014, 0.01], [0, 0.016]], 8, iron(0x574a42)), Math.PI / 2); }); });
  });
}
/** The stop: a bench under half a shell, a timetable without a time. A suitcase, whose owner went to see. */
export const BUS = { at: [13.4, 15.5], yaw: 0 } as const;
function busStop(b: Builder): void {
  b.at([BUS.at[0], swept(...(BUS.at as unknown as P2)), BUS.at[1]], BUS.yaw, () => {
    b.clay(carve(0.03, fuse(0.08, box(3.5, 2.5, 1.5, 0.35).at(0, -0.1, -0.7), box(3.8, 0.2, 1.8, 0.09).at(0, 2.32, -0.6)), box(2.9, 2.1, 1.7, 0.25).at(0, 0.05, -0.3), prism(round(0.36, 0, 0), -3, 0).at(-0.75, 1.5, 0), prism(rect(0.3, 1.1, 0, 0, 0.12), -3, 3).at(0, 1.35, 0).at(0, 0, 0, Math.PI / 2)).uneven(0.018, 0.5, 6, 2), (_x, y, z) => ({ color: y > 2.25 ? 0xa83a2c : z > -1.3 && y < 0.85 ? 0x5f8f8c : 0xe4d6bd, kind: 'plaster', wear: 0.3 }), { cell: 0.08, error: 0.008, floor: -0.1 });
    b.at([0, 0, -0.92], 0, () => b.box(2.7, 0.45, 0.42, { color: 0xb98a5c, kind: 'stone', wear: 0.2, bevel: 0.03 }));
    b.at([0.65, 0, -0.1], -0.4, () => suitcase(b)); b.at([0.92, 0, -0.35], 0.5, () => suitcase(b, 0.36, 0.26, 0.14, 0x4f6f72));
    b.at([2.35, 0, 0.35], 0.12, () => { timber(b, [0, 0, 0], [0.04, 2.6, 0], 0.09, 0.09, { ...oak(0x6b4a34), ghost: false }); b.at([0.04, 2.45, 0.05], 0, () => { b.slab(disc(0.33, 0, 0, 28), 0.035, iron(0xd9a441, 0.35)); b.at([0, 0, 0.036], 0, () => { b.slab(rectangle(0.36, 0.2, 0.05), 0.006, paint(0x3a2418)); for (const x of [-0.1, 0.02, 0.12]) b.at([x, 0.03, 0.007], 0, () => b.slab(rectangle(0.08, 0.07), 0.003, paint(0xd9a441))); for (const x of [-0.1, 0.1]) b.at([x, -0.11, 0], 0, () => b.slab(disc(0.045, 0, 0, 12), 0.01, paint(0x3a2418))); }); }, 0, 0.05); b.at([0.03, 1.5, 0.05], 0, () => { b.slab(rectangle(0.32, 0.46), 0.02, iron(0xe4d6bd, 0.4)); for (let k = 0; k < 6; k++) b.at([0, 0.16 - k * 0.06, 0.021], 0, () => b.slab(rectangle(0.22, 0.008), 0.002, paint(0x8a7a66))); }); });
  });
}
/** Three lamps: lotus of glass on their stems, over the places where one walks. */
export const LAMPS: readonly [x: number, z: number, yaw: number][] = [[-22.8, 9.6, 0.5], [6.2, 5.6, 3.4], [15.4, 4.0, -2.3], [14.4, -8.5, -1.2], [-15.6, -13.4, 0.9]];
export function lampPost(b: Builder): void {
  b.at([0, -0.1, 0], 0, () => stone(b, 0.5, 0.34, 0.5, { color: 0xc9ad80, kind: 'stone', wear: 0.15 }, {}, { cell: 0.07 }));
  b.tube(curve([[0, 0.1, 0], [0.05, 1.5, 0], [-0.05, 2.7, 0], [0.1, 3.5, 0.1], [0.42, 3.8, 0.3], [0.72, 3.6, 0.45]], 26), (t) => 0.075 - 0.042 * t, 9, { color: 0x4f7a70, kind: 'copper', wear: 0.4 });
  for (const [y, a, s] of [[1.1, 0.6, 1], [2.1, 3.4, 0.8]] as const) b.at([0, y, 0], a, () => b.sheet((u, v) => { const p = (0.5 - u) * 2, w = 0.11 * s * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v)); return [p * w, 0.05 + 0.42 * s * v - 0.2 * v * v, 0.05 + 0.4 * s * v + 0.02 * Math.abs(p)]; }, 6, 8, 0.012, { color: 0x79ab97, kind: 'copper', wear: 0.3, ghost: true }));
  b.at([0.72, 3.62, 0.45], 0, () => lantern(b, 0.22, 1.25, 1.35, 7.5));
}
/** The bench round the foot of the tree, the well of the square, paving nobody can date. */
export function square(b: Builder): void {
  const [x, z] = PLACE.tree;
  b.at([x, swept(x, z), z], 0, () => {
    for (let k = 0; k < 15; k++) { const a = (k / 15) * TAU; b.at([Math.sin(a) * 1.45, -0.08, Math.cos(a) * 1.45], a, () => stone(b, 0.6, 0.5, 0.42, { color: tinted(b, 0xcdb186, 0.08), kind: 'stone', wear: 0.15 }, {}, { cell: 0.075 })); }
    b.lathe([[1.3, 0.05], [1.25, 0.3], [0.4, 0.42], [0, 0.44]], 22, { color: 0x9a6f4c, kind: 'sand', wear: 0, ghost: true });
    const trunk = curve([[0.1, 0.1, 0], [0.3, 1.2, 0.12], [-0.12, 2.4, 0.05], [0.18, 3.5, 0.1]], 20), bark: Look = { color: 0x7a5a42, kind: 'wood', wear: 0.3 };
    for (let n = 0; n < 5; n++) { const a = (n / 5) * TAU; b.tube(trunk.map(([p, y, q], k) => { const t = k / 20, w = a + t * 2.6, off = 0.16 * (1.35 - t) + 0.34 * Math.max(0, 0.16 - t) * 5; return [p + Math.sin(w) * off, y, q + Math.cos(w) * off] as P3; }), (t) => 0.19 * (1.15 - 0.55 * t) * (1 + 0.1 * Math.sin(t * 27 + n)), 9, { ...bark, color: tinted(b, 0x7a5a42, 0.09), ghost: n > 0 }); }
    for (const line of LIMBS) b.tube(curve(line, 14), (t) => 0.15 * (1 - t) ** 0.8 + 0.018, 8, { ...bark, ghost: true });
    for (const line of LIMBS) for (let k = 0; k < 7; k++) { const [p, y, q] = curve(line, 14)[5 + k], a = b.random() * TAU, long = b.between(0.35, 0.95); b.tube(curve([[p, y, q], [p + Math.sin(a) * long * 0.5, y + long * 0.35, q + Math.cos(a) * long * 0.5], [p + Math.sin(a + 0.3) * long, y + long * 0.4, q + Math.cos(a + 0.3) * long]], 5), (t) => 0.03 * (1 - 0.8 * t), 5, { ...bark, ghost: true }); }
  });
  // An old well, dry too: he had tried. Its rope is new.
  b.at([1.4, swept(1.4, -4.6), -4.6], 0.2, () => {
    b.clay(carve(0.03, cylinder(0.82, 0.92, 0.1).at(0, -0.12, 0), cylinder(0.55, 2).at(0, 0.05, 0)).uneven(0.03, 0.35, 4, 2), (p, y) => ({ color: y > 0.68 ? 0xc49a72 : Math.sin(p * 7 + y * 9) > 0.6 ? 0xb8976a : 0xd2b78c, kind: 'stone', wear: 0.2 }), { cell: 0.07 }); b.at([0, 0.1, 0], 0, () => b.slabFlat(1.05, 1.05, { color: 0x1d1512, kind: 'plain', ghost: true }));
    for (const s of [-1, 1]) timber(b, [s * 0.72, 0.3, 0], [s * 0.66, 2.1, 0], 0.11, 0.11, { ...oak(), ghost: false }); b.tube([[-0.85, 1.85, 0], [0.95, 1.85, 0]], 0.07, 10, oak(0x8a6545)); b.tube(curve([[0.95, 1.85, 0], [1.02, 1.85, 0], [1.02, 1.6, 0.1], [1.2, 1.58, 0.1]], 8), 0.022, 6, iron(0x4c4038)); rope(b, [0.05, 1.8, 0.06], [0.08, 1.12, 0.06]); b.at([0.08, 0.86, 0.06], 0, () => bucket(b, 0.15, 0.25, 0xa88a62));
    b.sheet((u, v) => { const p = 1 - u * 2; return [p * 1.05, 2.12 + 0.36 * (1 - Math.abs(v * 2 - 1)), (v * 2 - 1) * 0.72]; }, 8, 8, 0.05, { color: 0xa5583c, kind: 'terracotta', wear: 0.25 }, oak());
  });
  // Flags, by handfuls, where one walks; the rest is trodden earth.
  for (let k = 0; k < 74; k++) { const t = b.random(), a = b.between(0, TAU), r = b.between(1.9, 4.6), from = k % 3, p: P2 = from === 0 ? [lerp(7.2, -2.5, t) + b.between(-0.7, 0.7), lerp(1.1, -6.5, t) + b.between(-0.7, 0.7)] : from === 1 ? [x + Math.sin(a) * r, z + Math.cos(a) * r * 0.9] : [lerp(9, 1.5, t) + b.between(-0.8, 0.8), lerp(0.6, -10.4, t) + b.between(-0.8, 0.8)]; if (Math.hypot(p[0] - 1.4, p[1] + 4.6) < 1.1 || Math.hypot(p[0] - x, p[1] - z) < 1.75 || p[0] > 8.7) continue; b.at([p[0], swept(...p) - 0.075, p[1]], b.random() * 3, () => stone(b, b.between(0.45, 0.85), 0.115, b.between(0.4, 0.7), { color: tinted(b, b.pick([0xc9a67a, 0xbd9870, 0xd3b58a]), 0.07), kind: 'stone', wear: 0.15 }, { round: 0.03, bites: 3 }, { cell: 0.1, error: 0.012 })); }
}
export const LIMBS: P3[][] = [[[0.1, 2.9, 0.1], [0.9, 3.7, 0.4], [1.9, 4.3, 0.5], [2.8, 4.5, 0.2]], [[-0.05, 2.6, 0], [-0.9, 3.4, 0.4], [-1.8, 4.2, 0.6], [-2.5, 4.9, 0.3]], [[0.15, 3.3, 0.1], [0.2, 4.3, -0.5], [0.6, 5.2, -1.2], [0.7, 5.9, -1.9]], [[0.1, 3.4, 0.1], [-0.3, 4.4, 0.5], [-0.2, 5.4, 1.2], [0.3, 6.1, 1.6]], [[0, 2.8, 0], [-0.8, 3.7, -0.7], [-1.4, 4.4, -1.6], [-1.6, 5.2, -2.3]]];
/** Low walls, steps, stones at the corners: what makes one place out of six houses. */
export function lanes(b: Builder): void {
  lowWall(b, [[-31.5, 0, -1.8], [-29.2, 0, 0.8], [-27.4, 0, 3.4], [-26.6, 0, 6.4]], [0.45, 0.8]);
  lowWall(b, [[-19.6, 0, -9.8], [-17.6, 0, -12.6], [-15.0, 0, -14.8]], [0.6]);
  lowWall(b, [[-5.6, 0, -15.6], [-3.6, 0, -14.6], [-3.2, 0, -12.8]], [0.3]);
  lowWall(b, [[15.0, 0, 6.9], [17.6, 0, 7.6], [20.6, 0, 7.4], [23.6, 0, 6.2]], [0.5]);
  lowWall(b, [[29.9, 0, 5.6], [32.6, 0, 4.4], [35.0, 0, 2.2]], [0.7], 3);
  lowWall(b, [[12.9, 0, -20.6], [13.6, 0, -23.4], [16.2, 0, -26.0]], [0.4]);
  lowWall(b, [[5.2, 0, 13.6], [8.6, 0, 13.2], [10.6, 0, 13.9]], [0.5]);
  LAMPS.forEach(([x, z, yaw]) => b.at([x, swept(x, z), z], yaw, () => lampPost(b)));
  notice(b); busStop(b);
  b.at([6.0, swept(6, -3.4), -3.4], 2.3, () => bench(b, 1.7, 0.43, 0.42));
  // The post of the name: a leaf over the road, seen at two hundred.
  b.at([-13.5, swept(-13.5, 15.8), 15.8], 0.32, () => { for (const x of [-0.9, 0.9]) b.tube(curve([[x * 1.2, -0.2, 0], [x, 1.8, 0], [x * 0.7, 3.9, 0]], 10), (t) => 0.13 - 0.05 * t, 9, { color: 0x7c4227, kind: 'metal', wear: 0.4 }); b.at([0, 4.15, 0], 0.0, () => { for (const [x, y, r] of [[-1.05, 0, 0.42], [0, 0.34, 0.54], [1.05, 0, 0.42]] as const) b.at([x, y, -0.13], 0, () => { b.slab(drop(r), 0.26, { color: 0x2f8f94, kind: 'metal', wear: 0.45, bevel: 0.07 }); b.at([-r * 0.3, 0.02, 0.262], 0, () => b.slab(drop(r * 0.3), 0.006, paint(0xbfdcd2, 0.3))); }); b.tube([[-1.5, -0.5, 0], [-0.6, -0.28, 0], [0, -0.22, 0], [0.6, -0.28, 0], [1.5, -0.5, 0]], 0.07, 8, iron(0x7c4227, 0.4)); }); });
}
/** What stood here before anybody: rocks that hold the wind, thorn, thick leaves. */
export const ROCKS: readonly [x: number, z: number, r: number, tall: number][] = [[-37, -17, 4.2, 1.15], [-33.2, -21.5, 2.7, 1.5], [-41, -10.5, 2.4, 0.9], [-28.5, -27, 2.2, 1.0], [37.5, -12.5, 4.6, 1.2], [33, -17.5, 2.9, 1.55], [41.5, -5.5, 2.3, 0.85], [28.5, -26, 2.5, 1.1], [3.5, -30.5, 2.6, 0.9], [-4.5, -33, 1.8, 1.2], [-37.5, 7, 1.5, 0.8], [37.5, 9.5, 1.7, 0.75], [-13, -44, 6.4, 1.05], [-3.5, -49, 4.6, 1.5], [11.5, -47, 5.6, 1.15], [30, -40, 5.2, 1.35], [-31, -39, 4.4, 1.2], [21.5, 12.2, 0.95, 0.8], [-28.2, 12.2, 0.8, 0.8]];
export function rocks(b: Builder): void {
  ROCKS.forEach(([x, z, r, tall], k) => seated(b, x, z, r, { yaw: k * 1.7, tall, color: [0xbd6f49, 0xb4643f, 0xc27a52, 0xa95c3c][k % 4], fallen: r > 2 ? 7 : 3 }));
  for (const [x, z, s] of [[-34.5, -13.4, 1.1], [-30.4, -17.8, 0.8], [33.5, -10.2, 1.2], [39, -2.6, 0.8], [-35.4, 8.6, 0.7], [19.9, 12.8, 0.75], [-29.6, 13.2, 0.6], [6.4, -27.2, 0.8]] as const) agave(b, x, z, s);
  for (let k = 0; k < 40; k++) { const a = b.random() * TAU, r = b.between(16, 44), x = Math.sin(a) * r, z = Math.cos(a) * r - 3; if ((z > 12 && z < 28) || Math.hypot(x, z) < 15) continue; straw(b, x, z, 14, 0.25, b.between(0.35, 0.65)); if (k % 3 === 0) pebble(b, x + 0.5, z, b.between(0.1, 0.24)); }
}

// --- Dry ---------------------------------------------------------------------------------------------------------

/** What sits against the walls: banks of sand, that go when the place is swept. */
export function sands(b: Builder): void {
  for (const [x, z, yaw, w, d, h] of [
    [-13.2, -2.2, 0, 4.4, 2.6, 1.05], [-4.4, -2.2, 0, 2.2, 1.3, 0.42], [-16.9, -6.2, -1.57, 3.6, 2.2, 1.2], [-2.75, -5.2, 1.57, 5.4, 3.0, 1.5], [-12.5, 2.0, 0, 3.2, 1.6, 0.55], [1.2, -11.7, -0.1, 5.2, 2.6, 1.0], [-3.9, -13.3, -0.1, 2.6, 2, 0.9],
    [16.2, -3.6, -0.14, 3.2, 2.6, 1.15], [22.6, -4.5, -0.14, 5.0, 2.3, 0.62], [25.4, -5.0, -0.14, 3.2, 2.4, 1.3], [-24.3, -7.0, 0.5, 4.6, 2.4, 1.05], [18.6, -17.3, -0.35, 4.8, 2.6, 1.15], [-10.6, -16.4, 0.12, 6.2, 2.4, 0.95], [28.4, -0.4, -0.5, 4.2, 2.0, 0.6], [13.4, 14.9, 0, 3.0, 1.9, 0.62], [8.4, 3.55, 0.35, 1.9, 1.3, 0.42],
  ] as const) bank(b, x, z, yaw, w, d, h, { land: dusty });
  for (const [x, z, yaw, w, d, h] of [[-2.4, 3.7, 0.25, 4.6, 3.2, 0.62], [4.2, 3.4, -0.2, 4.2, 2.9, 0.55], [1.6, 7.0, 0.1, 6, 2.6, 0.42], [6.5, -9.0, 0.3, 4.6, 4.2, 0.75], [-19.8, 1.2, 0.1, 4, 3, 0.6], [14.6, 6.8, -0.2, 7, 2.8, 0.5]] as const) bank(b, x, z - d / 2, yaw, w, d, h, { crest: 0.6, land: dusty });
  for (const [x, z, r] of [[-20.4, 7.4, 1.6], [-17, 7.4, 1.9], [1.4, -4.6, 0.9]] as const) skirt(b, x, z, r, 0.32, 0.9, dusty);
}
/** The gestures that stopped: a chair on its side, a game not finished, clothes gone stiff, boards. */
export function frozen(b: Builder): void {
  const on = (x: number, z: number, yaw: number, draw: () => void, dy = 0) => b.at([x, dusty(x, z) + dy, z], yaw, draw), old = oak(0x9a8468, 0.6);
  for (const [x, z, r] of [[1.5, 7.4, 0.5], [-12.2, 4.4, 0.62], [15.6, 9.4, 0.55], [25.2, 2.2, 0.5], [-6.6, 13.4, 0.6], [4.4, -7.2, 0.5], [-24.6, 3.4, 0.45], [17.8, 11.2, 0.6]] as const) brush(b, x, z, r, dusty);
  // A game of cards on a crate, two stools, one of them down. It was somebody's turn.
  on(3.6, -5.8, 0.4, () => { b.box(0.7, 0.58, 0.6, { ...old, bevel: 0.03 }); for (let k = 0; k < 7; k++) b.at([b.between(-0.24, 0.24), 0.585 + k * 0.002, b.between(-0.2, 0.2)], b.random() * 3, () => b.slabFlat(0.075, 0.11, paint(k % 2 ? 0xe9dcc0 : 0xb0604c, 0.3))); b.at([0.24, 0.585, -0.2], 0, () => cup(b, 0.045, 0xb9ab92)); b.at([-0.85, 0, 0.1], 0, () => stool(b, 0.42, 0.18, 0x8a6a4c)); b.at([0.95, 0.18, 0.25], 0.8, () => stool(b, 0.42, 0.18, 0x8a6a4c), 1.5); }, -0.06);
  // Washing nobody took in: grey, one sleeve gone.
  into(b, 'low', () => { timber(b, [3.6, 0, 1.6], [3.7, 2.3, 1.6], 0.1, 0.1, old); rope(b, [2.9, 2.35, 0.02], [3.7, 2.2, 1.6], 0.12); });
  for (const [x, z, yaw, w, long] of [[-8.0, -14.2, 0.5, 0.62, 0.9], [-9.1, -14.0, 0.5, 0.5, 0.7]] as const) on(x, z, yaw, () => rag(b, w, long), 1.95); b.at([0, 0, 0], 0, () => { timber(b, [-7.0, 0, -14.8], [-7.05, 2.3, -14.75], 0.1, 0.1, old); timber(b, [-10.2, 0, -13.2], [-10.25, 2.25, -13.2], 0.1, 0.1, old); rope(b, [-7.05, 2.2, -14.75], [-10.25, 2.15, -13.2], 0.22); });
  // Boards over the glass; a broom where it was left; a bucket on its side at the pump.
  b.at([-11.95, 0, -2.2], 0, () => { for (const [y, w, roll] of [[1.5, 3.3, 0.06], [2.15, 3.1, -0.1], [2.65, 2.2, 0.16]] as const) b.at([0, y, 0.03], 0, () => b.slab(rectangle(w, 0.22, 0.02), 0.045, { ...old, bevel: 0.012 }), 0, roll); });
  into(b, 'tall', () => { for (const [y, roll] of [[1.3, 0.12], [1.85, -0.14]] as const) b.at([-1.25, y, 0.08], 0, () => b.slab(rectangle(1.5, 0.2, 0.02), 0.04, { ...old, bevel: 0.012 }), 0, roll); }); into(b, 'stairs', () => { for (const [y, roll] of [[1.3, -0.1], [1.8, 0.15]] as const) b.at([1.35, y, 0.08], 0, () => b.slab(rectangle(1.6, 0.2, 0.02), 0.04, { ...old, bevel: 0.012 }), 0, roll); });
  on(-15.0, 9.0, 0.7, () => b.at([0, 0.13, 0], 0, () => bucket(b, 0.16, 0.28, 0x9b8a74), 1.45));
  b.at([-3.35, 0.35, -2.0], 0, () => { b.tube([[0, 0, 0.25], [0.12, 1.55, 0.04]], 0.018, 6, old); for (let k = 0; k < 26; k++) b.tube([[0, 0.02, 0.25], [b.between(-0.17, 0.12), -0.36, 0.3 + b.between(-0.07, 0.09)]], 0.006, 3, { color: b.pick([0xb59a5e, 0xa08850]), kind: 'straw', ghost: true }, false); });
  // The leaf of the sign, fallen from its wall, half drunk by the sand.
  on(-15.6, 0.6, 0.5, () => b.at([0, 0.35, 0], 0, () => b.clay(prism(archway(1.6, 1.0, 0, 0, 0.5), 0, 0.06, 0.02), { color: 0x8a4a2e, kind: 'metal', wear: 0.6, ghost: true }, { cell: 0.06 }), -0.75, 0.2));
  // Dead bulbs under the great leaf: the cord fell on one side.
  const [x0, y0, z0] = skinAt(0.35, 0.95); b.tube(curve([[x0, y0 - 0.1, z0], [x0 + 1.4, 3.1, z0 + 0.4], [x0 + 2.3, 1.2, z0 + 0.5], [x0 + 3.3, dusty(x0 + 3.3, z0 + 0.7) + 0.02, z0 + 0.7], [x0 + 4.6, dusty(x0 + 4.6, z0 + 0.4) + 0.02, z0 + 0.4]], 40), 0.012, 5, iron(0x2f2a28)); 
  for (const [t, x, y, z] of [[0, x0 + 0.7, 4.2, z0 + 0.15], [1, x0 + 1.6, 2.7, z0 + 0.42], [2, x0 + 2.25, 1.35, z0 + 0.5], [3, x0 + 3.7, dusty(x0 + 3.7, z0 + 0.65) + 0.07, z0 + 0.65]] as const) b.at([x, y - 0.08, z], t, () => b.clay(ellipsoid(0.055, 0.075, 0.055), { color: 0x8f8a78, kind: 'glass', ghost: true }, { cell: 0.025 }));
  // A wheel, a drum; the prints of nobody.
  on(7.4, -4.2, 0.4, () => b.at([0, 0.2, 0], 0, () => b.lathe([[0, -0.42], [0.29, -0.42], [0.31, -0.3], [0.29, 0], [0.31, 0.02], [0.29, 0.1], [0.3, 0.42], [0, 0.42]], 16, { color: 0x8a5a44, kind: 'metal', wear: 0.6, ghost: true }), 0, 1.5));
  on(0.4, 3.2, 0.3, () => b.at([0, 0.06, 0], 0, () => tyre(b, 0.37, 0.23), 0.35));
}
/** A shirt of eleven summers. */
function rag(b: Builder, w: number, long: number): void { b.sheet((u, v) => { const p = 0.5 - u, tear = v > 0.75 ? 0.14 * Math.sin(u * 19) * (v - 0.75) * 4 : 0; return [p * w * (1 + 0.12 * v), 0.15 - v * long + tear, 0.05 * Math.sin(u * 11) * v + 0.12 * v * v]; }, 14, 12, 0.012, { color: 0xb5a78e, kind: 'cloth', wear: 0.6, ghost: true }); }
/** The blue pickup, 4.3 m, looking along +z. `buried`: sand to its windows. */
export function pickup(b: Builder, buried: boolean): void {
  const wells = ([[-1.4, 0.48], [1.35, 0.48]] as const).map(([z, r]) => cylinder(r, 3, 0).at(-1.5, 0.42, z, 0, 0, -Math.PI / 2));
  const cab = fuse(0.12, box(1.62, 0.62, 1.55, 0.2).at(0, 0.5, 1.35), box(1.72, 0.72, 1.3, 0.14).at(0, 0.45, 0.15), box(1.42, 0.78, 1.12, 0.24).at(0, 1.1, 0.12), box(1.74, 0.62, 1.9, 0.08).at(0, 0.48, -1.25)), glass = fuse(0, prism(rect(1.16, 0.42, 0, 0, 0.09), -3, 3).at(0, 1.48, 0), prism(rect(0.78, 0.42, 0, 0, 0.09), -3, 3).at(0, 1.48, 0.12, Math.PI / 2));
  const open = box(1.5, 0.8, 1.66, 0.05).at(0, 0.72, -1.27), room = box(1.26, 1.1, 0.98, 0.15).at(0, 0.72, 0.12);
  b.clay(carve(0.02, cab, ...wells, open, glass, room).uneven(buried ? 0.01 : 0.003, 0.5, 4), (x, y, z) => { const rust = Math.sin(x * 7 + z * 4) * Math.sin(y * 9 - z * 3) + 0.5 * Math.sin(z * 15 + y * 8); return { color: rust > (buried ? 0.55 : 1.0) || y < 0.5 ? 0x8a5236 : y > 1.02 && y < 1.08 ? 0xe4d6bd : buried ? 0x7f9a9c : 0x5b8fa3, kind: 'metal', wear: buried ? 0.5 : 0.2 }; }, { cell: 0.05, error: 0.006 });
  b.at([0, 1.48, 0.62], 0, () => b.slab(rectangle(1.2, 0.46, 0.08), 0.01, { color: HUE.glass, kind: 'glass', ghost: true, front: true, bevel: 0 }), -0.2);
  for (const s of [-1, 1]) for (const z of [1.35, -1.4]) b.at([s * 0.72, 0.42, z], 0, () => b.at([0, -0.11, 0], 0, () => { tyre(b, 0.41, 0.24); b.lathe([[0, 0.02], [0.23, 0.02], [0.23, 0.22], [0.1, 0.24], [0, 0.26]], 16, iron(0xe4d6bd, 0.3)); }), 0, -s * Math.PI / 2);
  for (const s of [-1, 1]) b.at([s * 0.56, 0.86, 2.1], 0, () => { b.clay(torus(0.15, 0.03).at(0, 0, 0, 0, Math.PI / 2), iron(0xcbbd9c, 0.3), { cell: 0.025 }); b.slab(disc(0.14, 0, 0, 18), 0.02, { color: 0xffe9bf, kind: 'lamp', glow: 0.35, ghost: true }); });
  for (let k = 0; k < 5; k++) b.at([0, 0.62 + k * 0.075, 2.1], 0, () => b.slab(rectangle(0.72 - 0.02 * k, 0.034), 0.035, iron(0xcbbd9c, 0.3))); b.at([0, 0.5, 2.18], 0, () => b.slab(rectangle(1.7, 0.15, 0.06), 0.07, iron(0xcbbd9c, 0.35)));
  if (buried) b.at([0, 0, 0], 0, () => { for (const [w, x, z, yaw, d, h] of [[3.6, 0.85, 0, Math.PI / 2, 1.7, 0.95], [3.8, -0.85, 0, -Math.PI / 2, 1.3, 0.6], [1.9, 0, 2.1, 0, 1.3, 0.55]] as const) bank(b, x, z, yaw, w, d, h, { land: () => 0 }); b.sheet((u, v) => [(0.5 - u) * 1.48, 0.86 + 0.16 * Math.sin(u * 3.1) * Math.sin(v * 3), -2.05 + v * 1.6], 8, 8, 0.02, { color: 0xc99a63, kind: 'sand', wear: 0, ghost: true }); });
}
export const PICKUP: Record<'buried' | 'clean', [x: number, z: number, yaw: number]> = { buried: [-9.2, 5.2, 1.9], clean: [-7.0, 5.0, 1.75] };
export { root };
