import { adobe, stone, tinted } from '../architecture/clay/masonry';
import { archway, box } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { awning, basket, crate, door, HUE, jug, lantern, main, sack, sash, towel, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { gable, home } from './homes';
import { barrel, DARK, decking, gibbet, IRON, railing, ring, stack, strut, timber, TONE, tresses, WOOD } from './kit';
import { BRIDGE } from './plan';

/**
 * What stands on the bridge, in its frame: x to the north, z toward the arrival, y = 0 on its road. The houses are along
 * +z, over the void; the road and the channel are behind them.
 */
const EDGE_Z = BRIDGE.wide / 2;
/** The rail of stone, from an x to another, on the side of the void (+1) or of the evening (−1). */
function rail(b: Builder, x0: number, x1: number, side: 1 | -1, h = 0.95): void {
  for (let x = x0; x < x1;) { const w = Math.min(x1 - x, b.between(1.1, 1.9)); b.at([x + w / 2, 0, side * (EDGE_Z - 0.32)], 0, () => { stone(b, w + 0.02, h * b.between(0.94, 1.05), 0.42, { color: tinted(b, b.random() < 0.2 ? 0xd09448 : 0xe0ab5c, 0.05), kind: 'stone', wear: 0.18 }, { bites: 5, deep: 0.07, cell: 0.1 }); }); x += w; }
}
/** A crane on its turntable: a mast, a jib over the void, the yellow ring. */
function crane(b: Builder, out = 4.4, h = 4.6): void {
  b.lathe([[0.95, 0], [0.95, 0.22], [0.7, 0.3], [0, 0.3]], 16, { color: 0xc99a58, kind: 'stone', wear: 0.2 });
  for (const x of [-0.3, 0.3]) timber(b, [x, 0.2, 0], [x, h, 0], 0.22, 0.24, DARK);
  timber(b, [0, h - 0.1, -1.8], [0, h + 0.7, out], 0.26, 0.3, DARK); timber(b, [0, h * 0.42, 0.1], [0, h + 0.1, out * 0.55], 0.2, 0.22, DARK); timber(b, [0, h * 0.5, -0.1], [0, h - 0.15, -1.5], 0.18, 0.2, DARK);
  b.at([0, h - 0.75, -1.5], 0, () => b.box(0.8, 0.7, 0.7, { color: 0x9a7a58, kind: 'stone', wear: 0.2 }));
  b.at([0, h + 0.55, out - 0.2], 0, () => ring(b, 1.3, 0.5));
  b.at([0.42, 1.1, 0.1], Math.PI / 2, () => valve(b, 0.42, 0.12));
}
/** South: what one meets first; the warehouse, the first crane, the house of the lamplighter. */
export function deckSouth(b: Builder): void {
  rail(b, -8, 47.5, -1); rail(b, -4, 6, 1); rail(b, 24.5, 27, 1); rail(b, 32.5, 34.5, 1);
  b.at([9.5, 0, 4.9], 0, () => home(b, { w: 6, h: 3.2, d: 3.9, color: TONE.hut, eyes: [{ x: -1.6, y: 1, kind: 'shut', color: TONE.green }, { x: 1.4, y: 1, kind: 'shut', color: TONE.green }, { x: 0, y: 0, w: 1.6, h: 2.2, kind: 'door', back: true }, { x: 0.2, y: 1, kind: 'slit', side: true }], top: 'gable' }));
  b.at([15.8, 0, 4.7], 0, () => home(b, { w: 3.6, h: 4.8, d: 3.4, color: 0xd9a34c, eyes: [{ x: 0.4, y: 2.9, kind: 'shut' }, { x: -0.8, y: 1, kind: 'slit' }, { x: 0.4, y: 0, kind: 'door', back: true, color: TONE.indigo }, { x: 0, y: 3, kind: 'slit', side: true }], top: 'lean', balcony: [0.4, 2.65, 1.8] }));
  b.at([21.5, 0, 3.4], 0, () => crane(b));
  b.at([29.6, 0, 4.9], 0, () => home(b, { w: 4.8, h: 2.9, d: 3.6, color: 0xe3b862, eyes: [{ x: 0, y: 0.9, w: 1.5, h: 1.2, kind: 'big' }, { x: -0.8, y: 0, kind: 'door', back: true }, { x: 0, y: 1, kind: 'slit', side: true }], top: 'gable' }));
  b.at([38, 0, 4.6], 0, () => home(b, { w: 4.2, h: 3.6, d: 3.4, color: 0xd9a34c, eyes: [{ x: -0.9, y: 1.6, kind: 'shut', color: TONE.pale }, { x: 0.9, y: 1.6, kind: 'shut', color: TONE.pale }, { x: 0.5, y: 0, kind: 'door', back: true, color: TONE.green }], top: 'garden', beams: 4 }));
  b.at([28.4, 3.3, 3.6], 0, () => stack(b, 1.5, 0.5));
  for (const [x, z] of [[4, 3.9], [24, 1.8], [34, 3.8]]) b.at([x, 0, z], x, () => { crate(b, 0.8, 0.6, 0.5, () => {}); b.at([0.8, 0, 0.3], 1, () => barrel(b)); });
  channel(b, -8, 47.5);
}
/** The channel of the aqueduct, on the side of the evening, open: what the bridge was for. */
function channel(b: Builder, x0: number, x1: number): void {
  for (let x = x0; x < x1; x += 3) { const w = Math.min(3, x1 - x); b.at([x + w / 2, 0, -3.35], 0, () => { b.box(w - 0.02, 0.42, 0.24, { color: tinted(b, 0xdba85a, 0.05), kind: 'stone', wear: 0.2 }); b.at([0, 0, -1.35], 0, () => b.box(w - 0.02, 0.42, 0.24, { color: tinted(b, 0xdba85a, 0.05), kind: 'stone', wear: 0.2 })); b.at([0, 0.26, -0.67], 0, () => b.box(w, 0.04, 1.15, { color: 0x5fb4b8, kind: 'water', ghost: true })); }); }
}
/**
 * Le Niveau: the tavern in the middle of the bridge. Its bar goes from one bank to the other; there are four centimetres
 * between them, and the gutter of the counter tells it. Two clocks, that do not agree either.
 */
export function tavern(b: Builder): void {
  const w = 10.5, d = 5.4, gold: Look = { color: 0xdca24a, wear: 0.18 };
  b.at([0, 0, 5.0], 0, () => {
    adobe(b, {
      look: gold, bare: { color: 0xb8793c, kind: 'stone', wear: 0.2 }, reveal: { color: 0xa8743c, wear: 0.2 }, soft: 0.1, chips: 8, cell: 0.095,
      bodies: [{ w, h: 3.5, d, at: [0, 0, -d / 2], round: 0.3, batter: 0.14 }, { w: 4.6, h: 6.2, d: 4.2, at: [0, 0, -2.4], round: 0.28, batter: 0.1 }],
      cut: [box(w - 0.9, 2.95, d - 0.9, 0.2).at(0, 0.05, -d / 2)],
      holes: [
        ...[-3.6, 3.6].map((x) => ({ flat: archway(2.1, 2.2, 0, 0, 0.7), at: [x, 0.75, 0] as P3, deep: 0.8, frame: [0.13, 0.06] as [number, number] })),
        { flat: archway(1.7, 1.9, 0, 0, 0.5), at: [0, 3.7, 0], deep: 0.4, frame: [0.13, 0.06] },
        ...[-3.4, 3.4].map((x) => ({ flat: archway(1.15, 2.25), at: [x, 0, -d] as P3, yaw: Math.PI, deep: 0.8, frame: [0.13, 0.06] as [number, number] })),
        { flat: archway(2.4, 1.9, 0, 0, 0.6), at: [0, 0.75, -d], yaw: Math.PI, deep: 0.8, frame: [0.13, 0.06] }, { flat: archway(0.7, 1), at: [0, 4, -4.5], yaw: Math.PI, deep: 0.35 },
      ],
      scars: [{ at: [-4.6, 1.2, 0], size: 0.9, tall: 0.8 }, { at: [1.6, 5.4, -0.2], size: 0.8, tall: 0.5 }, { at: [4.5, 3.0, 0], size: 0.8, tall: 0.5 }],
    });
    b.at([0, 3.7, -0.36], 0, () => sash(b, 1.7, 1.85, { lit: 0.85, bars: [4, 3] }));
    for (const x of [-3.4, 3.4]) b.at([x, 0, -d + 0.4], Math.PI, () => door(b, 1.1, 2.2, x < 0 ? TONE.pale : TONE.indigo, { ajar: 1.1, pane: true }));
    // Its two roofs, then the lantern over them.
    for (const x of [-3.9, 3.9]) b.at([x, 0, 0], 0, () => gable(b, 3.4, 3.45, d, 1.0));
    b.at([0, 0, -0.3], 0, () => gable(b, 4.6, 6.15, 4.2, 1.25));
    b.at([-1.4, 6.9, -3.3], 0, () => stack(b, 1.6, 0.62));
    for (const x of [-3.6, 3.6]) { b.at([x, 3.05, 0.02], 0, () => awning(b, 2.4, { out: 0.95, drop: 0.45, a: TONE.green, c: TONE.cream })); b.at([x, 0.72, 0.06], 0, () => tresses(b, 1.7, 1.5, { flower: 0.4 })); }
    // The two clocks: a face for each bank.
    for (const [x, long, turn] of [[-1.55, 0.6, 0.9], [1.55, 1.1, 1.25]]) b.at([x, 4.9, 0.06], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0, 0.05], [0.4, 0.05], [0.46, 0.09], [0.52, 0.06], [0.52, 0]], 24, { color: x < 0 ? TONE.pale : TONE.indigo, kind: 'metal', wear: 0.2, ghost: true }), Math.PI / 2); b.at([0, 0, 0.055], 0, () => b.lathe([[0, 0], [0.4, 0]], 24, { color: 0xf0e2c0, kind: 'lamp', glow: 0.35, ghost: true, front: true }), Math.PI / 2); for (let k = 0; k < 12; k++) b.at([Math.sin(k * 0.5236) * 0.33, Math.cos(k * 0.5236) * 0.33 - 0.03, 0.06], 0, () => b.box(0.035, 0.06, 0.02, { color: 0x4a2c20, kind: 'plain', ghost: true, fine: true })); for (const [r, a] of [[0.2, long], [0.3, turn * 3]]) b.tube([[0, 0, 0.085], [Math.sin(a) * r, Math.cos(a) * r, 0.085]], 0.016, 5, { color: 0x4a2c20, kind: 'metal', ghost: true }); });
    // Inside: the bar, from one bank to the other, its gutter, the level laid on it.
    b.at([0, 0.02, -2.6], 0, () => {
      b.at([0, 0, 0], 0, () => { b.box(7.4, 0.95, 0.55, { color: 0x8a5a34, kind: 'wood', wear: 0.2 }); }); b.at([0, 0.95, 0], 0, () => b.box(7.7, 0.08, 0.85, { color: 0xa06a3c, kind: 'wood', wear: 0.1 }), 0, 0.006);
      b.at([0, 1.03, 0.36], 0, () => b.box(7.6, 0.03, 0.09, { color: TONE.copper, kind: 'copper', ghost: true }));
      b.at([0.3, 1.04, 0], 0.02, () => { b.box(2, 0.12, 0.1, { color: HUE.brass, kind: 'metal', wear: 0.1 }); b.at([0, 0.09, 0.02], 0, () => b.box(0.34, 0.05, 0.1, { color: 0xb8e06a, kind: 'glass', glow: 0.5, ghost: true })); });
      for (const x of [-3, -2.2, 1.9, 2.8]) b.at([x, 1.04, 0.05], x, () => jug(b, 0.24));
      for (const x of [-2.6, -1.2, 1.4, 2.6]) b.at([x, 0, 0.95], x, () => barrel(b, 0.23, 0.55));
    });
    for (const x of [-3.2, 0, 3.2]) b.at([x, 2.85, -2.4], 0, () => lantern(b, 0.3, 1.1, 1.7, 8));
    for (const x of [-2.1, 2.1]) b.at([x, 2.7, -d - 0.3], 0, () => { timber(b, [0, 0.1, 0.4], [0, 0.1, -0.2], 0.08, 0.08, IRON); lantern(b, 0.2, 1.1, 1.2, 8); });
    // A balcony that hangs out of the bridge.
    b.at([0, 0.0, 0.95], 0, () => { decking(b, 9.4, 1.9); railing(b, [[-4.6, 0, -0.6], [-4.6, 0, 0.88], [4.6, 0, 0.88], [4.6, 0, -0.6]], 0.95, 0.3); for (const x of [-3.6, -1.2, 1.2, 3.6]) b.at([0, -0.2, -0.4], 0, () => strut(b, x, 1.8, 1.7, 0.2)); for (const x of [-2.4, 2.6]) b.at([x, 0.05, 0.94], 0, () => tresses(b, 1.2, 1.6)); for (const x of [-1, 1.2]) b.at([x, 0, 0.2], x, () => { b.lathe([[0.3, 0], [0.09, 0.08], [0.08, 0.66], [0.45, 0.7], [0.45, 0.75], [0, 0.75]], 16, WOOD); for (const s of [-0.7, 0.7]) b.at([s, 0, 0], 0, () => barrel(b, 0.2, 0.45)); }); });
  });
  channel(b, -6, 6);
}
/** North: the high crane, the tower of water, the hut that smokes, the breach from which the river falls. */
export function deckNorth(b: Builder): void {
  rail(b, 58.5, 118, -1); rail(b, 77.5, 81.2, 1); rail(b, 87, 92, 1); rail(b, 104, 118, 1);
  b.at([60.8, 0, 3.4], 0.25, () => crane(b, 4.8, 5.2));
  b.at([65.8, 0, 4.9], 0, () => home(b, { w: 4.6, h: 3.3, d: 3.8, color: TONE.hut, eyes: [{ x: -1.1, y: 1, kind: 'shut' }, { x: 0.9, y: 0.9, kind: 'big' }, { x: 0, y: 0, kind: 'door', back: true }, { x: 0, y: 1.1, kind: 'slit', side: true }], top: 'gable' }));
  b.at([64.4, 3.6, 3.4], 0, () => stack(b, 1.7, 0.6));
  // The tower: four posts, a tank of staves, its small hat.
  b.at([71.6, 0, 3.1], 0, () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) { timber(b, [x * 1.15, 0, z * 1.15], [x * 0.85, 4.2, z * 0.85], 0.22, 0.22, DARK); timber(b, [x * 1.05, 0.6, -z * 1.05], [x * 0.9, 3.6, z * 0.9], 0.11, 0.13, { ...DARK, ghost: true }); }
    b.at([0, 4.25, 0], 0, () => { decking(b, 2.7, 2.7, { joists: 2 }); barrel(b, 1.15, 2.2); });
    b.at([0, 6.45, 0], 0, () => b.lathe([[1.45, 0], [1.4, 0.06], [0.7, 0.5], [0.08, 0.95], [0, 0.95]], 12, { color: TONE.copper, kind: 'copper', wear: 0.2 }));
    main(b, [[1.2, 4.5, 0.3], [1.9, 4.4, 0.3], [1.9, 0.6, 0.3], [2.6, 0.4, 0.3]], 0.17, { every: 1.4 });
  });
  b.at([75.3, 0, 4.6], 0, () => home(b, { w: 3, h: 2.6, d: 3, color: 0xe3b862, eyes: [{ x: 0, y: 0.9, kind: 'shut', color: TONE.green }, { x: 0, y: 0, kind: 'door', back: true }], top: 'lean' }));
  // The breach: where the parapet gave way, the channel has gone over ever since.
  b.at([84, 0.05, -0.2], 0, () => { b.box(3.4, 0.06, 11, { color: 0x79c3c8, kind: 'water', ghost: true }); }); for (const x of [81.9, 86.2]) for (let k = 0; k < 4; k++) b.at([x + b.between(-0.3, 0.3), 0, -2.6 + k * 2.3], k, () => stone(b, 0.9, 0.5, 0.6, { color: tinted(b, 0xc88a44, 0.08), kind: 'stone', wear: 0.2 }));
  for (const z of [-0.8, 0.2]) timber(b, [80.9, 0.62, z], [87.1, 0.62, z + 0.1], 0.5, 0.12, { ...WOOD, color: 0x7d5233 });
  b.at([95.2, 0, 4.9], 0, () => home(b, { w: 5.4, h: 4.9, d: 4, color: 0xdca24a, eyes: [{ x: -1.4, y: 1, kind: 'shut', color: TONE.pale }, { x: -1.4, y: 3, kind: 'shut', color: TONE.pale }, { x: 1.3, y: 3, kind: 'shut', color: TONE.pale }, { x: 1.2, y: 1, kind: 'slit' }, { x: -0.8, y: 0, kind: 'door', back: true }, { x: 0, y: 3, kind: 'slit', side: true }], top: 'gable', balcony: [1.3, 2.75, 1.9] }));
  b.at([101, 0, 4.7], 0, () => home(b, { w: 3.6, h: 3, d: 3.4, color: TONE.hut, eyes: [{ x: 0, y: 1, kind: 'big' }, { x: 0, y: 0, kind: 'door', back: true, color: TONE.indigo }], top: 'garden', shade: [0, 1.7, 2.6] }));
  for (const [x, z] of [[69, 3.9], [90, 3.6], [106, 3.4]]) b.at([x, 0, z], x, () => { sack(b, 0.6); b.at([0.7, 0, 0.2], 0, () => basket(b, 0.34, 0.4)); });
  channel(b, 58.5, 82); channel(b, 86.5, 118);
}
/** Between two arches the washing of the whole bridge dries; what falls from it belongs to whoever is under it. */
export function laundry(b: Builder): void {
  for (const [x0, x1, y] of [[22.4, 36.0, -11.4], [41.4, 55, -11.6], [41.4, 55, -13.4]]) {
    const at = (t: number): P3 => [x0 + (x1 - x0) * t, y - 0.8 * 4 * t * (1 - t) * 0.5, 4.2]; b.tube(Array.from({ length: 13 }, (_, k) => at(k / 12)), 0.028, 4, { color: 0x9a7448, kind: 'straw', ghost: true });
    const n = 9; for (let k = 0; k < n; k++) if (b.random() < 0.85) { const [x, yy, z] = at((k + 0.7) / (n + 0.4)); b.at([x, yy + 0.02, z], 0, () => towel(b, b.between(0.8, 1.15), b.between(1, 1.7), b.pick([TONE.linen, TONE.linen, 0xdfe3e6, 0xe7c9b4, 0x8fa3c4, 0xd9a05a]), b.pick([TONE.indigo, TONE.linen, TONE.pale]))); }
  }
  b.at([39.2, -9, 4.9], 0, () => gibbet(b, 2.4, { chain: 1, r: 0.45, tall: 1.6 }));
}
export const DECKERS: Dweller[] = [{ who: 'potato', at: [48, 0, 6.2], face: 0.2, act: 'watch' }, { who: 'pear', at: [49.4, 0, 6.2], face: -0.4, act: 'talk' }, { who: 'pumpkin', at: [51, 0.02, 1.8], face: 0, act: 'serve' }, { who: 'beet', at: [24.8, 0, -1.4], face: 1.5, act: 'carry', holds: 'crate' }, { who: 'leek', at: [84, 0.7, -0.3], face: 0.2, act: 'watch' }, { who: 'garlic', at: [92, 0, 1], face: 0.5, act: 'sweep', holds: 'broom' }];
