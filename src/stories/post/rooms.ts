import { flags, rubble, tinted } from '../../architecture/clay/masonry';
import { archway, box, capsule as capsule_, carve, cylinder, ellipsoid, fuse, prism, rule, type Shape } from '../../architecture/clay/sdf';
import { bent, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { pipe, tuft } from '../../architecture/parts';
import { boards, crate, HUE, jug, parcel, pot, sack, timber } from '../../quarter/fittings';
import { chair, cup, shade, table } from '../../quarter/parts-a';
import { rope } from '../../quarter/parts-b';
import { bundle, envelope } from '../../quarter/parts-C';
import { stool } from '../../quarter/parts-e';
import { write } from '../../relay/letters';
import { BACK, BELL, BLOWER, BOOTH, CEIL, CELLAR, COUNTER, GALLERY, HALL, LANDING, LANTERN, LEONIE, LEVER, LIFT, LOFT, RIDGE, roofAt, SKYLIGHT, SLUICE, SORTING, STAIRS, stairAt, TRAP, WELL, WHEEL, CRANK } from './plan';
import { BRASS, cube, ENAMEL, IRON, IVORY, TAU, TEAL, WOOD } from './shell';

const OAK: Look = { color: 0x8a5a34, kind: 'wood', wear: 0.15 }, DARK: Look = { color: 0x5f3f2a, kind: 'wood', wear: 0.2 }, PAPER = 0xf0e3c4;
const mould = (b: Builder, shape: Shape, look: Look, cell = 0.06) => b.clay(shape, look, { cell, error: cell * 0.1, bump: 0.05 });
/** A tube of the pneumatic post: brass, with its collars. */
function tubeway(b: Builder, line: P3[], r = 0.085, turn = 0.3): void {
  b.tube(bent(line, turn), r, 9, { ...BRASS, ghost: true });
  for (let k = 0; k + 1 < line.length; k++) { const [a, c] = [line[k], line[k + 1]], way = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], long = Math.hypot(...way), n = Math.max(1, Math.round(long / 1.5)); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, p: P3 = [a[0] + way[0] * t, a[1] + way[1] * t, a[2] + way[2] * t], e = 0.05 / long; b.tube([[p[0] - way[0] * e, p[1] - way[1] * e, p[2] - way[2] * e], [p[0] + way[0] * e, p[1] + way[1] * e, p[2] + way[2] * e]], r * 1.32, 10, { color: 0x8a6428, kind: 'metal', wear: 0.2, ghost: true, fine: true }); } }
}
/** Its mouth, where a capsule falls out in a basket. */
function mouth(b: Builder, at: P3, yaw = 0): void { b.at(at, yaw, () => { b.lathe([[0.08, 0], [0.15, -0.06], [0.17, -0.16], [0.12, -0.17]], 14, { ...BRASS, ghost: true }); }); }
export function capsule(b: Builder): void { b.lathe([[0, -0.15], [0.06, -0.15], [0.068, -0.13], [0.068, 0.13], [0.06, 0.15], [0, 0.15]], 12, { color: 0xc99a44, kind: 'metal', wear: 0.1, ghost: true }); for (const y of [-0.12, 0.1]) b.lathe([[0.072, y], [0.076, y + 0.01], [0.072, y + 0.025]], 12, { color: 0xa8392c, kind: 'cloth', ghost: true }); }

// --- The hall ------------------------------------------------------------------------------------------------------
export function hall(b: Builder): void {
  const { z: gz, thick } = GALLERY;
  // Floor: big tiles of two colours, worn on the way from the door to the counter.
  const each = 0.75;
  for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) { const x = -6 + (i + 0.5) * each, z = -4 + (j + 0.5) * each; if (Math.abs(x - TRAP.x) < TRAP.half + 0.3 && Math.abs(z - TRAP.z) < TRAP.half + 0.3) continue; if ((i + j) % 2) b.at([x, 0, z], 0, () => b.box(each - 0.014, 0.026, each - 0.014, { color: tinted(b, 0xa8553c, 0.08), kind: 'terracotta', bevel: 0.006, ghost: true, front: true })); else b.at([x, 0, z], 0, () => b.box(each - 0.014, 0.026, each - 0.014, { color: tinted(b, 0xe0d0aa, 0.06), kind: 'stone', bevel: 0.006, ghost: true, front: true })); }
  // The iron round the trap.
  for (const s of [-1, 1]) { b.at([TRAP.x + s * (TRAP.half + 0.09), 0, TRAP.z], 0, () => b.box(0.18, 0.05, TRAP.half * 2 + 0.36, IRON)); b.at([TRAP.x, 0, TRAP.z + s * (TRAP.half + 0.09)], 0, () => b.box(TRAP.half * 2, 0.05, 0.18, IRON)); }
  // The gallery: planks on brackets, its rail, the gap where the stairs come up.
  b.at([0, LOFT - thick, (HALL.z0 + gz) / 2], 0, () => b.box(12, thick, gz - HALL.z0, { ...DARK, bevel: 0.03 }));
  for (let k = 0; k < 30; k++) b.at([-6 + (k + 0.5) * 0.4, LOFT - 0.005, (HALL.z0 + gz) / 2], 0, () => b.box(0.385, 0.03, gz - HALL.z0 - 0.02, { color: tinted(b, 0x9a6a40, 0.1), kind: 'wood', bevel: 0.006, ghost: true, front: true }));
  b.at([0, LOFT - 0.34, gz + 0.02], 0, () => b.box(12, 0.38, 0.09, { color: TEAL, kind: 'wood', wear: 0.2, bevel: 0.02 }));
  for (const x of [-4.55, -1.6, 2.6, 4.8]) b.at([x, 0, gz + 0.02], 0, () => { b.lathe([[0.2, 0], [0.2, 0.14], [0.12, 0.2], [0.085, 0.5], [0.075, 3.1], [0.12, 3.3], [0.2, 3.52], [0.2, 3.64]], 14, { color: 0x2f6f68, kind: 'metal', wear: 0.2 }); for (const s of [-1, 1]) b.tube(Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI * 0.5; return [s * (0.08 + 0.62 * (1 - Math.cos(a))), 3.0 + 0.62 * Math.sin(a), 0] as P3; }), 0.03, 6, { color: 0x2f6f68, kind: 'metal', ghost: true }); });
  const rail = (x0: number, x1: number) => { const n = Math.round((x1 - x0) / 0.16); for (let k = 0; k <= n; k++) b.at([x0 + (k / n) * (x1 - x0), LOFT, gz], 0, () => b.tube([[0, 0, 0], [0, 0.9, 0]], 0.013, 5, { color: 0x2f6f68, kind: 'metal', ghost: true }, false)); b.at([(x0 + x1) / 2, LOFT + 0.45, gz], 0, () => b.stopPlate(x1 - x0, 0.9)); b.tube([[x0, LOFT + 0.93, gz], [x1, LOFT + 0.93, gz]], 0.045, 8, { ...OAK, ghost: true }); };
  rail(-4.8, -0.75); rail(0.75, 5.95);
  stairs(b);
  counter(b);
  // What is left of the front: the door the dune holds shut, the bench, the box, the notices.
  b.at([0, 0, HALL.z1 + 0.32], Math.PI, () => { for (const s of [-1, 1]) b.at([s * 0.62, 0, 0], 0, () => boards(b, 1.2, 3.7, { color: TEAL, kind: 'wood', wear: 0.3 }, { arch: 0.5 })); b.at([0, 1.8, 0], 0, () => b.stopPlate(2.5, 3.8)); });
  b.at([2.95, 4.75, HALL.z1 - 0.02], Math.PI, () => { b.at([0, -0.72, 0], 0, () => b.slab([[-0.85, 0], [0.85, 0], [0.85, 1.44], [-0.85, 1.44]], 0.06, { ...OAK, ghost: true })); b.at([0, -0.64, 0.05], 0, () => b.slab([[-0.76, 0], [0.76, 0], [0.76, 1.28], [-0.76, 1.28]], 0.02, { color: 0x6f8f74, kind: 'cloth', ghost: true })); for (const [x, y, w, c] of [[-0.45, 0.32, 0.36, 0xf0e3c4], [0.42, 0.36, 0.3, 0xe5c88c], [-0.5, -0.3, 0.3, 0xe9b9a0], [0.48, -0.28, 0.34, 0xf0e3c4]] as const) b.at([x, y, 0.075], 0, () => b.slab([[-w / 2, -0.22], [w / 2, -0.22], [w / 2, 0.22], [-w / 2, 0.22]], 0.006, { color: c, kind: 'cloth', ghost: true, bevel: 0 }), 0, b.between(-0.12, 0.12)); });
  b.at([-2.7, 0, 4.4], 0, () => { b.box(1.9, 0.1, 0.5, { ...OAK, bevel: 0.03 }); b.at([0, 0.44, 0], 0, () => b.box(2, 0.07, 0.52, { ...OAK, bevel: 0.03 })); for (const s of [-1, 1]) b.at([s * 0.8, 0, 0], 0, () => b.box(0.1, 0.45, 0.44, { ...IRON, bevel: 0.02 })); });
  // Beams over the void, the tubes that ran along them, two lamps.
  for (const x of [-4.4, -2.35, 2.35, 4.4]) { timber(b, [x, 7.55, HALL.z0 - 0.1], [x, 7.55, HALL.z1 + 0.1], 0.24, 0.3, DARK); for (const s of [-1, 1]) timber(b, [x, 7.6, RIDGE.z + s * 0.2], [x, roofAt(RIDGE.z + s * 2.6) - 0.35, RIDGE.z + s * 2.6], 0.14, 0.18, DARK); timber(b, [x, 7.6, RIDGE.z], [x, RIDGE.y - 0.35, RIDGE.z], 0.18, 0.18, DARK); }
  for (const s of [-1, 1]) timber(b, [-6, roofAt(RIDGE.z + s * 2.8) - 0.34, RIDGE.z + s * 2.8], [6, roofAt(RIDGE.z + s * 2.8) - 0.34, RIDGE.z + s * 2.8], 0.18, 0.2, DARK);
  for (const [k, x] of [-0.7, 1.9, 3.7].entries()) { tubeway(b, [[x + 0.5, 1.5, -2.35], [x + 0.5, 3.35, -2.35], [x + 0.5, 3.35, -3.6 + k * 0.03], [x + 0.5, 3.45, -3.8], [-2.75 + k * 0.24, 3.45, -3.8], [-2.75 + k * 0.24, 6.9, -3.8], [-2.75 + k * 0.24, 6.9, 2 + k * 0.4]]); mouth(b, [x + 0.5, 1.5, -2.35]); }
  tubeway(b, [[-2.75, 6.9, 2], [-2.75, 6.9, 4.7], [-5.8, 6.9, 4.7], [-5.8, 1.6, 4.7]]); tubeway(b, [[-2.27, 6.9, 2.8], [5.75, 6.9, 2.8], [5.75, 5.4, 2.8], [5.75, 5.4, -3.7]]);
  for (const [x, z, y] of [[-3.3, 1.2, 7.4], [3.4, 1.2, 7.4]] as const) b.at([x, y, z], 0, () => { shade(b, 2.0, 0.34, 0x2f6f68, 0.95); b.lamp([0, -2.3, 0], 9, 1.15); });
  b.lamp([1.4, 3.0, -3.1], 5, 0.8);
  b.at([-3.4, 3.7, -3.25], 0, () => { shade(b, 0.45, 0.24, 0xa8392c, 0.95); b.lamp([0, -0.75, 0], 5.5, 1.1); });
  // Bags that never left, and what stands in the corners.
  for (const [x, z, h, a, k] of [[-5.3, 4.35, 0.95, 0.3, 0], [4.9, 4.4, 0.9, 1.2, 1], [3.9, 4.45, 0.75, 2.2, 2]] as const) b.at([x, 0, z], a, () => mailbag(b, h, k));
  b.at([-5.4, 0, -3.3], 0, () => pot(b, 0.3, 0.55, 0x3b4a9a, 'agave'));
}
/** A bag of the Post: grey linen that has slumped, a red band, a gathered neck with its cord and its label. */
export function mailbag(b: Builder, h = 0.9, k = 0): void {
  b.stamp(`post bag ${k} ${h}`, (s) => {
    const linen: Look = { color: [0xbfae8c, 0xa99a7c, 0xcbb996][k % 3], kind: 'plain', wear: 0.12 }, lean = [0.07, -0.09, 0.04][k % 3] * h, base = fuse(0.16 * h, box(h * 0.72, h * 0.3, h * 0.56, h * 0.13), ellipsoid(h * 0.39, h * 0.36, h * 0.31).at(lean * 0.4, h * 0.36, 0), ellipsoid(h * 0.2, h * 0.24, h * 0.18).at(lean, h * 0.62, 0));
    // Folds that run down from the neck.
    const cut = Array.from({ length: 9 }, (_, n) => { const a = (n / 9) * TAU + k; return capsule_([lean + Math.sin(a) * h * 0.1, h * 0.8, Math.cos(a) * h * 0.09], [Math.sin(a) * h * (0.4 + 0.05 * (n % 2)), h * (0.3 + 0.12 * (n % 3)), Math.cos(a) * h * 0.34], h * 0.022); });
    const neck = fuse(0.02 * h, cylinder(h * 0.07, h * 0.1, 0.01).at(lean, h * 0.78, 0), ...Array.from({ length: 7 }, (_, n) => { const a = (n / 7) * TAU; return ellipsoid(h * 0.055, h * 0.085, h * 0.03).at(lean + Math.sin(a) * h * 0.075, h * 0.91, Math.cos(a) * h * 0.075, a); }));
    const band = rule((_, y) => Math.abs(y - h * 0.3) - h * 0.045, [-h, 0, -h, h, h, h]);
    s.clay(fuse(0.03 * h, carve(0.05 * h, base.uneven(0.025 * h, 0.3 * h, k + 2, 2), ...cut), neck), linen, { cell: h * 0.045, error: h * 0.005, bump: 0.05, zones: [{ in: band, look: { color: 0xa8392c, kind: 'plain', wear: 0.2 } }] });
    s.at([lean, h * 0.8, 0], 0, () => { s.lathe([[h * 0.075, 0], [h * 0.1, h * 0.012], [h * 0.1, h * 0.035], [h * 0.075, h * 0.05]], 12, { color: 0x7a4c2e, kind: 'straw', ghost: true }); s.at([h * 0.05, -h * 0.02, h * 0.1], 0.2, () => s.slab([[-h * 0.05, -h * 0.16], [h * 0.05, -h * 0.16], [h * 0.05, -h * 0.02], [0, 0], [-h * 0.05, -h * 0.02]], 0.01, { color: 0xe3ae45, kind: 'cloth', ghost: true, bevel: 0 }), -0.35); });
  });
}
function stairs(b: Builder): void {
  const { x0, x1, z0, z1 } = STAIRS, n = 20, w = x1 - x0, go = (z0 - z1) / n;
  for (let k = 0; k < n; k++) b.at([(x0 + x1) / 2, stairAt(z0 - (k + 1) * go) - 0.07, z0 - (k + 0.5) * go], 0, () => b.box(w, 0.07, go + 0.04, { color: tinted(b, 0x9a6a40, 0.08), kind: 'wood', wear: 0.25, bevel: 0.012, ghost: true }));
  // Feet go up a slope, not twenty edges.
  b.at([(x0 + x1) / 2, LOFT / 2 + 0.02, (z0 + z1) / 2], 0, () => b.stopPlate(w, Math.hypot(LOFT, z0 - z1)), -Math.PI / 2 + Math.atan2(LOFT, z0 - z1));
  for (const x of [x0 + 0.04, x1]) { timber(b, [x, -0.08, z0 + 0.05], [x, LOFT - 0.2, z1], 0.08, 0.34, DARK); }
  for (let k = 0; k <= 10; k++) { const z = z0 - (k / 10) * (z0 - z1), y = stairAt(z); b.tube([[x1, y, z], [x1, y + 0.88, z]], 0.018, 5, { color: 0x2f6f68, kind: 'metal', ghost: true }); }
  b.tube([[x1, 0.9, z0], [x1, LOFT + 0.9, z1]], 0.04, 8, { ...OAK, ghost: true });
  b.at([x1, 0, z0 + 0.08], 0, () => b.lathe([[0.09, 0], [0.09, 0.9], [0.05, 0.96], [0.1, 1.06], [0, 1.16]], 12, OAK));
}
/** Three windows, brass bars, and what each clerk kept beside the stamps. */
function counter(b: Builder): void {
  const { x0, x1, z, deep, h } = COUNTER, w = x1 - x0, mid = (x0 + x1) / 2;
  b.at([mid, 0, z - deep / 2], 0, () => {
    b.box(w, h - 0.08, deep, { ...OAK, bevel: 0.03 }); b.at([0, h - 0.08, 0.04], 0, () => b.box(w + 0.1, 0.09, deep + 0.2, { color: 0x6b432b, kind: 'wood', wear: 0.1, bevel: 0.03 }));
    for (let k = 0; k < 9; k++) b.at([-w / 2 + (k + 0.5) * (w / 9), 0.17, deep / 2], 0, () => { b.slab([[-0.38, 0], [0.38, 0], [0.38, 0.66], [-0.38, 0.66]], 0.05, { ...OAK, color: 0x9c6a3c, ghost: true, bevel: 0.02 }, [[[-0.3, 0.08], [-0.3, 0.58], [0.3, 0.58], [0.3, 0.08]]]); });
  });
  for (const x of [x0 + 0.05, 0.4, 2.6, 4.8, x1 - 0.06]) b.at([x, h, z - 0.2], 0, () => b.box(0.12, 1.36, 0.14, { ...OAK, bevel: 0.03 }));
  b.at([mid, h + 1.34, z - 0.2], 0, () => b.box(w, 0.42, 0.2, { ...OAK, bevel: 0.04 }));
  for (const [x, c, n] of [[-0.95, 0x274f7a, 'COLIS'], [1.5, 0xa8392c, 'LETTRES'], [3.7, 0x2f7f78, 'TRI']] as const) {
    b.at([x, h + 1.42, z - 0.08], 0, () => { b.slab([[-0.62, 0], [0.62, 0], [0.62, 0.28], [-0.62, 0.28]], 0.02, { color: c, kind: 'metal', wear: 0.15, ghost: true }); b.at([0, 0.07, 0.022], 0, () => write(b, n, 0.15, 0xf6ead0, 0.15)); });
    // Bars, but for the arch by which the stamp goes.
    for (let k = -7; k <= 7; k++) { const px = k * 0.13, low = Math.abs(px) < 0.34 ? 0.34 + Math.sqrt(Math.max(0, 0.34 ** 2 - px * px)) * 0.5 : 0; b.tube([[x + px, h + low, z - 0.2], [x + px, h + 1.36, z - 0.2]], 0.011, 5, { ...BRASS, ghost: true }, false); }
    b.tube(Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * Math.PI; return [x + Math.cos(a) * 0.36, h + 0.3 + Math.sin(a) * 0.24, z - 0.2] as P3; }), 0.02, 6, { ...BRASS, ghost: true });
    b.at([x, h + 0.68, z - 0.2], 0, () => b.stopPlate(1.95, 1.36));
  }
  // The first window has a nosegay, dry for ever; the second a pad and its stamps; the third the scales.
  b.at([-1.45, h, z - 0.35], 0, () => { jug(b, 0.24, 0x3f5f8a); for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 0.05 + (k % 4) * 0.045, y = 0.4 + (k % 3) * 0.07; b.tube([[0, 0.2, 0], [Math.sin(a) * r, y, Math.cos(a) * r]], 0.006, 4, { color: 0x8a7a48, kind: 'straw', ghost: true, fine: true }, false); b.at([Math.sin(a) * r, y, Math.cos(a) * r], a, () => b.clay(ellipsoid(0.038, 0.034, 0.038), { color: [0xc77a8a, 0xb0607a, 0xd9a08a][k % 3], kind: 'cloth', ghost: true }, { cell: 0.02, bump: 0 })); } });
  b.at([1.05, h, z - 0.3], 0, () => { b.box(0.24, 0.05, 0.17, { color: 0x3a2f4a, kind: 'cloth', ghost: true }); b.at([0.95, 0, 0.02], 0.2, () => bundle(b, 0.24, 6)); });
  // Her bell, on the side of whoever waits.
  b.at(BELL, 0, () => { b.lathe([[0.13, 0], [0.13, 0.025], [0.1, 0.035], [0, 0.035]], 18, { color: 0x3a2418, kind: 'wood', ghost: true }); b.lathe([[0.112, 0.045], [0.115, 0.06], [0.1, 0.105], [0.06, 0.14], [0.018, 0.15], [0.018, 0.175], [0.03, 0.18], [0.028, 0.195], [0, 0.2]], 20, { color: 0xe3ae45, kind: 'metal', wear: 0.04, ghost: true }); });
  b.at([3.4, h, z - 0.32], 0, () => { b.lathe([[0.14, 0], [0.12, 0.03], [0.03, 0.05], [0.03, 0.3], [0, 0.32]], 12, { ...BRASS, ghost: true }); b.tube([[-0.24, 0.26, 0], [0.24, 0.31, 0]], 0.012, 6, { ...BRASS, ghost: true }); for (const s of [-1, 1]) b.at([s * 0.24, 0.16 + s * 0.025, 0], 0, () => b.lathe([[0.02, 0], [0.12, 0.03], [0.12, 0.04], [0, 0.02]], 14, { ...BRASS, ghost: true })); });
  // Behind: pigeonholes under the gallery, full.
  pigeonholes(b, [2.7, 0, HALL.z0 + 0.02], 0, 3.2, 3.1, 9, 8, 3);
  b.at([LEONIE[0], 0, LEONIE[2]], 0, () => { stool(b, LEONIE[1], 0.21, 0xa83a2c); });
}
/** A wall of boxes with what waits in them. Its back against the wall. */
export function pigeonholes(b: Builder, at: P3, yaw: number, w: number, h: number, cols: number, rows: number, seed: number): void {
  b.at(at, yaw, () => {
    const deep = 0.36, foot = 0.5, wide = w / cols, tall = (h - foot) / rows; b.reseed(seed * 31);
    b.at([0, 0, deep / 2], 0, () => b.box(w + 0.1, foot, deep + 0.06, { ...OAK, bevel: 0.03 })); b.at([0, foot, 0.02], 0, () => b.box(w, h - foot, 0.04, { ...DARK, bevel: 0 }));
    for (let c = 0; c <= cols; c++) b.at([-w / 2 + c * wide, foot, deep / 2], 0, () => b.box(0.03, h - foot, deep, { ...OAK, bevel: 0.006, ghost: true }));
    for (let r = 0; r <= rows; r++) b.at([0, foot + r * tall - 0.015, deep / 2], 0, () => b.box(w + 0.03, 0.03, deep, { ...OAK, bevel: 0.006, ghost: true }));
    b.at([0, h / 2, deep], 0, () => b.stopPlate(w, h)); for (const s of [-1, 1]) b.at([(s * w) / 2, h / 2, deep / 2], Math.PI / 2, () => b.stopPlate(deep, h));
    b.at([0, h, deep / 2], 0, () => b.box(w + 0.16, 0.1, deep + 0.1, { ...OAK, bevel: 0.03 }));
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = -w / 2 + (c + 0.5) * wide, y = foot + r * tall + 0.016, q = b.random();
      if (q < 0.16) continue;
      if (q < 0.55) b.at([x, y, deep * 0.55], b.between(-0.1, 0.1), () => b.stamp(`post bundle ${Math.floor(q * 20) % 4}`, (s) => bundle(s, Math.min(0.24, wide * 0.72), 3 + (Math.floor(q * 20) % 4))));
      else for (let k = 0, n = 2 + Math.floor(q * 9) % 4; k < n; k++) b.at([x - wide * 0.3 + k * 0.045, y, deep * 0.52], 0, () => b.box(0.012, tall * b.between(0.5, 0.78), 0.22, { color: tinted(b, b.pick([PAPER, 0xe5c88c, 0xe9b9a0, 0xf6efdc, 0xc9d3c4]), 0.05), kind: 'cloth', ghost: true, bevel: 0, fine: true }), 0, -0.12 * (k % 3));
      if (r % 2 === 0) b.at([x, y - 0.012, deep + 0.002], 0, () => b.slab([[-0.06, -0.011], [0.06, -0.011], [0.06, 0.018], [-0.06, 0.018]], 0.006, { ...BRASS, ghost: true, bevel: 0, fine: true })); }
  });
}
/** The booth: blue, a dome of brass, its glass still whole. The door is a piece of its own. */
export function booth(b: Builder): void {
  const { x, z, half: g, h } = BOOTH, blue: Look = { color: ENAMEL, kind: 'wood', wear: 0.2 };
  b.at([x, 0, z], 0, () => {
    b.box(g * 2 + 0.1, 0.09, g * 2 + 0.1, { ...DARK, bevel: 0.03 });
    for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.at([px * g, 0, pz * g], 0, () => b.box(0.13, h, 0.13, { ...blue, bevel: 0.03 }));
    for (const [a, open] of [[0, false], [Math.PI / 2, false], [Math.PI, false]] as const) b.at([Math.sin(a) * g, 0, Math.cos(a) * g], a, () => {
      if (open) return;
      b.at([0, 0.09, 0], 0, () => b.box(g * 2, 0.72, 0.06, { ...blue, bevel: 0.015 })); b.at([0, 0.8, -0.006], 0, () => b.slab([[-g, 0], [g, 0], [g, 1.3], [-g, 1.3]], 0.012, { color: 0xb9c9bd, kind: 'glass', glow: 0.4, bevel: 0 }));
      for (const q of [0.8, 1.45, 2.1]) b.at([0, q - 0.03, 0], 0, () => b.box(g * 2, 0.06, 0.07, { ...blue, ghost: true })); b.at([0, 0.8, 0], 0, () => b.box(0.05, 1.3, 0.06, { ...blue, ghost: true }));
    });
    b.at([0, 2.12, 0], 0, () => b.box(g * 2 + 0.24, 0.34, g * 2 + 0.24, { ...blue, bevel: 0.05 }));
    for (const a of [-Math.PI / 2, 0, Math.PI]) b.at([Math.sin(a) * (g + 0.13), 2.2, Math.cos(a) * (g + 0.13)], a, () => { b.slab([[-0.5, 0], [0.5, 0], [0.5, 0.2], [-0.5, 0.2]], 0.015, { color: 0xf6ead0, kind: 'lamp', glow: 0.55, ghost: true }); b.at([0, 0.045, 0.02], 0, () => write(b, a === 0 || a === Math.PI ? 'PTT' : 'TELEPHONE', 0.11, 0x274f7a, 0.17)); });
    b.at([0, h, 0], 0, () => b.lathe([[g + 0.18, 0], [g + 0.16, 0.08], [g * 0.92, 0.2], [g * 0.55, 0.42], [0.12, 0.54], [0.05, 0.6], [0.09, 0.68], [0.05, 0.78], [0, 0.8]], 22, { ...BRASS, wear: 0.2 }));
    // The set on its wall, a shelf, the directory, a chair too small for whoever waited.
    b.at([g - 0.05, 1.42, 0], -Math.PI / 2, () => { b.box(0.3, 0.42, 0.14, { ...OAK, bevel: 0.03, ghost: true }); b.at([0, 0.28, 0.08], 0, () => b.lathe([[0.1, 0], [0.09, 0.03], [0.02, 0.05]], 16, { ...BRASS, ghost: true }), Math.PI / 2); for (const s of [-1, 1]) b.at([s * 0.07, 0.42, 0.04], 0, () => b.lathe([[0.05, 0], [0.045, 0.035], [0, 0.05]], 12, { ...BRASS, ghost: true })); b.tube([[-0.16, 0.3, 0.06], [-0.22, 0.32, 0.08], [-0.25, 0.3, 0.1]], 0.014, 6, { ...IRON, ghost: true }); });
    b.at([g - 0.24, 1.0, 0.0], 0, () => b.box(0.36, 0.045, g * 1.8, { ...OAK, bevel: 0.012 })); b.at([g - 0.2, 1.045, -0.34], 0.1, () => b.box(0.24, 0.09, 0.32, { color: 0xb88a3a, kind: 'cloth', ghost: true }));
    b.lamp([0, 2.0, 0], 4.5, 1.1);
  });
}

// --- The sorting room ----------------------------------------------------------------------------------------------
export function sorting(b: Builder): void {
  pigeonholes(b, [-3.0, 0, SORTING.z0 + 0.02], 0, 5.4, 3.2, 16, 8, 5);
  pigeonholes(b, [SORTING.x0 + 0.02, 0, -8.1], Math.PI / 2, 1.9, 3.0, 6, 8, 9);
  // The table that limps, and the one that does not.
  b.at([-4.3, 0, -7.2], 0.12, () => { table(b, 1.5, 0.8, 0.82, 0x8a5a34); });
  b.at([-1.2, 0, -7.4], -0.1, () => { table(b, 1.9, 0.95, 0.84, 0x8a5a34); b.at([-0.5, 0.86, 0.1], 0.3, () => bundle(b, 0.26, 7)); b.at([0.1, 0.86, -0.15], -0.2, () => bundle(b, 0.24, 4)); b.at([0.6, 0.86, 0.12], 0.1, () => parcel(b, 0.4, 0.24, 0.3)); b.at([-0.02, 0.86, 0.26], 0, () => cup(b)); });
  b.at([-1.6, 0, -6.35], 2.8, () => chair(b, 0x2f7f78)); b.at([-5.3, 0, -5.4], 0.4, () => mailbag(b, 0.95, 0)); b.at([-4.7, 0, -5.1], 2, () => mailbag(b, 0.8, 1));
  for (const [x, z, y, a, k] of [[0.7, -8.9, 0, 0.1, 0], [0.75, -8.9, 0.42, -0.1, 1], [-0.1, -9.0, 0, 0.2, 2]] as const) b.at([x, y, z], a, () => b.stamp(`post crate ${k}`, (s) => crate(s, 0.7, 0.52, 0.42, () => { for (let n = 0; n < 7; n++) s.at([s.between(-0.24, 0.24), 0.36, s.between(-0.15, 0.15)], s.random() * 6, () => envelope(s, 0.24), -Math.PI / 2 + s.between(-0.4, 0.4)); })));
  for (const [x, z] of [[-3.6, -7.1], [-0.6, -7.2]] as const) b.at([x, SORTING.top, z], 0, () => { shade(b, 0.85, 0.3, 0xa8392c, 0.95); b.lamp([0, -1.1, 0], 7, 1.2); });
  for (let k = 0; k < 4; k++) timber(b, [-6, SORTING.top - 0.1, -9 + k * 1.3], [1.4, SORTING.top - 0.1, -9 + k * 1.3], 0.2, 0.22, DARK);
  for (let k = 0; k < 4; k++) { const x = -5.2 + k * 0.32; tubeway(b, [[x, 1.55, -4.85], [x, 3.2, -4.85], [x, 3.2, -5.6 - k * 0.12], [1.1, 3.2, -5.6 - k * 0.12]]); mouth(b, [x, 1.55, -4.85]); }
  // Over the envelope, where the lift stops: an arrow nobody can see any more.
  b.at([1.4, 2.5, LIFT.z], -Math.PI / 2, () => { b.slab([[-0.8, 0], [0.8, 0], [0.8, 0.34], [-0.8, 0.34]], 0.03, { color: ENAMEL, kind: 'metal', wear: 0.2, ghost: true }); b.at([0, 0.08, 0.032], 0, () => write(b, 'COLIS', 0.19, 0xf6ead0, 0.15)); });
}

// --- The loft -------------------------------------------------------------------------------------------------------
export function loft(b: Builder): void {
  const y = LOFT;
  for (let k = 0; k < 30; k++) { const x = -6 + (k + 0.5) * 0.4, holes: [number, number][] = []; if (Math.abs(x - LIFT.x) < 1.12) holes.push([LIFT.z - 0.95, LIFT.z + 0.95]); if (Math.abs(x - WELL.x) < 0.85) holes.push([WELL.z - WELL.half, WELL.z + WELL.half]);
    let from: number = BACK.z0; for (const [a, c] of [...holes.sort((p, q) => p[0] - q[0]), [BACK.z1, BACK.z1] as [number, number]]) { if (a - from > 0.05) b.at([x, y - 0.004, (from + a) / 2], 0, () => b.box(0.386, 0.03, a - from - 0.01, { color: tinted(b, 0x94683f, 0.12), kind: 'wood', wear: 0.25, bevel: 0.006, ghost: true, front: true })); from = c; } }
  // Rafters, and the beam on which the mason's letter has been stuck since the plaster was wet.
  for (let k = 0; k < 9; k++) { const x = -5.6 + k * 1.4; if (Math.abs(x - SKYLIGHT.x) < 0.95) continue; timber(b, [x, roofAt(-4.7) - 0.3, -4.7], [x, roofAt(-9.55) - 0.3, -9.55], 0.12, 0.18, DARK); }
  timber(b, [-6, roofAt(-6.9) - 0.42, -6.9], [6, roofAt(-6.9) - 0.42, -6.9], 0.2, 0.22, DARK);
  timber(b, [-5.95, 6.32, -5.55], [-3.85, 6.42, -5.55], 0.2, 0.2, DARK); timber(b, [-3.95, LOFT, -5.55], [-3.95, 6.6, -5.55], 0.18, 0.18, DARK);
  // Under the hole of the roof, what the sky has let in: sand, tiles, light.
  mould(b, fuse(0.2, ellipsoid(1.35, 0.42, 1.1).at(SKYLIGHT.x, y - 0.05, SKYLIGHT.z), ellipsoid(0.8, 0.62, 0.7).at(SKYLIGHT.x + 0.2, y - 0.05, SKYLIGHT.z - 0.15)).uneven(0.04, 0.5, 4, 2), { color: 0xc99a63, kind: 'sand', wear: 0 }, 0.09);
  for (let k = 0; k < 7; k++) b.at([SKYLIGHT.x + b.between(-1.2, 1.2), y + 0.16 + b.between(0, 0.1), SKYLIGHT.z + b.between(-0.9, 0.9)], b.random() * 6, () => b.box(0.3, 0.03, 0.4, { color: tinted(b, 0xb8623c, 0.1), kind: 'terracotta', bevel: 0.01, ghost: true }), b.between(-0.4, 0.4), b.between(-0.3, 0.3));
  // Archives, a trunk of uniforms, the postman's bicycle hung by a wheel, a bed of bags where somebody has slept.
  for (const [x, z, h] of [[0.4, -8.6, 0.7], [1.0, -8.7, 0.5], [0.6, -8.3, 0.4], [-0.6, -9.0, 0.45], [-1.3, -9.0, 0.45]] as const) b.at([x, y, z], b.between(-0.2, 0.2), () => parcel(b, 0.5, h, 0.42));
  for (const [x, z, h, k] of [[-5.3, -8.6, 0.8, 1], [-4.6, -8.8, 0.7, 2], [-5.4, -7.7, 0.75, 0], [0.9, -5.2, 0.85, 1]] as const) b.at([x, y, z], k * 2, () => mailbag(b, h, k));
  b.at([3.9, y, -5.15], 0, () => { b.box(1.1, 0.55, 0.6, { color: 0x3f5f6a, kind: 'metal', wear: 0.3, bevel: 0.04 }); for (const s of [-1, 1]) b.at([s * 0.34, 0, 0], 0, () => b.box(0.07, 0.57, 0.62, { ...OAK, ghost: true })); b.at([0.1, 0.55, 0], 0.3, () => { b.lathe([[0.17, 0], [0.18, 0.05], [0.15, 0.1], [0.16, 0.16], [0, 0.18]], 16, { color: 0x274f7a, kind: 'cloth', ghost: true }); b.at([0, 0.02, 0.12], 0, () => b.slab([[-0.13, 0], [0.13, 0], [0.09, 0.09], [-0.09, 0.09]], 0.015, { color: 0x2f2a28, kind: 'plain', ghost: true }), Math.PI / 2 - 0.25); }); });
  bicycle(b, [-0.6, 6.15, -7.0]);
  for (const s of [-1, 1]) { b.tube([[LIFT.x + s * 1.02, y, LIFT.z + 1.02], [LIFT.x + s * 1.02, y + 0.95, LIFT.z + 1.02]], 0.03, 7, IRON); } b.tube([[LIFT.x - 1.02, y + 0.95, LIFT.z + 1.02], [LIFT.x + 1.02, y + 0.95, LIFT.z + 1.02]], 0.03, 7, { ...IRON, ghost: true }); b.at([LIFT.x, y + 0.48, LIFT.z + 1.0], 0, () => b.stopPlate(2, 0.95));
  for (const [px, pz, w, a] of [[0, 0.78, 1.7, 0], [0, -0.78, 1.7, 0], [-0.78, 0, 1.56, Math.PI / 2], [0.78, 0, 1.56, Math.PI / 2]] as const) b.at([WELL.x + px, y, WELL.z + pz], a, () => b.box(w, 0.75, 0.12, { color: 0xa86f50, kind: 'brick', wear: 0.2 }));
  b.at([0.2, roofAt(-6.9) - 0.5, -6.3], 0, () => { shade(b, 0.5, 0.26, 0x2f6f68, 0.9); b.lamp([0, -0.8, 0], 7, 1.0); });
  b.lamp([-4.6, 5.6, -7.6], 5, 0.7);
  rope(b, [-5.9, 6.0, -8.8], [-3.95, 6.3, -5.6], 0.35);
  // The wheel of the trap, its pipe of chain along the wall.
  b.at([WHEEL[0], WHEEL[1], HALL.z0 + 0.01], 0, () => { b.slab([[-0.75, -0.72], [0.75, -0.72], [0.75, 0.98], [-0.75, 0.98]], 0.05, { color: IVORY, kind: 'metal', wear: 0.25, bevel: 0.02, ghost: true }); b.at([0, 0.74, 0.055], 0, () => write(b, 'TRAPPE', 0.16, 0xa8392c, 0.15)); b.lathe([[0.1, 0], [0.1, 0.06]], 14, { ...BRASS, ghost: true }); });
  b.at([WHEEL[0] - 0.1, 7.35, HALL.z0 + 0.85], 0, () => { shade(b, 0.55, 0.26, 0xa8392c, 0.95); b.lamp([0, -0.85, 0], 5, 1.25); });
  // The landing and its frame.
  for (const s of [-1, 1]) b.at([LANDING.x + s * (LANDING.w / 2 + 0.09), y, HALL.z0 + 0.03], 0, () => b.box(0.18, LANDING.h - 0.25, 0.09, { color: TEAL, kind: 'wood', wear: 0.2, bevel: 0.02 }));
}
function bicycle(b: Builder, at: P3): void {
  b.at(at, 0.2, () => {
    const red: Look = { color: 0xb8392a, kind: 'metal', wear: 0.25, ghost: true };
    for (const [x, y] of [[-0.55, 0], [0.55, -0.05]]) b.at([x, y, 0], 0, () => { b.tube(Array.from({ length: 23 }, (_, k) => [Math.cos((k / 22) * TAU) * 0.33, Math.sin((k / 22) * TAU) * 0.33, 0] as P3), 0.022, 6, { color: 0x3a302a, kind: 'plain', ghost: true }, false); for (let k = 0; k < 8; k++) b.tube([[0, 0, 0], [Math.cos((k / 8) * TAU) * 0.32, Math.sin((k / 8) * TAU) * 0.32, 0]], 0.005, 3, { ...IRON, ghost: true, fine: true }, false); });
    for (const [p, q] of [[[-0.55, 0, 0], [-0.2, 0.42, 0]], [[-0.55, 0, 0], [-0.05, -0.02, 0]], [[-0.05, -0.02, 0], [-0.22, 0.52, 0]], [[-0.05, -0.02, 0], [0.38, 0.42, 0]], [[-0.2, 0.42, 0], [0.38, 0.45, 0]], [[0.55, -0.05, 0], [0.34, 0.6, 0]]] as [P3, P3][]) b.tube([p, q], 0.02, 6, red);
    b.at([-0.22, 0.52, 0], 0, () => b.box(0.24, 0.06, 0.13, { color: 0x6a4128, kind: 'cloth', ghost: true })); b.tube([[0.34, 0.6, -0.22], [0.3, 0.63, 0], [0.34, 0.6, 0.22]], 0.014, 5, { ...IRON, ghost: true });
  }, 0, 1.2);
}

// --- The cellar -----------------------------------------------------------------------------------------------------
export function cellar(b: Builder): void {
  const y = CELLAR;
  // Pillars and their arches carry the hall.
  for (const [x, z] of [[-3.2, -2.6], [3.2, -2.6], [-3.2, 3.3], [3.2, 3.3]] as const) b.at([x, y, z], 0, () => mould(b, fuse(0.08, box(0.72, 4.4, 0.72, 0.08), box(1.02, 0.4, 1.02, 0.08), box(1.1, 0.3, 1.1, 0.08).at(0, 3.55, 0)).uneven(0.025, 0.5, 3, 2), { color: 0xc4966c, kind: 'stone', wear: 0.2 }, 0.09));
  for (const z of [-2.6, 3.3]) for (const [x, w] of [[-5.0, 2.9], [0, 5.7], [5.0, 2.9]] as const) { b.clay(carve(0.04, cube(Math.max(-6.05, x - w / 2), CEIL - 0.95, z - 0.27, Math.min(6.05, x + w / 2), CEIL + 0.03, z + 0.27), prism(archway(w - 0.3, 3, x, CEIL - 3.22, 0.6), z - 1, z + 1)), { color: 0xb0785a, kind: 'brick', wear: 0.2 }, { cell: 0.1, error: 0.01, bump: 0.05 }); }
  // La Soufflante: a snail of brass as tall as a van, its throat under the trap.
  const [bx, , bz] = BLOWER;
  b.at([bx, y, bz], 0, () => {
    const green: Look = { color: 0x2f6f5c, kind: 'metal', wear: 0.25 };
    for (const s of [-1, 1]) b.at([s * 0.75, 0, 0], 0, () => b.box(0.34, 0.5, 1.7, { color: 0x8f6a4c, kind: 'brick', wear: 0.2 }));
    const snail = (g: number) => fuse(0.1, cylinder(1.35 - g, 1.0 - g * 1.2, 0.12).at(0, -0.5 + g * 0.6, 0).at(0, 1.72, 0, 0, Math.PI / 2), box(1.05 - g, 1.2, 1.0 - g * 1.2, 0.1).at(1.0, 0.36, 0));
    mould(b, carve(0.05, snail(0), cylinder(0.52, 2).at(0, -0.2, 0).at(0, 1.72, 0, 0, Math.PI / 2)), { color: 0xc08a3c, kind: 'metal', wear: 0.22 }, 0.07);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; for (const z of [-0.5, 0.5]) b.at([Math.cos(a) * 1.2, 1.72 + Math.sin(a) * 1.2, z], 0, () => b.lathe([[0.04, 0], [0.03, 0.03], [0, 0.035]], 7, { color: 0x8a6428, kind: 'metal', ghost: true, fine: true }), z > 0 ? Math.PI / 2 : -Math.PI / 2); }
    // The round mouth with its grid, on the side one comes from.
    b.at([0, 1.72, 0.52], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.52, -0.06], [0.62, 0], [0.64, 0.1], [0.56, 0.14], [0.5, 0.06]], 26, green), Math.PI / 2); for (let k = -3; k <= 3; k++) { const h = Math.sqrt(0.5 ** 2 - (k * 0.13) ** 2); b.tube([[k * 0.13, -h, 0.08], [k * 0.13, h, 0.08]], 0.016, 5, { ...IRON, ghost: true }); } });
    b.at([0, 2.62, 0.53], 0, () => { b.slab([[-0.66, 0], [0.66, 0], [0.62, 0.26], [-0.62, 0.26]], 0.03, { color: 0xa8392c, kind: 'metal', wear: 0.2, ghost: true }); b.at([0, 0.055, 0.032], 0, () => write(b, 'LA SOUFFLANTE', 0.105, 0xf6ead0, 0.15)); });
  });
  // Its duct: under the ceiling, out of the way, then down and up again under the trap, where it opens like a horn.
  const duct: Look = { color: 0xb07c34, kind: 'metal', wear: 0.25 }, dx = -1.35, high = y + 3.0, line: P3[] = [[bx + 1.45, y + 0.72, bz], [dx, y + 0.72, bz], [dx, high, bz], [dx, high, -2.1], [dx, y + 0.62, -2.1], [TRAP.x, y + 0.4, -0.9]];
  b.tube(bent(line, 0.62), 0.36, 16, duct);
  for (const p of [[dx, y + 1.9, bz, 0], [dx, high, -5.2, 1], [dx, high, -3.6, 1], [dx, y + 1.8, -2.1, 0]] as const) b.at([p[0], p[1], p[2]], 0, () => b.lathe([[0.35, -0.07], [0.43, -0.06], [0.43, 0.06], [0.35, 0.07]], 18, { color: 0x8a6428, kind: 'metal', wear: 0.2, ghost: true }), p[3] ? Math.PI / 2 : 0);
  mould(b, carve(0.03, fuse(0.12, cylinder(1.12, 0.5, 0.08).at(TRAP.x, y, TRAP.z), box(0.95, 0.75, 1.5, 0.12).at(TRAP.x, y, -1.0)), cylinder(0.92, 1).at(TRAP.x, y + 0.36, TRAP.z)), duct, 0.07);
  for (let k = -5; k <= 5; k++) { const h = Math.sqrt(0.92 ** 2 - (k * 0.16) ** 2); b.tube([[TRAP.x + k * 0.16, y + 0.42, TRAP.z - h], [TRAP.x + k * 0.16, y + 0.42, TRAP.z + h]], 0.022, 6, { ...IRON, ghost: true }); }
  b.at([TRAP.x, y + 0.42, TRAP.z], 0, () => b.stopPlate(1.8, 1.8), -Math.PI / 2);
  // The lever of a signal box, on its iron foot.
  b.at(LEVER, 0, () => { b.box(0.56, 0.14, 0.72, { color: 0x2f6f5c, kind: 'metal', wear: 0.25, bevel: 0.04 }); for (const s of [-1, 1]) b.at([s * 0.13, 0.12, 0], 0, () => b.slab([[-0.3, 0], [0.3, 0], [0.22, 0.34], [-0.22, 0.34]], 0.03, { ...IRON, ghost: true })); });
  // The sprout: it found a letter full of earth, then the light.
  b.at([WELL.x, y, WELL.z], 0, () => { mould(b, fuse(0.12, ellipsoid(0.62, 0.3, 0.5), ellipsoid(0.36, 0.36, 0.34).at(0.05, 0.02, 0)).uneven(0.03, 0.25, 6, 2), { color: 0x6b4630, kind: 'sand', wear: 0 }, 0.05); });
  // Barrels of ink, crates, a bench of spare tubes, the pipes along the wall.
  for (const [x, z, h, k] of [[5.45, -3.9, 0.85, 0], [5.5, -3.0, 0.8, 1], [-5.3, 1.2, 0.9, 2], [-5.4, 0.3, 0.8, 1], [-4.8, -0.2, 0.7, 0], [5.3, 1.6, 0.9, 1]] as const) b.at([x, y, z], k * 1.7, () => mailbag(b, h, k));
  for (const [x, z, h] of [[5.2, 4.2, 0], [4.3, 4.3, 0], [5.1, 4.25, 0.45]] as const) b.at([x, y + h, z], h, () => b.stamp('post cellar crate', (s) => crate(s, 0.76, 0.56, 0.44)));
  pipe(b, [[-5.8, y + 2.7, -9.2], [-5.8, y + 2.7, 4.7], [-1.5, y + 2.7, 4.7]], 0.1, 0x2f55a4);
  tubeway(b, [[bx - 0.4, y + 3.0, bz], [bx - 0.4, y + 3.9, bz], [bx - 0.4, y + 3.9, -9.2], [1.0, y + 3.9, -9.2], [1.0, CEIL, -9.2]]); tubeway(b, [[bx + 0.1, y + 3.0, bz], [bx + 0.1, y + 3.7, bz], [bx + 0.1, y + 3.7, -4.4], [-5.6, y + 3.7, -4.4], [-5.6, y + 3.7, 4.6]]);
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.at([LIFT.x + px * 0.98, y, LIFT.z + pz * 0.98], 0, () => b.box(0.11, 4.4, 0.11, { ...IRON, bevel: 0.015, ghost: true }));
  for (const [x, z, k] of [[-1.6, 0.5, 0], [3.9, -0.4, 1], [-0.4, -7.6, 2], [4.3, -4.7, 1], [-4.6, -4.9, 0]] as const) b.at([x, CEIL, z], 0, () => { shade(b, 0.9, 0.28, [0xa8392c, 0x2f6f68, 0xa8392c][k], 0.95); b.lamp([0, -1.15, 0], 8, 1.25); });
}
export { flags, rubble, sack, tuft, LANTERN, SLUICE, CRANK, type P2 };
