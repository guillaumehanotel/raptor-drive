import { archway } from '../architecture/clay/masonry';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { gunwale, Hull, liner, plate, smooth } from './hull';
import { agave, balk, bar, barrel, boat, box, bulbs, coil, curtain, drift, fence, H, IRON, jar, lampPost, lerp, mixed, mud, noise, rect, rope, shipLamp, small, SNOW, TAU, TIDE, tin, tinted, washing } from './kit';
import { crate, door, main, pot, sash, sill, shutters } from './more';

const WOOD: Look = { color: 0x7d5334, kind: 'wood', wear: 0.35 }, STEEL: Look = { color: H.rust, kind: 'metal', wear: 0.35 };

// --- The swimming school ------------------------------------------------------------------------------------------

/** An open barge that carried water; empty, it is a pool. Frame: its long side along x, the tiers to -z. The floor of the pool at y = 0.12. */
export const POOL = { long: 15, wide: 7, deep: 1.75 } as const;
export function school(b: Builder): void {
  const { long, wide, deep } = POOL, L = long / 2, W = wide / 2, faded = 0x8fb6c4;
  // Equal steps along the edge: a plank of the corners is as wide as one of the sides.
  const raw = (t: number, out: number): [number, number] => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a), k = 0.36; return [Math.sign(c) * Math.abs(c) ** k * (L + out), Math.sign(s) * Math.abs(s) ** k * (W + out)]; }, STEPS = 720, way = [0];
  for (let i = 1; i <= STEPS; i++) { const p = raw((i - 1) / STEPS, 0), q = raw(i / STEPS, 0); way.push(way[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const ring = (t: number, out: number): [number, number] => { const s = (((t % 1) + 1) % 1) * way[STEPS]; let lo = 0, hi = STEPS; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (way[m] <= s) lo = m; else hi = m; } const f = (s - way[lo]) / (way[hi] - way[lo] || 1), p = raw(lo / STEPS, out), q = raw(hi / STEPS, out); return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)]; };
  // Its sides, plate by plate; three lines where the water stood, each year a little lower.
  const n = b.far ? 20 : 28;
  for (let k = 0; k < n; k++) for (const inner of [true, false]) {
    const hue = tinted(b, inner ? faded : 0x5f7f92, 0.07), seed = b.random() * 90;
    b.sheet((u, v) => { const [x, z] = ring((k + (inner ? u : 1 - u)) / n, inner ? 0 : 0.34); return [x, 0.05 + v * (deep - 0.05), z]; }, 4, b.far ? 4 : 9, 0.03, { color: hue, kind: 'metal', wear: 0.3 }, undefined, (u, v) => { const y = v * deep; let c = mixed(hue, 0xe7e0d2, Math.max(0, noise(u * 3, v * 4, seed)) * 0.7); if (inner) for (const [h, w] of [[1.35, 0.9], [0.92, 0.7], [0.48, 0.5]]) c = mixed(c, SNOW, w * Math.exp(-(((y - h - 0.03 * noise(u * 4 + k, h, 1)) / 0.07) ** 2))); return mixed(c, 0x8a5238, 0.8 * smooth(0.22, 0, v) * (0.5 + 0.5 * noise(u * 5, 1, seed)) + 0.6 * smooth(0.9, 1, v) * Math.max(0, noise(u * 6, 2, seed))); });
  }
  for (const [x, z] of [[-4.6, 0], [0, 0], [4.6, 0]]) b.lamp([x, 1.7, z], 6, 0.5);
  // The bottom: sheets, three lines of black that lead nowhere now, salt in the corners.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) b.at([-L + ((i + 0.5) * long) / 6, 0.12, -W + ((j + 0.5) * wide) / 3], 0, () => b.slabFlat(long / 6 - 0.01, wide / 3 - 0.01, { color: tinted(b, 0x9cc0c9, 0.07), kind: 'metal', wear: 0.35 }));
  for (const z of [-1.7, 0, 1.7]) b.at([0, 0.128, z], 0, () => b.slabFlat(long - 3, 0.2, { color: 0x2f3f52, kind: 'metal', wear: 0.4, ghost: true }));
  for (const [x, z, yaw] of [[-L + 1.2, -W + 0.9, 0.6], [L - 1.4, W - 1, 3.6], [L - 1.2, -W + 1, -0.6]]) b.at([x, 0.1, z], yaw, () => drift(b, 3.4, 1.6, 0.42, x + z));
  // The deck around it, of planks from everywhere.
  const parts = b.far ? 30 : 56; for (let k = 0; k < parts; k++) { const hue = tinted(b, 0x9a7a5c, 0.13); b.sheet((u, v) => { const [x, z] = ring((k + 0.02 + v * 0.96) / parts, 0.1 + (1 - u) * 1.55); return [x, deep + 0.04 + (k % 2) * 0.008, z]; }, 1, 1, 0.06, { color: hue, kind: 'wood', wear: 0.4 }); }
  for (let k = 0; k < 14; k++) { const [x, z] = ring((k + 0.5) / 14, 1.45); b.at([0, 0, 0], 0, () => balk(b, [x, -0.3, z], [x, deep, z], 0.2, 0.2, WOOD)); }
  b.at([0, 0, W + 2], 0, () => { for (let k = 0; k < 9; k++) b.at([0, 0, (8 - k) * 0.3 - 0.25], 0, () => b.box(2, (k + 1) * (deep / 9), 0.31, { color: tinted(b, 0x9a7a5c, 0.1), kind: 'wood', wear: 0.4, bevel: 0.015 })); });
  // The board: from the crow's nest of a ship. Nobody has jumped, everybody has climbed.
  b.at([-L - 1.1, deep, 0], 0, () => {
    for (const s of [-1, 1]) { balk(b, [-0.9, -deep - 0.2, s * 0.55], [-0.2, 3.1, s * 0.45], 0.16, 0.16, { color: 0xe6dccb, kind: 'wood', wear: 0.4 }); balk(b, [1.0, -deep - 0.2, s * 0.6], [0.1, 3.1, s * 0.45], 0.16, 0.16, { color: 0xe6dccb, kind: 'wood', wear: 0.4 }); }
    for (let k = 0; k < 9; k++) b.at([-0.82 + k * 0.066, 0.3 + k * 0.33, 0], 0, () => b.box(0.09, 0.06, 1, { ...WOOD, ghost: true, bevel: 0.01 }));
    b.at([0.1, 3.1, 0], 0, () => b.box(1.5, 0.08, 1.2, { ...WOOD, bevel: 0.015 })); b.at([1.9, 3.2, 0], 0, () => b.box(3.6, 0.07, 0.52, { color: 0xb5533c, kind: 'wood', wear: 0.35, bevel: 0.02 }));
    fence(b, [[-0.55, 3.14, -0.55], [0.7, 3.14, -0.55]], 0.85, { color: 0xe6dccb, kind: 'wood', wear: 0.35 }); fence(b, [[-0.55, 3.14, 0.55], [0.7, 3.14, 0.55]], 0.85, { color: 0xe6dccb, kind: 'wood', wear: 0.35 });
    b.at([0.3, 5, -0.5], 0, () => shipLamp(b, 1.3, 1, 8)); balk(b, [0.3, 3, -0.6], [0.3, 5.1, -0.6], 0.1, 0.1, WOOD);
  });
  // Tiers of tin where the families watch; the wall of the ten floats, one for each shape of body.
  b.at([0.4, 0, -W - 2], 0, () => {
    for (let k = 0; k < 4; k++) { b.at([0, 0, -k * 0.8 - 0.4], 0, () => { b.at([0, 0.9 + k * 0.42, 0], 0, () => b.box(10, 0.07, 0.72, { color: tinted(b, [0x7d9db5, 0xb5533c, 0xc9a66a, 0x7d9db5][k], 0.08), kind: 'metal', wear: 0.4, bevel: 0.01 })); for (let x = -4.6; x <= 4.7; x += 2.3) balk(b, [x, -0.2, 0], [x, 0.9 + k * 0.42, 0], 0.12, 0.12, WOOD); }); }
    b.at([0, 0, -3.6], 0, () => { for (let x = -5; x <= 5.1; x += 2.5) balk(b, [x, -0.2, -0.1], [x, 5.1, -0.1], 0.18, 0.18, WOOD); b.at([0, 2.4, 0], 0, () => tin(b, 10.2, 2.6, [0x8fb0c0, 0x7d9db5, 0xa3bcc4, 0xb98a68], { wear: 0.4 }));
      const shapes = [[0.34, 0.34], [0.5, 0.3], [0.26, 0.44], [0.42, 0.42], [0.2, 0.2], [0.6, 0.26], [0.3, 0.5], [0.36, 0.3], [0.24, 0.3], [0.46, 0.46]]; shapes.forEach(([rx, ry], k) => b.at([-4.5 + k, 3.7 + 0.12 * Math.sin(k * 3), 0.16], 0, () => { b.tube(Array.from({ length: 21 }, (_, i): P3 => { const a = (i / 20) * TAU; return [Math.cos(a) * rx, Math.sin(a) * ry, 0]; }), 0.1, b.far ? 5 : 9, { color: b.pick([0xb5533c, 0xe6dccb, 0xd9a441]), kind: 'plain', wear: 0.3, ghost: true }, false); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; b.at([Math.cos(a) * rx, Math.sin(a) * ry, 0], 0, () => b.at([0, 0, 0], a, () => b.lathe([[0.112, -0.05], [0.112, 0.05]], 8, { color: 0xf0e8d8, kind: 'cloth', ghost: true, fine: true }))); } b.tube([[0, ry, 0], [0, ry + 0.3, -0.06]], 0.015, 4, { color: H.rope, kind: 'straw', ghost: true }); }));
      bulbs(b, [-5, 5, 0.3], [5, 5, 0.3], { sag: 0.35, each: 0.9, level: 0.5, reach: 5, size: 1.2 }); });
  });
  b.at([L + 0.9, deep + 0.05, 1.4], -0.5, () => { b.at([0, 0, 0], 0, () => crate(b, 0.7, 0.5, 0.4)); b.at([0.9, 0, 0.2], 0, () => coil(b, 0.34, 5, 0.04)); });
  for (const [x, z] of [[L - 1, W + 1.4], [-L + 1, W + 1.4]]) b.at([x, deep + 0.05, z], 0, () => lampPost(b, 1.4, 1.1));
  for (let k = 0; k < 9; k++) { const [x, z] = ring((k + 0.2) / 9, 2.2); b.at([x, 0, z], Math.atan2(x, z), () => drift(b, 5.5, 2.2, 0.55, k * 3)); }
}

// --- The lower town: Les Vases ------------------------------------------------------------------------------------

/** Bricks of salt under the line, a pale coat over it: the houses of the bottom were reached by ladder, at the height of the boats. */
function salted(b: Builder, plan: Parameters<typeof mud>[1]): void { mud(b, { ...plan, foot: { h: TIDE - 0.1, look: { color: H.brick, kind: 'brick', wear: 0.25 } }, tide: TIDE, bare: { color: H.brick, kind: 'brick' }, cell: 0.1 }); }
/** The back of a house of the bottom, that the road sees first. Frame: the wall at z = 0, out toward +z. Its two windows are holes of `salted`. */
const REAR = (w: number, d: number, up: number) => [{ flat: rect(0.72, 0.86, 0, 0.43, 0.06), deep: 0.28, flare: 0.3, at: [w * 0.22, up, -d] as P3, yaw: Math.PI }, { flat: rect(0.5, 0.52, 0, 0.26, 0.05), deep: 0.26, flare: 0.3, at: [-w * 0.24, up + 0.5, -d] as P3, yaw: Math.PI }];
function yard(b: Builder, w: number, d: number, up: number, k: number): void {
  b.at([0, 0, -d], Math.PI, () => {
    b.at([-w * 0.22, up, -0.24], 0, () => sash(b, 0.7, 0.84, { lit: 1, frame: 0x7a4c30 })); b.at([-w * 0.22, up, 0.02], 0, () => { shutters(b, 0.72, 0.86, [H.door, 0x8a3a2c, 0x5f7f86][k], [0.15, 0.7]); sill(b, 0.8, 0.34, { color: 0xa8694c, kind: 'terracotta' }); });
    b.at([w * 0.24, up + 0.5, -0.22], 0, () => sash(b, 0.48, 0.5, { lit: 0.7, frame: 0x7a4c30, bars: [1, 1] }));
    // A roof of tin on four legs, what is kept dry under it.
    const x = w * (k === 1 ? -0.12 : 0.14), wide = 2.9, deep = 1.9, high = 2.15;
    for (const s of [-1, 1]) { balk(b, [x + s * wide * 0.46, 0, deep - 0.1], [x + s * wide * 0.46, high, deep - 0.15], 0.11, 0.11, WOOD); balk(b, [x + s * wide * 0.46, high, deep], [x + s * wide * 0.46, high + 0.5, 0], 0.09, 0.09, WOOD); }
    b.at([x, high + 0.02, deep + 0.18], 0, () => tin(b, wide + 0.4, deep + 0.35, [H.faded, H.flaked, H.rust, 0x5f7f86], { each: 0.72, wear: 0.45 }), 0.26 - Math.PI / 2);
    for (let n = 0; n < 5; n++) b.at([x - wide * 0.34 + n * 0.46, 0, 0.75 + 0.35 * (n % 2)], b.random() * 3, () => (n % 3 === 1 ? barrel(b, 0.78, 0.29) : jar(b, b.between(0.5, 0.8), b.pick([H.jar, 0x4668ae, 0xb8744a]))));
    // Its boat, stood against the wall for good; the wash between it and the roof.
    b.at([-w * 0.4, 1.62, 0.62], Math.PI / 2 + 0.12, () => boat(b, { long: 3.2, beam: 1.25, deep: 0.55, paint: [0xb5533c, 0x4d7f8a, 0xd0a14a][k], band: 0xe0d6c4, tired: 0.3 }), 0, -1.38);
    washing(b, [x - wide * 0.46, high + 0.5, deep - 0.1], [-w * 0.5 - 1.6, 2.5, 1.5], [0xe6dccb, 0x7d9db5, 0x8f3026, 0xd9b45e], 0.22); balk(b, [-w * 0.5 - 1.6, 0, 1.5], [-w * 0.5 - 1.6, 2.65, 1.5], 0.11, 0.11, WOOD);
    drift(b, w + 1.5, 1.7, 0.45, k * 5);
  });
}
/** What each has put up on its flat roof, all of it off a boat: a cabin of tin that leans one way, its stovepipe, a mast. From afar it is what tells a house from a block. `x`, `z`: the middle of the cabin. */
function crown(b: Builder, x: number, z: number, h: number, k: number): void {
  const w = [3.1, 2.5, 2.5][k], d = [2.5, 2.3, 2.2][k], low = 1.25, high = 2.05, hues = [[0x7d9db5, 0x8fb0c0, 0x7b4a2e], [0xa8432f, 0x94583a, 0xc9a884], [0x5f7f86, 0x7b4a2e, 0x7d9db5]][k];
  b.at([x, h - 0.25, z], k === 1 ? Math.PI : 0, () => {
    for (const [yaw, long, off] of [[0, w, d / 2], [Math.PI, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2]]) b.at([Math.sin(yaw) * off, 0, Math.cos(yaw) * off], yaw, () => { tin(b, long, yaw === Math.PI ? high : low + 0.25, hues, { wear: 0.4 }); if (yaw === 0 || yaw === Math.PI) b.at([long * 0.12, 0.62, 0.05], 0, () => sash(b, 0.62, 0.56, { lit: 1, frame: 0x6b4128 })); });
    b.sheet((u, v) => [(u - 0.5) * (w + 0.7), high + 0.14 - (high - low) * v * 1.12 + 0.02 * Math.sin(u * 40), -d / 2 - 0.3 + v * (d + 0.75)], b.far ? 6 : 34, 3, 0.05, { color: [0x8a4a34, 0x6f8f9a, 0x9a5a3c][k], kind: 'metal', wear: 0.45 });
    b.tube([[w * 0.3, high - 0.6, -d * 0.2], [w * 0.3, high + 1.0, -d * 0.2], [w * 0.36, high + 1.35, -d * 0.2]], 0.1, 8, IRON); b.at([w * 0.38, high + 1.4, -d * 0.2], 0, () => b.lathe([[0.2, 0], [0.03, 0.2], [0, 0.2]], 9, IRON));
    // The mast it came with, its yard, a rag of flag for the wind.
    const mx = -w * 0.5 - 0.35, top = [4.6, 5.4, 4][k]; balk(b, [mx, 0, 0.2], [mx + 0.12, top, 0.2], 0.13, 0.13, WOOD); balk(b, [mx - 0.8, top - 1.1, 0.2], [mx + 1.2, top - 0.95, 0.2], 0.08, 0.08, WOOD); rope(b, [mx + 0.12, top - 0.1, 0.2], [w * 0.55, high, 0.4], 0.12, 0.016);
    b.sheet((u, v) => [mx + 0.14 + u * 1.25, top - 0.12 - v * 0.55 * (1 - 0.55 * u) - 0.16 * u, 0.2 + 0.1 * Math.sin(u * 5)], 6, 3, 0.012, { color: [0xa83a2c, 0xd9a441, 0xe6dccb][k], kind: 'cloth', wear: 0.35, ghost: true }, { color: [0x8f3026, 0xb98a36, 0xc9bfae][k], kind: 'cloth', wear: 0.35, ghost: true });
  });
}
export function vases(b: Builder): void {
  // The house of the new door. The old one is still up there, its sill at the height of a deck, its ladder against the wall.
  salted(b, { bodies: [{ w: 6.4, h: 5.4, d: 5.2, at: [0, 0, -2.6], round: 0.36, batter: 0.24, parapet: [0.45, 0.36], worn: 1 }, { w: 3.2, h: 3.6, d: 3.8, at: [4.4, 0, -3], round: 0.32, batter: 0.2, parapet: [0.3, 0.32] }], holes: [{ flat: archway(0.98, 1.98, 0, 0, 0.32), deep: 0.36, flare: 0.1, frame: [0.14, 0.05], at: [1.3, 0.1, 0] }, { flat: archway(0.86, 1.8, 0, 0, 0.3), deep: 0.34, flare: 0.15, at: [-1.5, 2.45, 0] }, { flat: rect(0.72, 0.85, 0, 0.42, 0.06), deep: 0.28, flare: 0.3, at: [1.4, 3, 0] }, { flat: rect(0.7, 0.8, 0, 0.4, 0.06), deep: 0.28, flare: 0.3, at: [4.5, 1.7, -1.1] }, ...REAR(6.4, 5.2, 2.7)], look: { color: H.lemon, kind: 'plaster', wear: 0.22 }, reveal: { color: 0xd8b088 }, chips: 9, scars: [{ at: [-2.5, 3.7, 0], size: 0.9 }, { at: [2.7, 2.6, 0], size: 0.7 }, { at: [0, 1.3, 0], size: 0.8 }] });
  b.at([1.3, 0.1, -0.32], 0, () => door(b, 0.92, 1.93, H.door, { arch: 0.3, ajar: 0.55, frame: 0xe6dccb })); b.at([1.3, 0, 0.16], 0, () => small(b, box(1.4, 0.1, 0.5, 0.03).uneven(0.01, 0.3, 2), { color: 0xe6dccb, kind: 'stone', wear: 0.05 }, 0.035));
  b.at([-1.5, 2.45, -0.3], 0, () => door(b, 0.8, 1.76, 0x8a3a2c, { arch: 0.28, ajar: 0.06 })); b.at([-1.5, 2.4, 0.3], 0, () => { b.box(1.3, 0.07, 0.66, { ...WOOD, bevel: 0.01 }); for (const s of [-0.55, 0.55]) balk(b, [s, -0.7, -0.3], [s, 0, 0.25], 0.09, 0.09, WOOD); });
  for (const s of [-0.24, 0.24]) balk(b, [-1.5 + s, 0, 1.15], [-1.5 + s, 2.7, 0.62], 0.07, 0.07, WOOD); for (let k = 1; k < 9; k++) b.at([-1.5, k * 0.29, 1.13 - k * 0.057], 0, () => b.box(0.5, 0.035, 0.05, { ...WOOD, ghost: true }));
  b.at([1.4, 3, -0.24], 0, () => sash(b, 0.7, 0.83, { lit: 1, frame: 0x7a4c30 })); b.at([1.4, 3, 0.02], 0, () => { shutters(b, 0.72, 0.85, H.door, [0.2, 0.4]); sill(b, 0.75, 0.32, { color: 0xa8694c, kind: 'terracotta' }); }); b.at([4.5, 1.7, -1.34], 0, () => sash(b, 0.68, 0.78, { lit: 0.95, frame: 0x7a4c30 }));
  b.at([2.25, 2.3, 0.02], 0, () => { bar(b, [0, 0.12, -0.1], [0, 0.12, 0.42], 0.05, IRON); b.at([0, 0.1, 0.4], 0, () => shipLamp(b, 1.2, 1.1, 7)); });
  // The mooring ring beside the old door; the boat still tied to it, on its side, with the hens' water in it.
  b.at([-2.6, 2.3, 0.06], 0, () => b.tube(Array.from({ length: 13 }, (_, k): P3 => [Math.cos((k / 12) * TAU) * 0.13, Math.sin((k / 12) * TAU) * 0.13, 0.04]), 0.025, 6, { ...STEEL, ghost: true }, false)); rope(b, [-2.6, 2.17, 0.1], [-4.3, 0.55, 1.8], 0.5, 0.02);
  b.at([-6.9, -0.05, 2.1], 0.35, () => boat(b, { long: 3.4, beam: 1.4, deep: 0.6, paint: 0xb5533c, band: 0xe0d6c4, tired: 0.15 }), 0.32, 0.02);
  for (const [x, z, h] of [[2.6, 0.5, 0.7], [3.1, 0.7, 0.55], [-3.7, 0.2, 0.6]]) b.at([x, 0, z], b.random(), () => jar(b, h, b.pick([H.jar, 0x4668ae, 0xb8744a])));
  b.at([0.2, 0, 0.9], 0, () => { b.box(1.7, 0.07, 0.4, { ...WOOD, bevel: 0.012 }); }); b.at([5.2, 0, 0.1], 0.2, () => barrel(b, 0.8, 0.3)); b.at([4.4, 3.36, -2], 0, () => pot(b, 0.3, 0.45, 0xb8694a, 'agave'));
  washing(b, [3.1, 4.4, 0.3], [6.4, 3.9, -0.6], [0xe6dccb, 0x7d9db5, 0x8f3026], 0.2); balk(b, [6.4, 0, -0.6], [6.4, 4, -0.6], 0.12, 0.12, WOOD);
  main(b, [[-3.6, 0.35, -5.8], [-3.6, 0.35, 0.5], [-3.6, -0.4, 0.5]], 0.18);
  yard(b, 6.4, 5.2, 2.7, 0); crown(b, 0.9, -3.3, 5.4, 0); b.at([5, 0, -5.2], 0.3 + Math.PI, () => drift(b, 4, 1.8, 0.7, 5)); b.at([3.4, 0, 0.1], 0.2, () => drift(b, 2, 0.9, 0.3, 7));
}
/** Those around it: `k` tells which. A window, a high door, a ladder or a stair, a roof one dries fish of glass on. */
export function lowHouse(b: Builder, k: number): void {
  const w = [5.4, 4.4, 6.6][k], h = [4.7, 5.6, 4.2][k], d = [4.6, 4.2, 5][k], color = [H.lemon, 0xefe2c8, 0xdcc3b4][k];
  salted(b, { bodies: [{ w, h, d, at: [0, 0, -d / 2], round: 0.34, batter: 0.22, parapet: [0.4, 0.34], worn: k % 2 }, ...(k === 2 ? [{ w: 3, h: 6.2, d: 3.2, at: [-1.4, 0, -3.1] as P3, round: 0.3, batter: 0.1, parapet: [0.3, 0.3] as [number, number] }] : [])], holes: [{ flat: archway(0.84, 1.8, 0, 0, 0.3), deep: 0.32, flare: 0.15, at: [-w * 0.2, 2.35, 0] }, { flat: rect(0.66, 0.8, 0, 0.4, 0.06), deep: 0.28, flare: 0.3, at: [w * 0.24, 2.7, 0] }, { flat: rect(0.5, 0.5, 0, 0.25, 0.05), deep: 0.26, flare: 0.3, at: [w * 0.2, 1.1, 0] }, { flat: rect(0.66, 0.8, 0, 0.4, 0.06), deep: 0.28, flare: 0.3, at: [w / 2, 2.6, -d * 0.5], yaw: Math.PI / 2 }, ...REAR(w, d, 2.5)], look: { color, kind: 'plaster', wear: 0.25 }, chips: 7, scars: [{ at: [w * 0.35, h * 0.75, 0], size: 0.9 }, { at: [-w * 0.4, 2.9, 0], size: 0.6 }] });
  b.at([-w * 0.2, 2.35, -0.28], 0, () => door(b, 0.78, 1.76, [0x5f7f86, 0x8a3a2c, 0x7a6a3a][k], { arch: 0.28, ajar: 0.1 })); b.at([w * 0.24, 2.7, -0.24], 0, () => sash(b, 0.64, 0.78, { lit: 1, frame: 0x7a4c30 })); b.at([w * 0.2, 1.1, -0.22], 0, () => sash(b, 0.48, 0.48, { lit: 0.8, frame: 0x7a4c30, bars: [1, 1] })); b.at([w / 2 - 0.24, 2.6, -d * 0.5], Math.PI / 2, () => sash(b, 0.64, 0.78, { lit: 0.9, frame: 0x7a4c30 }));
  b.at([-w * 0.2, 2.3, 0.42], 0, () => { b.box(1.5, 0.08, 0.9, { ...WOOD, bevel: 0.012 }); for (const s of [-0.65, 0.65]) balk(b, [s, -2.3, 0.35], [s, 0, 0.35], 0.12, 0.12, WOOD); });
  for (let n = 0; n < 11; n++) b.at([-w * 0.2 + 0.9 + n * 0.24, 2.1 - n * 0.2, 0.42], 0, () => b.box(0.27, 0.05, 0.75, { ...WOOD, color: tinted(b, 0x8a5e3e, 0.12), bevel: 0.008 })); for (const s of [-0.36, 0.36]) balk(b, [-w * 0.2 + 0.7, 2.3, 0.42 + s], [-w * 0.2 + 3.5, 0, 0.42 + s], 0.08, 0.2, WOOD);
  b.at([-w * 0.2 + 0.62, 4.3, 0.02], 0, () => { bar(b, [0, 0.12, -0.1], [0, 0.12, 0.42], 0.05, IRON); b.at([0, 0.1, 0.4], 0, () => shipLamp(b, 1.1, 1, 6)); });
  curtain(b, [-w * 0.45, h + 1.2, -0.4], [w * 0.45, h + 1.1, -0.5], 1.3, { mesh: 0.34 }); for (const x of [-0.45, 0.45]) balk(b, [w * x, h - 0.4, -0.45], [w * x, h + 1.25, -0.45], 0.1, 0.1, WOOD);
  for (const x of [-w * 0.45, w * 0.42]) b.at([x, 0, 0.6], b.random(), () => (b.random() < 0.5 ? jar(b, 0.6, H.jar) : barrel(b, 0.7, 0.27))); yard(b, w, d, 2.5, k); crown(b, k === 2 ? -1.4 : 0.35, k === 2 ? -3.1 : -d * 0.6, k === 2 ? 6.2 : h, k); b.at([w / 2, 0, -d / 2], Math.PI / 2, () => drift(b, d, 1.4, 0.4, k * 3));
}

// --- The boats that stayed ----------------------------------------------------------------------------------------

/** `k`: 0 a rowing boat on its side, 1 ribs, 2 a trawler somebody lives in, 3 half a hull. */
export function wreck(b: Builder, k: number): void {
  if (k === 0) { b.at([-2.6, -0.1, 0], 0, () => boat(b, { long: 5.2, beam: 1.9, deep: 0.8, paint: b.pick([H.faded, 0x9ab4c0]), band: H.flaked, tired: 0.9 }), 0.55, 0.03); b.at([-0.2, 0, 1], 0.2, () => drift(b, 5.4, 1.9, 0.5, 5)); b.at([0.5, 0, -1], Math.PI, () => drift(b, 4, 1.4, 0.4, 2)); balk(b, [1.2, 0.1, 1.4], [3.6, 0.2, 2.2], 0.08, 0.1, { ...WOOD, color: H.grey }); return; }
  if (k === 1) {
    const hull = new Hull({ long: 9.6, beam: 3.4, depth: 2.1, rake: 1.4, counter: 0.5, sheer: [0.9, 0.4], bow: [0.5, 0.42], run: [0.4, 0.26], bilge: 1.1, flare: 0.25 }), old: Look = { color: 0xa39384, kind: 'wood', wear: 0.6 };
    b.at([-4.8, -0.35, 0], 0, () => {
      b.tube([...Array.from({ length: 8 }, (_, i): P3 => { const p = hull.at(0, 1.0 - i / 7); return [p[0], p[1] + (i ? 0 : 0.7), 0]; }), [5, 0, 0], [9.2, 0.05, 0]], 0.15, 6, old);
      for (let i = 1; i < 13; i++) for (const side of [1, -1] as const) { const t = i / 13.5, top = b.between(0.45, 1.05); if (b.random() < 0.12) continue; b.tube(Array.from({ length: 8 }, (_, n) => { const p = hull.at(t, Math.min(1, (n / 7) * top), side); return p; }), (s) => 0.085 - 0.03 * s, 5, { ...old, color: tinted(b, old.color, 0.1) }); }
      plate(b, hull, { strakes: 9, each: 3, paint: () => 0x9aa6a8, gone: (_t, u, side) => (u < 0.3 ? 0.2 : u < 0.62 ? 0.55 : side > 0 ? 0.72 : 0.9), wear: 0.6, fine: 0.6 });
    }, 0.12); b.at([0, 0, 1.7], 0, () => drift(b, 9, 2.6, 0.7, 11)); b.at([0.6, 0, -1.6], Math.PI, () => drift(b, 7, 2.2, 0.6, 12)); b.at([0.8, 0, 0], 0, () => drift(b, 6, 1.4, 0.5, 13)); return;
  }
  if (k === 2) {
    const hull = new Hull({ long: 13, beam: 4.4, depth: 3.1, rake: 1.6, counter: 1, sheer: [1.5, 0.5], bow: [0.42, 0.34], run: [0.34, 0.2], bilge: 1.2, flare: 0.3 });
    b.at([-6.5, -0.5, 0], 0, () => {
      plate(b, hull, { strakes: 10, each: 2.6, paint: (u) => (u > 0.84 ? 0xe0d6c4 : u > 0.5 ? 0x5d86a0 : 0xa84a34), weeps: [3, 6, 10].map((x) => ({ x, y: 2.9, wide: 0.3, long: 2, much: 0.8 })), wear: 0.4, fine: 0.8 }); liner(b, hull, 0, 1, { color: 0x3a2a22, kind: 'wood' });
      for (const side of [1, -1] as const) b.tube(gunwale(hull, 0, 1, side, 0.05, 0, 24), 0.09, 6, { ...WOOD, ghost: true });
      b.sheet((u, v) => { const p = hull.at(0.04 + 0.92 * v, 1); return [p[0], p[1] - 0.35, (u * 2 - 1) * (p[2] - 0.05)]; }, 3, 12, 0.06, { color: 0x9a7a5c, kind: 'wood', wear: 0.45 });
      b.at([8.6, 3, 0], 0, () => { b.box(3, 2.2, 2.5, { color: 0xe6dccb, kind: 'wood', wear: 0.04, bevel: 0.04 }, 0.25); b.at([0, 2.2, 0], 0, () => b.box(3.5, 0.14, 3, { color: 0xb5533c, kind: 'metal', wear: 0.4, bevel: 0.03 }, 0.25)); for (const [x, z, yaw] of [[0, 1.27, 0], [-1.52, 0, -Math.PI / 2], [0, -1.27, Math.PI]]) b.at([x, 1.05, z], yaw, () => { sash(b, 0.8, 0.75, { lit: 1, frame: 0x6b4128 }); b.lamp([0, 0.4, 0.8], 4.5, 0.7); }); b.tube([[0.9, 2.3, 0.5], [0.9, 3.4, 0.5]], 0.09, 7, IRON); });
      balk(b, [4.6, 2.6, 0], [4.7, 8.4, 0], 0.2, 0.2, WOOD); balk(b, [4.7, 4, 0], [7.6, 6.6, 0], 0.12, 0.12, WOOD); rope(b, [4.7, 8.2, 0], [0.3, 4.3, 0], 0.2, 0.02); rope(b, [4.7, 8.2, 0], [11.8, 3.6, 0], 0.4, 0.02); washing(b, [4.7, 5.4, 0.1], [8, 5.4, 0.1], [0xe6dccb, 0x8f3026, 0x7d9db5], 0.25); b.at([2.2, 3.5, 0.3], 0, () => agave(b, 0.5));
    }, 0.1);
    for (const [x, s] of [[-2.6, 1], [1.8, 1], [-1.6, -1], [2.4, -1]]) balk(b, [x + 0.3, -0.2, s * 3.6], [x, 2.1, s * 2.05], 0.18, 0.18, WOOD);
    b.at([1.6, 0, 2.2], 0, () => { for (let n = 0; n < 9; n++) b.at([0, 0.28 + n * 0.29, 0.75 - n * 0.075], 0, () => b.box(0.52, 0.04, 0.07, { ...WOOD, ghost: true })); for (const s of [-0.26, 0.26]) balk(b, [s, 0, 0.82], [s, 3.1, 0], 0.07, 0.07, WOOD); });
    b.at([0, 0, 1.6], 0, () => drift(b, 12, 2.4, 0.6, 21)); b.at([0, 0, -1.6], Math.PI, () => drift(b, 12, 2.4, 0.7, 22)); b.at([-3.4, 0, 3.8], 0.6, () => crate(b, 0.8, 0.55, 0.45)); return;
  }
  const hull = new Hull({ long: 30, beam: 7, depth: 6, rake: 3.4, counter: 2, sheer: [2.2, 0.6], bow: [0.4, 0.3], run: [0.34, 0.2], bilge: 1.5, flare: 0.3 });
  b.at([-13, -1.5, 0], 0, () => { plate(b, hull, { strakes: 9, each: 3.6, paint: (u) => (u > 0.72 ? 0x6b8492 : 0x8f4a3a), weeps: [4, 9, 15, 20].map((x) => ({ x, y: 5.6, wide: 0.6, long: 4, much: 0.9 })), gone: (t, u) => (t > 0.52 ? 0.45 + t * 0.55 : u > 0.6 ? 0.12 : 0), wear: 0.55, fine: 0.7 }); for (let i = 1; i < 22; i++) for (const side of [1, -1] as const) { const t = i / 22.5; b.tube(Array.from({ length: 7 }, (_, n) => hull.at(t, (n / 6) * b.between(0.8, 1), side, -0.1)), 0.09, 4, STEEL, false); } }, 0.16, 0.04);
  b.at([0, 0, 3], 0, () => drift(b, 28, 6, 1.4, 31)); b.at([0, 0, -2.6], Math.PI, () => drift(b, 26, 5, 1.3, 32));
}
// --- Far away ---------------------------------------------------------------------------------------------------

/** One bay of the long pier, 12 m along x, its floor at `h`. */
export function pier(b: Builder, h = 6.5): void {
  for (const x of [-6, -2, 2]) { for (const z of [-1.6, 1.6]) balk(b, [x, -0.6, z * 1.35], [x, h, z], 0.42, 0.42, { ...WOOD, color: 0x6b4630 }, 5.1); balk(b, [x, 1, -2.1], [x, h - 1, 1.8], 0.18, 0.24, WOOD); balk(b, [x, h - 0.1, -2.1], [x, h - 0.1, 2.1], 0.34, 0.36, WOOD); }
  for (let k = 0; k < 24; k++) b.at([-5.75 + k * 0.5, h, 0], b.between(-0.02, 0.02), () => b.box(0.47, 0.08, 3.8 + b.between(-0.2, 0.2), { ...WOOD, color: tinted(b, 0x8a6444, 0.12), bevel: 0.01 }));
  fence(b, [-6, -3, 0, 3, 6].map((x): P3 => [x, h + 0.05, 1.8]), 0.9, WOOD); fence(b, [-6, -3, 0, 3, 6].map((x): P3 => [x, h + 0.05, -1.8]), 0.9, WOOD);
  b.at([0, h + 0.1, 1.75], 0, () => { balk(b, [0, 0, 0], [0, 2.1, 0], 0.12, 0.12, WOOD); b.at([0, 2.6, 0], 0, () => shipLamp(b, 1.4, 1, 6)); });
}
/** Huts at the end of it, on their own legs, and the wheel that turns for nobody. */
export function hut(b: Builder, k: number): void {
  const h = 6.5, w = [6, 4.6][k], d = [5, 4.4][k], tall = [3, 4.6][k];
  for (const x of [-1, 1]) for (const z of [-1, 1]) balk(b, [x * w * 0.48, -0.6, z * d * 0.5], [x * w * 0.4, h, z * d * 0.42], 0.4, 0.4, { ...WOOD, color: 0x6b4630 }, 5.1); balk(b, [-w * 0.45, 1, d * 0.46], [w * 0.42, h - 0.8, d * 0.43], 0.18, 0.24, WOOD); balk(b, [w * 0.45, 1, d * 0.46], [-w * 0.42, h - 0.8, d * 0.43], 0.18, 0.24, WOOD);
  b.at([0, h, 0], 0, () => { b.box(w + 1.4, 0.2, d + 1.4, { ...WOOD, bevel: 0.03 }); for (const [yaw, long, z] of [[0, w, d / 2], [Math.PI, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2]]) b.at([Math.sin(yaw) * z, 0.2, Math.cos(yaw) * z], yaw, () => { tin(b, long, tall, [0xb98a5a, 0x8f5a42, 0x9aa49a, 0xc9a884], { wear: 0.4 }); b.at([long * 0.16, tall * 0.45, 0.06], 0, () => { sash(b, 0.9, 0.9, { lit: 1, frame: 0x6b4128 }); }); }); for (const s of [-1, 1]) b.at([0, tall + 0.85, 0], s > 0 ? 0 : Math.PI, () => b.at([0, 0.1, 0], 0, () => tin(b, w + 1, d * 0.66, [0x7b4a2e, 0x94583a], { wear: 0.5 }), Math.PI / 2 + 0.36)); });
  if (k) b.at([0, h + tall + 0.8, 0], 0.4, () => { for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0, 0.9]]) bar(b, [x, 0, z], [x * 0.1, 7, z * 0.1], 0.14, IRON); b.at([0, 7.2, 0.35], 0, () => { for (let n = 0; n < 14; n++) { const a = (n / 14) * TAU; b.at([0, 0, 0], 0, () => b.sheet((u, v) => { const r = 0.6 + 1.9 * u, s = (v - 0.5) * (0.24 + 0.5 * u), c = Math.cos(a), q = Math.sin(a); return [c * r - q * s, q * r + c * s, 0.25 * (v - 0.5)]; }, 1, 1, 0.02, { color: tinted(b, 0xb9785a, 0.1), kind: 'metal', wear: 0.4, ghost: true })); } b.at([0, 0, 0], 0, () => b.tube(Array.from({ length: 25 }, (_, n): P3 => [Math.cos((n / 24) * TAU) * 1.9, Math.sin((n / 24) * TAU) * 1.9, 0]), 0.04, 4, IRON, false)); }); b.sheet((u, v) => [-0.6 + (v - 0.5) * 0.1, 7.2 + (v - 0.5) * 1.1, -0.6 - u * 1.6], 1, 1, 0.03, { color: H.cloth, kind: 'metal', wear: 0.3, ghost: true }); });
}

// --- The root -----------------------------------------------------------------------------------------------------

/** A root of the first garden, that came back looking for the sea and went through the ship. Frame of the cargo. Somebody built a deck beside it. */
export function root(b: Builder, ground: number, bank: number): void {
  const line: P3[] = [[96, ground - 1.2, 31], [94, ground + 0.6, 26.5], [91.5, ground + 3.4, 21.5], [89, ground + 7.6, 16.8], [87, ground + 12, 13.6], [85.4, ground + 14.8, 10.4], [84.4, ground + 16.2, 7]], bark: Look = { color: 0xa8784e, kind: 'wood', wear: 0.3 };
  const along = (t: number): P3 => { const k = Math.min(line.length - 1.001, t * (line.length - 1)), i = Math.floor(k), f = k - i, g = f * f * (3 - 2 * f) * 0.3 + f * 0.7; return [0, 1, 2].map((c) => lerp(line[i][c], line[i + 1][c], g)) as P3; };
  const n = 26, points = Array.from({ length: n + 1 }, (_, k) => along(k / n));
  for (let s = 0; s < 5; s++) { const turn = (s / 5) * TAU; b.tube(points.map(([x, y, z], k): P3 => { const a = turn + k * 0.16, r = lerp(1.1, 0.55, k / n); return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z + Math.sin(a) * r * 0.4]; }), (t) => lerp(0.85, 0.45, t) * (1 + 0.1 * Math.sin(t * 40 + s)), 10, { ...bark, color: tinted(b, bark.color, 0.1) }); }
  for (const [k, dx, dy, dz] of [[3, 5, -0.5, 5], [5, -5.5, -1.5, 5], [9, 5, 4.6, 3.4], [16, -3.4, 3, 4.6]]) { const [x, y, z] = points[k]; b.tube([[x, y, z], [x + dx * 0.4, y + dy * 0.7, z + dz * 0.45], [x + dx * 0.8, y + dy * 0.8, z + dz * 0.8], [x + dx, y + dy - 0.5, z + dz]], (t) => 0.5 * (1 - t) + 0.05, 8, bark); }
  // The torn lips of the hull, and the ramp.
  b.at([85.8, ground + 14.4, 11.2], 0, () => { for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; b.sheet((u, v) => { const r = 1.5 + u * 1.1, t = a + (v - 0.5) * 0.62 * (1 - u * 0.7); return [Math.cos(t) * r, Math.sin(t) * r, 0.1 + (1 - u) * (0.9 + 0.3 * Math.sin(k * 5))]; }, 3, 3, 0.05, { color: tinted(b, 0x8a3a2c, 0.1), kind: 'metal', wear: 0.6 }); } });
  // Too steep to be walked on: a gangway of boards goes up beside it, to a deck from which one sees the whole bed of the sea.
  const HIGH = bank + 2.7 - ground, from: P3 = [97.6, bank - 0.06, 34.8], to: P3 = [93.5, ground + HIGH, 19.6], long = Math.hypot(to[0] - from[0], to[2] - from[2]), out: P3 = [-(to[2] - from[2]) / long, 0, (to[0] - from[0]) / long], ramp = (t: number, off = 0, up = 0): P3 => [lerp(from[0], to[0], t) + out[0] * off, lerp(from[1], to[1], t) + up, lerp(from[2], to[2], t) + out[2] * off], plank: Look = { color: 0x9a6a44, kind: 'wood', wear: 0.3 };
  b.sheet((u, v) => ramp(v, (0.5 - u) * 1.7, -0.02), 1, 10, 0.07, { ...plank, color: 0x74492e });
  for (let k = 0; k < 46; k++) { const t = (k + 0.5) / 46, half = 0.86 + b.between(-0.05, 0.08); b.tube([ramp(t, -half, 0.0), ramp(t, half, 0.0)], 0.035, 4, { ...plank, color: tinted(b, plank.color, 0.14), ghost: true }); }
  for (const s of [-0.78, 0.78]) { balk(b, ramp(0, s, -0.16), ramp(1, s, -0.16), 0.14, 0.2, { ...plank, color: 0x6b4630, ghost: true }); for (const t of [0.3, 0.55, 0.8]) { const [x, y, z] = ramp(t, s, -0.2); balk(b, [x + s * 0.3, ground - 0.4, z], [x, y, z], 0.16, 0.16, { ...plank, color: 0x6b4630 }); } fence(b, [0.16, 0.3, 0.44, 0.58, 0.72, 0.86, 0.99].map((t) => ramp(t, s * 1.06)), 0.9, WOOD); }
  b.at([to[0] + 0.3, ground + HIGH, to[2] - 1.75], 0, () => {
    b.at([0, -0.09, 0], 0, () => b.box(4.2, 0.1, 3.7, { ...plank, color: 0x74492e }));
    for (let k = 0; k < 15; k++) b.at([-1.96 + k * 0.28, 0.0, 0], b.between(-0.01, 0.01), () => b.box(0.25, 0.035, 3.7 + b.between(-0.08, 0.16), { ...plank, color: tinted(b, plank.color, 0.14), bevel: 0.008, ghost: true }));
    for (const x of [-1.9, 1.9]) for (const z of [-1.65, 1.65]) balk(b, [x * 1.12, -HIGH - 0.4, z * 1.12], [x, -0.05, z], 0.2, 0.2, { ...plank, color: 0x6b4630 });
    for (const s of [-1, 1]) balk(b, [s * 1.95, -HIGH + 0.5, 1.72 * s], [-s * 1.95, -0.3, 1.72 * s], 0.1, 0.14, { ...plank, color: 0x6b4630, ghost: true });
    fence(b, [[1.4, 0.02, 1.78], [2.02, 0.02, 1.78], [2.02, 0.02, 0.6], [2.02, 0.02, -0.6], [2.02, 0.02, -1.78], [0.7, 0.02, -1.78], [-0.7, 0.02, -1.78], [-2.02, 0.02, -1.78], [-2.02, 0.02, -0.6], [-2.02, 0.02, 0.6], [-2.02, 0.02, 1.78], [-1.3, 0.02, 1.78]], 0.95, WOOD);
    b.at([1.4, 0.02, -1.2], 0, () => { b.at([0, 0.38, 0], 0, () => b.box(0.9, 0.07, 0.4, { ...WOOD, bevel: 0.015 })); for (const s of [-0.35, 0.35]) b.at([s, 0, 0], 0, () => b.box(0.09, 0.38, 0.32, { ...WOOD, bevel: 0.012 })); });
    balk(b, [2.02, 0, 1.78], [2.02, 2.5, 1.78], 0.13, 0.13, WOOD); b.at([2.02, 2.35, 1.6], 0, () => shipLamp(b, 1.2, 1.1, 7)); balk(b, [-2.02, 0, -1.78], [-2.02, 2.5, -1.78], 0.13, 0.13, WOOD); b.at([-2.02, 2.35, -1.6], 0, () => shipLamp(b, 1.2, 1.1, 7));
  });
}
