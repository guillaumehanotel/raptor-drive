import { chimney, stone, tinted, vigas } from '../architecture/clay/masonry';
import { archway, box, cylinder, rect, type Flat, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { awning, crate, door, HUE, lantern, plaque, sash, shelf, shutters, sill, timber } from '../quarter/fittings';
import { bolt, chair, drum, stool, table, TAU, tin, tool, tyre } from '../quarter/parts-a';
import { bench, walls } from '../quarter/parts-b';
import { swept } from './earth';
import { PLACE } from './site';
import { BAND, iron, LIME, oak, paint, panes } from './station';
import { coupling, drop } from './works';

/** Those who live round the station: a mender, a man who counts, three houses. Each front at z = 0 of its own frame. */
export const HOMES = {
  josette: { at: [1.2, -11.9], yaw: -0.1 }, depot: { at: [30.6, -0.4], yaw: -0.5 }, stairs: { at: [-25.6, -7.2], yaw: 0.5 }, tall: { at: [18.9, -17.6], yaw: -0.35 }, low: { at: [-10.6, -16.6], yaw: 0.12 },
} as const satisfies Record<string, { at: P2; yaw: number }>;
export function into(b: Builder, home: keyof typeof HOMES, draw: () => void): void { const { at: [x, z], yaw } = HOMES[home]; b.at([x, swept(x, z - 1), z], yaw, draw); }
export interface Opening { x: number; y: number; w: number; h: number; round?: boolean; bars?: [number, number]; shut?: [number, number]; color?: number; lit?: number }
const flat = ({ w, h, round }: Opening): Flat => (round ? archway(w, h, 0, 0, w * 0.38) : rect(w, h, 0, h / 2, 0.04));
/** Its windows, set back in the wall: pane, sill, shutters. */
export function windows(b: Builder, list: readonly Opening[], z = 0): void {
  for (const { x, y, w, h, round, bars, shut, color = 0x4f7f80, lit = 0.55 } of list) {
    b.at([x, y, z - 0.24], 0, () => sash(b, w - 0.02, h - 0.02, { lit, bars: bars ?? [2, 2], round: round ? w * 0.38 : 0 })); b.at([x, y, z], 0, () => sill(b, w, 0.38, { color: 0xc49a72, kind: 'stone' }));
    if (shut) b.at([x, y, z + 0.015], 0, () => shutters(b, w, h, color, shut));
  }
}
const ROSE: Look = { color: 0xd9a183, wear: 0.24 }, OCHRE: Look = { color: 0xd8ae6c, wear: 0.24 }, CHALK: Look = { color: LIME, wear: 0.24 }, foot = (color: number): { h: number; look: Look; out: number } => ({ h: 0.62, look: { color, wear: 0.3 }, out: 0.05 });

/** Josette mends what the wind tears. Her window is wide because thread is thin. */
const J: Opening[] = [{ x: 2.05, y: 2.75 + 0.75, w: 0.95, h: 1.1, round: true, shut: [0.15, 0.25], color: 0xa8452f }, { x: -1.3, y: 3.5, w: 0.95, h: 1.1, round: true, shut: [0.3, 0.1], color: 0xa8452f }];
export function josette(b: Builder): void {
  into(b, 'josette', () => {
    const front = { x: -1.0, y: 0.8, w: 2.9, h: 1.65 };
    walls(b, {
      look: ROSE, foot: foot(0x9c4f36), reveal: { color: 0xe6d3ae }, soft: 0.06, chips: 6, cell: 0.085,
      bodies: [{ w: 6.4, h: 5.35, d: 5.2, at: [0, 0, -2.6], parapet: [0.36, 0.3], batter: 0.14, round: 0.4 }, { w: 2.5, h: 2.7, d: 3.6, at: [-4.1, 0, -2.6], parapet: [0.28, 0.26], batter: 0.1, round: 0.35 }],
      holes: [{ flat: archway(front.w, front.h, 0, 0, 0.45), at: [front.x, front.y, 0], deep: 0.8 }, { flat: archway(1.0, 2.15, 0, 0, 0.5), at: [1.75, 0.03, 0], deep: 0.3, frame: [0.1, 0.05] }, ...J.map((one) => ({ flat: flat(one), at: [one.x, one.y, 0] as P3, deep: 0.26, frame: [0.09, 0.04] as [number, number] })), { flat: rect(0.8, 0.9, 0, 0.45, 0.04), at: [-4.1, 1.1, -0.8], deep: 0.26 }],
      cut: [box(4.6, 2.5, 4.0, 0.15).at(-0.4, 0.05, -2.5)], more: [box(6.7, 0.16, 0.3, 0.06).at(0, 2.95, 0.03)], scars: [{ at: [2.8, 1.5, 0], size: 0.8, tall: 0.7 }, { at: [-2.7, 3.3, 0], size: 0.7, tall: 0.5 }],
    }, [{ in: box(4.66, 2.55, 4.06, 0.15).at(-0.4, 0, -2.5), look: { color: 0xb7a083, wear: 0.3 } }]);
    windows(b, J); b.at([1.75, 0.03, -0.24], 0, () => door(b, 0.96, 2.1, 0x47737a)); b.at([1.75, 0, 0.26], 0, () => b.box(1.4, 0.13, 0.5, { color: 0xc49a72, kind: 'stone', bevel: 0.03 })); b.at([-4.1, 1.1, -1.04], 0, () => sash(b, 0.8, 0.9));
    b.at([front.x, front.y, -0.02], 0, () => { for (const s of [-1, 1]) timber(b, [s * 0.48, 0, -0.3], [s * 0.48, 1.65, -0.3], 0.07, 0.07, oak()); timber(b, [-1.4, 1.12, -0.3], [1.4, 1.12, -0.3], 0.07, 0.07, oak()); b.at([0, -0.05, -0.1], 0, () => b.box(3.0, 0.09, 0.62, oak(0x9a6a42))); });
    b.at([0, 5.05, 0.02], 0, () => vigas(b, 5.4, 6, 0.36, 0.075));
    // Inside: her table, the machine with its wheel, cloth in rolls to the ceiling.
    b.at([-0.7, 0.05, -1.5], 0.1, () => { table(b, 1.9, 0.75, 0.78, 0x8a5f3f); b.at([-0.3, 0.78, 0], 0, () => { b.box(0.5, 0.06, 0.24, { ...oak(0x5c3a28), bevel: 0.02 }); b.tube(curve([[0.18, 0.05, 0], [0.18, 0.3, 0], [0.05, 0.34, 0], [-0.17, 0.3, 0], [-0.19, 0.08, 0]], 14), 0.035, 8, iron(0x2f2a30, 0.05)); b.at([0.24, 0.22, 0], Math.PI / 2, () => b.tube(Array.from({ length: 15 }, (_, k) => [Math.sin((k / 14) * TAU) * 0.09, Math.cos((k / 14) * TAU) * 0.09, 0] as P3), 0.014, 6, iron(HUE.brass, 0.05), false)); }); b.at([0.35, 0.8, 0.05], 0.2, () => cloth(b, 0.9, 0.5, 0xb8432f, 0xe9dcc0)); });
    b.at([-0.7, 0.05, -2.4], 0.3, () => chair(b, 0x47737a));
    for (let row = 0; row < 3; row++) { b.at([-0.6, 0.55 + row * 0.62, -4.15], 0, () => shelf(b, 3.6, 0.45)); for (let k = 0; k < 8; k++) b.at([-2.2 + k * 0.45, 0.68 + row * 0.62, -3.95], 0, () => b.at([0, 0, 0], 0, () => bolt(b, 0.42, 0.1, tinted(b, b.pick([0xb8432f, 0xd9a441, 0x4f8a8c, 0xe2d2ae, 0x8a4a62, 0x6f8a58])), 0xe9dcc0), Math.PI / 2)); }
    b.at([-0.7, 2.45, -1.6], 0, () => lantern(b, 0.45, 1, 1.2, 5));
    // Rolled awnings against the wall: each has a name on a tag, and nobody has come.
    for (const [x, long, color, lean] of [[2.75, 2.5, 0xb8432f, 0.16], [2.98, 2.1, 0x4f8a8c, 0.2], [3.22, 2.3, 0xd9a441, 0.13]] as const) b.at([x, 0, 0.55], 0, () => b.at([0, 0, 0], 0, () => { b.lathe([[0.02, 0], [0.11, 0.02], [0.12, 0.3], [0.11, long - 0.2], [0.09, long], [0, long]], 12, { color, kind: 'cloth', wear: 0.4 }); for (const y of [0.5, long - 0.5]) b.tube(Array.from({ length: 13 }, (_, k) => [Math.sin((k / 12) * TAU) * 0.128, y, Math.cos((k / 12) * TAU) * 0.128] as P3), 0.012, 5, { color: 0xc9a66a, kind: 'straw', ghost: true }, false); b.at([0.02, long - 0.62, 0.13], 0, () => b.slab(rectangle(0.1, 0.15), 0.006, paint(0xefe2c6))); }, -lean));
    b.at([-1.0, 2.78, 0.14], 0, () => { b.at([0, 0, 0], 0, () => plaque(b, 1.5, 0.52, 0x47737a, [], HUE.ivory, 'plain')); b.at([-0.1, 0, 0.06], 0, () => { b.tube([[-0.5, -0.12, 0], [0.42, 0.13, 0]], (t) => 0.02 * (1 - t) + 0.004, 6, iron(0xefe0c0, 0)); b.tube(curve([[-0.47, -0.1, 0.01], [-0.2, 0.17, 0.01], [0.05, -0.14, 0.01], [0.3, -0.05, 0.01], [0.55, -0.16, 0.01]], 16), 0.009, 5, paint(0xd24a35)); }); });
  });
}
/** Cloth thrown over an edge, striped. */
export function cloth(b: Builder, w: number, d: number, color: number, band: number): void { b.sheet((u, v) => { const t = v * 1.6, out = Math.min(1, t); return [(0.5 - u) * w + 0.03 * Math.sin(v * 7), 0.02 + 0.015 * Math.sin(u * 13) - Math.max(0, t - 1) * 0.55, (out - 0.5) * d + 0.02 * Math.sin(u * 17) * v]; }, 14, 12, 0.012, { color, kind: 'cloth', ghost: true }, undefined, (u) => (Math.floor(u * 9) % 2 ? band : color)); }

/** Gilbert's stock: a roof of tin, and under it eleven years of things counted every evening. */
export function depot(b: Builder): void {
  into(b, 'depot', () => {
    walls(b, { look: { color: 0xf0e4cc, wear: 0.2 }, foot: { h: 0.9, look: { color: BAND, wear: 0.3 }, out: 0.05 }, soft: 0.06, chips: 6, cell: 0.09, bodies: [{ w: 8.2, h: 3.0, d: 0.5, at: [0, 0, -4.6], batter: 0, round: 0.12, worn: 0.12 }, { w: 0.5, h: 2.9, d: 4.6, at: [3.85, 0, -2.5], batter: 0, round: 0.12, worn: 0.14 }, { w: 2.5, h: 2.6, d: 2.4, at: [-3.0, 0, -3.5], batter: 0.05, round: 0.25 }], holes: [{ flat: rect(0.85, 1.95, 0, 0.98, 0.04), at: [-3.0, 0.02, -2.3], deep: 0.25 }, { flat: rect(0.7, 0.7, 0, 0.35, 0.04), at: [-1.75, 1.2, -3.4], yaw: Math.PI / 2, deep: 0.22 }], scars: [{ at: [1.5, 1.2, -4.35], size: 1, tall: 0.8 }] });
    // The mark of the relay on its outer wall: the first one that whoever comes across the salt can read.
    for (const [x, y, r] of [[-0.95, 1.5, 0.3], [0, 1.72, 0.4], [0.95, 1.5, 0.3]] as const) b.at([4.11, y, -2.5 - x], Math.PI / 2, () => b.slab(drop(r), 0.015, { color: 0x1f8794, kind: 'plain', wear: 0.25, ghost: true, front: true, bevel: 0.004 }));
    b.at([-3.0, 0.02, -2.5], 0, () => door(b, 0.82, 1.92, 0x6f8a58, { arch: 0 }));
    for (const x of [-3.7, 0, 3.7]) { timber(b, [x, 0, 0], [x, 2.75, 0], 0.17, 0.17, { ...oak(0x7a5238), ghost: false }); b.at([x, 0, 0], 0, () => b.box(0.42, 0.3, 0.42, { color: 0xc9ad80, kind: 'stone', bevel: 0.04 })); timber(b, [x, 2.1, 0], [x + (x > 0 ? -0.7 : 0.7), 2.75, 0], 0.09, 0.09, oak()); }
    timber(b, [-4.1, 2.82, 0], [4.1, 2.82, 0], 0.17, 0.2, oak(0x7a5238)); for (const x of [-3.7, -1.85, 0, 1.85, 3.7]) timber(b, [x, 2.95, 0.5], [x, 3.12, -4.8], 0.1, 0.14, oak());
    for (let k = 0; k < 4; k++) b.at([0, 0, 0], 0, () => tin(b, (u, v) => [(-4.3 + k * 2.13) + (1 - u) * 2.2, 3.06 + 0.02 * (k % 2) + 0.17 * v + (k === 2 ? 0.05 * Math.sin(v * 3) : 0), 0.72 - v * 5.7], [10, 6]));
    // Pipes by their width, on their racks; valves on nails; the desk where the book is.
    for (const y of [0.35, 1.0, 1.6, 2.15]) for (let k = 0; k < 5 - (y > 1.5 ? 2 : 0); k++) { const r = 0.16 - y * 0.045; b.tube([[-1.2 + b.between(-0.1, 0.1), y + r, -4.1 + k * r * 2.1], [3.4 + b.between(-0.3, 0), y + r, -4.1 + k * r * 2.1]], r, 12, iron(b.pick([LEADS[0], LEADS[1], LEADS[2]]), 0.35), false); }
    for (const x of [-0.9, 1.1, 3.0]) { timber(b, [x, 0, -4.15], [x, 2.6, -4.15], 0.09, 0.09, oak()); for (const y of [0.3, 0.95, 1.55, 2.1]) timber(b, [x, y, -4.25], [x, y, -2.95 - y * 0.2], 0.08, 0.08, oak()); }
    b.at([2.6, 0, -1.4], -0.3, () => { table(b, 1.1, 0.6, 0.8, 0x7a5238); b.at([-0.1, 0.8, 0.02], 0.15, () => { for (const s of [-1, 1]) b.sheet((u, v) => [s * 0.01 + (0.5 - u) * 0.24 + s * 0.12, 0.012 + 0.022 * Math.sin((s > 0 ? u : 1 - u) * Math.PI), (v - 0.5) * 0.32], 6, 2, 0.01, paint(0xefe2c6)); }); b.at([0.36, 0.8, -0.1], 0, () => b.lathe([[0.03, 0], [0.035, 0.05], [0.015, 0.06]], 10, paint(0x2f3f5a))); });
    b.at([2.6, 0, -2.1], 0.2, () => stool(b, 0.46, 0.17, 0x7a5238)); b.at([0.6, 2.75, -1.4], 0, () => lantern(b, 0.35, 1.1, 1.1, 7));
    for (const [x, z, h, w] of [[-1.3, -0.9, 0.7, 0.9], [-1.25, -0.95, 1.3, 0.7], [-2.3, -1.2, 0.62, 0.85], [3.1, 0.6, 0.6, 0.8]] as const) b.at([x, h - 0.62, z], x * 2, () => crate(b, w, 0.7, 0.6, undefined, 0x9a6a42));
    b.at([1.1, 0, 0.75], 0.3, () => drum(b, 0x4f7f80)); b.at([1.72, 0, 0.9], 0, () => drum(b, 0xa8452f)); b.at([-4.3, 0.36, 0.35], 1.3, () => tyre(b, 0.37, 0.24), 1.2);
    b.at([-3.0, 2.12, -2.24], 0, () => plaque(b, 0.5, 0.34, 0xe6d3ae, [], 0x3a2418, 'plain'));
    for (let k = 0; k < 26; k++) b.at([3.55, 0.75 + Math.floor(k / 9) * 0.32, -3.9 + (k % 9) * 0.22 + (k % 5 === 4 ? -0.02 : 0)], -Math.PI / 2, () => b.slab(rectangle(0.02, 0.2), 0.006, paint(0x5c3a28)), 0, k % 5 === 4 ? 1.1 : 0.05); // the days, five by five
  });
  crates(b);
}
const LEADS = [0x5f6f74, 0x8a5a3c, 0x77877c] as const;
/** What he had taken out to count again: the open crate is the good one. */
function crates(b: Builder): void {
  const [x, z] = PLACE.crates;
  b.at([x, swept(x, z), z], 0.4, () => {
    b.at([0, 0, 0], 0, () => crate(b, 1.25, 0.95, 0.66, () => { b.at([0, 0.35, 0], 0, () => { for (let k = 0; k < 40; k++) { const a = k * 2.4, r = b.between(0.1, 0.5); b.blade([Math.sin(a) * r, 0, Math.cos(a) * r * 0.75], a, b.between(0.1, 0.9), 0.3, 0.02, 0.5, 0xb59a5e, 0xd9c080, 2); } }); }, 0xa5733f));
    b.at([1.25, 0, 0.25], 0.3, () => { crate(b, 0.85, 0.75, 0.6); b.at([0.05, 0.62, 0], 0.4, () => crate(b, 0.7, 0.6, 0.5, undefined, 0x8a5f3f)); });
    b.at([-1.15, 0, 0.5], -0.25, () => crate(b, 0.75, 0.65, 0.45, () => { for (let k = 0; k < 5; k++) b.at([-0.22 + k * 0.11, 0.3, 0], 0, () => b.tube([[0, 0, -0.24], [0, 0.05, 0.24]], 0.05, 9, iron(LEADS[k % 3], 0.4), false)); }));
    b.at([-0.75, 0, -0.75], 0.9, () => b.at([0, 0.62, 0], 0, () => { b.slab(rectangle(1.2, 0.95), 0.04, oak(0x9a6a42)); }, -1.25));
  });
}
/** The one that is in its crate. */
export function spare(b: Builder): void { const [x, z] = PLACE.crates; b.at([x, 0.9, z], 0.9, () => coupling(b), 0, 0.14, 0.55); }

/** A house with its stairs outside; the people above and the people below have not spoken since a story of a hen. */
const A: Opening[] = [{ x: 1.35, y: 0.95, w: 1.05, h: 1.2, shut: [0.2, 0.35], color: 0x3f7276 }, { x: 1.35, y: 3.75, w: 1.0, h: 1.25, round: true, shut: [0.1, 0.3], color: 0x3f7276 }];
export function stairHouse(b: Builder): void {
  into(b, 'stairs', () => {
    walls(b, {
      look: OCHRE, foot: foot(0x9c5a3a), reveal: { color: 0xe6d3ae }, soft: 0.07, chips: 7, cell: 0.09, bodies: [{ w: 5.4, h: 5.75, d: 5.4, at: [0.4, 0, -2.7], parapet: [0.4, 0.3], batter: 0.16, round: 0.45 }, { w: 2.4, h: 4.1, d: 3.0, at: [4.1, 0, -3.4], parapet: [0.3, 0.26], batter: 0.1, round: 0.35 }],
      holes: [...A.map((one) => ({ flat: flat(one), at: [one.x, one.y, 0] as P3, deep: 0.26, frame: [0.09, 0.04] as [number, number] })), { flat: archway(1.0, 2.1, 0, 0, 0.5), at: [-0.75, 0.02, 0], deep: 0.32, frame: [0.1, 0.05] }, { flat: archway(0.95, 2.0, 0, 0, 0.45), at: [-0.95, 3.0, 0], deep: 0.3 }, { flat: rect(0.8, 0.9, 0, 0.45, 0.04), at: [4.1, 1.2, -1.9], deep: 0.25 }],
      scars: [{ at: [2.4, 2.6, 0], size: 0.9, tall: 0.7 }, { at: [-1.7, 1.6, 0], size: 0.6, tall: 0.6 }],
    });
    windows(b, A); b.at([-0.75, 0.02, -0.26], 0, () => door(b, 0.96, 2.06, 0xa5472f)); b.at([-0.95, 3.0, -0.24], 0, () => door(b, 0.92, 1.95, 0x3f7276)); b.at([4.1, 1.2, -2.13], 0, () => sash(b, 0.8, 0.9));
    // The stairs go up along the front, from the left, onto a landing held by a post.
    for (let k = 0; k < 16; k++) b.at([-6.05 + k * 0.29, 0, 0.72], 0, () => stone(b, 0.33, 0.185 * (k + 1), 1.0, { color: tinted(b, k % 3 ? 0xd3a76a : 0xc99d64, 0.05), kind: 'plaster', wear: 0.2 }, { round: 0.03, bites: 2 }, { cell: 0.11, error: 0.012 }));
    b.at([-0.75, 2.78, 0.72], 0, () => b.box(1.9, 0.2, 1.15, { color: 0xb98a5c, kind: 'stone', bevel: 0.03 })); for (const x of [-1.55, 0.1]) timber(b, [x, 0, 1.12], [x, 2.8, 1.12], 0.15, 0.15, { ...oak(), ghost: false });
    rail(b, [[-6.0, 0.95, 1.2], [-1.65, 3.8, 1.2], [0.15, 3.85, 1.2], [0.15, 3.85, 0.1]], 0.95);
    b.at([0.4, 5.42, 0.02], 0, () => vigas(b, 4.6, 5, 0.36, 0.08)); b.at([1.9, 5.4, -3.6], 0.1, () => chimney(b, 1.2, 0.6, { color: OCHRE.color }));
  });
}
export function rail(b: Builder, line: P3[], h: number): void {
  b.tube(line, 0.035, 7, iron(0x4c4038, 0.35)); for (let k = 1; k < line.length; k++) { const [a, c] = [line[k - 1], line[k]], long = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(1, Math.round(long / 0.24)); for (let j = 0; j <= n; j++) { const t = j / n, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t, z = a[2] + (c[2] - a[2]) * t; b.tube([[x, y - h, z], [x, y, z]], j % 5 ? 0.012 : 0.026, 5, iron(0x4c4038, 0.35)); } }
}
/** The tall one, with a room at the top from which one sees who comes: nobody. */
const T: Opening[] = [{ x: -1.25, y: 1.0, w: 0.95, h: 1.25, shut: [0.15, 0.15], color: 0x6f8a58 }, { x: -1.2, y: 3.75, w: 0.9, h: 1.3, round: true, shut: [0.3, 0.1], color: 0x6f8a58 }, { x: 1.15, y: 3.75, w: 0.9, h: 1.3, round: true, shut: [0.1, 0.2], color: 0x6f8a58 }, { x: -0.1, y: 6.75, w: 1.6, h: 1.1, bars: [4, 2] }];
export function tallHouse(b: Builder): void {
  into(b, 'tall', () => {
    walls(b, { look: { color: 0xe0c3a6, wear: 0.24 }, foot: foot(0x5f7f78), reveal: { color: 0xc98d6c }, soft: 0.07, chips: 7, cell: 0.095, bodies: [{ w: 5.2, h: 6.2, d: 5.0, at: [0, 0, -2.5], parapet: [0.42, 0.3], batter: 0.18, round: 0.4 }, { w: 3.2, h: 8.6, d: 3.2, at: [-0.1, 0, -2.0], parapet: [0.3, 0.26], batter: 0.3, round: 0.4 }], holes: [...T.map((one, k) => ({ flat: flat(one), at: [one.x, one.y, k === 3 ? -0.55 : 0] as P3, deep: 0.26, frame: [0.09, 0.04] as [number, number] })), { flat: archway(1.05, 2.2, 0, 0, 0.52), at: [1.05, 0.02, 0], deep: 0.32, frame: [0.12, 0.06] }], more: [box(5.5, 0.17, 0.32, 0.06).at(0, 3.05, 0.02)], scars: [{ at: [0.1, 2.4, 0], size: 0.7, tall: 0.6 }, { at: [2.1, 5.2, 0], size: 0.9, tall: 0.7 }] });
    windows(b, T.slice(0, 3)); b.at([-0.1, 6.75, -0.8], 0, () => sash(b, 1.6, 1.1, { bars: [4, 2] })); b.at([1.05, 0.02, -0.26], 0, () => door(b, 1.0, 2.15, 0xa8452f, { pane: true })); b.at([1.05, 0, 0.26], 0, () => b.box(1.5, 0.14, 0.5, { color: 0xc49a72, kind: 'stone', bevel: 0.03 }));
    b.at([-0.1, 8.5, -1.8], 0, () => { b.sheet((u, v) => { const a = (1 - u) * TAU, r = 0.05 + v * 2.35; return [Math.sin(a) * r, 1.15 - 1.05 * v ** 1.3, Math.cos(a) * r]; }, 32, 7, 0.06, { color: 0x79ab97, kind: 'copper', wear: 0.35 }, { color: 0x8a4a2e, kind: 'copper' }, (u, v) => (Math.sin(u * 63) > 0.93 ? 0x5b8f80 : Math.sin(u * 17 + v * 5) > 0.88 ? 0xa5633c : 0x79ab97)); b.at([0, 1.1, 0], 0, () => b.lathe([[0.1, 0], [0.05, 0.15], [0.09, 0.3], [0.02, 0.45], [0.012, 0.95], [0, 0.96]], 9, iron(HUE.brass, 0.2))); });
    b.at([1.95, 5.8, 0.02], 0, () => vigas(b, 1.0, 2, 0.34, 0.075)); b.at([-1.95, 5.8, 0.02], 0, () => vigas(b, 1.0, 2, 0.34, 0.075));
  });
}
const C: Opening[] = [{ x: 1.7, y: 0.9, w: 1.1, h: 1.15, round: true, shut: [0.2, 0.2], color: 0xb98a3c }, { x: -1.95, y: 0.9, w: 1.1, h: 1.15, round: true, shut: [0.4, 0.1], color: 0xb98a3c }];
export function lowHouse(b: Builder): void {
  into(b, 'low', () => {
    walls(b, { look: CHALK, foot: foot(0x8a5a72), reveal: { color: 0xd9b382 }, soft: 0.08, chips: 6, cell: 0.09, bodies: [{ w: 6.6, h: 3.3, d: 5.2, at: [0, 0, -2.6], parapet: [0.34, 0.3], batter: 0.14, round: 0.6 }], holes: [...C.map((one) => ({ flat: flat(one), at: [one.x, one.y, 0] as P3, deep: 0.26, frame: [0.09, 0.04] as [number, number] })), { flat: archway(1.05, 2.1, 0, 0, 0.52), at: [-0.1, 0.02, 0], deep: 0.34, frame: [0.12, 0.05] }], more: [dome(1.5, 3.05, -2.8)], scars: [{ at: [2.8, 2.2, 0], size: 0.8, tall: 0.6 }] });
    windows(b, C); b.at([-0.1, 0.02, -0.28], 0, () => door(b, 1.0, 2.05, 0x8a4a62)); b.at([0, 2.95, 0.02], 0, () => vigas(b, 5.6, 6, 0.4, 0.08)); b.at([-2.2, 3.1, -3.6], 0, () => chimney(b, 1.0, 0.55, { color: LIME }));
    b.at([0.95, 0, 0.42], 0, () => bench(b, 1.3, 0.42, 0.36));
  });
}
const dome = (r: number, y: number, z: number): Shape => cylinder(r, 0.35, 0.1).at(0.8, y, z);
export { awning, panes, tool, J, A, T, C };
