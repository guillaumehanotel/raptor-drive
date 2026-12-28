import { strata, tinted, worn } from '../../architecture/clay/masonry';
import { box, capsule, cylinder, ellipsoid, fuse } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { flange, foliage, HUE, jug, timber, valve } from '../../quarter/fittings';
import { tuft } from '../../architecture/parts';
import { chain, cup, deck, kettle, log, stool, washingLine } from '../../quarter/parts-a';
import { footprint, pottedCactus } from '../../quarter/parts-d';
import { BRASS, cloth, DUST, IRON, metal, TAU, wood } from './cars';
import { ARM, BEAM, CRATE, ENGINE, ROCKS, TABLE, TENDER, TOWER } from './plan';
import * as THREE from 'three';

const RED = 0xa2352a, BLUE = 0x2d6276, BLACK = 0x3b3431, CREAM = 0xefdcae;
/** A plate facing +z, its paint chipped. */
const plate = (b: Builder, ring: P2[], thick: number, look: Look, holes: P2[][] = []) => b.slab(ring, thick, { bevel: 0.014, ...look }, holes);
const quad = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** The sun of the Company: a dial with both hands on noon. */
function noon(b: Builder, r: number): void {
  for (let k = 0; k < 16; k++) b.at([0, 0, 0], 0, () => b.slab([[-r * 0.1, r * 1.0], [r * 0.1, r * 1.0], [0, r * (k % 2 ? 1.22 : 1.4)]], 0.02, metal(0xe0a83e, 0.2)), 0, (k / 16) * TAU);
  b.at([0, 0, 0], 0, () => b.lathe([[0, 0.02], [r * 0.9, 0.02], [r * 0.95, 0.045], [r * 1.04, 0.04], [r * 1.05, 0], [0, 0]], 28, metal(CREAM, 0.05)), Math.PI / 2);
  for (let k = 0; k < 12; k++) b.at([Math.sin((k / 12) * TAU) * r * 0.76, Math.cos((k / 12) * TAU) * r * 0.76, 0.02], 0, () => b.box(0.04 * r * 2, 0.05 * r * 2, 0.012, { ...metal(0x7e2f26, 0.1), fine: true }));
for (const [w, l, z] of [[0.13, 0.56, 0.03], [0.09, 0.8, 0.045]]) b.at([0, -0.12 * r, z], 0, () => b.box(w * r, l * r, 0.02, metal(0x7e2f26, 0.05)));
  b.at([0, 0, 0.03], 0, () => b.lathe([[0, 0.05], [r * 0.1, 0.04], [r * 0.12, 0], [0, 0]], 10, BRASS), Math.PI / 2);
}
/** Checked cloth: two tones in squares. */
const check = (n: number, m: number, a = 0xb9402f, c = 0xf3e8d0) => (u: number, v: number) => ((Math.floor(u * n) + Math.floor(v * m)) % 2 ? a : c);
/** Gingham, woven square by square: colours set on the points of one sheet would run into each other. The same on both faces. */
function gingham(b: Builder, form: (u: number, v: number) => P3, n: number, m: number): void {
  if (b.far) { b.sheet(form, n, m, 0.014, cloth(0xe2ab98)); return; }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.sheet((u, v) => form((i + u) / n, (j + v) / m), 2, 2, 0.012, cloth([0xf3e8d0, 0xdf9683, 0xb9402f][(i % 2) + (j % 2)], 0.03));
}

/** The engine: a boiler one would like to pat, and a kitchen behind it. */
export function engine(b: Builder): void {
  b.reseed(11);
  const { cab: [z0, z1], floor, wide, roof, nose, boiler: { y, r }, stack } = ENGINE, mid = (z0 + z1) / 2, half = (z1 - z0) / 2;
  // What carries it.
  for (const s of [-1, 1]) {
    b.at([s * 0.62, 0.72, 0.4], 0, () => b.box(0.1, 0.5, 11.6, metal(RED, 0.35)));
    timber(b, [s * 1.28, floor - 0.16, z0], [s * 1.28, floor - 0.16, nose - 0.5], 0.13, 0.3, wood(0x8a2f26, 0.35));
    // A way along the boiler, its edge in brass, the sand of eleven years.
    b.at([s * 1.2, floor + 0.005, (z1 + nose) / 2 - 0.3], Math.PI / 2, () => deck(b, nose - z1 - 0.7, 0.42, wood(0x8a5a38, 0.35), { each: 0.21, thick: 0.05 }));
    b.tube([[s * 1.42, floor - 0.01, z1], [s * 1.42, floor - 0.01, nose - 0.6]], 0.028, 6, BRASS);
    b.tube(curve([[s * 1.02, 3.0, z1 + 0.1], [s * 1.1, 3.02, 0], [s * 1.1, 3.02, 5.4], [s * 0.9, 2.6, 5.9]], 14), 0.024, 6, BRASS);
    for (const z of [-1.4, 0.8, 3, 5]) b.tube([[s * 0.94, 2.96, z], [s * 1.1, 3.02, z]], 0.018, 5, IRON);
    // Cylinder, its slide, its pipe.
    b.at([s * 1.22, 0.86, 4.7], 0, () => { b.at([0, 0, -0.65], 0, () => b.lathe([[0, 0], [0.3, 0], [0.33, 0.04], [0.33, 0.12], [0.28, 0.14], [0.28, 1.16], [0.33, 1.18], [0.33, 1.27], [0.2, 1.32], [0, 1.32]], 20, metal(RED, 0.35)), Math.PI / 2); b.at([0, 0.3, 0], 0, () => b.box(0.34, 0.26, 0.9, metal(BLACK), 0.03)); });
    b.tube([[s * 1.22, 0.86, 4.1], [s * 1.22, 0.86, 2.9]], 0.05, 8, metal(0xb9b2a4, 0.2));
    b.at([s * 1.22, 1.02, 3.3], 0, () => b.box(0.09, 0.07, 1.5, IRON)); b.at([s * 1.22, 0.66, 3.3], 0, () => b.box(0.09, 0.07, 1.5, IRON));
    b.tube(curve([[s * 0.72, 2.0, 5.2], [s * 1.12, 1.75, 5.1], [s * 1.2, 1.35, 4.9]], 10), 0.11, 10, metal(BLACK));
    // Guards over the wheels: they bear a number of repairs.
    for (const z of [-2.0, -0.1, 1.8]) b.sheet((u, v) => [s * (0.86 + v * 0.34), 0.78 + Math.sin(0.35 + u * 2.44) * 0.95, z - Math.cos(0.35 + u * 2.44) * 0.92], 14, 1, 0.03, metal(BLUE, 0.4));
    // Water glass, a pipe, taps.
    b.tube(curve([[s * 0.9, 3.0, -2.5], [s * 1.02, 2.6, -1.7], [s * 1.12, 2.1, -1.2], [s * 1.12, 1.7, -0.6], [s * 1.12, 1.55, 0.2]], 18), 0.035, 7, metal(0xb5713c, 0.2));
  }
  // The boiler: sheets, bands of brass, then the black smokebox and its face.
  b.at([0, y, z1 - 0.1], 0, () => {
    b.lathe([[0, 0], [r, 0], [r, 5.9]], 34, metal(BLUE, 0.35));
    for (const h of [0.14, 1.5, 2.95, 4.4, 5.8]) b.lathe([[r, h - 0.06], [r + 0.03, h - 0.05], [r + 0.03, h + 0.05], [r, h + 0.06]], 34, BRASS);
    b.lathe([[r - 0.04, 5.88], [r + 0.05, 5.9], [r + 0.05, 8.3], [r + 0.01, 8.42], [r - 0.14, 8.46], [0, 8.46]], 34, metal(BLACK, 0.35));
    if (!b.far) for (let k = 0; k < 28; k++) b.at([Math.sin((k / 28) * TAU) * (r + 0.05), 6.0, Math.cos((k / 28) * TAU) * (r + 0.05)], 0, () => b.box(0.045, 0.045, 0.045, { ...IRON, fine: true, bevel: 0.012 }));
  }, Math.PI / 2);
  const front = z1 - 0.1 + 8.46;
  b.at([0, y, front], 0, () => {
    b.at([0, 0, 0], 0, () => b.lathe([[0, 0.17], [0.3, 0.16], [0.62, 0.09], [0.72, 0.04], [0.76, 0.035], [0.76, 0], [0, 0]], 28, metal(BLACK, 0.3)), Math.PI / 2);
    for (const h of [-0.3, 0.3]) b.tube(curve([[-0.86, h, 0.02], [-0.6, h, 0.11], [0, h * 0.94, 0.18], [0.3, h * 0.9, 0.17]], 10), 0.032, 6, BRASS);
    b.at([0, -0.02, 0.17], 0, () => valve(b, 0.17, 0.12, 4));
  });
  b.at([0, y + 0.52, front + 0.09], 0, () => noon(b, 0.2), -0.12);
  // The beam in front and what pushes the cows aside, politely.
  timber(b, [-1.45, floor - 0.28, nose - 0.2], [1.45, floor - 0.28, nose - 0.2], 0.26, 0.42, wood(RED, 0.4));
  for (const s of [-1, 1]) { b.at([s * 0.85, floor - 0.28, nose - 0.08], 0, () => b.lathe([[0.1, 0], [0.09, 0.18], [0.2, 0.22], [0.19, 0.28], [0, 0.31]], 14, IRON), Math.PI / 2); b.at([s * 1.25, floor - 0.05, nose - 0.2], 0, () => { b.lathe([[0.12, 0], [0.13, 0.03], [0.1, 0.06], [0.11, 0.24], [0.06, 0.32], [0, 0.34]], 12, BRASS); b.at([0, 0.15, 0.07], 0, () => b.lathe([[0, 0], [0.075, 0], [0.06, 0.05], [0, 0.07]], 12, { color: 0xc8402c, kind: 'lamp', glow: 0.7, ghost: true }), Math.PI / 2); }); }
  const slats = b.far ? 5 : 9;
  for (let k = 0; k < slats; k++) { const x = (k / (slats - 1)) * 2 - 1; timber(b, [x * 0.95, floor - 0.42, nose - 0.02], [x * 1.22, 0.14, nose + 0.95 - 0.62 * Math.abs(x)], 0.075, 0.1, wood(k % 2 ? CREAM : RED, 0.45)); }
  for (const s of [-1, 1]) timber(b, [0, 0.12, nose + 0.97], [s * 1.26, 0.12, nose + 0.32], 0.1, 0.12, IRON);
  // The lamp: one eye, a brass brow.
  b.at([0, y + r + 0.03, 5.15], 0, () => {
    b.box(0.34, 0.14, 0.4, IRON, 0.02);
    b.clay(fuse(0.04, box(0.52, 0.52, 0.42, 0.07).at(0, 0.12, 0), cylinder(0.11, 0.2, 0.02).at(0, 0.62, 0)), metal(RED, 0.25), { cell: 0.05, error: 0.005 });
    b.at([0, 0.38, 0.2], 0, () => { b.lathe([[0.2, 0], [0.25, 0.05], [0.25, 0.1], [0.2, 0.09]], 20, BRASS); b.lathe([[0.205, 0.04], [0.12, 0.075], [0, 0.085]], 18, { color: 0xffdf9a, kind: 'lamp', glow: 0.9, ghost: true }); }, Math.PI / 2);
    b.lamp([0, 0.4, 0.8], 9, 1.1);
  });
  // The stack: a flower pot of iron.
  b.at([0, y + r - 0.14, stack[2]], 0, () => {
    b.lathe([[0.46, 0], [0.42, 0.1], [0.29, 0.2], [0.27, 0.62], [0.3, 0.68], [0.36, 0.8], [0.68, 1.22], [0.72, 1.27], [0.72, 1.34], [0.66, 1.4], [0.48, 1.68], [0.46, 1.78], [0.38, 1.78], [0.36, 1.6], [0, 1.5]], 26, metal(BLACK, 0.35));
    for (const [h, q] of [[0.66, 0.31], [1.3, 0.735]]) b.lathe([[q - 0.01, h - 0.04], [q + 0.025, h - 0.03], [q + 0.025, h + 0.03], [q - 0.01, h + 0.04]], 26, BRASS);
  });
  // Two domes, a bell that is waiting.
  const dome = (z: number, k: number, color: number) => b.at([0, y + r - 0.1, z], 0, () => { b.lathe([[0.56 * k, 0], [0.5 * k, 0.1], [0.41 * k, 0.18], [0.4 * k, 0.62 * k]], 24, metal(color, 0.3)); b.lathe([[0.4 * k, 0.6 * k], [0.45 * k, 0.62 * k], [0.45 * k, 0.68 * k], [0.41 * k, 0.72 * k], [0.36 * k, 0.88 * k], [0.22 * k, 1.0 * k], [0.09 * k, 1.05 * k], [0.08 * k, 1.12 * k], [0, 1.15 * k]], 24, BRASS); });
  dome(2.55, 0.92, RED); dome(-0.6, 1.08, BLUE);
  b.at([0, y + r, 1.05], 0, () => { for (const s of [-1, 1]) b.tube(curve([[s * 0.3, -0.05, 0], [s * 0.32, 0.3, 0], [s * 0.24, 0.62, 0], [0, 0.72, 0]], 9), 0.03, 6, metal(RED, 0.3)); b.at([0, 0.18, 0], 0, () => b.lathe([[0.2, 0], [0.21, 0.02], [0.15, 0.12], [0.12, 0.3], [0.06, 0.38], [0, 0.4]], 18, BRASS)); b.tube([[0, 0.34, 0], [0, 0.14, 0]], 0.03, 6, IRON); });
  // The whistle, as proud as a teapot.
  b.at([0.3, y + r - 0.08, -1.85], 0, () => { b.lathe([[0.05, 0], [0.05, 0.3], [0.1, 0.32], [0.1, 0.4], [0.075, 0.43], [0.085, 0.72], [0.04, 0.78], [0, 0.84]], 14, BRASS); b.tube(curve([[0, 0.3, 0], [-0.12, 0.34, -0.15], [-0.4, 0.3, -0.85]], 6), 0.012, 4, IRON); });
  // His kitchen: walls of wood, arched openings, curtains.
  const arch = (x: number, w: number, y0: number, h: number, by = 0): P2[] => [[x - w / 2 - by, y0 - by], [x + w / 2 + by, y0 - by], ...Array.from({ length: 9 }, (_, k): P2 => { const a = (k / 8) * Math.PI; return [x + Math.cos(a) * (w / 2 + by), y0 + h - 0.24 + Math.sin(a) * (0.24 + by)]; })], high = roof - floor;
  for (const s of [-1, 1]) b.at([s * wide, floor, mid], (s * Math.PI) / 2, () => {
    // One goes in at the back: the wall leaves room there. +x of this frame is toward the back for s = 1.
    const f = s, x0 = -half, x1 = half, gap: P2[] = f > 0 ? [[x0, 0], [x1 - 1.12, 0], [x1 - 1.12, 1.9], [x1 - 0.98, 2.04], [x1 - 0.2, 2.04], [x1 - 0.08, 1.9], [x1 - 0.08, 0], [x1, 0], [x1, high], [x0, high]] : [[x0, 0], [x0 + 0.08, 0], [x0 + 0.08, 1.9], [x0 + 0.2, 2.04], [x0 + 0.98, 2.04], [x0 + 1.12, 1.9], [x0 + 1.12, 0], [x1, 0], [x1, high], [x0, high]], w = 1.12, at = -f * 0.56;
    plate(b, gap, 0.09, wood(RED, 0.35), [arch(at, w, 1.02, 0.98)]);
    b.at([0, 0, -0.02], 0, () => plate(b, arch(at, w, 1.02, 0.98, 0.075), 0.14, wood(CREAM, 0.3), [arch(at, w, 1.02, 0.98)]));
    b.at([at, 0.94, 0.02], 0, () => b.box(w + 0.3, 0.07, 0.3, wood(CREAM, 0.3)));
    for (const [y1, t] of [[0.02, 0.1], [0.84, 0.05]]) b.at([at, y1, 0.09], 0, () => plate(b, quad(-w / 2 - 0.3, 0, w / 2 + 0.3, t), 0.03, metal(0xe0a83e, 0.25)));
    b.at([at, 0.46, 0.09], 0, () => noon(b, 0.19));
    // Curtains, tied back for lunch, and their valance.
    for (const q of [-1, 1]) gingham(b, (u, v) => { const tie = 1 - 0.62 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5) * (v < 0.8 ? 1 : 1 - (v - 0.8) * 1.6); return [at + q * (w / 2 - 0.02 - u * 0.5 * tie), 1.98 - v * 0.92, -0.05 + 0.025 * Math.sin(u * 17)]; }, 7, 13);
    gingham(b, (u, v) => [at + (0.5 - u) * w, 1.99 - v * (0.16 + 0.05 * Math.abs(Math.sin(u * 12))), -0.02 + 0.02 * Math.sin(u * 30)], 16, 3);
    // The steps and what he pulls himself up by.
    b.at([-f * -(half - 0.6), 0, 0], 0, () => { for (const [y2, z2] of [[-0.35, 0.18], [-0.85, 0.24]]) b.at([0, y2, z2], 0, () => b.box(0.8, 0.06, 0.34, wood(0x9a6b42, 0.35))); for (const q of [-0.38, 0.38]) b.tube([[q, -0.1, 0.06], [q, -0.85, 0.3]], 0.026, 5, IRON); });
    for (const q of [half - 0.02, half - 1.2]) b.tube(curve([[f * q, 0.35, 0.1], [f * q, 0.42, 0.17], [f * q, 1.45, 0.17], [f * q, 1.52, 0.1]], 8), 0.024, 6, BRASS);
  });
  // The front of the cab, round the boiler, two round windows.
  const over: P2[] = [[-wide, 0], [-0.7, 0], ...Array.from({ length: 13 }, (_, k): P2 => { const a = Math.PI + 0.75 - (k / 12) * (Math.PI + 1.5); return [Math.cos(a) * (r + 0.0), y - floor + Math.sin(a) * r]; }), [0.7, 0], [wide, 0], [wide, high], [-wide, high]], ring = (x: number, q: number): P2[] => Array.from({ length: 16 }, (_, k) => [x + Math.cos((k / 16) * TAU) * q, 1.93 + Math.sin((k / 16) * TAU) * q]);
  b.at([0, floor, z1 - 0.09], 0, () => { plate(b, over, 0.09, wood(RED, 0.35)); for (const s of [-1, 1]) { b.at([0, 0, 0.03], 0, () => plate(b, ring(s * 1.09, 0.2), 0.09, BRASS, [ring(s * 1.09, 0.15)])); b.at([0, 0, 0.09], 0, () => b.slab(ring(s * 1.09, 0.15), 0.012, { color: 0xffc777, kind: 'glass', glow: 0.8, ghost: true, front: true })); } });
  b.sheet((u, v) => [(0.5 - u) * 3.3, roof - floor + 0.02 + 0.44 * Math.sin(u * Math.PI) ** 0.9 + floor, mid + (v - 0.5) * (half * 2 + 0.75) - 0.05], b.far ? 8 : 16, b.far ? 1 : 6, 0.08, metal(BLUE, 0.45), wood(0xd9c092, 0.1));
  for (const s of [-1, 1]) b.tube([[s * 1.66, roof + 0.0, z0 - 0.45], [s * 1.66, roof + 0.0, z1 + 0.35]], 0.05, 7, metal(0xe0a83e, 0.25));
  b.at([-0.55, roof + 0.4, -4.6], 0, () => { b.lathe([[0.09, 0], [0.09, 0.4]], 10, IRON); b.at([0, 0.4, 0], 0, () => b.lathe([[0.19, 0], [0.12, 0.12], [0, 0.17]], 10, IRON)); });
  b.at([0.75, roof + 0.3, -3.4], 0, () => pottedCactus(b, 0.42, 0.11));
  b.at([0, floor - 0.01, mid], 0, () => deck(b, 2.7, half * 2, wood(0x9a6b42, 0.25), { each: 0.24, thick: 0.06 }));
  b.at([0, floor - 0.03, z0 - 0.75], 0, () => b.box(1.5, 0.05, 1.5, { ...metal(0x74655a, 0.35), bevel: 0.015 }), 0.05);
  // Eleven years of napkins between the kitchen and the stack.
  b.at([0, 0, 0], 0, () => { washingLine(b, [0.5, roof + 0.45, z1 + 0.2], [0.34, y + r + 1.12, stack[2] - 0.36], 0.3, [['towel', 0xf3e8d0, 0xb9402f], ['sock', 0x3f7f78, CREAM], ['towel', 0xe9c270, 0xb9402f], ['sock', 0xb9402f, CREAM], ['towel', 0xf3e8d0, 0x2d6276], ['shirt', 0x8fb0b4], ['towel', 0xe8b0a0, 0xb9402f], ['towel', 0xf3e8d0, 0x5d7f5c]]); });
  for (const [x, z, l] of [[-1.2, 0.6, 1.5], [1.2, 3.2, 1.0]]) b.clay(ellipsoid(0.2, 0.11, l).at(x, floor + 0.0, z).uneven(0.03, 0.3, 4, 2), { color: DUST, kind: 'sand', ghost: true }, { cell: 0.07, error: 0.01, floor: floor });
  if (b.far) return;
  // The warm wall: the door of the fire, dials, pipes, levers.
  b.at([0, floor, z1 - 0.1], Math.PI, () => {
    b.at([0, y - floor, 0], 0, () => b.lathe([[0, 0.06], [r * 0.93, 0.05], [r * 0.96, 0], [0, 0]], 30, metal(BLACK, 0.3)), Math.PI / 2);
    b.at([0, 0.72, 0.06], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0, 0.05], [0.28, 0.04], [0.31, 0], [0, 0]], 20, metal(0x5b4a42, 0.3)), Math.PI / 2); for (const h of [-0.08, 0.08]) b.at([0, h, 0.05], 0, () => b.box(0.3, 0.03, 0.02, { color: 0xff9a3c, kind: 'lamp', glow: 0.7, ghost: true })); b.tube([[0.2, -0.05, 0.05], [0.26, -0.05, 0.14], [0.26, 0.12, 0.14]], 0.016, 5, BRASS); });
    for (const [x, h, q] of [[-0.42, 1.42, 0.15], [0.0, 1.62, 0.19], [0.44, 1.4, 0.13]]) b.at([x, h, 0.06], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0, 0.05], [q * 0.85, 0.05], [q * 0.9, 0.08], [q, 0.07], [q, 0], [0, 0]], 20, BRASS), Math.PI / 2); b.at([0, 0, 0.051], 0, () => { b.slab(Array.from({ length: 18 }, (_, k) => [Math.cos((k / 18) * TAU) * q * 0.82, Math.sin((k / 18) * TAU) * q * 0.82] as P2), 0.004, metal(CREAM, 0)); b.at([0, 0, 0.006], 0, () => b.box(0.012, q * 0.7, 0.006, metal(0x7e2f26, 0)), 0, x * 3 + 0.8); }); });
    for (const x of [-0.7, -0.2, 0.24, 0.72]) { b.tube(curve([[x, 0.3, 0.05], [x * 0.95, 0.9, 0.1], [x * 0.8, 1.2, 0.06], [x * 0.75, 1.9, 0.05]], 12), 0.026, 6, metal(0xb5713c, 0.15)); b.at([x * 0.92, 1.05, 0.1], 0, () => valve(b, 0.075, 0.07, 4)); }
    b.tube(curve([[-0.3, 1.28, 0.08], [-0.3, 1.28, 0.3], [0.15, 1.2, 0.34]], 8), 0.024, 6, metal(RED, 0.1));
  });
  // The table, laid every day at noon.
  b.at([TABLE[0] + 0.28, floor, TABLE[2] + 0.62], 0, () => {
    for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) timber(b, [x, 0, z], [x * 0.95, 0.52, z * 0.95], 0.05, 0.05, wood(0x7a4c2e));
    gingham(b, (u, v) => { const x = (0.5 - u) * 2, q = (v - 0.5) * 2, over2 = Math.max(0, Math.max(Math.abs(x) - 0.72, Math.abs(q) - 0.72)) / 0.28; return [Math.sign(x) * Math.min(1, Math.abs(x) / 0.72) * 0.4, 0.56 - over2 * 0.17, Math.sign(q) * Math.min(1, Math.abs(q) / 0.72) * 0.3]; }, 13, 11);
    b.at([-0.08, 0.57, 0.02], 0, () => { b.lathe([[0, 0], [0.1, 0], [0.15, 0.02], [0.1, 0.014], [0, 0.012]], 16, { color: 0xf1ead9, kind: 'metal', ghost: true }); b.clay(capsule([-0.08, 0.04, 0], [0.08, 0.05, 0.02], 0.045), { color: HUE.bread, kind: 'straw', ghost: true }, { cell: 0.03, error: 0.004 }); });
    b.at([0.24, 0.57, -0.1], 0, () => jug(b, 0.24, 0x2d6276)); b.at([0.2, 0.57, 0.14], 0, () => cup(b));
    b.at([-0.28, 0.57, -0.16], 0.4, () => kettle(b, 0.1, RED));
  });
  b.at([TABLE[0] + 0.05, floor, TABLE[2] + 0.02], 0, () => stool(b, 0.34, 0.18, 0x7a4c2e));
  b.tube([[-1.3, 3.15, -5.4], [-1.3, 3.15, -3.0]], 0.02, 6, BRASS); for (const [z, c] of [[-5.1, 0x8a5a38], [-4.75, 0x5b4a42], [-4.4, 0xb5713c]]) b.at([-1.28, 2.86, z], Math.PI / 2, () => { b.tube([[0, 0.28, 0], [0, 0.1, 0]], 0.014, 5, IRON); b.at([0, 0, 0], 0, () => b.lathe([[0, 0], [0.13, 0], [0.15, 0.05], [0.135, 0.05], [0, 0.015]], 14, metal(c, 0.2)), Math.PI / 2); });
  b.at([0, roof + 0.32, -4.2], 0, () => { b.tube([[0, 0, 0], [0, -0.3, 0]], 0.012, 5, IRON); b.at([0, -0.52, 0], 0, () => { b.lathe([[0.2, 0.1], [0.1, 0.2], [0.03, 0.24]], 14, metal(BLUE, 0.2)); b.lathe([[0, 0], [0.07, 0.03], [0.07, 0.12], [0, 0.13]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true }); b.lamp([0, 0, 0], 5, 1); }); });
}
/** What makes the wheels go together: for one side, its middle at the pin of the second wheel. */
export function rod(b: Builder): void {
  b.clay(fuse(0.03, box(0.06, 0.12, 3.8, 0.02).at(0, -0.06, 0), ...[-1.9, 0, 1.9].map((z) => cylinder(0.14, 0.1, 0.02).at(-0.05, 0, z, 0, 0, -Math.PI / 2))), metal(0xc9b48a, 0.25), { cell: 0.05, error: 0.005 });
  for (const z of [-1.9, 0, 1.9]) b.at([0.05, 0, z], 0, () => b.lathe([[0, 0], [0.07, 0], [0.06, 0.05], [0, 0.06]], 10, BRASS), 0, -Math.PI / 2);
}
/** What eleven quiet years have put in the stack. It leaves with the first whistle. */
export function nest(b: Builder): void {
  for (let k = 0; k < 46; k++) { const a = b.random() * TAU, r = b.between(0.36, 0.56), h = b.between(-0.02, 0.22), s = b.between(0.35, 0.75); b.tube(curve([[Math.sin(a - s) * r, h, Math.cos(a - s) * r], [Math.sin(a) * r * 1.08, h + b.between(0, 0.08), Math.cos(a) * r * 1.08], [Math.sin(a + s) * r * 1.05, h + b.between(-0.02, 0.1), Math.cos(a + s) * r * 1.05]], 6), 0.018, 4, { color: b.pick([0xc9a56a, 0xa98248, 0x8a6a3c, 0xdcc08a]), kind: 'straw', ghost: true }, false); }
  b.lathe([[0.5, 0.0], [0.46, 0.14], [0.3, 0.06], [0, 0.03]], 16, { color: 0x8a6a3c, kind: 'straw', ghost: true });
  for (const [x, z] of [[0.08, 0.05], [-0.09, 0.08], [0, -0.1]]) b.clay(ellipsoid(0.07, 0.095, 0.07).at(x, 0.13, z), { color: 0xd9e6dd, kind: 'plain', ghost: true }, { cell: 0.035, error: 0.004 });
  b.at([-0.42, 0.18, 0.1], 0.5, () => b.sheet((u, v) => [(u - 0.5) * 0.3, 0.12 - v * 0.3, 0.06 + 0.02 * Math.sin(u * 14)], 8, 6, 0.012, cloth(0xf3e8d0), cloth(0xe5d5b5), check(5, 5)));
}

/** Behind it: wood on both sides, a way between, water under the feet. */
export function tender(b: Builder): void {
  b.reseed(12);
  const { half, top, hatch, step } = TENDER, low = 1.08;
  for (const s of [-1, 1]) timber(b, [s * 1.2, low - 0.18, -half - 1.95], [s * 1.2, low - 0.18, half + 1.95], 0.16, 0.34, wood(0x8a2f26, 0.35));
  for (const z of [-3.9, 3.9]) for (const s of [-1, 1]) { b.clay(fuse(0.06, box(0.12, 0.16, 2.25, 0.04).at(s * 0.94, 0.5, z), box(0.14, 0.34, 0.3, 0.04).at(s * 0.94, 0.3, z - 0.8), box(0.14, 0.34, 0.3, 0.04).at(s * 0.94, 0.3, z + 0.8)), metal(0x4a3d38, 0.3), { cell: b.far ? 0.12 : 0.06, error: 0.012 }); }
  for (const [z, d] of [[-half - 1, 2.1], [half + 1, 2.1]]) b.at([0, 1.15, z], 0, () => deck(b, 2.7, d, wood(0x9a6b42, 0.3), { each: 0.22, thick: 0.08 }));
  for (const s of [-1, 1]) b.at([0, 0.8, s * (half + 1.95)], 0, () => b.clay(fuse(0.04, box(0.2, 0.2, 0.5, 0.05), cylinder(0.14, 0.24, 0.04).at(0, -0.02, 0)), IRON, { cell: 0.06, error: 0.01 }));
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    for (const z of [half + 0.12, half + 1.92]) b.at([s * 1.3, 1.15, e * z], 0, () => b.lathe([[0.04, 0], [0.03, 0.06], [0.03, 0.9], [0.055, 0.95], [0, 1.02]], 9, IRON));
    b.tube([[s * 1.3, 2.08, e * (half + 0.12)], [s * 1.3, 2.08, e * (half + 1.92)]], 0.03, 7, BRASS); chain(b, [s * 1.3, 1.62, e * (half + 0.12)], [s * 1.3, 1.62, e * (half + 1.92)], 0.05);
  }
  // The tank: sheets with a seam, bands, a sun on each side.
  b.at([0, low, 0.35], 0, () => {
    b.box(2.68, top - low - 0.05, half * 2 - 0.7, { ...metal(RED, -0.1), bevel: 0.05, soft: true }, 0.12);
    for (const y of [0.06, top - low - 0.16]) b.at([0, y, 0], 0, () => b.box(2.76, 0.08, half * 2 - 0.62, { ...metal(0xe0a83e, 0.3), bevel: 0.02 }, 0.13));
    for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) b.at([s * 1.35, 0.1, z], 0, () => b.box(0.05, top - low - 0.2, 0.12, metal(0x7e2f26, 0.3)));
  });
  for (const s of [-1, 1]) b.at([s * 1.35, 1.92, 0.35], (s * Math.PI) / 2, () => noon(b, 0.5));
  b.at([0, top - 0.02, 0.35], 0, () => deck(b, 2.6, half * 2 - 0.76, metal(0x74655a, 0.4), { each: 1.2, thick: 0.05 }));
  // The way up, from both ends: a chest, its lid worn by shoes.
  for (const [z, turn] of [[-half, 0], [half + 0.47, Math.PI]] as const) b.at([0, 1.15, z], turn, () => { b.box(1.6, step - 1.15 - 0.08, 0.86, wood(BLUE, 0.4), 0.03); b.at([0, step - 1.15 - 0.09, 0], 0, () => b.box(1.7, 0.09, 0.96, { ...wood(0xa9743f, 0.35), bevel: 0.02 })); for (const x of [-0.5, 0.5]) b.at([x, 0.42, -0.45], 0, () => b.box(0.12, 0.2, 0.04, BRASS)); });
  for (const s of [-1, 1]) b.tube(curve([[s * 1.1, 1.2, -half + 0.3], [s * 1.1, 2.6, -half + 0.32], [s * 1.1, 3.35, -half + 0.5], [s * 1.1, 3.45, -half + 1.1], [s * 1.1, top, -half + 1.4]], 14), 0.028, 6, BRASS);
  for (const s of [-1, 1]) b.tube(curve([[s * 0.72, 2.0, half + 0.1], [s * 0.72, 3.3, half + 0.06], [s * 0.72, 3.42, half - 0.12], [s * 0.72, 3.3, half - 0.3], [s * 0.72, top, half - 0.34]], 14), 0.028, 6, BRASS);
  // The mouth: a ring, a lid open since it was last thirsty.
  b.at([...hatch] as P3, 0, () => {
    b.lathe([[0.52, 0], [0.54, 0.05], [0.47, 0.07], [0.46, 0.17], [0.52, 0.19], [0.52, 0.24], [0.42, 0.24], [0.41, 0.04], [0, 0.02]], 24, metal(0x74bfa8, 0.3)); b.at([0, 0.05, 0], 0, () => b.slabRound(0.4, { color: 0x1d2a2c, kind: 'plain', ghost: true, front: true }));
    b.at([0, 0.2, 0.52], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0, 0.07], [0.3, 0.06], [0.5, 0.02], [0.52, 0], [0, 0]], 24, metal(0x74bfa8, 0.3)), -Math.PI / 2 + 0.35 + Math.PI));
  });
  // What it burns.
  if (b.far) for (const s of [-1, 1]) b.at([s * 1.0, top, 2.4], 0, () => b.box(0.6, 0.55, 3.8, wood(0x8a6040, 0.3)));
  else for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let n = 0; n < 4; n++) for (const [i, z] of [0.65, 2.45].entries()) { if (row === 2 && (n + i + (s > 0 ? 1 : 0)) % 3 === 0) continue; const x = s * (0.72 + n * 0.17), y = top + 0.09 + row * 0.16, d = b.between(-0.06, 0.06); log(b, [x, y, z + d], [x + b.between(-0.03, 0.03), y, z + 1.6 + d], 0.085, 0.078, wood(b.pick([0x8a6040, 0x9a7048, 0x75523a]), 0.2)); }
  for (const s of [-1, 1]) for (const z of [0.5, 2.3, 4.2]) b.tube([[s * 1.31, top - 0.3, z], [s * 1.31, top + 0.72, z]], 0.03, 6, IRON);
  for (const s of [-1, 1]) b.tube([[s * 1.31, top + 0.68, 0.5], [s * 1.31, top + 0.68, 4.2]], 0.026, 6, BRASS);
  b.at([1.42, 1.2, -3.2], Math.PI / 2, () => { b.box(0.16, 1.2, 0.06, wood(CREAM, 0.2)); b.at([0, 0.1, 0.045], 0, () => b.box(0.05, 1.0, 0.02, { color: 0x8fb8b4, kind: 'glass', ghost: true })); });
  b.clay(ellipsoid(0.5, 0.1, 1.3).at(-0.2, top, -0.6).uneven(0.03, 0.3, 4, 2), { color: DUST, kind: 'sand', ghost: true }, { cell: 0.08, error: 0.01, floor: top });
}

/** The tower: a barrel which holds its breath, on four legs. The rail is at -x. */
export function tower(b: Builder): void {
  b.reseed(13);
  const { high, r, tall } = TOWER, oak = (c = 0x8a5a38) => wood(tinted(b, c, 0.1), 0.3), foot = (s: number, y: number) => s * (1.62 - 0.32 * Math.max(0, y) / high);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { timber(b, [foot(x, 0) * 1.0, -1.8, foot(z, 0)], [foot(x, high), high - 0.3, foot(z, high)], 0.27, 0.27, oak()); b.at([foot(x, 0), -0.25, foot(z, 0)], 0.2, () => b.clay(worn(b, box(0.62, 0.9, 0.62, 0.06).at(0, -0.5, 0), { bites: 5, deep: 0.08 }), { color: 0xc48a68, kind: 'stone' }, { cell: 0.1, error: 0.012 })); }
  for (const [y0, y1] of [[0.6, 2.9], [3.0, 5.2]]) for (const s of [-1, 1]) {
    for (const f of [-1, 1]) { timber(b, [foot(-f, y0), y0, foot(s, y0) + s * 0.02], [foot(f, y1), y1, foot(s, y1) + s * 0.02], 0.1, 0.13, oak(0x9a6b42)); timber(b, [foot(s, y0) + s * 0.02, y0, foot(-f, y0)], [foot(s, y1) + s * 0.02, y1, foot(f, y1)], 0.1, 0.13, oak(0x9a6b42)); }
    timber(b, [foot(-1, y1) - 0.15, y1 + 0.05, foot(s, y1)], [foot(1, y1) + 0.15, y1 + 0.05, foot(s, y1)], 0.14, 0.18, oak()); timber(b, [foot(s, y1), y1 + 0.05, foot(-1, y1) - 0.15], [foot(s, y1), y1 + 0.05, foot(1, y1) + 0.15], 0.14, 0.18, oak());
  }
  for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) timber(b, [x, high - 0.2, -1.95], [x, high - 0.2, 1.95], 0.18, 0.24, oak());
  b.at([0, high, 0], 0, () => deck(b, 4.3, 4.3, wood(0x8a5a38, 0.3), { each: 0.26, thick: 0.08 }));
  // Staves, one by one, and three hoops which no longer agree.
  b.at([0, high, 0], 0, () => {
    const n = b.far ? 18 : 34;
    b.lathe([[0, 0.02], [r - 0.09, 0.02], [r * 0.95 - 0.09, tall - 0.05], [0, tall - 0.05]], 20, wood(0x4e3326));
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU, w = (TAU * r) / n; b.at([Math.sin(a) * r, 0, Math.cos(a) * r], a, () => b.at([0, 0, -0.08], 0, () => plate(b, [[-w * 0.49, -0.05], [w * 0.49, -0.05], [w * 0.465, tall + b.between(-0.04, 0.05)], [-w * 0.465, tall + b.between(-0.04, 0.05)]], 0.1, { ...wood(tinted(b, k % 7 === 3 ? 0xc9a06a : 0x9a6038, 0.16), 0.3), bevel: 0.012 }), -0.036)); }
    for (const [y, q] of [[0.3, 1.0], [1.25, 0.985], [2.2, 0.968]]) b.lathe([[r * q + 0.02, y - 0.06], [r * q + 0.055, y - 0.055], [r * q + 0.05, y + 0.055], [r * q + 0.015, y + 0.06]], 34, metal(0x7a4428, 0.4));
    // Its hat, in rings of shingles.
    const rows = b.far ? 2 : 6;
    b.lathe([[r * 1.2, tall + 0.0], [0.1, tall + 1.5], [0, tall + 1.5]], 20, wood(0x4e3326));
    for (let j = 0; j < rows; j++) { const t0 = j / rows, t1 = (j + 1.25) / rows, m = Math.max(9, Math.round((b.far ? 14 : 30) * (1 - t0 * 0.75))); for (let k = 0; k < m; k++) { const a = ((k + (j % 2) * 0.5) / m) * TAU, q = (t: number) => r * 1.24 * (1 - Math.min(0.97, t)), y = (t: number) => tall - 0.02 + 1.52 * Math.min(1, t) + 0.05, w = Math.PI / m * 1.04, sag = b.between(-0.02, 0.03); b.sheet((u, v) => { const c = a + (u * 2 - 1) * w, d = q(t0 + (t1 - t0) * v); return [Math.sin(c) * d, y(t0 + (t1 - t0) * v) + (1 - v) * sag, Math.cos(c) * d]; }, 1, 1, 0.035, wood(tinted(b, b.random() < 0.12 ? 0x74bfa8 : 0xa5503f, 0.16), 0.35)); } }
    b.at([0, tall + 1.48, 0], 0, () => { b.lathe([[0.16, 0], [0.12, 0.1], [0.05, 0.16], [0.04, 0.9]], 10, metal(0xe0a83e, 0.2)); b.at([0, 0.72, 0], 0.6, () => { b.slab([[-0.62, -0.03], [-0.3, 0.03], [0.24, 0.03], [0.24, 0.14], [0.52, 0], [0.24, -0.14], [0.24, -0.03], [-0.3, -0.03], [-0.62, -0.16]], 0.03, metal(0xe0a83e, 0.2)); }); });
  });
  // How much is left, for who asks: a float on a cord.
  b.at([-r - 0.1, high + 0.35, 0.9], -Math.PI / 2 + 0.42, () => { b.box(0.34, 2.1, 0.05, wood(CREAM, 0.3)); for (let k = 0; k < 9; k++) b.at([k % 2 ? 0.06 : 0.02, 0.2 + k * 0.21, 0.03], 0, () => b.box(k % 2 ? 0.12 : 0.22, 0.028, 0.012, metal(0x7e2f26, 0.1))); b.at([-0.1, 1.5, 0.05], 0, () => b.box(0.13, 0.17, 0.06, metal(RED, 0.1), 0.04)); b.tube([[-0.1, 1.66, 0.06], [-0.1, 2.3, 0.04]], 0.01, 4, IRON); });
  // The post of its arm.
  b.at([-ARM.out, 0, 0], 0, () => { b.tube([[0.1, ARM.y + 0.36, 0], [0.75, ARM.y + 0.36, 0]], 0.14, 12, metal(0xb5713c, 0.25)); b.at([0, ARM.y - 0.35, 0], 0, () => b.lathe([[0.1, -0.2], [0.24, 0], [0.24, 0.1], [0.19, 0.12], [0.19, 0.62], [0.24, 0.64], [0.24, 0.74], [0.13, 0.86], [0, 0.88]], 18, metal(0xb5713c, 0.25))); b.tube([[0, ARM.y - 0.5, 0], [0.5, ARM.y - 1.2, 0]], 0.06, 7, IRON); });
  // A ladder on the side of the road.
  for (const z of [-0.24, 0.24]) timber(b, [1.95, -0.6, z], [1.72, high + 0.1, z], 0.07, 0.09, oak(0xa9743f));
  if (!b.far) for (let k = 0; k < 16; k++) { const t = (k + 0.7) / 16.4; b.tube([[1.95 - 0.23 * t, -0.6 + (high + 0.7) * t, -0.26], [1.95 - 0.23 * t, -0.6 + (high + 0.7) * t, 0.26]], 0.026, 6, wood(0x9a6b42, 0.4)); }
  // What lives on its drops.
  foliage(b, [{ at: [-1.7, 0.1, 1.5], r: 0.62 }, { at: [-1.0, 0.0, 2.2], r: 0.5 }, { at: [-2.0, 0.0, 0.6], r: 0.46 }, { at: [1.5, 0.1, -1.7], r: 0.55 }, { at: [0.4, 0, -2.1], r: 0.42 }, { at: [-1.4, 0.1, -1.9], r: 0.5 }], { flower: 0.35 });
  for (let k = 0; k < (b.far ? 20 : 90); k++) { const a = b.random() * TAU, d = b.between(0.4, 2.7); b.blade([Math.sin(a) * d - 0.4, -0.15, Math.cos(a) * d], b.random() * TAU, 1.25, b.between(0.4, 1.0), 0.08, 0.8, 0x4f7038, 0xb6bd5a); }
  foliage(b, [{ at: [-1.75, high + 0.05, 1.3], r: 0.44 }, { at: [-1.2, high - 0.15, 1.95], r: 0.36 }, { at: [-1.95, high + 0.35, 0.6], r: 0.28 }], { flower: 0.5 });
  for (let k = 0; k < 14; k++) b.blade([-1.9 + 0.07 * k, high - 0.05, 1.95 - 0.02 * k], b.between(-1.8, 0.4), 0.1, b.between(0.7, 1.5), 0.1, 1.6, 0x4f7038, 0x9fb04a);
}
/** Its arm: copper, a sleeve of canvas, a weight behind, a chain to pull. From its pivot toward -x. */
export function arm(b: Builder): void {
  const { long } = ARM, copper = metal(0xb5713c, 0.3), way = new THREE.Vector3(1, 0, 0);
  b.tube(curve([[0.1, 0.36, 0], [-0.5, 0.4, 0], [-long + 0.7, 0.18, 0], [-long + 0.12, 0.1, 0], [-long, -0.1, 0], [-long, -0.42, 0]], 24), 0.135, 14, copper);
  for (const x of [-0.45, -2.2, -3.75]) flange(b, [x, 0.4 - (-x - 0.45) * 0.065, 0], way, 0.135, metal(0x74bfa8, 0.35));
  b.tube([[0.1, 0.95, 0], [-1.7, 0.34, 0]], 0.025, 5, IRON); b.tube([[0.05, 0.3, 0], [0.05, 1.0, 0]], 0.045, 7, IRON); b.tube([[0.05, 0.96, 0], [0.7, 0.75, 0]], 0.03, 5, IRON); b.at([0.72, 0.4, 0], 0, () => b.lathe([[0, 0], [0.2, 0.02], [0.24, 0.12], [0.2, 0.3], [0.08, 0.38], [0, 0.4]], 14, metal(BLACK, 0.3)));
  // The sleeve: rings, and what canvas does between them.
  b.sheet((u, v) => { const a = u * TAU, q = 0.17 + 0.035 * Math.abs(Math.sin(v * Math.PI * 4)) + 0.05 * v + 0.012 * Math.sin(a * 5 + v * 4); return [-long + Math.sin(a) * q + 0.03 * Math.sin(v * 3), -0.3 - v * 1.15, Math.cos(a) * q]; }, 18, 16, 0.02, cloth(0xd6bd8c, 0.3), cloth(0x9c835a), (_, v) => (v > 0.9 ? 0xa2352a : Math.floor(v * 8) % 4 === 1 ? 0xc7ab78 : 0xd6bd8c));
  for (const v of [0.02, 0.27, 0.52, 0.77]) b.at([-long + 0.03 * Math.sin(v * 3), -0.3 - v * 1.15, 0], 0, () => b.lathe([[0.17 + 0.05 * v, -0.02], [0.195 + 0.05 * v, 0], [0.17 + 0.05 * v, 0.02]], 18, IRON));
  chain(b, [-long + 0.4, 0.1, 0.02], [-long + 0.4, -1.42, 0.02], 0.06, 0xc9973f); b.at([-long + 0.4, -1.52, 0.02], 0, () => b.clay(fuse(0.02, capsule([-0.1, 0, 0], [0.1, 0, 0], 0.035)), metal(HUE.hand, 0.1), { cell: 0.03, error: 0.004 }));
  // Where the lasso takes it.
  b.tube(Array.from({ length: 17 }, (_, n) => { const a = (n / 16) * TAU; return [-long - 0.16, -0.12 + Math.cos(a) * 0.15, Math.sin(a) * 0.15] as P3; }), 0.032, 8, metal(HUE.hand, 0.15));
}
/** The water of the tower, 1 m of it: one thick rope, wound, whiter where it is thin. It is stretched to where it lands. */
export function fall(b: Builder): void {
  b.reseed(61);
  const cord = (r: number, thick: number, turn: number, k: number, color: number) => b.tube(Array.from({ length: 13 }, (_, n) => { const t = n / 12, a = k * 2.399 + turn * t, own = r * (1 - 0.25 * t) * (1 + 0.14 * Math.sin(t * 9 + k)); return [Math.sin(a) * own, -t, Math.cos(a) * own] as P3; }), (t) => thick * (1 + 0.2 * Math.sin(t * 11 + k)), 7, { color, kind: 'plain', wear: -0.3, ghost: true }, false);
  cord(0.02, 0.15, 2, 0, 0x8fd0d6);
  for (let k = 0; k < 9; k++) cord(0.13, b.between(0.028, 0.055), b.between(2.2, 3.4), k, k % 3 === 0 ? 0xf6fffd : k % 3 === 1 ? 0xc9eff0 : 0x6fbfc9);
}
/** Where it strikes: a crown of drops, foam round it. */
export function splash(b: Builder): void {
  b.reseed(62);
  for (let k = 0; k < 22; k++) { const a = k * 2.399, out = b.between(0.2, 0.5), high = b.between(0.08, 0.3), r = b.between(0.01, 0.024); b.tube([[Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12], [Math.sin(a) * out * 0.7, high * 0.85, Math.cos(a) * out * 0.7], [Math.sin(a) * out, high, Math.cos(a) * out]], (t) => r * (0.5 + 0.7 * t), 6, { color: k % 3 ? 0xe9fbfa : 0xa9dfe3, kind: 'plain', wear: -0.3, ghost: true }); }
  for (let k = 0; k < 14; k++) { const a = k * 2.399, d = 0.34 * Math.sqrt((k + 0.5) / 14), s = b.between(0.04, 0.08); b.at([Math.sin(a) * d, 0, Math.cos(a) * d], 0, () => b.lathe([[s, 0], [s * 0.8, s * 0.4], [0, s * 0.6]], 8, { color: 0xf2fffb, kind: 'plain', wear: -0.3, ghost: true })); }
}
/** What the mouth of the tender holds. */
export function pool(b: Builder): void { b.at([0, 0, 0], 0, () => b.lathe([[0.415, -0.02], [0.41, 0], [0, 0]], 24, { color: 0x3fb8bd, kind: 'water', ghost: true })); }
/** One of the moulds of the Company: the form of a foot of five roots, its toes toward +z, a peg on it to hold it by. */
export function mould(b: Builder): void {
  const toes = [-0.62, -0.3, 0, 0.3, 0.62].map((a, k) => { const long = 0.4 - 0.05 * Math.abs(k - 2); return capsule([0, 0.05, -0.06], [Math.sin(a) * long, 0.035, -0.06 + Math.cos(a) * long], 0.062, 0.036); });
  b.clay(fuse(0.022, ellipsoid(0.115, 0.08, 0.15).at(0, 0.05, -0.1), ...toes), (_x, y) => ({ color: y > 0.075 ? 0xf0c9a4 : y > 0.03 ? 0xdf9f74 : 0xa9603c, kind: 'terracotta', ghost: true }), { cell: 0.024, error: 0.003, floor: 0 });
  b.at([0, 0.11, -0.12], 0, () => b.lathe([[0.03, 0], [0.024, 0.05], [0.045, 0.075], [0.035, 0.1], [0, 0.105]], 12, wood(0x7a4c2e, 0.2)));
}
/** What eleven years of shade let grow between two sleepers. */
export function shade(b: Builder): void {
  b.reseed(63);
  for (let k = 0; k < 15; k++) tuft(b, [b.between(-0.55, 0.55), 0, b.between(-0.95, 0.95)], b.between(0.28, 0.54), b.pick([0x7d9a3a, 0x5d7f5c, 0xa8b04a]), k % 3 === 2 ? 0 : b.pick([0xe8553d, 0xf0b81e, 0xf6ead0, 0xc22f92]));
}
export function cord(b: Builder): void {
  b.tube([[0, 0.75, 0], [0.004, 0.35, 0.004], [0, 0, 0]], 0.014, 6, { color: 0xb23a34, kind: 'straw', ghost: true });
  b.clay(fuse(0.02, ellipsoid(0.045, 0.075, 0.045).at(0, -0.06, 0), ellipsoid(0.026, 0.026, 0.026).at(0, 0.03, 0)), wood(0xd9a441, 0.1), { cell: 0.025, error: 0.003 });
  for (let k = 0; k < 12; k++) b.tube([[0.012 * Math.sin(k), -0.12, 0.012 * Math.cos(k)], [0.045 * Math.sin(k), -0.27, 0.045 * Math.cos(k)]], 0.007, 3, { color: k % 2 ? 0xb23a34 : 0xe9c270, kind: 'straw', ghost: true, fine: true });
}
/** The crate of the Company: a foot on it, feet in it. `open`: its lid leans against it, and one understands. */
export function crate(b: Builder, open = false): void {
  b.reseed(14);
  const [x, y, z] = CRATE.half, oak = () => ({ ...wood(tinted(b, 0xa9743f, 0.14), 0.25), bevel: 0.01 });
  b.at([0, -y, 0], 0, () => {
    b.box(x * 2 - 0.08, 0.05, z * 2 - 0.08, wood(0x5a3826)); if (!open) b.box(x * 2 - 0.09, y * 2 - 0.04, z * 2 - 0.09, wood(0x4e3326));
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const h = (y * 2 - 0.02) / 4; b.at([0, 0.01 + k * h, s * (z - 0.035)], 0, () => b.box(x * 2, h - 0.018, 0.04, oak())); b.at([s * (x - 0.035), 0.01 + k * h, 0], 0, () => b.box(0.04, h - 0.018, z * 2 - 0.02, oak())); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) { b.at([s * (x - 0.03), 0, q * (z - 0.03)], 0, () => b.box(0.1, y * 2, 0.1, wood(0x7a4c2e, 0.3))); for (const h of [0, y * 2 - 0.12]) b.at([s * (x - 0.03), h, q * (z - 0.03)], 0, () => b.box(0.116, 0.12, 0.116, metal(0x7a4428, 0.3))); }
    const lid = () => { for (let k = 0; k < 4; k++) b.at([(k - 1.5) * (x * 2 / 4), 0, 0], 0, () => b.box(x / 2 - 0.012, 0.045, z * 2 + 0.03, oak())); for (const q of [-0.3, 0.3]) b.at([0, 0.04, q], 0, () => b.box(x * 2, 0.035, 0.1, wood(0x7a4c2e, 0.3))); b.at([0, 0.085, 0.0], 0, () => footprint(b, 1, 0.34), -Math.PI / 2); };
    if (!open) { b.at([0, y * 2 - 0.02, 0], 0, lid); }
    else {
      b.at([-x - 0.14, 0.02, 0.05], 0, () => b.at([0, z * 0.72, 0], 0, lid, 0, Math.PI / 2 - 0.2));
      for (let k = 0; k < 60; k++) b.blade([b.between(-x + 0.08, x - 0.08), y * 1.35, b.between(-z + 0.08, z - 0.08)], b.random() * TAU, b.between(0.3, 1), b.between(0.14, 0.26), 0.022, 1.2, 0xc9a24e, 0xe8cf86);
      b.at([0, y * 1.3, 0], 0, () => b.box(x * 2 - 0.1, 0.05, z * 2 - 0.1, { color: 0xd0ab58, kind: 'straw', ghost: true }));
      for (const [n, [px, pz, turn, tilt]] of [[-0.15, -0.2, 0.2, 0.2], [0.13, -0.16, -0.3, -0.25], [-0.13, 0.18, 0.5, 0.3], [0.14, 0.2, -0.1, -0.15]].entries()) b.at([px, y * 1.62 + (n % 2) * 0.04, pz], turn, () => footprint(b, n, 0.34), -Math.PI / 2 + tilt);
    }
    for (const s of [-1, 1]) b.at([s * (x + 0.012), y * 1.0, 0], (s * Math.PI) / 2, () => footprint(b, 1, 0.36));
  });
}
const BEDS = [-9, -0.7, -0.42, -0.1, 0.14, 0.44, 0.8], REDS = [0xbd6f49, 0xca8562, 0xa95c3c, 0xd29a78, 0xb7694a];
/** A piece of the cliff, its layers on edge. */
export function boulder(b: Builder, k: number): void {
  const { r, seed } = ROCKS[k]; b.reseed(20 + seed);
  const tone = strata(BEDS.map((v) => v * r), REDS, { color: 0, kind: 'rock', wear: 0.1 }), tilt = 0.35 + k * 0.3, [w, h, d] = ([[2.1, 1.5, 1.9], [1.95, 1.75, 1.55], [2.05, 1.45, 1.75]] as const)[k % 3];
  // Broken off along its layers: flat above and below, its corners gone on the way down.
  b.clay(worn(b, box(w * r, h * r, d * r, 0.16 * r).at(0, (-h * r) / 2, 0).uneven(r * 0.09, r * 0.7, seed, 2), { bites: 13, deep: r * 0.42, nicks: 6 }), (x, y, z) => tone(x, y * Math.cos(tilt) + x * Math.sin(tilt), z), { cell: r * 0.075, error: r * 0.008, bump: r * 0.07 });
}
/** A sleeper pole, torn from what held the slope. */
export function beam(b: Builder): void {
  const [x, y, z] = BEAM.half; b.reseed(31);
  b.clay(worn(b, box(x * 2 - 0.1, y * 2, z * 2, 0.05).at(0, -y, 0), { bites: 6, deep: 0.05, nicks: 9 }), wood(0x8a5a38, 0.45), { cell: 0.09, error: 0.008 });
  for (const [s, n] of [[-1, 6], [1, 4]]) for (let k = 0; k < n; k++) b.at([s * (x - 0.1), b.between(-0.12, 0.12), b.between(-0.14, 0.14)], 0, () => b.box(b.between(0.2, 0.55), 0.05, 0.06, wood(0xc59a66, 0.1)), 0, b.between(-0.12, 0.12));
  for (const q of [-1.9, 0.4, 2.5]) { b.at([q, -y - 0.012, 0], 0, () => b.box(0.14, y * 2 + 0.024, z * 2 + 0.03, metal(0x7a4428, 0.4))); b.at([q, y + 0.01, 0], 0, () => b.lathe([[0.05, 0], [0.05, 0.05], [0, 0.06]], 7, IRON)); }
  b.tube(Array.from({ length: 21 }, (_, n) => { const a = (n / 20) * TAU; return [x - 0.4, Math.cos(a) * 0.29, Math.sin(a) * 0.31] as P3; }), 0.035, 7, metal(HUE.hand, 0.15));
}
/** A puff of the kitchen, about 1 m in radius: round heaps, flatter below. */
export function puff(b: Builder): void {
  b.reseed(47);
  const heaps = [ellipsoid(0.72, 0.62, 0.7), ...Array.from({ length: 7 }, (_, k) => { const a = k * 2.4, r = b.between(0.34, 0.52); return ellipsoid(r, r * 0.92, r).at(Math.cos(a) * 0.55, b.between(-0.2, 0.42), Math.sin(a) * 0.55); })], low = new THREE.Color(0xe6d8c6), high = new THREE.Color(0xfffaf0), tone = new THREE.Color();
  b.clay(fuse(0.1, ...heaps), (_x, y) => ({ color: tone.copy(low).lerp(high, Math.min(1, Math.max(0, y * 0.8 + 0.5))).getHex(), kind: 'plain' }), { cell: 0.13, error: 0.03 });
}
