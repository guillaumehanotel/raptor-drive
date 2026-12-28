import { kerb, STONE } from '../architecture/clay/masonry';
import { Path } from '../architecture/clay/sdf';
import type { Builder } from '../architecture/mesh';
import { basket, crate, foliage, HUE, jug, lantern, parcel, pot, sack, sheaf, timber } from './fittings';
import { drum, table } from './parts-a';
import { cushion, leafHeap, litter, sieve } from './parts-b';
import { bigJar, child, handcart } from './parts-C';
import { pottedCactus, suitcase, wateringCan, WOOD } from './parts-d';
import { footprint, jar, parasol, pile, rug, stool, tool, trestle } from './parts-e';
import { fbm } from '../noise';
import { streetLevel } from './plan';
import { on, spot } from './street';

/** Laid flat on the ground: what is drawn standing against a wall. */
const flat = (b: Builder, draw: () => void, turn = 0) => b.at([0, 0.03, 0], turn, draw, -Math.PI / 2);
const FRUIT = { tomato: [0xb23a26, 0xc9482c, 0xd46a35], squash: [0xd08a35, 0xb9702a, 0xe0a848], green: [0x7f9a48, 0x98a850, 0x667f3c], plum: [0x5a3550, 0x74415e, 0x8a4c58] };
/** A game of the young ones, in lime on the paving: one hops from root to root. */
function hopscotch(b: Builder): void {
  const lime = { color: 0xe9dcc2, kind: 'plain', wear: 0.55, ghost: true } as const, line = (a: [number, number], c: [number, number]) => { const n = 5; b.sheet((u, v) => { const x = a[0] + (c[0] - a[0]) * u, z = a[1] + (c[1] - a[1]) * u, l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, w = 0.035 * (0.6 + 0.5 * Math.sin(u * 9 + a[0] * 7)) * (0.5 - v) * 2, y = 0.022; return [x + (-(c[1] - a[1]) / l) * w, y, z + ((c[0] - a[0]) / l) * w]; }, n, 1, 0.002, lime); };
  const cell = (x: number, z: number, w = 0.52, d = 0.52) => { const j = () => b.between(-0.03, 0.03), p: [number, number][] = [[x - w / 2 + j(), z - d / 2 + j()], [x + w / 2 + j(), z - d / 2 + j()], [x + w / 2 + j(), z + d / 2 + j()], [x - w / 2 + j(), z + d / 2 + j()]]; for (let k = 0; k < 4; k++) line(p[k], p[(k + 1) % 4]); };
  for (const [x, z] of [[0, 0], [0, 0.56], [-0.28, 1.12], [0.28, 1.12], [0, 1.68], [-0.28, 2.24], [0.28, 2.24]]) cell(x, z);
  // At the end, where one rests: the sun, that is the water of the old ones.
  for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, c = ((k + 1) / 14) * 6.283; line([Math.cos(a) * 0.42, 3.0 + Math.sin(a) * 0.42], [Math.cos(c) * 0.42, 3.0 + Math.sin(c) * 0.42]); }
  for (const [x, z] of [[0, 0.02], [0, 0.58], [-0.28, 1.14]]) b.at([x, 0.02, z], b.between(-0.2, 0.2), () => footprint(b, 0xe9dcc2));
}
/** From one paint to another, 0..1. */
const blend = (a: number, c: number, t: number): number => [16, 8, 0].reduce((sum, at) => sum | (Math.round(((a >> at) & 255) + (((c >> at) & 255) - ((a >> at) & 255)) * t) << at), 0);
const box = (b: Builder, colors: readonly number[], w = 0.62) => crate(b, w, 0.44, 0.28, () => pile(b, w - 0.1, 0.34, 0.075, colors, 0.08));

/** What the street puts out in the morning and takes in at night. The wheels keep the middle: nothing within 2.1 m of it on the left. */
export function wares(b: Builder): void {
  // The rill in the middle, where the water of the old ones went from door to door. It has been dry since the cut: sand, and what the wind sowed.
  const rill = (from: number, to: number, off: number) => new Path(Array.from({ length: Math.ceil((to - from) * 2) + 1 }, (_, k, all = Math.ceil((to - from) * 2)) => { const s = from + ((to - from) * k) / all; return spot(s, off + 0.18 * Math.sin(s * 0.17), streetLevel(s) - 0.085); }));
  for (const [from, to] of [[2, 28.6], [30.5, 60.4], [61.4, 98.6], [99.8, 121.4]]) {
    for (const side of [-1, 1]) kerb(b, rill(from, to, 1.55 + side * 0.23), { wide: 0.18, h: 0.112, each: 0.5, look: { ...STONE, color: 0xc79a80, wear: 0.3, ghost: true } });
    const long = Math.ceil((to - from) * 1.6); // its bed: sand that the wind brought
    b.sheet((u, v) => { const s = from + (to - from) * v; return spot(s, 1.55 + 0.18 * Math.sin(s * 0.17) + (0.5 - u) * (0.4 + 0.16 * fbm(s * 0.9, u < 0.5 ? 3 : 8, 2, 19)), streetLevel(s) + 0.006 + 0.012 * Math.sin(s * 5.3) + 0.022 * Math.abs(u - 0.5)); }, 4, long * 2, 0.01, { color: 0xc79c72, kind: 'sand', ghost: true }, undefined, (u, v) => { const s = from + (to - from) * v, n = 0.5 + 0.9 * fbm(s * 0.42, u * 1.3 + from, 3, 27); return blend(0xa9805f, 0xdab184, Math.min(1, Math.max(0, n))); });
    // Gravel in it, more where it is low.
    if (!b.far) for (let s = from + 0.2; s < to; s += b.between(0.07, 0.3)) { const r = b.between(0.018, 0.045); on(b, s, 1.55 + 0.18 * Math.sin(s * 0.17) + b.between(-0.14, 0.14), () => b.lathe([[r, -0.2 * r], [r * 0.92, 0.35 * r], [r * 0.5, 0.75 * r], [0, 0.85 * r]], 6, { color: b.pick([0xc9a184, 0xb58a72, 0xd8b896, 0xa27a68]), kind: 'stone', ghost: true }), b.random() * 6, 0.004); }
    for (let s = from + 0.6; s < to; s += b.between(0.5, 1.6)) on(b, s, 1.55 + 0.18 * Math.sin(s * 0.17) + b.between(-0.06, 0.06), () => { if (b.random() < 0.3) foliage(b, [{ at: [0, 0.05, 0], r: b.between(0.07, 0.13) }], { leaf: 0.09, flower: 0.25 }); else for (let k = 0; k < 7; k++) b.blade([b.between(-0.05, 0.05), 0, b.between(-0.12, 0.12)], b.random() * 6.28, b.between(0.7, 1.3), b.between(0.09, 0.2), 0.022, 0.6, 0x7c7f3a, 0xb5a653, 2); });
  }

  // 1. The covered passage: the game that never ends, in the shade.
  on(b, 16.2, -3.3, () => {
    table(b, 0.78, 0.6, 0.52, 0x8a5a38);
    b.at([0, 0.53, 0], 0.2, () => { b.box(0.4, 0.02, 0.4, { color: 0xd8b883, kind: 'wood', wear: 0.1, ghost: true }); for (let k = 0; k < 9; k++) b.at([-0.13 + (k % 3) * 0.13, 0.02, -0.13 + Math.floor(k / 3) * 0.13], k, () => b.lathe([[0.03, 0], [0.034, 0.02], [0.012, 0.05], [0, 0.055]], 8, { color: k % 2 ? HUE.red : HUE.ivory, kind: 'plain', ghost: true })); });
    b.at([-0.75, 0, 0.05], 0, () => { stool(b, 0.34); b.at([0, 0.34, 0], 0.3, () => cushion(b, 0.34, 0.32, 0.09)); }); b.at([0.78, 0, -0.1], 0, () => { stool(b, 0.34); b.at([0, 0.34, 0], 0, () => cushion(b, 0.34, 0.32, 0.09, HUE.water, HUE.ivory)); });
    b.at([0.35, 0, 0.62], 0.4, () => jug(b, 0.36));
  }, 0.2);
  on(b, 20.6, -3.5, () => { for (const [x, z, h] of [[0, 0, 0.8], [0.55, 0.3, 0.62], [0.1, 0.72, 0.5]] as const) b.at([x, 0, z], x * 5, () => jar(b, h, [0x3b4a9a, 0x9c5a3a, 0x5f8c84][Math.round(h * 10) % 3])); }, 0.3);

  // 2. The bakery: flour comes in, bread goes out by the cart.
  on(b, 34.6, 3.15, () => handcart(b, () => { for (const [x, z] of [[-0.26, -0.2], [0.24, -0.16], [0, 0.26]]) b.at([x, 0.02, z], x * 4, () => basket(b, 0.23, 0.24, () => pile(b, 0.32, 0.3, 0.085, [0xc98a42, 0xb87432, 0xd9a35c], 0.08))); }), 2.6);
  on(b, 38.9, 3.75, () => { for (const [x, y, z, a] of [[0, 0, 0, 0.3], [0.42, 0, 0.12, 1.2], [0.05, 0, 0.44, 2], [0.2, 0.4, 0.16, 0.7]]) b.at([x, y, z], a, () => sack(b, 0.5)); b.at([0.62, 0, 0.62], 0.4, () => sieve(b, 0.3)); });

  // 3. Before the scales: what was gathered this week waits its turn.
  on(b, 43.9, 3.55, () => { box(b, FRUIT.squash); b.at([0.05, 0.3, 0.02], 0.16, () => box(b, FRUIT.green, 0.56)); b.at([0.7, 0, 0.16], -0.25, () => box(b, FRUIT.tomato)); b.at([0.1, 0, 0.62], 0.1, () => box(b, FRUIT.plum)); b.at([0.78, 0, 0.72], 0, () => basket(b, 0.27, 0.3, () => sheaf(b, 16, 0.6, 0.35))); }, 0.12);

  // 4. The day of the great rugs: they are washed on the street itself, and one walks round.
  on(b, 56.9, 3.15, () => {
    flat(b, () => b.at([0, 0.9, 0], 0, () => rug(b, 1.75, 2.5, [HUE.red, 0xb8604a, 0x8c3427, HUE.red], HUE.chevron, { teeth: 5, folds: 0.02 })), 0.1);
    b.at([0.95, 0, 1.1], 0.4, () => { b.lathe([[0, 0.02], [0.3, 0], [0.36, 0.3], [0.32, 0.3], [0.28, 0.2], [0, 0.2]], 16, { color: 0x9a6a44, kind: 'wood', wear: 0.15 }); for (let k = 0; k < 16; k++) b.at([b.between(-0.2, 0.2), 0.22 + b.between(0, 0.07), b.between(-0.2, 0.2)], 0, () => b.lathe([[0.05, -0.05], [0.07, 0], [0.05, 0.05], [0, 0.07]], 8, { color: 0xf6f0e4, kind: 'plain', ghost: true })); });
    b.at([-1.1, 0.02, 0.5], 1.2, () => { b.at([0, 0.03, 0], 0, () => b.box(0.3, 0.05, 0.11, { ...WOOD, ghost: true })); for (let k = 0; k < 14; k++) b.tube([[-0.13 + (k % 7) * 0.043, 0.01, k < 7 ? -0.03 : 0.03], [-0.13 + (k % 7) * 0.043, -0.02, k < 7 ? -0.04 : 0.04]], 0.008, 3, { color: 0xd8c08a, kind: 'straw', ghost: true, fine: true }); });
  });
  on(b, 60.8, 3.5, () => { flat(b, () => b.at([0, 0.5, 0], 0, () => rug(b, 1.2, 1.6, [0x56697f, 0x7189a0, 0x56697f], HUE.ivory, { teeth: 4, folds: 0.02 })), -0.25); b.at([0.8, 0, -0.5], 0, () => drum(b, 0x5f8c84, { open: true, r: 0.24, h: 0.62 })); });

  // 5. The tavern puts two tables out. The parasol moves with the shade.
  for (const [s, off, hue, k] of [[70.6, 3.5, HUE.red, 0], [74.4, 3.75, 0xd9a24a, 1]] as const) on(b, s, off, () => {
    b.lathe([[0, 0], [0.24, 0.0], [0.2, 0.05], [0.05, 0.09], [0.045, 0.56], [0.42, 0.6], [0.43, 0.64], [0, 0.65]], 20, { color: 0x8d5f3c, kind: 'wood', wear: 0.2 });
    b.at([0, 2.0, 0], k, () => parasol(b, 1.15, hue, HUE.ivory, 1.95), k ? 0.1 : -0.08);
    for (const a of [0.4, 2.3, 4.4]) b.at([Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72], a, () => stool(b, 0.36, 0.17, k ? HUE.water : 0x8a4a34));
    b.at([0.14, 0.65, 0.1], 0, () => jug(b, 0.24, 0x3f6f9a)); for (const [x, z] of [[-0.18, 0.12], [0.05, -0.2]]) b.at([x, 0.65, z], 0, () => b.lathe([[0.03, 0], [0.042, 0.1], [0.034, 0.1], [0, 0.03]], 9, { color: 0xb9c9bd, kind: 'terracotta', ghost: true }));
  }, k);
  on(b, 66.2, -0.7, () => hopscotch(b));

  // 6. The one who sells plants to plants: cuttings, first hats of the young.
  on(b, 85.6, 3.7, () => {
    trestle(b, 1.9, 0.72, 0.62, 0x9a6a44);
    for (let k = 0; k < 6; k++) b.at([-0.78 + k * 0.31, 0.63, k % 2 ? 0.16 : -0.14], k, () => (k % 3 === 2 ? pottedCactus(b, 0.3, 0.1) : pot(b, 0.1 + 0.02 * (k % 2), 0.17, [HUE.tile, 0x5f8c84, 0xd0a04a][k % 3], (['herb', 'flower', 'agave'] as const)[k % 3])));
    b.at([-1.25, 0, 0.3], 0, () => pot(b, 0.24, 0.4, 0x3b4a9a, 'flower')); b.at([1.3, 0, 0.1], 0, () => pot(b, 0.2, 0.36, HUE.tile, 'agave')); b.at([1.2, 0, 0.72], 1, () => wateringCan(b)); b.at([-0.5, 0, 0.66], 0, () => crate(b, 0.6, 0.4, 0.2, () => { for (let k = 0; k < 6; k++) b.at([-0.2 + (k % 3) * 0.2, 0.02, k < 3 ? -0.1 : 0.1], k, () => child(b, { r: 0.075, mood: k === 4 ? 'asleep' : 'awake', look: 0.3 * (k - 2), pot: [HUE.tile, 0x5f8c84][k % 2] })); }));
    for (const x of [-1.05, 1.05]) timber(b, [x, 0, -0.42], [x, 2.15, -0.42], 0.07, 0.07);
    b.sheet((u, v) => [(u - 0.5) * 2.5, 2.15 - 0.3 * v - 0.07 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), -0.45 + 1.45 * v], 16, 5, 0.016, { color: HUE.red, kind: 'cloth', wear: 0.12, ghost: true }, undefined, (u) => (Math.floor(u * 8) % 2 ? HUE.ivory : HUE.red));
    for (const x of [-1.05, 1.05]) b.tube([[x, 1.75, -0.42], [x, 1.86, 0.95]], 0.022, 5, { ...WOOD, ghost: true });
    b.at([0.4, 1.86, 0.4], 0, () => lantern(b, 0.08, 0.8, 1, 5));
  }, -1.45);

  // 7. Under the tree of the fountain-maker: autumn comes all year, someone sweeps, and it is sold by the bale.
  on(b, 93.8, -1.7, () => { leafHeap(b, 0.55, 0.36, 1.2); b.at([0.5, 0, 0.35], 0.5, () => { b.at([0, 0.04, 0], 0, () => tool(b, 'rake', 1.5), 1.45); }); });
  on(b, 98.7, 3.4, () => { for (const [x, z, h] of [[0, 0, 1.25], [0.3, 0.1, 1.5], [0.62, -0.04, 1.1], [0.9, 0.06, 1.4]]) timber(b, [x, 0, z], [x + 0.06, h, z - 0.3], 0.05, 0.05, { ...WOOD, color: b.pick([0x9a6a44, 0xb08455, 0x7e553a]) }); timber(b, [-0.2, 0.86, -0.22], [1.2, 0.86, -0.22], 0.06, 0.06); for (const x of [-0.15, 1.15]) timber(b, [x, 0, -0.5], [x, 0.92, -0.2], 0.06, 0.06); }, -1.4);

  // 8. Whoever has just arrived, or is about to go.
  on(b, 107.6, 3.9, () => { suitcase(b); b.at([0.5, 0, 0.12], 0.5, () => suitcase(b, 0.4, 0.5, 0.16, 0x5a6f78)); b.at([0.04, 0.37, 0], 0.1, () => parcel(b)); b.at([-0.5, 0, 0.2], 0, () => pottedCactus(b, 0.5, 0.15)); }, -1.2);
  on(b, 112.6, 4.2, () => { bigJar(b, 0.4, 0.95); b.at([0.85, 0, 0.1], 0, () => bigJar(b, 0.3, 0.7, 0x9c5a3a)); b.at([0.45, 0, 0.6], 0, () => bigJar(b, 0.22, 0.5, 0x5f8c84)); });

  // Leaves that fell, under each tree and wherever the wind stops against a kerb.
  for (const [s, off, r, count] of [[56.2, -1.9, 2.6, 90], [93, -1.8, 2.9, 130], [111.5, -1.9, 2.5, 80]]) litter(b, count, () => { const a = b.random() * 6.283, d = r * Math.sqrt(b.random()), p = spot(s + Math.cos(a) * d, Math.max(-2.2, off + Math.sin(a) * d)); return { at: [p[0], p[1] + 0.012, p[2]], turn: b.random() * 6.283, rise: b.between(0, 0.12) }; }, 0.12);
  litter(b, 200, () => { const s = b.between(3, 122), left = b.random() < 0.4, p = spot(s, left ? b.between(3.1, 3.9) : -2.25 + 0.3 * b.random() ** 2); return { at: [p[0], p[1] + 0.012, p[2]], turn: b.random() * 6.283, rise: b.between(0, 0.15) }; }, 0.11);
}
