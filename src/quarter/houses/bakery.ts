import { adobe, buttress, chimney, coping, vigas, voussoirs } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, lathe, prism, rect, round, type Flat } from '../../architecture/clay/sdf';
import { type Builder, type Look } from '../../architecture/mesh';
import { awning, baguette, basket, boards, bracket, climber, crate, foliage, HUE, jug, lantern, main, plaque, pot, roundLoaf, sack, sash, sheaf, shelf, shutters, sill, timber, towel, valve } from '../fittings';
import type { House } from '../house';

const WALL: Look = { color: HUE.olive, wear: 0.12 }, FOOT: Look = { color: HUE.foot, wear: 0.16 }, IN: Look = { color: 0xb98a5c, wear: 0.2 };
/** Raised on the sign: a loaf and its three cuts. */
const LOAF: Flat[] = [{ box: [-0.5, -0.24, 0.5, 0.24], d: (x, y) => { const a = Math.max(Math.abs(x) - 0.3, 0), body = Math.hypot(a, Math.max(-0.12 - y, y - 0.02, 0)) - 0.17; let cut = 1; for (const c of [-0.2, 0, 0.2]) { const u = x - c - (y - 0.06) * 0.6, v = y - 0.06; cut = Math.min(cut, Math.max(Math.abs(u) - 0.024, Math.abs(v) - 0.085)); } return Math.max(body, -cut); } }];

/**
 * Armand, a mushroom, bakes what the trees drop. The counter is hollowed where the coins are put down; the hatch at the
 * foot of the wall takes leaves in exchange for bread. The oven keeps the whole street warm on the wall side.
 */
export const house: House = {
  name: 'Boulangerie', w: 9.2, deep: 7,
  draw(b: Builder): void { b.at([0, 0, 0], 0, () => shopAndHome(b), 0, 0, SIZE); },
  folk: [{ who: 'mushroom', at: [-1.95, 0.62, -0.42], face: 0.15, act: 'serve', holds: 'loaf' }],
};
/** Drawn larger than its people: brought down to them. */
const SIZE = 0.84;
function shopAndHome(b: Builder): void {
    const shop = archway(3, 1.85, 0, 0, 0.95), passage = archway(2.3, 2.75);
    adobe(b, {
      look: WALL, foot: { h: 0.62, look: FOOT, out: 0.05 }, reveal: IN, soft: 0.06, chips: 9, cell: 0.075,
      bodies: [
        { w: 6.5, h: 4.3, d: 7, at: [-2.2, 0, -3.5], parapet: [0.5, 0.42], worn: 2, batter: 0.16, round: 0.24 },
        { w: 4.9, h: 3.75, d: 6.2, at: [3.05, 0, -3.35], parapet: [0.55, 0.4], worn: 1, batter: 0.14, round: 0.22 },
        { w: 5, h: 6.9, d: 4.4, at: [-2.4, 0, -4.7], parapet: [0.45, 0.4], worn: 1, batter: 0.2, round: 0.28 },
      ],
      holes: [
        { flat: shop, at: [-2.55, 0.98, 0], deep: 0.62, flare: 0.05 },
        { flat: passage, at: [2.9, 0.02, 0], deep: 1.5, flare: 0.04 },
        { flat: rect(0.5, 0.42, 0, 0.21, 0.05), at: [-4.85, 0.14, 0], deep: 0.32, flare: 0.2, frame: [0.09, 0.05] },
        { flat: rect(0.6, 0.85, 0, 0.42, 0.05), at: [-3.6, 5.05, -2.5], deep: 0.32 },
        { flat: round(0.36, 0, 0.36), at: [-1.5, 5.15, -2.5], deep: 0.3, frame: [0.1, 0.05] },
        { flat: archway(0.8, 1.25), at: [4.75, 1.2, 0], deep: 0.32 },
      ],
      cut: [box(4.6, 2.75, 2.9, 0.16).at(-2.5, 1.42, -2.0)],
      more: [buttress(0.75, 2.7, 0.62).at(1.05, 0, -0.06), box(3.9, 1.02, 0.42, 0.09).at(-2.55, 0.46, 0.12)],
      scars: [{ at: [-5.25, 3.4, 0], size: 1.1, tall: 0.6 }, { at: [-1.4, 0.5, 0.3], size: 1.15, tall: 0.62 }, { at: [0.55, 3.75, 0], size: 0.85, tall: 0.55 }, { at: [5.3, 0.9, 0], size: 0.8, tall: 1.1 }],
    });
    b.at([-2.55, 4.08, 0], 0, () => b.at([0, 0.18, -0.2], 0, () => coping(b, 6.4, 0.52, 0.13, { color: 0xc4a368, kind: 'plaster', wear: 0.2 }, 1.4)));

    // --- The shop: an oven in the back wall, light on everything that is round.
    b.at([-2.55, 0, 0], 0, () => {
      timber(b, [-1.64, 1.05, 0.02], [-1.64, 1.98, 0.02], 0.22, 0.26);
      timber(b, [1.64, 1.05, 0.02], [1.64, 1.98, 0.02], 0.22, 0.26);
      b.tube(Array.from({ length: 17 }, (_, k) => { const a = Math.PI - (k / 16) * Math.PI; return [Math.cos(a) * 1.62, 1.9 + Math.sin(a) * 0.98, 0.03]; }), 0.13, 10, { color: HUE.wood, kind: 'wood', wear: 0.1, ghost: true });
      // The ledge, worn in its middle by the hands and the coins.
      b.clay(carve(0.06, box(3.95, 0.13, 0.86, 0.045).at(0, 1.02, 0.0), ellipsoid(0.42, 0.06, 0.24).at(0.62, 1.1, 0.24)).uneven(0.008, 0.3, 3), (x, _, z) => ({ color: Math.hypot(x - 0.62, z - 0.24) < 0.34 ? 0xd98a68 : 0xb9593c, kind: 'terracotta', wear: 0.08 }), { cell: 0.045, error: 0.005 });
      b.at([0.9, 0, -2.6], 0, () => {
        const mouth = archway(1.15, 0.78, 0, 0, 0.52), low = archway(0.95, 0.42, 0, 0, 0.3);
        b.clay(carve(0.04, fuse(0.3, ellipsoid(1.35, 1.25, 1.0).at(0, 1.15, -0.1), box(2.2, 1.3, 1, 0.2).at(0, 0.5, 0.1)), prism(mouth, -0.9, 2).at(0, 1.18, 0), prism(low, -0.6, 2).at(0, 0.42, 0)).uneven(0.012, 0.3, 8), (_, y, z) => ({ color: y > 0.4 && z < 0.35 ? 0x6e3a24 : 0xb58258, wear: 0.25 }), { cell: 0.07, floor: 0 });
        b.at([0, 1.18, 0.8], 0, () => voussoirs(b, 1.15, 0.26, { rise: 0.52, tall: 0.2, deep: 0.18, out: 0.03, count: 11, look: { color: 0xa8573a, kind: 'brick' } }));
        b.at([0, 1.2, -0.05], 0, () => { b.slab([[-0.62, 0], [0.62, 0], [0.62, 0.7], [-0.62, 0.7]], 0.02, { color: HUE.fire, kind: 'lamp', glow: 1, front: true, bevel: 0, ghost: true }); for (let k = 0; k < 9; k++) b.blade([b.between(-0.4, 0.4), 0, 0.2 + b.between(-0.1, 0.1)], b.random() * 6, 1.4, b.between(0.25, 0.55), 0.13, 0.1, 0xff8a1e, 0xffd45a, 3); });
        b.at([0, 0.44, 0.2], 0, () => { b.slab([[-0.5, 0], [0.5, 0], [0.5, 0.4], [-0.5, 0.4]], 0.02, { color: 0xff6a1c, kind: 'lamp', glow: 0.8, front: true, bevel: 0, ghost: true }); for (const x of [-0.28, 0.02, 0.3]) b.at([x, 0.02, 0.35], 1.4 + x, () => roundLoaf(b)); });
        b.lamp([0, 1.45, 0.9], 5, 2.6);
      });
      b.lamp([-0.6, 2.2, -0.9], 4.5, 1.1);
      for (const y of [1.45, 2.0]) b.at([-1.9, y, -2.35], Math.PI / 2, () => { shelf(b, 1.7, 0.34); for (let k = 0; k < 5; k++) b.at([-0.66 + k * 0.33, 0, 0.17], b.random() * 6, () => roundLoaf(b)); });
      // On the ledge: what one takes away.
      b.at([-1.62, 1.09, 0.05], 0.3, () => { jug(b, 0.36); b.at([0, 0.18, 0], 0, () => sheaf(b, 16, 0.62)); });
      b.at([-0.98, 1.09, -0.05], 0.1, () => b.lathe([[0.27, 0], [0.3, 0.02], [0.3, 0.045], [0, 0.04]], 16, { color: 0xa87444, kind: 'wood', ghost: true }));
      b.at([-0.98, 1.13, -0.05], 0.4, () => roundLoaf(b));
      b.at([1.3, 1.09, -0.02], 0, () => basket(b, 0.23, 0.2, () => { for (let k = 0; k < 5; k++) b.at([b.between(-0.05, 0.05), 0.05 + k * 0.03, (k - 2) * 0.07], b.between(-0.4, 0.4), () => baguette(b), 0, 0.12); }));
      b.at([-0.42, 1.09, 0.36], 0.05, () => towel(b, 0.4, 0.55));
      // Bread under the cloth, outside.
      b.at([-2.12, 1.75, 0.02], 0, () => { shelf(b, 0.95, 0.34); for (const [x, z] of [[-0.24, 0.16], [0.12, 0.17]]) b.at([x, 0, z], x * 9, () => roundLoaf(b)); b.at([0.0, 0.17, 0.16], 1, () => roundLoaf(b)); });
      b.at([0, 3.32, 0.02], 0, () => awning(b, 4.5, { out: 1.45, drop: 0.62, arms: 2 }));
    });
    b.at([0.55, 4.0, 0.02], 0, () => bracket(b, 1.55, () => plaque(b, 1.15, 0.72, 0x7a3a2a, LOAF)));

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
