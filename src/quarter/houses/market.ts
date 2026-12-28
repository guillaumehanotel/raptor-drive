import { box } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { banner, basket, climber, foliage, HUE, jug, lantern, pot, sack, sheaf, timber } from '../fittings';
import type { House } from '../house';
import { bin, jar, mound, parasol, patched, pile, planks, pool, post, rootSock, rug, scales, stool, tool, trestle, washing, watering } from '../parts-e';

const RED = 0x9c3b2c, CREAM = 0xeadbb8, OCHRE = 0xd6a04e, ROPE: Look = { color: 0xb08a58, kind: 'straw', ghost: true }, POLE: Look = { color: 0x8a5d3a, kind: 'wood', wear: 0.2 };
const FLOOR = 0.1;
/** Where the parasols go: from the box at the left end, between the stalls, to the far end. */
const RAIL: P3[] = curve([[-9.6, 2.62, -0.5], [-7.4, 2.62, 0.2], [-4.6, 2.64, 0.25], [-2.3, 2.66, -0.9], [-1.2, 2.66, -3.3], [1.2, 2.66, -3.9], [2.4, 2.66, -1.6], [4.6, 2.64, 0.2], [7.2, 2.62, 0.25], [9.6, 2.62, -0.6]], 70);

/**
 * The market of what has fallen: nobody picks anything here, one gathers in the morning. No walls, a wood of posts, the
 * sails of a boat that never came. Shade is dearer than fruit: it is let by the hour, a parasol that follows its rail
 * and its customer. The best place, in the middle, has been empty for eleven years. It is swept every day.
 */
export const house: House = {
  name: 'Marché de la tombée', w: 20, deep: 8,
  draw(b: Builder): void { ground(b); masts(b); sails(b); rail(b); stalls(b); behind(b); },
  folk: [
    { who: 'pumpkin', at: [-7.9, FLOOR, -2.0], face: 0.1, act: 'serve', holds: 'crate' }, { who: 'mushroom.2', at: [-6.5, 0.03, 0.55], face: -2.6, act: 'talk' },
    { who: 'potato.3', at: [-4.35, FLOOR, -4.5], face: 0.2, act: 'talk' }, { who: 'leek', at: [4.3, FLOOR, -2.1], face: -0.1, act: 'water', holds: 'watering' },
    { who: 'aubergine.4', at: [8.4, FLOOR, -1.9], face: -0.2, act: 'wave' }, { who: 'carrot', at: [6.1, FLOOR, -5.0], face: -0.3, act: 'watch' },
    { who: 'garlic.2', at: [2.15, FLOOR, -1.75], face: 0.4, act: 'sleep' }, { who: 'pear.3', at: [-0.9, FLOOR, -0.15], face: 2.7, act: 'watch' },
    { who: 'onion.4', at: [4.6, 0.03, 0.85], face: -1.6, act: 'carry', holds: 'crate' }, { who: 'tomato.5', at: [2.9, 0.03, 0.7], face: 1.1, act: 'talk' },
  ],
};

function ground(b: Builder): void {
  b.clay(box(20, 0.9, 8.1, 0.05).at(0, FLOOR - 0.9, -4.05).uneven(0.022, 0.9, 4, 2), (x, _, z) => ({ color: Math.abs(x) < 1.4 && z < -1.2 && z > -4.2 ? 0xd2a271 : 0xb98458, kind: 'sand' }), { cell: 0.3, error: 0.02, care: 0.4 });
  for (let x = -9.9, k = 0; x < 9.6; k++) { const w = Math.min(9.95 - x, b.between(0.7, 1.5)); if (k % 6 !== 4) b.at([x + w / 2, 0, -0.05], b.between(-0.02, 0.02), () => b.clay(box(w - 0.02, 0.5, 0.34, 0.05).at(0, -0.36, 0).uneven(0.012, 0.3, k), { color: b.pick([0xcfa677, 0xbf9068, 0xd8b88c]), kind: 'stone', wear: 0.1 }, { cell: 0.08, error: 0.01, care: 0.3 })); x += w; }
  // What fell on the way, and leaves.
  for (let k = 0; k < 46; k++) { const x = b.between(-9.5, 9.5), z = b.between(-6.5, 1.3); if (Math.abs(x) < 1.5 && z < -0.9) continue; b.blade([x, z < -0.2 ? FLOOR + 0.02 : 0.04, z], b.random() * 6, 0.05, b.between(0.08, 0.16), 0.06, 0.1, 0x9a6a2e, k % 3 ? 0xc98a3a : 0x8f9a4a, 2); }
}

/** x, z, height, how it leans along x and z; the wrapped ones are for leaning on. */
const MASTS: [x: number, z: number, h: number, dx: number, dz: number, wrap?: number][] = [
  [-9.5, -0.35, 3.0, -0.1, 0.08], [-6.0, -0.3, 2.5, 0.05, 0.1, RED], [-9.4, -4.0, 3.8, -0.12, -0.05], [-5.7, -3.4, 4.1, 0.06, 0], [-9.2, -7.4, 2.7, -0.1, -0.1], [-5.4, -7.3, 3.1, 0, -0.12], [-3.2, -0.5, 3.4, 0.1, 0.1, 0x7d94a8],
  [-2.3, -6.7, 4.4, -0.05, 0], [2.5, -4.3, 4.3, 0.12, 0.05], [2.9, -0.45, 3.5, -0.05, 0.1, OCHRE], [3.2, -7.2, 3.0, 0, -0.1], [5.9, -0.3, 2.45, 0.04, 0.1], [6.6, -3.5, 4.0, 0.08, 0], [9.5, -0.4, 3.1, 0.1, 0.1, RED], [9.4, -4.4, 3.7, 0.12, 0], [9.2, -7.3, 2.6, 0.1, -0.1],
];
const tip = (k: number, down = 0.08): P3 => { const [x, z, h, dx, dz] = MASTS[k]; return [x + dx, FLOOR + h - down, z + dz]; };
function masts(b: Builder): void {
  MASTS.forEach(([x, z, h, dx, dz, wrap], k) => {
    const r = 0.055 + h * 0.011;
    b.at([x, FLOOR - 0.05, z], b.random() * 6, () => b.clay(box(0.4, 0.3, 0.38, 0.05).uneven(0.02, 0.2, k), { color: 0xcfb185, kind: 'stone', wear: 0.05 }, { cell: 0.08, error: 0.012, care: 0.3 }));
    b.tube(Array.from({ length: 6 }, (_, n) => { const t = n / 5; return [x + dx * t + 0.025 * Math.sin(n * 2.3 + k), FLOOR + h * t, z + dz * t + 0.02 * Math.cos(n * 1.9 + k)] as P3; }), (t) => r * (1.08 - 0.3 * t), 9, { ...POLE, color: [0x8a5d3a, 0x7a4f33, 0x9a7350][k % 3] });
    if (wrap) { for (let n = 0; n < 7; n++) b.at([x + dx * 0.33, FLOOR + 0.82 + n * 0.066, z + dz * 0.33], b.random() * 6, () => b.lathe([[r * 1.05, -0.035], [r * 1.5, -0.01], [r * 1.52, 0.02], [r * 1.05, 0.045]], 12, { color: n % 3 === 1 ? CREAM : wrap, kind: 'cloth', ghost: true }), 0.09, 0.07); }
    // Its rope, turned about a pin, and what is left of it in a coil.
    b.at([x + dx * 0.4, FLOOR + 1.38, z + dz * 0.4], 0.6 * (k % 5), () => { b.tube([[-0.13, 0, r + 0.02], [0.13, 0.01, r + 0.02]], 0.017, 5, { color: HUE.dark, kind: 'wood', ghost: true, fine: true }); for (let n = 0; n < 3; n++) b.lathe([[r + 0.012, n * 0.03 - 0.05], [r + 0.028, n * 0.03 - 0.035], [r + 0.012, n * 0.03 - 0.02]], 10, { ...ROPE, fine: true }); });
    if (h > 3.3) b.tube([[x + dx, FLOOR + h - 0.1, z + dz], [x + dx * 0.4 + 0.12, FLOOR + 1.4, z + dz * 0.4 + 0.1]], 0.009, 4, ROPE);
  });
  // Beams between some of them.
  for (const [a, c, down] of [[2, 3, 0.7], [7, 10, 0.3], [4, 5, 0.25], [12, 14, 0.8], [10, 15, 0.25]] as const) timber(b, tip(a, down), tip(c, down), 0.09, 0.11, { ...POLE, ghost: true });
}
function sails(b: Builder): void {
  // Three heights, and a hole between them over the empty place: that is where the sun comes down.
  patched(b, [tip(0, 0.2), tip(1, 0.05), tip(3, 0.35), tip(2, 0.25)], [RED, CREAM, RED, CREAM, RED, CREAM, RED], 0.42);
  patched(b, [tip(2, 0.15), tip(3, 0.1), tip(5, 0.15), tip(4, 0.1)], [OCHRE, 0xc98f45, CREAM, OCHRE], 0.5);
  patched(b, [[-3.05, 3.42, -0.3], [-1.75, 3.55, -3.9], [-2.6, 3.3, -6.6], tip(3, 0.12)], [CREAM, OCHRE, CREAM, 0xc9b48a], 0.4, { patches: 4 });
  patched(b, [tip(9, 0.12), tip(11, 0.05), tip(12, 0.4), tip(8, 0.25)], [OCHRE, CREAM, OCHRE, CREAM, 0xc98f45], 0.42, { patches: 4 });
  patched(b, [tip(11, 0.02), tip(13, 0.2), tip(14, 0.25), tip(12, 0.3)], [RED, CREAM, RED, 0x8c3427, CREAM, RED], 0.4);
  patched(b, [tip(8, 0.1), tip(12, 0.1), tip(14, 0.12), tip(10, 0.1)], [0xc98f45, OCHRE, 0xb8604a, OCHRE, CREAM], 0.5);
  // The one that came from a boat: it hangs from its yard behind the empty place, its belts still on it.
  const from: P3 = [-3.2, 4.3, -6.55], to: P3 = [2.5, 3.45, -6.35], lug = (u: number, v: number, off = 0): P3 => { const x = -2.75 + 5.1 * u + 0.25 * v * (u - 0.4), top = from[1] - 0.07 + ((x - from[0]) / (to[0] - from[0])) * (to[1] - from[1]), low = 1.12 - 0.12 * u + 0.1 * Math.sin(u * Math.PI); return [x, top + (low - top) * v, -6.4 + 0.42 * Math.sin(v * 2.6) * Math.sin(0.35 + u * 2.4) + 0.03 * Math.sin(u * 23) * v + off]; };
  timber(b, from, to, 0.1, 0.12, { ...POLE, ghost: true });
  for (let k = 0; k < 8; k++) { const tone = [RED, 0x8c3427, RED, 0xa84c38, RED, 0x8c3427, 0xa34634, RED][k]; b.sheet((u, v) => lug((k + u) / 8, 1 - v), 3, 9, 0.016, { color: tone, kind: 'cloth', wear: 0.2, ghost: true }); }
  for (let k = -3; k <= 3; k++) { const a = k * 0.42, long = 1.42 - 0.07 * Math.abs(k); b.sheet((u, v) => { const d = 0.3 + (1 - v) * long, w = (u - 0.5) * 0.36 * Math.sin(Math.PI * (0.1 + 0.86 * (1 - v)) ** 1.25), x = Math.sin(a) * d + Math.cos(a) * w, y = Math.cos(a) * d - Math.sin(a) * w; return lug(0.5 + x / 5.1, 0.86 - y / 2.55, 0.028); }, 3, 9, 0.004, { color: 0xe3c58c, kind: 'cloth', wear: 0.25, ghost: true }); }
  for (const v of [0.25, 0.55, 0.85]) b.tube(Array.from({ length: 13 }, (_, k) => lug(k / 12, v, 0.035)), 0.02, 5, { ...POLE, ghost: true });
  for (const [u, v, w, h, tint] of [[0.12, 0.62, 0.1, 0.16, 0x7d94a8], [0.7, 0.2, 0.12, 0.13, CREAM], [0.82, 0.7, 0.09, 0.15, OCHRE]]) b.sheet((s, t) => lug(u + s * w, v + (1 - t) * h, 0.022), 4, 4, 0.004, { color: tint, kind: 'cloth', ghost: true });
  // A flap that hangs before the two low ones, with the broken line on it.
  for (const [a, c, ink] of [[tip(0, 0.24), tip(1, 0.1), RED], [tip(11, 0.06), tip(13, 0.24), 0x8c3427]] as const) {
    const at = (u: number, v: number, off = 0): P3 => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - 0.16 * Math.sin(u * Math.PI) - v * (0.42 + 0.05 * Math.sin(u * 19)), a[2] + (c[2] - a[2]) * u + 0.05 + 0.035 * Math.sin(u * 17) * v - 0.12 * Math.sin(u * Math.PI) + off];
    b.sheet((u, v) => at(u, 1 - v), 18, 3, 0.014, { color: ink, kind: 'cloth', wear: 0.15, ghost: true });
    const teeth = 7; b.sheet((u, v) => at(0.02 + u * 0.96, 0.5 + 0.17 * (Math.abs((((u * teeth) % 1) * 2) - 1) * 2 - 1) + (0.5 - v) * 0.2, 0.012), teeth * 4, 1, 0.003, { color: HUE.chevron, kind: 'cloth', ghost: true });
  }
}
function rail(b: Builder): void {
  b.tube(RAIL, 0.03, 8, { color: HUE.iron, kind: 'metal', wear: 0.2, ghost: true });
  const hook = (from: P3, at: number): void => { const to = RAIL[at]; b.tube(curve([from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.1, (from[2] + to[2]) / 2], [to[0], to[1] + 0.12, to[2]], [to[0], to[1] + 0.02, to[2]]], 10), 0.02, 6, { color: HUE.iron, kind: 'metal', ghost: true }); };
  const near = ([x, , z]: P3) => RAIL.reduce((best, p, k) => (Math.hypot(p[0] - x, p[2] - z) < Math.hypot(RAIL[best][0] - x, RAIL[best][2] - z) ? k : best), 0);
  for (const k of [0, 6, 8, 9, 13]) { const p = tip(k, MASTS[k][2] - 2.45); hook(p, near(p)); }
  for (const [k, x, y] of [[1, -6, 2.55], [11, 5.9, 2.5]] as const) hook([x, y + 0.02, tip(k)[2]], near([x, 0, 0]));
  const hang = (at: number, r: number, a: number, c: number, turn: number) => { const [x, y, z] = RAIL[at]; b.at([x, y, z], turn, () => { for (const s of [-0.07, 0.07]) b.at([s, 0.03, 0], 0, () => b.lathe([[0.04, -0.012], [0.05, 0], [0.04, 0.012]], 10, { color: HUE.brass, kind: 'metal', ghost: true }), Math.PI / 2); b.box(0.2, 0.05, 0.035, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, -0.5, 0], 0, () => parasol(b, r, a, c, 0.95, 0.1)); }); };
  // One is let, for longer than was paid. Two wait at the box.
  hang(near([2.35, 0, -1.8]), 0.92, OCHRE, CREAM, 0.3); hang(near([-9.0, 0, 0]), 0.6, RED, CREAM, 0); hang(near([-4.0, 0, 0.2]), 0.72, 0x7d94a8, CREAM, 0.7);
  // The box: a glass of sand for each hour, pegs, a slot worn by the coins.
  b.at([-8.75, FLOOR, -0.15], 0.1, () => {
    b.box(0.5, 1.02, 0.34, { color: 0x8c4a34, kind: 'wood', wear: 0.2, bevel: 0.03, soft: true }); b.at([0, 1.02, 0], 0, () => b.box(0.6, 0.07, 0.44, { color: HUE.wood, kind: 'wood', bevel: 0.02, soft: true, ghost: true }));
    for (const x of [-0.16, 0.02, 0.18]) b.at([x, 1.09, 0.02], 0, () => { b.lathe([[0.055, 0], [0.055, 0.02], [0.045, 0.03], [0.04, 0.09], [0.01, 0.125], [0.04, 0.16], [0.045, 0.22], [0.055, 0.23], [0.055, 0.25], [0, 0.25]], 10, { color: x > 0 ? 0xe3bf86 : 0xcfe0d8, kind: x > 0 ? 'sand' : 'glass', ghost: true }); });
    b.at([0, 0.74, 0.172], 0, () => { b.box(0.2, 0.02, 0.012, { color: 0x20160f, kind: 'plain', ghost: true, bevel: 0 }); b.at([0, -0.32, 0], 0, () => parasolMark(b)); });
  });
}
/** Painted on the box: half a disc over a small bean. */
function parasolMark(b: Builder): void {
  b.slab([...Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [Math.cos(a) * 0.17, 0.1 + Math.sin(a) * 0.13] as [number, number]; })], 0.012, { color: CREAM, kind: 'plain', bevel: 0.004, front: true, ghost: true });
  b.at([0, -0.09, 0], 0, () => b.box(0.018, 0.2, 0.012, { color: CREAM, kind: 'plain', bevel: 0.003, ghost: true }));
}

function stalls(b: Builder): void {
  const y = FLOOR;
  // 1. Fruit of the morning, in crates that lean toward the street.
  b.at([-7.8, y, -1.2], 0.04, () => {
    trestle(b, 2.7, 0.55, 0.42, 0x7a4f33);
    [[-0.92, [0xd9812e, 0xe39a3c]], [-0.3, [0xc9a02e, 0xd9b848]], [0.32, [0x7c2f45, 0x93405a]], [0.94, [0xc7502f, 0xd96a3c]]].forEach(([x, tint], k) => b.at([x as number, 0.46, 0.05], 0, () => bin(b, 0.6, 0.6, 0.24, () => pile(b, 0.54, 0.54, k === 2 ? 0.05 : 0.068, tint as number[], 0.09)), 0.38));
    b.at([-0.98, 0, 0.68], 0.1, () => bin(b, 0.62, 0.44, 0.3, () => pile(b, 0.56, 0.38, 0.06, [0x8f9a4a, 0xa8a84a], 0.1))); b.at([-0.25, 0, 0.72], -0.08, () => bin(b, 0.62, 0.44, 0.26, () => pile(b, 0.56, 0.38, 0.045, [0x4a3550, 0x5d3f5f], 0.08)));
    b.at([0.6, 0, 0.8], 0, () => basket(b, 0.25, 0.26, () => pile(b, 0.34, 0.34, 0.06, [0xd9812e, 0xc7502f], 0.12))); b.at([1.12, 0, 0.62], 0, () => basket(b, 0.19, 0.2, () => foliage(b, [{ at: [0, 0.05, 0], r: 0.16 }], { leaf: 0.1 })));
    b.at([1.55, 0.02, -0.2], 0, () => { post(b, 1.75, 0.04, POLE, false); timber(b, [0, 1.7, -0.02], [-0.05, 1.7, 0.55], 0.05); b.at([-0.04, 1.68, 0.48], Math.PI / 2 + 0.3, () => scales(b, 0.56, 0.2)); });
  });
  // 2. Earths, poured in cones on the ground: one tastes with the tip of the foot.
  b.at([-4.35, y, -2.95], -0.06, () => {
    b.sheet((u, v) => [(u - 0.5) * 2.9, 0.025 + 0.012 * Math.sin(u * 17 + v * 9), (0.5 - v) * 1.75], 10, 6, 0.012, { color: 0xc9a878, kind: 'cloth', wear: 0.2, ghost: true });
    for (const s of [-1, 1]) b.sheet((u, v) => [(u - 0.5) * 2.9, 0.034, s * 0.74 + (0.5 - v) * 0.12], 8, 1, 0.004, { color: RED, kind: 'cloth', ghost: true });
    ([[-1.05, -0.36, 0.36, 0.44, 0x6b3b28], [-0.3, -0.42, 0.33, 0.4, 0xb5563a], [0.42, -0.4, 0.37, 0.46, 0xd9a441], [1.1, -0.34, 0.3, 0.34, 0x9aa08a], [-0.7, 0.36, 0.3, 0.32, 0xe6d3b0], [0.02, 0.32, 0.33, 0.4, 0x3f302a], [0.75, 0.36, 0.31, 0.36, 0xc98a6a]] as const).forEach(([x, z, r, h, tint]) => { b.at([x, 0.04, z], 0, () => { b.lathe([[r * 1.02, 0], [r * 1.12, 0.05], [r * 1.05, 0.055], [r, 0.02], [0, 0.02]], 18, { color: 0x9a6236, kind: 'wood', ghost: true }); b.at([0, 0.02, 0], 0, () => mound(b, r * 0.98, h, tint)); }); });
    b.at([1.28, 0.03, 0.45], 0.5, () => { b.tube([[0, 0.03, 0], [0.02, 0.05, 0.32]], 0.014, 5, { color: HUE.wood, kind: 'wood', ghost: true }); b.at([0, 0.02, -0.05], 0, () => b.lathe([[0.02, 0], [0.07, 0.02], [0.08, 0.06], [0.06, 0.04], [0, 0.02]], 10, { color: HUE.copper, kind: 'copper', ghost: true })); });
    b.at([-1.62, 0, -0.5], 0.3, () => sack(b, 0.56, 0xb99a6c, 0x6b3b28)); b.at([-1.72, 0, 0.08], 1, () => sack(b, 0.42, 0xcbb187, 0xb5563a)); b.at([1.72, 0, -0.6], 1, () => sack(b, 0.62, 0xc3a578, 0xd9a441));
  });
  // 3. The best place. A clean table, a broom, the ring a jar has left.
  b.at([0, y, -2.75], 0, () => {
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, r = k % 2 ? 1.25 : 1.4; b.at([Math.cos(a) * r, -0.02, Math.sin(a) * r * 0.8 + 0.25], a, () => b.clay(box(0.95, 0.1, 0.8, 0.04).uneven(0.01, 0.3, k), { color: b.pick([0xe0cba0, 0xd6bd90, 0xead8b4]), kind: 'stone' }, { cell: 0.1, error: 0.01, care: 0.3 })); }
    b.at([0, -0.02, 0.25], 0, () => b.clay(box(1.8, 0.1, 1.5, 0.05).uneven(0.01, 0.4, 3), { color: 0xe6d3a8, kind: 'stone' }, { cell: 0.12, error: 0.01, care: 0.3 }));
    // Its frame has kept nothing but the rings of its cloth.
    for (const [x, z] of [[-1.25, 0.75], [1.3, 0.72], [-1.2, -0.7], [1.25, -0.72]]) timber(b, [x, 0, z], [x * 0.97, z > 0 ? 2.05 : 2.45, z], 0.075, 0.075, { color: 0xa8927a, kind: 'wood', wear: 0.4 });
    for (const z of [0.74, -0.7]) timber(b, [-1.4, z > 0 ? 2.05 : 2.45, z], [1.45, z > 0 ? 2.07 : 2.43, z], 0.06, 0.07, { color: 0xa8927a, kind: 'wood', wear: 0.4, ghost: true });
    for (const x of [-1.2, -0.42, 0.4, 1.22]) timber(b, [x, 2.08, 0.86], [x, 2.5, -0.85], 0.045, 0.05, { color: 0xa8927a, kind: 'wood', wear: 0.4, ghost: true });
    b.sheet((u, v) => [-1.2 + u * 0.34 + 0.05 * v, 2.02 - v * (0.32 - 0.2 * u) , 0.78 + 0.05 * Math.sin(u * 6 + v * 3)], 5, 5, 0.01, { color: 0xc9b48a, kind: 'cloth', wear: 0.5, ghost: true });
    for (let k = 0; k < 6; k++) b.at([-0.7 + k * 0.32, 2.01, 0.76], 0, () => b.lathe([[0.022, -0.004], [0.03, 0], [0.022, 0.004]], 8, { color: HUE.brass, kind: 'metal', ghost: true, fine: true }), Math.PI / 2);
    trestle(b, 2.1, 0.75, 0.78, 0xb39470);
    b.at([0.45, 0.785, 0.02], 0, () => b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.2 - v * 0.03; return [Math.sin(a) * r, 0, Math.cos(a) * r]; }, 24, 1, 0.002, { color: 0x6f5238, kind: 'plain', ghost: true }));
    b.at([1.2, 0, 0.12], 0.4, () => { b.tube([[0, 0.2, 0.18], [0, 1.15, -0.08]], 0.017, 6, { color: 0xb98548, kind: 'wood', ghost: true }); for (let k = 0; k < 14; k++) { const x = (k / 13 - 0.5) * 0.26; b.tube([[x * 0.35, 0.3, 0.155], [x, 0.0, 0.22 + 0.02 * (k % 2)]], 0.012, 4, { color: 0xd0a45a, kind: 'straw', ghost: true }); } });
    b.at([-1.3, 0, -0.25], 0.2, () => stool(b, 0.42, 0.18));
    // Those who remember leave something: a cup, turned over.
    b.at([-0.55, 0.785, 0.1], 0, () => b.lathe([[0.052, 0], [0.05, 0.01], [0.038, 0.085], [0, 0.09]], 12, { color: 0x3b4a9a, kind: 'terracotta', ghost: true }));
  });
  // 4. Water of four springs, by the ladle: jars on steps.
  b.at([4.45, y, -1.25], -0.03, () => {
    for (const [z, h, w] of [[-0.05, 0.5, 2.3], [0.5, 0.2, 2.5]] as const) b.at([0, h, z], 0, () => { planks(b, w, 0.5, 0x7a4f33, 0.25, 0.06); for (const s of [-1, 0, 1]) b.at([s * (w / 2 - 0.2), -h, 0], 0, () => b.box(0.14, h - 0.05, 0.42, { color: 0xb8603f, kind: 'brick', bevel: 0.02 })); });
    ([[-0.8, 0.5, -0.06, 0.78, 0x3b4a9a, 1], [0.02, 0.5, -0.08, 0.92, 0x2f4488, 1], [0.8, 0.5, -0.05, 0.7, 0x9c5a3a, 0], [-0.98, 0.2, 0.5, 0.42, 0xc77a52, 0], [-0.46, 0.2, 0.52, 0.34, 0x4b5fa8, 0], [0.46, 0.2, 0.5, 0.46, 0x3b4a9a, 0], [0.98, 0.2, 0.5, 0.36, 0xd2a271, 0]] as const).forEach(([x, h, z, tall, tint, fan], k) => b.at([x, h, z], (k % 3) * 0.2 - 0.2, () => { jar(b, tall, tint, { fan: fan > 0, lid: k === 2 }); if (k !== 2) b.at([0, tall * 0.93, 0], 0, () => pool(b, 0, tall * 0.17)); }));
    b.at([1.45, 0, 0.35], 0, () => { post(b, 1.5, 0.035, POLE, false); timber(b, [-0.3, 1.45, 0], [0.3, 1.47, 0], 0.045); for (const [x, l] of [[-0.24, 0.5], [-0.05, 0.6], [0.2, 0.46]]) b.at([x, 1.44, 0.05], 0, () => { b.tube([[0, 0, 0], [0, -l, 0.01]], 0.01, 5, { color: HUE.brass, kind: 'metal', ghost: true }); b.at([0, -l - 0.03, 0.03], 0, () => b.lathe([[0.02, -0.04], [0.055, -0.02], [0.06, 0.03], [0.05, 0.03], [0, -0.02]], 10, { color: HUE.brass, kind: 'metal', ghost: true })); }); });
  });
  // 5. Cloth, and socks for five toes.
  b.at([8.1, y, -1.15], 0.05, () => {
    trestle(b, 2.3, 0.8, 0.72, 0x8a5d3a);
    b.sheet((u, v) => [(u - 0.5) * 2.4, 0.758 - Math.max(0, v - 0.7) * 1.5, -0.35 + Math.min(v, 0.7) * 1.12 + 0.02 * Math.sin(u * 15) * v], 12, 8, 0.012, { color: 0x56697f, kind: 'cloth', wear: 0.12, ghost: true });
    const TINTS = [0xb9583f, 0xe6d6bd, 0xd9a441, 0x7d94a8, 0x8f9a5a, 0xdba184, 0x7c2f45, 0xefd9ae];
    for (let k = 0; k < 8; k++) { const row = k < 5 ? 0 : 1; b.at([-0.92 + (k - row * 5 + row * 0.5) * 0.24, 0.835 + row * 0.125, -0.02], b.between(-0.06, 0.06), () => b.lathe([[0, -0.3], [0.03, -0.3], [0.066, -0.29], [0.07, 0.29], [0.03, 0.3], [0, 0.3]], 14, { color: TINTS[k], kind: 'cloth', ghost: true }), Math.PI / 2); }
    for (let k = 0; k < 5; k++) b.at([0.55, 0.76 + k * 0.05, 0.0], b.between(-0.1, 0.1), () => b.box(0.42 - k * 0.02, 0.05, 0.34, { color: TINTS[(k * 3 + 1) % 8], kind: 'cloth', soft: true, bevel: 0.02, ghost: true }));
    timber(b, [-1.25, 1.72, -0.35], [1.25, 1.75, -0.35], 0.05); for (const s of [-1.2, 1.2]) timber(b, [s, 0, -0.36], [s, 1.8, -0.36], 0.06);
    for (let k = 0; k < 6; k++) b.at([-0.98 + k * 0.4, 1.71, -0.3], b.between(-0.3, 0.3), () => { for (const s of [-0.075, 0.075]) b.at([s, 0, 0], 0, () => rootSock(b, TINTS[(k * 3) % 8], k % 2 ? RED : CREAM), 0, s * 0.6); });
  });
  // 6. Tools and things to lean on.
  b.at([5.9, y, -4.25], -0.1, () => {
    trestle(b, 1.9, 0.6, 0.7);
    b.at([-0.55, 0.71, 0], 0.4, () => watering(b, 1.15)); b.at([0.1, 0.71, 0.05], -0.6, () => watering(b, 0.85, 0xb0603f)); b.at([0.62, 0.71, 0], 0, () => { for (let k = 0; k < 4; k++) b.at([0, k * 0.055, 0], 0, () => b.lathe([[0.07, 0], [0.12, 0.13], [0.13, 0.14], [0.1, 0.13], [0, 0.03]], 12, { color: 0xb8623c, kind: 'terracotta', ghost: true })); });
    timber(b, [-1.0, 1.5, -0.5], [1.0, 1.52, -0.5], 0.06); for (const s of [-0.98, 0.98]) timber(b, [s, 0, -0.5], [s, 1.6, -0.5], 0.07);
    (['rake', 'spade', 'fork', 'crook', 'spade', 'rake'] as const).forEach((kind, k) => b.at([-0.78 + k * 0.31, 0.16, -0.24], 0, () => tool(b, kind, 1.3), -0.16, b.between(-0.05, 0.05)));
  });
  // 7. Bread wheat and dried herbs, on a cart that has stopped here for good.
  b.at([-7.4, y, -5.4], 0.12, () => cart(b));
  // 8. Seeds, in a hundred small bags.
  b.at([1.9, y, -6.2], 0.1, () => { trestle(b, 2.2, 0.7, 0.62, 0x7a4f33); for (let k = 0; k < 10; k++) b.at([-0.85 + (k % 5) * 0.42, 0.63, k < 5 ? -0.16 : 0.17], k, () => sack(b, 0.27, b.pick([0xcbb187, 0xb99a6c, 0xdcc79c]), b.pick([0x3f302a, 0xd9a441, 0xe9d9b4, 0x8a5a36]))); });
}
function cart(b: Builder): void {
  b.at([0, 0.62, 0], 0, () => { planks(b, 2.0, 0.95, 0x7a4f33, 0.24, 0.07); for (const s of [-1, 1]) timber(b, [-1.0, 0.16, s * 0.47], [1.0, 0.16, s * 0.47], 0.04, 0.26, { color: 0x8c5a38, kind: 'wood', wear: 0.2, ghost: true }); });
  for (const s of [-1, 1]) b.at([0.35, 0.44, s * 0.6], 0, () => { b.lathe([[0.37, -0.035], [0.44, -0.035], [0.44, 0.035], [0.37, 0.035], [0.37, -0.035]], 24, { color: 0xa8693a, kind: 'wood', wear: 0.2 }); b.lathe([[0, -0.07], [0.08, -0.06], [0.08, 0.06], [0, 0.07]], 10, { color: HUE.iron, kind: 'metal', ghost: true }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; b.tube([[Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06], [Math.cos(a) * 0.39, 0, Math.sin(a) * 0.39]], 0.022, 5, { color: 0xa8693a, kind: 'wood', ghost: true }); } }, Math.PI / 2);
  for (const s of [-1, 1]) timber(b, [-0.95, 0.58, s * 0.3], [-2.0, 0.42, s * 0.24], 0.06, 0.07, { color: 0x7a4f33, kind: 'wood', ghost: true });
  timber(b, [-1.75, 0, 0], [-1.75, 0.44, 0], 0.07);
  b.at([-0.55, 0.62, 0.05], 0, () => { basket(b, 0.26, 0.24); b.at([0, 0.1, 0], 0, () => sheaf(b, 22, 0.7, 0.5)); }); b.at([0.05, 0.62, -0.08], 0, () => jug(b, 0.4)); b.at([0.55, 0.62, 0.05], 0, () => basket(b, 0.28, 0.26, () => foliage(b, [{ at: [0, 0.1, 0], r: 0.27 }], { leaf: 0.12 })));
}
/** No wall: rugs for sale, washing, crates and jars that wait. */
function behind(b: Builder): void {
  const y = FLOOR;
  b.at([-8.2, 2.55, -7.35], 0, () => rug(b, 1.9, 2.0, [RED, 0x8c3427, 0xb8604a, RED], HUE.chevron)); b.at([-6.3, 2.75, -7.35], 0, () => rug(b, 1.7, 1.75, [0x56697f, 0x6a7f95, 0x56697f], CREAM, { teeth: 3 }));
  b.at([3.1, 2.9, -7.0], 0.02, () => rug(b, 1.5, 2.05, [OCHRE, 0xc98f45, 0xb8604a, OCHRE], 0x7c2f45, { teeth: 4 }));
  b.at([5.1, 2.76, -7.22], 0, () => rug(b, 2.2, 2.1, [0x7c2f45, 0x93405a, 0x7c2f45], CREAM, { teeth: 5 })); b.at([7.5, 2.66, -7.25], 0, () => rug(b, 2.1, 1.75, [0x8f9a5a, 0xa8a86a, 0x7d8f4a], CREAM, { teeth: 4 }));
  washing(b, [-5.4, 2.9, -7.25], [-2.3, 2.95, -6.9], ['cloth', 'sock', 'shirt', 'cloth'], 0.14);
  for (const [x, z, h] of [[-3.9, -6.6, 1.0], [-3.1, -6.9, 0.8], [-4.6, -6.95, 0.7]] as const) b.at([x, y, z], x, () => jar(b, h, h > 0.9 ? 0x3b4a9a : 0x9c5a3a, { fan: h > 0.9 }));
  for (const [x, z, k] of [[-9.0, -5.0, 0], [8.8, -5.6, 1], [8.7, -6.5, 2], [3.7, -6.6, 3]] as const) for (let n = 0; n < 3; n++) b.at([x + b.between(-0.06, 0.06), y + n * 0.33, z], b.between(-0.15, 0.15) + k, () => bin(b, 0.66, 0.5, 0.32, () => { if (n === 2) pile(b, 0.58, 0.42, 0.065, k % 2 ? [0xd9812e, 0xc9a02e] : [0x7c2f45, 0xc7502f], 0.1); }));
  // It has grown up two of the posts since nobody moves these sails any more.
  climber(b, [[-3.2, y, -0.55], [-3.15, 1.4, -0.5], [-3.1, 2.6, -0.45], [-3.05, 3.35, -0.4], [-2.6, 3.6, -1.4]], { r: 0.26, hang: 0.9, flower: 0.3 });
  climber(b, [[9.45, y, -4.4], [9.5, 1.8, -4.4], [9.5, 3.1, -4.4], [8.6, 3.3, -4.7]], { r: 0.28, hang: 0.8, flower: 0.12 });
  b.at([3.05, 3.2, -0.3], 0, () => banner(b, 0.55, 1.15)); b.at([-9.55, 2.9, -0.2], 0, () => banner(b, 0.5, 1.0, 0x8c3427));
  for (const [x, yy, z] of [[-7.8, 2.5, -1.6], [-4.4, 3.0, -3.4], [4.4, 2.75, -2.0], [7.9, 2.55, -1.8]] as const) b.at([x, yy, z], x, () => lantern(b, 0.35, 0.9, 0.9, 5));
  b.at([-2.5, y, -0.25], 0, () => pot(b, 0.26, 0.4, HUE.tile, 'agave')); b.at([9.2, 0.02, 0.45], 0, () => pot(b, 0.3, 0.46, 0x9c5a3a, 'herb')); b.at([2.5, y, -0.2], 0, () => pot(b, 0.2, 0.34, HUE.tile, 'flower'));
}
