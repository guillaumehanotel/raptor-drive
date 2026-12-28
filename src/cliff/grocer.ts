import { adobe, buttress, stone, tinted } from '../architecture/clay/masonry';
import { archway, box, ellipsoid, outline, type Flat } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { basket, boards, climber, crate, flange, heap, lantern, main, pot, sack, sash, shelf, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import * as THREE from 'three';
import { barrel, copper, fruit, HUE, rope, standard, timber, TONE, tomatoes, tresses, WOOD } from './kit';

const HUE_IRON: Look = { color: 0x3a3230, kind: 'metal', wear: 0.12 }, LEMON: Look = { color: 0xbfae45, wear: 0.2 }, CREAM: Look = { color: 0xe3c896, wear: 0.16 }, IN: Look = { color: 0x7e4632, kind: 'rock', wear: 0.1 }, BARE: Look = { color: 0xb5674a, kind: 'stone', wear: 0.1 };
/** An arch with a point, as wind digs them. */
const pointed = (w: number, h: number): Flat => outline([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.52], [w * 0.42, h * 0.74], [w * 0.22, h * 0.92], [0, h], [-w * 0.22, h * 0.92], [-w * 0.42, h * 0.74], [-w / 2, h * 0.52]]);
/**
 * Le primeur de la corniche: three caves behind one front. It sells what falls from the terraces over it; the nets over the
 * road are its orchard, and its customers wear helmets. 18.5 m along the road; x to the west, the void in front.
 */
export function grocer(b: Builder): void {
  adobe(b, {
    look: CREAM, soft: 0.16, chips: 9, cell: 0.085, reveal: IN, bare: BARE,
    bodies: [
      { w: 7.2, h: 5.1, d: 4, at: [-3.7, 0, -2.15], batter: 0.2, round: 0.3 },
      { w: 5.4, h: 3.7, d: 4, at: [2.3, 0, -2.2], batter: 0.16, round: 0.3 },
      { w: 5.2, h: 3.4, d: 4, at: [-14.2, 0, -2.0], batter: 0.2, round: 0.34 },
      // Its end toward the morning: a thick round return, that goes into the rock.
      { w: 2.0, h: 4.3, d: 3.4, at: [-17.0, 0, -1.45], batter: 0.34, round: 0.8 },
    ],
    holes: [
      { flat: archway(2.7, 3.15, 0, 0.36, 1.45), at: [-3.1, 0, 0], deep: 6, flare: 0.03, frame: [0.17, 0.06] },
      { flat: pointed(1.75, 2.85), at: [2.1, 0.36, 0], deep: 6, flare: 0.03, frame: [0.15, 0.06] },
      { flat: archway(2.2, 2.3, 0, 0.36, 0.95), at: [-14.1, 0, 0], deep: 6, flare: 0.04 },
      { flat: archway(0.6, 0.85, 0, 0, 0.2), at: [-17.9, 1.75, -1.1], yaw: -Math.PI / 2, deep: 0.36, frame: [0.1, 0.05] },
      { flat: archway(0.42, 0.62), at: [4.3, 1.75, 0], deep: 0.34, frame: [0.08, 0.04] },
      { flat: archway(0.5, 0.75), at: [-0.75, 3.6, 0], deep: 0.32 },
    ],
    more: [buttress(0.9, 2.6, 0.7).at(-0.45, 0, -0.1), box(22, 1.1, 1.5, 0.12).at(-5.6, -0.74, 0.0)],
    scars: [{ at: [-5.1, 2.9, 0], size: 0.9, tall: 0.7 }, { at: [0.6, 1.0, 0], size: 0.7, tall: 0.8 }, { at: [4.7, 3.3, 0], size: 0.9, tall: 0.5 }, { at: [-16, 1.2, 0], size: 1, tall: 1.2 }],
  });
  // The bastion of the near end, painted lemon as the parapet: it keeps the falling stones off the shop.
  adobe(b, { look: LEMON, bare: BARE, soft: 0.1, chips: 7, cell: 0.085, bodies: [{ w: 4.2, h: 8.4, d: 5.4, at: [-9.4, 0, -0.95], batter: 0.42, round: 0.42 }, { w: 2.0, h: 1.15, d: 2.2, at: [-11.9, 0, 0.75], batter: 0.14, round: 0.2 }], scars: [{ at: [-7.9, 1.3, 1.5], size: 0.9, tall: 0.8 }, { at: [-10.2, 4.9, 1.4], size: 1.1, tall: 0.6 }, { at: [-7.6, 5.6, 1.3], size: 0.8, tall: 1 }] });
  // What one sees of it first when one comes: a lit window, the red cloth, what the wind has brought.
  b.at([-17.62, 1.75, -1.1], -Math.PI / 2, () => sash(b, 0.6, 0.83, { lit: 0.8, bars: [2, 2] })); b.at([-16.75, 3.45, 0.42], 0, () => standard(b, 0.8, 1.7));
  b.at([-17.95, 2.75, -1.75], -Math.PI / 2, () => { timber(b, [0, 0.3, -0.5], [0, 0.34, 0.6], 0.08, 0.09, HUE_IRON); timber(b, [0, -0.1, -0.2], [0, 0.3, 0.3], 0.06, 0.07, HUE_IRON); b.at([0, 0.28, 0.5], 0, () => lantern(b, 0.16, 1, 1.1, 7)); });
  b.at([-18.6, 0, -0.4], 0.3, () => pot(b, 0.4, 0.62, HUE.tile, 'agave')); b.at([-17.6, 0, 0.75], 0, () => barrel(b, 0.36, 0.86)); b.at([-16.75, 0, 0.8], 0.2, () => crate(b, 0.72, 0.55, 0.42));
  climber(b, [[-15.85, 0.1, 0.35], [-15.7, 1.5, 0.3], [-15.85, 2.7, 0.2], [-15.5, 3.4, 0.1]], { r: 0.34, hang: 0.7, flower: 0.12, thick: 1.4 });
  // Its step, along the road.
  for (let x = -5.2; x < 4.9; ) { const w = b.between(0.8, 1.5); b.at([x + w / 2, 0, 0.92], b.between(-0.02, 0.02), () => stone(b, w - 0.02, 0.33 * b.between(0.92, 1.05), 0.62, { color: tinted(b, 0xd9a888, 0.06), kind: 'stone', wear: 0.15 }, { bites: 5, deep: 0.05 })); x += w; }

  // --- First cave: the great roof, the banner, what is ripe.
  b.at([-3.3, 5.35, -0.35], 0, () => copper(b, 7.6, 2.5, 1.25));
  for (const x of [-6.4, -0.4]) timber(b, [x, 2.7, 0.1], [x, 4.4, 1.15], 0.2, 0.22);
  timber(b, [-6.8, 3.62, 0.2], [-0.1, 3.66, 0.2], 0.24, 0.26);
  b.at([-1.45, 3.98, 1.72], Math.PI / 2 - 0.12, () => standard(b, 0.92, 1.62));
  b.at([-3.1, 0.36, -1.5], 0, () => {
    for (const [y, z] of [[0.42, 0.3], [0.95, -0.3], [1.5, -0.8]]) b.at([0, y, z], 0, () => { shelf(b, 2.5, 0.5); });
    [[-0.85, 0.42, 0.5, TONE.tomato], [-0.05, 0.42, 0.52, 0xe58a2e], [0.8, 0.42, 0.5, 0x7a2f6a], [-0.7, 0.95, -0.1, 0xe2b93c], [0.2, 0.95, -0.1, 0x8fae3e], [0.95, 0.95, -0.08, TONE.tomato]].forEach(([x, y, z, c]) => b.at([x, y + 0.02, z], b.between(-0.06, 0.06), () => crate(b, 0.74, 0.46, 0.2, () => heap(b, 0.66, 0.38, 0.075, [c]))));
    for (let k = 0; k < 5; k++) b.at([-1 + k * 0.5, 1.52, -0.55], k, () => pot(b, 0.13, 0.26, k % 2 ? 0x9a6a48 : 0x5f7f8a, 'none'));
    b.lamp([0, 2.4, 0.4], 6, 1.5); b.lamp([0.2, 1.3, 1.3], 4, 1.1);
  });
  b.at([-3.1, 3.2, 0.25], 0, () => lantern(b, 0.3, 1.05, 1.2, 8));
  // --- Second cave, its own small roof, a curtain of leaves on each side.
  b.at([2.35, 3.72, -0.1], 0, () => copper(b, 4.7, 1.7, 0.85));
  // Its door, painted, a step back from the front; half of it stands open on the store and its lamp.
  b.at([1.68, 0.36, -0.62], 0, () => boards(b, 0.9, 2.5, { color: 0x4f8a72, kind: 'wood', wear: 0.28 }, { arch: 0.5 }));
  b.at([2.95, 0.36, -0.66], -1.15, () => b.at([-0.42, 0, 0], 0, () => boards(b, 0.84, 2.5, { color: 0x4f8a72, kind: 'wood', wear: 0.28 }, { arch: 0.5 })));
  b.at([2.1, 0.36, -2.3], 0, () => { boards(b, 2.3, 2.9, { color: 0x9a6a44, kind: 'wood', wear: 0.2 }); for (const y of [0.7, 1.3, 1.9]) b.at([0.1, y, 0.35], 0, () => { shelf(b, 1.7, 0.4); for (let k = 0; k < 4; k++) b.at([-0.6 + k * 0.4, 0.03, 0], k, () => pot(b, 0.13, 0.27, [0xb8744a, 0x5f7f8a, 0xc9a24a][(k + Math.round(y * 3)) % 3], 'none')); }); });
  b.lamp([2.3, 2.1, -1.1], 4.5, 1.5);
  b.at([4.3, 1.75, -0.3], 0, () => sash(b, 0.42, 0.6, { lit: 0.6 }));
  b.at([-0.75, 3.6, -0.28], 0, () => sash(b, 0.5, 0.74, { lit: 0.7 }));
  climber(b, [[-0.35, 0.5, 0.75], [-0.5, 1.7, 0.65], [-0.35, 2.7, 0.55], [-0.05, 3.5, 0.6]], { r: 0.42, hang: 0.7, flower: 0, thick: 2 });
  b.at([0.2, 3.35, 0.95], 0, () => tresses(b, 1.0, 1.3, { thick: 1.6 })); b.at([4.35, 2.95, 1.15], 0, () => tresses(b, 1.1, 1.5, { thick: 1.8 }));
  b.at([1.05, 0.33, 0.62], 0.4, () => barrel(b, 0.42, 0.95));
  b.at([3.55, 0.33, 0.55], 0.2, () => basket(b, 0.32, 0.3, () => { for (let k = 0; k < 7; k++) fruit(b, [Math.cos(k * 2.4) * 0.16, 0.12 + (k % 3) * 0.06, Math.sin(k * 2.4) * 0.16], 0.1, 0xe58a2e); }));
  // --- Third cave, never finished: the rock shows. The nets are kept there, and the helmets.
  b.at([-21.3, 0, 0], 0, () => {
  b.at([7.2, 0.36, -1.2], 0, () => { for (const x of [-0.6, 0.15]) b.at([x, 0, 0.6], x, () => sack(b, 0.62)); b.at([0.75, 0, 0.5], -0.3, () => crate(b, 0.6, 0.45, 0.32, () => heap(b, 0.5, 0.36, 0.09, [0x8fae3e, 0x6f9b3e]))); b.lamp([0, 1.8, 0.4], 4.5, 1); });
  [[5.65, 2.35, 0x9fb06a], [6.05, 2.42, 0xd98a2b], [8.55, 2.3, 0x5a9c86]].forEach(([x, y, c]) => b.at([x, y, 0.14], 0, () => { b.lathe([[0.17, 0], [0.24, 0.0], [0.24, 0.02], [0.17, 0.05], [0.13, 0.14], [0, 0.18]], 14, { color: c, kind: 'metal', wear: 0.3, ghost: true }); }, Math.PI / 2 - 0.25));
  b.at([7.1, 3.25, -0.2], 0, () => copper(b, 3.6, 1.15, 0.5, { corbels: false }));

  // --- The nets over the road: what falls from the terraces ends there.
  const net = (x0: number, x1: number, y: number, out: number) => {
    const at = (u: number, v: number): P3 => [x0 + (x1 - x0) * u, y + 0.5 * v - 1.0 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) - 0.1, 0.6 + out * v], cells = Math.round((x1 - x0) / 0.42);
    for (const [from, to] of [[x0, 0], [x1, 0]]) { void to; timber(b, [from, y - 1.2, 0.05], [from, y + 0.45, out + 0.75], 0.13, 0.13, { ...WOOD, ghost: true }); }
    if (!b.far) { for (let k = 0; k <= cells; k++) b.tube(Array.from({ length: 9 }, (_, i) => at(k / cells, i / 8)), 0.012, 4, { color: 0xb59a6a, kind: 'straw', ghost: true }); for (let k = 0; k <= 6; k++) b.tube(Array.from({ length: 13 }, (_, i) => at(i / 12, k / 6)), 0.012, 4, { color: 0xb59a6a, kind: 'straw', ghost: true }); }
    for (const [u, v, c] of [[0.45, 0.5, TONE.tomato], [0.52, 0.45, 0xe58a2e], [0.48, 0.6, TONE.tomato], [0.58, 0.55, 0x7a2f6a]]) { const [x, yy, z] = at(u, v); fruit(b, [x, yy + 0.12, z], 0.13, c); }
  };
  net(5.3, 8.7, 4.3, 1.7);
  rope(b, [5.3, 4.7, 2.5], [8.7, 4.7, 2.5], 0.1);
  });

  // --- The water of the shop: the great main comes out of the road, turns behind the bastion.
  b.at([-9.9, 0, 2.0], 0, () => {
    main(b, [[-2.6, 0.5, 0.35], [0.0, 0.5, 0.35], [0, 2.9, 0.35], [2.0, 3.0, 0.1], [2.1, 3.0, -1.6]], 0.4, { every: 1.5 });
    b.at([0, 1.62, 0.35], 0, () => flange(b, [0, 0, 0], new THREE.Vector3(0, 1, 0), 0.43, { color: 0xd08a22, kind: 'metal', wear: 0.25 }));
    b.at([1.15, 3.0, 0.7], 0.2, () => valve(b, 0.55, 0.42));
  });
  // The small one: out of the roof of the shop, along the rock on two collars, up, and down behind the shoulder of the Porch.
  main(b, [[3.3, 2.9, 0.25], [3.3, 4.5, 0.25], [6.2, 4.5, 0.36], [6.2, 6.0, 0.36], [7.45, 6.0, 0.36], [7.45, 0.1, 0.3]], 0.21, { every: 1.5 });
  b.at([3.3, 3.42, 0.25], 0, () => b.lathe([[0.42, -0.06], [0.4, 0.02], [0.25, 0.12], [0.22, 0.12]], 14, { color: 0x4b8a76, kind: 'copper', wear: 0.1, ghost: true }));
  for (const [x, y, z] of [[4.5, 4.5, 0.3], [7.45, 3.4, 0.33], [7.45, 1.3, 0.31]]) { timber(b, [x, y - 0.02, -1.5], [x, y - 0.02, z], 0.13, 0.16, HUE_IRON); b.at([x, y, z], x < 6 ? Math.PI / 2 : 0, () => b.lathe([[0.215, -0.08], [0.27, -0.08], [0.27, 0.08], [0.215, 0.08]], 14, { color: TONE.collar, kind: 'metal', wear: 0.25, ghost: true }), x < 6 ? Math.PI / 2 : 0); }
  b.at([5.4, 4.47, 0.58], 0, () => valve(b, 0.36, 0.2));

  // --- Tomatoes that nobody planted: they fell.
  tomatoes(b, [[-11.00, 7.6, 1.15], [-10.60, 6.9, 1.30], [-9.90, 6.6, 1.35], [-9.30, 6.9, 1.30], [-8.60, 7.0, 1.25], [-8.10, 6.5, 1.30]], { r: 0.6, fruits: 12, size: 0.17, leaf: 0.2 });
  tomatoes(b, [[-9.60, 6.4, 1.40], [-9.75, 5.6, 1.45], [-9.60, 4.8, 1.50], [-9.80, 4.1, 1.55], [-9.65, 3.4, 1.60]], { r: 0.5, fruits: 14, size: 0.17, leaf: 0.19 });
  tomatoes(b, [[-7.90, 6.4, 1.35], [-7.85, 5.7, 1.40], [-8.00, 5.1, 1.40]], { r: 0.4, fruits: 5, size: 0.14, leaf: 0.18 });
  for (const [x, z, r] of [[-5.0, 1.5, 0.2], [-1.6, 1.35, 0.24], [5.0, 1.3, 0.2]]) b.at([x, 0, z], x, () => pot(b, r, r * 1.6, HUE.tile, 'agave'));
  b.at([-4.75, 0.33, 0.5], 0.3, () => crate(b, 0.62, 0.46, 0.34, () => heap(b, 0.54, 0.38, 0.09, [TONE.tomato])));
  // Rock at its foot, that was there before.
  b.clay(ellipsoid(1.5, 0.95, 0.9).at(-12.6, 0.05, 1.6).uneven(0.16, 0.9, 5, 2), { color: 0xb8553c, kind: 'rock', wear: 0 }, { cell: 0.12, error: 0.012, floor: -0.3 });
}
export const GROCERS: Dweller[] = [
  { who: 'tomato', at: [-1.5, 0.34, 1.02], face: 0.5, act: 'carry', holds: 'crate', size: 1.12 },
  { who: 'pumpkin', at: [-3.0, 0.36, -0.6], face: 0.2, act: 'serve', size: 0.95 },
];
