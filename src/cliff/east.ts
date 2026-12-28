import { boulder, stone, tinted } from '../architecture/clay/masonry';
import { ellipsoid } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { crate, foliage, heap, lantern, main, pot, sack, towel, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { home } from './homes';
import { barrel, DARK, decking, gibbet, IRON, railing, rope, strut, timber, TONE, tomatoes, tresses, WOOD } from './kit';
import { HANG } from './plan';
import { gorge } from './rock';

/** Les maisons pendues: three houses that never had any ground, held to the wall of the morning by what was left of the crane of the bridge. x along the wall, the void along +z. */
export function hanging(b: Builder): void {
  const floor = (x: number, y: number, w: number, d: number, house: () => void) => b.at([x, y, 0], 0, () => {
    b.at([0, 0, d / 2], 0, () => decking(b, w, d, { each: 0.3, joists: 3 })); railing(b, [[-w / 2 + 0.1, 0, d - 0.1], [w / 2 - 0.1, 0, d - 0.1]], 0.9, 0.34, { solid: true });
    for (const k of [-0.38, 0, 0.38]) b.at([0, -0.2, -0.6], 0, () => strut(b, k * w, 3.4, d + 0.4, 0.26)); b.at([0, 0, d - 1.7], 0, house);
  });
  floor(-9, 2.5, 7, 5.6, () => home(b, { w: 4.6, h: 3, d: 4.4, color: TONE.lime, eyes: [{ x: -1.2, y: 0, kind: 'door', color: TONE.indigo }, { x: 0.9, y: 1, kind: 'shut' }, { x: 0.4, y: 1, kind: 'shut', side: true }], top: 'gable' }));
  floor(0.5, -1.2, 8, 6, () => { home(b, { w: 5.2, h: 5.2, d: 4.6, color: 0xf0d5b0, eyes: [{ x: 0.2, y: 0, kind: 'door', color: TONE.green }, { x: -1.7, y: 1, kind: 'shut' }, { x: 1.7, y: 3.2, kind: 'shut' }, { x: -1.2, y: 3.2, kind: 'shut' }, { x: 0.3, y: 1.1, kind: 'slit', side: true }, { x: -0.4, y: 3.3, kind: 'shut', side: true }], top: 'pergola', beams: 5, balcony: [1.6, 2.9, 1.8] }); b.at([-3.3, 0, 0.9], 0, () => barrel(b)); b.at([3.3, 0, 0.8], 0, () => pot(b, 0.3, 0.5, 0x9a6a48, 'agave')); });
  floor(10.5, 4.4, 6.4, 5.2, () => home(b, { w: 4, h: 2.8, d: 4, color: 0xe8b898, eyes: [{ x: 0.9, y: 0, kind: 'door' }, { x: -0.8, y: 1, kind: 'shut', color: TONE.green }, { x: 0, y: 1, kind: 'slit', side: true }], top: 'line' }));
  // Galleries from one to the other: each step was cut from another tree.
  const steps = (a: P3, c: P3) => { const n = Math.round(Math.abs(c[1] - a[1]) / 0.3) + 6; for (let k = 0; k <= n; k++) { const t = k / n; b.at([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 0.04, a[2]], b.between(-0.05, 0.05), () => b.box(Math.abs(c[0] - a[0]) / n + 0.09, 0.09, 1.25 * b.between(0.94, 1.08), { ...WOOD, color: tinted(b, TONE.wood, 0.14) })); } for (const s of [-0.62, 0.62]) { timber(b, [a[0], a[1] + 0.9, a[2] + s], [c[0], c[1] + 0.9, a[2] + s], 0.08, 0.08, { ...WOOD, ghost: true }); timber(b, [a[0], a[1] - 0.16, a[2] + s * 0.8], [c[0], c[1] - 0.16, a[2] + s * 0.8], 0.14, 0.2, { ...DARK, ghost: true }); } };
  steps([-5.6, 2.5, 4.7], [-3.4, -1.2, 4.7]); steps([4.4, -1.2, 5.0], [7.4, 4.4, 5.0]);
  for (const [x, y] of [[-7, 2.4], [2, -1.3], [9, 4.3]]) b.at([x, y, 5.7], 0, () => tresses(b, 1.8, 2.6, { flower: 0.35 }));
  for (const [x, y, z] of [[-6.2, 5.0, 5.4], [-3.0, 1.4, 5.8], [7.6, 7, 5]] as P3[]) b.at([x, y - 2.5, z], 0, () => { timber(b, [0, 0, 0], [0, 2.6, 0], 0.12, 0.12, DARK); b.at([0, 2.5, 0.2], 0, () => lantern(b, 0.2, 1.1, 1.5, 9)); timber(b, [0, 2.52, -0.05], [0, 2.52, 0.25], 0.07, 0.07, IRON); });
  b.at([-13.2, 6.6, 0.5], 0, () => gibbet(b, 5.4, { chain: 0.9, r: 0.42, tall: 2.2 }));
  // Old cables that still hold everything: one for each house, from a shoe on its floor to a ring sealed in the rock.
  for (const [x, y, z, up] of [[-12.2, 2.5, 5.4, 11.4], [4.2, -1.2, 5.8, 10.6], [13.4, 4.4, 5.0, 13.2]]) moored(b, [x, y, z], x + (x > 9 ? 2.4 : 0.4), up);
  b.tube([[-5.8, 6.6, 5.2], [0, 6.1, 5.3], [7.4, 7.6, 5]], 0.02, 4, { color: 0x9a7448, kind: 'straw', ghost: true }); for (let k = 0; k < 8; k++) { const t = (k + 0.6) / 8.6, x = -5.8 + 13.2 * t; b.at([x, 6.55 + t * 1.0 - 1.3 * t * (1 - t) * 2 + 0.05, 5.24], 0, () => towel(b, 0.8, b.between(0.9, 1.4), b.pick([TONE.linen, TONE.linen, 0xdfe3e6, 0xe7c9b4]), b.pick([TONE.indigo, TONE.pale]))); }
}
/** A cable from a floor to the wall over it, `up` m high in the frame of the hanging houses: its ring is where the rock really is. */
function moored(b: Builder, foot: P3, x: number, up: number): void {
  const { at: [ox, oy, oz], yaw } = HANG, c = Math.cos(yaw), s = Math.sin(yaw), inside = (z: number) => gorge(ox + x * c + z * s, oy + up, oz - x * s + z * c, 'north') < 0;
  let z = 5; while (z > -9 && !inside(z)) z -= 0.05;
  const own: Look = { color: 0x3a3230, kind: 'metal', wear: 0.2 }, ring: P3 = [x, up, z + 0.32], way = Math.atan2(foot[2] - ring[2], foot[1] - ring[1]);
  // A block of lime around the pin, a plate, the ring.
  b.at([x, up, z], 0, () => { b.clay(ellipsoid(0.62, 0.62, 0.26).uneven(0.06, 0.4, 5, 2), { color: 0xe3cdb0, kind: 'plaster', wear: 0.2 }, { cell: 0.09, error: 0.012 }); b.at([0, 0, 0.22], 0, () => b.box(0.4, 0.4, 0.08, own)); });
  const loop = (at: P3, r: number) => b.tube(Array.from({ length: 13 }, (_, k): P3 => { const a = (k / 12) * Math.PI * 2; return [at[0], at[1] + Math.cos(a) * r, at[2] + Math.sin(a) * r]; }), 0.05, 6, own, false);
  loop(ring, 0.2); rope(b, [x, ring[1] + 0.2 * Math.cos(way), ring[2] + 0.2 * Math.sin(way)], [foot[0], foot[1] + 0.22, foot[2]], 0.06, 0.045, own);
  b.at(foot, 0, () => b.box(0.3, 0.34, 0.3, own)); loop([foot[0], foot[1] + 0.22, foot[2]], 0.13);
}
/** The road mender, on the way in: half in the rock; whatever falls on the road is sorted at the door, by size. It looks at the road. */
export function mender(b: Builder): void {
  home(b, { w: 6.4, h: 3.3, d: 4, color: 0xe3c08c, eyes: [{ x: 1.4, y: 0.05, w: 1.8, h: 2.4, kind: 'door', color: 0x8a5a34 }, { x: -1.6, y: 1, kind: 'shut', color: TONE.green }, { x: 0.3, y: 1.1, kind: 'slit', side: true }], top: 'lean', scars: 3, cell: 0.085 });
  b.at([-1.6, 2.6, 0.02], 0, () => { timber(b, [-0.9, 0, 0.2], [0.9, 0, 0.2], 0.1, 0.1, WOOD); });
  for (let k = 0; k < 5; k++) for (let j = 0; j <= k % 3; j++) { const r = 0.14 + k * 0.1; b.at([-3.9 - k * 0.75, j * r * 1.2, 0.5 + 0.1 * (j % 2)], k + j, () => boulder(b, r, { color: 0xb8573f, kind: 'rock' })); }
  b.at([-0.2, 0, 0.8], 0.2, () => barrel(b)); b.at([3.1, 0, 0.8], 0, () => crate(b, 0.7, 0.55, 0.5, () => heap(b, 0.6, 0.45, 0.1, [0x8fae3e, 0xe58a2e]))); b.at([3.9, 0, 0.6], 1, () => sack(b, 0.6));
  for (const [x, tilt] of [[0.3, 0.1], [0.55, -0.06]]) timber(b, [x, 0, 0.42], [x + tilt, 1.7, 0.08], 0.05, 0.05, { ...WOOD, ghost: true });
  main(b, [[4.6, 6.5, 0.1], [4.6, 1.2, 0.45], [6.4, 0.9, 0.5]], 0.28, { every: 1.7 }); b.at([4.6, 2.6, 0.78], 0, () => valve(b, 0.44, 0.25));
  // The trough: its water comes from the pipe; whoever goes down stops here.
  b.at([8.0, 0, 0.6], 0, () => { for (const [x, z, w, d] of [[0, 0.62, 3, 0.26], [0, -0.62, 3, 0.26], [-1.42, 0, 0.26, 1.2], [1.42, 0, 0.26, 1.2]]) b.at([x, 0, z], 0, () => stone(b, w, 0.62, d, { color: tinted(b, 0xe0bb95, 0.05), kind: 'stone', wear: 0.2 })); b.at([0, 0.44, 0], 0, () => b.box(2.7, 0.04, 1.1, { color: 0x5fb4b8, kind: 'water', ghost: true })); });
  tomatoes(b, [[-3.4, 0.4, 0.3], [-3.3, 1.5, 0.25], [-3.0, 2.5, 0.2]], { r: 0.4, fruits: 6 }); foliage(b, [{ at: [9.9, 0.3, 0.2], r: 0.6 }, { at: [10.5, 0.2, 0.5], r: 0.4 }], { leaf: 0.14, thick: 1.4, flower: 0.12 });
  b.at([1.4, 2.95, 0.5], 0, () => lantern(b, 0.2, 1, 1.2, 8)); timber(b, [1.4, 3.0, -0.1], [1.4, 3.0, 0.55], 0.07, 0.08, IRON);
}
/** The keeper of the arch, in the west: he hears the bridge. A tower no wider than its stairs. It looks at the road. */
export function keeper(b: Builder): void {
  home(b, { w: 3.4, h: 6.8, d: 3.6, color: 0xe3b872, eyes: [{ x: -0.6, y: 0.05, kind: 'door', color: TONE.pale }, { x: 0.6, y: 2.6, kind: 'slit' }, { x: -0.3, y: 4.8, kind: 'shut', color: TONE.pale }, { x: 0, y: 4.9, kind: 'shut', side: true, color: TONE.pale }], top: 'gable', balcony: [-0.3, 4.55, 2.0], scars: 3 });
  // A horn of copper as tall as he is, its mouth toward the arches.
  b.at([1.2, 5.2, 0.5], 0.9, () => b.at([0, 0, 0], 0, () => b.lathe([[0.05, 0], [0.09, 0.7], [0.2, 1.3], [0.62, 1.8], [0.6, 1.82], [0.16, 1.32]], 18, { color: TONE.copper, kind: 'copper', wear: 0.2 }), Math.PI / 2 - 0.25));
  b.at([2.5, 0, 0.7], 0, () => crate(b, 0.8, 0.6, 0.5, () => {})); b.at([-2.3, 0, 0.7], 0, () => pot(b, 0.3, 0.5, 0x9a6a48, 'agave')); b.at([3.3, 0, 0.6], 0, () => barrel(b));
}
export const HANGERS: Dweller[] = [{ who: 'beet', at: [-3.0, -1.2, 5.4], face: 0.2, act: 'watch' }, { who: 'onion', at: [2.6, -1.2, 5.3], face: 0.3, act: 'wave' }, { who: 'leek', at: [12, 4.4, 4.6], face: 0, act: 'sweep', holds: 'broom' }], ROADMEN: Dweller[] = [{ who: 'potato', at: [-2.4, 0, 1.6], face: -1.2, act: 'carry', holds: 'crate', size: 1.05 }], KEEPERS: Dweller[] = [{ who: 'garlic', at: [-0.3, 4.58, 0.6], face: 0.3, act: 'watch', size: 0.9 }];
