import { stone, tinted } from '../architecture/clay/masonry';
import { ellipsoid } from '../architecture/clay/sdf';
import type { Builder, P3 } from '../architecture/mesh';
import { basket, boards, crate, foliage, heap, lantern, parcel, pot, sack, shelf, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { barrel, DARK, decking, fruit, gibbet, IRON, lemonWall, railing, ring, rope, strut, timber, TONE, tresses, WOOD } from './kit';
import { perch } from './places';
import { along, EDGE, LIFT, roadLevel, WAY } from './plan';

/** A place along the road, for what is drawn in the frame of the town: x along it, toward the west; +z toward the void. */
export const beside = (s: number, off: number, up = 0): { at: P3; yaw: number } => { const [x, z] = WAY.beside(s, off), { dx, dz } = WAY.at(s); return { at: [x, roadLevel(x, off) + up, z], yaw: Math.atan2(-dz, dx) }; };
const on = (b: Builder, x: number, off: number, draw: () => void, up = 0, turn = 0): void => { const { at, yaw } = beside(along(x), off, up); b.at(at, yaw + turn, draw); };

/** The side of the void: the lemon wall, the line of pale stones, what grows between. From x0 down to x1. */
export function rim(b: Builder, x0: number, x1: number, gaps: [number, number, number][] = []): void {
  const s0 = along(x0), s1 = along(x1);
  lemonWall(b, s0, s1, (s) => beside(s, -EDGE + 0.36), { gaps: gaps.map(([a, c, left]) => [along(a), along(c), left]) });
  // A line of pale stones: the wheels are told before the wall is.
  for (let s = s0; s < s1;) {
    const long = b.between(0.5, 0.95), { at, yaw } = beside(s + long / 2, -2.72 + 0.07 * Math.sin(s * 0.6), -0.09);
    if (b.random() < 0.9) b.at(at, yaw + b.between(-0.03, 0.03), () => stone(b, long - 0.03, 0.15 * b.between(0.85, 1.2), 0.24, { color: tinted(b, 0xe0b79a, 0.07), kind: 'stone', wear: 0.2 }, { bites: 4, deep: 0.04 }));
    s += long;
  }
  for (let s = s0 + 1; s < s1; s += b.between(1.6, 3.4)) { const { at } = beside(s, b.between(-3.15, -2.95)); b.at(at, b.random() * 6, () => { const r = b.between(0.12, 0.24), n = b.far ? 6 : 13; for (let k = 0; k < n; k++) b.blade([0, 0, 0], k * 2.4, 0.45 + (k / n) * 0.9, r * b.between(1.9, 2.6), r * 0.55, 0.4 - 0.25 * (k / n), 0x5f8a5a, 0xa3bd74, 3); }); }
  for (let s = s0 + 2; s < s1; s += b.between(3, 6)) { const { at } = beside(s, b.between(-3.1, -2.95)); b.at(at, b.random() * 6, () => b.clay(ellipsoid(0.16, 0.1, 0.13).uneven(0.03, 0.2, 4), { color: tinted(b, 0xb9624a, 0.1), kind: 'rock' }, { cell: 0.05, floor: -0.03 })); }
}
/** La nacelle: the quay cut in the parapet, its winch, the great beam that comes out of the cliff over the road, and the cage at the end of forty metres of rope. */
export function lift(b: Builder): void {
  const { x, z, y } = LIFT, s = along(x), { yaw } = beside(s, 0), top = LIFT.beam;
  // The beam, from the cliff, over the road: two trunks and their struts.
  const foot = beside(s, 8.4), ux = x - foot.at[0], uz = z - foot.at[2], far = Math.hypot(ux, uz), turn = Math.atan2(ux, uz);
  b.at([foot.at[0], top, foot.at[2]], turn, () => {
    for (const side of [-0.34, 0.34]) timber(b, [side, 0, -2], [side, 0.1, far + 0.9], 0.36, 0.44, DARK);
    for (const side of [-0.34, 0.34]) timber(b, [side, -5.2, 0.4], [side, -0.2, far * 0.55], 0.28, 0.32, DARK);
    for (const at of [1.5, far * 0.55, far - 0.7, far + 0.6]) b.at([0, 0.05, at], 0, () => b.box(1.2, 0.56, 0.16, IRON));
    b.at([0, -0.1, far], Math.PI / 2, () => wheel(b, 0.62));
    b.at([0, -0.24, far + 0.75], 0, () => ring(b, 0.7, 0.4));
  });
  // Ropes: two that carry, one that comes back to the winch.
  for (const side of [-0.2, 0.2]) rope(b, [x, top - 0.4, z + side], [x, y + 3.35, z + side], 0, 0.036);
  for (const side of [-0.2, 0.2]) rope(b, [x, y - 0.2, z + side], [x, y - 58, z + side], 0, 0.036);
  // The cage.
  b.at([x, y, z], yaw + Math.PI, () => {
    const w = 2.5, d = 1.9;
    decking(b, w, d, { joists: 2 });
    for (const px of [-w / 2 + 0.1, w / 2 - 0.1]) for (const pz of [-d / 2 + 0.1, d / 2 - 0.1]) timber(b, [px, 0, pz], [px, 2.35, pz], 0.15, 0.15, WOOD);
    railing(b, [[-w / 2 + 0.1, 0, d / 2 - 0.1], [w / 2 - 0.1, 0, d / 2 - 0.1]], 0.85, 0.24); railing(b, [[-w / 2 + 0.1, 0, -d / 2 + 0.1], [w / 2 - 0.1, 0, -d / 2 + 0.1]], 0.85, 0.24); railing(b, [[w / 2 - 0.1, 0, d / 2 - 0.1], [w / 2 - 0.1, 0, -d / 2 + 0.1]], 0.85, 0.24);
    for (const pz of [-d / 2 + 0.1, d / 2 - 0.1]) { timber(b, [-w / 2 - 0.12, 2.35, pz], [w / 2 + 0.12, 2.35, pz], 0.19, 0.2, DARK); for (const e of [-1, 1]) timber(b, [e * (w / 2 - 0.05), 2.42, pz], [e * 0.25, 2.98, 0], 0.15, 0.16, DARK); }
    b.at([0, 3.05, 0], 0, () => { b.at([0, 0, 0.17], 0, () => wheel(b, 0.36)); b.at([0, 0, -0.17], 0, () => wheel(b, 0.36)); b.box(0.28, 0.62, 0.2, IRON); });
    b.at([-0.62, 0, 0.38], 0, () => basket(b, 0.34, 0.36, () => { foliage(b, [{ at: [0, 0.1, 0], r: 0.2 }], { leaf: 0.12, thick: 1 }); for (let k = 0; k < 6; k++) fruit(b, [Math.cos(k * 2.4) * 0.17, 0.12 + (k % 2) * 0.07, Math.sin(k * 2.4) * 0.17], 0.11, 0x6a3a86); }));
    b.at([0.66, 0, 0.36], 0, () => basket(b, 0.36, 0.38, () => { for (let k = 0; k < 9; k++) fruit(b, [Math.cos(k * 2.4) * 0.05 * Math.sqrt(k + 1) * 1.6, 0.14 + (k < 4 ? 0.12 : 0), Math.sin(k * 2.4) * 0.05 * Math.sqrt(k + 1) * 1.6], 0.12, 0xf08a24); }));
    // Light goes down in crates: mirrors, wrapped in straw, for the cellars.
    b.at([0.75, 0, -0.45], 0.1, () => crate(b, 0.7, 0.5, 0.42, () => { for (let k = 0; k < 4; k++) b.at([-0.2 + k * 0.13, 0.05, 0], 0.1, () => b.box(0.03, 0.42, 0.36, { color: 0xbfd6dc, kind: 'glass', glow: 0.1, ghost: true }), 0, 0.12); }));
  });
  // The quay, its winch, those who wait.
  on(b, x, -3.7, () => { decking(b, 3.6, 2.3); for (const e of [-1.5, 1.5]) b.at([0, -0.25, 1.1], Math.PI, () => strut(b, e, 2.2, 1.9)); }, 0.05, 0);
  on(b, x - 2.5, -3.35, () => winch(b), 0.02, 0.1);
  on(b, x + 2.35, -3.3, () => { timber(b, [0, 0, 0], [0, 2.7, 0], 0.18, 0.18, DARK); timber(b, [0, 2.55, 0], [0, 2.55, 0.75], 0.09, 0.1, IRON); b.at([0, 2.5, 0.68], 0, () => lantern(b, 0.2, 1.1, 1.2, 8)); });
  on(b, x - 3.3, -2.6, () => { parcel(b, 0.5, 0.36, 0.4); b.at([0.1, 0.37, 0], 0.4, () => parcel(b, 0.36, 0.26, 0.3)); }, 0, 0.3);
}
/** A grooved pulley, its axle along z. */
function wheel(b: Builder, r: number): void { b.at([0, 0, -0.07], 0, () => b.lathe([[0, 0], [r * 0.9, 0], [r, 0.015], [r, 0.04], [r * 0.9, 0.07], [r, 0.1], [r, 0.125], [r * 0.9, 0.14], [0, 0.14]], 20, { ...WOOD, ghost: true }), Math.PI / 2); b.at([0, 0, -0.12], 0, () => b.lathe([[0, 0], [r * 0.22, 0], [r * 0.22, 0.24], [0, 0.24]], 10, IRON), Math.PI / 2); }
function winch(b: Builder): void {
  for (const e of [-0.6, 0.6]) { timber(b, [e, 0, -0.4], [e, 1.05, 0], 0.14, 0.14, DARK); timber(b, [e, 0, 0.4], [e, 1.05, 0], 0.14, 0.14, DARK); }
  b.tube([[-0.5, 0.95, 0], [0.5, 0.95, 0]], 0.2, 14, WOOD);
  for (let k = 0; k < 9; k++) b.at([-0.4 + k * 0.1, 0.95, 0], 0, () => b.lathe([[0.2, -0.045], [0.245, 0], [0.2, 0.045]], 14, { color: 0x9a7448, kind: 'straw', ghost: true }), 0, Math.PI / 2);
  b.at([0.66, 0.95, 0], Math.PI / 2, () => valve(b, 0.42, 0.16));
}
/** Le café de l’Aiguille: a floor cut in the needle, a balcony over sixty metres of nothing. Its frame: the opening looks along +z, the edge of the rock at z = 0. */
export function cafe(b: Builder): void { b.at([-1.2, 0, 0], 0, () => terrace(b)); }
function terrace(b: Builder): void {
  const w = 6.2, d = 2.6;
  b.at([0, 0, d / 2 - 0.2], 0, () => { decking(b, w, d + 0.6, { each: 0.27, joists: 4 }); });
  b.at([0, 0, -1.6], 0, () => decking(b, 5.6, 2.4, { each: 0.3 }));
  railing(b, [[-w / 2 + 0.1, 0, 1.4], [-w / 2 + 0.1, 0, d], [w / 2 - 0.1, 0, d], [w / 2 - 0.1, 0, 1.5]], 0.95, 0.28);
  for (const x of [-2.6, -0.9, 0.9, 2.6]) b.at([0, -0.25, -0.35], 0, () => strut(b, x, 2.9, d + 0.1, 0.24));
  // The cloth: two lengths that have not faded alike, on posts.
  for (const x of [-w / 2 + 0.15, -0.9, w / 2 - 0.15]) timber(b, [x, 0, d - 0.1], [x, x > 0 ? 2.75 : 2.35, d - 0.1], 0.15, 0.15, WOOD);
  timber(b, [-w / 2 - 0.2, 2.38, d - 0.1], [-0.7, 2.42, d - 0.1], 0.13, 0.15, WOOD); timber(b, [-1.1, 2.78, d - 0.08], [w / 2 + 0.2, 2.82, d - 0.08], 0.13, 0.15, WOOD);
  const cloth = (x0: number, x1: number, y0: number, y1: number, z0: number, green: number) => { const n = Math.round((x1 - x0) / 0.34); for (let k = 0; k < n; k++) { const a = x0 + ((x1 - x0) * k) / n, c = (x1 - x0) / n, hem = 0.26 * b.between(0.9, 1.1); b.sheet((u, v) => { const x = a + (1 - u) * c, t = Math.min(1, v / 0.78), over = Math.max(0, (v - 0.78) / 0.22); return [x, y0 + (y1 - y0) * t - 0.13 * Math.sin(t * Math.PI) - 0.04 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI * 2) * t - over * hem * (0.75 + 0.25 * Math.sin(u * Math.PI)), z0 + (d + 0.3 - z0) * t]; }, 4, 11, 0.016, { color: tinted(b, k % 2 ? TONE.cream : green, 0.05), kind: 'cloth', wear: 0.16, ghost: true }); } };
  cloth(-w / 2 - 0.25, -0.8, 2.95, 2.52, -0.5, 0x9aa84e); cloth(-1.05, w / 2 + 0.3, 3.35, 2.92, -0.4, TONE.green);
  b.at([-1.7, 0.02, d + 0.12], 0, () => tresses(b, 0.9, 1.7)); b.at([1.35, 0.02, d + 0.12], 0, () => tresses(b, 1.5, 2.3)); b.at([2.9, 0.9, d + 0.1], 0, () => tresses(b, 0.7, 1.5));
  for (const [x, z] of [[0.7, 1.5], [-2.2, 1.95]]) b.at([x, 0, z], x, () => { b.lathe([[0.3, 0], [0.09, 0.08], [0.08, 0.66], [0.5, 0.7], [0.5, 0.75], [0, 0.75]], 16, WOOD); b.at([0.1, 0.75, 0.05], 0, () => b.lathe([[0.05, 0], [0.065, 0.1], [0.05, 0.1], [0, 0.02]], 10, { color: TONE.cream, kind: 'plain', ghost: true })); });
  for (const [x, z] of [[1.55, 1.5], [0.0, 1.1], [-1.5, 2.2]]) b.at([x, 0, z], x, () => barrel(b, 0.24, 0.48));
  // Its back is of boards: the rock sweats.
  b.at([0.1, 0, -2.15], 0, () => { boards(b, 5.4, 2.75, { color: 0x8a5a38, kind: 'wood', wear: 0.2 }); b.at([-1.2, 1.3, 0.2], 0, () => { shelf(b, 1.8, 0.3); for (let k = 0; k < 5; k++) b.at([-0.7 + k * 0.35, 0.03, 0], k, () => pot(b, 0.09, 0.2, [0x5f7f8a, 0xc98a4a, 0x7a2f3a][k % 3], 'none')); }); });
  b.at([1.9, 0, -1.9], 0, () => { timber(b, [-1.4, 0.95, 0.6], [1.1, 0.95, 0.6], 0.4, 0.1, WOOD); for (const x of [-1.2, 0.9]) timber(b, [x, 0, 0.6], [x, 0.9, 0.6], 0.2, 0.2, DARK); });
  for (const [x, y] of [[-1.6, 2.35], [1.6, 2.7]]) b.at([x, y, 1.0], 0, () => lantern(b, 0.25, 0.95, 1.3, 8));
  b.lamp([0, 2, -1.2], 7, 1.6);
  for (const [x, z, r] of [[-2.75, 2.25, 0.2], [2.75, 2.2, 0.24]]) b.at([x, 0, z], 0, () => pot(b, r, r * 1.6, 0x9a6a48, 'herb'));
  b.at([-2.6, 0, -1.6], 0, () => sack(b, 0.55)); b.at([-1.9, 0, -2.1], 0.2, () => barrel(b, 0.36, 0.85));
  // Its hoist: the ring that swings over the void.
  b.at([2.6, 6.6, -2.6], 0.05, () => gibbet(b, 5.4, { chain: 0.85, r: 0.42, tall: 2.5 }));
  perch(b);
}
/** The way to it: planks on ropes, from the parapet. In the frame of the town. */
export function catwalk(b: Builder, from: P3, to: P3, wide = 1.15, sag = 0.55): void {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], flat = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), n = Math.round(flat / 0.3), at = (t: number, side = 0, up = 0): P3 => [from[0] + dx * t + Math.cos(yaw) * side, from[1] + dy * t - sag * 4 * t * (1 - t) + up, from[2] + dz * t - Math.sin(yaw) * side];
  for (let k = 0; k <= n; k++) { const t = k / n; b.at(at(t), yaw + b.between(-0.04, 0.04), () => b.box(wide * b.between(0.94, 1.08), 0.06, 0.25, { ...WOOD, color: tinted(b, TONE.wood, 0.14) }, 0.012), -Math.atan2(dy - sag * 4 * (1 - 2 * t), flat)); }
  for (const s of [-1, 1]) {
    const line = (up: number) => Array.from({ length: 15 }, (_, k) => at(k / 14, (s * wide) / 2, up));
    b.tube(line(-0.06), 0.045, 6, { color: 0x9a7448, kind: 'straw' }); b.tube(line(0.92), 0.035, 6, { color: 0x9a7448, kind: 'straw' });
    for (let k = 1; k < n; k += 3) b.tube([at(k / n, (s * wide) / 2, -0.06), at(k / n, (s * wide) / 2, 0.92)], 0.014, 4, { color: 0x9a7448, kind: 'straw', ghost: true });
    for (const t of [0, 1]) timber(b, at(t, (s * wide) / 2, -0.4), at(t, (s * wide) / 2, 1.25), 0.17, 0.17, DARK);
  }
}
/** What lies along the corniche on the side of the cliff, that is nobody's house. */
export function verge(b: Builder): void {
  on(b, 0.8, 4.3, () => { b.clay(ellipsoid(1.3, 0.9, 0.9).uneven(0.16, 0.9, 5, 2), { color: 0xb8553c, kind: 'rock', wear: 0 }, { cell: 0.12, error: 0.012, floor: -0.3 }); });
  on(b, 2.6, 3.8, () => { const n = 18; for (let k = 0; k < n; k++) b.blade([0, 0, 0], k * 2.4, 0.5 + (k / n) * 0.9, b.between(0.6, 0.85), 0.16, 0.3, 0x5f8a5a, 0xa3bd74, 4); });
  on(b, -20.6, 3.9, () => { crate(b, 0.7, 0.5, 0.36, () => heap(b, 0.6, 0.4, 0.09, [0xe58a2e, TONE.tomato])); b.at([0.85, 0, 0.1], 0.5, () => sack(b, 0.6)); });
}
export const RIDERS: Dweller[] = [{ who: 'aubergine', at: [0.1, 0.02, -0.25], face: 0.7, act: 'wave', size: 1.55 }];
export const DRINKERS: Dweller[] = [{ who: 'pear', at: [-2.05, 0, 2.02], face: 1.25, act: 'tell', size: 1.32 }, { who: 'potato', at: [-0.65, 0, 2.05], face: -1.25, act: 'laugh', size: 1.28 }];
