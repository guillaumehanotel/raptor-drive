import { adobe, boulder, stone, tinted, worn } from '../architecture/clay/masonry';
import { archway, box, fuse } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { basket, crate, foliage, heap, jug, lantern, main, pot, sack } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { beside } from './corniche';
import { barrel, DARK, decking, fruit, gibbet, IRON, leafDoor, railing, rope, shade, strut, timber, TONE, tomatoes, tresses, WOOD } from './kit';
import { along, EDGE } from './plan';

/** What one meets along the corniche, away from the Porch: something every fifteen or twenty metres, on one side at a time. */
const on = (b: Builder, x: number, off: number, draw: () => void, up = 0, turn = 0): void => { const { at, yaw } = beside(along(x), off, up); b.at(at, yaw + turn, draw); };
/** For what stands against the cliff: its front along +z, toward the road. */
const wall = (b: Builder, x: number, off: number, draw: () => void, up = 0, turn = 0): void => on(b, x, off, draw, up, turn);
const PALE: Look = { color: 0xe0bb95, kind: 'stone', wear: 0.2 };

/** A store in the rock: a front of lime, its door open on the cool, what is sold today before it. */
function store(b: Builder, color: number, door: number, cloth: number, goods: readonly number[]): void {
  const w = 5.2, h = 3.6;
  adobe(b, { look: { color, wear: 0.2 }, bare: { color: 0xc07a5c, kind: 'stone', wear: 0.12 }, reveal: { color: 0xb98268, wear: 0.2 }, soft: 0.1, chips: 5, cell: 0.085,
    bodies: [{ w, h, d: 2.6, at: [0, 0, -1.3], round: 0.5, batter: 0.24, worn: 1 }], cut: [box(3.4, 2.5, 1.7, 0.2).at(0.2, 0.02, -1.5)],
    holes: [{ flat: archway(1.15, 2.15), at: [-1, 0, 0], deep: 1.2, frame: [0.13, 0.06] }, { flat: archway(1.3, 1.2, 0, 0, 0.4), at: [1.0, 0.95, 0], deep: 1.2, frame: [0.12, 0.05] }], scars: [{ at: [2.1, 2.7, 0], size: 0.9, tall: 0.7 }, { at: [-2.2, 0.9, 0], size: 0.7, tall: 0.8 }] });
  b.at([-1, 0, -0.22], 0, () => leafDoor(b, 1.1, 2.1, door, 1.3));
  b.at([0.2, 0, -2.2], 0, () => { b.box(3.2, 2.4, 0.06, { color: 0x3a241c, kind: 'plain', ghost: true }); for (const y of [0.8, 1.45]) b.at([0.7, y, 0.2], 0, () => { b.box(1.5, 0.05, 0.3, WOOD); for (let k = 0; k < 4; k++) b.at([-0.55 + k * 0.36, 0.05, 0], k, () => jug(b, 0.22 + 0.05 * (k % 2), [0x9a9088, 0xb86a4a, 0x5f7f8a][k % 3])); }); }); b.lamp([0.3, 1.9, -1.3], 5, 0.9);
  b.at([0.95, 2.45, 0.02], 0, () => shade(b, 2.1, { out: 1.2, a: cloth, c: 0xead9b0 }));
  b.at([1, 0, 0.55], 0, () => { timber(b, [-0.9, 0.62, 0], [0.9, 0.62, 0], 0.62, 0.07, WOOD); for (const x of [-0.75, 0.75]) timber(b, [x, 0, 0], [x, 0.6, 0], 0.12, 0.4, DARK); b.at([-0.42, 0.66, 0], 0, () => crate(b, 0.6, 0.46, 0.2, () => heap(b, 0.5, 0.36, 0.085, goods))); b.at([0.42, 0.66, 0], 0, () => basket(b, 0.26, 0.2, () => heap(b, 0.34, 0.34, 0.08, [0x8fae3e, 0x6f9636]))); });
  b.at([-2.3, 0, 0.5], 0, () => pot(b, 0.36, 0.55, 0x9a5f42, 'agave')); b.at([2.5, 0, 0.45], 0, () => barrel(b)); b.at([-1.95, 1.9, 0.02], 0, () => { timber(b, [0, 0.4, -0.6], [0, 0.42, 0.55], 0.08, 0.09, IRON); timber(b, [0, 0.02, -0.4], [0, 0.38, 0.22], 0.06, 0.07, IRON); b.at([0, 0.38, 0.46], 0, () => lantern(b, 0.16, 1, 1, 7)); });
  b.at([0, h - 0.02, -0.5], 0, () => { foliage(b, [[-1.8, 0.42], [-1.1, 0.5], [-0.4, 0.4], [1.7, 0.44]].map(([x, r]) => ({ at: [x, 0.1, 0] as P3, r })), { leaf: 0.15, thick: 1.4, flower: 0.1 }); }); b.at([-1.3, h - 0.02, 0.12], 0, () => tresses(b, 1.6, 0.9));
}
/** A pipe along the rock that has wept for years at one joint, and the trough somebody put under it. */
function trough(b: Builder): void {
  main(b, [[-6, 3.1, -0.9], [-4.6, 2.9, -0.25], [4.4, 2.75, -0.25], [5.8, 3.4, -1.1]], 0.27, { every: 3, mended: 2 });
  for (const x of [-3.4, 0.9, 3.6]) { timber(b, [x, 2.42, -1.2], [x, 2.42, 0.1], 0.16, 0.16, DARK); timber(b, [x, 1.6, -0.8], [x, 2.36, 0], 0.13, 0.13, DARK); }
  for (const [x, z, w, d] of [[0, 0.95, 2.6, 0.24], [0, -0.1, 2.6, 0.24], [-1.2, 0.42, 0.24, 0.9], [1.2, 0.42, 0.24, 0.9]]) b.at([x, 0, z], 0, () => stone(b, w, 0.62, d, { ...PALE, color: tinted(b, PALE.color, 0.05) }));
  b.at([0, 0.5, 0.42], 0, () => b.box(2.3, 0.04, 0.9, { color: 0x5fb4b8, kind: 'water', ghost: true })); for (const x of [-0.08, 0.05]) b.tube([[x, 2.5, 0], [x * 1.4, 1.5, 0.12], [x * 1.2, 0.52, 0.16]], (t) => 0.02 * (1 - 0.4 * t), 5, { color: 0xbfe2e4, kind: 'glass', glow: 0.1, ghost: true });
  foliage(b, [{ at: [-1.6, 0.25, 0.2], r: 0.42 }, { at: [1.65, 0.2, 0.1], r: 0.36 }, { at: [0.5, 1.5, -0.45], r: 0.34 }, { at: [-0.2, 1.1, -0.4], r: 0.4 }, { at: [0.2, 1.9, -0.45], r: 0.3 }], { leaf: 0.13, thick: 1.6, low: 0x446a2c, high: 0x8fae3e });
  b.at([1.9, 0, 0.9], 0, () => { b.lathe([[0.17, 0], [0.22, 0.34], [0.2, 0.34], [0.16, 0.05], [0, 0.05]], 14, { color: 0x8a5a34, kind: 'wood', wear: 0.2 }); });
  for (const [x, z] of [[-2.3, 0.6], [-2.75, 0.2], [-2.5, 0.95]]) agave(b, x, z, 0.5);
}
const agave = (b: Builder, x: number, z: number, r: number): void => b.at([x, 0, z], x * 3, () => { const n = b.far ? 8 : 15; for (let k = 0; k < n; k++) b.blade([0, 0, 0], k * 2.4, 0.45 + (k / n) * 0.95, r * b.between(1.2, 1.6), r * 0.36, 0.35 - 0.2 * (k / n), 0x4f7f58, 0x9fbd78, 4); });
/** Under an old cloth tied with rope: what waits for the lift. */
function tarpaulin(b: Builder, w = 2.4, h = 1.35, d = 1.5): void {
  for (const x of [-0.5, 0.5]) b.at([x * w * 0.62, 0, 0], b.between(-0.06, 0.06), () => crate(b, w * 0.48, d * 0.8, h * 0.62));
  const shape = fuse(0.3, box(w * 0.55, h, d * 0.9, 0.1).at(-w * 0.2, 0.18, 0), box(w * 0.5, h * 0.74, d * 0.9, 0.1).at(w * 0.26, 0.18, 0.02), box(w * 1.02, h * 0.42, d * 1.04, 0.12).at(0, 0.2, 0)).uneven(0.07, 0.35, 5, 3);
  b.clay(shape, { color: 0xa9906a, kind: 'cloth', wear: 0.22 }, { cell: 0.075, error: 0.008 });
  for (const x of [-0.42, 0.02, 0.4]) { const tall = (x < 0.1 ? h : h * 0.74) + 0.24; b.tube([[x * w, 0.2, d * 0.56], [x * w, tall * 0.62, d * 0.54], [x * w, tall, d * 0.36], [x * w, tall + 0.03, 0], [x * w, tall, -d * 0.36], [x * w, 0.3, -d * 0.55]], 0.024, 6, { color: 0xc9a36a, kind: 'straw', ghost: true }); }
}
/** A niche in the rock, seven hubcaps that did not make the bend, a candle for each. */
function shrine(b: Builder): void {
  adobe(b, { look: { color: 0xf0dcc0, wear: 0.24 }, bare: { color: 0xc07a5c, kind: 'stone', wear: 0.12 }, soft: 0.08, chips: 4, cell: 0.07, bodies: [{ w: 1.7, h: 2.35, d: 1.2, at: [0, 0, -0.6], round: 0.3, batter: 0.16 }], holes: [{ flat: archway(1.0, 1.35), at: [0, 0.72, 0], deep: 0.5, frame: [0.12, 0.06] }] });
  const cap = (x: number, y: number, z: number, r: number, lean: number): void => b.at([x, y, z], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[r, 0], [r * 1.02, 0.03], [r * 0.8, 0.05], [r * 0.72, 0.025], [r * 0.34, 0.05], [r * 0.24, 0.085], [0, 0.09]], 20, { color: tinted(b, 0xb9b4aa, 0.1), kind: 'metal', wear: 0.26, ghost: true }), Math.PI / 2 - lean));
  cap(0, 1.4, -0.42, 0.26, 0.05); cap(-0.28, 1.0, -0.36, 0.2, 0.2); cap(0.28, 1.02, -0.36, 0.22, 0.16); cap(-0.62, 0.32, 0.1, 0.24, 0.35); cap(0.62, 0.3, 0.12, 0.27, 0.4); cap(0, 1.98, 0.07, 0.18, -0.02); cap(0.98, 0.24, -0.1, 0.22, 0.3);
  for (const x of [-0.3, -0.1, 0.12, 0.32]) b.at([x, 0.74, -0.12], 0, () => { b.lathe([[0.035, 0], [0.032, 0.12 + 0.1 * Math.abs(x)], [0, 0.13 + 0.1 * Math.abs(x)]], 8, { color: 0xf0e4c8, kind: 'plain', ghost: true }); b.at([0, 0.16 + 0.1 * Math.abs(x), 0], 0, () => b.lathe([[0, 0], [0.016, 0.02], [0, 0.07]], 6, { color: 0xffd27a, kind: 'lamp', glow: 1, ghost: true })); }); b.lamp([0, 1.1, 0.1], 3, 0.5);
  b.at([0.5, 0, 0.4], 0, () => pot(b, 0.16, 0.26, 0x9a5f42, 'flower')); b.at([-0.4, 0, 0.45], 0, () => pot(b, 0.13, 0.22, 0xb0704a, 'flower'));
}
/** Where the parapet stops: a floor of planks over the void, a bench, a cloth. In a frame that looks to the void along +z. */
function lookout(b: Builder, w = 3.4): void {
  const d = 1.9;
  b.at([0, 0, d / 2 - 0.35], 0, () => decking(b, w, d + 0.7, { joists: 3 })); for (const x of [-0.4, 0.4]) b.at([0, -0.2, -0.5], 0, () => strut(b, x * w, 2.3, d + 0.2, 0.2));
  railing(b, [[-w / 2 + 0.08, 0, -0.3], [-w / 2 + 0.08, 0, d - 0.1], [w / 2 - 0.08, 0, d - 0.1], [w / 2 - 0.08, 0, -0.3]], 0.95, 0.3);
  b.at([0, 0, 0.75], 0, () => { for (const x of [-0.6, 0.6]) timber(b, [x, 0, 0], [x, 0.42, 0], 0.3, 0.12, DARK); timber(b, [-0.95, 0.46, 0], [0.95, 0.46, 0], 0.4, 0.07, WOOD); });
  timber(b, [-w / 2 + 0.08, 0, d - 0.1], [-w / 2 + 0.08, 2.5, d - 0.1], 0.12, 0.12, DARK); timber(b, [-w / 2 + 0.08, 2.4, d - 0.1], [-w / 2 + 0.08, 2.45, d - 0.75], 0.08, 0.09, IRON); b.at([-w / 2 + 0.08, 2.42, d - 0.66], 0, () => lantern(b, 0.16, 1, 0.9, 7));
  b.at([w * 0.2, 0.03, d - 0.02], 0, () => tresses(b, 1.3, 1.4));
}
/** A hoist for whoever lives higher up: its arm in the rock, its rope, what goes up today. */
function hoist(b: Builder, high = 6.6): void {
  b.at([0, high, -0.7], 0, () => gibbet(b, 2.3, { chain: 0.35, r: 0.26, tall: 1.4 }));
  rope(b, [0, high - 0.9, 1.45], [0, 1.9, 1.45], 0, 0.022); rope(b, [0.12, high - 0.6, 1.45], [0.95, 0.9, 0.2], 0.05, 0.018); b.at([0, 1.25, 1.45], 0.3, () => basket(b, 0.38, 0.46, () => { for (let k = 0; k < 7; k++) fruit(b, [Math.cos(k * 2.4) * 0.17, 0.34 + 0.05 * (k % 2), Math.sin(k * 2.4) * 0.17], 0.11, 0xe58a2e); }));
  for (const a of [0, 2.1, 4.2]) rope(b, [Math.cos(a) * 0.36, 1.7, 1.45 + Math.sin(a) * 0.36], [0, 2.1, 1.45], 0, 0.014);
  b.at([0.95, 0, 0.15], 0, () => { timber(b, [0, 0, 0], [0, 1.1, 0], 0.14, 0.14, DARK); for (const y of [0.75, 0.95]) b.at([0, y, 0.09], 0, () => b.box(0.4, 0.05, 0.05, IRON)); });
}
/** Stones that came down one night: nobody could move the largest one, so the wall was built on again beside it. */
function fallen(b: Builder): void {
  b.clay(worn(b, box(2.1, 1.6, 1.5, 0.12).at(0, -0.3, 0, 0.3, 0.12, 0.1), { bites: 9, deep: 0.24, uneven: 0.05, nicks: 4 }), { color: 0xb8573f, kind: 'rock' }, { cell: 0.1, error: 0.012 });
  for (const [x, z, r] of [[1.6, 0.5, 0.4], [-1.5, 0.6, 0.3], [2.2, 0.1, 0.24], [-1.9, 0.1, 0.2]]) b.at([x, 0, z], x, () => boulder(b, r, { color: tinted(b, 0xb8573f, 0.1), kind: 'rock' }));
}
/** Wood that has come a long way: trunks, planks, the horse to saw them. */
function woodpile(b: Builder): void {
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5 - row; k++) b.at([-1.4, 0.17 + row * 0.29, -0.6 + (k + row / 2) * 0.32], 0, () => b.tube([[0, 0, 0], [2.3 + b.between(-0.15, 0.2), b.between(-0.03, 0.03), 0]], b.between(0.13, 0.17), 9, { color: tinted(b, 0x8a5c3c, 0.12), kind: 'wood', wear: 0.12 }));
  for (const x of [-1.5, 1.05]) timber(b, [x, 0, 1.1], [x + 0.05, 1.05, 0.75], 0.09, 0.09, DARK);
  b.at([1.9, 0, 0.7], 0.3, () => { for (const x of [-0.4, 0.4]) for (const s of [-1, 1]) timber(b, [x, 0, s * 0.32], [x, 0.95, -s * 0.16], 0.08, 0.08, DARK); timber(b, [-0.8, 0.72, 0], [0.9, 0.74, 0.02], 0.2, 0.2, { ...WOOD, color: 0x9a6a44 }); });
}
/** A gap of the parapet closed with a rope and rags. */
function roped(b: Builder, long: number): void { for (const s of [-0.5, 0, 0.5]) timber(b, [s * long, -0.1, 0], [s * long + 0.03, 1.02, 0], 0.11, 0.11, DARK); for (const y of [0.9, 0.5]) for (const s of [-1, 1]) rope(b, [0, y, 0], [s * long * 0.5, y, 0], 0.07, 0.02); for (const s of [-0.36, -0.14, 0.2, 0.4]) b.at([s * long, 0.82, 0.01], b.between(-0.3, 0.3), () => b.slab([[-0.09, 0], [0.09, 0], [0.05, -0.34], [-0.06, -0.3]], 0.012, { color: b.pick([TONE.red, TONE.indigo, TONE.cream]), kind: 'cloth', ghost: true })); }

/** Toward the evening, from the landing to the keeper and beyond. */
export function west(b: Builder): void {
  wall(b, -52.5, 4.7, () => trough(b));
  on(b, -57, -EDGE + 0.2, () => lookout(b), 0.04);
  wall(b, -64.5, 4.75, () => store(b, 0xeccb9a, TONE.indigo, 0xb8553a, [0xd8432b, 0xe58a2e]));
  wall(b, -71.5, 4.9, () => shrine(b)); on(b, -76, -EDGE + 0.4, () => roped(b, 4)); for (const [x, off] of [[-68.2, 4.6], [-68.9, 4.9], [-69.3, 4.5]]) on(b, x, off, () => agave(b, 0, 0, 0.55));
  wall(b, -92, 4.7, () => hoist(b)); wall(b, -95.2, 4.35, () => tarpaulin(b)); on(b, -101, 3.8, () => fallen(b), 0, 0.4); on(b, -107, -EDGE + 0.4, () => roped(b, 3.4));
}
/** Toward the morning, up the first climb. */
export function east(b: Builder): void {
  wall(b, 14.6, 4.4, () => tarpaulin(b, 2.1, 1.2, 1.3)); wall(b, 17.2, 4.6, () => { barrel(b); b.at([0.7, 0, -0.1], 0, () => sack(b, 0.62)); });
  wall(b, 21.5, 4.9, () => shrine(b)); on(b, 42.5, -EDGE + 0.2, () => lookout(b, 2.8), 0.04);
  wall(b, 47.5, 4.75, () => store(b, 0xe6b98e, TONE.green, TONE.indigo, [0x6a3a86, 0xe58a2e]), 0, 0.02);
  for (const [x, off] of [[53.2, 4.5], [53.9, 4.8], [54.4, 4.4], [55, 4.8]]) on(b, x, off, () => agave(b, 0, 0, 0.6)); wall(b, 59.5, 4.5, () => woodpile(b)); on(b, 66, 3.9, () => fallen(b), 0, 1);
  wall(b, 25.6, 4.5, () => tomatoes(b, [[0, 0.3, 0], [0.2, 1.2, -0.1], [-0.1, 2.1, -0.2], [0.3, 2.8, -0.3]], { r: 0.42, fruits: 8 }));
}
/** In the frame of a place of the road, against the cliff or over the void. */
export const WAYFARERS: { x: number; off: number; folk: readonly Dweller[] }[] = [
  { x: -52.5, off: 4.7, folk: [{ who: 'beet', at: [1.5, 0, 1.75], face: Math.PI + 0.4, act: 'water', holds: 'watering' }] },
  { x: -57, off: -EDGE + 0.2, folk: [{ who: 'pear', at: [-0.45, 0.04, 0.8], face: 0.35, act: 'chat' }, { who: 'garlic', at: [0.5, 0.04, 0.8], face: -0.35, act: 'hark', size: 0.95 }] },
  { x: -64.5, off: 4.75, folk: [{ who: 'tomato', at: [1, 0, -0.75], face: 0, act: 'serve' }, { who: 'leek', at: [0.5, 0, 1.7], face: Math.PI + 0.2, act: 'haggle' }, { who: 'onion', at: [1.7, 0, 1.75], face: Math.PI - 0.5, act: 'laugh' }] },
  { x: -92, off: 4.7, folk: [{ who: 'potato', at: [1.1, 0, 1.0], face: 2.6, act: 'haul' }, { who: 'carrot', at: [-1, 0, 2.1], face: 1.2, act: 'wave', size: 0.75 }] },
  { x: 42.5, off: -EDGE + 0.2, folk: [{ who: 'mushroom', at: [0.1, 0.04, 0.8], face: 0.2, act: 'doze' }] },
  { x: 47.5, off: 4.75, folk: [{ who: 'aubergine', at: [1, 0, -0.75], face: 0, act: 'counter' }, { who: 'pumpkin', at: [0.9, 0, 1.8], face: Math.PI, act: 'scoff' }] },
  { x: 59.5, off: 4.5, folk: [{ who: 'beet', at: [1.9, 0, 1.4], face: Math.PI, act: 'wrench', holds: 'wrench' }] },
];
