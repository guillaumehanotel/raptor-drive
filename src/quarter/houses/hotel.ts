import { adobe, stone, vigas } from '../../architecture/clay/masonry';
import { archway, box, carve, ellipsoid, less, outline, prism, rect, round, wider, type Flat } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { banner, bracket, climber, door, HUE, lantern, main, plaque, pot, sash, shelf, shutters, sill, tiles, timber, valve } from '../fittings';
import type { House } from '../house';
import { boots, cloche, copperLeaf, earthBed, planks, railing, rug, tool, washing, watering } from '../parts-e';

const WALL: Look = { color: 0xefc0a2, wear: 0.12 }, FOOT: Look = { color: 0xa84a36, wear: 0.16 }, ROOM: Look = { color: 0xe2ae7c, wear: 0.12 }, BEAM = 0x85532f, RAIL = 0x9c653c, BOARD = 0xa57c58;
/** The three floors: height of the boards, from where to where along the street, how far back the rail is. */
const F2 = 2.55, F3 = 4.55, PORCH = -1.75;
const MOON: Flat[] = [less(round(0.2, -0.1, 0.12), round(0.175, -0.01, 0.17)), outline([[0.02, -0.08], [0.38, -0.08], [0.35, -0.14], [0.31, -0.36], [0.09, -0.36], [0.05, -0.14]]), outline([[0.18, -0.09], [0.14, 0.05], [0.05, 0.12], [0.16, 0.1], [0.2, 0.17], [0.24, 0.1], [0.35, 0.12], [0.26, 0.05], [0.22, -0.09]])];
/** How far the open end of the second gallery has settled. */
const LOW = 0.17;
const CREAM = 0xeadbb8, RED = 0x9c3b2c;

/**
 * The hotel of the three sizes. One rents earth here, not a mattress: one is planted in it standing up, and a woven bell
 * comes down over one's head to make the night. At ten the garlic waters everybody, floor by floor. The bed on the
 * balcony has been made since the night of the cut; he waters it too, and this morning something has come up.
 */
export const house: House = {
  name: 'Hôtel des Trois Tailles', w: 12, deep: 7.5,
  draw(b: Builder): void { walls(b); porch(b); second(b); third(b); pediment(b); water(b); gable(b); },
  folk: [
    { who: 'garlic', at: [-1.62, F2 + 0.02, -0.85], face: -1.0, act: 'water', holds: 'watering' }, { who: 'carrot.1', at: [-3.55, F2 + 0.2, -2.75], face: 0.1, act: 'sleep' },
    { who: 'pear.2', at: [-1.35, F3 + 0.2, -2.65], face: 0, act: 'sleep' }, { who: 'beet.4', at: [-1.1, 0.03, 0.75], face: 2.2, act: 'watch' }, { who: 'pear.4', at: [0.95, 0.52, -1.38], face: 3.0, act: 'talk' },
  ],
};

/** The two windows of the gable, one for each size of stairs. */
const FLANK: { at: P3; w: number; h: number }[] = [{ at: [-5.8, 1.12, -3.25], w: 0.62, h: 0.86 }, { at: [-5.62, 3.25, -4.6], w: 0.5, h: 0.66 }];
function walls(b: Builder): void {
  adobe(b, {
    look: WALL, foot: { h: 0.55, look: FOOT, out: 0.05 }, reveal: ROOM, soft: 0.05, chips: 7, cell: 0.085,
    bodies: [
      { w: 11.6, h: 2.95, d: 5.4, at: [0, 0, PORCH - 2.7], parapet: [0.4, 0.34], batter: 0.12, round: 0.2 },
      { w: 8.2, h: 4.95, d: 5.0, at: [-1.5, 0, PORCH - 2.6], parapet: [0.4, 0.34], batter: 0.05, round: 0.2 },
      { w: 4.7, h: 6.42, d: 4.2, at: [-2.4, 0, PORCH - 2.4], batter: 0.05, round: 0.18 },
    ],
    holes: [
      ...FLANK.map(({ at, w, h }) => ({ flat: rect(w, h, 0, h / 2, 0.06), at, yaw: -Math.PI / 2, deep: 0.3, flare: 0.1 })),
      // Big, middling, small: everyone has a door to one's size.
      { flat: archway(1.1, 2.12, 0, 0, 0.55), at: [-4.5, 0.12, PORCH], deep: 0.34 }, { flat: archway(0.8, 1.5, 0, 0, 0.4), at: [-2.95, 0.12, PORCH], deep: 0.34 }, { flat: archway(0.52, 0.95, 0, 0, 0.26), at: [-1.85, 0.12, PORCH], deep: 0.34 },
      { flat: rect(1.9, 1.15, 0, 0.58, 0.08), at: [0.9, 0.95, PORCH], deep: 1.5, flare: 0.02 },
      { flat: archway(2.5, 1.72, 0, 0, 0.6), at: [-3.55, F2 + 0.06, PORCH - 0.1], deep: 2.1, flare: 0.02 }, { flat: archway(2.1, 1.66, 0, 0, 0.5), at: [0.95, F2 + 0.06, PORCH - 0.1], deep: 2.1, flare: 0.02 }, { flat: rect(0.5, 0.75, 0, 0.38, 0.05), at: [-1.35, F2 + 0.75, PORCH - 0.1], deep: 0.3 },
      { flat: archway(3.1, 1.52, 0, 0, 0.5), at: [-2.4, F3 + 0.06, PORCH - 0.3], deep: 1.7, flare: 0.02 }, { flat: round(0.16), at: [-4.35, F3 + 0.95, PORCH - 0.3], deep: 0.3 },
    ],
    scars: [{ at: [-5.6, 2.1, PORCH], size: 0.9, tall: 0.8 }, { at: [2.5, 4.3, PORCH - 0.1], size: 0.9, tall: 0.7 }, { at: [4.6, 0.6, PORCH], size: 1.1, tall: 0.6 }],
  });
}
/** Posts that stand from one floor to the next, each with its two arms. */
function posts(b: Builder, xs: number[], y: number, h: number, z: number, thick: number): void {
  xs.forEach((x, k) => {
    timber(b, [x + b.between(-0.03, 0.03), y, z], [x + b.between(-0.02, 0.02), y + h + 0.1, z], thick, thick, { color: BEAM, kind: 'wood', wear: 0.15 });
    // A knee on each side: its foot let into the post, its head into the beam, as long one way as the other.
    for (const s of [-1, 1]) { if ((k === 0 && s < 0) || (k === xs.length - 1 && s > 0)) continue; const reach = Math.min(0.46, h * 0.24); timber(b, [x + s * thick * 0.2, y + h - reach - 0.06, z], [x + s * (reach + 0.05), y + h + 0.03, z], thick * 0.78, thick * 0.72, { color: BEAM, kind: 'wood', wear: 0.12, ghost: true }); }
    b.at([x, y + h * 0.42, z], 0, () => b.lathe([[thick * 0.72, -0.05], [thick * 0.86, -0.02], [thick * 0.86, 0.02], [thick * 0.72, 0.05]], 8, { color: BEAM, kind: 'wood', ghost: true, fine: true }));
  });
}
/** A floor of boards on its joists; their ends come out toward the street. */
function deck(b: Builder, x0: number, x1: number, y: number, z0: number, z1: number): void {
  const w = x1 - x0, mid = (x0 + x1) / 2;
  timber(b, [x0 - 0.12, y - 0.2, z0 - 0.08], [x1 + 0.12, y - 0.2 + b.between(-0.03, 0.03), z0 - 0.08], 0.15, 0.2, { color: BEAM, kind: 'wood', wear: 0.15 });
  for (let k = 0, n = Math.round(w / 0.62); k <= n; k++) timber(b, [x0 + (k / n) * w, y - 0.1, z1], [x0 + (k / n) * w, y - 0.1, z0 + b.between(0.1, 0.24)], 0.09, 0.11, { color: BEAM, kind: 'wood', wear: 0.2, ghost: true });
  b.at([mid, y, (z0 + z1) / 2 + 0.03], 0, () => planks(b, w + 0.12, z0 - z1 + 0.14, BOARD, 0.21, 0.05));
}

function porch(b: Builder): void {
  // Two steps of stone, then boards.
  for (let x = -5.8, k = 0; x < 5.7; k++) { const w = Math.min(5.85 - x, b.between(0.8, 1.4)); b.at([x + w / 2, -0.3, -0.12], 0, () => stone(b, w - 0.015, 0.42, 0.42, { color: b.pick([0xcfa677, 0xbf9068, 0xd8b88c]), kind: 'stone', wear: 0.1 }, { bites: 5, cell: 0.075 }, { error: 0.009 })); x += w; }
  b.at([0, 0.11, -1.02], 0, () => planks(b, 11.5, 1.44, 0x94704f, 0.24, 0.06));
  posts(b, [-5.65, -3.75, -1.3, 0.15, 2.3], 0.1, F2 - 0.35, -0.24, 0.17); posts(b, [3.95, 5.65], 0.1, F2 - LOW - 0.35, -0.06, 0.15);
  b.at([-4.5, 0.12, PORCH - 0.3], 0, () => door(b, 1.02, 2.06, HUE.door, { arch: 0.51 })); b.at([-2.95, 0.12, PORCH - 0.3], 0, () => door(b, 0.74, 1.46, 0x9c4f35, { arch: 0.37 })); b.at([-1.85, 0.12, PORCH - 0.3], 0, () => door(b, 0.48, 0.92, 0xc99a45, { arch: 0.24, ajar: 0.5 }));
  for (const [x, w, h] of [[-4.5, 1.1, 2.12], [-2.95, 0.8, 1.5], [-1.85, 0.52, 0.95]] as const) b.at([x, 0.12, PORCH + 0.012], 0, () => { const band = (t: number, out: number): P3 => { const half = w / 2 + out, leg = h - w / 2, whole = 2 * leg + Math.PI * half, d = t * whole; if (d < leg) return [-half, d, 0]; if (d > whole - leg) return [half, whole - d, 0]; const a = (d - leg) / half; return [-Math.cos(a) * half, leg + Math.sin(a) * half, 0]; }; b.sheet((u, v) => band(u, 0.015 + (1 - v) * w * 0.13), 26, 1, 0.012, { color: CREAM, kind: 'plaster', wear: 0.25, ghost: true }); });
  // A lamp for each, at the height of each; the boots of those who have gone up.
  for (const [x, y, s] of [[-3.72, 1.95, 1], [-2.36, 1.42, 0.75], [-1.42, 0.98, 0.52]] as const) b.at([x, y, PORCH], 0, () => { timber(b, [0, 0, 0], [0, 0.02, 0.26 * s], 0.05 * s); b.at([0, 0, 0.22 * s], 0, () => lantern(b, 0.05, s, 0.42 * s, 3)); });
  for (const [x, z, k, s] of [[-5.15, -1.5, 2, 1.25], [-3.45, -1.5, 0, 1], [-2.25, -1.52, 1, 0.72], [-1.47, -1.5, 1, 0.55]] as const) b.at([x, 0.12, z], 0.1 + x * 0.05, () => boots(b, k, [0x6a4128, 0x8a5a36, 0x4f6b5a][k]), 0, 0, s);
  // The desk: a small trowel hangs for each bed that is free.
  b.at([0.9, 0.95, PORCH], 0, () => {
    b.at([0, -0.07, 0.02], 0, () => stone(b, 2.2, 0.1, 0.42, { color: 0xa8603f, kind: 'terracotta' }, { bites: 5 }));
    b.at([0, 0.3, -1.44], 0, () => { b.slab([[-0.85, 0], [0.85, 0], [0.85, 0.72], [-0.85, 0.72]], 0.03, { color: 0x6b4229, kind: 'wood', bevel: 0.01, front: true, ghost: true }); for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++) { if ((k * 5 + j * 3) % 4 === 1) continue; b.at([-0.72 + k * 0.24, 0.66 - j * 0.22, 0.06], 0, () => { b.tube([[0, 0, 0], [0, -0.07, 0]], 0.011, 5, { color: [0xc99a45, 0x9c4f35, 0x4c7f78][j], kind: 'wood', ghost: true }); b.at([0, -0.07, 0], 0, () => b.slab([[-0.026, 0], [0, -0.075], [0.026, 0]], 0.01, { color: 0xb9b0ad, kind: 'metal', bevel: 0.002, ghost: true })); }); } });
    b.at([-0.55, 0.05, 0.05], 0, () => b.lathe([[0.09, 0], [0.085, 0.02], [0.075, 0.05], [0.04, 0.08], [0.012, 0.09], [0.016, 0.11], [0, 0.12]], 14, { color: HUE.brass, kind: 'metal', ghost: true })); b.at([0.6, 0.05, 0.02], 0.2, () => pot(b, 0.1, 0.17, 0x3b4a9a, 'flower')); b.at([0.1, 0.05, 0.08], 0.1, () => { b.box(0.36, 0.04, 0.26, { color: 0xeadfc8, kind: 'plain', bevel: 0.008, ghost: true }); b.box(0.38, 0.02, 0.28, { color: 0x7c2f45, kind: 'plain', bevel: 0.006, ghost: true }); });
    b.lamp([0, 0.95, -0.7], 3, 0.6);
  });
  b.at([1.05, 0.12, -1.38], 0, () => { [0.2, 0.4, 0.6].forEach((h, k) => b.at([-0.5 + k * 0.4, h, 0], 0, () => { planks(b, 0.42, 0.46, 0x9a7048, 0.23, 0.05); for (const s of [-0.17, 0.17]) timber(b, [s, -h, 0], [s, -0.05, 0], 0.05, 0.38, { color: 0x8c6a4a, kind: 'wood', ghost: true }); })); });
  b.at([0.12, 0.12, -1.5], 0, () => { cloche(b, 0.3, 0.62, 0xa9743f); }); b.at([1.98, 0.12, -1.42], 0.3, () => watering(b, 1.1));
  // The stairs, for whoever has legs.
  b.at([0, 0.1, 0], 0, () => { const n = 12, x0 = 2.75, run = 0.235, rise = (F2 - LOW - 0.12) / n; for (const z of [-1.0, -1.62]) timber(b, [x0 - 0.12, 0.02, z], [x0 + n * run, F2 - 0.18, z], 0.06, 0.2, { color: BEAM, kind: 'wood', ghost: true }); for (let k = 0; k < n; k++) b.at([x0 + (k + 0.5) * run, (k + 1) * rise, -1.31], 0, () => planks(b, 0.29, 0.68, BOARD, 0.7, 0.045)); timber(b, [x0, 0.95, -0.98], [x0 + n * run, F2 + 0.7, -0.98], 0.06, 0.06, { color: RAIL, kind: 'wood', ghost: true }); for (let k = 0; k < n; k += 3) timber(b, [x0 + (k + 0.3) * run, (k + 1) * rise, -0.98], [x0 + (k + 0.3) * run, (k + 0.3) * rise + 0.97, -0.98], 0.04); });
  b.at([3.4, 0.12, -0.55], 0.1, () => { trunk(b, 0.62, 0.36, 0.34, 0x7c4a34); b.at([0.03, 0.36, 0], 0.25, () => trunk(b, 0.46, 0.27, 0.28, 0x56697f)); b.at([-0.02, 0.63, 0], -0.2, () => trunk(b, 0.28, 0.18, 0.2, 0xc99a45)); });
  // Three benches, by size again. One waits there for one's earth to be turned.
  b.at([5.05, 0.12, -0.6], 0, () => { b.at([0, 0.3, 0], 0, () => planks(b, 0.95, 0.34, 0x9a7048, 0.17, 0.05)); for (const s of [-0.36, 0.36]) b.at([s, 0, 0], 0, () => b.box(0.07, 0.26, 0.3, { color: BEAM, kind: 'wood', bevel: 0.01 })); });
  b.at([4.9, 0.12, -1.62], 0, () => { for (const [x, k] of [[0, 'spade'], [0.28, 'rake'], [0.55, 'fork']] as const) b.at([x, 0.12, 0], 0, () => tool(b, k, 1.25), -0.14, 0.04); });
  b.at([-5.55, 0.02, 0.4], 0, () => pot(b, 0.3, 0.48, HUE.tile, 'agave')); b.at([-0.05, 0.02, 0.4], 0, () => pot(b, 0.2, 0.32, 0x9c5a3a, 'flower')); b.at([5.5, 0.02, 0.42], 0, () => pot(b, 0.26, 0.42, HUE.tile, 'herb')); b.at([5.05, 0.02, 0.5], 0, () => pot(b, 0.15, 0.25, 0x9c5a3a, 'agave'));
}

/** Somebody's luggage, two straps, air holes for the roots. */
function trunk(b: Builder, w: number, h: number, d: number, color: number): void {
  b.box(w, h * 0.66, d, { color, kind: 'plain', wear: 0.2, bevel: 0.02, soft: true }); b.at([0, h * 0.67, 0], 0, () => b.box(w + 0.015, h * 0.32, d + 0.015, { color, kind: 'plain', wear: 0.2, bevel: 0.03, soft: true, ghost: true }));
  for (const x of [-w * 0.3, w * 0.3]) b.at([x, 0.004, 0], 0, () => b.box(0.05, h - 0.004, d + 0.03, { color: 0x4a2f22, kind: 'plain', bevel: 0.006, ghost: true }));
  b.tube(curve([[-w * 0.13, h * 0.5, d / 2 + 0.01], [-w * 0.1, h * 0.42, d / 2 + 0.05], [w * 0.1, h * 0.42, d / 2 + 0.05], [w * 0.13, h * 0.5, d / 2 + 0.01]], 8), 0.014, 5, { color: 0x4a2f22, kind: 'plain', ghost: true });
  for (let k = 0; k < 3; k++) b.at([(k - 1) * w * 0.11, h * 0.2, d / 2 + 0.002], 0, () => b.lathe([[0, 0], [0.016, 0], [0.016, 0.004], [0, 0.004]], 8, { color: 0x24170f, kind: 'plain', ghost: true, fine: true }), Math.PI / 2);
}
/** Turned by hand, a rope from the beam to the bell and down to a hook. */
function hoist(b: Builder, top: number, low: number, r: number, h: number): void {
  b.at([0, low, 0], b.random(), () => cloche(b, r, h)); b.tube([[0, low + h + 0.24, 0], [0, top, 0]], 0.012, 5, { color: 0xb08a58, kind: 'straw', ghost: true });
  b.at([0, top, 0], 0, () => b.lathe([[0.03, -0.018], [0.06, -0.014], [0.05, 0], [0.06, 0.014], [0.03, 0.018]], 12, { color: BEAM, kind: 'wood', ghost: true }), Math.PI / 2);
  b.tube([[0.06, top, 0], [0.5, top - 0.02, 0.12]], 0.01, 4, { color: 0xb08a58, kind: 'straw', ghost: true });
}
function second(b: Builder): void {
  const y = F2;
  deck(b, -5.6, 2.45, y, -0.18, PORCH - 0.05); deck(b, 2.62, 5.75, y - LOW, 0.0, PORCH - 0.05);
  b.at([2.55, y - 0.02, -0.9], 0.03, () => planks(b, 0.42, 1.0, 0x9a8070, 1.2, 0.05), 0, -0.25);
  posts(b, [-5.45, -3.55, -1.6, 0.45, 2.5], y, F3 - y - 0.3, -0.4, 0.15);
  b.at([-5.45, y, -0.28], 0, () => railing(b, 1.9, 0.7, RAIL)); 
  // Those balusters went into the bed that stands behind: two ropes instead.
  for (const [h, sag] of [[0.7, 0.07], [0.36, 0.09]]) b.tube(Array.from({ length: 11 }, (_, k) => [-3.55 + (k / 10) * 1.95, y + h - sag * Math.sin((k / 10) * Math.PI), -0.27] as P3), 0.022, 6, { color: 0xb08a58, kind: 'straw', ghost: true });
  b.at([-1.6, y, -0.28], 0, () => railing(b, 2.05, 0.7, RAIL)); b.at([0.45, y, -0.28], 0, () => railing(b, 2.05, 0.7, RAIL)); b.at([2.62, y - LOW, -0.12], 0, () => railing(b, 3.08, 0.66, 0x927462, 0.24, 0.12)); b.at([5.7, y - LOW, -0.12], Math.PI / 2, () => railing(b, 1.5, 0.66, 0x927462, 0.24));
  // Left room: somebody asleep in the earth, the bell not yet down. Right room: two beds, one bell down.
  b.at([-3.55, y + 0.06, -2.7], 0, () => { b.at([0, 0, 0], 0, () => earthBed(b, 0.95, 0.85, 0.42, null, 0.5)); b.at([0.0, 0, 0], 0, () => hoist(b, 1.66, 1.42, 0.36, 0.3)); b.at([0.88, 0, 0.2], 0, () => { b.box(0.3, 0.4, 0.3, { color: 0x8c5a38, kind: 'wood', bevel: 0.02 }); b.at([0, 0.4, 0], 0.4, () => watering(b, 0.6, 0xb0603f)); }); b.at([-0.92, 0, 0.1], 0, () => pot(b, 0.14, 0.24, HUE.tile, 'flower')); b.lamp([0.6, 1.3, 0.3], 3.5, 0.6); });
  b.at([0.95, y + 0.06, -2.65], 0, () => { b.at([-0.52, 0, 0], 0, () => { earthBed(b, 0.76, 0.8, 0.36, null, 0.4); b.at([0, 0.36, 0.02], 0, () => { hoist(b, 1.28, 0, 0.34, 0.78); for (let k = 0; k < 7; k++) b.blade([0, 0.72, 0], k * 0.9, 1.1, 0.34, 0.07, 0.8, HUE.deep, HUE.leaf, 4); }); }); b.at([0.48, 0, -0.05], 0, () => { earthBed(b, 0.7, 0.8, 0.34, [0x56697f, CREAM, 0x7d94a8, CREAM, 0x56697f], 0.4); b.at([0, 0, 0], 0, () => hoist(b, 1.62, 1.1, 0.3, 0.34)); }); b.lamp([0, 1.2, 0.5], 3.5, 0.55); });
  b.at([-1.35, y + 0.75, PORCH - 0.36], 0, () => { sash(b, 0.5, 0.74, { frame: HUE.door, lit: 0.6 }); b.at([0, 0, 0.27], 0, () => { shutters(b, 0.54, 0.76, HUE.door, [0.1, 0.3]); sill(b, 0.5, 0.3, { color: 0xa8553f, kind: 'terracotta' }); }); });
  // The bed that has been made for eleven years.
  b.at([-2.5, y, -0.82], 0.12, () => { earthBed(b, 0.98, 0.78, 0.4, [RED, CREAM, RED, 0xd9a441, RED, CREAM], 0.55); for (const [a, l] of [[0.6, 0.17], [2.4, 0.13]]) b.blade([0.26, 0.44, -0.12], a, 1.0, l, 0.06, 0.6, 0x7fae3a, 0xb9d45a, 3); });
  b.at([-4.9, y, -0.6], 0, () => { b.at([0, 0, 0], 0, () => pot(b, 0.2, 0.34, 0x9c5a3a, 'herb')); }); b.at([-3.3, y, -0.6], 0, () => pot(b, 0.16, 0.26, HUE.tile, 'agave'));
  // The colours of the house, at its middle.
  b.at([-0.56, y + 0.74, -0.1], 0, () => banner(b, 0.86, 1.62));
  // Blankets that air on the rail.
  b.at([-4.5, y + 0.76, -0.2], 0, () => rug(b, 0.95, 0.62, [RED, 0x8c3427, RED], HUE.chevron, { teeth: 3, folds: 0.03 })); b.at([1.35, y + 0.76, -0.2], 0, () => rug(b, 0.7, 0.55, [CREAM, 0xdcc79c], RED, { teeth: 2, folds: 0.03 }));
  // On the open deck: the dormitory of those who sleep by day. A bell upside down is drying.
  b.at([4.25, y - LOW, -2.6], 0, () => planks(b, 2.5, 1.7, BOARD, 0.24, 0.05));
  b.at([4.9, y - LOW, -1.15], -0.12, () => { earthBed(b, 0.8, 0.7, 0.36, null, 0.42); b.at([0, 0.36, 0], 0, () => { cloche(b, 0.35, 0.86, 0xc0905a); for (let k = 0; k < 6; k++) b.blade([0, 0.82, 0], k * 1.05, 1.2, 0.4, 0.09, 0.7, 0x5f8560, 0x9db577, 4); }); });
  b.at([3.4, y - LOW + 0.05, -1.0], 0.4, () => b.at([0, 0.34, 0], 0, () => cloche(b, 0.32, 0.62, 0xa9743f), 1.75));
  for (const [x, z] of [[3.0, -2.2], [5.6, -2.3]] as const) timber(b, [x, y, z], [x + 0.05, y + 1.75, z], 0.08);
  washing(b, [3.05, y + 1.7, -2.2], [5.62, y + 1.7, -2.3], ['cloth', 'sock', 'cloth', 'shirt', 'sock'], 0.12, [0xeadfc8, 0x9c4f35, 0x7d94a8, 0xd9b36a]);
}
function third(b: Builder): void {
  const y = F3;
  deck(b, -5.4, 2.55, y, -0.35, PORCH - 0.1);
  // The roof of tiles over the part that has no more floors.
  b.at([1.35, y + 0.62, PORCH - 0.12], 0, () => tiles(b, 2.5, 1.5, 0.52)); b.at([-5.05, y + 0.6, PORCH - 0.2], 0, () => tiles(b, 0.85, 1.4, 0.48));
  posts(b, [-4.55, -3.2, -1.6, -0.1], y, 1.36, -0.62, 0.13);
  [[-4.55, 1.35], [-3.2, 1.6], [-1.6, 1.5]].forEach(([x, w], k) => b.at([x, y, -0.62], 0, () => railing(b, w, 0.5, k === 1 ? 0x8c6a55 : RAIL, 0.15)));
  timber(b, [-4.75, y + 1.4, -0.62], [0.1, y + 1.43, -0.62], 0.12, 0.13, { color: BEAM, kind: 'wood' });
  b.at([-3.65, y + 1.97, PORCH - 0.45], 0, () => tiles(b, 2.5, 1.85, 0.52, 0xb0583a), 0, -0.035); b.at([-1.12, y + 1.96, PORCH - 0.45], 0, () => tiles(b, 2.65, 1.95, 0.56, 0xa9563c), 0, 0.03);
  // Three small beds side by side, three small bells.
  b.at([-2.4, y + 0.06, -2.7], 0, () => { [-0.95, 0.02, 1.02].forEach((x, k) => b.at([x, 0, 0], 0, () => { earthBed(b, 0.62, 0.62, 0.28, k ? null : [0x8f9a5a, CREAM, 0x8f9a5a, CREAM], 0.3); if (k < 2) b.at([0, k ? 0.28 : 0, 0], 0, () => { if (k) { cloche(b, 0.26, 0.5); for (let n = 0; n < 5; n++) b.blade([0, 0.46, 0], n * 1.26, 1.1, 0.2, 0.05, 0.6, HUE.leaf, HUE.young, 3); } else hoist(b, 1.16, 0.72, 0.25, 0.3); }); })); b.lamp([0, 0.95, 0.4], 3.5, 0.6); });
  b.at([-3.85, y + 0.54, -0.55], 0, () => rug(b, 0.5, 0.4, [0x56697f, 0x6a7f95], CREAM, { teeth: 2, folds: 0.02 })); b.at([-0.7, y, -0.95], 0, () => pot(b, 0.15, 0.24, HUE.tile, 'flower'));
  b.at([2.72, y - 0.35, -0.55], 0, () => bracket(b, 1.35, () => { plaque(b, 1.0, 0.86, 0x2b3a63, MOON); for (const z of [-0.33, 0.33]) b.tube([[0, 0.12, z], [0, -0.14, z]], 0.018, 6, { color: HUE.iron, kind: 'metal', ghost: true }); }));
  for (const [x, yy, z] of [[-2.6, F2 - 0.3, -0.85], [3.2, F2 - 0.3, -0.7], [-0.4, F3 - 0.28, -1.0]] as const) b.at([x, yy, z], 0, () => lantern(b, 0.12, 0.95, 0.5, 4.2));
}
/** What one sees of the hotel from the square: a bed, on red. */
const BED: Flat[] = [rect(0.09, 0.6, -0.62, 0, 0.03), rect(0.09, 0.42, 0.62, -0.09, 0.03), rect(1.2, 0.14, 0, -0.1, 0.03), round(0.115, -0.44, 0.1), rect(0.78, 0.17, 0.16, 0.05, 0.08)];
function pediment(b: Builder): void {
  const shape = outline(curveOf([[-1.75, -0.95], [-1.75, 0.42], [-1.32, 0.46], [-1.16, 0.62], [-1.0, 1.0], [-0.55, 1.36], [0, 1.47], [0.55, 1.36], [1.0, 1.0], [1.16, 0.62], [1.32, 0.46], [1.75, 0.42], [1.75, -0.95]])), field = wider(shape, -0.17);
  b.at([-2.4, 7.14, -1.98], 0, () => {
    b.clay(carve(0.02, prism(shape, -0.24, 0.14, 0.05), prism({ box: field.box, d: (x, y) => Math.max(field.d(x, y), 0.08 - y) }, 0.05, 0.5)).uneven(0.012, 0.4, 7, 2), (x, y, z) => (z > 0.02 && field.d(x, y) < 0.012 && y > 0.07 ? { color: 0x9c3527, kind: 'plaster', wear: 0.16 } : { color: CREAM, kind: 'plaster', wear: 0.14 }), { cell: 0.05, error: 0.005 });
    b.at([0, 0.6, 0.02], 0, () => { for (const one of BED) b.clay(prism(one, 0, 0.09, 0.025), { color: 0xf3e4c0, kind: 'plaster', wear: 0.08, ghost: true }, { cell: 0.03, error: 0.004 }); }, 0, 0, 1.24);
    for (const s of [-1, 1]) b.at([s * 1.55, 0.42, -0.05], 0, () => b.clay(ellipsoid(0.17, 0.17, 0.17).at(0, 0.17, 0), { color: HUE.foot, kind: 'terracotta', wear: 0.12, ghost: true }, { cell: 0.04 }));
    // Two props behind it: the wind comes down the street.
    for (const s of [-1, 1]) timber(b, [s * 1.1, 0.55, -0.2], [s * 1.1, -0.2, -1.1], 0.1, 0.1, { color: BEAM, kind: 'wood', ghost: true });
  });
}
/** Straight from point to point, but for its corners. */
const curveOf = (points: [number, number][]): [number, number][] => curve(points.map(([x, y]) => [x, y, 0] as P3), 44).map(([x, y]) => [x, y]);

/** The side one walks back to: the water of the floors on two brackets, the linen of the beds, and one great plain wall. */
function gable(b: Builder): void {
  const out = -Math.PI / 2;
  FLANK.forEach(({ at: [x, y, z], w, h }, k) => { b.at([x + 0.28, y, z], out, () => sash(b, w, h, { frame: HUE.door, lit: k ? 0.6 : 0.4 })); b.at([x, y - 0.02, z], out, () => { sill(b, w + 0.04, 0.34); shutters(b, w + 0.04, h + 0.02, HUE.door, k ? [0.1, 0.5] : [0.25, 0.08]); if (!k) b.at([0.05, 0, 0.12], 0, () => pot(b, 0.12, 0.18, HUE.tile, 'flower')); }); });
  b.at([-5.62, 4.3, -4.3], out, () => vigas(b, 4.3, 6, 0.38, 0.085, { color: BEAM, kind: 'wood' }));
  // The tank: down from the gutter of the roof, along the wall, to the tap where the garlic fills his can.
  for (const z of [-2.75, -3.45]) { timber(b, [-5.55, 2.58, z], [-6.62, 2.58, z], 0.13, 0.14, { color: BEAM, kind: 'wood' }); timber(b, [-5.72, 1.98, z], [-6.42, 2.55, z], 0.11, 0.11, { color: BEAM, kind: 'wood', ghost: true }); }
  b.at([-6.2, 2.65, -3.1], 0, () => {
    b.lathe([[0, 0], [0.44, 0], [0.47, 0.05], [0.45, 0.4], [0.46, 0.92], [0.42, 0.98], [0.22, 1.14], [0.07, 1.18], [0, 1.18]], 22, { color: HUE.copper, kind: 'copper', wear: 0.25 });
    for (const h of [0.1, 0.5, 0.88]) b.lathe([[0.45, h - 0.03], [0.49, h - 0.02], [0.49, h + 0.02], [0.45, h + 0.03]], 22, { color: 0x7a5a40, kind: 'copper', ghost: true });
  });
  main(b, [[-5.3, 4.72, -3.1], [-6.2, 4.72, -3.1], [-6.2, 3.75, -3.1]], 0.1, { every: 2 });
  main(b, [[-6.2, 2.7, -2.92], [-6.2, 2.3, -2.92], [-6.05, 2.3, -2.35], [-6.05, 0.75, -2.35], [-6.32, 0.75, -2.35]], 0.09, { every: 1.4 });
  b.at([-6.12, 1.5, -2.35], out, () => valve(b, 0.2, 0.14));
  b.at([-6.42, 0, -2.4], 0.3, () => watering(b, 1)); b.at([-6.2, 0, -1.72], 0, () => pot(b, 0.26, 0.42, HUE.tile, 'agave'));
  // The sheets of the day, on two arms.
  for (const z of [-4.35, -7.0]) timber(b, [-5.6, 2.42, z], [-6.45, 2.46, z], 0.08, 0.08, { color: BEAM, kind: 'wood', ghost: true });
  washing(b, [-6.38, 2.44, -4.38], [-6.38, 2.44, -6.96], ['cloth', 'shirt', 'sock', 'cloth'], 0.14, [0xf0e4c8, 0xb9583f, 0xd9b36a, 0x7d94a8]);
  b.at([-6.15, 0, -5.4], 0.2, () => { b.at([0, 0.24, 0], 0, () => planks(b, 0.5, 1.1, 0x9a7048, 0.17, 0.05)); for (const z of [-0.4, 0.4]) b.at([0, 0, z], 0, () => b.box(0.36, 0.2, 0.08, { color: BEAM, kind: 'wood', bevel: 0.01 })); });
}
/** It comes along the street, climbs, waits in the sun, and goes over every bed by a pierced gutter. */
function water(b: Builder): void {
  main(b, [[6, 1.9, -1.25], [5.85, 1.9, -1.25], [5.85, 3.9, -2.9], [2.9, 4.2, -3.2], [1.9, 5.0, -3.3]], 0.12, { every: 1.5 });
  b.at([1.5, 4.55, -3.4], 0, () => {
    for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) timber(b, [x, 0, z], [x * 0.9, 0.62, z * 0.9], 0.1);
    b.at([0, 0.62, 0], 0, () => { b.lathe([[0, 0], [0.55, 0], [0.58, 0.05], [0.56, 0.4], [0.57, 0.75], [0.52, 0.8], [0.25, 0.98], [0.08, 1.02], [0, 1.02]], 20, { color: HUE.copper, kind: 'copper', wear: 0.25 }); for (const h of [0.08, 0.7]) b.lathe([[0.57, h - 0.03], [0.605, h - 0.02], [0.605, h + 0.02], [0.57, h + 0.03]], 20, { color: 0x7a5a40, kind: 'copper', ghost: true }); });
  });
  b.at([1.5, 6.1, -3.5], 0.5, () => copperLeaf(b, 1.25, 0.95, { lift: 0.5, droop: 0.4, under: 0xb9744a })); b.at([1.5, 6.1, -3.5], -1.3, () => copperLeaf(b, 0.95, 0.8, { lift: 0.55, droop: 0.4, color: 0x8dbf9f, under: 0xa8683f }));
  // The gutter under the ceiling of the second gallery, a drop for each bed, and the ring one pulls at ten.
  b.tube([[1.5, 5.2, -2.75], [2.35, 5.0, -1.4], [2.35, 4.24, -1.3], [2.2, 4.14, -1.3], [-5.0, 4.05, -1.3]], 0.05, 8, { color: HUE.water, kind: 'metal', wear: 0.2, ghost: true });
  for (const x of [-3.55, -2.5, 0.43, 1.4]) b.tube([[x, 4.1, -1.3], [x, 3.92, -1.3]] as P3[], 0.022, 6, { color: HUE.brass, kind: 'metal', ghost: true });
  b.tube([[2.2, 4.12, -1.3], [2.2, 3.62, -1.28]], 0.008, 4, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([2.2, 3.56, -1.28], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0.05, -0.012], [0.066, 0], [0.05, 0.012]], 14, { color: HUE.hand, kind: 'metal', ghost: true }), Math.PI / 2));
  b.at([5.85, 1.55, -1.1], 0, () => valve(b, 0.2, 0.18));
  climber(b, [[-5.75, 0.1, -0.05], [-5.75, 1.3, -0.1], [-5.65, 2.5, 0.0], [-5.5, 3.4, -0.15], [-5.3, 4.3, -0.1], [-4.4, 4.5, -0.15]], { r: 0.26, hang: 0.6, flower: 0.25 });
  b.at([4.6, F2 - 0.42, 0.02], 0, () => { shelf(b, 0.1, 0.05); });
}
