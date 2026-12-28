import { stone } from '../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse, prism, rect } from '../architecture/clay/sdf';
import { bent, curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { crate, foliage, HUE, main, timber, valve } from '../quarter/fittings';
import { cup, drum, lerp, log, rim, TAU, tyre } from '../quarter/parts-a';
import { bench, cushion } from '../quarter/parts-b';
import { envelope } from '../quarter/parts-C';
import { cloth, metal, paint, TONE, wood } from './iron';
import { agave, bank, garden, grass, lowWall, pebble, seated, skirt } from './ground';
import { brim, HALL, homeLand, ruts } from './plan';

/** The sign: no word, his face. A disc of iron on the post of a line which goes nowhere now. */
export const SIGN = { x: -8.6, z: 9.4, y: 4.35, yaw: 0.38, out: 1.35 } as const;
export const PUMP = { x: 6.1, z: 5.2 } as const;
export const TANK = { x: 6.6, z: -11.2 } as const;
/** The way of the water from the tap to the pump, x and z. */
export const TRENCH: [P2, P2] = [[4.42, 1.42], [5.72, 4.3]];
/** Foot of the pole of the washing line, and of the tree. */
export const LINE = { x: -10.4, z: 0.6 } as const, TREE = { x: 11.0, z: 0.4 } as const;

export function yard(b: Builder): void { pump(b); tank(b); seat(b); wreck(b); post(b); border(b); line(b); edges(b); things(b); behind(b); }

/** A pump of the old kind: its glass top is a bud, its handle is worn to the metal. */
function pump(b: Builder): void {
  b.at([PUMP.x, 0, PUMP.z], -0.35, () => {
    b.clay(fuse(0.03, box(1.7, 0.4, 1.15, 0.14).at(0, -0.22, 0), box(1.1, 0.12, 0.7, 0.05).at(0, 0.16, 0)).uneven(0.012, 0.4, 3, 2), { color: 0xd8bf95, kind: 'stone', wear: 0.2 }, { cell: 0.07, error: 0.006, floor: -0.2 });
    b.at([0, 0.27, 0], 0, () => {
      b.clay(carve(0.015, fuse(0.03, box(0.62, 1.35, 0.44, 0.12), box(0.68, 0.14, 0.5, 0.05), box(0.68, 0.1, 0.5, 0.04).at(0, 1.0, 0)), prism(rect(0.4, 0.3, 0, 1.2, 0.06), 0.16, 0.5)).uneven(0.007, 0.3, 7), (_, y) => ({ color: y > 1.0 ? 0xe9d9b5 : y < 0.14 ? 0x7a4a34 : 0xb0432e, kind: 'metal', wear: 0.22 }), { cell: 0.04, error: 0.004 });
      // The dial counts litres with a needle.
      b.at([0, 1.2, 0.165], 0, () => { b.slab(rectangle(0.38, 0.28, 0.05), 0.01, { color: 0xf0e0bb, kind: 'glass', glow: 0.4, bevel: 0 }); for (let k = 0; k < 7; k++) { const a = lerp(-1.1, 1.1, k / 6); b.at([Math.sin(a) * 0.12, Math.cos(a) * 0.12 - 0.07, 0.01], 0, () => b.slab(rectangle(0.012, 0.035), 0.003, paint(0x4b2d1f)), 0, -a); } b.at([0, -0.07, 0.014], 0, () => b.slab(rectangle(0.012, 0.13, 0, 0, 0.055), 0.004, paint(0xc2452e)), 0, 0.5); });
      b.at([0, 1.35, 0], 0, () => { b.lathe([[0.2, 0], [0.22, 0.03], [0.1, 0.07], [0.1, 0.12]], 16, metal(0x7a4a34)); b.lathe([[0.1, 0.1], [0.22, 0.2], [0.265, 0.34], [0.22, 0.5], [0.1, 0.62], [0, 0.7]], 18, { color: 0xf3d9a0, kind: 'glass', glow: 0.75, ghost: true }); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; b.tube(Array.from({ length: 8 }, (_, n) => { const t = n / 7, r = 0.1 + 0.175 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86); return [Math.sin(a) * r, 0.1 + t * 0.56, Math.cos(a) * r] as P3; }), (t) => 0.028 * (1 - 0.7 * t), 6, metal(0x5fa893)); } });
      b.tube(bent([[0.33, 1.0, 0.05], [0.52, 1.0, 0.1], [0.62, 0.35, 0.2], [0.5, 0.12, 0.3], [0.42, 0.55, 0.12], [0.36, 0.72, 0.08]], 0.12), 0.03, 8, { color: 0x2f2a28, kind: 'plain', wear: 0.2, ghost: true });
      b.at([0.36, 0.74, 0.08], 0.3, () => { b.tube([[0, 0, 0], [0, 0.12, 0.02], [0, 0.18, 0.12]], (t) => 0.036 - 0.018 * t, 8, metal(HUE.brass)); b.tube([[0, 0.02, 0.05], [0, 0.1, 0.09]], 0.012, 5, metal(HUE.hand)); });
      b.at([-0.32, 0.8, 0], 0, () => { b.lathe([[0.05, 0], [0.05, 0.04], [0, 0.045]], 10, metal(TONE.iron)); }, 0, Math.PI / 2); b.tube([[-0.37, 0.8, 0], [-0.4, 0.5, 0.18]], 0.022, 7, metal(HUE.hand, 0.2)); b.tube([[-0.4, 0.5, 0.18], [-0.52, 0.49, 0.18]], 0.026, 7, wood(0x8a5a3c));
    });
    for (const s of [-1, 1]) b.at([s * 0.98, 0, 0.35], 0, () => b.lathe([[0.1, -0.2], [0.1, 0.62], [0.08, 0.7], [0, 0.72]], 12, { color: s > 0 ? 0xe9d9b5 : 0xb0432e, kind: 'metal', wear: 0.3 }));
    b.at([-0.62, 0.17, 0.3], 0.4, () => { b.lathe([[0.1, 0], [0.13, 0.02], [0.12, 0.2], [0.05, 0.25], [0.05, 0.28], [0, 0.28]], 14, metal(0x5fa893, 0.3)); b.tube(curve([[0.1, 0.18, 0], [0.22, 0.24, 0], [0.24, 0.3, 0]], 7), 0.02, 6, metal(0x5fa893)); });
  });
}
/** What falls on the hat comes here; what the leaf drinks at dawn too. The pipe goes to the wall, to the trough and nowhere else. */
function tank(b: Builder): void {
  const { x, z } = TANK;
  b.at([x, 0, z], 0.3, () => {
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.785, s = Math.sin(a), c = Math.cos(a); log(b, [s * 1.25, -0.3, c * 1.25], [s * 0.88, 2.2, c * 0.88], 0.1, 0.085, { ...wood(0x7a5238), ghost: false }); log(b, [s * 1.14, 0.45, c * 1.14], [Math.sin(a + TAU / 4) * 0.95, 1.7, Math.cos(a + TAU / 4) * 0.95], 0.045, 0.04, wood(0x7a5238)); }
    b.at([0, 2.2, 0], 0, () => { b.box(2.1, 0.12, 2.1, wood(0x8a5f3f)); for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU; b.at([Math.sin(a) * 0.98, 0.12, Math.cos(a) * 0.98], a, () => b.slab(rectangle(0.285, 1.5, 0.01, 0, 0.75), 0.05, { ...wood(k % 7 === 3 ? 0x8fa39a : b.pick([0xb98a5c, 0xa9784c, 0xc49a6a])), wear: 0.3, bevel: 0.012 }), -0.02); } for (const y of [0.35, 0.85, 1.35]) b.tube(Array.from({ length: 33 }, (_, k) => [Math.sin((k / 32) * TAU) * (1.045 - (y - 0.12) * 0.02), y, Math.cos((k / 32) * TAU) * (1.045 - (y - 0.12) * 0.02)] as P3), 0.022, 5, metal(TONE.iron), false); b.at([0, 1.55, 0], 0, () => b.lathe([[1.1, 0], [1.08, 0.05], [0.12, 0.42], [0, 0.44]], 22, metal(0xb98a5e, 0.35))); });
    b.tube([[0, 4.1, 0], [0, 4.75, 0]], 0.07, 9, metal(0x5fa893));
  });
  const c = HUE.water, wall = HALL.w / 2 + 0.16;
  // From the rim of the hat, then down to the tap by the door of the lean-to and to the pump.
  const rimAt = brim(2.32, 1);
  b.tube(bent([[rimAt[0], rimAt[1] - 0.02, rimAt[2]], [rimAt[0] + 0.1, 3.95, rimAt[2] - 0.35], [x - 0.5, 3.95, z + 0.4]], 0.2), 0.055, 9, metal(0x5fa893));
  main(b, [[x - 0.3, 2.2, z + 0.7], [x - 0.3, 0.3, z + 0.7], [x - 0.3, 0.3, -9.0], [wall - 0.35, 0.3, -9.0]], 0.09, { every: 2, color: c });
  // Into the wall by the back, out of it by the tap, then under flat stones to the foot of the pump. One stone is missing: there it was mended (states.ts).
  main(b, [[wall - 0.35, 0.42, -1.5], [wall + 0.12, 0.42, -1.5], [wall + 0.12, 1.02, -1.5], [wall + 0.12, 1.02, 1.15], [wall + 0.12, -0.12, 1.15]], 0.085, { every: 2.1, color: c });
  main(b, [[TRENCH[1][0], -0.14, TRENCH[1][1]], [TRENCH[1][0], 0.2, TRENCH[1][1]], [PUMP.x - 0.2, 0.2, PUMP.z - 0.3]], 0.085, { every: 3, color: c });
  const [from, to] = TRENCH, way = Math.atan2(to[0] - from[0], to[1] - from[1]), run = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (let s = 0.16; s < run - 0.1; s += 0.33) { const t = s / run; if (Math.abs(t - 0.5) < 0.14) continue; b.at([lerp(from[0], to[0], t), -0.1, lerp(from[1], to[1], t)], way + b.between(-0.06, 0.06), () => stone(b, b.between(0.46, 0.56), 0.17, 0.31, { color: b.pick([0xd3b083, 0xc79c6c, 0xc08c60]), kind: 'stone' }, {}, { cell: 0.07, error: 0.01 }), 0, b.between(-0.04, 0.04)); }
  b.at([wall + 0.2, 1.02, -0.6], Math.PI / 2, () => valve(b, 0.17, 0.16));
  // The trough under the tap, hollowed in one block.
  b.at([wall + 0.62, 0, 0.35], 0.06, () => { b.clay(carve(0.03, box(0.75, 0.55, 1.35, 0.09).at(0, -0.08, 0), box(0.53, 0.6, 1.1, 0.07).at(0, 0.13, 0)).uneven(0.012, 0.35, 5, 2), { color: 0xcfae80, kind: 'stone', wear: 0.2 }, { cell: 0.055, error: 0.006 }); b.at([0, 0.37, 0], 0, () => b.box(0.55, 0.012, 1.12, { color: 0x4a9a9c, kind: 'water', bevel: 0, ghost: true })); });
}
/** The back seat of a car which had no more use for it. The best place to see the road, and who does not come. */
function seat(b: Builder): void {
  b.at([-5.0, 0, 1.15], 0.22, () => {
    const hide: Look = { color: 0xa2573a, kind: 'plain', wear: 0.3 };
    for (const s of [-1, 1]) { timber(b, [s * 0.6, 0.08, -0.35], [s * 0.6, 0.08, 0.35], 0.16, 0.16, { ...wood(0x6b4a34), ghost: false }); }
    b.clay(fuse(0.03, ...[-0.48, 0, 0.48].map((x) => box(0.5, 0.26, 0.62, 0.1).at(x, 0.15, 0.03)), box(1.5, 0.12, 0.6, 0.04).at(0, 0.13, 0.03)).uneven(0.012, 0.25, 2, 2), hide, { cell: 0.045, error: 0.005 });
    b.clay(fuse(0.03, ...[-0.48, 0, 0.48].map((x) => box(0.5, 0.66, 0.22, 0.09).at(x, 0, 0))).uneven(0.012, 0.25, 6, 2).at(0, 0.32, -0.3, 0, -0.2), hide, { cell: 0.045, error: 0.005 });
    b.at([0.42, 0.62, -0.18], 0.2, () => b.slab([[-0.09, -0.02], [0.08, 0.0], [0.1, 0.07], [-0.06, 0.09]], 0.012, cloth(0xe6cf9a)), -0.25);
    b.at([-0.42, 0.42, 0.02], 0.3, () => cushion(b, 0.42, 0.38, 0.11, 0x7fa39a, 0xe6d2ab));
  });
  b.at([-3.95, 0, 1.75], 0.3, () => { drum(b, 0x8fa58d, { r: 0.24, h: 0.46, wear: 0.4 }); b.at([0.06, 0.46, 0.02], 0, () => cup(b, 0.045, TONE.red)); b.at([-0.08, 0.46, -0.03], 0.4, () => { b.box(0.24, 0.15, 0.1, { ...metal(0xd9b878, 0.2), bevel: 0.02, soft: true }); b.at([-0.05, 0.075, 0.05], 0, () => b.lathe([[0.045, 0], [0.04, 0.008], [0, 0.01]], 12, metal(0x5a3826)), Math.PI / 2); b.tube([[0.1, 0.14, 0], [0.2, 0.42, -0.05]], 0.005, 4, metal(TONE.steel)); }); });
}
/** The truck before this one. A plant drives it now. */
function wreck(b: Builder): void {
  b.at([-12.2, -0.42, 4.6], 0.95, () => b.at([0, 0, 0], 0, () => {
    const rust = (x: number, y: number, z: number): Look => { const n = Math.sin(x * 5 + z * 3) + Math.sin(y * 7 - z * 4.3) + Math.sin(x * 11 + y * 9); return { color: n > 0.9 ? 0x7fa39a : n > 0.2 ? 0xb06d44 : n > -0.9 ? 0x985638 : 0x7d4530, kind: 'stone', wear: 0.3 }; };
    const cab = fuse(0.07, box(1.55, 0.72, 1.25, 0.14).at(0, 0.5, -0.35), box(1.4, 0.74, 1.05, 0.2).at(0, 1.1, -0.42), ellipsoid(0.52, 0.42, 0.85).at(0, 0.86, 0.8), ...[-1, 1].map((s) => ellipsoid(0.3, 0.36, 0.62).at(s * 0.68, 0.62, 0.95)));
    b.clay(carve(0.025, cab, box(1.24, 1.1, 0.95, 0.1).at(0, 0.62, -0.38), box(2.2, 0.42, 0.62, 0.09).at(0, 1.22, -0.42), prism(rect(1.1, 0.42, 0, 1.43, 0.1), -0.4, 1.4), prism(rect(0.95, 0.34, 0, 1.45, 0.08), -1.4, -0.4), prism(rect(0.5, 0.3, 0, 0.86, 0.12), 1.35, 2), ...[-1, 1].map((s) => cylinder(0.36, 0.8).at(s * 0.95 - 0.4, 0.42, 0.98, 0, 0, -Math.PI / 2))).uneven(0.016, 0.35, 9, 2), rust, { cell: 0.05, error: 0.006, bump: 0.12 });
    b.at([0, 0.52, -1.85], 0, () => { for (const s of [-1, 1]) { b.at([s * 0.74, 0.0, 0], 0, () => b.slab([[-0.02, 0], [0.02, 0], [0.02, 0.5], [-0.02, 0.5]], 1.7, metal(0x8a4c30, 0.5)), 0, s * -0.05); } b.at([0, 0.02, 0.85], 0, () => b.box(1.45, 0.05, 1.7, wood(0x8a6545, 0.4))); });
    for (const s of [-1, 1]) b.at([s * 0.5, 0.95, 1.52], 0, () => { b.lathe([[0.14, -0.08], [0.15, 0.03], [0.12, 0.05], [0.11, 0.0], [0, -0.03]], 16, metal(s > 0 ? 0xc9bda2 : 0x6e3b28, 0.4)); }, Math.PI / 2);
    for (const s of [-1, 1]) if (s > 0) b.at([0.7, 0.4, 0.98], 0, () => tyre(b, 0.36, 0.22), 0, -Math.PI / 2);
  }), 0.05, 0.13);
}
/** The post by the road, seen from far, his hat and his moustache cut in iron. */
function post(b: Builder): void {
  const { x, z } = SIGN;
  b.at([x, 0, z], SIGN.yaw, () => { log(b, [0, -0.5, 0], [0.1, 5.7, -0.05], 0.15, 0.1, { ...wood(0x7a5a42, 0.35), ghost: false }); log(b, [-0.75, 5.18, -0.02], [2.35, 5.27, 0], 0.07, 0.055, wood(0x7a5a42)); log(b, [0.08, 4.2, -0.02], [0.85, 5.18, 0], 0.045, 0.04, wood(0x7a5a42)); for (const s of [-0.65, 2.2]) b.at([s, 5.2, -0.04], 0, () => b.lathe([[0.03, 0], [0.055, 0.03], [0.035, 0.07], [0.055, 0.1], [0, 0.13]], 9, { color: 0x7fb0a0, kind: 'glass', ghost: true })); b.at([0, 0, 0], 0, () => stone(b, 0.5, 0.3, 0.45, { color: 0xc69a68, kind: 'stone' })); b.at([0.42, 0, 0.2], 0.4, () => stone(b, 0.34, 0.22, 0.3, { color: 0xb98a5c, kind: 'stone' })); });
}
/** The disc itself, about its middle: it hangs straight or does not (states.ts). */
export function face(b: Builder): void {
  const R = 1.05;
  for (const turn of [0, Math.PI]) b.at([0, 0, 0], turn, () => {
    b.slab(disc(R, 0, 0, 56), 0.035, { ...metal(0xb0432e, 0.22), bevel: 0.012 });
    b.at([0, 0, 0.035], 0, () => b.slab(disc(R - 0.08, 0, 0, 56), 0.008, { ...metal(0xe9d6ab, 0.2), bevel: 0.003 }));
    b.at([0, 0, 0.043], 0, () => {
      // Cut with a jigsaw, not with shears: long curves, a point only where a tip is wanted.
      const cut = (line: P2[], parts: number): P2[] => curve(line.map(([x, y]): P3 => [x, y, 0]), parts).map(([x, y]): P2 => [x, y]), mirror = (line: P2[]): P2[] => line.map(([x, y]): P2 => [-x, y]).reverse();
      const brim: P2[] = cut([[-0.84, 0.31], [-0.72, 0.29], [-0.52, 0.24], [-0.34, 0.24]], 9), crown: P2[] = cut([[-0.33, 0.27], [-0.3, 0.48], [-0.25, 0.66], [-0.13, 0.75], [0, 0.69]], 14), under: P2[] = cut([[0, 0.06], [-0.3, 0.075], [-0.55, 0.12], [-0.76, 0.2], [-0.84, 0.31]], 14).slice(0, -1);
      b.slab([...brim, ...crown, ...mirror(crown).slice(1), ...mirror(brim), ...mirror(under).slice(0, -1), ...under], 0.03, { ...metal(0xc79c5b, 0.15), bevel: 0.01 });
      const band = cut([[-0.335, 0.26], [0, 0.235], [0.335, 0.26]], 10); b.at([0, 0, 0.03], 0, () => b.slab([...band, ...cut([[0.312, 0.39], [0, 0.365], [-0.312, 0.39]], 10)], 0.012, metal(TONE.red)));
      for (const s of [-1, 1]) {
        const half = [...cut([[0, -0.2], [0.09, -0.135], [0.22, -0.12], [0.38, -0.19], [0.52, -0.34], [0.64, -0.4], [0.73, -0.36], [0.76, -0.25]], 22), ...cut([[0.765, -0.25], [0.79, -0.4], [0.72, -0.51], [0.58, -0.55], [0.4, -0.52], [0.2, -0.42], [0.08, -0.35], [0, -0.33]], 22)];
        b.slab(s > 0 ? half : mirror(half), 0.035, { ...metal(TONE.hair, 0.1), bevel: 0.01 });
        // Half closed, as he looks at the sun.
        b.at([s * 0.24, 0.0, 0], 0, () => b.slab(Array.from({ length: 15 }, (_, k): P2 => { const a = Math.PI * (1 + k / 14); return [Math.cos(a) * 0.085, 0.01 + Math.sin(a) * 0.09]; }), 0.02, metal(0x2f1d14)));
      }
    });
  });
}
/** Where the yard ends: stones, the red rocks of the country, what likes to grow against them. Three depths, and the way to the door left free. */
function edges(b: Builder): void {
  lowWall(b, [[-8.0, 0, 12.2], [-10.6, 0, 12.9], [-13.2, 0, 12.2], [-14.9, 0, 9.2]], [0.62]); lowWall(b, [[8.3, 0, 12.2], [11, 0, 12.6], [13.6, 0, 11.2], [15.0, 0, 7.4], [15.1, 0, 4.4]], [0.33]);
  // By the road, a family on each side.
  for (const [x, z, r, tall] of [[-4.7, 15.0, 0.95, 1.05], [-3.75, 15.5, 0.5, 0.9], [-5.5, 14.25, 0.42, 0.9], [5.3, 14.6, 0.75, 0.95], [4.55, 15.2, 0.42, 0.9], [-15.2, 7.4, 1.3, 1.1], [-16.2, 9.0, 0.8, 1], [15.8, 2.2, 1.35, 1.15], [16.6, 4.4, 0.75, 1], [-13.6, -1.5, 0.9, 1.1]] as const) seated(b, x, z, r, { tall, yaw: x * 3, fallen: 4 });
  for (const [x, z, s] of [[-3.9, 14.6, 1.0], [-5.95, 15.1, 0.7], [4.65, 14.35, 0.85], [6.15, 14.95, 0.6], [-14.1, 8.1, 1.0], [14.5, 3.3, 1.0], [-8.4, 11.6, 0.7], [9.1, 11.6, 0.75]] as const) agave(b, x, z, s);
  for (const [x, z] of [[-4.3, 15.9], [-5.7, 15.6], [-3.1, 15.0], [5.9, 15.4], [4.0, 14.7], [-15, 5.9], [14.4, 1.4], [15.9, 5.6]] as const) grass(b, x, z, b.far ? 12 : 34, 0.3, 0.62);
  // What the wind has pushed against them.
  bank(b, -11, 12.75, 0.06, 5.5, 1.7, 0.3, { crest: 0.12 }); bank(b, 11.4, 12.2, -0.1, 5.0, 1.8, 0.3, { crest: 0.12 }); bank(b, -11.6, -6.0, 1.2, 5.6, 2.8, 0.45, { crest: 0.3 });
  garden(b);
}
/** Old tyres set in the sand on each side of the way in, white by the hand of somebody who drives at night. */
function border(b: Builder): void {
  for (const s of [-1, 1]) for (let k = 1; k < 5; k++) {
    const t = k / 4, x = s * (4.3 + 2.6 * t ** 1.3), z = 8.2 + 3.4 * t; if (s < 0 && k === 2) continue;
    b.at([x, 0.02 + b.between(-0.05, 0.04), z], s * (0.35 + t * 0.7) + b.between(-0.15, 0.15), () => b.at([0, 0, -0.1], 0, () => { b.lathe([[0.2, 0.06], [0.22, 0.02], [0.3, 0], [0.37, 0.02], [0.39, 0.07], [0.39, 0.15], [0.37, 0.2], [0.3, 0.22], [0.22, 0.2], [0.2, 0.16]], 22, { color: tinted(k), kind: 'plain', wear: 0.35 }); }, Math.PI / 2 + b.between(-0.12, 0.12)));
  }
  // The letter box: a bread tin on a spade.
  b.at([-6.7, 0, 13.7], 0.3, () => { log(b, [0, -0.3, 0], [0.04, 1.05, 0], 0.045, 0.04, { ...wood(0x8a5f3f), ghost: false }); b.at([0.04, 1.05, 0], 0, () => { b.sheet((u, v) => { const a = lerp(-0.1, Math.PI + 0.1, u); return [Math.cos(a) * 0.15, 0.13 + Math.sin(a) * 0.15, (v - 0.5) * 0.46]; }, 14, 2, 0.012, metal(0x3f6f7c, 0.25)); b.box(0.3, 0.13, 0.45, metal(0x3f6f7c, 0.25)); const end = Array.from({ length: 15 }, (_, k) => [Math.cos((k / 14) * Math.PI) * 0.148, 0.125 + Math.sin((k / 14) * Math.PI) * 0.148] as P2); b.at([0, 0, -0.225], 0, () => b.slab(end, 0.012, metal(0x3f6f7c, 0.25))); b.at([0, 0.13, 0.225], 0, () => b.at([0, -0.125, 0], 0, () => b.slab(end, 0.012, metal(0x4d8090, 0.2))), 1.95); for (let k = 0; k < 4; k++) b.at([-0.06 + k * 0.035, 0.132, 0.03 + k * 0.01], 0, () => b.box(0.018, 0.1 + 0.02 * (k % 2), 0.3, cloth([0xf3e6c8, 0xe9c98a, 0xefd0b0, 0xf3e6c8][k], 0)), 0, 0.16); b.tube([[0.16, 0.14, 0.1], [0.16, 0.36, 0.1]], 0.01, 5, metal(TONE.red)); b.at([0.166, 0.33, 0.06], -Math.PI / 2, () => b.slab(rectangle(0.13, 0.08), 0.01, metal(TONE.red))); }); });
}
const tinted = (k: number) => [0xe6d9bd, 0xd8c9a8, 0x8a7d70, 0xe2d2b0, 0xcdbd9c][k];
/** The pole of the line. What dries on it depends on the days. */
function line(b: Builder): void { b.at([LINE.x, 0, LINE.z], 0, () => { log(b, [0, -0.4, 0], [-0.08, 2.35, 0], 0.075, 0.06, { ...wood(0x7a5a42, 0.3), ghost: false }); log(b, [-0.08, 2.2, -0.45], [-0.08, 2.22, 0.45], 0.035, 0.03, wood(0x7a5a42)); }); }
/** Around: what was going to be useful. */
function things(b: Builder): void {
  b.at([8.35, 0, 1.9], 0, () => { for (let k = 0; k < 4; k++) b.at([b.between(-0.05, 0.05), k * 0.24, b.between(-0.05, 0.05)], k, () => tyre(b, 0.38, 0.24)); });
  b.at([7.75, 0, 2.35], -0.5, () => b.at([0, 0.35, 0], 0, () => { tyre(b, 0.36, 0.23); rim(b, 0.2, 0.23, 0xd9b878); }, 1.2));
  b.at([-7.3, 0, -1.2], 0.6, () => { drum(b, 0xb0432e, { h: 0.8, wear: 0.45 }); }); b.at([-7.95, 0.27, -0.3], 0.9, () => b.at([0, 0, 0], 0, () => drum(b, 0x7fa39a, { h: 0.78, wear: 0.4 }), -Math.PI / 2));
  b.at([-8.0, 0, -4.2], 1.2, () => crate(b, 0.7, 0.5, 0.36)); b.at([-7.9, 0.36, -4.2], 1.35, () => crate(b, 0.6, 0.44, 0.3));
  // A door without a house, a bonnet, wheels: leaned against the caravan.
  b.at([-6.62, 0, -4.55], -Math.PI / 2, () => { b.at([0.2, 0, 0], 0, () => b.slab([[-0.45, 0], [0.45, 0], [0.45, 0.62], [0.36, 1.1], [-0.2, 1.1], [-0.45, 0.62]], 0.05, { ...metal(0x7d9aa0, 0.35), bevel: 0.015, soft: true }, [[[-0.3, 0.64], [0.33, 0.64], [0.28, 1.0], [-0.14, 1.0]]]), -0.2); });
  // Grass that lives on nothing.
  for (const [x, z] of [[-4.3, 0.35], [4.55, 0.15], [-6.6, -2.7], [7.4, 5.9], [-5.9, 11.9], [-6.9, 12.7], [4.4, 13.3], [-11, 3.0], [-13, 6.0], [8.6, -1.5], [8.4, -8.8], [-9.0, 9.0], [10.6, 8.0], [-2.4, 14.6], [13, 6], [-10.8, -3], [8.4, 13.4], [-9.5, -9.5], [2.2, 14.9], [-10.2, 11.7], [11.2, 11.6], [-13.8, 10.6], [14.2, 7.6]] as const) grass(b, x, z, b.far ? 8 : 20);
  // From the road to the door, sleepers of the line that never came; they have sunk, not all as much.
  for (let k = 0; k < 9; k++) { if (k === 5) continue; const z = 3.9 + k * 1.22, x = 0.1 + 0.18 * Math.sin(k * 1.7); b.at([x, homeLand(x, z) - 0.115 + b.between(-0.03, 0.015), z], b.between(-0.09, 0.09), () => b.box(b.between(1.7, 2.2), 0.13, 0.27, { color: b.pick([0x8a6245, 0x7d5a42, 0x97704f]), kind: 'wood', wear: 0.35, bevel: 0.025, soft: true, ghost: true }), b.between(-0.03, 0.03), b.between(-0.04, 0.04)); }
  // Brush: grey balls of twigs that take the light, and rocks in families.
  for (const [x, z, r] of [[-5.5, 10.9, 0.34], [-1.9, 11.3, 0.24], [3.0, 12.2, 0.3], [5.4, 11.4, 0.36], [-8.2, 12.3, 0.4], [7.0, 12.9, 0.3], [-12.4, 8.0, 0.42], [11.8, 4.4, 0.36], [-10.6, 14.2, 0.36], [2.5, 7.6, 0.2]] as const) { const y = homeLand(x, z); for (let k = 0; k < 34; k++) { const a = b.random() * TAU, up = b.between(0.25, 1.35), long = r * b.between(0.8, 1.7); b.tube([[x, y - 0.02, z], [x + Math.cos(a) * Math.cos(up) * long * 0.5, y + Math.sin(up) * long * 0.62, z + Math.sin(a) * Math.cos(up) * long * 0.5], [x + Math.cos(a) * Math.cos(up) * long, y + Math.sin(up) * long * 0.95, z + Math.sin(a) * Math.cos(up) * long]], (t) => 0.011 * (1 - 0.6 * t), 3, { color: b.pick([0xc9b27a, 0xa89a62, 0xdcc48a, 0x8f8a5a]), kind: 'straw', ghost: true }); } }
  // Stones the road has thrown on each side; in the yard, what the wheels have pushed out of their way.
  for (let k = 0; k < 330; k++) {
    const side = k % 4, x = side < 2 ? b.between(-24, 24) : b.between(-13, 13), z = side === 0 ? 14.1 + b.between(-0.7, 0.8) : side === 1 ? 21 + b.between(-0.8, 0.8) : b.between(1.5, 13), dice = b.random(); if (side > 1 && (Math.abs(x) < 1.6 || ruts(x, z) > 0.25 || (Math.abs(x) < 5 && dice < 0.45))) continue;
    pebble(b, x, z, 0.03 + (side > 1 ? 0.075 : 0.12) * b.random() ** 2.6);
  }
  const { x, z } = TREE;
  // One tree. It leans away from the wind, toward the pump.
  const bark: Look = { color: 0x8a684c, kind: 'wood', wear: 0.25 };
  b.tube(curve([[x, -0.4, z], [x - 0.15, 0.8, z], [x - 0.6, 1.9, z - 0.1], [x - 0.9, 2.9, z - 0.15]], 14), (t) => 0.27 * (1 - 0.45 * t), 10, bark);
  for (const [a, up, out] of LIMBS) b.tube(limb(a, up, out), (t) => 0.13 * (1 - 0.75 * t), 7, { ...bark, ghost: true });
  for (let k = 0; k < 5; k++) { const a = k * 1.25; b.tube(curve([[x, 0.6, z], [x + Math.sin(a) * 0.38, 0.17, z + Math.cos(a) * 0.38], [x + Math.sin(a) * 1.05, -0.05, z + Math.cos(a) * 1.05]], 8), (t) => 0.17 * (1 - 0.55 * t), 8, { ...bark, ghost: true }); }
  skirt(b, x, z, 0.3, 0.17, 1.0);
}
/** Behind, where only he goes: iron sorted by length, a bench which looks at the end of the day, what the tank spills. */
function behind(b: Builder): void {
  const back = -HALL.d, ground = (x: number, z: number) => homeLand(x, z);
  b.at([-3.0, ground(-3.0, back - 0.95), back - 0.95], Math.PI - 0.12, () => { bench(b, 1.7, 0.42, 0.42); b.at([0.35, 0.43, 0], 0.2, () => cushion(b, 0.42, 0.36, 0.08, 0xd9a441, 0xd9a441)); b.at([-0.45, 0.42, 0.02], 0, () => cup(b, 0.045, TONE.red)); });
  b.at([0.55, 0, back - 0.55], Math.PI, () => {
    for (const x of [-1.25, 1.25]) { log(b, [x, -0.3, 0.05], [x, 1.75, 0.02], 0.06, 0.05, { ...wood(0x7a5a42, 0.3), ghost: false }); log(b, [x, 0.42, 0.02], [x, 0.36, 0.62], 0.045, 0.04, wood(0x7a5a42)); }
    for (const y of [0.5, 1.55]) log(b, [-1.4, y, 0.06], [1.4, y + 0.03, 0.06], 0.045, 0.045, wood(0x8a6545));
    // Pipes and rails, from the shortest; a gap where one has served.
    for (let k = 0; k < 15; k++) { if (k === 9) continue; const x = -1.12 + k * 0.105, tall = 1.15 + k * 0.075 + b.between(-0.05, 0.05); b.tube([[x, 0.0, 0.42 + b.between(-0.05, 0.05)], [x + b.between(-0.03, 0.03), tall, 0.13]], b.between(0.022, 0.042), 8, metal(b.pick([0x8f8a80, 0xa3623c, 0x7fa39a, 0x574a42, 0xb0703c]), 0.35)); }
    for (const [x, y, r, c] of [[0.78, 1.12, 0.21, 0xd9b878], [1.12, 0.78, 0.2, 0xb0432e]] as const) b.at([x, y, 0.13], 0, () => rim(b, r, 0.1, c), Math.PI / 2);
    b.at([0.85, 0.0, 0.52], 0.1, () => b.slab([[-0.5, 0], [0.42, 0], [0.46, 0.5], [0.2, 0.66], [-0.36, 0.62], [-0.52, 0.4]], 0.02, { ...metal(0x7fa39a, 0.4), bevel: 0.006, soft: true }), -0.24);
    b.at([0.5, 0.0, 0.68], -0.05, () => b.slab([[-0.3, 0], [0.34, 0], [0.3, 0.44], [-0.27, 0.48]], 0.016, { ...metal(0xb0432e, 0.45), bevel: 0.006 }), -0.3);
  });
  b.at([-1.75, ground(-1.75, back - 1.0), back - 1.0], 0.3, () => crate(b, 0.6, 0.45, 0.32, () => { for (let k = 0; k < 6; k++) b.at([b.between(-0.18, 0.18), 0.03 * k, b.between(-0.1, 0.1)], k, () => b.lathe([[0.07, 0], [0.07, 0.03], [0.04, 0.03], [0.04, 0]], 9, metal(b.pick([0x8f8a80, 0xa3623c, HUE.brass])))); }));
  // The tank is never quite tight. He has put stones round what comes out of it.
  b.tube(bent([[5.75, 2.35, -11.7], [5.55, 1.5, -12.0], [4.7, 0.95, -12.15], [4.35, 0.55, -12.15]], 0.12), 0.035, 7, metal(0x5fa893));
  const plot = { x: 3.4, z: -12.2, a: 1.45, c: 0.8 };
  b.sheet((u, v) => { const a = (1 - u) * TAU, r = v, x = plot.x + Math.sin(a) * r * plot.a, z = plot.z + Math.cos(a) * r * plot.c; return [x, ground(x, z) + 0.07 * (1 - r ** 4) + 0.012, z]; }, 28, 5, 0.03, { color: 0x6a4430, kind: 'sand', wear: 0, ghost: true });
  for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU, x = plot.x + Math.sin(a) * (plot.a + 0.08), z = plot.z + Math.cos(a) * (plot.c + 0.08); b.at([x, ground(x, z) - 0.07, z], a + b.between(-0.2, 0.2), () => stone(b, b.between(0.32, 0.44), b.between(0.2, 0.28), 0.2, { color: b.pick([0xd3b083, 0xc79c6c, 0xb5764f]), kind: 'stone', wear: 0 }, {}, { cell: 0.075, error: 0.012 })); }
  for (const [x, z, k] of [[2.4, -12.25, 0.62], [3.05, -11.95, 0.8], [3.7, -12.4, 0.7], [4.35, -12.05, 0.55]] as const) agave(b, x, z, k, 0x4f7a4a, 0x9cc47a);
  foliage(b, [{ at: [2.75, 0.24, -12.55], r: 0.3 }, { at: [3.4, 0.24, -11.75], r: 0.3 }, { at: [4.0, 0.22, -12.6], r: 0.3 }], { leaf: 0.13, low: 0x3f6a35, high: 0x86a94c, flower: 0.12, tints: [0xe0a040, 0xd8587e, 0xf0d9a0] });
}
export const LIMBS: [turn: number, up: number, out: number][] = [[4.4, 1.3, 1.9], [5.6, 1.8, 1.2], [0.7, 1.4, 1.5], [2.3, 1.6, 1.4], [3.4, 1.0, 1.9], [1.5, 0.9, 1.9]];
export const limb = (a: number, up: number, out: number): P3[] => { const { x, z } = TREE, from: P3 = [x - 0.88, 2.8, z - 0.15]; return curve([from, [from[0] + Math.sin(a) * out * 0.5, from[1] + up * 0.6, from[2] + Math.cos(a) * out * 0.5], [from[0] + Math.sin(a) * out, from[1] + up, from[2] + Math.cos(a) * out]], 9); };
/** The great leaf over the tank: it opens when the water has come back. */
export function leaf(b: Builder, open: boolean): void {
  const n = open ? 6 : 3, long = open ? 2.0 : 1.35, wide = open ? 1.25 : 0.55;
  b.at([TANK.x, 4.6, TANK.z], 0.3, () => { for (let k = 0; k < n; k++) b.at([0, 0, 0], (k / n) * TAU + (k % 2) * 0.12, () => {
    const at = (u: number, v: number, off = 0): P3 => { const s = 1 - u * 2, w = wide * 0.5 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v) ** 0.8) ** 0.7 + 0.02, y = open ? 0.75 * long * Math.sin(v * 1.75) - 0.25 * long * v * v : 0.35 * Math.sin(v * 2.4) - 1.0 * v * v; return [s * w, y + 0.32 * s * s * w + off, v * long * (open ? 0.86 : 0.5)]; };
    b.sheet((u, v) => at(u, v), 12, 10, 0.02, { color: open ? 0x6fb8a4 : 0x8a7a5a, kind: 'metal', wear: 0.12, ghost: true }, { color: open ? 0x8fcbb4 : 0x9a8763, kind: 'metal', wear: 0.05 });
    b.tube(Array.from({ length: 11 }, (_, q) => at(0.5, q / 10, -0.02)), (t) => 0.05 * (1 - 0.7 * t), 6, metal(open ? 0x3f8f83 : 0x6e5a3c));
  }); });
}
export { envelope };
