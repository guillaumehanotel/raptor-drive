import { adobe, boulder, stone, tinted } from '../architecture/clay/masonry';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { basket, crate, foliage, heap, jug, lantern, pot, sail, sheaf, towel } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { barrel, DARK, fruit, rope, timber, TONE, WOOD } from './kit';
import { onTerrace } from './plan';

/** What each ledge of the morning is for: one thing each, with all it takes to do it. */
interface Yard { k: number; u: number; v: number; yaw: number; draw: (b: Builder) => void; folk: readonly Dweller[] }
const PALE: Look = { color: 0xd9ad88, kind: 'stone', wear: 0.18 };
const post = (b: Builder, x: number, z: number, h: number): void => timber(b, [x, -0.1, z], [x + b.between(-0.05, 0.05), h, z], 0.11, 0.11, DARK);
const table = (b: Builder, w: number, d: number, h = 0.74): void => { for (const z of [-0.33, 0, 0.33]) timber(b, [-w / 2, h, z * d], [w / 2, h, z * d], d * 0.32, 0.06, WOOD); for (const x of [-0.4, 0.4]) for (const s of [-1, 1]) timber(b, [x * w, 0, s * d * 0.4], [x * w, h - 0.03, s * d * 0.3], 0.09, 0.09, DARK); };
const stool = (b: Builder, x: number, z: number): void => b.at([x, 0, z], x * 5, () => b.lathe([[0.17, 0], [0.13, 0.2], [0.18, 0.4], [0.18, 0.45], [0, 0.45]], 11, { color: tinted(b, TONE.wood, 0.1), kind: 'wood', wear: 0.15 }));
function linen(b: Builder): void {
  for (const x of [-2.4, 0, 2.4]) { post(b, x, 0, 2.2); timber(b, [x, 2.1, -0.7], [x, 2.12, 0.7], 0.07, 0.07, WOOD); }
  for (const z of [-0.6, 0.6]) for (const x of [-2.4, 0]) { rope(b, [x, 2.14, z], [x + 2.4, 2.14, z], 0.05, 0.012); for (let k = 0; k < 3; k++) if (b.random() < 0.85) b.at([x + 0.45 + k * 0.75, 2.06, z], b.between(-0.04, 0.04), () => towel(b, b.between(0.5, 0.7), b.between(0.7, 1.4), b.pick([TONE.linen, 0xdfe3e6, 0xe7c9b4, 0x8fa3c4, 0xc86a4a]), b.pick([TONE.indigo, TONE.pale, TONE.linen]))); }
  b.at([1.2, 0, 1.5], 0, () => { b.lathe([[0.42, 0], [0.5, 0.4], [0.47, 0.4], [0.4, 0.06], [0, 0.06]], 16, { color: 0x8a5a34, kind: 'wood', wear: 0.2 }); b.at([0, 0.32, 0], 0, () => b.lathe([[0, 0], [0.46, 0]], 16, { color: 0x9fd0d6, kind: 'water', ghost: true })); }); b.at([0.2, 0, 1.4], 0, () => basket(b, 0.34, 0.3, () => heap(b, 0.4, 0.4, 0.1, [TONE.linen, 0xdfe3e6], false)));
}
function peppers(b: Builder): void {
  for (const z of [-0.7, 0.7]) { for (const x of [-1.6, 1.6]) { timber(b, [x, 0, z - 0.35], [x, 1.9, z], 0.09, 0.09, DARK); timber(b, [x, 0, z + 0.35], [x, 1.9, z], 0.09, 0.09, DARK); } timber(b, [-1.8, 1.86, z], [1.8, 1.86, z], 0.08, 0.08, WOOD);
    for (let k = 0; k < 11; k++) { const x = -1.5 + k * 0.3, long = b.between(0.7, 1.15), hue = k % 4 === 3 ? 0xe58a2e : TONE.tomato; b.tube([[x, 1.84, z], [x, 1.84 - long, z]], 0.008, 4, { color: 0x9a7448, kind: 'straw', ghost: true }); for (let j = 0; j < long / 0.1; j++) { const a = j * 2.4, y = 1.78 - j * 0.1; b.tube([[x, y, z], [x + Math.cos(a) * 0.07, y - 0.05, z + Math.sin(a) * 0.07], [x + Math.cos(a) * 0.09, y - 0.17, z + Math.sin(a) * 0.09]], (t) => 0.03 * (1 - 0.8 * t), b.far ? 3 : 5, { color: tinted(b, hue, 0.14), kind: 'plain', wear: -0.06, ghost: true }); } } }
  b.at([0, 0.02, 2.0], 0.1, () => { b.box(2.3, 0.02, 1.2, { color: 0xc9a870, kind: 'straw', ghost: true }); for (let k = 0; k < 22; k++) b.at([b.between(-1, 1), 0.05, b.between(-0.5, 0.5)], k, () => b.tube([[0, 0, 0], [0.16, 0.01, 0.03]], (t) => 0.034 * (1 - 0.8 * t), 5, { color: tinted(b, TONE.red, 0.2), kind: 'plain', ghost: true })); }); b.at([1.7, 0, 1.6], 0, () => basket(b, 0.32, 0.34, () => heap(b, 0.42, 0.42, 0.07, [TONE.tomato, TONE.red])));
}
function meal(b: Builder): void {
  table(b, 3, 0.95); for (const s of [-1, 1]) b.at([0, 0, s * 0.95], 0, () => table(b, 2.6, 0.34, 0.44));
  for (const [x, z] of [[-1, 0.2], [-0.3, -0.24], [0.4, 0.22], [1.1, -0.18]]) b.at([x, 0.77, z], x, () => b.lathe([[0.06, 0], [0.13, 0.05], [0.12, 0.055], [0.05, 0.02], [0, 0.02]], 14, { color: b.pick([TONE.cream, 0xc97a50, 0x7f9aa8]), kind: 'plain', ghost: true }));
  b.at([0.05, 0.77, 0], 0, () => jug(b, 0.3)); b.at([-0.65, 0.77, -0.05], 0, () => heap(b, 0.34, 0.3, 0.07, [0xe58a2e, 0xd8432b, 0x8fae3e]));
  for (const x of [-2, 2]) for (const z of [-1.5, 1.5]) post(b, x, z, x < 0 ? 2.7 : 2.4); sail(b, [[-2, 2.7, -1.5], [2, 2.4, -1.5], [2, 2.4, 1.5], [-2, 2.7, 1.5]], 0xe8d3a4, 0.35); b.at([0, 2.3, 0], 0, () => lantern(b, 0.3, 1.1, 1.3, 8));
}
function beds(b: Builder): void {
  for (const [row, z] of [-1.5, 0, 1.5].entries()) {
    adobe(b, { look: { color: 0xd8a884, wear: 0.24 }, cell: 0.11, chips: 2, bodies: [{ w: 3.8, h: 0.42, d: 0.95, at: [0, 0, z], round: 0.12, batter: 0.03, parapet: [0.16, 0.12] }] }); b.at([0, 0.2, z], 0, () => b.box(3.6, 0.13, 0.76, { color: 0x5a3a2c, kind: 'sand', ghost: true }));
    if (row === 1) for (let k = 0; k < 7; k++) { const x = -1.6 + k * 0.53; timber(b, [x, 0.3, z], [x + 0.03, 1.35, z], 0.03, 0.03, WOOD); foliage(b, [{ at: [x, 0.65, z], r: 0.2 }, { at: [x, 0.98, z + 0.04], r: 0.17 }], { leaf: 0.12, thick: 1.6 }); for (let j = 0; j < 2; j++) fruit(b, [x + 0.12 * (j ? 1 : -1), 0.62 + 0.2 * j, z + 0.14], 0.075, TONE.tomato); }
    else for (let k = 0; k < 9; k++) foliage(b, [{ at: [-1.6 + k * 0.4, 0.38, z + 0.06 * (k % 2)], r: row ? 0.17 : 0.22 }], { leaf: row ? 0.09 : 0.15, thick: 1.6, low: 0x3f6a2c, high: row ? 0xa9c548 : 0x7fa04a });
  }
  // The gutter that waters them: a half trunk on forks.
  for (const x of [-2.3, 0, 2.2]) timber(b, [x, 0, -2.2], [x, 0.7 + 0.03 * x, -2.2], 0.09, 0.09, DARK); for (const s of [-0.13, 0.13]) timber(b, [-2.6, 0.72, -2.2 + s], [2.5, 0.86, -2.2 + s], 0.05, 0.2, WOOD); timber(b, [-2.6, 0.66, -2.2], [2.5, 0.8, -2.2], 0.24, 0.05, WOOD); b.at([0, 0.79, -2.2], 0, () => b.box(5, 0.03, 0.2, { color: 0x6fb8bc, kind: 'water', ghost: true }), 0, 0.027);
  b.at([2.5, 0, 0.5], 0, () => pot(b, 0.24, 0.36, 0x9a5f42, 'herb')); timber(b, [2.4, 0, -0.7], [2.55, 1.5, -1], 0.045, 0.045, WOOD);
}
function workshop(b: Builder): void {
  table(b, 2.3, 0.8, 0.82); b.at([-0.6, 0.85, 0], 0.2, () => crate(b, 0.5, 0.34, 0.16)); timber(b, [-0.1, 0.9, 0.1], [1.0, 0.9, -0.1], 0.18, 0.06, { ...WOOD, color: 0xc08a58 });
  for (let k = 0; k < 6; k++) timber(b, [1.7 + k * 0.17, 0, -0.75 + 0.03 * k], [1.75 + k * 0.15, 2.3 - 0.2 * (k % 3), -1.35], 0.15, 0.05, { ...WOOD, color: tinted(b, 0x9a6a44, 0.15) });
  b.at([-1.7, 0.62, -0.3], 0.5, () => { const r = 0.6; b.tube(Array.from({ length: 21 }, (_, k) => [Math.cos(k * 0.31416) * r, Math.sin(k * 0.31416) * r, 0] as P3), 0.055, 6, DARK); for (let k = 0; k < 8; k++) b.tube([[0, 0, 0], [Math.cos(k * 0.785) * r, Math.sin(k * 0.785) * r, 0]], 0.03, 5, { ...WOOD, ghost: true }); }, -0.2);
  for (let k = 0; k < 14; k++) b.at([b.between(-1.2, 1.4), 0.02, b.between(0.4, 1.4)], k, () => b.box(0.12, 0.015, 0.05, { color: 0xd9ab74, kind: 'wood', ghost: true, fine: true })); stool(b, 0.2, 1.1); b.at([-1.3, 0, 1.2], 0, () => barrel(b, 0.3, 0.7));
}
function potter(b: Builder): void {
  for (let k = 0; k < 9; k++) b.at([-1.6 + (k % 5) * 0.62, 0, k < 5 ? 0 : 0.6], k, () => pot(b, 0.2 + 0.05 * (k % 3), 0.36 + 0.1 * (k % 3), tinted(b, [0xb0633f, 0xc97a50, 0x9a5f42][k % 3], 0.08), 'none'));
  b.at([2.1, 0, 0], 0, () => { adobe(b, { look: { color: 0xc98d68, wear: 0.3 }, cell: 0.09, bodies: [{ w: 1.5, h: 1.35, d: 1.4, at: [0, 0, 0], round: 0.68, batter: 0.15 }], holes: [{ flat: { box: [-0.28, 0, 0.28, 0.55], d: (x, y) => Math.max(Math.hypot(x, Math.max(0, y - 0.27)) - 0.28, -y) }, at: [0, 0.1, 0.7], deep: 0.7 }] }); b.at([0, 0.14, 0.3], 0, () => b.box(0.4, 0.1, 0.4, { color: 0xff8a3a, kind: 'lamp', glow: 0.7, ghost: true })); }); stool(b, 0.9, 1.3);
}
function game(b: Builder): void { b.at([0, 0, 0], 0, () => { b.lathe([[0.34, 0], [0.2, 0.1], [0.16, 0.56], [0.56, 0.62], [0.56, 0.69], [0, 0.69]], 18, WOOD); b.at([0, 0.69, 0], 0.3, () => { b.box(0.62, 0.05, 0.62, { color: 0xd9ab62, kind: 'wood', wear: 0.05 }); for (let k = 0; k < 16; k++) b.at([Math.round(b.between(-4, 4)) * 0.064, 0.05, Math.round(b.between(-4, 4)) * 0.064], 0, () => b.lathe([[0, 0], [0.026, 0.008], [0, 0.018]], 8, { color: k % 2 ? 0x2a2226 : 0xf0ead8, kind: 'plain', ghost: true, fine: true })); }); }); stool(b, -0.95, 0.1); stool(b, 0.95, -0.1); }
function cellar(b: Builder): void { for (const [x, z, r] of [[-1.2, 0, 0.4], [-0.35, -0.1, 0.42], [-0.8, 0.75, 0.36], [0.6, 0.1, 0.36]]) b.at([x, 0, z], x, () => barrel(b, r, r * 2.4)); b.at([1.6, 0, 0.1], 0.2, () => { crate(b, 0.8, 0.6, 0.45); b.at([0, 0.45, 0], 0.3, () => crate(b, 0.62, 0.46, 0.3, () => heap(b, 0.44, 0.32, 0.075, [0xe58a2e]))); }); b.at([1.5, 0, 1.1], 0, () => sheaf(b, 12, 0.7, 0.3)); b.at([0.6, 0.86, 0.1], 0, () => jug(b, 0.26)); }

const YARDS: readonly Yard[] = [
  { k: 0, u: 0.35, v: 0.52, yaw: 0.35, draw: linen, folk: [{ who: 'pear', at: [0.6, 0, 1.25], face: 2.6, act: 'tend' }] },
  { k: 1, u: 0.02, v: 0.62, yaw: 0.5, draw: peppers, folk: [{ who: 'tomato', at: [0.2, 0, 1.1], face: Math.PI, act: 'tend', size: 0.95 }] },
  { k: 2, u: 0.5, v: 0.12, yaw: 0.5, draw: meal, folk: [{ who: 'potato', at: [-0.7, 0, 1.0], face: Math.PI, act: 'chat' }, { who: 'onion', at: [0.6, 0, -1.0], face: 0, act: 'laugh' }, { who: 'pumpkin', at: [0.6, 0, 1.0], face: Math.PI, act: 'sip' }] },
  { k: 3, u: -0.5, v: 0.38, yaw: 0.2, draw: beds, folk: [{ who: 'leek', at: [0.6, 0, 0.78], face: Math.PI, act: 'till', holds: 'hoe' }] },
  { k: 4, u: -0.52, v: 0.5, yaw: 0.3, draw: workshop, folk: [{ who: 'beet', at: [0.4, 0, 0.75], face: Math.PI, act: 'wrench', holds: 'wrench' }] },
  { k: 5, u: 0.5, v: 0.72, yaw: 0.6, draw: potter, folk: [{ who: 'aubergine', at: [0.9, 0, 1.25], face: 2.4, act: 'knead' }] },
  { k: 6, u: 0.5, v: 0.5, yaw: 0.3, draw: game, folk: [{ who: 'leek', at: [-0.95, 0, 0.1], face: Math.PI / 2, act: 'chat' }, { who: 'garlic', at: [0.95, 0, -0.1], face: -Math.PI / 2, act: 'hark' }] },
  { k: 7, u: 0.58, v: 0.35, yaw: 0.2, draw: cellar, folk: [{ who: 'mushroom', at: [0.2, 0, 1.2], face: 2.8, act: 'carry', holds: 'crate' }] },
];
export function yards(b: Builder): void {
  for (const { k, u, v, yaw, draw } of YARDS) b.at(onTerrace(k, u, v, 0.03), yaw, () => draw(b));
  // What falls from the walls stays at their foot.
  for (let k = 0; k < 8; k++) for (let n = 0; n < 5; n++) b.at(onTerrace(k, b.between(-0.85, 0.85), b.between(-0.9, -0.55)), n, () => (n % 2 ? stone(b, b.between(0.3, 0.7), 0.3, 0.4, { ...PALE, color: tinted(b, 0xb9785a, 0.1) }, { cell: 0.09 }) : boulder(b, b.between(0.2, 0.45), { color: tinted(b, 0xb0604a, 0.1), kind: 'rock' })));
}
export const GARDENERS: { at: P3; yaw: number; folk: readonly Dweller[] }[] = YARDS.map(({ k, u, v, yaw, folk }) => ({ at: onTerrace(k, u, v, 0.03), yaw, folk }));
