import type { Source } from '../../../quarter/models';
import { curve, type Builder, type Look, type P2, type P3 } from '../../../architecture/mesh';
import { box, capsule, cylinder, ellipsoid, fuse, torus } from '../../../architecture/clay/sdf';
import { stone, tinted } from '../../../architecture/clay/masonry';
import { tuft } from '../../../architecture/parts';
import { crate, HUE, lantern, timber } from '../../../quarter/fittings';
import { HOOK, JETTY, NAILS, ROD, SHOAL, SHOP } from './plan';
import { trophyLadle } from '../things';

const WOOD: Look = { color: 0x86603f, kind: 'wood', wear: 0.3 }, GREY: Look = { color: 0x9a8468, kind: 'wood', wear: 0.35 }, IRON: Look = { color: 0x4a3530, kind: 'metal', wear: 0.25, ghost: true };

// ---- The shortcut of the salt
/** One tyre lying flat, 1 m across, its middle at y = 0. */
function tyre(b: Builder, k: number, painted = false): void {
  b.stamp(`salt tyre ${k % 4} ${painted}`, (s) => {
    const color = (painted ? [0x6f9a4e, 0x5f8a48, 0x7ba858, 0x668f55] : [0x4d4743, 0x59504a, 0x4a484d, 0x61574d])[k % 4], look: Look = { color, kind: 'plain', wear: 0.35, ghost: true };
    s.lathe([[0.26, -0.1], [0.3, -0.135], [0.42, -0.14], [0.485, -0.1], [0.5, -0.05], [0.5, 0.05], [0.485, 0.1], [0.42, 0.14], [0.3, 0.135], [0.26, 0.1], [0.24, 0.02], [0.26, -0.1]], 22, look);
    for (let n = 0; n < 22; n++) { const a = (n / 22) * 6.283; s.at([Math.sin(a) * 0.497, 0, Math.cos(a) * 0.497], a, () => { s.at([0, 0.055, 0], 0, () => s.box(0.07, 0.075, 0.035, { ...look, color: tinted(s, color, 0.1), fine: true }), 0, 0.35); s.at([0, -0.115, 0], 0, () => s.box(0.07, 0.075, 0.035, { ...look, color: tinted(s, color, 0.1), fine: true }), 0, -0.35); }); }
    // Dust in the side of it, and a line of white that is left.
    if (k % 2 === 0) s.lathe([[0.355, 0.139], [0.385, 0.143], [0.4, 0.139]], 22, { color: 0xd8cbb0, kind: 'plain', wear: 0.5, ghost: true });
  });
}
/** A cactus, as somebody would who only has tyres. */
function totem(b: Builder): void {
  const lie = (p: P3, along: P3, size: number, k: number): void => { const [x, y, z] = along, flat = Math.hypot(x, z); b.at(p, flat > 1e-3 ? Math.atan2(x, z) : k * 1.3, () => tyre(b, k, true), Math.atan2(flat, y) + b.between(-0.05, 0.05), b.between(-0.04, 0.04), size); };
  for (let k = 0; k < 13; k++) { const y = 0.24 + k * 0.4, size = k === 12 ? 1.35 : 1.75 - 0.012 * (k - 5) ** 2; lie([b.between(-0.07, 0.07), y, b.between(-0.07, 0.07)], [0, 1, 0], size, k); }
  b.clay(cylinder(0.62, 5.2, 0.1), { color: 0x3f5a34, kind: 'plain' }, { cell: 0.2, error: 0.03 });
  for (const [s, from, up, n] of [[-1, 2.1, 1.7, 9], [1, 2.9, 1.5, 8]] as const) {
    const path = curve([[s * 0.75, from, 0], [s * 1.5, from + 0.02, 0.02], [s * 1.95, from + 0.45, 0.03], [s * 2.0, from + 1.1, 0], [s * 1.98, from + 1.1 + up * 0.7, 0]], n * 4);
    for (let k = 0; k < n; k++) { const i = Math.round(((k + 0.4) / n) * (path.length - 2)), p = path[i], q = path[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); lie(p, [(q[0] - p[0]) / d, (q[1] - p[1]) / d, (q[2] - p[2]) / d], 1.02 - 0.012 * k, k + 1); }
    b.tube(path.filter((_, k) => k % 4 === 0), 0.2, 7, { color: 0x3f5a34, kind: 'plain', ghost: true });
  }
  // Its flower: hub caps and a bouquet of red rags.
  b.at([0, 5.35, 0], 0, () => { for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; b.at([Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], a, () => b.clay(ellipsoid(0.2, 0.035, 0.36).at(0, 0.02, 0.2).uneven(0.012, 0.15, k), { color: k % 2 ? HUE.fuchsia : 0xe86a9a, kind: 'metal', wear: 0.15, ghost: true }, { cell: 0.05, error: 0.006 }), -0.55); } b.lathe([[0, 0.02], [0.2, 0.05], [0.24, 0.12], [0.1, 0.2], [0, 0.21]], 14, { color: 0xe0b060, kind: 'metal', wear: 0.2, ghost: true }); });
  // Two hub caps for eyes: it looks at who comes.
  for (const s of [-1, 1]) { const way = -2.6 + s * 0.36; b.at([Math.sin(way) * 0.83, 4.12, Math.cos(way) * 0.83], way, () => { b.lathe([[0.2, 0], [0.19, 0.05], [0.11, 0.1], [0, 0.13]], 16, { color: 0xf0e8d4, kind: 'metal', wear: 0.05, ghost: true }); b.at([-0.03 * s, 0.09, -0.02], 0, () => b.lathe([[0.08, 0], [0.07, 0.03], [0, 0.05]], 12, { color: 0x241c1a, kind: 'plain', ghost: true })); }, Math.PI / 2); }
}
/** The ground around the till, as measured there: it climbs away from the track and falls ahead. */
const fall = (x: number, z: number): number => 0.04 * (x - 5.9) - 0.045 * z - 0.03;
export function shop(b: Builder): void {
  b.at(SHOP.totem, 0, () => totem(b));
  const [tx, ty, tz] = SHOP.till;
  // A door on two drums: the counter. Over it a cloth on three oars.
  b.at([tx, 0, tz], 0, () => {
    for (const s of [-1, 1]) b.at([0.05, 0, s * 0.62], s, () => { for (let k = 0; k < 3; k++) b.at([0, 0.13 + k * 0.215, 0], k, () => tyre(b, k + s + 1), 0, 0, 0.78); });
    b.at([0, ty - 0.08, 0], 0, () => b.box(0.8, 0.07, 1.9, { color: 0x3f8279, kind: 'wood', wear: 0.35, bevel: 0.02 }));
    b.at([0.02, ty - 0.01, 0.62], 0.3, () => { for (let k = 0; k < 3; k++) b.at([0, 0.045 + k * 0.085, 0], k, () => tyre(b, k), 0, 0, 0.32); });
  });
  const posts: P3[] = [[tx - 0.75, 0, tz - 1.25], [tx - 0.75, 0, tz + 1.35], [tx + 0.95, 0, tz - 1.2], [tx + 0.95, 0, tz + 1.3]], tops = posts.map(([x, , z], k): P3 => [x, k < 2 ? 2.45 : 2.95, z]);
  posts.forEach((p, k) => timber(b, [p[0], -0.4, p[2]], tops[k], 0.075, 0.075, { ...GREY, ghost: true }));
  b.sheet((u, v) => { const a = tops[0], c = tops[2], d = tops[1], out = 0.22, x = (a[0] - out) + (c[0] - a[0] + out * 2) * v, z = (a[2] - out) + (d[2] - a[2] + out * 2) * u; return [x, a[1] + (c[1] - a[1]) * v - 0.24 * Math.sin(v * 3.14) * Math.sin(u * 3.14) + 0.03 + 0.03 * Math.sin(u * 17) * (1 - v), z]; }, 18, 10, 0.02, { color: HUE.ivory, kind: 'cloth', wear: 0.25, ghost: true }, undefined, (u) => (Math.floor(u * 9) % 2 ? 0xd9a441 : HUE.ivory));
  // The bell, and the string that comes from the board of nails, on two pegs.
  const [bx, by, bz] = SHOP.bell;
  timber(b, [bx + 0.05, -0.3, bz - 0.55], [bx, by + 0.42, bz - 0.5], 0.08, 0.08, { ...GREY, ghost: true }); b.tube([[bx, by + 0.36, bz - 0.5], [bx, by + 0.38, bz]], 0.022, 6, IRON);
  b.at([bx, by, bz], 0, () => b.clay(fuse(0.02, cylinder(0.115, 0.04, 0.02).at(0, 0, 0), ellipsoid(0.1, 0.15, 0.1).at(0, 0.1, 0), cylinder(0.03, 0.34, 0.01).at(0, 0.18, 0)), { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true }, { cell: 0.025, error: 0.003 }));
  b.tube([[bx, by + 0.02, bz], [bx - 1.6, 0.55, bz - 4.6], [bx - 1.9, 0.46, bz - 9], [NAILS.half + 0.7, 0.36, NAILS.z + 0.6], [NAILS.half - 0.1, 0.06, NAILS.z]], 0.011, 4, { color: 0xc9b58c, kind: 'straw', ghost: true });
  for (const [x, z] of [[bx - 1.6, bz - 4.6], [bx - 1.9, bz - 9], [NAILS.half + 0.7, NAILS.z + 0.6]] as const) timber(b, [x, -0.3, z], [x, 0.62, z], 0.05, 0.05, { ...GREY, ghost: true });
  // Its stock: they lean, they lie, one rolled away.
  for (const [x, z, size, n] of [[12.4, 5.4, 1.3, 4], [11.6, 2.2, 1.05, 3], [12.2, -1.2, 1.5, 2], [7.0, 6.4, 0.95, 5]] as const) for (let k = 0; k < n; k++) b.at([x + b.between(-0.08, 0.08), fall(x, z) + size * 0.14 + k * size * 0.27, z + b.between(-0.08, 0.08)], k * 2, () => tyre(b, k + n), 0, 0, size);
  b.at([11.05, 0.62 + fall(11.05, -0.7), -0.7], 0.5, () => tyre(b, 1), 1.25, 0, 1.35); b.at([4.4, 0.42 + fall(4.4, 5.4), 5.4], 1.2, () => tyre(b, 2), 1.4, 0, 0.9);
  b.at([7.1, fall(7.1, -2.6), -2.6], 0.4, () => crate(b, 0.6, 0.44, 0.3));
  // The board of the house, tied to its trunk: a tyre, an arrow, another tyre.
  b.at([SHOP.totem[0] - 0.62, 2.0, SHOP.totem[2] - 0.86], -2.6, () => { b.box(1.7, 0.78, 0.06, { color: 0xeadcb8, kind: 'plain', wear: 0, bevel: 0.02, ghost: true }); for (const s of [-1, 1]) b.at([s * 0.52, 0.39, 0.04], 0, () => b.lathe([[0.26, 0], [0.24, 0.03], [0.15, 0.03], [0.13, 0]], 22, { color: 0x352f2c, kind: 'plain', ghost: true }), Math.PI / 2); b.at([0, 0.39, 0.05], 0, () => b.slab([[-0.14, -0.035], [0.03, -0.035], [0.03, -0.1], [0.16, 0], [0.03, 0.1], [0.03, 0.035], [-0.14, 0.035]], 0.02, { color: HUE.red, kind: 'plain', ghost: true })); });
  for (const [x, z, s] of [[10.4, -3.4, 0.4], [4.1, 3.0, 0.35], [13.4, 2.0, 0.5], [7.9, 6.4, 0.4]] as const) tuft(b, [x, fall(x, z), z], s, 0xb0a860);
  for (const [x, z] of [[3.6, 0.9], [3.7, -1.8], [4.2, -3.6], [3.5, 3.4]] as const) b.at([x, fall(x, z), z], x * 9, () => stone(b, 0.34, 0.22, 0.28, { color: 0xe4d3b4, kind: 'rock', ghost: true }, { bites: 5, cell: 0.05 }));
}
/** Across the wheel tracks: about its middle, along x. */
export function nails(b: Builder): void {
  const { half } = NAILS;
  b.box(half * 2, 0.05, 0.3, { ...GREY, bevel: 0.012, ghost: true });
  for (let k = 0; k < 26; k++) for (const s of [-1, 0, 1]) b.at([-half + 0.12 + k * 0.146 + s * 0.03, 0.05, s * 0.095], 0, () => b.lathe([[0.007, 0], [0.006, 0.05], [0, 0.085]], 4, { color: 0xb8a894, kind: 'metal', ghost: true }), b.between(-0.12, 0.12), b.between(-0.12, 0.12));
}
/** The till: a box for biscuits, red, a slot on its lid. About its hinge for the lid. */
export function till(b: Builder): void { b.clay(fuse(0.01, box(0.3, 0.2, 0.42, 0.03).at(0, 0.1, 0)), { color: 0xb8342a, kind: 'metal', wear: 0.3, ghost: true }, { cell: 0.035, error: 0.004 }); b.at([-0.152, 0.1, 0], -Math.PI / 2, () => b.slab(Array.from({ length: 14 }, (_, k): P2 => [Math.cos(k * 0.449) * 0.066, Math.sin(k * 0.449) * 0.066]), 0.008, { color: HUE.ivory, kind: 'plain', ghost: true })); }
export function lid(b: Builder): void { b.at([-0.15, 0, 0], 0, () => { b.clay(box(0.33, 0.045, 0.45, 0.018).at(0, 0.02, 0), { color: 0xa32c24, kind: 'metal', wear: 0.3, ghost: true }, { cell: 0.03, error: 0.004 }); b.at([0, 0.043, 0], 0, () => b.box(0.02, 0.006, 0.12, { color: 0x1d1512, kind: 'plain', ghost: true })); }); }
/** A valve of brass on its red cap, as big as a thumb of Pete, white with salt. */
export function valve(b: Builder): void { b.clay(fuse(0.02, cylinder(0.085, 0.09, 0.03).at(0, 0, 0), cylinder(0.04, 0.42, 0.01), cylinder(0.055, 0.05, 0.01).at(0, 0.2, 0), cylinder(0.055, 0.11, 0.015).at(0, 0.38, 0)), (_, y) => ({ color: y > 0.375 ? 0xc0392b : y < 0.09 ? 0x3a3532 : 0xd9a441, kind: y > 0.375 || y < 0.09 ? 'plain' : 'metal', wear: 0.1, ghost: true }), { cell: 0.02, error: 0.002 }); b.clay(torus(0.05, 0.011).at(0, 0.53, 0, 0, Math.PI / 2, 0), IRON, { cell: 0.013, error: 0.002 }); }

// ---- Under the bridge
/** Its water has left; it is still moored. */
export function jetty(b: Builder): void {
  const { x0, x1, half, y } = JETTY;
  for (let x = x1 - 0.35; x > x0; x -= 2.55) for (const s of [-1, 1]) { const lean = b.between(-0.12, 0.12); timber(b, [x + lean, -1.6, s * (half - 0.12) * 1.12], [x, y + (s > 0 ? 0.95 : 0.35), s * (half - 0.12)], 0.2, 0.2, { ...GREY, color: tinted(b, 0x84705a, 0.1) }); b.at([x, 2.6, s * (half - 0.1)], 0, () => b.lathe([[0.145, 0], [0.16, 0.05], [0.16, 0.3], [0.145, 0.36]], 9, { color: 0x6f7f5a, kind: 'plain', wear: 0.4, ghost: true })); }
  for (let x = x1 - 0.35; x - 2.55 > x0; x -= 2.55) for (const s of [-1, 1]) { b.tube([[x, 0.9, s * half], [x - 2.55, 4.7, s * half]], 0.05, 6, { ...GREY, ghost: true }); b.tube([[x, y - 0.18, s * (half - 0.1)], [x - 2.55, y - 0.18, s * (half - 0.1)]], 0.08, 6, { ...GREY, ghost: true }); }
  for (let x = x0; x < x1; x += 0.27) { if (b.random() < 0.06) continue; b.at([x, y - 0.06 + b.between(-0.012, 0.012), b.between(-0.06, 0.06)], b.between(-0.03, 0.03), () => b.box(0.235, 0.065, half * 2 + b.between(0, 0.22), { ...GREY, color: tinted(b, 0xa08a6c, 0.12), bevel: 0.012 })); }
  // The boat, on the boards, its nose over the edge, still tied. Blue, a white line, what is left of a name.
  b.at([-13.9, y + 0.02, -0.5], Math.PI / 2 + 0.05, () => {
    const hull = (u: number, v: number, off: number): P3 => { const z = (v - 0.5) * 3.7, w = (0.62 - off) * Math.sqrt(Math.max(0, 1 - Math.abs(2 * v - 1) ** 2.6)) * (v > 0.5 ? 1 : 1.0), a = (u - 0.5) * Math.PI, sheer = 0.16 * (2 * v - 1) ** 2; return [Math.sin(a) * w, 0.05 + off + (1 - Math.cos(a)) * (0.52 + sheer - off), z]; };
    b.sheet((u, v) => hull(u, v, 0), 14, 22, 0.04, { color: 0x2f6fae, kind: 'wood', wear: 0.3 }, { color: 0xb98a5e, kind: 'wood', wear: 0.2 }, (u) => (u < 0.1 || u > 0.9 ? 0xeadcb8 : 0x2f6fae));
    for (const z of [-0.75, 0.5]) b.at([0, 0.38, z], 0, () => b.box(1.02, 0.05, 0.26, { ...WOOD, bevel: 0.012, ghost: true }));
    b.tube(curve([[0.52, 0.55, -1.1], [0.3, 0.62, 0.3], [0.42, 0.66, 1.9]], 8), 0.028, 6, { ...WOOD, ghost: true });
  }, 0, 0, 1.25);
  b.tube(curve([[-11.7, y + 0.8, -0.6], [-11.9, y + 0.3, -0.95], [-12.4, y + 0.1, -1.1], [-12.75, y + 0.3, -1.14]], 12), 0.022, 5, { color: 0xc9b58c, kind: 'straw', ghost: true });
  // Where somebody sat: a stool, a tin of worms, a lantern, the rod in its fork.
  b.at([-13.3, y, 0.86], 0.3, () => { b.at([0, 0.36, 0], 0, () => b.lathe([[0.2, 0], [0.2, 0.05], [0, 0.055]], 14, { ...WOOD, color: 0xb8442e, ghost: true })); for (let k = 0; k < 3; k++) { const a = k * 2.09; b.tube([[Math.sin(a) * 0.1, 0.36, Math.cos(a) * 0.1], [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2]], 0.022, 5, { ...WOOD, ghost: true }); } });
  b.tube(curve([[-13.0, y + 0.42, 0.8], [-12.3, y + 0.75, 0.66], [-11.2, y + 1.35, 0.3], [ROD[0], ROD[1], ROD[2]]], 20), (t) => 0.034 * (1 - 0.72 * t), 6, { color: 0xb98a4a, kind: 'wood', wear: 0.1, ghost: true }); timber(b, [-12.5, y - 0.1, 0.7], [-12.5, y + 0.66, 0.7], 0.05, 0.05, { ...GREY, ghost: true });
  timber(b, [-12.75, y + 0.3, 1.14], [-12.75, y + 1.9, 1.14], 0.09, 0.09, GREY); b.tube([[-12.75, y + 1.86, 1.14], [-12.3, y + 1.9, 1.0]], 0.025, 5, IRON); b.at([-12.3, y + 1.9, 1.0], 0, () => lantern(b, 0.08, 1.15, 0.5, 4));
  // What it lies on today, and one ladder nobody comes up by.
  for (const s of [-0.24, 0.24]) b.tube([[-12.05, -0.4, -0.4 + s], [-12.32, y + 0.7, -0.4 + s]], 0.04, 6, { ...GREY, ghost: true }); for (let k = 0; k < 17; k++) if (k !== 6 && k !== 11) b.tube([[-12.07 - k * 0.0157, 0.2 + k * 0.36, -0.66], [-12.07 - k * 0.0157, 0.2 + k * 0.36, -0.14]], 0.022, 5, { ...GREY, ghost: true });
  for (const [x, z, s] of [[-11, 1.4, 0.5], [-10.9, -1.2, 0.35], [-14.4, 2.4, 0.6], [-19, -2.6, 0.5], [HOOK[0] + 0.6, HOOK[2] - 0.5, 0.3]] as const) b.at([x, 0.05, z], x, () => stone(b, s, s * 0.6, s * 0.8, { color: b.pick([0xe0cfae, 0xc48a63, 0xd6a878]), kind: 'rock', ghost: true }, { bites: 6, cell: 0.06 }));
}
/** The poles of the shoal. The bed dips where x > 0: no stones at those feet. */
export function poles(b: Builder): void { for (const [x, z, y] of SHOAL) { b.tube([[x + b.between(-0.25, 0.25), -2.4, z + b.between(-0.25, 0.25)], [x, y, z]], (t) => 0.05 - 0.018 * t, 6, { color: 0x6b5a48, kind: 'metal', wear: 0.2 }); if (x < 0) b.at([x, 0, z], x, () => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + x; b.at([Math.sin(a) * 0.2, 0.0, Math.cos(a) * 0.2], a, () => b.stamp(`shoal foot ${k}`, (s) => stone(s, 0.3, 0.24, 0.24, { color: [0xd6a878, 0xb97a52, 0xe0cfae][k], kind: 'rock', ghost: true }, { bites: 5, cell: 0.05 }))); } }); } }
const SCALES = [[0xe0763a, 0xf0d9a8, 0xc04a2c], [0x3f8fb0, 0xe8e0c4, 0x2c5f8f], [0xd84f86, 0xf4d6b0, 0x8f3f6a]] as const;
/** Cut out of cans, 1.5 m long, its nose along +x. It turns about its pole, at the origin. */
export const tin = (kind: number) => (b: Builder): void => {
  const [back, belly, fin] = SCALES[kind], tall = [0.3, 0.36, 0.25][kind];
  b.clay(ellipsoid(0.62, tall, 0.085).at(0.1, 0.12, 0), (x, y) => ({ color: x > 0.46 ? fin : Math.sin(x * 21 + (kind === 1 ? y * 14 : 0)) > 0.35 ? belly : y < 0.02 ? belly : back, kind: 'metal', wear: 0.18, ghost: true }), { cell: 0.034, error: 0.004 });
  const plate = (points: P2[], color: number): void => b.slab(points, 0.022, { color, kind: 'metal', wear: 0.2, bevel: 0.006, ghost: true });
  b.at([0, 0.12, -0.011], 0, () => { plate([[-0.46, 0], [-0.62, 0.05], [-0.92, 0.34], [-0.84, 0.03], [-0.9, -0.3], [-0.62, -0.06]], fin); plate([[-0.22, tall * 0.84], [-0.3, tall * 1.45], [0.02, tall * 1.55], [0.3, tall * 1.2], [0.36, tall * 0.8]], fin); plate([[-0.12, -tall * 0.9], [-0.3, -tall * 1.4], [0.08, -tall * 1.2], [0.14, -tall * 0.9]], fin); });
  for (const s of [-1, 1]) { b.at([0.5, 0.18, s * 0.062], 0, () => { b.lathe([[0, 0.035], [0.05, 0.028], [0.066, 0]], 12, { color: HUE.ivory, kind: 'plain', ghost: true }); b.at([0.01, 0.03, 0], 0, () => b.lathe([[0, 0.016], [0.03, 0.01], [0.034, 0]], 10, { color: 0x201815, kind: 'plain', ghost: true })); }, s * Math.PI / 2); b.at([0.12, 0.1, s * 0.085], s * -0.5, () => plate([[0.08, 0.05], [-0.2, 0.0], [-0.16, -0.14], [0.06, -0.05]], fin)); }
  b.at([0, -0.2, 0], 0, () => b.lathe([[0.045, -0.06], [0.05, 0.06], [0.03, 0.08]], 8, IRON));
};
/** The float of the line, red and white. */
export function float(b: Builder): void { b.lathe([[0, -0.13], [0.07, -0.08], [0.1, 0], [0.08, 0.07], [0.02, 0.11], [0.016, 0.26], [0, 0.27]], 14, { color: 0xc0392b, kind: 'plain', wear: 0.2, ghost: true }); b.lathe([[0.101, -0.005], [0.103, 0.01], [0.088, 0.062], [0.082, 0.07]], 14, { color: HUE.ivory, kind: 'plain', wear: 0.2, ghost: true }); }

// ---- In the tunnel
/** Modelled by whoever painted the vault: green by day, and it shines. Its nose along +x, hung by a wire. */
export function glowfish(b: Builder): void {
  const look: Look = { color: 0x6fe3a4, kind: 'lamp', glow: 0.12, ghost: true };
  b.clay(fuse(0.03, ellipsoid(0.2, 0.115, 0.06), capsule([-0.17, 0, 0], [-0.31, 0.1, 0], 0.026), capsule([-0.17, 0, 0], [-0.31, -0.09, 0], 0.026), capsule([-0.02, 0.09, 0], [-0.1, 0.17, 0], 0.02)), look, { cell: 0.022, error: 0.003 });
  for (const s of [-1, 1]) b.at([0.12, 0.025, s * 0.045], 0, () => b.lathe([[0, 0.02], [0.022, 0.012], [0.024, 0]], 9, { color: 0x1a2320, kind: 'plain', ghost: true }), s * Math.PI / 2);
  b.tube([[0, 0.1, 0], [0.01, 0.34, 0]], 0.006, 4, IRON);
}

const near = (draw: Source['draw'], far = false) => () => Promise.resolve<Source>(far ? { draw, near: true, far: true } : { draw, near: true });
export const FINDS: Record<string, () => Promise<Source>> = {
  'salt-shop': near(shop, true), 'salt-nails': near(nails), 'salt-till': near(till), 'salt-lid': near(lid), 'find-valve': near(valve),
  'canyon-jetty': near(jetty, true), 'canyon-poles': near(poles, true), ...Object.fromEntries([0, 1, 2].map((k) => [`canyon-fish${k}`, near(tin(k))])), 'canyon-float': near(float), 'find-ladle': near(trophyLadle),
  'find-fish': near(glowfish),
};
