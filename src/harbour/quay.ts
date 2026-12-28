import { archway, buttress } from '../architecture/clay/masonry';
import { drop as dropFlat, less, cylinder, prism, type Flat } from '../architecture/clay/sdf';
import { thrown, type Builder, type Look, type P3 } from '../architecture/mesh';
import { rack } from './cargo';
import { agave, SNOW, balk, bar, barrel, boat, bollard, box, bulbs, capsule, carve, chain, coil, cone, curtain, drift, ellipsoid, fuse, H, IRON, jar, lathe, lerp, mixed, mud, netting, noise, outline, p3, pulley, rect, rock, rope, shipLamp, small, TAU, tin, tinted, v3 } from './kit';
import { basket, crate, door, heap, jug, main, plaque, pot, sack, sash, shutters, sill } from './more';

const WOOD: Look = { color: 0x83512f, kind: 'wood', wear: 0.26 }, straw = 0xe6cf8f;

// --- The winch ----------------------------------------------------------------------------------------------------

/** The machine alone. Frame: the axle of the drum along x, its wheel at -x, the one who turns it at -z. y = 0: the quay. */
export function winch(b: Builder): void {
  // Two steps of worn stone.
  for (const [w, d, y, h, z] of [[5.2, 4.2, 0, 0.26, -0.15], [2.9, 1.8, 0.26, 0.34, 0.05]]) { const n = Math.round(w / 1.1), m = Math.round(d / 0.9); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.at([-w / 2 + ((i + 0.5) * w) / n - 0.15, y - 0.12, z - d / 2 + ((j + 0.5) * d) / m], b.between(-0.012, 0.012), () => small(b, box(w / n - 0.02, h + 0.12 + b.between(-0.015, 0.015), d / m - 0.02, 0.05).uneven(0.012, 0.4, i * 7 + j), { color: tinted(b, 0xc39a7c, 0.08), kind: 'stone', wear: 0.15 }, 0.06)); }
  const teal: Look = { color: 0x4f7a74, kind: 'metal', wear: 0.36 }, Y = 1.55;
  // Cheeks of cast iron, open, with their ribs.
  for (const x of [-0.72, 1.18]) b.at([x, 0.6, 0], Math.PI / 2, () => small(b, carve(0.03, fuse(0.07, box(1.7, 0.14, 0.3, 0.04), box(0.95, 0.5, 0.16, 0.05).at(0, 0.1, 0), cylinder(0.3, 0.26, 0.04).at(0, 0.95, -0.13, 0, Math.PI / 2), capsule([-0.7, 0.1, 0], [-0.12, 1, 0], 0.1), capsule([0.7, 0.1, 0], [0.12, 1, 0], 0.1)), cylinder(0.14, 1, 0).at(0, 0.42, -0.5, 0, Math.PI / 2)), teal, 0.045));
  b.at([-1.45, Y, 0], Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.lathe([[0, -0.1], [0.075, -0.1], [0.075, 3], [0, 3]], 12, { color: H.brass, kind: 'metal', wear: 0.2, ghost: true }), Math.PI / 2));
  // The drum: 1.2 m, forty turns of rope laid by hand.
  b.at([-0.42, Y, 0], Math.PI / 2, () => {
    for (const z of [0, 1.22]) b.at([0, 0, z], 0, () => b.lathe([[0, 0], [0.62, 0], [0.66, 0.03], [0.66, 0.1], [0.62, 0.13], [0, 0.13]], 26, teal), Math.PI / 2);
    const turns = b.far ? 9 : 17; for (let k = 0; k < turns; k++) b.at([0, 0, 0.14 + ((k + 0.5) / turns) * 1.06], 0, () => { const r = 0.47 + 0.02 * Math.sin(k * 5), t = 0.53 / turns; b.lathe([[r - 0.03, -t], [r + t * 0.72, -t * 0.7], [r + t, 0], [r + t * 0.72, t * 0.7], [r - 0.03, t]], b.far ? 14 : 24, { color: tinted(b, 0xb68e5a, 0.1), kind: 'straw', ghost: true }); }, Math.PI / 2);
  });
  // The gear that takes, the wheel with its crank, yellow where the hand goes.
  b.at([-0.98, Y, 0], Math.PI / 2, () => {
    const parts = [lathe(rect(0.13, 0.15, 0.7, 0, 0.03)), lathe(rect(0.34, 0.24, 0, 0, 0.03))]; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; parts.push(capsule([0, 0, 0], [Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7], 0.055)); }
    b.at([0, 0, 0], 0, () => { small(b, fuse(0.03, ...parts), { color: H.hand, kind: 'metal', wear: 0.18 }, 0.032); if (!b.far) for (let k = 0; k < 34; k++) { const a = (k / 34) * TAU; b.at([Math.cos(a) * 0.79, -0.05, Math.sin(a) * 0.79], -a, () => b.box(0.07, 0.1, 0.07, { color: 0xcf9a1e, kind: 'metal', wear: 0.3, ghost: true, bevel: 0.01, fine: true })); } }, Math.PI / 2);
  });
  b.at([-1.38, Y, 0], 0, () => { small(b, fuse(0.03, capsule([0, 0, 0], [0, -0.72, -0.16], 0.055), box(0.12, 0.2, 0.2, 0.03).at(0, -0.1, 0)), { color: H.hand, kind: 'metal', wear: 0.12 }, 0.03); b.at([-0.36, -0.72, -0.16], Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.lathe([[0, 0], [0.05, 0.01], [0.058, 0.16], [0.045, 0.34], [0, 0.36]], 10, { color: 0x8a5a38, kind: 'wood', wear: 0.3 }), Math.PI / 2)); });
  // The pawl, a lamp for the weigher, the jar where he stands with one foot in the water.
  small(b, fuse(0.03, capsule([1.42, 0.9, 0.3], [1.42, 1.9, 0.5], 0.05), capsule([1.42, 1.9, 0.5], [1.42, 2.05, 0.52], 0.07)), { color: H.hand, kind: 'metal', wear: 0.1 }, 0.035);
}
/** Behind the office, on the lane of the market: the wall nobody had looked at became the most useful of the quay. */
function backWall(b: Builder): void {
  b.at([-4.9, 0, -7.62], Math.PI, () => {
    // A lean-to of hull plates over the scales of the salt; its two posts are oars of a lifeboat.
    b.sheet((u, v) => [-2.35 + u * 3.3, 2.95 - v * 0.62 - 0.03 * Math.abs(Math.sin(u * 21)), -0.1 + v * 1.55], b.far ? 8 : 26, 2, 0.03, { color: 0x7c3a34, kind: 'metal', wear: 0.3, ghost: true }, undefined, (u) => (u < 0.36 ? 0x7c3a34 : u < 0.68 ? 0x5f8f88 : 0xcbb79c));
    for (const x of [-2.15, 0.8]) balk(b, [x, 0, 1.3], [x + 0.03, 2.42, 1.32], 0.12, 0.12, WOOD); balk(b, [-2.35, 2.5, 1.32], [0.95, 2.5, 1.32], 0.1, 0.12, WOOD);
    b.at([-0.75, 0, 0.5], 0, () => { b.at([0, 0.78, 0], 0, () => b.box(2.4, 0.08, 0.7, { ...WOOD, color: 0x95663f, bevel: 0.015 })); for (const x of [-1.05, 1.05]) for (const z of [-0.25, 0.25]) b.at([x, 0, z], 0, () => b.box(0.1, 0.78, 0.1, { ...WOOD, bevel: 0.01 })); for (const [x, c] of [[-0.85, 0xf4eeee], [-0.35, 0xe3c0b8]] as const) b.at([x, 0.86, 0], 0, () => cone(b, 0.22, 0.3, c)); b.at([0.45, 0.86, 0], 0.2, () => { small(b, fuse(0.02, box(0.4, 0.08, 0.26, 0.03), box(0.07, 0.5, 0.07, 0.02)), { color: H.brass, kind: 'metal', wear: 0.1 }, 0.03); b.tube([[-0.38, 0.5, 0], [0.38, 0.52, 0]], 0.018, 5, { color: H.brass, kind: 'metal', ghost: true }); for (const s of [-1, 1]) { rope(b, [s * 0.37, 0.5, 0], [s * 0.37, 0.24, 0], 0, 0.006); b.at([s * 0.37, 0.2, 0], 0, () => b.lathe([[0, 0], [0.13, 0.02], [0.15, 0.05], [0, 0.015]], 12, { color: H.brass, kind: 'metal', ghost: true })); } }); b.at([-0.6, 0, 0.05], 0.2, () => sack(b, 0.5)); b.at([0.4, 0, 0], 1.2, () => sack(b, 0.56)); });
    b.at([-0.7, 2.4, 0.75], 0, () => shipLamp(b, 1.1, 0.7, 6));
    // The window of the one who counts, its light on the lane; the net and the oars of the last crew above.
    b.at([1.75, 1.05, 0.02], 0, () => { b.at([0, 0, -0.05], 0, () => sash(b, 0.74, 0.92, { lit: 1, frame: 0x6b4128 })); shutters(b, 0.74, 0.92, 0x4f7a74, [0.7, 0.85]); sill(b, 0.8, 0.26, { color: 0xa8694c, kind: 'terracotta' }); b.at([-0.18, 0.02, 0.05], 0, () => pot(b, 0.12, 0.18, H.jar, 'agave')); b.lamp([0, 0.4, 0.8], 4.5, 0.6); });
    curtain(b, [-2.3, 5.9, -0.02], [2.2, 5.6, -0.02], 1.9, { sag: 0.35, mesh: 0.2 });
    for (const s of [0, 1]) b.at([0, 0, 0.12 + s * 0.06], 0, () => { b.tube([[-1.7, 3.35 + s * 0.25, 0], [1.9, 3.75 - s * 0.35, 0]], 0.035, 6, { color: 0xb98a58, kind: 'wood', wear: 0.2, ghost: true }); b.at([s ? 1.9 : -1.7, s ? 3.4 : 3.35, 0], 0, () => small(b, box(0.7, 0.2, 0.05, 0.02).at(s ? 0.25 : -0.25, -0.1, 0), { color: 0xc8452f, kind: 'wood', wear: 0.2, ghost: true }, 0.03)); });
    b.at([2.05, 0, 0.45], 0, () => barrel(b, 0.8, 0.32, 0x2f55a4)); b.at([1.3, 0, 0.5], 0.2, () => jar(b, 0.66, 0xb8744a, 'wood'));
  });
}
/** Boards laid on the salt of the lane, two mats, a bench: between the two rows one no longer walks on the ground. Frame of the far row. */
function boardwalk(b: Builder, W: number): void {
  for (let x = -W / 2 - 0.4; x < W / 2 + 0.6; x += 0.235) { if (b.random() < 0.07) continue; const long = b.between(1.75, 2.15); b.at([x, 0.02 + b.between(0, 0.012), 1.95 + b.between(-0.09, 0.09)], b.between(-0.035, 0.035), () => b.box(0.21, 0.055, long, { color: tinted(b, b.random() < 0.2 ? 0x9a8068 : 0x8d623f, 0.14), kind: 'wood', wear: 0.4, bevel: 0.01, ghost: true })); }
  for (const [x, l, c] of [[-W * 0.28, 2.3, 0x9a3428], [W * 0.2, 1.9, 0x3f5a78]] as const) b.sheet((u, v) => [x + (u - 0.5) * l, 0.092 + 0.012 * Math.sin(u * 9 + v * 4), 1.95 + (v - 0.5) * 1.25], 14, 6, 0.012, { color: c, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (u, v) => { const e = Math.min(u, 1 - u) * l, k = Math.floor(e / 0.14); return e < 0.09 ? 0xe2cfa6 : k % 4 === 1 ? 0xe0a83c : Math.abs(v - 0.5) < 0.07 ? 0xe2cfa6 : c; });
  b.at([W * 0.42, 0, 1.15], 0, () => { b.at([0, 0.4, 0], 0, () => b.box(1.5, 0.07, 0.36, { ...WOOD, bevel: 0.015 })); for (const s of [-0.6, 0.6]) b.at([s, 0, 0], 0, () => b.box(0.1, 0.4, 0.3, { ...WOOD, bevel: 0.015 })); });
}
/** What Pete has come for, on the bed of his truck. Frame of the truck: x to its left, z toward its nose, y from the ground. */
export function freight(b: Builder): void {
  const f = 0.83, wood = 0x9a6a3c;
  for (const [x, z, w, d, h] of [[-0.42, -1.76, 0.8, 0.92, 0.6], [0.42, -1.72, 0.76, 0.98, 0.62]]) b.at([x, f, z], b.between(-0.02, 0.02), () => { crate(b, w, d, h, () => b.at([0, h * 0.5, 0], 0, () => b.box(w - 0.06, h * 0.42, d - 0.06, { color: 0x6d4a2c, kind: 'wood', bevel: 0.01 })), wood); b.at([0, h, 0], 0, () => b.box(w + 0.03, 0.035, d + 0.03, { color: tinted(b, 0x8a5e38, 0.08), kind: 'wood', wear: 0.3, bevel: 0.01 })); });
  b.at([-0.2, f + 0.65, -1.62], 0.04, () => { crate(b, 1.12, 0.86, 0.36, () => {}, 0xa87542); b.at([0, 0.36, 0], 0, () => b.box(1.15, 0.03, 0.9, { color: 0x94683e, kind: 'wood', wear: 0.3, bevel: 0.01 })); });
  b.at([0.62, f + 0.66, -1.86], -0.1, () => small(b, box(0.44, 0.34, 0.6, 0.1).at(0, 0.17, 0).uneven(0.02, 0.3, 4), { color: 0xb98a58, kind: 'cloth', wear: 0.1 }, 0.045));
  // Canvas of the harbour, rolled; sacks of salt by the cab.
  b.at([-0.2, f + 1.16, -1.62], 0.03, () => b.at([0, 0, 0], 0, () => { small(b, fuse(0.05, capsule([-0.42, 0.02, 0.17], [0.44, 0.02, 0.15], 0.17), capsule([-0.4, 0, -0.18], [0.42, 0.01, -0.17], 0.16)).uneven(0.018, 0.25, 7), { color: 0x7f8a62, kind: 'cloth', wear: 0.15 }, 0.045); }));
  for (const [x, z] of [[-0.45, -0.84], [0.5, -0.86]]) b.at([x, f + (x > 0 ? 0.72 : 0.42), z], x, () => small(b, ellipsoid(0.34, 0.2, 0.26).at(0, 0.12, 0).uneven(0.03, 0.2, 3), { color: 0xc9b48e, kind: 'cloth', wear: 0.1 }, 0.045));
  // Two ropes over all of it, hitched to the rail.
  for (const z of [-1.36, -1.92]) { const over: P3[] = [[-0.98, 1.3, z], [-0.86, 1.44, z], [-0.76, 1.85, z], [-0.62, 2.12, z], [-0.2, 2.2, z], [0.24, 2.12, z], [0.4, 1.88, z], [0.84, 1.8, z], [0.9, 1.46, z], [0.98, 1.3, z]]; b.tube(over, 0.02, 6, { color: 0xc9a56c, kind: 'straw', ghost: true }); for (const s of [-1, 1]) b.tube([[s * 0.99, 1.32, z], [s * 1.03, 1.12, z + 0.03], [s * 1.0, 0.98, z]], 0.017, 5, { color: 0xc9a56c, kind: 'straw', ghost: true }); }
}
export const HOIST: P3 = [2.45, 3.9, 0.35];
/** Where the rope comes onto the drum, in the frame of the office. */
const DRUM: P3 = [0.5, 2.02, 0.5];
function gallows(b: Builder): void {
  const top = 7, [hx, hy, hz] = HOIST;
  // Two posts behind, one beam that goes out over the street, its braces; a third post hides behind the wall.
  balk(b, [-1.9, -0.1, -1.35], [-1.8, top + 0.5, -1.3], 0.44, 0.44, WOOD, 2.1); balk(b, [-3.6, -0.1, -2.6], [-3.3, top - 0.1, -2.4], 0.4, 0.4, WOOD, 2.1);
  balk(b, [-4.4, top - 0.12, -2.95], [hx + 0.75, top + 0.62, hz + 0.18], 0.44, 0.5, WOOD);
  balk(b, [-1.8, top - 2.1, -1.32], [0.5, top + 0.2, -0.42], 0.3, 0.32, WOOD); balk(b, [-3.35, top - 1.9, -2.42], [-4.1, top - 0.2, -2.8], 0.24, 0.26, WOOD);
  for (const [x, y, z] of [[-1.83, top + 0.05, -1.05], [0.6, top + 0.22, -0.2], [hx + 0.55, top + 0.42, hz + 0.34]] as P3[]) b.at([x, y, z], 0.36, () => { small(b, box(0.5, 0.62, 0.05, 0.02).at(0, -0.31, 0), IRON, 0.04); for (const dx of [-0.16, 0.16]) for (const dy of [-0.2, 0.2]) b.at([dx, dy, 0.02], 0, () => b.lathe([[0.045, 0], [0.035, 0.04], [0, 0.05]], 6, { ...IRON, ghost: true, fine: true }), Math.PI / 2); });
  // Shackle, links, the block, the net and its three jars.
  b.at([hx, top + 0.1, hz], 0, () => { chain(b, [0, 0.15, 0], [0, -0.62, 0], 0.16); b.at([0, -0.62, 0], 0.5, () => pulley(b, 0.3)); });
  const drum: P3 = DRUM, sheave: P3 = [hx - 0.24, top - 0.95, hz];
  rope(b, sheave, drum, 0.04, 0.03, 0xc9a56c); rope(b, [hx + 0.24, top - 0.95, hz], [hx + 0.02, hy + 1.42, hz], 0, 0.03, 0xc9a56c); rope(b, [-4.4, top + 0.3, -2.9], [hx, top + 0.85, hz + 0.1], 0.3, 0.026, 0xb3925f);
  b.at([-1.52, 3.3, -1.15], 0.4, () => { bar(b, [0, 0.12, -0.15], [0, 0.12, 0.42], 0.06, IRON); b.at([0, 0.1, 0.4], 0, () => shipLamp(b, 1.4, 0.8, 7)); });
  b.at([hx, hy, hz], 0.3, () => { netting(b, 0.62, 1.42); load(b); });
}
/** Three great jars and what keeps them from knocking. */
export function load(b: Builder): void { for (const [x, z, h, c] of [[-0.2, 0.12, 0.92, 0x3f56a6], [0.24, 0.16, 0.84, 0x4668ae], [0.03, -0.26, 0.9, 0x35478f]] as const) b.at([x, -0.44, z], x, () => jar(b, h, c, 'cloth')); b.at([0, -0.56, 0], 0, () => b.lathe([[0, -0.02], [0.3, 0.02], [0.46, 0.16], [0.4, 0.2], [0, 0.14]], 14, { color: 0xa8824e, kind: 'straw', ghost: true })); }

/** The wall behind the winch, that of the salt office: the sign of the water, the main that comes from the ship. Frame of the winch. */
export function office(b: Builder): void {
  gallows(b); backWall(b);
  mud(b, { bodies: [{ w: 5.2, h: 7.3, d: 5, at: [-4.9, 0, -5.1], round: 0.42, batter: 0.3, parapet: [0.62, 0.42], worn: 1 }], holes: [{ flat: archway(1.1, 2.1, 0, 0, 0.45), deep: 0.4, flare: 0.12, at: [-2.3, 0.02, -5.3], yaw: Math.PI / 2, frame: [0.16, 0.06] }, { flat: rect(0.7, 0.85, 0, 0.42, 0.07), deep: 0.3, flare: 0.3, at: [-2.3, 3.7, -4.6], yaw: Math.PI / 2 }, { flat: rect(0.62, 0.8, 0, 0.4, 0.06), deep: 0.3, flare: 0.3, at: [-4.9, 3.75, -2.6] }], more: [buttress(0.9, 3.6, 1).at(-3.1, 0, -2.6)], look: { color: 0xd8c66a, kind: 'plaster', wear: 0.12 }, foot: { h: 0.75, look: { color: 0xb98a78, kind: 'plaster', wear: 0.3 } }, reveal: { color: 0xd9a668 }, chips: 5, scars: [{ at: [-6.3, 1.2, -2.6], size: 1.2 }, { at: [-2.4, 5.6, -3.4], size: 0.8 }], cell: 0.095 });
  b.at([-2.66, 0.02, -5.3], Math.PI / 2, () => door(b, 1.04, 2.06, 0x5f7f86, { arch: 0.43 })); b.at([-2.56, 3.7, -4.6], Math.PI / 2, () => sash(b, 0.68, 0.83, { lit: 1, frame: 0x7a4c30 })); b.at([-2.28, 3.66, -4.6], Math.PI / 2, () => { sill(b, 0.72, 0.34, { color: 0xa8694c, kind: 'terracotta' }); b.at([0.15, 0.02, 0.02], 0, () => pot(b, 0.13, 0.2, H.jar, 'agave')); });
  b.at([-4.9, 3.75, -2.86], 0, () => sash(b, 0.6, 0.78, { lit: 0.9, frame: 0x7a4c30 })); b.at([-4.9, 3.75, -2.58], 0, () => shutters(b, 0.6, 0.8, 0x7fa9b5, [0.25, 0.5]));
  // The sign: a drop, and the arches that carry it. Cut from a sheet of hull, its water line still on it.
  bar(b, [-7.1, 6.25, -3.1], [-7.1, 6.25, -2.15], 0.09, IRON);
  b.at([-7.2, 6.25, -2.2], Math.PI / 2, () => {
    bar(b, [0, 0, -0.2], [0, 0, 1.5], 0.09, IRON); b.tube([[0, -0.7, 0], [0, -0.3, 0.55], [0, -0.05, 1]], 0.04, 6, { ...IRON, ghost: true }); small(b, box(0.14, 1.05, 0.07, 0.03).at(0, -0.72, 0.02), IRON, 0.035);
    const drops = fuse(0, dropShape(0.3, 0.62).at(0, 0.06, 0)), arches = arcs(1, 0.4);
    for (const z of [0.32, 1.18]) chain(b, [0, 0, z], [0, -0.26, z], 0.045);
    b.at([0, -0.98, 0.75], Math.PI / 2, () => { small(b, box(1.24, 1.42, 0.06, 0.03).at(0, -0.71, 0), (x, y) => ({ color: mixed(y < -0.42 + 0.03 * noise(x * 5, 0, 1) ? 0x7a4436 : 0x3d5478, 0x9a5a3a, Math.max(0, noise(x * 3, y * 3, 4)) * 0.4), kind: 'metal', wear: 0.02 }), 0.035); for (const s of [1, -1]) b.at([0, 0, 0], s > 0 ? 0 : Math.PI, () => { small(b, drops.at(0, 0, 0.03), { color: 0xf0c468, kind: 'plain', wear: 0, ghost: true }, 0.014); small(b, arches.at(0, -0.42, 0.03), { color: 0xf0c468, kind: 'plain', wear: 0, ghost: true }, 0.014); }); });
  });
  main(b, [[-8.6, -0.6, -1.75], [-8.6, 3.15, -1.75], [-1.05, 3.15, -1.75], [-1.05, 0.2, -1.75], [-1.05, -0.6, -1.75]], 0.42, { every: 2.4 });
  for (const x of [-6.4, -3.7]) b.at([x, 0, -1.75], 0, () => { small(b, box(0.5, 2.72, 0.6, 0.08).uneven(0.02, 0.5, 3), { color: H.stone, kind: 'stone', wear: 0.2 }, 0.08); });
  b.at([-2.2, 2.7, -3.9], Math.PI / 2, () => { bar(b, [0, 0.12, -0.2], [0, 0.12, 0.4], 0.05, IRON); b.at([0, 0.08, 0.38], 0, () => shipLamp(b, 1.2, 0.8, 6)); });
  b.at([-6.4, 6.72, -4.4], 0.2, () => pot(b, 0.36, 0.55, 0xb8694a, 'agave')); b.at([-4, 6.7, -3.2], 0.2, () => pot(b, 0.28, 0.4, 0x9a5a3a, 'agave'));
  // The first seller has no stall: two crates, at the corner everybody turns.
  b.at([3.5, 0, -1.9], -0.12, () => { crate(b, 1.25, 0.75, 0.42); b.at([0, 0.44, 0], 0.05, () => crate(b, 1.15, 0.66, 0.36)); b.at([0, 0.82, 0], 0, () => b.box(1.35, 0.05, 0.8, { color: 0x8a5e3e, kind: 'wood', wear: 0.35, bevel: 0.01 })); for (const [x, z, h, c] of [[-0.45, 0.1, 0.34, 0xe6dccb], [-0.2, -0.12, 0.28, 0x7fa9b5], [0.06, 0.12, 0.36, 0xe6dccb], [0.36, 0, 0.3, H.jar]] as const) b.at([x, 0.87, z], x, () => jar(b, h, c)); });
  b.at([2.35, 0, -1.7], 0.3, () => barrel(b, 0.95, 0.36)); b.at([4.6, 0, -2.0], 0.5, () => barrel(b, 0.7, 0.28));
  for (const [x, z, h] of [[-0.5, -3.9, 0.8], [0.1, -3.7, 0.62], [-2.9, -1, 0.6]]) b.at([x, 0, z], b.random(), () => jar(b, h, b.pick([H.jar, 0x4668ae])));
}
const dropShape = (r: number, h: number) => prismOf(dropFlat([0, -h / 2], r * 0.62, [0, h / 2], 0.02));
const prismOf = (f: Flat) => prism(f, 0, 0.045, 0.012);
/** Three arches under a beam. */
const arcs = (w: number, h: number) => { const parts: Flat[] = []; let own: Flat = rect(w, h, 0, -h * 0.42, 0.01); for (const x of [-1, 0, 1]) parts.push(archway(w * 0.2, h * 0.62, x * w * 0.31, -h * 1.0)); for (const p of parts) own = less(own, p); return prismOf(own); };


// --- The market -------------------------------------------------------------------------------------------------

export const STALL = 3.5;
type Goods = 'salt' | 'roots' | 'jars' | 'bread' | 'rope' | 'lamps';
/** One stall: x along the street, its front at z = 0, open toward +z. Each trade has its own height, its own outline, its own things over the head. */
function stall(b: Builder, goods: Goods): void {
  const w = STALL - 0.5, top = { salt: 0.6, roots: 0.42, jars: 0.86, bread: 0.68, rope: 0.3, lamps: 1.0 }[goods], hung = (x: number, y: number, z: number, draw: () => void) => { rope(b, [x, 2.95, z], [x, y, z], 0, 0.009); b.at([x, y, z], 0, draw); };
  b.at([0, 0, 0], 0, () => {
    if (goods === 'salt' || goods === 'roots') for (const x of [-w / 2 + 0.45, 0, w / 2 - 0.45]) b.at([x, 0, -0.75], b.between(-0.06, 0.06), () => crate(b, 0.86, 0.7, top - 0.02));
    else if (goods === 'jars') for (const x of [-w / 2 + 0.35, 0, w / 2 - 0.35]) b.at([x, 0, -0.72], b.random(), () => barrel(b, top - 0.02, 0.31));
    else for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) for (const s of [-1, 1]) balk(b, [x, 0, -0.75 + s * 0.36], [x, top - 0.02, -0.75 - s * 0.2], 0.09, 0.09, WOOD);
    if (goods !== 'rope' && goods !== 'roots') { const hue = { salt: 0x5f7f86, jars: 0xd9c9a8, bread: 0xb9a27c, lamps: 0x6a3a30 }[goods], from = b.between(-w / 2, -0.6), wide = b.between(1.4, 2.1); b.sheet((u, v) => [from + u * wide, v < 0.4 ? top + 0.06 : top + 0.06 - (v - 0.4) * 0.7 - 0.03 * Math.sin(u * 15), v < 0.4 ? -1.02 + v * 1.6 : -0.37 + 0.03 * Math.sin(u * 11) * v], 12, 5, 0.012, { color: hue, kind: 'cloth', wear: 0.15, ghost: true }); }
    for (let k = 0; k < 4; k++) b.at([0, top, -1.06 + k * 0.215], b.between(-0.004, 0.004), () => b.box(w + b.between(-0.1, 0.06), 0.05, 0.2, { ...WOOD, color: tinted(b, 0x95663f, 0.1), bevel: 0.01 }));
  });
  const y = top + 0.05, lay = (each: number, draw: (x: number, z: number, k: number) => void) => { for (let x = -w / 2 + each * 0.6, k = 0; x < w / 2 - each * 0.3; x += each * b.between(0.9, 1.15), k++) draw(x, b.between(-0.85, -0.6), k); };
  const glass = (h: number, r: number, fill: number, full = 0.8) => { b.lathe([[r * 0.9, 0], [r, h * 0.06], [r, h * full]], 12, { color: fill, kind: 'sand', ghost: true }); b.lathe([[r * 0.95, 0], [r * 1.06, h * 0.05], [r * 1.06, h * 0.78], [r * 0.7, h * 0.9], [r * 0.74, h * 0.96]], 12, { color: 0xcfe0dc, kind: 'glass', glow: 0.06, ghost: true }); b.at([0, h * 0.94, 0], 0, () => b.lathe([[r * 0.8, 0], [r * 0.8, h * 0.08], [0, h * 0.1]], 10, { ...WOOD, ghost: true })); };
  if (goods === 'salt') { // by its age: white of this year, grey, rose, the red of the time there were waves
    lay(0.33, (x, z, k) => b.at([x, y, z + (k % 2 ? 0.16 : -0.16)], 0, () => glass(0.24 + 0.05 * ((k * 3) % 4), 0.1, [0xf6f0ea, 0xe9dcd8, 0xe3c0b8, 0xd19a8c, 0xb8705e, 0x9a5244, 0xf0e6dc, 0xd7a79c][k % 8]))); b.at([w / 2 - 0.25, y, -0.45], 0, () => { b.lathe([[0, 0], [0.24, 0], [0.28, 0.05], [0.26, 0.06], [0, 0.03]], 12, { color: 0x9a7048, kind: 'wood', ghost: true }); cone(b, 0.21, 0.28, 0xf4eeee); });
    for (const x of [-0.9, 0.5]) hung(x, 1.75, -0.5, () => { b.at([0, -0.42, 0], 0, () => sack(b, 0.42, 0xcbb187)); }); hung(1.15, 2.0, -0.35, () => { b.tube([[-0.3, 0, 0], [0.3, 0.04, 0]], 0.016, 5, { color: H.brass, kind: 'metal', ghost: true }); for (const s of [-1, 1]) { rope(b, [s * 0.29, 0.02, 0], [s * 0.29, -0.32, 0], 0, 0.006); b.at([s * 0.29, -0.36, 0], 0, () => b.lathe([[0, 0], [0.11, 0.02], [0.13, 0.05], [0.1, 0.03], [0, 0.01]], 12, { color: H.brass, kind: 'metal', ghost: true })); } });
  }
  if (goods === 'roots') { lay(0.74, (x, z) => b.at([x, y, z], 0, () => crate(b, 0.62, 0.5, 0.2, () => heap(b, 0.5, 0.38, 0.075, [0xc8452f, 0xd9702f, 0xb03a3a], true)))); for (let k = 0; k < 6; k++) hung(-1.2 + k * 0.46, 2.35 - 0.1 * (k % 3), -0.3, () => { for (let n = 0; n < 7; n++) b.at([0.02 * Math.sin(n * 2), -0.09 * n - 0.05, 0.02 * Math.cos(n * 2)], n, () => b.lathe([[0, -0.05], [0.032, -0.038], [0.048, 0], [0.032, 0.038], [0, 0.05]], 9, { color: tinted(b, [0xb5442f, 0xc98a2f, 0x8a3a4a][k % 3], 0.1), kind: 'plain', ghost: true })); }); }
  if (goods === 'jars') { // water, by the cup
    b.at([-0.75, y, -0.72], 0, () => jar(b, 0.82, H.jar, 'wood')); b.at([-0.75, y + 0.2, -0.42], 0, () => { b.tube([[0, 0, -0.05], [0, 0, 0.1], [0, -0.06, 0.12]], 0.022, 6, { color: H.brass, kind: 'metal', ghost: true }); b.at([0, 0.04, 0.04], 0, () => b.box(0.12, 0.02, 0.03, { color: H.hand, kind: 'metal', ghost: true })); }); for (let k = 0; k < 9; k++) b.at([-0.2 + (k % 5) * 0.2, y, -0.5 - 0.22 * Math.floor(k / 5)], k, () => b.lathe([[0.045, 0], [0.055, 0.1], [0.048, 0.1], [0.04, 0.02], [0, 0.015]], 16, { color: tinted(b, [0xb8744a, 0x7fa9b5, 0xe6dccb][k % 3], 0.05), kind: 'terracotta', ghost: true })); b.at([1.05, y, -0.75], 0.4, () => jug(b, 0.42, 0xb8744a));
    for (let k = 0; k < 7; k++) hung(-1.2 + k * 0.38, 2.12 - 0.07 * (k % 2), -0.32, () => b.at([0, -0.12, 0], 0, () => b.lathe([[0.045, 0], [0.055, 0.1], [0.048, 0.1], [0, 0.09]], 14, { color: [0xb8744a, H.jar, 0xe6dccb][k % 3], kind: 'terracotta', ghost: true })));
  }
  if (goods === 'bread') { lay(0.6, (x, z) => b.at([x, y, z], 0, () => basket(b, 0.24, 0.16, () => heap(b, 0.34, 0.34, 0.085, [0xc98a4a, 0xb8743a, 0xdca65e], false)))); for (const [x, z] of [[-0.8, -0.4], [0.1, -0.3], [0.95, -0.45]]) hung(x, 2.0, z, () => b.at([0, -0.25, 0], 0, () => basket(b, 0.2, 0.2))); }
  if (goods === 'rope') { for (const [x, z, r, n] of [[-1, -0.7, 0.34, 9], [-0.2, -0.75, 0.28, 6], [0.65, -0.65, 0.38, 11]]) b.at([x, y, z], x, () => coil(b, r, n, 0.035, b.pick([H.rope, 0xa9793f, 0xd8c8a0]))); for (let k = 0; k < 6; k++) hung(-1.25 + k * 0.5, 2.2 - 0.16 * (k % 3), -0.28 - 0.12 * (k % 2), () => { if (k % 2) b.at([0, -0.26, 0], 0, () => coil(b, 0.2, 3, 0.026, 0xb3925f), Math.PI / 2); else b.at([0, -0.2, 0], 0, () => b.lathe(thrown([[0, -0.17], [0.12, -0.12], [0.17, 0], [0.12, 0.12], [0, 0.17]], 2), 18, { color: [0xb5442f, 0xe0d6c4, 0xc9862f][k / 2], kind: 'plain', wear: 0.2, ghost: true })); }); }
  if (goods === 'lamps') { for (let k = 0; k < 8; k++) hung(-1.25 + k * 0.36, 2.35 - 0.22 * ((k * 3) % 4), -0.35 - 0.3 * (k % 2), () => shipLamp(b, 0.75 + 0.15 * (k % 3), k % 3 ? 0 : 0.35, 3)); b.at([-0.5, y, -0.7], 0.4, () => shipLamp(b, 1, 0, 1)); lay(0.7, (x, z, k) => { if (k % 2) b.at([x, y, z], k, () => { b.lathe([[0.1, 0], [0.12, 0.1], [0.05, 0.16], [0.05, 0.2], [0, 0.2]], 9, { color: H.brass, kind: 'copper', ghost: true }); }); }); }
  // In front, on the ground, where the lane gets narrow; behind: racks.
  const front = { salt: () => sack(b, 0.55), roots: () => basket(b, 0.3, 0.3, () => heap(b, 0.42, 0.42, 0.08, [0xd9702f, 0xc8452f], true)), jars: () => { b.at([0, 0.3, 0], 0, () => b.box(1.3, 0.05, 0.3, { ...WOOD, bevel: 0.01 })); for (const s of [-0.5, 0.5]) b.at([s, 0, 0], 0, () => b.box(0.08, 0.3, 0.26, { ...WOOD, bevel: 0.01 })); }, bread: () => crate(b, 0.7, 0.5, 0.35), rope: () => { b.at([0, 0.03, 0], 0, () => coil(b, 0.42, 7, 0.055, 0x9a7a4c)); }, lamps: () => { crate(b, 0.6, 0.45, 0.32); b.at([0, 0.72, 0], 0, () => shipLamp(b, 0.95, 0.35, 3)); } }[goods];
  b.at([-w / 2 + 0.55, 0, 0.32], b.between(-0.2, 0.2), front); b.at([w / 2 - 0.35, 0, 0.2], b.random(), () => (b.random() < 0.5 ? barrel(b, 0.62, 0.25, b.pick([0xc8452f, 0xf0e6e2, 0xc98a4a])) : jar(b, 0.6, H.jar, 'cloth')));
  b.at([0, 0, -2.5], 0, () => rack(b, w - 0.3, 1.7)); b.at([b.between(-0.6, 0.6), 0, -1.75], 0.4, () => sack(b, 0.5));
}
/** The cloths over them: brick, patched, held low by ropes. `n` stalls; the far end first. */
export function market(b: Builder, goods: Goods[], back: boolean): void {
  const n = goods.length, W = n * STALL, post: Look = { color: 0x79492c, kind: 'wood', wear: 0.3 }, x = (k: number) => -W / 2 + k * STALL;
  goods.forEach((one, k) => b.at([x(k + 0.5), 0, 0], 0, () => stall(b, one)));
  for (let k = 0; k <= n; k++) { const lean = b.between(-0.06, 0.06); balk(b, [x(k), -0.1, 0.62], [x(k) + lean, 2.95, 0.55], 0.17, 0.17, post, 2.1); balk(b, [x(k), -0.1, -3.1], [x(k) - lean, 3.35, -3.1], 0.17, 0.17, post, 2.1); b.at([x(k), 0, 0.62], 0, () => small(b, box(0.36, 0.2, 0.36, 0.05).uneven(0.02, 0.3, k), { color: H.stone, kind: 'stone' }, 0.05)); }
  for (const [y, z] of [[2.84, 0.56], [3.24, -3.1]]) balk(b, [x(0) - 0.35, y + 0.08, z], [x(n) + 0.35, y + 0.03, z], 0.12, 0.14, post);
  for (let k = 0; k < n; k++) {
    const hue = tinted(b, b.pick([0x9a3428, 0x8f3026, 0xa84430]), 0.06), seed = b.random() * 40, tear = b.random();
    // The cloth hangs between its poles, and its hem over the street, never straight.
    b.sheet((u, v) => { const px = x(k) + 0.06 + u * (STALL - 0.12), sag = 0.42 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.08) * Math.PI) + 0.1 * Math.sin(u * Math.PI), z = lerp(-3.2, 1.25, v); return [px, lerp(3.4, 2.68, v) - sag - (v > 0.93 ? 0.05 * Math.sin(u * 17 + seed) : 0), z]; }, b.far ? 8 : 16, b.far ? 7 : 14, 0.018, { color: hue, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (u, v) => { const patch = tear > 0.35 && Math.abs(u - 0.3 - tear * 0.4) < 0.13 && Math.abs(v - tear) < 0.12; return patch ? 0xc98a5a : mixed(hue, 0xd9a08a, 0.32 * Math.max(0, noise(u * 3, v * 3, seed)) + (v > 0.95 ? 0.25 : 0)); });
    b.sheet((u, v) => [x(k) + 0.06 + u * (STALL - 0.12), 2.68 - 0.1 * Math.sin(u * Math.PI) - v * (0.24 + 0.05 * Math.sin(u * 21 + seed)), 1.25 + 0.05 * Math.sin(u * 13 + seed) * v], b.far ? 8 : 18, 1, 0.014, { color: hue, kind: 'cloth', wear: 0.25, ghost: true });
    for (const s of [0.02, 0.98]) rope(b, [x(k) + s * STALL, 2.7, 1.24], [x(k) + s * STALL, 2.88, 0.6], 0, 0.014);
    if (back) b.sheet((u, v) => [x(k) + 0.1 + u * (STALL - 0.2), 2.5 - v * 2.2, -3.2 + 0.08 * Math.sin(u * 9 + seed)], 10, 1, 0.015, { color: tinted(b, k % 2 ? 0xc7a985 : 0x7f3a30, 0.08), kind: 'cloth', wear: 0.3, ghost: true });
    b.at([x(k + 0.5) + b.between(-0.5, 0.5), 2.45, -1.9], 0, () => { rope(b, [0, 0.7, 0], [0, 0, 0], 0, 0.012); shipLamp(b, 1.0, 0.32, 5); });
  }
  for (const [i, j] of [[0, n / 2], [n / 2, n]]) bulbs(b, [x(i), 2.5, 1.02], [x(j), 2.52, 1.02], { sag: 0.42 - 0.03 * i, each: 0.7 + 0.03 * i, level: 0.22, reach: 4, size: 0.72 });
  if (back) boardwalk(b, W);
  bulbs(b, [x(0) + 0.3, 2.9, -1.4], [x(n) - 0.3, 2.95, -1.4], { sag: 0.34, each: 1.05, level: 0.15, reach: 3.4, size: 0.66 });
}

// --- The boat of the first plane ----------------------------------------------------------------------------------

/** She came up to the quay on the last tide and stayed: somebody planted an agave where the fish went. Along x, on the salt. */
export function planted(b: Builder): void {
  b.at([0, -0.1, 0], 0, () => boat(b, { long: 3.9, beam: 1.62, deep: 0.7, paint: 0x8fb0c6, band: 0xe8e0d2, tired: 0.28, thwarts: 0 }), 0.23, 0.09);
  b.at([2.05, 0.08, 0.03], 0, () => b.clay(ellipsoid(1.5, 0.42, 0.56).at(0, 0, 0).uneven(0.06, 0.34, 5, 2), (x, y, z) => ({ color: mixed(0xa98672, SNOW, Math.min(1, Math.max(0, 0.35 + 0.9 * noise(x * 1.7, y, z * 2.1)))), kind: 'sand' }), { cell: 0.08, error: 0.008, floor: -0.1 }));
  b.at([2.35, 0.42, 0], 0.4, () => agave(b, 0.58, 21)); b.at([1.2, 0.42, 0.14], 1.4, () => agave(b, 0.22, 11));
  for (const [x, z, w, d, h, yaw] of [[1.7, 0.72, 4.4, 0.9, 0.2, 0], [1.6, -0.75, 4, 0.9, 0.22, Math.PI], [4.1, 0.1, 1.4, 1.1, 0.13, 1.2], [-0.2, 0.3, 1.2, 1.2, 0.15, 0.5]]) b.at([x, 0.1, z], yaw, () => drift(b, w, d * 1.25, h * 1.7, w * 7 + d));
  b.at([0.2, 0, -1.8], 0.3, () => rock(b, 0.32)); b.at([0.8, 0, -2.2], 0.9, () => rock(b, 0.18)); b.at([4.6, 0, -0.9], 0.2, () => rock(b, 0.15)); b.at([3.4, 0, 1.4], 0.2, () => rock(b, 0.1));
  rope(b, [0.2, 0.75, 0], [-1.6, 0.04, -1.4], 0.1, 0.022);
}
