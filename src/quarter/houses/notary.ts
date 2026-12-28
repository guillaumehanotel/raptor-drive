import { adobe, buttress, fountain, stone } from '../../architecture/clay/masonry';
import { archway, box, less, outline, rect, round, type Flat } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { awning, bracket, climber, door, foliage, HUE, lantern, main, plaque, pot, sash, shutters, sill, tiles, timber } from '../fittings';
import type { House } from '../house';
import { planks, pool, stool } from '../parts-e';

const { sin, cos, PI } = Math;
const WALL: Look = { color: 0xecd6ae, wear: 0.12 }, FOOT: Look = { color: 0xb4553c, wear: 0.16 }, ROOM: Look = { color: 0xd9a07c, wear: 0.12 }, TRIM: Look = { color: 0xc9785a, kind: 'terracotta', wear: 0.12 };
const BARK: Look = { color: 0x7d5f4a, kind: 'wood', wear: 0.2, ghost: true }, SEAL = 0x9c2f2a, PAINT = 0x4aa9b4, FOAM = 0xf1e8d6;
/** Front of the house proper, floor of the loggia, middle of the basin. */
const FRONT = -1.0, UP = 2.95, BASIN: P3 = [-3.95, 0, -2.05];
const GRAFT: Flat[] = [outline([[0.03, -0.42], [0.1, -0.42], [0.14, -0.2], [0.23, -0.06], [0.24, 0.16], [0.17, 0.16], [0.16, -0.03], [0.07, -0.18]]), outline([[0.37, -0.42], [0.3, -0.42], [0.26, -0.2], [0.17, -0.06], [0.23, -0.02], [0.33, -0.18]]), outline([[0.19, 0.1], [0.04, 0.05], [-0.07, 0.15], [-0.02, 0.24], [0.1, 0.23]]), outline([[0.21, 0.04], [0.36, 0.0], [0.47, 0.1], [0.42, 0.19], [0.3, 0.18]]), outline([[0.2, 0.14], [0.12, 0.27], [0.2, 0.4], [0.28, 0.27]])];

/**
 * The notary's. Here a contract is not signed, it is grafted: a branch of each, bound with red cloth and sealed; if it
 * takes, it holds. He had water run in his court for the sound of it, while next door they queued with a jug. Since the
 * cut he has had it painted, every spring. This morning a real drop has come up through the paint, and he tells nobody.
 */
export const house: House = {
  name: 'Étude du notaire', w: 12, deep: 8,
  draw(b: Builder): void { walls(b); court(b); front(b); loggia(b); roof(b); tower(b); },
  folk: [
    { who: 'potato', at: [BASIN[0] + 0.62, 0.6, BASIN[2] + 0.98], face: -PI / 2 + 0.55, act: 'sit' }, { who: 'carrot', at: [-5.15, 0.05, -0.95], face: 2.3, act: 'stand', holds: 'bucket' },
    { who: 'aubergine.3', at: [-0.35, UP, -1.75], face: -0.5, act: 'watch' }, { who: 'beet.1', at: [2.0, 0.03, -0.1], face: 2.5, act: 'talk', holds: 'letters' }, { who: 'leek', at: [2.7, 0.25, -1.95], face: -0.2, act: 'serve' },
  ],
};

function walls(b: Builder): void {
  adobe(b, {
    look: WALL, foot: { h: 0.6, look: FOOT, out: 0.05 }, reveal: ROOM, trim: TRIM, soft: 0.05, chips: 8, cell: 0.085,
    bodies: [
      { w: 5.7, h: 5.95, d: 5.4, at: [1.2, 0, FRONT - 2.7], parapet: [0.42, 0.34], batter: 0.1, round: 0.2 },
      { w: 4.7, h: 3.0, d: 3.4, at: [-3.75, 0, -5.7], parapet: [0.42, 0.34], batter: 0.1, round: 0.2, worn: 1 },
      { w: 2.3, h: 3.0, d: 4.2, at: [4.85, 0, -2.75], parapet: [0.36, 0.32], batter: 0.14, round: 0.24 },
    ],
    holes: [
      { flat: archway(1.12, 2.02, 0, 0, 0.56), at: [-0.1, 0.3, FRONT], deep: 0.42, frame: [0.13, 0.05] },
      { flat: archway(2.0, 1.55, 0, 0, 0.42), at: [2.5, 0.95, FRONT], deep: 1.7, flare: 0.02, frame: [0.12, 0.04] },
      ...[-0.5, 1.2, 2.9].map((x) => ({ flat: archway(1.36, 1.95, 0, 0, 0.68), at: [x, UP, FRONT] as P3, deep: 0.55, frame: [0.13, 0.05] as [number, number] })),
      { flat: archway(0.8, 1.75, 0, 0, 0.4), at: [-4.9, 0.1, -4.0], deep: 0.36 }, { flat: rect(1.15, 1.1, 0, 0.55, 0.06), at: [4.9, 1.0, -0.65], deep: 0.4 },
    ],
    cut: [box(5.0, 2.2, 1.6, 0.08).at(1.2, UP, -2.25)],
    more: [buttress(0.7, 2.4, 0.5).at(4.0, 0, FRONT + 0.02)],
    scars: [{ at: [3.7, 2.5, FRONT], size: 0.8, tall: 0.6 }, { at: [-1.4, 4.6, FRONT], size: 0.9, tall: 0.9 }, { at: [5.7, 2.3, -0.65], size: 0.8, tall: 0.8 }],
  });
}

/** Two pots, a branch from each, bound where they cross; above, one plant with the leaves of both. */
function deed(b: Builder, h = 0.75, a: number = HUE.leaf, c = 0x9db577, apart = 0.15, taken = true): void {
  for (const [s, tone] of [[-1, a], [1, c]] as const) {
    b.at([s * apart, 0, 0], 0, () => b.lathe([[0.07, 0], [0.1, 0.13], [0.112, 0.135], [0.112, 0.17], [0.09, 0.17], [0.085, 0.13], [0, 0.13]], 11, { color: tinted2(b, s < 0 ? HUE.tile : 0x9c5a3a), kind: 'terracotta', wear: 0.12, ghost: true }));
    const line = curve([[s * apart, 0.12, 0], [s * apart * 1.05, h * 0.4, 0.01], [s * 0.014, h * 0.62, 0], [-s * 0.016, h * 0.8, 0.01], [-s * 0.07, h, 0]], 12);
    b.tube(line, (t) => 0.017 * (1.1 - 0.5 * t), 6, taken ? BARK : { ...BARK, color: 0x9a8878 });
    if (taken) for (let k = 0; k < 6; k++) { const p = line[6 + k]; b.blade(p, b.random() * 6, 0.5, b.between(0.12, 0.18), 0.075, 0.5, tone, k % 3 === 2 ? c : a, 3); }
  }
  for (let k = 0; k < 4; k++) b.at([0, h * 0.6 + k * 0.022, 0], 0, () => b.lathe([[0.022, -0.012], [0.04, 0], [0.022, 0.012]], 9, { color: HUE.mended, kind: 'cloth', ghost: true }));
  b.tube([[0.01, h * 0.6, 0.036], [0.03, h * 0.6 - 0.09, 0.05]], 0.007, 4, { color: HUE.mended, kind: 'cloth', ghost: true }); b.at([0.032, h * 0.6 - 0.11, 0.05], 0, () => b.lathe([[0, 0], [0.032, 0], [0.034, 0.008], [0.02, 0.014], [0, 0.012]], 10, { color: SEAL, kind: 'plain', ghost: true }), PI / 2);
}
const tinted2 = (b: Builder, color: number): number => { const k = b.between(0.92, 1.06), part = (at: number) => Math.min(255, Math.round(((color >> at) & 255) * k)) << at; return part(16) | part(8) | part(0); };

/** Water of painted board, as on a stage: cut out, foam along its edge, a batten behind to hold it up. */
function board(b: Builder, line: P2[], wide: (t: number) => number): void {
  const n = line.length - 1, side = (k: number, s: number, more = 0): P2 => { const [x0, y0] = line[Math.max(0, k - 1)], [x1, y1] = line[Math.min(n, k + 1)], l = Math.hypot(x1 - x0, y1 - y0) || 1, w = wide(k / n) * s + more + 0.012 * sin(k * 1.9) * s; return [line[k][0] - ((y1 - y0) / l) * w, line[k][1] + ((x1 - x0) / l) * w]; };
  for (let k = 0; k < n; k++) for (const [s0, s1, color, thick] of [[-1, 0.45, PAINT, 0.03], [0.45, 1, FOAM, 0.036], [-0.35, -0.1, 0x8fd0cf, 0.036]] as const) b.sheet((u, v) => { const p = side(k, s0 + (s1 - s0) * v), q = side(k + 1, s0 + (s1 - s0) * v); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, thick / 2]; }, 1, 1, thick, { color, kind: 'plaster', wear: 0.1, ghost: true });
}
function court(b: Builder): void {
  b.clay(box(4.6, 0.5, 4.2, 0.04).at(-3.8, -0.45, -2.1).uneven(0.012, 0.6, 2), { color: 0xc99a70, kind: 'sand' }, { cell: 0.25, error: 0.02, care: 0.3 });
  // A low wall one can sit on, an opening, two balls of stone.
  b.clay(box(3.2, 0.72, 0.3, 0.07).at(-4.3, -0.38, -0.24).uneven(0.03, 0.5, 5).wobble(0.03, 1.4, 2), WALL, { cell: 0.08, error: 0.01, care: 0.3, zones: [{ in: box(9, 1, 3).at(-4.3, -0.86, 0), look: FOOT }] });
  for (let x = -5.92, k = 0; x < -2.8; k++) { const w = Math.min(-2.78 - x, b.between(0.42, 0.7)); b.at([x + w / 2, 0.32, -0.24], b.between(-0.03, 0.03), () => stone(b, w - 0.012, 0.09, 0.42, { ...TRIM, color: k % 3 ? 0xc9785a : 0xb8603f }, { bites: 4 })); x += w; }
  for (const x of [-2.72, -1.72]) b.at([x, -0.2, -0.28], 0, () => { stone(b, 0.36, 0.95, 0.36, { color: 0xe0c69a, kind: 'stone' }, { bites: 5 }); b.at([0, 0.95, 0], 0, () => b.lathe([[0.1, 0], [0.08, 0.04], [0.13, 0.12], [0.15, 0.2], [0.11, 0.3], [0, 0.34]], 14, { color: 0xe0c69a, kind: 'stone', wear: 0.1 })); });
  b.at(BASIN, 0, () => {
    fountain(b, 1.28, { color: 0xe3cba2, kind: 'stone', wear: 0.08 }, { color: 0xb4553c, kind: 'terracotta' });
    // The basin has a coat of paint for water, cracked, waves drawn by somebody who had seen some.
    b.lathe([[1.08, 0.44], [1.05, 0.475], [0.25, 0.485]], 32, { color: PAINT, kind: 'plaster', wear: 0.35, ghost: true });
    for (const [r, from] of [[0.55, 0.2], [0.76, 1.1], [0.95, 0]]) for (let k = 0; k < 5; k++) { const a0 = from + k * 1.256; b.sheet((u, v) => { const a = a0 + u * 0.95, own = r + 0.035 * sin(u * 21) + (0.5 - v) * 0.045; return [sin(a) * own, 0.492, cos(a) * own]; }, 14, 1, 0.003, { color: FOAM, kind: 'plaster', wear: 0.3, ghost: true }); }
    b.lathe([[0.6, 1.4], [0.55, 1.45], [0, 1.46]], 24, { color: PAINT, kind: 'plaster', wear: 0.3, ghost: true });
    for (let k = 0; k < 6; k++) b.at([0, 0, 0], k * 1.047 + 0.25, () => {
      board(b, Array.from({ length: 10 }, (_, n) => { const t = n / 9; return [0.12 + 0.82 * t, 1.5 + 1.05 * t - 2.02 * t * t] as P2; }), (t) => 0.075 + 0.05 * t);
      b.at([0.95, 0.5, 0.0], 0, () => b.slab(Array.from({ length: 11 }, (_, n) => { const a = (n / 10) * PI, r = n % 2 ? 0.085 : 0.15; return [cos(a) * r, sin(a) * r * 1.1] as P2; }), 0.03, { color: FOAM, kind: 'wood', bevel: 0.004, ghost: true })); timber(b, [0.72, 0.48, -0.05], [0.6, 1.36, -0.03], 0.03, 0.03, { color: HUE.wood, kind: 'wood', ghost: true, fine: true });
    });
    for (const s of [-1, 0, 1]) board(b, Array.from({ length: 8 }, (_, n) => { const t = n / 7; return [s * 0.24 * t * t, 1.46 + (0.92 - Math.abs(s) * 0.24) * t] as P2; }), (t) => 0.1 * (1 - 0.75 * t) + 0.014);
    // The real one: a crack, a wet ring, a shoot.
    b.at([0.72, 0.494, 0.45], 0, () => { pool(b, 0, 0.12); for (const a of [0.4, 2.6, 4.4]) b.blade([0.05, 0, 0.0], a, 1.0, 0.15, 0.05, 0.6, HUE.leaf, HUE.young, 3); });
  });
  // The painter's things.
  for (const [x, z, tint] of [[-5.45, -0.72, PAINT], [-5.2, -0.6, FOAM]] as const) b.at([x, 0.04, z], 0, () => { b.lathe([[0.09, 0], [0.105, 0.02], [0.105, 0.2], [0.115, 0.21], [0.095, 0.21], [0.092, 0.17]], 12, { color: 0x9a8f88, kind: 'metal', wear: 0.25, ghost: true }); b.lathe([[0.095, 0.17], [0, 0.172]], 12, { color: tint, kind: 'plain', ghost: true }); b.tube([[0.12, 0.215, 0.02], [-0.16, 0.225, 0.05]], 0.012, 5, { color: HUE.wood, kind: 'wood', ghost: true }); b.at([-0.2, 0.225, 0.055], 0, () => b.box(0.09, 0.025, 0.04, { color: tint, kind: 'straw', ghost: true })); });
  // His ladder: the tower is next, they say.
  { const foot: P3 = [-2.75, 0.03, -1.25], top: P3 = [-2.72, 4.1, -2.22]; for (const s of [-1, 1]) timber(b, [foot[0] + s * 0.24, foot[1], foot[2]], [top[0] + s * 0.17, top[1], top[2]], 0.055, 0.07, { color: 0xa9845a, kind: 'wood', wear: 0.25, ghost: true }); for (let k = 1; k < 12; k++) { const t = k / 12.3, w = 0.24 - 0.07 * t, y = foot[1] + (top[1] - foot[1]) * t, z = foot[2] + (top[2] - foot[2]) * t; b.tube([[foot[0] + 0.03 * t - w, y, z], [foot[0] + 0.03 * t + w, y + b.between(-0.02, 0.02), z]], 0.02, 6, { color: k === 7 ? 0x8a5d3a : 0xa9845a, kind: 'wood', wear: 0.2, ghost: true }); } b.at([-2.74, 2.35, -1.72], 0, () => { b.sheet((u, v) => [(u - 0.5) * 0.3, 0.1 - Math.abs(v - 0.5) * 0.7, (v < 0.5 ? 0.05 : -0.04) + 0.01 * sin(u * 9)], 4, 6, 0.01, { color: PAINT, kind: 'cloth', wear: 0.5, ghost: true }); }); }
  // The railing is new. It stands on this side only, where one could see the fountain without paying.
  b.at([-5.86, 0, -2.3], PI / 2, () => { stone(b, 3.4, 0.4, 0.3, { color: 0xe0c69a, kind: 'stone' }, { bites: 3 }); const iron: Look = { color: 0x2b2a30, kind: 'metal', wear: 0.05, ghost: true }; for (const y of [0.62, 1.75]) b.at([0, y, 0], 0, () => b.box(3.4, 0.045, 0.045, iron)); for (let k = 0; k < 15; k++) { const x = -1.6 + k * 0.229, tall = 2.05 + 0.16 * sin((k / 14) * PI); b.tube([[x, 0.38, 0], [x, tall, 0]], 0.016, 5, iron); b.at([x, tall, 0], 0, () => b.lathe([[0.016, 0], [0.034, 0.03], [0.022, 0.08], [0, 0.15]], 6, { ...iron, color: k % 7 === 0 ? 0xb08d4a : 0x2b2a30 })); } });
  // Old acts, along the wall at the back: the first ones have made trees.
  for (const [x, h] of [[-3.7, 2.2], [-2.75, 1.7]] as const) b.at([x, 0.04, -3.75], 0, () => { for (const s of [-1, 1]) b.tube(curve([[s * 0.34, 0, 0], [s * 0.36, h * 0.4, 0.04], [s * 0.04, h * 0.66, 0.03], [-s * 0.1, h * 0.85, 0.03], [-s * 0.42, h * 1.02, 0.02]], 12), (t) => 0.06 * (1 - 0.6 * t), 8, BARK); for (let k = 0; k < 4; k++) b.at([0, h * 0.64 + k * 0.05, 0.03], 0, () => b.lathe([[0.05, -0.028], [0.085, 0], [0.05, 0.028]], 10, { color: HUE.mended, kind: 'cloth', ghost: true })); foliage(b, [{ at: [-0.42, h * 1.02, 0.08], r: 0.32 }, { at: [0.4, h * 1.0, 0.08], r: 0.28 }, { at: [0, h * 0.95, 0.06], r: 0.24 }], { leaf: 0.17, thick: 0.6 }); });
  b.at([-4.9, 0.1, -4.35], 0, () => door(b, 0.74, 1.7, 0x9c4f35, { arch: 0.37 })); b.at([-5.45, 0.02, -3.55], 0, () => pot(b, 0.24, 0.42, HUE.tile, 'agave')); b.at([-2.05, 0.02, -1.1], 0, () => pot(b, 0.22, 0.36, 0x9c5a3a, 'flower'));
}

function front(b: Builder): void {
  // Two steps, the lower one with room for a queue.
  b.at([-0.1, -0.3, -0.45], 0, () => stone(b, 2.1, 0.46, 0.7, { color: 0xd8b88c, kind: 'stone', wear: 0.1 }, { bites: 7 })); b.at([-0.1, -0.2, -0.82], 0, () => stone(b, 1.6, 0.51, 0.5, { color: 0xe0c69a, kind: 'stone', wear: 0.1 }, { bites: 6 }));
  b.at([-0.1, 0.3, FRONT - 0.4], 0, () => door(b, 1.06, 1.98, 0x7c2f45, { arch: 0.53 }));
  // The deed of the house: two trees in two tubs, one graft over the door, eighty years old.
  for (const s of [-1, 1]) { b.at([-0.1 + s * 1.12, 0, -0.62], 0, () => b.lathe([[0.24, 0], [0.3, 0.05], [0.33, 0.4], [0.36, 0.42], [0.36, 0.5], [0.3, 0.5], [0.29, 0.44], [0, 0.44]], 18, { color: s < 0 ? HUE.tile : 0x9c5a3a, kind: 'terracotta', wear: 0.14 })); b.tube(curve([[-0.1 + s * 1.12, 0.4, -0.62], [-0.1 + s * 1.02, 1.1, -0.66], [-0.1 + s * 1.0, 1.9, -0.7], [-0.1 + s * 0.55, 2.5, -0.72], [-0.1 - s * 0.02, 2.68, -0.72], [-0.1 - s * 0.5, 2.82, -0.72], [-0.1 - s * 1.15, 2.72, -0.72]], 24), (t) => 0.095 * (1.15 - 0.7 * t), 10, { ...BARK, color: s < 0 ? 0x7d5f4a : 0xa08a72 }); }
  for (let k = 0; k < 6; k++) b.at([-0.1 - 0.17 + k * 0.068, 2.68 + 0.012 * sin(k), -0.72], 0, () => b.lathe([[0.09, -0.04], [0.145, 0], [0.09, 0.04]], 12, { color: k % 3 === 1 ? 0xeadbb8 : HUE.mended, kind: 'cloth', ghost: true }), 0, PI / 2);
  b.at([-0.06, 2.4, -0.6], 0, () => { b.tube([[-0.03, 0.2, -0.02], [-0.05, 0, 0]], 0.012, 4, { color: HUE.mended, kind: 'cloth', ghost: true }); b.at([-0.05, -0.08, 0], 0, () => b.lathe([[0, 0], [0.1, 0], [0.108, 0.02], [0.06, 0.035], [0, 0.03]], 16, { color: SEAL, kind: 'plain', wear: 0.1, ghost: true }), PI / 2); });
  foliage(b, [{ at: [-1.2, 2.72, -0.66], r: 0.34 }, { at: [-0.75, 2.86, -0.62], r: 0.24 }], { leaf: 0.19, flower: 0.6, thick: 1.7 }); foliage(b, [{ at: [1.0, 2.72, -0.66], r: 0.34 }, { at: [0.55, 2.86, -0.62], r: 0.24 }], { leaf: 0.17, thick: 1.7, low: 0x6f7d55, high: 0xb5bd8a });
  // The study: one brings one's branch to the sill. Behind, the acts of the year, waiting to take.
  b.at([2.5, 0.95, FRONT], 0, () => {
    b.at([0, -0.08, 0.04], 0, () => stone(b, 2.3, 0.1, 0.5, TRIM, { bites: 5 }));
    b.at([-0.62, 0.03, 0.02], 0.1, () => deed(b, 0.62)); b.at([0.66, 0.03, 0.05], -0.1, () => deed(b, 0.5, 0x6f7d55, 0xb9d45a, 0.13));
    b.at([0.06, 0.03, 0.08], 0.15, () => { b.box(0.34, 0.03, 0.24, { color: HUE.wood, kind: 'wood', bevel: 0.008, ghost: true }); b.at([0.02, 0.03, 0], 0, () => { b.at([-0.08, 0.02, 0], 0, () => b.lathe([[0.028, -0.05], [0.04, 0], [0.028, 0.05]], 10, { color: HUE.mended, kind: 'cloth', ghost: true }), PI / 2); b.at([0.07, 0, 0.02], 0, () => b.lathe([[0.02, 0], [0.022, 0.09], [0.008, 0.14], [0, 0.14]], 8, { color: SEAL, kind: 'plain', ghost: true })); b.tube([[-0.02, 0.012, 0.09], [0.13, 0.012, 0.08]], 0.009, 4, { color: 0xb9b0ad, kind: 'metal', ghost: true }); }); });
    for (const [y, n] of [[0.25, 4], [0.92, 4]] as const) { timber(b, [-0.95, y - 0.02, -1.5], [0.95, y - 0.02, -1.5], 0.04, 0.24, { color: HUE.wood, kind: 'wood', ghost: true }); for (let k = 0; k < n; k++) b.at([-0.7 + k * 0.47, y, -1.5], 0, () => deed(b, 0.5 + 0.08 * (k % 2), [HUE.leaf, 0x6f7d55, 0x8f9a4a][k % 3], [0x9db577, 0xb9d45a][k % 2], 0.12)); }
    b.lamp([0, 1.2, -0.7], 3, 0.65);
  });
  // Those that have not taken are left by the wall; nobody likes to throw them out.
  b.at([3.75, 0.02, -0.42], 0.1, () => { deed(b, 0.6, 0x9a8878, 0x9a8878, 0.14, false); b.at([0.42, 0, 0.05], 0.3, () => deed(b, 0.48, 0x9a8878, 0x9a8878, 0.13, false)); b.at([0.2, 0, 0.3], 0, () => { for (let k = 0; k < 3; k++) b.at([0, k * 0.07, 0], k, () => b.lathe([[0.07, 0], [0.11, 0.15], [0.12, 0.17], [0.09, 0.15], [0, 0.03]], 11, { color: HUE.tile, kind: 'terracotta', ghost: true })); }); });
  b.at([1.42, 0.02, -0.45], 0, () => stool(b, 0.42, 0.17));
  // The clerk's window.
  b.at([4.9, 1.0, -1.0], 0, () => { sash(b, 1.12, 1.08, { frame: 0x7c2f45, lit: 0.6 }); b.at([0, 0, 0.36], 0, () => { shutters(b, 1.16, 1.1, 0x7c2f45, [0.15, 0.35]); sill(b, 1.12, 0.32, TRIM); }); }); b.at([4.9, 2.42, -0.62], 0, () => awning(b, 1.6, { out: 0.8, drop: 0.36, a: 0x8c3a52, hem: 0.22 }));
  b.at([4.75, 0.02, -0.25], 0, () => { b.at([0, 0.36, 0], 0, () => planks(b, 1.25, 0.34, 0x9a7048, 0.17, 0.05)); for (const s of [-0.48, 0.48]) b.at([s, 0, 0], 0, () => b.box(0.14, 0.31, 0.28, { color: 0xd8b88c, kind: 'stone', bevel: 0.02 })); }); b.at([5.65, 0.02, -0.2], 0, () => pot(b, 0.24, 0.4, HUE.tile, 'herb'));
  b.at([3.98, 2.75, FRONT + 0.05], 0, () => bracket(b, 0.95, () => plaque(b, 0.78, 0.86, 0x4f6b3a, GRAFT)));
  b.at([1.12, 2.22, FRONT], 0, () => { timber(b, [0, 0, 0], [0, 0.03, 0.34], 0.06); b.at([0, 0, 0.3], 0, () => lantern(b, 0.08, 1, 0.5, 4)); });
  b.at([-4.35, 2.45, -4.0], 0, () => { timber(b, [0, 0, 0], [0, 0.03, 0.42], 0.06); b.at([0, 0, 0.38], 0, () => lantern(b, 0.08, 1, 0.6, 5)); });
  // The broken line, painted under the loggia: pride of the house.
  const teeth = 17; b.sheet((u, v) => [3.95 - 5.5 * (1 - u), 2.72 + 0.055 * (Math.abs((((u * teeth) % 1) * 2) - 1) * 2 - 1) + (v - 0.5) * 0.05, FRONT + 0.035], teeth * 2, 1, 0.006, { color: 0x9c2f5a, kind: 'plaster', wear: 0.35, ghost: true });
}
function loggia(b: Builder): void {
  for (const [k, x] of [-0.5, 1.2, 2.9].entries()) b.at([x, UP, FRONT - 0.2], 0, () => {
    timber(b, [-0.7, 0.66, 0], [0.7, 0.66, 0], 0.07, 0.2, { color: 0xc9785a, kind: 'terracotta', wear: 0.12 });
    for (let n = 0; n < 6; n++) { if (k === 2 && n === 3) continue; b.at([-0.56 + n * 0.224, 0, 0], 0, () => b.lathe([[0.055, 0], [0.05, 0.05], [0.03, 0.09], [0.062, 0.24], [0.05, 0.36], [0.026, 0.48], [0.05, 0.56], [0.055, 0.63]], 9, { color: [0xe3cba2, 0xd9b98c][n % 2], kind: 'terracotta', wear: 0.12, ghost: true })); }
  });
  b.at([1.2, UP, -2.98], 0, () => { b.at([0, 0, 0.0], 0, () => door(b, 0.95, 1.8, 0x4c7f78, { arch: 0.2 })); for (const x of [-1.55, 1.55]) b.at([x, 0.75, 0.0], 0, () => { sash(b, 0.6, 0.8, { frame: 0x4c7f78, lit: 0.6 }); shutters(b, 0.64, 0.82, 0x4c7f78, [0.2, 0.3]); }); });
  b.at([2.4, UP, -1.95], 0, () => { b.at([0, 0.62, 0], 0, () => b.lathe([[0, -0.02], [0.4, -0.02], [0.42, 0.01], [0.4, 0.04], [0, 0.04]], 20, { color: HUE.wood, kind: 'wood', wear: 0.1 })); b.tube([[0, 0, 0], [0, 0.6, 0]], 0.04, 8, { color: HUE.dark, kind: 'wood' }); b.at([0.05, 0.66, 0], 0, () => deed(b, 0.5, HUE.leaf, 0xb9d45a, 0.12)); }); b.at([3.2, UP, -2.0], 0, () => stool(b, 0.45, 0.19));
  b.at([0.35, UP, -2.5], 0, () => pot(b, 0.2, 0.36, HUE.tile, 'flower')); b.at([1.2, UP + 1.98, -1.9], 0, () => lantern(b, 0.25, 1.1, 0.7, 4.5)); b.lamp([2.9, UP + 1.5, -1.9], 3, 0.4);
  // Hung out to air.
  b.at([2.9, UP + 0.7, FRONT - 0.06], 0, () => { b.sheet((u, v) => [(u - 0.5) * 0.9, -0.55 + v * 0.56 - 0.02 * sin(u * 9), 0.05 + 0.02 * sin(u * 11) * (1 - v)], 10, 3, 0.02, { color: 0x9c2f5a, kind: 'cloth', wear: 0.12, ghost: true }); b.sheet((u, v) => [(u - 0.5) * 0.9, -0.47 + v * 0.06 - 0.02 * sin(u * 9), 0.066 + 0.02 * sin(u * 11) * 0.9], 10, 1, 0.004, { color: 0xeadbb8, kind: 'cloth', ghost: true }); });
}
function roof(b: Builder): void {
  b.at([1.2, 5.2, FRONT + 0.02], 0, () => tiles(b, 5.9, 0.62, 0.24));
  // The garden above: a trellis, beds along the edge; it has long since come down to see the street.
  for (const [x, z, h] of [[-1.1, -1.6, 1.55], [1.3, -1.6, 1.7], [3.5, -1.6, 1.5], [-1.0, -4.2, 1.7], [3.4, -4.2, 1.65]]) timber(b, [x, 5.45, z], [x + b.between(-0.05, 0.05), 5.45 + h, z], 0.11, 0.11, { color: 0x7d5f4a, kind: 'wood', wear: 0.2 });
  timber(b, [-1.4, 7.05, -1.6], [3.85, 7.02, -1.6], 0.11, 0.13, { color: 0x7d5f4a, kind: 'wood', wear: 0.2 }); timber(b, [-1.3, 7.15, -4.2], [3.7, 7.1, -4.2], 0.11, 0.13, { color: 0x7d5f4a, kind: 'wood', wear: 0.2 });
  for (let k = 0; k < 8; k++) { const x = -1.15 + k * 0.66; timber(b, [x, 7.14, -1.2 + b.between(-0.1, 0.1)], [x + b.between(-0.06, 0.06), 7.22, -4.5], 0.06, 0.09, { color: 0x86684f, kind: 'wood', wear: 0.2, ghost: true }); }
  climber(b, [[3.6, 5.5, -1.55], [3.55, 6.4, -1.5], [3.2, 7.15, -1.5], [1.9, 7.3, -1.55], [0.6, 7.25, -1.6]], { r: 0.36, hang: 0.8, flower: 0.55 });
  climber(b, [[2.2, 5.85, -1.15], [3.1, 5.95, -0.95], [3.85, 5.75, -0.8], [4.05, 5.1, -0.72], [4.1, 4.2, -0.72]], { r: 0.36, hang: 1.2, flower: 0.6 });
  for (const [x, z, r, plant] of [[-0.9, -1.35, 0.22, 'agave'], [0.2, -1.4, 0.26, 'herb'], [1.0, -1.35, 0.18, 'flower']] as const) b.at([x, 5.92, z + 0.18], 0, () => pot(b, r, r * 1.6, HUE.tile, plant));
  // On the clerk's roof, a lemon tree in its tub; over the court, a green that spills.
  b.at([4.9, 2.95, -1.9], 0, () => { b.lathe([[0.26, 0], [0.33, 0.04], [0.36, 0.45], [0.3, 0.46], [0, 0.42]], 16, { color: 0x9c5a3a, kind: 'terracotta', wear: 0.12 }); b.tube(curve([[0, 0.4, 0], [0.06, 0.9, 0.02], [-0.04, 1.4, 0]], 8), (t) => 0.06 * (1 - 0.4 * t), 7, BARK); foliage(b, [{ at: [-0.05, 1.65, 0.05], r: 0.46 }, { at: [0.34, 1.45, 0.1], r: 0.3 }, { at: [-0.38, 1.4, 0], r: 0.3 }], { leaf: 0.21, thick: 1.8 }); });
  climber(b, [[-5.8, 3.3, -4.1], [-4.8, 3.42, -3.95], [-3.6, 3.36, -3.92], [-2.9, 3.4, -3.92]], { r: 0.3, hang: 1.0, flower: 0.45 });
}
/** The cistern: eleven petals of fired clay that lean out to catch the night, and what they catch goes down to the house. */
function tower(b: Builder): void {
  const at: P3 = [-2.15, 0, -3.35], R = 1.22, H = 6.7;
  b.at(at, 0, () => {
    adobe(b, { look: { color: 0xe6c79c, wear: 0.12 }, foot: { h: 0.6, look: FOOT, out: 0.05 }, reveal: ROOM, trim: TRIM, soft: 0.05, chips: 6, cell: 0.085, bodies: [{ w: R * 2, h: H, d: R * 2, round: R * 0.98, batter: 0.16 }], holes: [{ flat: archway(0.42, 0.85, 0, 0, 0.21), at: [-0.1, 3.9, R - 0.1], deep: 0.4, frame: [0.09, 0.04] }, { flat: less(round(0.2), rect(0.02, 0.02, 3, 3)), at: [0.05, 5.6, R - 0.12], deep: 0.35, frame: [0.08, 0.04] }], scars: [{ at: [-0.8, 2.2, 0.85], size: 0.8, tall: 0.9 }] });
    b.lathe([[R - 0.1, H - 0.25], [R + 0.08, H - 0.2], [R + 0.13, H - 0.08], [R + 0.04, H], [R - 0.2, H + 0.02]], 26, TRIM);
    const n = 11; for (let k = 0; k < n; k++) b.at([0, H - 0.05, 0], (k / n) * PI * 2, () => {
      const tall = 1.05 + 0.1 * (k % 2), form = (u: number, v: number): P3 => { const s = u * 2 - 1, half = 0.42 * (0.62 + 0.75 * sin(v * 2.3)) * (v > 0.72 ? Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.29) ** 2)) : 1) + 0.01, out = R - 0.16 + 0.12 * v + 0.62 * v * v; return [s * half, tall * v - 0.1 * v * v * v, out - 0.1 * s * s * (0.6 + v)]; };
      b.sheet(form, 6, 9, 0.055, { color: tinted2(b, k % 2 ? 0xc9785a : 0xd68f6c), kind: 'terracotta', wear: 0.14, ghost: true }, { color: 0xe8cfa8, kind: 'terracotta', wear: 0.1 });
      b.tube(Array.from({ length: 7 }, (_, i) => { const p = form(0.5, i / 6.6); return [p[0], p[1], p[2] + 0.02] as P3; }), (t) => 0.035 * (1 - 0.6 * t), 5, { color: 0x9c5a3a, kind: 'terracotta', ghost: true, fine: true });
    });
    b.at([0, H + 0.45, 0], 0, () => pool(b, 0, R - 0.1));
  });
  main(b, [[-2.0, 6.2, -2.1], [-1.82, 5.9, -1.75], [-1.82, 4.3, -1.35], [-1.5, 3.9, -0.93], [-1.5, 3.1, -0.93], [-1.25, 2.95, -0.95], [-1.2, 2.95, -1.25]], 0.075, { every: 1.6 });
  b.at([-2.25, 3.9, -2.35], 0, () => sash(b, 0.4, 0.8, { frame: 0x4c7f78, lit: 0.7, bars: [1, 2] }));
}
