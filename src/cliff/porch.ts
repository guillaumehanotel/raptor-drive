import { adobe, buttress, stone, tinted, voussoirs } from '../architecture/clay/masonry';
import { archway, box, ellipsoid, fuse } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { foliage, HUE, lantern, pot, sash, sill, timber } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { copper, DARK, decking, IRON, railing, shade, stack, STRAP, strut, TONE, tresses, WOOD } from './kit';

const PLASTER: Look = { color: TONE.plaster, wear: 0.18 }, IN: Look = { color: 0xb98a5c, wear: 0.24 }, BARE: Look = { color: 0xc27a58, kind: 'stone', wear: 0.12 };
/** Of the way through it: 5.7 m wide, 4.2 m high at the key. */
export const VAULT = { w: 5.7, h: 4.25, deep: 5 };
/**
 * Le Porche: a house over the road. One end is held by the cliff, the other stands on a foot of rock over the void. Whoever
 * lives there announces the trucks; its balcony follows the sun on its rail. Drawn as one sees it when one arrives: x to
 * the void, the road through it along z.
 */
export function porch(b: Builder): void {
  const { w, h, deep } = VAULT, back = -deep / 2, front = deep / 2, vault = archway(w, h + 0.6, 0.15, -0.6, 2.75);
  b.at([0, 0, front], 0, () => {
    adobe(b, {
      look: PLASTER, soft: 0.12, chips: 11, cell: 0.09, bare: BARE,
      bodies: [{ w: 14.6, h: 8.5, d: deep, at: [-2.0, 0, back], batter: 0.3, round: 0.36 }],
      holes: [
        { flat: vault, at: [0, 0, 0], deep: 12, flare: 0 },
        { flat: archway(1.75, 1.5, 0, 0, 0.36), at: [0.25, 5.6, 0], deep: 1.3, flare: 0.03, frame: [0.13, 0.05] },
        { flat: archway(0.34, 0.66), at: [-1.35, 5.95, 0], deep: 0.4, frame: [0.09, 0.05] }, { flat: archway(0.34, 0.66), at: [2.35, 6.05, 0], deep: 0.4, frame: [0.09, 0.05] },
        { flat: archway(0.8, 1.2), at: [1.2, 5.4, -deep], yaw: Math.PI, deep: 0.4 }, { flat: archway(0.5, 0.8), at: [-1.4, 5.5, -deep], yaw: Math.PI, deep: 0.4 },
        { flat: archway(0.85, 1.95), at: [5.3, 5.0, back + 0.4], yaw: Math.PI / 2, deep: 0.8 },
      ],
      more: [buttress(1.3, 4.6, 1.0).at(4.45, 0, -0.15), buttress(1.2, 3.4, 0.7).at(-4.1, 0, -0.1), box(3.2, 6, 5.6, 0.6).at(4.6, -5.7, back)],
      // Bitten at the height of the mudguards, once a year; higher up, by the rain.
      scars: [{ at: [3.05, 0.95, 0], size: 0.75, tall: 0.5 }, { at: [-2.85, 1.0, 0], size: 0.8, tall: 0.45 }, { at: [-3.9, 3.6, 0], size: 0.9, tall: 0.6 }, { at: [3.6, 3.2, 0], size: 1.0, tall: 0.7 }, { at: [3.1, 7.4, 0], size: 0.7, tall: 0.5 }, { at: [-2.4, 7.0, 0], size: 0.8, tall: 0.6 }, { at: [3.05, 0.95, -deep], size: 0.8, tall: 0.5 }],
    });
    for (const [z, turn] of [[0.02, 0], [-deep - 0.02, Math.PI]] as const) b.at([0.15, 0, z], turn, () => voussoirs(b, w, h - 2.75, { rise: 2.75, tall: 0.62, deep: 0.42, out: 0.09, count: 19, look: { color: 0xe6c99a, kind: 'stone', wear: 0.12 }, key: { color: TONE.key, kind: 'stone', wear: 0.08 }, jambs: 1.5 }));
    // Two more red stones, each side of the key: the arch has been mended with what the cliff gives.
    for (const s of [-1, 1]) b.at([0.15, h - 2.75, 0.02], 0, () => { const a = Math.PI / 2 + (s * Math.PI) / 19, p = (r: number, e: number): [number, number] => [Math.cos(a + e) * (w / 2 + r), Math.sin(a + e) * (2.75 + r)]; b.slab([p(-0.03, 0.08), p(0.66, 0.08), p(0.66, -0.08), p(-0.03, -0.08)], 0.14, { color: tinted(b, TONE.key, 0.05), kind: 'stone', wear: 0.1, bevel: 0.03, soft: true }); });
    // The foot on the side of the void: the rock itself comes up to hold it.
    b.clay(fuse(0.3, ellipsoid(1.1, 2.0, 1.0).at(4.85, -0.5, 0.35), ellipsoid(0.9, 1.3, 0.8).at(5.6, 1.3, -0.4), ellipsoid(0.7, 0.8, 0.6).at(4.1, -0.1, 0.55)).uneven(0.2, 1.1, 3, 2), { color: 0xba5a42, kind: 'rock', wear: 0 }, { cell: 0.12, error: 0.012, care: 0.6 });
    // A strap around the corner, and the old truss that holds the wall since the crack.
    b.at([4.5, 1.95, 0.42], 0, () => { b.box(1.75, 0.3, 0.09, STRAP, 0.02); for (const x of [-0.7, 0.7]) b.at([x, 0.15, 0.05], 0, () => b.clay(ellipsoid(0.06, 0.06, 0.05), IRON, { cell: 0.025 })); }); b.at([5.42, 1.95, -0.3], Math.PI / 2, () => b.box(1.5, 0.3, 0.09, STRAP, 0.02));
timber(b, [-3.9, 4.95, 0.16], [-1.25, 4.95, 0.16], 0.24, 0.3, DARK); timber(b, [-3.75, 3.2, 0.14], [-1.75, 4.85, 0.18], 0.22, 0.26, DARK); for (const [x, y] of [[-3.75, 4.95], [-1.4, 4.95], [-3.6, 3.32]]) b.at([x, y - 0.17, 0.16], 0, () => b.box(0.16, 0.36, 0.34, IRON));

    // --- The window of whoever watches: awning, flowers, a horn.
    b.at([0.25, 6.98, 0.02], 0, () => shade(b, 1.9, { out: 0.85, drop: 0.75, a: TONE.green, c: TONE.cream, hem: 0.2, band: 0.27 }));
    b.at([0.25, 5.6, 0], 0, () => { sill(b, 1.8, 0.5, { color: 0xd9a888, kind: 'stone' }); b.at([-0.1, 0, 0.22], 0, () => tresses(b, 1.1, 1.0, { flower: 0.5, tints: [0xe0503a, 0xe58a2e, 0xf0b94a] })); });
    b.at([0.25, 5.6, -1.28], 0, () => { b.slab([[-0.9, 0], [0.9, 0], [0.9, 1.5], [-0.9, 1.5]], 0.02, { color: 0x4a2c20, kind: 'lamp', glow: 0.42, front: true, bevel: 0, ghost: true }); b.at([0.45, 0.02, 0.4], 0, () => pot(b, 0.13, 0.22, 0x8a5a3a, 'herb')); });
    b.lamp([0.25, 6.3, -0.8], 4, 1.4);
    for (const x of [-1.35, 2.35]) b.at([x, x < 0 ? 5.95 : 6.05, -0.34], 0, () => sash(b, 0.34, 0.62, { bars: [1, 2], lit: 0.7 }));
    b.at([1.2, 5.4, -deep + 0.36], Math.PI, () => sash(b, 0.8, 1.15, { lit: 0.7 }));
    b.at([1.75, 5.65, 0.1], 0, () => b.at([0, 0, 0], 0.5, () => { b.tube([[0, 0, 0], [0, 0.03, 0.42]], (t) => 0.03 + 0.03 * t, 9, { color: HUE.brass, kind: 'metal', ghost: true }); b.at([0, 0.03, 0.42], 0, () => b.lathe([[0.06, 0], [0.09, 0.08], [0.2, 0.2], [0.19, 0.2], [0.05, 0.06]], 16, { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true }), Math.PI / 2); }));
    // Bougainvillea, from the sill to the balcony.
    foliage(b, ([[2.0, 4.75, 0.3, 0.42], [2.5, 4.9, 0.4, 0.5], [3.05, 4.95, 0.5, 0.58], [3.6, 4.85, 0.55, 0.6], [3.3, 4.35, 0.55, 0.5], [3.75, 4.2, 0.55, 0.46], [3.65, 3.7, 0.5, 0.38], [2.7, 4.45, 0.4, 0.4], [3.75, 3.25, 0.48, 0.28]] as const).map(([x, y, z, r]) => ({ at: [x, y, z] as P3, r })), { low: 0x4d7a2c, high: 0x8fae3e, leaf: 0.15, thick: 1.5, flower: 0.72, tints: [0xd8379a, 0xe865b0, 0xb52a86] });

    // --- The roof: one slope of copper from the cliff, on its corbels.
    b.at([-1.6, 10.35, -2.4], 0, () => copper(b, 13.2, 3.3, 2.15, { rafters: 9 }));
    b.at([-1.6, 10.35, -2.35], Math.PI, () => copper(b, 13.2, 3.4, 2.15, { rafters: 9, corbels: false }));
    for (const x of [-8.4, 4.6]) b.at([x, 8.3, back + 0.05], Math.PI / 2, () => b.slab([[-2.3, 0], [2.3, 0], [0, 1.75]], 0.4, { ...PLASTER, kind: 'plaster' }));
    b.at([1.55, 9.2, -1.3], 0.05, () => stack(b, 1.15, 0.72)); b.at([3.55, 9.5, -1.9], -0.04, () => stack(b, 1.2, 0.55));
    // What was sown on the ridge by the wind: from the cliff to the chimneys a hedge, never the same height twice.
    foliage(b, Array.from({ length: 15 }, (_, k) => { const x = -8.2 + k * 0.62 + b.between(-0.15, 0.15), tall = 0.26 + 0.5 * Math.abs(Math.sin(k * 1.27 + 0.5)) * (1 - k / 22); return { at: [x, 10.36 + tall * 0.45, -2.4 + b.between(-0.12, 0.3)] as P3, r: tall }; }), { low: 0x55802e, high: 0x9cba42, leaf: 0.17, thick: 1.5, flower: 0.08, tints: [0xe9b23a, 0xe865b0] });
    for (const [x, z] of [[-6.6, -1.7], [-4.1, -1.9], [-1.7, -2.0]]) b.at([x, 10.0, z], 0, () => tresses(b, 1.0, 0.5, { flower: 0.1 }));
    // The windsock tells the ferryman when to stay on his quay.
    b.tube([[2.55, 9.2, -1.2], [2.55, 13, -1.2]], 0.055, 8, { ...DARK, ghost: true }); timber(b, [2.4, 12.85, -1.2], [3.5, 13.05, -1.2], 0.09, 0.1, { ...DARK, ghost: true });
    for (let k = 0; k < 6; k++) { const at = (t: number, a: number): P3 => { const u = k + t, r = 0.4 - 0.05 * u; return [3.35 + 0.02 + u * 0.55, 12.92 - 0.02 * u * u + Math.sin(a) * r - 0.05 * u, -1.2 + Math.cos(a) * r + 0.08 * Math.sin(u)]; }; b.sheet((u, v) => at(v, -u * Math.PI * 2), 12, 2, 0.012, { color: k % 2 ? TONE.cream : 0xc8402e, kind: 'cloth', wear: 0.05, ghost: true }); }

    // --- The balcony that announces, on the side of the void: a gable of copper, two chairs on a rail.
    b.at([6.45, 4.95, -0.75], 0, () => {
      decking(b, 2.7, 3.0);
      railing(b, [[-0.95, 0, 1.45], [1.3, 0, 1.45], [1.3, 0, -1.45], [-0.9, 0, -1.45]], 0.95, 0.27);
      for (const z of [1.38, -1.38]) for (const x of [-1.05, 1.24]) timber(b, [x, 0, z], [x, 2.35, z], 0.16, 0.16, WOOD);
      for (const z of [1.45, -1.45]) { timber(b, [-1.4, 2.35, z], [1.6, 2.35, z], 0.15, 0.17, WOOD); timber(b, [0.1, 2.35, z], [0.1, 3.4, z], 0.12, 0.12, { ...WOOD, ghost: true }); for (const s of [-1, 1]) timber(b, [0.1 + s * 0.75, 2.4, z], [0.1, 2.95, z], 0.09, 0.09, { ...WOOD, ghost: true }); }
      for (const s of [-1, 1]) b.at([0.1, 3.5, 0], (s * Math.PI) / 2, () => copper(b, 3.8, 1.95, 1.12, { corbels: false, rafters: 4, sag: 0.03 }));
      timber(b, [0.1, 3.53, -1.98], [0.1, 3.53, 2.0], 0.15, 0.12, { ...WOOD, ghost: true });
      b.at([0.1, -0.1, 0], 0, () => { for (const x of [-0.3, 0.3]) b.box(0.05, 0.13, 2.6, IRON); });
      b.at([0.5, 0.05, -0.75], 0.3, () => chair(b)); b.at([0.35, 0.05, 0.55], -0.35, () => chair(b));
      b.at([1.25, 2.2, 1.62], 0, () => lantern(b, 0.25, 0.9, 1.1, 7));
    });
    b.at([5.25, 4.9, 0.35], 0, () => { b.at([0, 0, 0], Math.PI / 2, () => { strut(b, 0, 1.7, 1.8); strut(b, 2.3, 1.7, 1.8); }); });
    b.at([-2.6, 3.15, 0.55], 0, () => lantern(b, 0.3, 1.0, 1.1, 8)); timber(b, [-2.6, 3.2, -0.1], [-2.6, 3.2, 0.62], 0.08, 0.1, { ...IRON });
    b.at([0.15, 4.05, back], 0, () => lantern(b, 0.45, 1.25, 1.5, 9));
    // A line for each year on the jamb, where the trucks have passed.
    for (let k = 0; k < 7; k++) b.at([3.02 + (k % 2) * 0.05, 0.55 + k * 0.13, 0.13], 0, () => b.box(0.16 + (k % 3) * 0.05, 0.022, 0.02, { color: k === 6 ? TONE.hand : 0x5a3426, kind: 'plain', ghost: true, fine: true }));
    for (const [x, z, s] of [[-3.5, 0.75, 0.5], [3.35, 0.6, 0.45], [-3.2, 1.3, 0.35]]) b.at([x, 0, z], x * 3, () => stone(b, s, s * 0.7, s * 0.8, { color: tinted(b, 0xb9624a, 0.08), kind: 'rock' }));
  });
}
function chair(b: Builder): void {
  const own: Look = { ...WOOD, color: TONE.collar, ghost: true };
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.2], [0.2, 0.2]]) timber(b, [x, 0, z], [x, z < 0 ? 0.95 : 0.42, z * 1.06], 0.05, 0.05, own);
  for (let k = 0; k < 4; k++) timber(b, [-0.22, 0.44, -0.15 + k * 0.11], [0.22, 0.44, -0.15 + k * 0.11], 0.09, 0.03, own);
  for (const y of [0.62, 0.8]) timber(b, [-0.22, y, -0.2], [0.22, y, -0.2], 0.03, 0.1, own);
}
export const PORTERS: Dweller[] = [{ who: 'carrot', at: [6.7, 4.96, 2.15], face: 0.1, act: 'watch', size: 1.05 }, { who: 'garlic', at: [0.5, 5.55, 1.65], face: 0.1, act: 'fret', size: 0.85 }];
