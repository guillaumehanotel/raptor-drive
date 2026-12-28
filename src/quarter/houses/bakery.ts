import * as THREE from 'three';
import { buttress, chimney, coping, vigas, voussoirs } from '../../architecture/clay/masonry';
import { archway, box, capsule, carve, cylinder, ellipsoid, fuse, lathe, less, outline, prism, rect, round, wider, type Flat } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { awning, basket, boards, bracket, climber, crate, foliage, HUE, jug, lantern, main, plaque, pot, sack, sash, sheaf, shelf, shutters, sill, timber, towel, valve } from '../fittings';
import type { House } from '../house';
import { walls } from '../parts-b';

const WALL: Look = { color: HUE.olive, wear: 0.12 }, FOOT: Look = { color: HUE.foot, wear: 0.16 }, IN: Look = { color: 0xb98a5c, wear: 0.2 };
/** Raised on the sign: a loaf, its flat foot, its fat back and its three cuts. */
const CROWN = outline(curve([[-0.56, -0.15, 0], [-0.6, -0.03, 0], [-0.5, 0.13, 0], [-0.25, 0.25, 0], [0.05, 0.28, 0], [0.32, 0.23, 0], [0.54, 0.09, 0], [0.6, -0.05, 0], [0.53, -0.16, 0], [0, -0.2, 0], [-0.56, -0.15, 0]], 26).slice(0, -1).map(([x, y]) => [x, y]));
const LOAF: Flat[] = [{ box: CROWN.box, d: (x, y) => { let cut = 1; for (const c of [-0.26, 0.02, 0.3]) { const u = x - c - (y - 0.05) * 0.75, v = (y - 0.05) / 0.13; cut = Math.min(cut, Math.abs(u) - 0.045 * Math.sqrt(Math.max(0, 1 - v * v))); } return Math.max(CROWN.d(x, y), Math.abs(y - 0.05) < 0.13 ? -cut : -1); } }];

/**
 * Armand, a mushroom, bakes what the trees drop. The counter is hollowed where the coins are put down; the hatch at the
 * foot of the wall takes leaves in exchange for bread. The oven keeps the whole street warm on the wall side.
 */
export const house: House = {
  name: 'Boulangerie', w: 9.2, deep: 7,
  draw(b: Builder): void { b.at([0, 0, 0], 0, () => shopAndHome(b), 0, 0, SIZE); },
  folk: [{ who: 'mushroom', at: [-1.3, 0.53, -0.26], face: -0.25, act: 'offer', holds: 'loaf', size: 1.24 }],
};
/** Drawn larger than its people: brought down to them. */
const SIZE = 0.84;
const SHOP = archway(3, 1.85, 0, 0, 0.95);
/** Eleven years of smoke: nearly black under the ceiling and over the oven, redder where the fire looks. */
const soot = (x: number, y: number, z: number): Look => {
  const fire = Math.hypot(x + 2.0, y - 1.5, z + 1.8), high = Math.min(1, Math.max(0, (y - 1.9) / 1.5));
  return { color: new THREE.Color(0x5e3a26).lerp(new THREE.Color(0x2c1b15), high).lerp(new THREE.Color(0x74402a), 0.7 * Math.max(0, 1 - fire / 1.6)).getHex(), wear: 0.12 };
};
const GOLD = new THREE.Color(0xe09a40), BURNT = new THREE.Color(0x9a5524);
const crust = (up: number): number => GOLD.clone().lerp(BURNT, Math.min(1, Math.max(0, up))).getHex();
/** Loaves as big as a hat, golden, their cuts opened by the fire. */
function round1(b: Builder, scale = 1): void {
  b.at([0, 0, 0], 0, () => b.stamp('bakery round', (s) => {
    const near = (x: number, z: number) => Math.min(Math.abs(x - 0.05 - z * 0.25), Math.abs(x + 0.07 - z * 0.25), Math.abs(z + 0.02 + x * 0.25));
    s.clay(carve(0.012, ellipsoid(0.22, 0.145, 0.21).at(0, 0.11, 0).uneven(0.009, 0.1, 4), ...[-0.07, 0.05].map((x) => box(0.028, 0.06, 0.34, 0.01).at(x, 0.215, 0, 0.245)), box(0.34, 0.06, 0.028, 0.01).at(0, 0.215, -0.02, 0.245)), (x, y, z) => ({ color: y > 0.17 && near(x, z) < 0.026 ? 0xf3dcae : crust(1.1 - y * 6), kind: 'plain', ghost: true }), { cell: 0.022, error: 0.003, care: 0.4, floor: 0 });
  }), 0, 0, scale);
}
function long1(b: Builder, scale = 1): void {
  b.at([0, 0, 0], 0, () => b.stamp('bakery long', (s) => {
    const cuts = [-0.21, -0.07, 0.07, 0.21], lie = (x: number, z: number) => Math.min(...cuts.map((c) => Math.abs(x - c - z * 0.8)));
    s.clay(carve(0.012, fuse(0.05, capsule([-0.24, 0.085, 0], [0.24, 0.085, 0], 0.09, 0.09), ellipsoid(0.3, 0.1, 0.115).at(0, 0.088, 0)).uneven(0.007, 0.1, 7), ...cuts.map((x) => box(0.032, 0.06, 0.16, 0.01).at(x, 0.155, 0, 0.67))), (x, y, z) => ({ color: y > 0.125 && lie(x, z) < 0.034 && Math.abs(z) < 0.08 ? 0xf6e2b6 : crust(1.0 - y * 7.5), kind: 'plain', ghost: true }), { cell: 0.02, error: 0.003, care: 0.4, floor: 0 });
  }), 0, 0, scale);
}
/** A crown, for those who have a horn. */
function ring1(b: Builder, scale = 1): void {
  b.at([0, 0, 0], 0, () => b.stamp('bakery ring', (s) => s.clay(fuse(0.03, ...Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2; return ellipsoid(0.085, 0.07, 0.072).at(Math.cos(a) * 0.16, 0.065, Math.sin(a) * 0.16, -a); })), (_, y) => ({ color: crust(1.0 - y * 9), kind: 'plain', ghost: true }), { cell: 0.02, error: 0.003, care: 0.4, floor: 0 })), 0, 0, scale);
}
/** One tongue of the fire: it swells, turns on itself and ends in a point. */
function tongue(b: Builder, x: number, z: number, h: number, w: number, color: number, glow = 0.9): void {
  const lean = b.between(-0.1, 0.1), turn = b.random() * 6;
  b.tube(Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [x + lean * t + 0.09 * h * Math.sin(t * 5 + turn) * (0.2 + t), h * t, z + 0.03 * Math.sin(t * 4 + turn)] as P3; }), (t) => w * Math.sin(Math.PI * Math.min(1, 0.24 + 0.76 * t)) ** 0.85 + 0.001, 9, { color, kind: 'lamp', glow, ghost: true }, false);
}
/** Logs, embers, and three depths of flame: the only orange of the street by day. */
function blaze(b: Builder, wide: number, tall: number): void {
  const row = (list: readonly number[], z: number, span: number, w: number, color: number, glow: number) => list.forEach((h, k) => tongue(b, ((k + 0.5) / list.length - 0.5) * wide * span + b.between(-0.03, 0.03), z + b.between(-0.03, 0.03), tall * h, wide * w, color, glow));
  row([0.42, 0.78, 0.6, 1, 0.66, 0.86, 0.38], -0.2, 1, 0.13, 0xb81e00, 0.17);
  row([0.36, 0.62, 0.8, 0.5, 0.66, 0.3], -0.06, 0.86, 0.1, 0xff4a08, 0.33);
  row([0.26, 0.5, 0.34, 0.44], 0.06, 0.6, 0.08, 0xff7a18, 0.6);
  row([0.2, 0.34, 0.24], 0.13, 0.42, 0.055, 0xffc02a, 1);
  for (const [x, z, a] of [[-0.2, 0.12, 0.35], [0.22, 0.14, -0.3], [0.02, 0.2, 0.05]] as const) b.at([x * wide, 0.05, z], a, () => b.clay(capsule([-0.27 * wide, 0, 0], [0.27 * wide, 0, 0], 0.055, 0.045).uneven(0.012, 0.08, 3), (px) => ({ color: Math.abs(px) > 0.2 * wide ? 0x6b4a38 : 0x2a1812, kind: 'wood', ghost: true }), { cell: 0.03, error: 0.005 }));
  for (let k = 0; k < 16; k++) b.at([b.between(-0.5, 0.5) * wide, 0.015, b.between(0.05, 0.3)], b.random() * 6, () => b.lathe([[0, 0], [0.035, 0.004], [0.03, 0.03], [0, 0.036]], 6, k % 3 ? { color: 0xff5010, kind: 'lamp', glow: 0.35, ghost: true } : { color: 0x3a2018, kind: 'rock', ghost: true }), 0, 0, b.between(0.7, 1.4));
}
function shopAndHome(b: Builder): void {
    const passage = archway(2.3, 2.75);
    walls(b, {
      look: WALL, foot: { h: 0.62, look: FOOT, out: 0.05 }, reveal: IN, soft: 0.06, chips: 9, cell: 0.075,
      bodies: [
        { w: 6.5, h: 4.3, d: 7, at: [-2.2, 0, -3.5], parapet: [0.5, 0.42], worn: 2, batter: 0.16, round: 0.24 },
        { w: 4.9, h: 3.75, d: 6.2, at: [3.05, 0, -3.35], parapet: [0.55, 0.4], worn: 1, batter: 0.14, round: 0.22 },
        { w: 5, h: 6.9, d: 4.4, at: [-2.4, 0, -4.7], parapet: [0.45, 0.4], worn: 1, batter: 0.2, round: 0.28 },
      ],
      holes: [
        { flat: SHOP, at: [-2.55, 0.98, 0], deep: 0.62, flare: 0.05 },
        { flat: passage, at: [2.9, 0.02, 0], deep: 1.5, flare: 0.04 },
        { flat: rect(0.5, 0.42, 0, 0.21, 0.05), at: [-4.85, 0.14, 0], deep: 0.32, flare: 0.2, frame: [0.09, 0.05] },
        { flat: rect(0.6, 0.85, 0, 0.42, 0.05), at: [-3.6, 5.05, -2.5], deep: 0.32 },
        { flat: round(0.36, 0, 0.36), at: [-1.5, 5.15, -2.5], deep: 0.3, frame: [0.1, 0.05] },
        { flat: archway(0.8, 1.25), at: [4.75, 1.2, 0], deep: 0.32 },
      ],
      cut: [box(4.6, 3.3, 2.9, 0.16).at(-2.5, 0.2, -2.0)],
      more: [buttress(0.75, 2.7, 0.62).at(1.05, 0, -0.06), box(3.8, 0.58, 0.42, 0.09).at(-2.55, 0.46, 0.12)],
      scars: [{ at: [-5.25, 3.4, 0], size: 1.1, tall: 0.6 }, { at: [-1.4, 0.5, 0.3], size: 1.15, tall: 0.62 }, { at: [0.55, 3.75, 0], size: 0.85, tall: 0.55 }, { at: [5.3, 0.9, 0], size: 0.8, tall: 1.1 }],
    }, [{ in: box(4.72, 3.42, 2.86, 0.16).at(-2.5, 0.14, -2.04), look: soot }]);
    b.at([-2.55, 4.08, 0], 0, () => b.at([0, 0.18, -0.2], 0, () => coping(b, 6.4, 0.52, 0.13, { color: 0xc4a368, kind: 'plaster', wear: 0.2 }, 1.4)));

    // --- The shop: a dark room, a fire in it, and bread wherever the light falls.
    b.at([-2.55, 0, 0], 0, () => {
      // The arch, of one bent beam on two posts.
      b.clay(prism(less(wider(SHOP, 0.19), wider(SHOP, -0.03)), -0.14, 0.13, 0.03).at(0, 0.98, 0).uneven(0.01, 0.3, 6, 2), { color: 0x6b4229, kind: 'wood', wear: 0.1, ghost: true }, { cell: 0.05, error: 0.005, floor: 1.1 });
      // The ledge, worn in its middle by the hands and the coins.
      b.clay(carve(0.06, box(3.95, 0.14, 0.9, 0.05).at(0, 1.01, 0.02), ellipsoid(0.42, 0.06, 0.24).at(0.2, 1.11, 0.3)).uneven(0.012, 0.3, 3), (x, y, z) => ({ color: Math.hypot(x - 0.2, z - 0.3) < 0.34 && y > 1.06 ? 0xd98a68 : 0xb9593c, kind: 'terracotta', wear: 0.08 }), { cell: 0.045, error: 0.005 });
      // The oven, turned a little toward the bridge: from there it burns beside the cap of whoever serves.
      b.at([0.74, 0, -2.5], -0.34, () => {
        const mouth = archway(1.3, 0.98, 0, 0, 0.62), low = archway(1.05, 0.44, 0, 0, 0.3);
        b.clay(carve(0.04, fuse(0.3, ellipsoid(1.42, 1.4, 1.0).at(0, 1.2, -0.1), box(2.3, 1.3, 1.1, 0.2).at(0, 0.3, 0.2)), prism(mouth, -0.75, 2).at(0, 1.22, 0), prism(low, -0.5, 2).at(0, 0.52, 0)).uneven(0.014, 0.3, 8), (x, y, z) => { const inside = Math.abs(x) < 0.68 && y > 0.5 && y < 2.22 && z < 0.66; return { color: inside ? (z < 0.05 ? 0x2a150e : 0x55281a) : new THREE.Color(0xa06a44).lerp(new THREE.Color(0x3a231a), Math.max(0, Math.min(1, (y - 1.9) / 0.6))).getHex(), kind: inside ? 'brick' : 'plaster', wear: 0.25, ghost: true }; }, { cell: 0.06, floor: 0 });
        b.at([0, 1.22, 0.84], 0, () => voussoirs(b, 1.3, 0.3, { rise: 0.66, tall: 0.22, deep: 0.2, out: 0.03, count: 11, look: { color: 0x9c4a30, kind: 'brick', ghost: true } }));
        b.at([0, 1.2, 0.86], 0, () => b.clay(box(1.7, 0.1, 0.34, 0.03).uneven(0.008, 0.2, 2), { color: 0x8a5a44, kind: 'stone', wear: 0.2, ghost: true }, { cell: 0.05 }));
        b.at([0, 1.23, 0.22], 0, () => blaze(b, 1.2, 0.98));
        b.at([0, 0.54, 0.1], 0, () => { for (let k = 0; k < 6; k++) tongue(b, (k / 5 - 0.5) * 0.8, -0.25, b.between(0.16, 0.3), 0.09, 0xe84a10, 0.4); for (const x of [-0.3, 0.02, 0.33]) b.at([x, 0, 0.3], 1.4 + x, () => round1(b, 0.72)); });
        b.lamp([0, 1.62, 0.75], 3.2, 2.4);
      });
      // Posts and beams against the back, and what the night has baked.
      for (const x of [-2.1, -0.72, 1.9]) timber(b, [x, 0.2, -3.36], [x + 0.03, 3.45, -3.36], 0.17, 0.12, { color: 0x3a2418, kind: 'wood', ghost: true });
      timber(b, [-2.2, 2.98, -3.33], [2.3, 2.95, -3.33], 0.12, 0.16, { color: 0x3a2418, kind: 'wood', ghost: true });
      for (const x of [-1.3, 0.1, 1.5]) timber(b, [x, 3.36, -3.4], [x, 3.36, -0.6], 0.14, 0.16, { color: 0x3a2418, kind: 'wood', ghost: true });
      for (const [y, list] of [[1.42, [1, 0, 2]], [1.98, [0, 1, 0]]] as const) b.at([-1.5, y, -3.38], 0, () => { shelf(b, 1.3, 0.42); list.forEach((kind, k) => b.at([(k - 1) * 0.4, 0, 0.22], kind === 1 ? Math.PI / 2 + 0.2 : k * 2, () => (kind === 2 ? b.at([0, 0.2, -0.1], 0, () => ring1(b), 1.2) : kind ? long1(b, 0.8) : round1(b, 0.92)))); });
      for (const y of [1.5, 2.08]) for (const s of [-1, 1]) b.at([s * 2.24 + 0.05, y, -1.75], -s * Math.PI / 2, () => { shelf(b, 1.7, 0.4); for (let k = 0; k < 4; k++) b.at([-0.6 + k * 0.4, 0, 0.21], k * 2.1, () => round1(b, 0.88)); });
      // The peel, never far from the hand.
      b.at([-0.5, 0.2, -2.3], 0, () => { b.tube([[0, 0, 0], [0.02, 1.7, -0.16]], 0.024, 7, { color: 0xa5733f, kind: 'wood', ghost: true }); b.at([0.02, 1.62, -0.16], 0, () => b.slab([[-0.05, 0], [0.05, 0], [0.19, 0.16], [0.2, 0.5], [0.12, 0.6], [-0.12, 0.6], [-0.2, 0.5], [-0.19, 0.16]], 0.025, { color: 0xb98348, kind: 'wood', bevel: 0.008, ghost: true }), -0.1); });
      // On the ledge: what one takes away.
      b.at([1.7, 1.13, 0.2], 2.6, () => { jug(b, 0.4); b.at([0, 0.2, 0], 0, () => sheaf(b, 18, 0.66)); });
      b.at([-0.62, 1.12, 0.14], 0.06, () => {
        b.clay(box(1.02, 0.05, 0.5, 0.02).uneven(0.006, 0.2, 5), { color: 0xc99b63, kind: 'wood', wear: 0.05, ghost: true }, { cell: 0.035 });
        b.at([-0.3, 0.05, -0.06], 0.4, () => round1(b, 1.08)); b.at([0.17, 0.05, -0.1], 0.12, () => long1(b, 1.02)); b.at([0.2, 0.05, 0.13], -0.2, () => long1(b, 0.8));
      });
      b.at([-1.72, 1.12, 0.2], 0.3, () => basket(b, 0.23, 0.13, () => { for (let k = 0; k < 5; k++) b.at([b.between(-0.04, 0.04), 0.04 + k * 0.035, (k - 2) * 0.08], b.between(-0.35, 0.35), () => long1(b, 0.92), 0, b.between(-0.1, 0.24)); }));
      b.at([0.12, 1.12, 0.45], 0.05, () => towel(b, 0.4, 0.55));
      // Bread under the cloth, outside.
      b.at([-2.5, 1.62, 0.02], 0, () => { shelf(b, 0.86, 0.44); for (const [x, z] of [[-0.22, 0.22], [0.2, 0.23]]) b.at([x, 0, z], x * 9, () => round1(b, 1.05)); b.at([0.0, 0.23, 0.2], 0.3, () => long1(b)); });
      b.at([0, 3.32, 0.02], 0, () => awning(b, 4.5, { out: 1.45, drop: 0.62, arms: 2 }));
      b.at([1.0, 2.86, 0.1], 0, () => lantern(b, 0.05, 0.8, 0.55, 3.6));
    });
    b.at([0.55, 4.0, 0.02], 0, () => bracket(b, 1.55, () => { plaque(b, 1.25, 0.8, 0x4a2c1c, LOAF); for (const z of [-0.42, 0.42]) b.tube([[0, 0.12, z], [0, -0.14, z]], 0.018, 6, { color: HUE.iron, kind: 'metal', ghost: true }); }));

    // --- The way through, where the leaves wait.
    b.at([2.9, 0, 0], 0, () => {
      voussoirs(b, 2.3, 1.62, { tall: 0.28, deep: 0.3, out: 0.05, count: 13, look: { color: 0xd4b377, kind: 'stone' } });
      b.at([0, 0.02, -1.48], 0, () => boards(b, 2.2, 2.65, { color: 0x6b4229, kind: 'wood', wear: 0.2 }, { arch: 1.1 }));
      b.at([1.38, 2.95, 0.03], 0, () => { timber(b, [0, 0, 0], [0, 0.02, 0.44], 0.06, 0.07, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.4], 0, () => lantern(b, 0.16, 1.05, 1, 6)); });
      b.at([-0.55, 0, -0.75], 0.2, () => crate(b, 0.7, 0.5, 0.34, () => foliage(b, [{ at: [-0.12, 0.08, 0], r: 0.24 }, { at: [0.16, 0.07, 0.03], r: 0.22 }], { low: 0x8a6a2e, high: 0xc98a3a, leaf: 0.13, thick: 1.6 })));
      b.at([0.35, 0, -0.95], -0.3, () => sack(b, 0.6)); b.at([0.78, 0, -0.7], 0.5, () => sack(b, 0.46, 0xb99a6c, 0xd9a950));
    });
    b.at([4.75, 1.2, -0.3], 0, () => sash(b, 0.8, 1.2, { frame: HUE.door, lit: 0.6 })); b.at([4.75, 1.18, 0], 0, () => { sill(b, 0.85); b.at([0.05, 0, 0.14], 0, () => pot(b, 0.13, 0.2, HUE.tile, 'flower')); });
    // The leaf hatch, and the baskets in line before it: people leave theirs and come back at noon.
    b.at([-4.85, 0.16, -0.28], 0, () => boards(b, 0.48, 0.4, { color: HUE.door, kind: 'wood', wear: 0.3 }, { bars: false }));
    [[-5.1, 0.62, 0.23], [-4.45, 0.75, 0.26], [-4.72, 1.28, 0.2]].forEach(([x, z, r], k) => b.at([x, 0, z], k, () => basket(b, r, r * 1.05, () => foliage(b, [{ at: [0, 0.05, 0], r: r * 0.75 }], { low: 0x8a5a26, high: k === 1 ? 0x9a8a3a : 0xcf9440, leaf: 0.12, thick: 1.7 }))));

    // --- Upstairs, in retreat: a terrace where the dough used to rise.
    b.at([-3.6, 5.05, -2.8], 0, () => sash(b, 0.6, 0.84, { frame: HUE.door, lit: 0.5 })); b.at([-3.6, 5.03, -2.5], 0, () => { sill(b, 0.65); shutters(b, 0.66, 0.86, HUE.door, [0.12, 0.35]); });
    b.at([-1.5, 5.15, -2.78], 0, () => sash(b, 0.72, 0.72, { round: 1, lit: 0.5 }));
    b.at([-2.4, 6.2, -2.48], 0, () => vigas(b, 4.4, 6, 0.36, 0.08));
    b.at([-0.55, 4.0, -2.3], 0, () => { for (const [x, z, k] of [[0, 0, 'agave'], [0.5, 0.3, 'herb']] as const) b.at([x, 0, z], 0, () => pot(b, 0.2, 0.34, HUE.tile, k)); });
    // The chimney of the oven, wider than the door: one sees it from the end of the street.
    b.at([1.25, 3.6, -3.6], 0, () => {
      b.clay(carve(0.03, lathe({ box: [-1.1, -0.4, 1.1, 4.6], d: (x, y) => { const t = Math.max(0, Math.min(1, y / 4.4)); return Math.max(x - (1.02 - 0.58 * t ** 0.8), -0.4 - y, y - 4.4) * 0.9; } }).uneven(0.03, 0.7, 5), cylinder(0.3, 2).at(0, 3.6, 0)), (_, y) => ({ color: y > 3.75 ? 0x8a5f45 : HUE.olive, wear: 0.15 }), { cell: 0.085, zones: [{ in: box(3, 0.5, 3).at(0, 3.45, 0), look: { color: HUE.foot, wear: 0.1 } }] });
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.6; b.at([Math.sin(a) * 0.33, 4.4, Math.cos(a) * 0.33], 0, () => b.box(0.13, 0.32, 0.13, { color: HUE.foot, kind: 'terracotta', bevel: 0.02, soft: true, ghost: true })); }
      b.at([0, 4.7, 0], 0, () => b.lathe([[0.58, 0], [0.6, 0.05], [0.3, 0.28], [0, 0.36]], 16, { color: HUE.foot, kind: 'terracotta', wear: 0.15, ghost: true }));
    });
    b.at([4.4, 3.4, -4.6], 0, () => chimney(b, 1.1, 0.55, { color: HUE.olive }));

    // --- The water: down from the leaf on the roof, along the front, away to the next house.
    main(b, [[2.9, 5.6, -1.7], [2.9, 4.1, -1.7], [1.5, 4.1, -1.7], [1.5, 3.36, -1.7], [1.5, 3.36, 0.42], [5.75, 3.36, 0.42]], 0.2, { every: 1.9 });
    b.at([2.9, 5.55, -1.7], 0, () => b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.12 + v * 1.25, lobe = 1 + 0.08 * Math.cos(a * 5); return [Math.cos(a) * r * lobe, 0.1 + 0.62 * v ** 1.6, -Math.sin(a) * r * lobe]; }, 30, 7, 0.03, { color: HUE.copper, kind: 'copper', wear: 0.25, ghost: true }, { color: HUE.oxide, kind: 'copper' }));
    b.at([2.45, 3.36, 0.62], 0, () => valve(b, 0.36, 0.28));
    for (const x of [2.1, 5.2]) timber(b, [x, 3.08, -0.1], [x, 3.08, 0.66], 0.11, 0.14, { color: HUE.dark, kind: 'wood' });
    // It drips on its joint: that is where the climber has started.
    climber(b, [[1.35, 0.1, 0.75], [1.3, 1.5, 0.45], [1.45, 2.7, 0.3], [1.9, 3.75, 0.25], [3.1, 4.05, 0.2], [4.3, 3.95, 0.2]], { r: 0.34, hang: 0.95, flower: 0.5 });
    b.at([1.75, 0, 0.85], 0, () => pot(b, 0.27, 0.42, HUE.tile, 'agave')); b.at([4.9, 0, 0.5], 0, () => pot(b, 0.24, 0.4, 0x9c5a3a, 'herb'));
    b.at([4.25, 0, 0.42], 0.1, () => crate(b, 0.64, 0.42, 0.28));
}
