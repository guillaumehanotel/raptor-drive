import type { Builder, P3 } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import { OUTSKIRTS } from '../plan';
import { barrel, HUE, pot, timber } from './kit';
import { home, RED, tanks } from './stops';

const HUES = [0xead2a4, 0xf2ead9, 0xe2a868, 0xdba184, 0xc4b37a, 0xd9a66b], LEAVES = [0x64793a, 0x55703a, 0x7d8f45, 0x4c6636];
/** A round tree that has water: three heaps of leaves, each a little lighter than the one under it. */
function round(b: Builder, [x, y, z]: P3, tall: number): void {
  b.at([x, y - 0.4, z], b.between(0, 6), () => {
    b.lathe([[tall * 0.07, 0], [tall * 0.045, tall * 0.16], [tall * 0.04, tall * 0.45]], 7, { color: 0x6d4b32, kind: 'wood' });
    for (let k = 0; k < 4; k++) { const a = b.between(0, 6.28), out = k ? tall * 0.19 : 0, r = tall * b.between(0.2, 0.28); b.at([Math.sin(a) * out, tall * (0.42 + 0.1 * k), Math.cos(a) * out], a, () => b.lathe([[r * 0.3, -r * 0.62], [r * 0.86, -r * 0.4], [r, 0.02 * r], [r * 0.78, r * 0.5], [r * 0.36, r * 0.78], [0.02, r * 0.86]], 9, { color: LEAVES[(k + Math.floor(x * 7)) & 3], kind: 'plaster', wear: 0, ghost: k > 0 })); }
  });
}
function poplar(b: Builder, [x, y, z]: P3, tall: number): void { b.at([x, y - 0.4, z], 0, () => { const r = tall * 0.13; b.lathe([[0.2, 0], [0.18, tall * 0.14]], 6, { color: 0x6d4b32, kind: 'wood' }); b.lathe([[r * 0.3, tall * 0.1], [r * 0.9, tall * 0.22], [r, tall * 0.42], [r * 0.72, tall * 0.72], [r * 0.3, tall * 0.93], [0.02, tall]], 9, { color: b.pick(LEAVES), wear: 0 }); }); }
function crops(b: Builder, w = 74, d = 46): void {
  const hue = b.pick([0x7d9450, 0x8fa05a, 0x6c8a4a]);
  for (let k = 0; k < 13; k++) b.at([0, 0, (k - 6) * (d / 13)], 0, () => b.sheet((u, v) => { const x = (0.5 - u) * w; return [x, 0.12 + 0.62 * Math.sin(v * Math.PI) * (0.8 + 0.2 * Math.sin(x * 1.7 + k * 2)), (v - 0.5) * 2.1]; }, b.far ? 8 : 16, b.far ? 2 : 4, 0.05, { color: hue, wear: 0, ghost: true, bevel: 0 }));
  for (const s of [-1, 1]) b.at([0, 0, (s * (d + 3)) / 2], 0, () => fence(b, w));
}
function fence(b: Builder, w: number): void { const n = Math.round(w / 4); for (let k = 0; k <= n; k++) b.at([(k / n - 0.5) * w, -0.5, 0], b.between(-0.1, 0.1), () => b.box(0.18, 1.65, 0.18, { color: 0x7a5a40, kind: 'wood', ghost: true })); for (const y of [0.45, 0.9]) b.at([0, y, 0], 0, () => b.box(w, 0.1, 0.07, { color: 0x8a6748, kind: 'wood', ghost: true })); }
function glass(b: Builder, w = 46, r = 6.4): void {
  b.at([0, 0, 0], Math.PI / 2, () => {
    b.sheet((u, v) => { const a = u * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r * 0.86, (v - 0.5) * w]; }, 14, 1, 0.06, { color: 0x9cc4b6, kind: 'glass', wear: 0, bevel: 0 });
    for (let k = 0; k <= 12; k++) b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [Math.cos(a) * (r + 0.1), Math.sin(a) * (r + 0.1) * 0.86, (k / 12 - 0.5) * w]; }), 0.13, 4, { color: 0xefe6d2, kind: 'metal', ghost: true });
    for (const s of [-1, 1]) b.at([s * r, 0, 0], 0, () => b.box(0.5, 0.9, w, { color: HUE.foot, kind: 'stone' }));
  });
}
/** Sheds of sheet iron where the town has its cars and its pumps mended. */
function workshop(b: Builder): void {
  b.at([0, 0, -6], 0, () => {
    for (const s of [-1, 1]) b.at([s * 5.8, 0, 0], 0, () => b.box(0.4, 5, 12, { color: 0x8a6748, kind: 'wood', wear: 0.35 }));
    b.at([0, 0, -5.8], 0, () => b.box(11.6, 5, 0.4, { color: 0x8a6748, kind: 'wood', wear: 0.35 }));
    for (const s of [-1, 1]) b.sheet((u, v) => { const x = s > 0 ? u * 6.7 : -6.7 + u * 6.7; return [-x, 7.4 - Math.abs(x) * 0.36 + 0.06 * Math.sin(u * 60), (v - 0.5) * 13.4]; }, b.far ? 2 : 24, 1, 0.08, { color: s > 0 ? 0x9a5a42 : 0x7f8c8a, kind: 'metal', wear: 0.6 });
    b.at([0, 5, 6], 0, () => b.slab([[-5.8, 0], [5.8, 0], [0, 2.2]], 0.2, { color: 0x9a5a42, kind: 'metal', wear: 0.5 }));
    b.at([-2.9, 0, 6], 0, () => b.box(5.8, 5, 0.24, { color: 0x4f8178, kind: 'wood', wear: 0.4 }));
  });
  b.at([9.6, 0, -4], 0, () => home(b, { w: 7, h: 3.7, d: 6.4, hue: 0xdba184, door: 1, windows: [-1.6], cloth: 3, cell: 0.27 }));
  b.at([3, 0, 2.6], 0.3, () => parts.crate(b, 0.9)); b.at([4.4, 0, 1.6], 0, () => barrel(b)); b.at([5, 0, 2.2], 0, () => barrel(b, 0xa33a2b)); b.at([-4.4, 0, 2], 0, () => parts.tyres(b, 5));
  b.tube([[7, 2.4, -9], [7, 5.4, -9], [7, 5.8, -8.4], [7, 5.8, -3]], 0.34, 9, { color: HUE.water, kind: 'metal', wear: 0.3 });
}
/** `poses`: the place of each lot of the plan on the land, and its number. */
export function outskirts(b: Builder, poses: readonly number[][]): void {
  for (const [x, y, z, turn, k] of poses) {
    const { kind } = OUTSKIRTS[k];
    b.at([x, y, z], turn, () => {
      if (kind === 'tanks') { tanks(b, 4.4, 8.6, 3.4); b.at([11, 0, -3], 0, () => tanks(b, 4, 7.4, 3.4)); b.tube([[-4, 2.6, 0], [-9, 2.6, 0], [-9.6, 2, 0], [-9.6, -1, 0]], 0.6, 10, { color: HUE.water, kind: 'metal', wear: 0.3 }); }
      else if (kind === 'mill') parts.windmill(b, 13, 3);
      else if (kind === 'crops') crops(b);
      else if (kind === 'glass') glass(b);
      else if (kind === 'workshop') workshop(b);
      else if (kind === 'trees') for (let n = 0; n < 9; n++) { const at: P3 = [b.between(-24, 24), 0, b.between(-14, 14)]; if (n % 3) round(b, at, b.between(6, 10)); else poplar(b, at, b.between(10, 16)); }
      else {
        const w = b.between(8, 10.5), h = b.between(3.5, 4.3), d = b.between(6, 7.4);
        // (From afar a house is two blocks and a dark door.)
        if (b.far) { const look = { color: HUES[k % HUES.length] }; b.at([0, -0.4, -d / 2], 0, () => b.box(w, h + 0.8, d, look)); if (k % 3 === 0) b.at([-w * 0.19, 0, -d * 0.62], 0, () => b.box(w * 0.56, h * 1.72, d * 0.62, look)); b.at([1.2, 0, 0.03], 0, () => b.box(1.15, 2.25, 0.1, { color: HUE.door })); if (k % 2) b.at([w * 0.12, h + 0.3, -d * 0.4], 0, () => b.box(w * 0.55, 0.5, 4, { color: 0xb0543a, kind: 'terracotta' })); }
        else home(b, { w, h, d, hue: HUES[k % HUES.length], door: 1.2, windows: k % 2 ? [-1.7] : [-2.4, 3.4], cloth: k % 3 ? 3 : 0, upper: k % 3 === 0, roof: k % 2 ? 'tiles' : 'flat', cell: 0.27 });
        b.at([5.4, 0, 1.2], 0, () => pot(b, 0.4, 0.6));
        round(b, [-8, 0, -3], b.between(6, 9));
        if (kind === 'farm') { b.at([13, 0, -5], -0.3, () => { b.box(7, 4.4, 9, { color: 0x8a6748, kind: 'wood', wear: 0.4 }); for (const s of [-1, 1]) b.sheet((u, v) => { const x = s > 0 ? u * 4.2 : u * 4.2 - 4.2; return [-x, 6.6 - Math.abs(x) * 0.55 + 0.05 * Math.sin(u * 44), (v - 0.5) * 10]; }, b.far ? 2 : 20, 1, 0.1, { color: 0x9a5a42, kind: 'metal', wear: 0.5 }); for (const s of [-1, 1]) b.at([0, 4.4, s * 4.4], 0, () => b.slab([[-3.5, 0], [3.5, 0], [0, 2]], 0.2, { color: 0x8a6748, kind: 'wood', wear: 0.4 })); }); b.at([4, 0, 16], 0, () => crops(b, 30, 18)); b.at([-14, 0, 6], 0.4, () => fence(b, 14)); timber(b, [-7, 0, 5], [-7, 4, 5], 0.2); b.at([-7, 3.4, 5], 0, () => b.box(1.6, 0.9, 0.1, RED)); b.at([-10, 0, -9], 0, () => b.lathe([[1.5, -0.4], [1.5, 1.1], [1.2, 1.1], [1.2, 0.2], [0, 0.2]], 18, { color: 0xc7ab84, kind: 'stone' })); }
      }
    });
  }
}
