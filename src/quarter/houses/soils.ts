import { stone, tinted } from '../../architecture/clay/masonry';
import { archway, box, ellipsoid, fuse, rect, round, type Flat } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { basket, climber, door, flange, foliage, HUE, jug, lantern, main, plaque, pot, sack, sail, sash, shelf, shutters, sill, timber, towel } from '../fittings';
import { bowl, core, earthCone, hat, ladle, pegs, rootSock, tallies, walls } from '../parts-b';
import type { House } from '../house';
import * as THREE from 'three';

const WALL: Look = { color: 0xe2a565, wear: 0.14 }, FOOT: Look = { color: 0xa04c34, wear: 0.16 }, IN: Look = { color: 0xf0d2a0, wear: 0.14 }, HIGH: Look = { color: 0xeabf8a, wear: 0.14 };
const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.14, ghost: true }, GREEN = 0x4f6b3a, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.12, ghost: true };
/** The eight earths of the town, from the richest to the poorest; the order never changes. */
const EARTHS = [0x3d2c27, 0x6d4630, 0x9c4a30, 0xc4703a, 0xd29b45, 0x8d8a63, 0x8a6470, 0xe0cba4];
const BEAM = 2.12;

/**
 * Nobody can afford a sack of home any more. So one comes in the evening, takes off one's shoes, and stands for as long
 * as a pinch of sand lasts in a dish of the earth one was born in. The same bean, sown the same day in the eight earths,
 * grows on the parapet: it tells the truth about the goods, and Basile has never moved the last pot.
 */
export const house: House = {
  name: 'Épicerie de terres', w: 8, deep: 6,
  draw(b: Builder): void { shell(b); stall(b); tasting(b); within(b); above(b); },
  folk: [
    { who: 'potato', at: [-1.3, 0.5, -1.3], face: 0.18, act: 'talk', size: 1.12 },
    { who: 'mushroom.3', at: [2.02, 0.2, 0.42], face: -0.35, act: 'sleep' },
    { who: 'carrot.2', at: [3.35, 0, 0.75], face: -1.2, act: 'stand' },
  ],
};

function shell(b: Builder): void {
  walls(b, {
    look: WALL, foot: { h: 0.42, look: FOOT, out: 0.04 }, reveal: IN, soft: 0.07, chips: 5, cell: 0.095, hand: 0.05,
    bodies: [
      { w: 8.0, h: 2.75, d: 5.6, at: [0, 0, -2.95], parapet: [0.16, 0.4], worn: 1, batter: 0.06, round: 0.2 },
      { w: 3.2, h: 4.3, d: 3.6, at: [-2.25, 0, -3.35], parapet: [0.3, 0.4], worn: 1, batter: 0.06, round: 0.22 },
    ],
    more: [box(0.62, 2.2, 0.36, 0.14).at(-3.68, 0, -0.1), box(0.8, 1.5, 0.4, 0.16).at(3.62, 0, -0.1), box(1.7, 0.55, 0.42, 0.2).at(-3.1, 2.6, -0.32)],
    holes: [
      { flat: rect(6.55, BEAM + 0.16, 0, (BEAM + 0.16) / 2, 0.1), at: [-0.05, 0.02, -0.15], deep: 3.3, flare: 0.01 },
      { flat: archway(0.86, 1.8), at: [2.45, 0.02, -3.35], deep: 0.5 },
      { flat: round(0.42), at: [-2.35, 3.5, -1.55], deep: 0.34 },
      { flat: rect(0.5, 0.62, 0, 0.31, 0.06), at: [-3.85, 3.1, -3.4], yaw: -Math.PI / 2, deep: 0.3 },
      { flat: archway(0.72, 1.35), at: [-0.65, 2.72, -3.3], yaw: Math.PI / 2, deep: 0.3 },
    ],
    scars: [{ at: [3.7, 1.5, -0.15], size: 0.7, tall: 0.75 }, { at: [-1.1, 2.72, -0.15], size: 0.9, tall: 0.45 }, { at: [-3.35, 3.95, -1.55], size: 0.7, tall: 0.6 }, { at: [-3.85, 0.5, 0.05], size: 0.6, tall: 0.6 }],
  }, [{ in: box(7, 2.3, 3.6).at(0, 0, -1.95), look: IN }, { in: box(4, 3, 4.4).at(-2.25, 2.8, -3.35), look: HIGH }]);
  // A tree that was alive holds the lintel, not in the middle.
  timber(b, [-3.5, BEAM + 0.14, -0.2], [3.45, BEAM + 0.1, -0.18], 0.36, 0.26, { ...WOOD, color: 0x6f4a30 });
  b.at([1.12, 0, -0.2], 0, () => { b.tube(curve([[0.05, -0.1, 0], [-0.03, 0.7, 0.02], [0.04, 1.5, 0], [0, BEAM, 0]], 14), (t) => 0.15 - 0.03 * t + 0.02 * Math.sin(t * 9), 11, { color: 0x7d5a3c, kind: 'wood', wear: 0.2 }); for (const s of [-1, 1]) b.tube(curve([[0, 1.45, 0], [s * 0.2, 1.78, 0], [s * 0.52, BEAM + 0.02, 0]], 8), (t) => 0.085 - 0.02 * t, 8, { color: 0x7d5a3c, kind: 'wood', ghost: true }); });
  for (let k = 0; k < 9; k++) b.at([-3.2 + k * 0.79, 2.42, 0], 0, () => b.tube([[0, 0, -3.2], [0, 0.0, 0.2 + b.between(0, 0.16)]], 0.075 * b.between(0.85, 1.15), 8, { ...WOOD, color: tinted(b, 0x6a462e, 0.12) }));
}

/** Three steps of old planks, then the cones, the wide ones in reach. */
function stall(b: Builder): void {
  const steps: [y: number, z: number, d: number][] = [[0.42, 0.42, 0.72], [0.72, -0.12, 0.62], [1.0, -0.6, 0.5]];
  for (const [y, z, d] of steps) {
    for (const x of [-3.05, -1.2, 0.62]) for (const s of [-1, 1]) timber(b, [x, 0, z + s * d * 0.36], [x, y - 0.03, z + s * d * 0.36], 0.08, 0.09, WOOD);
    for (let k = 0; k < 3; k++) b.at([-1.22 + b.between(-0.03, 0.03), y - 0.05, z + (k - 1) * (d / 3)], b.between(-0.006, 0.006), () => b.box(4.15 + b.between(-0.1, 0.08), 0.055, d / 3 - 0.012, { ...WOOD, color: tinted(b, 0x94653e, 0.12), bevel: 0.012 }));
  }
  // Cloth on the front, faded by hands.
  b.sheet((u, v) => [-3.24 + u * 4.05, 0.43 - 0.36 * (1 - v) + (v < 0.1 ? 0.02 * Math.sin(u * 60) : 0), 0.8 + 0.028 * Math.sin(u * 46) * (1.2 - v)], 44, 5, 0.012, { color: 0x7f9a55, kind: 'cloth', wear: 0.1, ghost: true }, undefined, (_, v) => (v < 0.2 ? 0xd9c48f : 0x7f9a55));
  const wide: [x: number, step: number, r: number, h: number, earth: number][] = [[-2.72, 0, 0.36, 0.5, 2], [-1.82, 0, 0.33, 0.42, 4], [-0.98, 0, 0.36, 0.52, 0], [-0.12, 0, 0.32, 0.4, 5], [-2.3, 1, 0.31, 0.5, 7], [-1.35, 1, 0.29, 0.44, 3], [-0.42, 1, 0.31, 0.52, 6], [0.42, 1, 0.27, 0.38, 1]];
  for (const [x, step, r, h, earth] of wide) b.at([x, steps[step][0], steps[step][1] + 0.02], b.between(0, 0.8), () => {
    if (earth % 3 === 0) b.lathe([[r + 0.02, 0], [r + 0.07, 0.02], [r + 0.09, 0.1], [r + 0.07, 0.115], [r + 0.04, 0.06], [0, 0.05]], 26, { color: 0x9a6a3e, kind: 'wood', wear: 0.16 });
    else if (earth % 3 === 1) b.lathe([[r - 0.04, 0], [r + 0.04, 0.03], [r + 0.08, 0.085], [r + 0.06, 0.095], [r, 0.05], [0, 0.045]], 26, { color: 0xb98848, kind: 'metal', wear: 0.2 });
    else for (let k = 0; k < 3; k++) b.tube(Array.from({ length: 25 }, (_, n) => { const a = (n / 24) * Math.PI * 2; return [Math.sin(a) * (r + 0.035 + k * 0.014), 0.025 + k * 0.036, Math.cos(a) * (r + 0.035 + k * 0.014)] as P3; }), 0.021, 5, { color: tinted(b, 0xb98848, 0.1), kind: 'straw', ghost: true }, false);
    b.at([0, 0.04, 0], 0, () => earthCone(b, r, h, EARTHS[earth], earth === 0 || earth === 3 ? 0.9 : b.between(0, 0.45)));
  });
  // The small stock on the last step: jars, dishes, a pinch for a child.
  for (const [x, r, h, hue, earth] of [[-2.95, 0.12, 0.26, 0x3f6f9a, 1], [-2.62, 0.09, 0.18, 0xe0cba4, 2], [-2.24, 0.13, 0.3, 0xb5694a, 4], [-1.93, 0.08, 0.15, 0x3f8f83, 0], [-0.55, 0.12, 0.24, 0xe0cba4, 6], [-0.02, 0.14, 0.32, 0x9a5a3a, 5], [0.34, 0.09, 0.17, 0x3f6f9a, 3], [0.6, 0.1, 0.22, 0xcfa05a, 7]] as const) b.at([x, 1.0, -0.58], 0, () => { b.lathe([[r * 0.7, 0], [r, h * 0.3], [r * 0.95, h * 0.75], [r * 0.7, h], [r * 0.78, h + 0.02], [r * 0.6, h + 0.02], [0, h - 0.01]], 16, { color: hue, kind: 'terracotta', wear: 0.12 }); b.at([0, h - 0.01, 0], 0, () => earthCone(b, r * 0.62, r * 0.7, EARTHS[earth])); });
  // One ladle for the eight of them, on a rope from the beam: it goes everywhere, and never home with anyone.
  const hook: P3 = [-1.15, BEAM + 0.02, 0.06], grip: P3 = [-0.62, 1.52, 0.38];
  b.tube(curve([hook, [hook[0] + 0.03, 1.8, 0.14], [hook[0] + 0.2, 1.58, 0.3], grip], 10), 0.012, 5, { color: 0xc9a86a, kind: 'straw', ghost: true });
  b.at([-0.92, 0.86, 0.45], 0.5, () => ladle(b, 0.72, 0.11), 0.08, -0.38);
  // Small ones, stuck where they were left.
  for (const [x, y, z, a] of [[-2.66, 0.72, 0.5, 0.4], [-0.1, 0.68, 0.48, -0.5], [-2.24, 1.06, -0.05, 0.3]] as const) b.at([x, y, z], a, () => { b.tube([[0, -0.05, 0], [0.02, 0.2, 0.02]], 0.014, 6, { color: 0xa8733c, kind: 'wood', ghost: true }); b.at([0.02, 0.21, 0.02], 0, () => b.lathe([[0.02, -0.01], [0.024, 0.012], [0, 0.026]], 8, { color: 0xa8733c, kind: 'wood', ghost: true })); }, 0.35, -0.3);
}

/** Eight dishes in a trough of stone, a rail to hold, a rill to rinse one's feet. */
function tasting(b: Builder): void {
  b.at([2.28, 0, 0.36], 0, () => {
    b.at([0, -0.05, 0], 0, () => stone(b, 1.75, 0.2, 1.02, { color: 0xc4a47a, kind: 'stone', wear: 0.12 }, { bites: 7, deep: 0.06, round: 0.05 }));
    [[-0.62, 0.24, 2], [-0.62, -0.24, 0], [-0.2, 0.26, 4], [-0.2, -0.22, 3], [0.22, 0.24, 7], [0.22, -0.24, 1], [0.63, 0.25, 5], [0.63, -0.22, 6]].forEach(([x, z, earth], k) => b.at([x, 0.145, z], 0, () => {
      b.lathe([[0.17, 0], [0.195, 0.02], [0.2, 0.065], [0.185, 0.07], [0.17, 0.04], [0, 0.035]], 20, { color: k % 3 ? 0xa85a3c : 0x3f6f9a, kind: 'terracotta', wear: 0.14 });
      // Two feet have left their mark, toes and all.
      b.clay(fuse(0, ellipsoid(0.172, 0.022, 0.172).at(0, 0.04, 0)).uneven(0.006, 0.07, k), { color: EARTHS[earth], kind: 'sand', wear: 0.1, ghost: true }, { cell: 0.035, error: 0.004, care: 0.2, floor: 0.036 });
      for (const s of [-1, 1]) { b.at([s * 0.055, 0.0625, 0], 0, () => b.slabRound(0.034, { color: new THREE.Color(EARTHS[earth]).multiplyScalar(0.55).getHex(), kind: 'sand', ghost: true, front: true, bevel: 0 })); }
    }));
    // The rail, polished by those who did not want to let go.
    for (const x of [-0.8, 0.82]) b.tube([[x, 0.1, -0.46], [x + 0.01, 0.62, -0.47], [x, 1.02, -0.46]], 0.032, 8, { ...WOOD, color: 0x7f5434 });
    b.tube(curve([[-0.94, 1.03, -0.46], [-0.2, 1.0, -0.45], [0.4, 1.01, -0.46], [0.96, 1.04, -0.46]], 10), 0.04, 9, { ...WOOD, color: 0xc08a50 });
    b.at([0.55, 1.0, -0.4], 0.05, () => towel(b, 0.32, 0.5, HUE.linen, 0x4f6b3a)); b.at([-0.6, 1.0, -0.4], 0, () => rootSock(b, 0xb5553a, 0xe6cf9c, 0.9)); b.at([-0.44, 1.0, -0.4], 0.2, () => rootSock(b, 0xb5553a, 0xe6cf9c, 0.9));
    // The hourglass: a pinch of sand, one coin.
    b.at([0.02, 1.02, -0.46], 0, () => { b.lathe([[0.075, 0], [0.075, 0.018], [0, 0.018]], 12, { ...WOOD, color: 0x8a5a36 }); b.lathe([[0.055, 0.02], [0.062, 0.07], [0.012, 0.13], [0.062, 0.19], [0.055, 0.24]], 14, { color: 0xbfd6cf, kind: 'glass', ghost: true }); b.lathe([[0.05, 0.022], [0.045, 0.045], [0, 0.085]], 12, { color: EARTHS[4], kind: 'sand', ghost: true }); b.lathe([[0, 0.24], [0.075, 0.24], [0.075, 0.258], [0, 0.258]], 12, { ...WOOD, color: 0x8a5a36 }); for (let k = 0; k < 3; k++) b.tube([[Math.sin(k * 2.1) * 0.066, 0.015, Math.cos(k * 2.1) * 0.066], [Math.sin(k * 2.1) * 0.066, 0.245, Math.cos(k * 2.1) * 0.066]], 0.006, 5, { ...WOOD, color: 0x8a5a36 }); });
  });
  // The main comes down the corner, a tap fills the basin where feet are rinsed; the water keeps the colour of all of them.
  main(b, [[3.1, 2.98, 0.2], [3.86, 2.98, 0.2], [3.86, -0.3, 0.2]], 0.15, { every: 1.6 });
  b.at([3.1, 2.98, 0.2], 0, () => flange(b, [0, 0, 0], new THREE.Vector3(1, 0, 0), 0.15, { color: HUE.water, kind: 'metal' }));
  b.at([3.74, 0.74, 0.42], 0, () => { b.tube(curve([[0.1, 0, -0.1], [0.04, 0, 0.06], [-0.02, -0.04, 0.12], [-0.02, -0.1, 0.12]], 8), 0.026, 8, BRASS); b.tube([[-0.05, 0.09, 0.02], [0.11, 0.09, 0.02]], 0.013, 6, { color: HUE.hand, kind: 'metal', ghost: true }); b.tube([[0.03, 0.0, 0.02], [0.03, 0.09, 0.02]], 0.011, 5, BRASS); });
  b.at([3.68, 0, 0.62], 0, () => { b.lathe([[0.24, 0], [0.3, 0.03], [0.34, 0.24], [0.36, 0.25], [0.36, 0.29], [0.32, 0.29], [0.3, 0.22], [0, 0.2]], 22, { color: 0xb5694a, kind: 'terracotta', wear: 0.2 }); b.at([0, 0.225, 0], 0, () => b.slabRound(0.305, { color: 0x8a6a48, kind: 'water', ghost: true, front: true, bevel: 0 })); });
  // Whose shoes? He has been standing here since noon.
  for (const [x, z, a] of [[1.62, 1.06, 0.2], [1.84, 1.1, -0.15]] as const) b.at([x, 0, z], a, () => b.clay(fuse(0.03, ellipsoid(0.075, 0.05, 0.12).at(0, 0.05, 0.03), box(0.12, 0.1, 0.11, 0.04).at(0, 0.02, -0.06)), { color: 0x6b3f2a, kind: 'cloth', wear: 0.16, ghost: true }, { cell: 0.03, error: 0.004, care: 0.3, floor: 0 }));
}

function within(b: Builder): void {
  // Hams of ground: each valley with its layers, from the pebble to the grass.
  timber(b, [-3.2, 2.2, -1.05], [0.95, 2.2, -1.05], 0.08, 0.09, WOOD);
  const lands: number[][] = [[7, 4, 3, 1, 0], [5, 7, 2, 0], [6, 2, 3, 4], [7, 5, 1, 1, 0], [3, 2, 1], [4, 7, 6, 0], [2, 4, 1]];
  lands.forEach((own, k) => b.at([-2.95 + k * 0.56 + b.between(-0.05, 0.05), 2.18, -1.05], b.between(-0.4, 0.4), () => core(b, own.map((n) => EARTHS[n]), b.between(0.42, 0.72), b.between(0.075, 0.1))));
  // Drawers of samples along the back, one left open.
  b.at([-1.35, 0, -3.18], 0, () => {
    b.box(3.4, 0.9, 0.4, { ...WOOD, color: 0x6f4a30, bevel: 0.02, ghost: false });
    for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) { const out = (row === 1 && k === 4) ? 0.16 : b.random() < 0.2 ? 0.05 : 0.012; b.at([-1.44 + k * 0.48, 0.06 + row * 0.28, 0.12 + out], 0, () => { b.box(0.43, 0.24, 0.2, { ...WOOD, color: tinted(b, [0x94653e, 0x7f8a52, 0xa8733c][(k + row) % 3], 0.1), bevel: 0.012 }); b.at([0, 0.12, 0.11], 0, () => b.lathe([[0.014, 0], [0.026, 0.018], [0, 0.03]], 8, BRASS), Math.PI / 2); }); }
    b.at([-0.9, 0.9, 0], 0, () => jug(b, 0.32)); b.at([-1.35, 0.9, 0.02], 0, () => bowl(b, 0.13, 0xe0cba4, EARTHS[2])); b.at([0.2, 0.9, 0], 0, () => pot(b, 0.13, 0.2, 0xb5694a, 'herb')); b.at([1.3, 0.9, 0.02], 0, () => { for (let k = 0; k < 4; k++) b.at([0, k * 0.045, 0], 0, () => bowl(b, 0.14 - k * 0.008, 0xa85a3c)); });
  });
  b.at([-1.3, 1.45, -3.55], 0, () => shelf(b, 2.9, 0.34));
  for (let k = 0; k < 11; k++) { const h = b.between(0.16, 0.34); b.at([-2.6 + k * 0.265, 1.47, -3.4], 0, () => { b.lathe([[0.08, 0], [0.1, 0.02], [0.1, h * 0.8], [0.07, h], [0.075, h + 0.02], [0, h + 0.02]], 12, { color: EARTHS[(k * 3) % 8], kind: 'glass', ghost: true }); b.at([0, h + 0.015, 0], 0, () => b.lathe([[0.062, 0], [0.058, 0.035], [0, 0.04]], 9, { color: 0xb98a5a, kind: 'wood', ghost: true })); }); }
  b.at([2.45, 0.02, -3.62], 0, () => door(b, 0.8, 1.76, GREEN, { ajar: 0.7 }));
  b.at([-1.3, 0, -1.3], 0, () => stone(b, 0.9, 0.5, 0.6, { color: 0xa5855c, kind: 'stone', wear: 0.12 })); // what Basile stands on
  for (const [x, z, h, c, e] of [[0.55, -1.5, 0.62, 0xb99a6c, 0], [1.6, -1.25, 0.5, 0xcbb187, 2], [2.0, -1.7, 0.68, 0xb99a6c, 4], [3.0, -1.0, 0.56, 0xc9ab7c, 1], [2.82, -1.62, 0.44, 0xcbb187, 7]] as const) b.at([x, 0, z], x, () => sack(b, h, c, EARTHS[e]));
  b.at([3.12, 1.62, -1.5], -Math.PI / 2, () => pegs(b, 0.9, 3, (k) => (k === 1 ? b.at([0, -0.06, 0.02], 0, () => hat(b, 0.2, 0x8a6a3c, 0x4f6b3a)) : towel(b, 0.24, 0.4, HUE.linen, 0x9c4a30))));
  b.at([0.55, 1.95, -3.32], 0, () => tallies(b, 0.6, 7));
  b.at([-2.85, 2.38, 0.24], 0, () => lantern(b, 0.12, 0.8, 0.8, 4.5));
  b.at([-0.35, 2.3, -0.75], 0, () => lantern(b, 0.18, 0.95, 1, 7)); b.at([2.35, 2.3, -0.7], 0, () => lantern(b, 0.32, 0.85, 0.8, 5));
}

/** The same bean in the eight earths. */
function above(b: Builder): void {
  const tall = [1.12, 0.84, 0.98, 0.56, 0.4, 0.46, 0.2, 0];
  EARTHS.forEach((earth, k) => b.at([-0.36 + k * 0.445 + (k > 4 ? 0.05 : 0), 2.75 - (k > 4 ? 0.025 : 0), -0.34], 0, () => {
    b.lathe([[0.12, 0], [0.13, 0.015], [0.18, 0.25], [0.2, 0.255], [0.2, 0.3], [0.175, 0.3], [0.16, 0.26], [0, 0.26]], 18, { color: earth, kind: 'terracotta', wear: 0.12 });
    b.at([0, 0.255, 0], 0, () => earthCone(b, 0.16, 0.04, earth));
    const h = tall[k]; if (!h) { b.tube(curve([[0, 0.28, 0], [0.02, 0.38, 0], [0.09, 0.4, 0.02], [0.13, 0.33, 0.03]], 8), (t) => 0.011 * (1 - 0.5 * t), 5, { color: 0x9a7c48, kind: 'wood', ghost: true }); return; }
    b.tube([[0.03, 0.25, 0], [0.04, 0.34 + h, 0]], 0.011, 5, { color: 0xa8804c, kind: 'wood', ghost: true });
    b.tube(Array.from({ length: 12 }, (_, n) => { const t = n / 11, a = t * h * 15; return [0.035 + Math.sin(a) * 0.026, 0.27 + t * h, Math.cos(a) * 0.026] as P3; }), 0.01, 5, { color: 0x6f8a3c, ghost: true });
    foliage(b, Array.from({ length: Math.ceil(h * 4.4) }, (_, n) => ({ at: [0.03 + Math.sin(n * 2.3) * 0.07, 0.36 + n * 0.21, Math.cos(n * 2.3) * 0.06] as P3, r: 0.1 + 0.08 * h })), { leaf: 0.075 + 0.05 * h, thick: 1.5, low: k > 3 ? 0x7d7f3c : 0x4f6f34, high: k > 3 ? 0xc0b052 : 0x9cbb48 });
  }));
  b.at([-2.35, 3.5, -1.85], 0, () => sash(b, 0.8, 0.8, { lit: 0.6, round: 0.4 }));
  b.at([-3.6, 3.1, -3.4], -Math.PI / 2, () => { sash(b, 0.5, 0.62, { lit: 0.5 }); }); b.at([-3.88, 3.1, -3.4], -Math.PI / 2, () => { sill(b, 0.5); shutters(b, 0.54, 0.64, GREEN, [0.15, 0.4]); });
  b.at([-0.9, 2.72, -3.3], Math.PI / 2, () => door(b, 0.68, 1.32, GREEN, { ajar: 0.2 }));
  // The terrace: earth dries in trays before it is sieved, a cloth keeps the wind away.
  for (const [x, z, e, w] of [[0.55, -2.0, 2, 1.0], [1.8, -2.15, 5, 0.9], [2.9, -1.9, 7, 0.8]] as const) b.at([x, 2.6, z], b.between(-0.08, 0.08), () => { b.box(w, 0.09, 0.7, { ...WOOD, bevel: 0.012 }); b.at([0, 0.085, 0], 0, () => earthCone(b, 0.3, 0.13, EARTHS[e])); }, 0.05);
  for (const [x, z, h] of [[3.35, -1.15, 3.95], [3.45, -3.6, 4.1]] as const) b.tube(curve([[x, 2.6, z], [x + 0.05, 3.3, z], [x - 0.03, h, z]], 6), 0.045, 7, WOOD);
  sail(b, [[-0.72, 4.05, -1.75], [3.32, 3.92, -1.15], [3.42, 4.06, -3.6], [-0.72, 4.2, -4.3]], 0xd8c08c, 0.5);
  climber(b, [[-3.9, 0.1, 0.12], [-3.75, 1.2, 0.18], [-3.55, 2.2, 0.16], [-3.3, 2.85, 0.02], [-2.75, 3.0, -0.12]], { r: 0.24, hang: 0.5, flower: 0.0, thick: 0.9 });
  for (const z of [0.12, 0.62]) b.tube([[2.35, 2.42, z], [2.35, 2.24, z]], 0.012, 5, { color: HUE.iron, kind: 'metal', ghost: true });
  b.tube([[2.35, 2.43, -0.1], [2.35, 2.42, 0.78]], 0.05, 8, WOOD); b.at([2.35, 2.26, 0.37], 0, () => plaque(b, 0.98, 0.86, 0x6b4229, SIGN, 0xf2c46a, 'arch', 0x4f2a1c));
  b.at([-3.3, 0, 0.95], 0.4, () => basket(b, 0.2, 0.2, () => earthCone(b, 0.17, 0.12, EARTHS[2]))); b.at([1.2, 0, 0.62], 0, () => pot(b, 0.17, 0.3, 0xb5694a, 'agave'));
}
/** A cone with its layers. */
const SIGN: Flat[] = [{ box: [-0.46, -0.36, 0.46, 0.36], d: (x, y) => { const side = Math.max(Math.abs(x) * 0.8 + (y - 0.34) * 0.62, -0.3 - y); return Math.max(side, 0.022 - Math.abs(y + 0.1), 0.022 - Math.abs(y - 0.07)); } }];
