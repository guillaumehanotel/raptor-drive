import { adobe, buttress, chimney, vigas } from '../../architecture/clay/masonry';
import { archway, rect, round } from '../../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import { greatRoot } from '../../architecture/street';
import { awning, banner, barrel, door, HUE, lantern, pot, sail, sash, sill, tiles, timber } from './kit';

const FOOT: Look = { color: HUE.foot, wear: 0.18 }, IN: Look = { color: 0xa9764c, wear: 0.2 };
interface Home { w: number; h: number; d: number; hue: number; door?: number; windows?: number[]; cloth?: number; upper?: boolean; foot?: number; roof?: 'flat' | 'tiles'; shut?: boolean; cell?: number }
/** A house of clay: one room, or two of them one upon the other. Its front looks along +z, at z = 0. */
export function home(b: Builder, { w, h, d, hue, door: dx = 0, windows = [], cloth = 0, upper = false, foot = HUE.foot, roof = 'flat', shut = false, cell = 0.13 }: Home): void {
  const lit = shut ? 0 : 0.6;
  adobe(b, {
    look: { color: hue, wear: 0.14 }, foot: { h: 0.7, look: { ...FOOT, color: foot }, out: 0.05 }, reveal: IN, chips: 5, cell, soft: 0.08,
    bodies: [{ w, h, d, at: [0, 0, -d / 2], parapet: [0.45, 0.36], worn: 1, batter: 0.2, round: 0.3 }, ...(upper ? [{ w: w * 0.56, h: h * 1.72, d: d * 0.62, at: [-w * 0.19, 0, -d * 0.62] as P3, parapet: [0.4, 0.34] as [number, number], batter: 0.2, round: 0.3 }] : [])],
    holes: [{ flat: archway(1.15, 2.25), at: [dx, 0.05, 0], deep: 0.45, frame: [0.13, 0.06] }, ...windows.map((x) => ({ flat: rect(0.85, 1, 0, 0.5, 0.12), at: [x, 1.25, 0] as P3, deep: 0.36 })), ...(upper ? [{ flat: round(0.42, 0, 0.42), at: [-w * 0.19, h + 0.75, -d * 0.31] as P3, deep: 0.3, frame: [0.12, 0.05] as [number, number] }] : [])],
    more: [buttress(0.7, h * 0.66, 0.55).at(w * 0.41, 0, -0.04)],
    scars: [{ at: [-w * 0.36, h * 0.72, 0], size: 1.2, tall: 0.6 }, { at: [w * 0.2, 0.6, 0], size: 1, tall: 0.7 }],
  });
  b.at([dx, 0.05, -0.42], 0, () => door(b, 1.02, 2.18, shut ? 0x6f6255 : HUE.door, { ajar: shut ? 0 : 0.35 }));
  for (const x of windows) { b.at([x, 1.25, -0.34], 0, () => sash(b, 0.85, 1, { lit, frame: HUE.wood })); b.at([x, 1.24, 0], 0, () => sill(b, 0.9)); }
  if (upper) b.at([-w * 0.19, h + 0.75, -d * 0.31 - 0.28], 0, () => sash(b, 0.84, 0.84, { round: 1, lit }));
  b.at([0, h - 0.62, 0], 0, () => vigas(b, w * 0.86, Math.round(w / 1.1)));
  if (cloth) b.at([dx + (cloth > 2.4 ? 0.4 : 0), h - 0.95, 0.05], 0, () => awning(b, cloth, { out: 1.7, drop: 0.7, tired: 0.6 }));
  if (roof === 'tiles') b.at([w * 0.12, h + 0.02, -d * 0.4], 0, () => tiles(b, w * 0.55, 2.2, 0.8));
  b.at([w * 0.3, h - 0.1, -d * 0.7], 0, () => chimney(b, 1.7, 0.75, { color: hue }));
}
const RED: Look = { color: 0xa33a2b, kind: 'metal', wear: 0.4 }, IRON: Look = { color: 0x6e4430, kind: 'metal', wear: 0.5 }, RUBBER: Look = { color: 0x5a524c, kind: 'plain', wear: 0.25 };
/** Two red tanks on legs, the mark of the water company. */
export function tanks(b: Builder, r = 2.6, h = 5.4, legs = 3): void {
  b.at([0, legs, 0], 0, () => { b.lathe([[0.2, 0], [r, 0.12], [r * 1.02, h * 0.36]], 26, RED); b.lathe([[r * 1.02, h * 0.36], [r * 1.02, h * 0.62]], 26, { ...RED, color: 0xe3d2ae }); b.lathe([[r * 1.02, h * 0.62], [r, h], [r * 1.06, h + 0.1], [r * 0.9, h + 0.55], [r * 0.3, h + 1.25], [0.05, h + 1.5]], 26, RED); for (const y of [0.36, 0.62]) b.at([0, h * y, 0], 0, () => b.lathe([[r * 1.01, -0.08], [r * 1.06, -0.08], [r * 1.06, 0.08], [r * 1.01, 0.08]], 26, { ...IRON, ghost: true })); });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.tube([[Math.sin(a) * r * 0.95, -0.6, Math.cos(a) * r * 0.95], [Math.sin(a) * r * 0.86, legs + 0.2, Math.cos(a) * r * 0.86]], 0.16, 6, IRON); const c = a + Math.PI / 3; b.tube([[Math.sin(a) * r * 0.95, 0.2, Math.cos(a) * r * 0.95], [Math.sin(c) * r * 0.86, legs, Math.cos(c) * r * 0.86]], 0.06, 5, { ...IRON, ghost: true }); }
}
/** A tyre lying about the y axis, its ribs drawn. */
function tyre(b: Builder, r: number, wide: number): void {
  b.lathe([[r * 0.56, 0], [r * 0.62, -wide * 0.04], [r * 0.9, 0], [r, wide * 0.14], [r, wide * 0.86], [r * 0.9, wide], [r * 0.62, wide * 1.04], [r * 0.56, wide], [r * 0.5, wide * 0.5], [r * 0.56, 0]], 40, RUBBER);
  if (!b.far) for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; b.at([Math.sin(a) * r, wide * (k % 2 ? 0.3 : 0.7), Math.cos(a) * r], a, () => b.at([0, -wide * 0.2, 0], 0, () => b.box(r * 0.15, wide * 0.42, r * 0.07, RUBBER))); }
}

/** Pneu-Crevé: whoever arrives has one. A tyre of nine metres leans over the workshop, its patch on show. */
export function flatTyre(b: Builder): void {
  b.at([-9.5, 2.9, -6], 0.35, () => { tyre(b, 4.9, 2.6); b.at([0, 0, 0], 0, () => b.at([Math.sin(1.1) * 4.95, 1.3, Math.cos(1.1) * 4.95], 1.1, () => { b.at([0, -1, 0], 0, () => b.slab([[-1, 0.4], [-0.4, 0], [0.4, 0], [1, 0.4], [1, 1.6], [0.4, 2], [-0.4, 2], [-1, 1.6]], 0.2, { color: 0xb5402c, kind: 'cloth', ghost: true })); })); }, Math.PI / 2 - 0.2);
  for (const x of [-12.6, -6.4]) b.tube([[x, -0.5, -8.2], [x + 0.5, 4.6, -5.4]], 0.18, 6, { color: HUE.wood, kind: 'wood' });
  b.at([2.5, 0, -5], 0, () => home(b, { w: 9.5, h: 3.9, d: 7, hue: 0xe2a868, door: 2.6, windows: [0.6], cloth: 0, upper: true }));
  // The bay where one lifts the car, open on the yard.
  b.at([-4.6, 0, -5.4], 0, () => { for (const x of [-2.2, 1.8]) timber(b, [x, 0, 2.6], [x, 3.3, 2.6], 0.24, 0.24); b.at([-0.2, 3.35, 1], 0, () => b.sheet((u, v) => [(0.5 - u) * 5.6, 0.5 - v * 0.7 + 0.05 * Math.sin(u * 40), (v - 0.5) * 5.4], 22, 3, 0.05, { color: 0x8a5a3c, kind: 'metal', wear: 0.6 }), 0.02); b.at([-0.3, 0, -1.4], 0, () => b.box(5, 3.2, 0.3, { color: 0x8a6748, kind: 'wood', wear: 0.3 })); });
  for (const [x, z, count] of [[-3.4, -3, 4], [-2.5, -3.6, 3], [6.9, -4, 5], [8, -3.2, 2]] as const) for (let k = 0; k < count; k++) b.at([x + b.between(-0.07, 0.07), k * 0.31, z + b.between(-0.07, 0.07)], b.between(0, 6), () => tyre(b, 0.52, 0.3));
  for (const x of [2.2, 4.4]) b.at([x, 0, 5.4], 0, () => pump(b));
  b.at([3.3, 0, 5.4], 0, () => { b.at([0, -0.3, 0], 0, () => b.box(5.6, 0.48, 1.7, { color: 0xc7ab84, kind: 'stone' }, 0.4)); timber(b, [-1.9, 0.1, 0], [-1.9, 4.3, 0], 0.22); timber(b, [1.9, 0.1, 0], [1.9, 4.3, 0], 0.22); });
  b.at([3.3, 4.35, 5.4], 0, () => b.lathe([[0.1, 0.9], [2, 0.75], [3.4, 0.25], [4.1, -0.15], [4.05, -0.3], [3.3, 0.05], [1.9, 0.5], [0.1, 0.62]], 26, { color: 0x4d9a88, kind: 'copper', wear: 0.35 }));
  b.at([13, 0, -9], 0.3, () => tanks(b, 1.9, 3.6, 3.6));
  b.at([12, 0, 2], 0, () => parts.windmill(b, 10, 2.4));
  for (const [x, z] of [[7.4, -1.6], [8.3, -1.2], [-10.8, 1.5]]) b.at([x, 0, z], 0, () => barrel(b));
}
function pump(b: Builder): void {
  b.at([0, 0.18, 0], 0, () => { b.box(0.72, 1.75, 0.5, RED, 0.12); b.at([0, 1.1, 0.25], 0, () => b.slab([[-0.24, 0], [0.24, 0], [0.24, 0.42], [-0.24, 0.42]], 0.04, { color: 0xefe3c6, ghost: true, front: true })); b.at([0, 1.75, 0], 0, () => { b.lathe([[0.18, 0], [0.12, 0.12], [0.1, 0.2]], 10, IRON); b.at([0, 0.2, 0], 0, () => b.lathe([[0.1, 0], [0.3, 0.16], [0.32, 0.34], [0.2, 0.55], [0, 0.62]], 14, { color: 0xffd9a0, kind: 'lamp', glow: 1 })); }); b.tube([[0.36, 1.3, 0.1], [0.62, 0.9, 0.2], [0.55, 0.35, 0.22], [0.4, 0.6, 0.24]], 0.035, 6, RUBBER); });
}

/** L’Ombre Payante: rows of cloths on poles against the rock, a booth, and nobody left to sell the shade. */
export function shadeForSale(b: Builder): void {
  const hues = [0xa83a2c, 0xefd9ae, 0xd9a441, 0x4d9a88];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 7.4 + (j % 2) * 1.6, z = -4 - j * 7, high = 3.7 + 0.8 * ((i + j) % 2) + j * 0.7, w = 3.1, tired = (i * 7 + j * 3) % 5 === 0;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) timber(b, [x + sx * (w + 0.25), -0.3, z + sz * (w + 0.1)], [x + sx * w, high + (sz < 0 ? 0.7 : 0), z + sz * w], 0.15);
    sail(b, [[x - w, high + 0.7, z - w], [x + w, high + 0.7, z - w], [x + w, tired ? 0.5 : high, z + w], [x - w, high, z + w]], hues[(i + j * 2) % 4], 0.8);
    if ((i + j) % 2) b.at([x, 0, z], 0.3, () => { b.at([0, 0.42, 0], 0, () => b.box(2, 0.12, 0.8, { color: 0x8a6748, kind: 'wood' })); for (const s of [-0.8, 0.8]) b.at([s, 0, 0], 0, () => b.box(0.12, 0.42, 0.7, { color: 0x6d4b32, kind: 'wood' })); });
  }
  // The booth and its turnstile, on the way in.
  b.at([-6.4, 0, 6.5], 0.2, () => { home(b, { w: 3.6, h: 3, d: 3, hue: 0xdba184, door: 0.7, windows: [-0.9], cloth: 3.2, cell: 0.1 }); b.at([0, 3, -1.5], 0, () => b.lathe([[2.6, 0], [2.5, 0.2], [0.3, 1.7], [0.1, 2.1]], 12, { color: 0xa83a2c, kind: 'cloth', wear: 0.3 })); });
  b.at([-2.7, 0, 6.8], 0, () => { b.lathe([[0.3, -0.2], [0.2, 0.1], [0.11, 0.3], [0.11, 1.15], [0.16, 1.25], [0, 1.3]], 10, IRON); for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.283 + 0.4; b.tube([[0, 1, 0], [Math.sin(a) * 1.15, 1, Math.cos(a) * 1.15]], 0.045, 6, RED); } });
  for (const x of [-1.2, 9]) b.at([x, 0, 6.8], 0, () => { timber(b, [0, -0.3, 0], [0, 5.6, 0], 0.26); b.at([0, 5.3, 0], Math.PI / 2, () => banner(b, 0.95, 2.6)); });
  b.at([3.9, 5.5, 6.8], 0, () => { timber(b, [-5.6, 0, 0], [5.6, 0, 0], 0.24); for (let k = 0; k < 6; k++) b.at([-4.4 + k * 1.76, -0.25, 0], 0, () => b.at([0, -0.5, 0], 0, () => b.lathe([[0.75, 0], [0.7, 0.08], [0.12, 0.5], [0.05, 0.62]], 14, { color: hues[k % 4], kind: 'cloth', ghost: true }))); });
  b.at([16.5, 0, -6], -0.4, () => tanks(b, 1.7, 3.2, 2.4));
}

/** Le bistrot des Racines: the roots that broke the crossroads now carry its lamps. */
export function rootsBistro(b: Builder): void {
  greatRoot(b, [[-17, -4, 5], [-14.5, 5, 3.4], [-8, 12.5, 1], [1, 15.2, -0.6], [9.5, 11.6, 0.6], [14.6, 4.6, 3], [17, -4, 5.4]], 1.9, 0.75, b.far ? 3 : 6);
  greatRoot(b, [[-20, -3, -7], [-16, 4.4, -8], [-7, 9.2, -8.8], [2, 9.8, -9], [11, 7.6, -8.6], [17, 2, -7.6], [20, -4, -7]], 1.25, 0.6, b.far ? 2 : 5);
  greatRoot(b, [[-8, 12.4, 1], [-9.6, 11, -4], [-11, 7, -8], [-13, 0, -13], [-13.5, -4, -14]], 0.8, 0.5, b.far ? 2 : 4);
  greatRoot(b, [[14.4, 5, 3], [20, 3.4, 9], [23, 0.4, 13], [27, -1.2, 15], [33, -3, 15.6]], 0.95, 0.35, b.far ? 2 : 4);
  b.at([0.8, 0, -3.6], 0, () => { home(b, { w: 11, h: 4.1, d: 6.4, hue: 0xdba184, door: 0.4, windows: [-2.3, -3.9, 2.6], cloth: 0, upper: true, foot: 0x8d4a38 }); b.at([-3.1, 3.2, 0.04], 0, () => awning(b, 4.4, { out: 2, drop: 0.7 })); b.at([2.8, 3.2, 0.04], 0, () => awning(b, 3.4, { out: 2, drop: 0.7 })); });
  for (const [x, z] of [[-4, 0.6], [-1.6, 1.8], [3.2, 0.8], [5.6, 2.2], [1, 4]]) b.at([x, 0, z], b.between(0, 6), () => {
    b.lathe([[0.34, 0], [0.3, 0.05], [0.06, 0.1], [0.05, 0.68], [0.46, 0.7], [0.48, 0.76], [0, 0.77]], 16, { color: 0xc99772, kind: 'terracotta' });
    for (const s of [-1, 1]) b.at([s * 0.82, 0, 0], 0, () => { b.lathe([[0.2, 0], [0.12, 0.2], [0.14, 0.4], [0.21, 0.44], [0, 0.46]], 10, { color: 0x7a4c2e, kind: 'wood' }); });
  });
  for (const [x, y, z] of [[-9, 8.6, 1], [-3.4, 10.8, 0.2], [2.6, 11.2, -0.2], [8.2, 8.8, 0.6]] as P3[]) b.at([x, y, z], 0, () => { b.tube([[0, 0, 0], [0, 3.4, 0]], 0.03, 4, { ...IRON, ghost: true }); b.at([0, 0, 0], 0, () => lantern(b, 0.3, 1.9, 1.3, 9)); });
  parts.garland(b, [-10.5, 6.4, 2.6], [1, 5.2, 4.4], 1); parts.garland(b, [1, 5.2, 4.4], [12.4, 6.2, 2.4], 1);
  timber(b, [1, -0.3, 4.6], [1, 5.3, 4.4], 0.18);
  for (const [x, z] of [[-6.4, -2.6], [6.9, -2.4], [7.8, -2.8]]) b.at([x, 0, z], 0, () => pot(b, 0.42, 0.62));
}
export { IRON, RED };
