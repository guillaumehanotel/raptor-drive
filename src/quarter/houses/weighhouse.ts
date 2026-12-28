import * as THREE from 'three';
import { tinted } from '../../architecture/clay/masonry';
import { archway, box, capsule, fuse, leaf, lathe, less, noise, outline, rect, type Flat } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { basket, bracket, crate, door, foliage, HUE, lantern, main, plaque, pot, roundLoaf, sack, sash, shutters, sill, timber, towel } from '../fittings';
import { bale, bowl, FALLEN, leafHeap, litter, rope, sieve, tallies, walls } from '../parts-b';
import type { House } from '../house';

const WALL: Look = { color: 0xe3ae93, wear: 0.12 }, FOOT: Look = { color: 0xa24a34, wear: 0.16 }, IN: Look = { color: 0xb4805a, wear: 0.18 };
const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.14, ghost: true }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.2, ghost: true }, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.12, ghost: true };
/** The silo: its middle, its radius, where the wood starts, where the hat does. */
const CX = 2.2, CZ = -1.95, R = 1.6, WOODEN = 2.35, HAT = 5.0;
/** The pivot of the balance, half its beam, how far it leans, how long its ropes are. */
const PIVOT: P3 = [-1.72, 1.95, 0.1], ARM = 1.16, LEAN = 0.29, HANG = 1.12;
/** A leaf with its ribs, on the sign. */
const LEAF: Flat[] = [less(leaf([-0.47, -0.16], [0.47, 0.16], 0.42), { box: [-0.5, -0.3, 0.5, 0.3], d: (x, y) => { const u = x * 0.947 + y * 0.322, v = -x * 0.322 + y * 0.947; let e = Math.max(Math.abs(v) - 0.013, u - 0.4, -0.52 - u); for (const c of [-0.24, -0.08, 0.08, 0.22]) { const s = u - c, w = Math.abs(v); e = Math.min(e, Math.max(Math.abs(s - w * 0.75) * 0.8 - 0.011, w - 0.15)); } return e; } })];

/**
 * Blanche, a pear, weighs what the trees have dropped and pays in bread. The weight in the other pan is alive: a sapling,
 * just, on the morning of the cut. It has grown for eleven years, and the balance leans. She says so to every client.
 */
export const house: House = {
  name: 'Dépôt de tombée', w: 8, deep: 6.2,
  draw(b: Builder): void { shell(b); silo(b); porch(b); balance(b); trade(b); },
  folk: [
    { who: 'pear', at: [-1.66, 0.36, -0.75], face: 0.12, act: 'talk', size: 1.12 },
    { who: 'garlic', at: [0.0, 0, 1.25], face: 0.7, act: 'sweep', holds: 'broom' },
  ],
};

function shell(b: Builder): void {
  const drum = lathe(outline([[0, -0.6], [R + 0.2, -0.6], [R + 0.17, 0], [R + 0.08, 0.7], [R + 0.03, 1.5], [R + 0.06, WOODEN - 0.12], [R + 0.02, WOODEN], [R - 0.3, WOODEN + 0.03], [0, WOODEN + 0.03]]));
  walls(b, {
    look: WALL, foot: { h: 0.5, look: FOOT, out: 0.04 }, reveal: IN, soft: 0.07, chips: 5, cell: 0.08, hand: 0.05,
    bodies: [{ w: 5.0, h: 3.75, d: 3.5, at: [-1.5, 0, -4.35], parapet: [0.42, 0.38], worn: 1, batter: 0.12, round: 0.24 }],
    more: [drum.at(CX, 0, CZ), box(1.5, 0.42, 0.7, 0.1).at(-3.0, 0, -2.45)],
    holes: [
      { flat: archway(1.08, 1.12, 0, 0, 0.5), at: [CX - 0.15, 0.92, CZ + R + 0.05], deep: 1.2, flare: 0.05 },
      { flat: archway(0.9, 1.9), at: [0.02, 0.02, -2.6], deep: 0.34 },
      { flat: rect(1.7, 1.5, 0, 0.75, 0.14), at: [-1.66, 0.5, -2.6], deep: 1.0, flare: 0.03 },
      { flat: rect(0.5, 0.42, 0, 0.21, 0.06), at: [-3.2, 1.35, -2.6], deep: 0.3 },
      { flat: rect(0.62, 0.36, 0, 0.18, 0.08), at: [-2.6, 3.12, -2.6], deep: 0.3 },
    ],
    scars: [{ at: [CX + 0.95, 0.75, CZ + 1.4], size: 0.85, tall: 0.8 }, { at: [CX - 1.0, 2.05, CZ + 1.3], size: 0.7, tall: 0.6 }, { at: [-3.7, 3.2, -2.6], size: 0.8, tall: 0.6 }],
  });
}

/** Staves with gaps: the leaves must breathe, and one sees how much is left. */
function silo(b: Builder): void {
  const level = 4.2, count = 30, tall = HAT - WOODEN + 0.12;
  b.at([CX, 0, CZ], 0, () => b.lathe([[R - 0.1, WOODEN - 0.05], [R - 0.1, level - 0.2], [R - 0.6, level + 0.1], [0, level + 0.25]], 26, { color: 0x8a5626, kind: 'straw', ghost: true }));
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2, hatch = a > 0.1 && a < 0.55, w = ((R * Math.PI * 2) / count) * 0.8, h = hatch ? 1.45 : tall + b.between(-0.03, 0.05), hue = b.random() < 0.16 ? 0x7f9c8f : b.random() < 0.3 ? 0x8a5a36 : b.random() < 0.5 ? 0xb09a80 : 0xa08a78;
    b.at([CX + Math.sin(a) * (R - 0.02), WOODEN - 0.04, CZ + Math.cos(a) * (R - 0.02)], a, () => b.at([0, h / 2, 0], 0, () => b.slab(rectangle(w * b.between(0.93, 1.05), h, 0.01), 0.055, { color: tinted(b, hue, 0.12), kind: 'wood', wear: 0.3, bevel: 0.012, soft: true, ghost: k % 3 > 0 }), 0, b.between(-0.012, 0.012)));
  }
  for (const [y, r] of [[2.6, 0.03], [3.45, 0.026], [4.55, 0.026]]) b.tube(Array.from({ length: 41 }, (_, k) => { const a = (k / 40) * Math.PI * 2; return [CX + Math.sin(a) * (R + 0.055), y + 0.012 * Math.sin(a * 3), CZ + Math.cos(a) * (R + 0.055)] as P3; }), r, 5, IRON, false);
  // They push through every gap, and out of the hatch.
  litter(b, 330, () => { const k = Math.floor(b.random() * count) + 0.5, a = (k / count) * Math.PI * 2, r = R - 0.03; return { at: [CX + Math.sin(a) * r, b.between(WOODEN, level), CZ + Math.cos(a) * r], turn: a + b.between(-0.7, 0.7), rise: b.between(-0.9, 0.5) }; }, 0.15);
  b.at([CX + 0.5, 3.92, CZ + R - 0.16], 0.31, () => { b.at([0, -0.05, -0.02], 0, () => leafHeap(b, 0.45, 0.42, 1.5, 0.15)); for (const s of [-1, 1]) timber(b, [s * 0.43, -0.2, 0.08], [s * 0.4, 1.08, 0.06], 0.09, 0.09, WOOD); timber(b, [-0.52, -0.14, 0.1], [0.52, -0.12, 0.1], 0.1, 0.1, WOOD); });
  // Its hat of palm, pushed askew by a wind of long ago.
  const straw = new THREE.Color(0xcaa662), dark = new THREE.Color(0x7d5f38), tone = new THREE.Color();
  const thatch = (u: number, v: number): P3 => { const a = u * Math.PI * 2, step = (v * 4) % 1, r = (R + 0.5) * (1 - v) ** 0.92 + 0.1 * (1 - step) * (v < 0.98 ? 1 : 0) + 0.05 * Math.sin(a * 11 + v * 7) * (1 - v), y = HAT - 0.12 + 1.75 * v ** 0.9 - 0.05 * (1 - step) + 0.05 * Math.sin(a * 3); return [CX + Math.sin(a) * r + 0.22 * v * v, y, CZ + Math.cos(a) * r + 0.1 * v]; };
  b.sheet(thatch, 40, 16, 0.12, { color: 0xb8945a, kind: 'straw', wear: 0.1 }, { color: 0x5f4527, kind: 'straw' }, (u, v) => tone.copy(dark).lerp(straw, 0.35 + 0.65 * ((v * 4) % 1) + 0.25 * Math.sin(u * 90)).getHex());
  for (let row = 0; row < 4; row++) for (let k = 0, n = b.far ? 14 : 96 - row * 20; k < n; k++) { const u = (k + b.random()) / n, a = u * Math.PI * 2, p = thatch(u, row / 4 + 0.004); b.blade([p[0], p[1] + 0.05, p[2]], a + b.between(-0.25, 0.25), b.between(-0.95, -0.55), b.between(0.34, 0.6), 0.09, 0.35, 0x9a7842, b.pick([0xd4b06c, 0xbf9854, 0xe2c78a]), 2); }
  b.at([CX + 0.24, HAT + 1.6, CZ + 0.1], 0, () => { b.tube(curve([[0, -0.1, 0], [0.02, 0.2, 0], [0.1, 0.42, 0.02]], 6), (t) => 0.07 * (1 - 0.7 * t), 7, { color: 0x8a6a3c, kind: 'straw', ghost: true }); b.tube(Array.from({ length: 9 }, (_, k) => [Math.cos(k * 1.4) * 0.075, 0.02 + k * 0.013, Math.sin(k * 1.4) * 0.075] as P3), 0.016, 5, { color: HUE.red, kind: 'cloth', ghost: true }); });
  // The jib: one bale is always on its way up.
  const tip: P3 = [CX + 0.78, HAT + 0.12, 0.85];
  timber(b, [CX + 0.4, HAT - 0.12, CZ + 0.6], tip, 0.15, 0.19, WOOD); timber(b, [CX + 0.62, 4.15, CZ + R - 0.1], [tip[0] - 0.05, tip[1] - 0.12, tip[2] - 0.55], 0.09, 0.11, WOOD);
  b.at([tip[0], tip[1] - 0.24, tip[2] - 0.12], 0, () => { b.lathe([[0.03, -0.045], [0.13, -0.05], [0.1, -0.015], [0.1, 0.015], [0.13, 0.05], [0.03, 0.045]], 16, { ...WOOD, color: 0x91603a }, Math.PI * 2); b.tube([[0, -0.07, 0], [0, 0.07, 0]], 0.022, 6, IRON); }, 0, Math.PI / 2);
  b.tube([[tip[0], tip[1], tip[2] - 0.12], [tip[0], tip[1] - 0.2, tip[2] - 0.12]], 0.016, 5, IRON);
  const x = tip[0], z = tip[2] - 0.01, top = tip[1] - 0.24, low = 3.28;
  b.tube([[x, top, z], [x, low + 0.62, z]], 0.014, 5, { color: 0xc9a86a, kind: 'straw', ghost: true });
  for (const s of [-1, 1]) b.tube([[x, low + 0.62, z], [x + s * 0.2, low + 0.4, z + s * 0.06]], 0.012, 4, { color: 0xc9a86a, kind: 'straw', ghost: true });
  b.at([x, low, z], 0.4, () => bale(b, 2), 0, 0.05);
  rope(b, [x, top, z - 0.22], [CX + 1.62, 1.15, CZ + 0.75], 0.12, 0.013, { color: 0xc9a86a, kind: 'straw' });
  b.at([CX - 0.15, 0.95, CZ + R - 0.45], 0, () => leafHeap(b, 0.52, 0.62, 1.2, 0.14));
  // The chute, then the sieve: whole leaves for the poor soil, dust for the seedlings.
  b.at([CX - 0.15, 1.0, CZ + R - 0.2], -0.12, () => {
    const pitch = 0.42, long = 1.3; b.at([0, 0, long / 2], 0, () => { b.box(0.72, 0.04, long, { ...WOOD, bevel: 0.01, color: 0x91603a }); for (const s of [-1, 1]) b.at([s * 0.37, 0.0, 0], 0, () => b.box(0.045, 0.25, long + 0.05, { ...WOOD, bevel: 0.012, soft: true, color: 0x7f5434 })); for (const [z, r] of [[-0.45, 0.33], [-0.08, 0.31], [0.3, 0.28]]) b.at([0, 0, z], z, () => leafHeap(b, r, 0.2, 1.3)); }, pitch);
  });
  b.at([CX - 0.42, 0, 0.98], 0.1, () => {
    for (const s of [-1, 1]) { for (const d of [-1, 1]) timber(b, [s * 0.4, 0, d * 0.28], [s * 0.36, 0.5, d * 0.03], 0.055, 0.06, WOOD); timber(b, [s * 0.38, 0.5, -0.44], [s * 0.38, 0.5, 0.44], 0.06, 0.07, WOOD); }
    b.at([0, 0.54, 0], 0.3, () => { sieve(b, 0.44, 0.075); b.at([0, 0.02, -0.1], 0, () => leafHeap(b, 0.3, 0.17, 1.6, 0.12)); }, 0.05);
    b.lathe([[0.36, 0], [0.24, 0.1], [0.1, 0.22], [0, 0.26]], 14, { color: 0x6a4527, kind: 'sand', ghost: true });
  });
}

/** Where the wind brings leaves too: a roof of poles and brush, and the last harvest drying on it. */
function porch(b: Builder): void {
  const forked = (x: number, z: number, h: number, lean: number) => b.clay(fuse(0.05, capsule([0, -0.4, 0], [lean * 0.5, h * 0.55, 0], 0.125, 0.105), capsule([lean * 0.5, h * 0.55, 0], [lean, h, 0], 0.105, 0.095), capsule([lean, h - 0.1, 0], [lean - 0.17, h + 0.26, 0], 0.08, 0.055), capsule([lean, h - 0.1, 0], [lean + 0.18, h + 0.24, 0], 0.08, 0.06)).at(x, 0, z).uneven(0.012, 0.2, 3), { color: 0x7d5636, kind: 'wood', wear: 0.2 }, { cell: 0.045, error: 0.006, care: 0.5 });
  forked(-3.72, -0.22, 2.36, 0.07); forked(0.34, -0.22, 2.34, -0.05);
  b.tube(curve([[-4.0, 2.56, -0.22], [-2.6, 2.5, -0.2], [-1.0, 2.49, -0.22], [0.66, 2.58, -0.23]], 14), (t) => 0.125 - 0.015 * t, 10, { ...WOOD, color: 0x7d5636, ghost: false });
  for (let k = 0; k < 10; k++) { const x = -3.8 + k * 0.47 + b.between(-0.04, 0.04); b.tube([[x, 2.78, -2.7], [x + b.between(-0.04, 0.04), 2.71, -1.3], [x + b.between(-0.05, 0.05), 2.64, 0.38 + b.between(-0.06, 0.12)]], (t) => 0.062 - 0.012 * t, 7, { ...WOOD, color: tinted(b, 0x7d5636, 0.12) }); }
  const top = (u: number, v: number): P3 => { const x = -3.98 + u * 4.75, z = -2.7 + v * 3.0; return [x, 2.76 - 0.08 * v + 0.98 * Math.sin(Math.min(1, v * 0.72 + 0.27) * Math.PI) ** 0.7 * Math.min(1, u * 5, (1 - u) * 5) ** 0.6 * (0.72 + 0.4 * noise(x * 1.1, 0, z * 1.1)) + 0.03 * noise(x * 6, 1, z * 6), z + 0.09 * noise(x * 5, 3, 0) * v]; };
  b.sheet((u, v) => top(1 - u, v), 24, 12, 0.03, { color: 0xb87a34, kind: 'straw' }, { color: 0x4d3522, kind: 'straw' }, (u, v) => new THREE.Color(0xa0602a).lerp(new THREE.Color(0xdca046), 0.5 + 0.5 * noise(u * 14, v * 9, 2)).getHex());
  litter(b, 900, () => { const u = b.random(), v = b.random() ** 0.55, p = top(u, v); return { at: p, turn: v > 0.93 ? b.between(-1.2, 1.2) : b.random() * 6.3, rise: v > 0.93 ? b.between(-1.1, 0.2) : b.between(-0.1, 0.9) }; }, 0.15);
  // Some of it has slid over the pipe.
  litter(b, 90, () => { const x = -0.85 + b.between(-0.75, 0.75) * b.random(), a = b.between(-0.9, 1.1); return { at: [x, 2.86 + Math.cos(a) * 0.18, 0.36 + Math.sin(a) * 0.18], turn: b.between(-1.2, 1.2), rise: a > 0.4 ? b.between(-1.1, -0.2) : b.between(-0.1, 0.7) }; }, 0.15);
  // A rake forgotten up there; the ladder has a rung less every year.
  b.at([-2.3, 3.6, -0.9], 0.7, () => { b.tube([[0, 0.05, -0.9], [0, 0.12, 0.85]], 0.02, 6, { ...WOOD, color: 0xa8733c }); b.tube([[-0.24, 0.1, 0.86], [0.24, 0.12, 0.86]], 0.024, 6, WOOD); for (let k = 0; k < 7; k++) b.tube([[-0.21 + k * 0.07, 0.11, 0.86], [-0.23 + k * 0.076, 0.0, 0.95]], 0.009, 4, IRON); });
  const at = (s: number, t: number): P3 => [-3.42 + s * (0.21 - 0.03 * t), 3.2 * t, 1.22 - 0.6 * t];
  for (const s of [-1, 1]) b.tube([at(s, 0), at(s, 0.5), at(s, 1)], 0.033, 7, { ...WOOD, color: 0x9a7048 });
  for (let k = 0; k < 9; k++) if (k !== 5) { const t = 0.08 + k * 0.105; b.tube([at(-1.1, t), at(1.1, t + (k === 6 ? -0.02 : 0))], 0.02, 6, { ...WOOD, color: 0x9a7048 }); }
  // The main of the street rests on the beams, then goes down beside the silo: a tap to wash the sieves.
  main(b, [[-4.0, 2.86, 0.36], [0.62, 2.86, 0.36], [0.62, -0.2, 0.36]], 0.165, { every: 2.0 });
  b.at([0.62, 0.86, 0.52], 0, () => { b.lathe([[0.045, 0], [0.05, 0.02], [0.036, 0.03], [0.036, 0.1], [0, 0.11]], 10, BRASS); }, Math.PI / 2);
  b.tube(curve([[0.62, 0.86, 0.58], [0.62, 0.86, 0.68], [0.62, 0.8, 0.72], [0.62, 0.74, 0.72]], 8), 0.028, 8, BRASS);
  b.at([0.62, 0.92, 0.62], 0, () => { b.tube([[-0.07, 0, 0], [0.07, 0, 0]], 0.014, 6, { color: HUE.hand, kind: 'metal', ghost: true }); b.tube([[0, -0.04, 0], [0, 0, 0]], 0.012, 5, BRASS); });
  b.at([0.66, 0, 0.78], 0, () => { b.lathe([[0.2, 0], [0.24, 0.02], [0.29, 0.26], [0.31, 0.27], [0.31, 0.3], [0.28, 0.3], [0.26, 0.24], [0, 0.22]], 18, { color: 0x9a9088, kind: 'metal', wear: 0.2 }); b.at([0, 0.235, 0], 0, () => b.slabRound(0.255, { color: 0x3f8f98, kind: 'water', ghost: true, front: true, bevel: 0 })); });
  b.lamp([CX - 0.15, 1.7, CZ + 0.9], 3.2, 0.55); // the leaves of the silo keep the warmth of the day
  b.at([-0.55, 2.46, -0.95], 0, () => lantern(b, 0.14, 0.95, 1, 7));
  b.at([CX - 0.98, 3.95, CZ + 1.33], -0.25, () => bracket(b, 1.35, () => plaque(b, 0.98, 0.62, 0x4f6b3a, LEAF)));
}

function balance(b: Builder): void {
  const [x, y, z] = PIVOT, ropes: Look = { color: 0xc9a86a, kind: 'straw', ghost: true };
  // An iron stirrup under the beam of the porch, and the dial whose middle has long been a memory.
  for (const s of [-1, 1]) b.tube([[x + s * 0.05, 2.5, z - 0.2], [x + s * 0.05, 2.42, z + 0.01], [x + s * 0.05, y - 0.03, z]], 0.018, 6, IRON);
  b.at([x, y, z + 0.1], 0, () => {
    b.slab([...Array.from({ length: 17 }, (_, k) => { const a = 0.45 + (k / 16) * (Math.PI - 0.9); return [Math.cos(a) * 0.46, Math.sin(a) * 0.46] as [number, number]; }), ...Array.from({ length: 17 }, (_, k) => { const a = Math.PI - 0.45 - (k / 16) * (Math.PI - 0.9); return [Math.cos(a) * 0.34, Math.sin(a) * 0.34] as [number, number]; })], 0.014, { ...BRASS, bevel: 0.004 });
    for (let k = -3; k <= 3; k++) b.at([Math.sin(k * 0.3) * 0.4, Math.cos(k * 0.3) * 0.4, 0.014], -0, () => b.lathe([[0.016, 0], [0.012, 0.01], [0, 0.012]], 7, { ...IRON, color: k ? HUE.iron : HUE.red }), Math.PI / 2);
    b.at([0, 0, 0.03], 0, () => { b.slab([[-0.022, 0], [0.022, 0], [0.004, 0.44], [-0.004, 0.44]], 0.012, { ...IRON, bevel: 0.002 }); b.lathe([[0.05, -0.12], [0.05, 0.02], [0.03, 0.035], [0, 0.04]], 10, BRASS); }, 0, LEAN);
  });
  const ends = [-1, 1].map((s) => [x + s * ARM * Math.cos(LEAN), y - 0.02 + s * ARM * Math.sin(LEAN), z] as P3);
  b.clay(fuse(0.02, capsule([-ARM, 0, 0], [0, 0.03, 0], 0.055, 0.1), capsule([0, 0.03, 0], [ARM, 0, 0], 0.1, 0.055)).uneven(0.006, 0.2, 3).at(x, y, z, 0, 0, LEAN), { color: 0xb57f4a, kind: 'wood', wear: 0.12, ghost: true }, { cell: 0.035, error: 0.004, care: 0.5 });
  for (const [k, end] of ends.entries()) b.at(end, 0, () => {
    b.tube(Array.from({ length: 13 }, (_, n) => { const a = (n / 12) * Math.PI * 2; return [0, -0.02 + Math.cos(a) * 0.06, Math.sin(a) * 0.06] as P3; }), 0.013, 5, IRON);
    for (let n = 0; n < 3; n++) { const a = n * 2.094 + 0.5; b.tube([[0, -0.08, 0], [Math.sin(a) * 0.43, -HANG + 0.05, Math.cos(a) * 0.43]], 0.012, 5, ropes); }
    b.at([0, -HANG, 0], 0, () => {
      b.lathe([[0, 0], [0.3, 0.005], [0.42, 0.045], [0.46, 0.1], [0.445, 0.105], [0.4, 0.06], [0, 0.03]], 26, { color: k ? 0xb98a3a : 0x8f6a52, kind: k ? 'metal' : 'copper', wear: 0.18 });
      if (k) b.at([0, 0.04, 0], 0, () => leafHeap(b, 0.42, 0.42, 1.6, 0.14));
      else sapling(b);
    });
  });
}
/** The weight: it was a hand high when it was right. */
function sapling(b: Builder): void {
  b.lathe([[0.2, 0.03], [0.26, 0.05], [0.31, 0.24], [0.33, 0.25], [0.33, 0.3], [0.29, 0.3], [0.27, 0.26], [0, 0.27]], 20, { color: 0x3f6f9a, kind: 'terracotta', wear: 0.16 });
  const trunk = curve([[0, 0.24, 0], [0.05, 0.42, 0.02], [-0.03, 0.6, 0], [0.04, 0.8, 0.02]], 12);
  b.tube(trunk, (t) => 0.062 - 0.026 * t, 8, { color: 0x7a5a3c, kind: 'wood', ghost: true });
  for (const [dx, dy, dz] of [[0.24, 0.98, 0.1], [-0.24, 0.94, 0.06], [0.02, 1.1, -0.14]]) b.tube(curve([[0.03, 0.74, 0.02], [dx * 0.6, 0.86, dz * 0.5], [dx, dy, dz]], 6), (t) => 0.03 - 0.016 * t, 6, { color: 0x7a5a3c, kind: 'wood', ghost: true });
  foliage(b, [{ at: [0.32, 1.0, 0.1], r: 0.27 }, { at: [-0.34, 1.02, 0.08], r: 0.29 }, { at: [0.02, 1.16, -0.05], r: 0.32 }, { at: [0.02, 0.98, 0.22], r: 0.24 }, { at: [-0.12, 1.36, 0.05], r: 0.22 }], { leaf: 0.135, thick: 2.3, low: 0x5f8038, high: 0xaecb4c });
  // Its roots have gone over the rim, looking for the ground.
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; b.tube(curve([[Math.sin(a) * 0.2, 0.28, Math.cos(a) * 0.2], [Math.sin(a) * 0.345, 0.3, Math.cos(a) * 0.345], [Math.sin(a) * 0.4, 0.12, Math.cos(a) * 0.4], [Math.sin(a + 0.2) * 0.47, 0.08, Math.cos(a + 0.2) * 0.47], [Math.sin(a + 0.3) * 0.49, -b.between(0.08, 0.2), Math.cos(a + 0.3) * 0.49]], 10), (t) => 0.018 * (1 - 0.7 * t), 5, { color: 0xc9b28c, kind: 'wood', ghost: true }); }
}

function trade(b: Builder): void {
  b.at([-1.66, 0, -0.75], 0.06, () => crate(b, 0.72, 0.52, 0.36)); // what Blanche stands on
  b.at([0.02, 0.02, -2.9], 0, () => door(b, 0.84, 1.86, 0x6d8a5a, { ajar: 0.35 }));
  // Bales: in the wall, on the bench, as they come.
  for (const [x, y, z, k, a] of [[-2.15, 0.5, -3.1, 0, 0.05], [-1.42, 0.5, -3.15, 1, -0.08], [-2.0, 0.9, -3.15, 2, 0.1], [-1.3, 0.9, -3.12, 0, -0.02], [-1.75, 1.3, -3.2, 1, 0.12], [-3.3, 0.42, -2.42, 1, 0.1], [-2.68, 0.42, -2.45, 0, -0.12], [-3.05, 0.82, -2.45, 2, 0.05], [-3.5, 0, -1.5, 2, 1.4], [-3.46, 0.4, -1.52, 0, 1.6], [-3.52, 0, -0.95, 1, 1.5], [3.35, 0, 0.35, 0, -0.5]] as const) b.at([x, y, z], a, () => bale(b, k), b.between(-0.02, 0.02), b.between(-0.02, 0.02));
  b.at([-3.2, 1.35, -2.88], 0, () => sash(b, 0.5, 0.42, { lit: 0.6, frame: 0x6d8a5a })); b.at([-3.2, 1.34, -2.6], 0, () => sill(b, 0.5, 0.34, FOOT));
  b.at([-2.6, 3.12, -2.88], 0, () => sash(b, 0.62, 0.36, { lit: 0.45, frame: 0x6d8a5a, bars: [3, 1] })); b.at([-2.6, 3.1, -2.6], 0, () => { sill(b, 0.62, 0.34, FOOT); shutters(b, 0.66, 0.38, 0x6d8a5a, [0.2, 0.05]); });
  b.at([-0.62, 1.95, -2.58], 0, () => tallies(b, 0.62, 9)); b.at([-2.72, 2.22, -2.58], 0, () => tallies(b, 0.7, 8));
  // Three sieves on the silo, from the coarse one to the fine one.
  for (const [a, y, r, m] of [[0.62, 1.72, 0.29, 0.06], [0.98, 1.98, 0.17, 0.03], [1.02, 1.38, 0.22, 0.04]] as const) { const own = R + 0.07; b.at([CX + Math.sin(a) * own, y, CZ + Math.cos(a) * own], a, () => sieve(b, r, m), Math.PI / 2); }
  // What it is paid with: bread from next door, in a basket under a cloth.
  b.at([-0.5, 0, -1.35], 0.3, () => { b.lathe([[0.2, 0], [0.22, 0.03], [0.19, 0.3], [0.24, 0.5], [0.22, 0.52], [0, 0.52]], 14, { color: 0x8d6a48, kind: 'wood', wear: 0.2 }); b.at([0, 0.52, 0], 0, () => basket(b, 0.23, 0.16, () => { for (const [x, z] of [[-0.09, 0], [0.09, 0.05], [0, -0.09]]) b.at([x, 0, z], x * 20, () => roundLoaf(b)); })); });
  b.at([-1.38, 0.31, -0.6], 0, () => bowl(b, 0.08, HUE.ivory, HUE.wheat));
  // Those who come at night leave theirs in line.
  for (const [x, z, r, k] of [[-2.35, 0.55, 0.23, 0], [-1.9, 0.78, 0.18, 1], [1.05, 0.62, 0.2, 2]] as const) b.at([x, 0, z], k, () => basket(b, r, r * 1.1, () => leafHeap(b, r * 0.95, r * 0.6, 2, 0.12)));
  b.at([2.75, 0, 0.25], 0.2, () => sack(b, 0.56, 0xb99a6c, 0x6a4527)); b.at([3.1, 0, 0.72], 0.9, () => sack(b, 0.42, 0xcbb187, 0x8a5a26));
  b.at([3.72, 0, -0.55], 0, () => pot(b, 0.24, 0.42, 0x9c5a3a, 'herb'));
  b.at([-3.72, 1.55, -0.1], 0.1, () => towel(b, 0.3, 0.42));
  litter(b, 230, () => { const a = b.random(), x = a < 0.6 ? CX - 0.4 + b.between(-1, 1) * b.random() * 1.1 : b.between(-3.6, 0.5), z = a < 0.6 ? 0.95 + b.between(-0.7, 0.7) * b.random() : b.between(-1.6, 1.1); return { at: [x, 0.025, z], turn: b.random() * 6.3, rise: b.between(-0.05, 0.3) }; }, 0.12);
}
