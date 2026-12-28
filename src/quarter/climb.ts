import { box, archway, carve, Path, rect } from '../architecture/clay/sdf';
import { stairs, STONE, tinted } from '../architecture/clay/masonry';
import { rectangle, type Builder, type Look, type P3 } from '../architecture/mesh';
import { awning, banner, basket, crate, door, flange, foliage, HUE, lantern, main, pot, sack, sail, sash, shelf, shutters, sill, timber } from './fittings';
import * as THREE from 'three';
import { forecourt } from './forecourt';
import { rope, table } from './parts-a';
import { bench } from './parts-b';
import { archStones, child, footBath, handcart } from './parts-C';
import { boot, boots, pile, stool, tool, trestle, watering } from './parts-e';
import { BANKS, CANAL, COURT, CUT, streetLevel, waterLevel, type Bank } from './plan';
import { beside, citrus, coping, COPE, flight, jar, mass, onWall, PALE, rampart, room, tress, veil, type Opening } from './ramparts';
import { post } from './square';
import { on, spot } from './street';

const across = (s: number, from: number, to: number, y: number): Path => new Path(Array.from({ length: 13 }, (_, k) => spot(s, from + ((to - from) * k) / 12, y)));
/** Along a bank, the street on its left: up it on the left side, down it on the right. `x` of a place `s` on that wall is `at(s)`. */
function bankOf(side: number, { s0, s1, off }: Bank): { path: Path; at: (s: number) => number } {
  const n = Math.ceil((s1 - s0) / 0.5), list = Array.from({ length: n + 1 }, (_, k) => { const s = s0 + ((s1 - s0) * k) / n; return spot(s, side * off, streetLevel(s)); }), path = new Path(side > 0 ? list : list.reverse());
  return { path, at: (s) => (path.long * (side > 0 ? s - s0 : s1 - s)) / (s1 - s0) };
}
/** The back of a wall nobody has tiled. */
const BARE: Look = { color: 0xd3bc92, kind: 'stone', wear: 0.25 };
const TINT = [0xe2b77f, 0xe8d3ab, 0xdcae74, 0xe6cf9f, 0xe4bf8c] as const;

/** The climb: walls of every height, what is kept in their hollows, and the water that comes down to the canal. */
export function climb(b: Builder): void {
  walls(b);
  lemons(b); beans(b); rest(b);
  stream(b);
  for (const [s, off] of [[127.4, 5.9], [142.6, 6.2], [160.4, 6.6], [135.2, -7.4], [166, -8.9], [147.2, -2.95], [174.6, 4.6]]) on(b, s, off, () => post(b), off < 0 ? Math.PI : 0);
  den(b); wayside(b); garlands(b);
  forecourt(b);
}
type Put = (x: number, y: number, z: number, draw: () => void) => void;
/** The two walls whoever comes up the street has in front of him: somebody lives in them. */
const CORNERS: Record<string, { holes: Opening[]; fill: (put: Put, b: Builder) => void }> = {
  // The hatch where the lemons of the next garden are sold, pressed.
  '1:1': {
    holes: [{ x: 3.75, y: 0.92, flat: archway(2.0, 1.36, 0, 0, 0.5), deep: 0.72 }],
    fill: (put, b) => {
      put(3.75, 0.92, -0.7, () => { b.slab(rectangle(2.1, 1.4, 0, 0, 0.7), 0.02, { color: 0x8a5a40, wear: 0.2, bevel: 0, front: true, ghost: true }); });
      for (const [y, tones] of [[0.42, [0xe8b62f, 0xf0c94a, 0xd98324]], [0.84, [0x3b4a9a, HUE.ivory, 0x5fa893]]] as const) put(3.75, 0.92 + y, -0.66, () => { shelf(b, 1.8, 0.28); for (let k = 0; k < 6; k++) b.at([-0.72 + k * 0.29, 0.03, 0.15], 0, () => jar(b, 0.085, b.between(0.2, 0.27), tones[k % 3])); });
      // The counter, a board a hand out of the wall.
      put(3.75, 0.92, 0, () => { b.at([0, -0.06, 0.02], 0, () => b.box(2.3, 0.09, 0.66, { color: HUE.wood, kind: 'wood', wear: 0.3, soft: true, bevel: 0.025 })); b.at([-0.62, 0.03, 0.06], 0.1, () => crate(b, 0.5, 0.4, 0.16, () => pile(b, 0.4, 0.3, 0.06, [0xe8b62f, 0xf0c94a, 0xdca62a], 0.1))); b.at([0.2, 0.03, 0.08], 0, () => jar(b, 0.13, 0.34, 0x5fa893)); for (const x of [0.52, 0.68, 0.84]) b.at([x, 0.03, 0.14], 0, () => b.lathe([[0.03, 0], [0.045, 0.1], [0.038, 0.1], [0, 0.02]], 10, { color: 0xf3e2b0, kind: 'terracotta', ghost: true })); });
      put(3.75, 2.36, 0.02, () => awning(b, 2.5, { out: 0.95, drop: 0.36, a: 0xe0a53a, hem: 0.22 }));
      put(2.55, 2.1, -0.35, () => lantern(b, 0.12, 0.8, 1, 5));
      put(2.35, 0, 0.42, () => pot(b, 0.26, 0.42, HUE.water, 'flower'));
      put(5.0, 2.75, 0.1, () => tress(b, [[0, 0.3, -0.2], [0.05, -0.3, 0.1], [-0.05, -1.2, 0.12], [0.1, -1.9, 0.12]]));
      put(1.9, 2.75, 0.1, () => tress(b, [[0.2, 0.3, -0.2], [0, -0.3, 0.1], [0.1, -1.0, 0.12], [-0.1, -1.6, 0.12]]));
    },
  },
  // Who looks after the basins: his door, his window, and the vine that has its own idea of where to go.
  '-1:1': {
    holes: [{ x: 0.95, y: 0.02, flat: archway(0.98, 2.05), deep: 0.42 }, { x: 2.35, y: 1.3, flat: rect(0.7, 1.0, 0, 0.5, 0.06), deep: 0.36 }],
    fill: (put, b) => {
      put(0.95, 0.02, -0.4, () => door(b, 0.96, 2.03, 0x2f6f7f, { pane: true }));
      put(0.95, 0, 0.32, () => b.box(1.3, 0.14, 0.5, { ...STONE, soft: true, bevel: 0.04 }));
      put(0.95, 2.32, 0.02, () => awning(b, 1.4, { out: 0.7, drop: 0.3, hem: 0.18, arms: 2 }));
      put(2.35, 1.3, -0.34, () => sash(b, 0.7, 1.0, { bars: [2, 3], lit: 0.8 }));
      put(2.35, 1.28, 0, () => { sill(b, 0.76, 0.46); shutters(b, 0.74, 1.02, 0x3f8f83, [0.12, 0.25]); for (const x of [-0.2, 0.18]) b.at([x, 0, 0.12], 0, () => pot(b, 0.09, 0.15, HUE.tile, 'flower')); });
      put(2.9, 3.55, 0.1, () => tress(b, [[0.1, 0.3, -0.2], [0, -0.3, 0.1], [0.15, -1.3, 0.12], [0, -2.2, 0.12]]));
      put(0.1, 3.55, 0.1, () => tress(b, [[0, 0.3, -0.2], [0.1, -0.3, 0.1], [0, -0.9, 0.12], [0.1, -1.5, 0.12]]));
      put(2.3, 0, 0.4, () => jar(b, 0.24, 0.6, 0x3b4a9a));
    },
  },
};
function walls(b: Builder): void {
  const niche = (s: number, y: number, w: number, h: number): [number, Omit<Opening, 'x'>] => [s, { y, flat: archway(w, h), deep: 0.5 }];
  // What is cut in each: never a row of the same.
  const cuts: Record<string, [number, Omit<Opening, 'x'>][]> = {
    '1:0': [niche(127.6, 1.0, 1.0, 1.35)], '1:2': [[(CUT.s0 + CUT.s1) / 2, { y: 0, flat: rect(CUT.s1 - CUT.s0 - 0.1, 9, 0, 4.4) }]], '1:4': [niche(161.4, 0.75, 1.5, 1.9), niche(165.6, 1.5, 0.75, 0.95)],
    '-1:0': [niche(129, 0.85, 0.9, 1.1)], '-1:1': [[136.6, { y: 0.02, flat: archway(2.5, 2.65) }], [141.1, { y: 1.45, flat: rect(0.86, 1.0, 0, 0.5, 0.06), deep: 0.36 }]], '-1:2': [niche(147.6, 1.0, 0.62, 0.8), niche(148.8, 1.3, 0.62, 0.8), niche(150, 1.05, 0.62, 0.8)],
  };
  for (const side of [1, -1]) {
    const list = side > 0 ? BANKS.left : BANKS.right;
    list.forEach((bank, k) => {
      const { path, at } = bankOf(side, bank), look = { ...PALE, color: TINT[(k + (side > 0 ? 0 : 3)) % 5] };
      rampart(b, path, bank.h, { look, seed: k * 7 + side, holes: (cuts[`${side}:${k}`] ?? []).map(([s, hole]) => ({ x: at(s), ...hole })), cope: !(side > 0 && k === 2), top: (k + (side > 0 ? 1 : 0)) % 2 ? undefined : BARE, foot: 0.38 + 0.1 * (k % 2) });
      if (side > 0 && k === 2) for (const [from, to] of [[bank.s0, CUT.s0 - 0.1], [CUT.s1 + 0.1, bank.s1]]) coping(b, beside(path, -0.48, bank.h - 0.04, at(from), at(to)), { wide: 1.15, h: 0.17, each: 0.8, look: COPE });
      // Where the next one stands back, or comes forward, a wall turns the corner.
      const next = list[k + 1] ?? { off: COURT.off, h: COURT.low.y - streetLevel(bank.s1), s0: bank.s1 }, deep = next.off > bank.off, [near, far] = deep ? [bank, next] : [next, bank], s = bank.s1, high = near.h;
      const a = side * near.off, c = side * (far.off + 0.6), line = deep === side > 0 ? across(s, c, a, streetLevel(s)) : across(s, a, c, streetLevel(s));
      // (Those where somebody lives look down the street.)
      const own = CORNERS[`${side}:${k}`], way = own ? (side > 0 ? across(s - 0.95, c, a, streetLevel(s)) : across(s - 0.95, a, c, streetLevel(s))) : line;
      rampart(b, way, high + 0.02, { look: { ...PALE, color: TINT[(deep ? k + (side > 0 ? 0 : 3) : k + 1 + (side > 0 ? 0 : 3)) % 5] }, seed: k + 31, foot: 0.42, holes: own?.holes, scars: own ? 0 : undefined });
      own?.fill((x, y, z, draw) => onWall(b, way, x, y, z, draw), b);
    });
    // The first one starts at the last house.
    const first = list[0], from = side * first.off, to = side * (first.off + 4);
    rampart(b, side > 0 ? across(first.s0, from, to, streetLevel(first.s0)) : across(first.s0, to, from, streetLevel(first.s0)), first.h, { look: { ...PALE, color: TINT[side > 0 ? 0 : 3] }, seed: 41 });
  }
  const wall = (side: number, k: number, s: number, y: number, z: number, draw: () => void) => { const { path, at } = bankOf(side, (side > 0 ? BANKS.left : BANKS.right)[k]); onWall(b, path, at(s), y, z, draw); };
  // A light for those who left by the road and are not back.
  wall(1, 0, 127.6, 1.02, -0.26, () => { b.at([0, 0.98, 0], 0, () => lantern(b, 0.02, 0.9, 1, 5)); for (const [x, r] of [[-0.3, 0.1], [0.28, 0.12]]) b.at([x, 0, 0.1], 0, () => pot(b, r, r * 1.5, HUE.tile, 'flower')); });
  wall(1, 0, 130.4, 3.2, 0, () => banner(b, 0.95, 2.5));
  // Where jars are filled, and those that wait for their turn.
  wall(1, 4, 161.4, 0, 0, () => { b.at([0, 0, 0.02], 0, () => footBath(b, 1.7, 0.62, 0.62, { color: HUE.pale, kind: 'stone', wear: 0.1 })); b.at([0, 1.55, -0.45], 0, () => { main(b, [[0, 0, 0], [0, 0, 0.5], [0, -0.3, 0.5]], 0.075, { every: 4 }); b.at([0, -0.32, 0.5], 0, () => veil(b, 0.16, 0.66, 0.02)); }); for (const [x, z, r, h, c] of [[1.35, 0.5, 0.34, 0.8, 0x3b4a9a], [2.05, 0.55, 0.28, 0.62, 0xb8623c], [2.6, 0.75, 0.33, 0.74, 0x3b4a9a]]) b.at([x, 0, z], b.random() * 6, () => jar(b, r, h, c)); });
  wall(1, 4, 165.6, 1.52, -0.24, () => child(b, { mood: 'asleep', r: 0.15, scarf: HUE.water }));
  wall(1, 4, 167.5, 3.3, 0, () => banner(b, 1.05, 2.7));
  wall(-1, 0, 129, 0.87, -0.24, () => jar(b, 0.27, 0.62, 0x3b4a9a));
  for (const [s, y, mood, scarf] of [[147.6, 1.02, 'asleep', HUE.red], [148.8, 1.32, 'awake', HUE.chevron], [150, 1.07, 'asking', HUE.water]] as const) wall(-1, 2, s, y, -0.2, () => child(b, { mood, r: 0.13, scarf, crown: s === 150 ? 'tomato' : 'seed', skin: s === 150 ? 0xc9482c : 0xd9d59a }));
  wall(-1, 2, 146.2, 3.3, 0, () => banner(b, 0.95, 2.6));
  // The lane goes up through the wall, by steps worn in the middle.
  on(b, (CUT.s0 + CUT.s1) / 2, 6.9, () => stairs(b, 15, 2.05, { rise: 0.182, go: 0.33, wall: 2, foot: { h: 0.35, look: { color: HUE.foot } } }), -Math.PI / 2);
  // What leans over the walls: masses, and bare lengths between them.
  const lean = (side: number, k: number, s0: number, s1: number, flower: number, up = 0) => { const bank = (side > 0 ? BANKS.left : BANKS.right)[k], lumps: { at: P3; r: number }[] = []; for (let s = s0; s < s1; s += 0.95) lumps.push({ at: spot(s, side * (bank.off + b.between(0.15, 1.1)), streetLevel(s) + bank.h + b.between(0.35, 0.8) + up), r: b.between(0.45, 0.85) }); mass(b, lumps, flower); };
  lean(1, 0, 126, 130, 0.5); lean(1, 1, 137, 141, 0.05); lean(1, 2, 147.4, 149, 0.45); lean(1, 3, 151, 154, 0.08); lean(1, 4, 162.6, 166.4, 0.55);
  lean(-1, 0, 126.4, 129, 0.08); lean(-1, 1, 134, 138, 0.5); lean(-1, 2, 146, 150.6, 0.55); lean(-1, 3, 162.5, 166.8, 0.1);
  wall(1, 0, 126.2, 3.6, 0.1, () => tress(b, [[0, 0.3, -0.2], [0.3, -0.3, 0.1], [0.1, -1.5, 0.12], [0.4, -2.4, 0.12]]));
  wall(1, 4, 163.8, 3.8, 0.1, () => tress(b, [[0, 0.3, -0.2], [-0.3, -0.3, 0.1], [0, -1.2, 0.12], [-0.2, -2, 0.12]]));
  wall(-1, 2, 151.2, 3.7, 0.1, () => tress(b, [[0, 0.3, -0.2], [0.4, -0.3, 0.1], [0.9, -0.8, 0.12], [1.0, -1.9, 0.12]]));
  // Two trees over the low wall, whose shade falls on it in the afternoon.
  for (const [s, off] of [[158.4, -11.5], [161.6, -11.8]]) b.at(spot(s, off, streetLevel(s) + 1.6), 0, () => citrus(b, 1.9, 0.95, 0xd98324));
}
/** The first hollow: lemon trees, a net under them for what falls, a table under the vine. Nobody picks. */
function lemons(b: Builder): void {
  const at = (s: number, off: number, draw: () => void, turn = 0, up = 0) => on(b, s, off, draw, turn, up), up = (s: number, off: number, y: number): P3 => spot(s, off, streetLevel(s) + y);
  // One sits on what closes it.
  for (const [from, to] of [[132.4, 135.2], [138, 141.2]]) { const line = new Path(Array.from({ length: 9 }, (_, k) => { const s = from + ((to - from) * k) / 8; return spot(s, 7.1, streetLevel(s)); })); rampart(b, line, 0.52, { thick: 0.5, foot: 0.2, sink: 0.4, look: { ...PALE, color: 0xe6cf9f }, seed: 51, scars: 0 }); }
  for (const s of [133.7, 136.6, 139.7]) {
    at(s, 9.4, () => { for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; b.at([Math.sin(a) * 0.72, -0.02, Math.cos(a) * 0.72], a, () => b.box(0.45, 0.26, 0.22, { ...STONE, color: tinted(b, 0xc9a47c, 0.05), bevel: 0.05 })); } b.lathe([[0.68, 0.14], [0, 0.2]], 14, { color: 0x6b4630, kind: 'sand', ghost: true }); citrus(b, 2.15 + (s % 3) * 0.1, 0.95); });
  }
  // The net, tied to the trunks and to the wall.
  sail(b, [up(134.2, 8.1, 1.05), up(139.3, 8.1, 1.0), up(139.3, 11.0, 1.35), up(134.2, 11.0, 1.4)], 0xd8c79a, 0.42);
  for (const [s, off] of [[134.2, 8.1], [139.3, 8.1]]) at(s, off, () => timber(b, [0, 0, 0], [0, 1.15, 0], 0.07));
  for (let k = 0; k < 15; k++) { const u = b.between(0.25, 0.75), v = b.between(0.25, 0.75); b.at(up(134.2 + 5.1 * u, 8.1 + 2.9 * v, 1.03 + 0.35 * v - 0.3 * 16 * u * (1 - u) * v * (1 - v)), b.random() * 6, () => b.lathe([[0, 0], [0.055, 0.03], [0.062, 0.07], [0.04, 0.115], [0, 0.135]], 8, { color: tinted(b, 0xe8b62f, 0.08), kind: 'plain', ghost: true })); }
  for (const [s, off, t] of [[132.9, 8.0, 0.3], [140.9, 8.1, -0.2]]) at(s, off, () => crate(b, 0.62, 0.44, 0.3, () => pile(b, 0.5, 0.34, 0.066, [0xe8b62f, 0xdca62a, 0xf0c94a], 0.1)), t);
  at(138.2, 11.0, () => { table(b, 0.8, 0.6); b.at([0, 0.68, 0], 0, () => pot(b, 0.1, 0.16, HUE.water, 'flower')); b.at([0, 0, -0.75], 0, () => stool(b)); b.at([0.1, 0, 0.75], 0, () => stool(b)); });
  at(133.9, 10.9, () => { for (const x of [-0.21, 0.21]) timber(b, [x, 0, 0], [x * 0.85, 2.3, -0.75], 0.06); for (let k = 0; k < 7; k++) b.tube([[-0.2, 0.28 + k * 0.29, -0.09 - k * 0.094], [0.2, 0.28 + k * 0.29, -0.09 - k * 0.094]], 0.02, 6, { color: HUE.wood, kind: 'wood', ghost: true }); }, -Math.PI / 2);
}
/** The second: beans on their stakes, in earth held at the height of the hand, and the one who talks to them. */
function beans(b: Builder): void {
  const s0 = 150, s1 = 159, h = 0.95, line = new Path(Array.from({ length: 19 }, (_, k) => { const s = s0 - 0.4 + ((s1 - s0 + 0.8) * k) / 18; return spot(s, 7.7, streetLevel(s)); }));
  rampart(b, line, h, { thick: 0.55, foot: 0.3, sink: 0.5, look: { ...PALE, color: 0xe4bf8c }, seed: 61, scars: 0.6 });
  b.sheet((u, v) => { const s = s0 - 0.4 + (s1 - s0 + 0.8) * v, off = 11.4 - 3.4 * u; return spot(s, off, streetLevel(s) + h - 0.12 + 0.06 * Math.sin(off * 7.4)); }, 26, 9, 0.2, { color: 0x6b4630, kind: 'sand' });
  for (const off of [8.55, 9.55, 10.55]) for (let s = s0 + 0.5 + (off % 1) * 0.6; s < s1 - 0.2; s += 0.95) b.at(spot(s, off, streetLevel(s) + h - 0.1), 0, () => {
    const tall = b.between(1.35, 1.8), lean = b.between(-0.06, 0.06);
    b.tube([[0, 0, 0], [lean, tall, 0.03]], 0.02, 5, { color: 0x9a7446, kind: 'wood', ghost: true });
    const clumps: { at: P3; r: number }[] = []; for (let y = 0.2; y < tall - 0.1; y += 0.3) clumps.push({ at: [lean * (y / tall) + 0.05 * Math.sin(y * 9), y, 0.05 * Math.cos(y * 9)], r: 0.25 - 0.06 * (y / tall) });
    foliage(b, clumps, { leaf: 0.18, thick: 0.5, low: 0x4c7434, high: 0x93b148, flower: 0.12, tints: [0xc8452f, 0xe0694a] });
    for (let k = 0; k < 4; k++) { const a = b.random() * 6.3, y = b.between(0.4, tall - 0.2); b.blade([Math.sin(a) * 0.17, y, Math.cos(a) * 0.17], a, -1.2, 0.22, 0.04, 0.3, 0x7ba045, 0xa9c25c, 2); }
  });
  for (const off of [8.55, 9.55, 10.55]) b.tube(Array.from({ length: 10 }, (_, k) => { const s = s0 + 0.4 + ((s1 - s0 - 0.8) * k) / 9; return spot(s, off, streetLevel(s) + h + 1.25); }), 0.014, 4, { color: 0xb08a58, kind: 'straw', ghost: true });
  on(b, 151.2, 7.0, () => { b.at([0, 0, 0], 0, () => pot(b, 0.3, 0.5, HUE.water, 'none')); for (const [x, kind] of [[-0.05, 'rake'], [0.06, 'spade']] as const) b.at([x, 0.2, 0.05], 0, () => tool(b, kind, 1.3), 0.1, x * 2); });
  on(b, 157.3, 7.05, () => { basket(b, 0.28, 0.3, () => pile(b, 0.4, 0.4, 0.05, [0x7ba045, 0x93b148, 0xa9c25c], 0.08)); b.at([0.1, 0, -0.65], 1, () => watering(b, 1.3)); });
}
/** The third, over the water: a cloth, a tree, a bench, and a trough where those who climb put their feet. */
function rest(b: Builder): void {
  const up = (s: number, off: number, y: number): P3 => spot(s, off, streetLevel(s) + y);
  on(b, 139.4, CANAL.axis, () => { for (let k = 0; k < 5; k++) b.at([0, 0.1, (k - 2) * 0.31], 0, () => timber(b, [-2.05, 0, 0], [2.05, 0, 0], 0.28, 0.11, { color: 0x8b6a4a, kind: 'wood', wear: 0.3 })); for (const z of [-0.85, 0.85]) timber(b, [-2.0, -0.05, z], [2.0, -0.05, z], 0.13, 0.17, { color: HUE.dark, kind: 'wood', ghost: true }); });
  const { path, at } = bankOf(-1, BANKS.right[1]), face = (s: number, y: number, z: number, draw: () => void) => onWall(b, path, at(s), y, z, draw);
  face(140.6, 0, 0.12, () => { bench(b, 4.2, 0.46, 0.5); b.at([0, 0, 0.42], 0, () => footBath(b, 4.0, 0.72, 0.28)); });
  face(141.1, 1.45, -0.34, () => sash(b, 0.86, 1.0, { bars: [2, 3], lit: 0.8 })); face(141.1, 1.43, 0, () => { sill(b, 0.92, 0.46); shutters(b, 0.9, 1.02, 0x3f8f83, [0.1, 0.2]); });
  face(143.6, 1.75, 0, () => { main(b, [[0.5, 0.9, 0.16], [0.5, 0, 0.16], [1.35, 0, 0.16], [1.35, 0, 0.85], [1.35, -0.9, 0.85]], 0.1, { every: 4 }); flange(b, [0.5, 0.85, 0.16], new THREE.Vector3(0, 1, 0), 0.1, { color: HUE.water, kind: 'metal', wear: 0.3 }); b.at([1.35, -0.9, 0.85], 0, () => veil(b, 0.16, 0.6, 0.02)); });
  sail(b, [up(135, -12.3, 3.3), up(143.6, -12.3, 3.5), up(142.9, -8.2, 2.5), up(136.2, -7.7, 2.65)], HUE.red, 0.7);
  for (const [s, off, y] of [[142.9, -8.2, 2.6], [136.2, -7.7, 2.75]]) on(b, s, off, () => timber(b, [0, 0, 0], [0.04, y, 0], 0.12));
  on(b, 134.2, -10.6, () => { b.at([0, 0, 0], 0, () => pot(b, 0.55, 0.72, HUE.tile, 'none')); b.at([0, 0.55, 0], 0, () => citrus(b, 1.7, 0.8, 0xd98324)); });
  on(b, 138.35, -11.85, () => jar(b, 0.38, 0.95, 0xb8623c));
  on(b, 137.0, -9.3, () => { table(b, 0.8, 0.6, 0.62); b.at([0.8, 0, 0], 0, () => stool(b)); b.at([-0.75, 0, 0.1], 0, () => stool(b)); });
  rope(b, up(136.2, -7.7, 2.6), up(135.2, -7.4, 0.1), 0);
}
/** Under the garden, the one who mends boots: whoever has climbed this far needs him. The boot over his arch is bigger than he is. */
function den(b: Builder): void {
  const { path, at } = bankOf(-1, BANKS.right[1]), face = (s: number, y: number, z: number, draw: () => void, turn = 0) => onWall(b, path, at(s), y, z, draw, turn), HIDE = [0x6a4128, 0x9c5a30, 0x3f5f6a, 0x7c3324, 0xb98247] as const;
  face(136.6, 0.02, 0.02, () => archStones(b, 2.5, 2.65, 1.25, { tall: 0.3, deep: 0.3, out: 0.05, each: 0.5 }));
  face(136.6, 0.02, 0, () => {
    room(b, 3.1, 2.75, -0.9, 2.3, 0x9a6644);
    b.at([0, 0, -2], 0, () => b.box(3.2, 0.05, 2.6, { color: 0x9c7a58, kind: 'wood', wear: 0.3 }));
    // Earth over the ceiling, for whoever looks from the hill.
    b.at([0, 2.95, -2.1], 0, () => b.box(5.6, 0.3, 5, { color: 0x7a5a38, kind: 'sand', ghost: true, bevel: 0.1 }));
    b.at([0.35, 0.05, -1.75], 0, () => { trestle(b, 1.7, 0.62, 0.74, 0x8a5a38); b.at([-0.5, 0.77, 0.05], 0.4, () => boots(b, 1, HIDE[1])); b.at([0.2, 0.77, 0.1], -0.7, () => boot(b, 0, HIDE[2])); b.at([0.6, 0.77, -0.05], 0, () => pot(b, 0.09, 0.15, HUE.water, 'none')); });
    b.at([-0.5, 0.05, -2.5], 0, () => stool(b));
    for (const y of [1.25, 1.75, 2.2]) b.at([0, y, -3.0], 0, () => { shelf(b, 2.7, 0.32); for (let k = 0; k < 7; k++) if (b.random() < 0.85) b.at([-1.15 + k * 0.38, 0.03, 0.17], b.between(-0.3, 0.3), () => boots(b, k % 2, HIDE[(k * 3 + Math.round(y * 4)) % 5])); });
    b.at([0.3, 2.5, -1.5], 0, () => lantern(b, 0.35, 1.2, 1.25, 7));
    for (const [x, k] of [[-1.05, 0], [-0.75, 3]] as const) b.at([x, 1.95, -0.98], 0, () => { b.tube([[0, 0.55, 0], [0, 0.3, 0]], 0.01, 4, { color: 0x8a6a42, kind: 'cloth', ghost: true }); boots(b, 0, HIDE[k]); });
    // What is ready stands on the step, and the leather waits in rolls.
    for (const [x, k] of [[1.6, 4], [1.95, 1], [2.3, 0]] as const) b.at([x, 0, 0.35], 0.2, () => boots(b, k % 2, HIDE[k]));
    for (const [x, k] of [[-1.62, 1], [-1.8, 4], [-1.55, 0]] as const) b.at([x, 0, 0.3 + 0.1 * k], 0, () => b.tube([[0, 0, 0], [0.04, 1.05 + 0.1 * k, -0.18]], 0.085, 9, { color: HIDE[k], kind: 'cloth', wear: 0.2 }));
  });
  face(136.6, 3.0, 0.55, () => { b.tube([[0, 0.3, -0.6], [0, 0.42, 0.1]], 0.03, 6, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, -0.35, 0], Math.PI / 2, () => boot(b, 0, HUE.red), 0, 0, 3.4); });
  // Beside, a flight against the wall: up to the gardens. The little ones look at who goes by.
  const line = new Path(Array.from({ length: 12 }, (_, k) => { const s = 150.7 + (5.1 * k) / 11; return spot(s, -8.3, streetLevel(s)); }));
  flight(b, line, 20, 1.35, BANKS.right[2].h / 20);
}
/** What people put out along the climb, where the canal turns into basins: the street is a street here too. */
function wayside(b: Builder): void {
  for (const [s, off, r, kind] of [[126.6, -2.95, 0.3, 'flower'], [131.8, -2.98, 0.34, 'agave'], [142.4, -2.98, 0.3, 'herb'], [132.6, -3.0, 0.2, 'flower'], [149.2, 6.4, 0.3, 'flower'], [160.6, 5.2, 0.26, 'herb']] as const) on(b, s, off, () => pot(b, r, r * 1.7, b.pick([HUE.tile, HUE.water]), kind), b.random() * 6);
  // Three long beds between the road and the basins.
  for (const [s, off, tree] of [[154, -3.75, 1], [161.8, -4.1, 0], [169.6, -3.95, 2]] as const) on(b, s, off, () => {
    b.clay(carve(0.05, box(0.95, 0.95, 2.9, 0.12).at(0, -0.4, 0), box(0.6, 0.6, 2.5, 0.1).at(0, 0.3, 0)).wobble(0.03, 1.2, s).uneven(0.012, 0.35, 4, 2), { ...STONE, color: 0xdcc394 }, { cell: 0.12, error: 0.018, zones: [{ in: box(3, 0.6, 5).at(0, -0.4, 0).uneven(0.05, 0.6, 3, 2), look: { color: HUE.foot, wear: 0.2 } }] });
    b.at([0, 0.38, 0], 0, () => b.box(0.62, 0.06, 2.5, { color: 0x6b4630, kind: 'sand', ghost: true, bevel: 0 }));
    if (tree) b.at([0, 0.35, 0.3], 0, () => citrus(b, 2.0 + 0.15 * tree, 0.85, tree > 1 ? 0xe8b62f : 0xd98324));
    mass(b, [[-0.95, 0.3], [0.95, 0.34], ...(tree ? [] : [[-0.3, 0.36], [0.35, 0.3]])].map(([z, r]) => ({ at: [0, 0.5, z] as P3, r })), tree ? 0.1 : 0.5);
  });
  // Who sells seeds: a cloth on four stakes, bins, scales.
  on(b, 130.2, 5.55, () => {
    b.at([0, 0, 0], 0, () => trestle(b, 2.4, 0.72, 0.74, 0x8a5a38));
    [[0x6d4c2a, 0x86602f], [0xe8b62f, 0xd99a3c], [0x7f9a48, 0x98a850], [0xb23a26, 0xc9482c]].forEach((colors, k) => b.at([-0.87 + k * 0.58, 0.76, 0.02], 0, () => crate(b, 0.5, 0.52, 0.17, () => pile(b, 0.4, 0.42, 0.045, colors, 0.1))));
    for (const x of [-1.3, 1.3]) for (const z of [-0.6, 0.7]) timber(b, [x, 0, z], [x, z > 0 ? 2.15 : 2.65, z], 0.07);
    sail(b, [[-1.45, 2.65, -0.7], [1.45, 2.65, -0.7], [1.45, 2.1, 0.95], [-1.45, 2.1, 0.95]], 0xd9a24a, 0.22);
    b.at([1.75, 0, 0.1], 0.3, () => sack(b, 0.6)); b.at([1.8, 0, -0.45], 1, () => sack(b, 0.5)); b.at([-1.7, 0, 0.2], 0, () => basket(b, 0.26, 0.3, () => pile(b, 0.36, 0.36, 0.06, [0xcaa14a, 0x9aa04a], 0.08)));
    b.at([0, 2.35, 0], 0, () => lantern(b, 0.3, 1, 1.1, 7));
  }, -Math.PI / 2);
  // A cart left in the slope, a stone under its wheel.
  on(b, 148.0, 5.7, () => { b.at([0, 0, 0], 0, () => handcart(b, () => { for (const [x, z, c] of [[-0.15, -0.25, 0x3b4a9a], [0.14, 0.02, 0xa9553b], [-0.12, 0.28, 0x3b4a9a]]) b.at([x, 0, z], 0, () => jar(b, 0.17, 0.42, c)); }), 0, 0, 1.45); b.at([0.55, 0, 0.42], 0.4, () => b.box(0.22, 0.15, 0.2, { ...STONE, bevel: 0.05 })); }, 0.5);
}
/** Three strings of lamps from a wall to the other. */
function garlands(b: Builder): void {
  const hemp: Look = { color: 0x8f7350, kind: 'cloth', ghost: true };
  for (const [s, left, high, right, low] of [[131.2, 7.3, 5.3, -9.8, 4.6], [148.8, 7.7, 5.0, -9.8, 5.3], [163.6, 8.1, 5.6, -10.7, 4.5]] as const) {
    const from = spot(s, left, streetLevel(s) + high), to = spot(s + 1.6, right, streetLevel(s + 1.6) + low), n = 20;
    for (const [at, up] of [[from, high], [to, low]] as const) timber(b, [at[0], at[1] - up + 1, at[2]], [at[0], at[1] + 0.12, at[2]], 0.1);
    const line = Array.from({ length: n + 1 }, (_, k): P3 => { const t = k / n; return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 3.4 * t * (1 - t), from[2] + (to[2] - from[2]) * t]; });
    b.tube(line, 0.016, 5, hemp);
    for (let k = 1; k < n; k++) {
      if (k % 4 === 2) { b.at(line[k], b.random() * 3, () => lantern(b, 0.12, 1, 1.15, 8)); continue; }
      if (k % 2) continue;
      const lean = b.between(-0.2, 0.2), color = [HUE.red, HUE.ivory, 0xd9a24a][k % 3];
      b.at(line[k], Math.atan2(from[2] - to[2], to[0] - from[0]), () => b.sheet((u, v) => { const w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.35 + v * 0.65)) ** 0.7; return [(u - 0.5) * 2 * w, -0.4 * v, lean * v * v * 0.5 + 0.03 * Math.sin(u * 5)]; }, 3, 5, 0.012, { color, kind: 'cloth', ghost: true }));
    }
  }
}
/** From the pool of the falls down to the canal: basins on their own walls, each pouring into the next. */
function stream(b: Builder): void {
  const OFF = [-4.55, -5.3, -6.35, -7.0, -6.95, -6.3, -5.55], n = OFF.length, long = 5.05, top = [0.62, 0.55, 0.47, 0.42, 0.4, 0.4, 0.4];
  const line: P3[] = []; for (let k = 0; k <= 60; k++) { const t = (k / 60) * n - 0.5, i = Math.max(0, Math.min(n - 2, Math.floor(t))), f = Math.max(0, Math.min(1, t - i)), g = f * f * (3 - 2 * f), s = 185.7 - (k / 60) * n * long; line.push(spot(s, OFF[i] + (OFF[i + 1] - OFF[i]) * g, 0)); }
  const all = new Path(line), step = all.long / n, mid = (k: number) => 185.7 - (k + 0.5) * long, rim = (k: number) => streetLevel(mid(k)) + top[k];
  for (let k = 0; k < n; k++) {
    const x = (k + 0.5) * step, y = rim(k), wide = 2.3 + 0.25 * Math.sin(k * 2.1 + 1), next = k + 1 < n ? rim(k + 1) - 0.1 : waterLevel(147.9);
    b.clay(carve(0.07, box(step + 0.02, 1.7, wide, 0.12).at(x, y - 1.7, 0), box(step - 0.62, 1.1, wide - 0.66, 0.2).at(x, y - 0.62, 0), box(1.1, 0.5, 0.95 + 0.1 * (k % 2), 0.12).at(x + step / 2, y - 0.17, 0)).wobble(0.035, 1.6, k).uneven(0.014, 0.4, k, 2).bend(all), { ...STONE, color: tinted(b, 0xd4b586, 0.04) }, { cell: 0.13, error: 0.03, care: 0.6, zones: [{ in: box(1e3, 9, 9).at(0, y - 9.36, 0).uneven(0.07, 0.6, k, 2), look: { color: 0xa98a5c, kind: 'stone', wear: 0.3 } }] });
    for (const s of [-1, 1]) coping(b, beside(all, s * (wide / 2 - 0.14), y - 0.03, k * step + 0.02, (k + 1) * step - 0.02), { wide: 0.42, h: 0.12, each: 1.4, look: { ...STONE, color: 0xe0c89c } });
    b.sheet((u, v) => { const { at, yaw } = all.spot(x + (v - 0.5) * (step - 0.5)), z = (0.5 - u) * (wide - 0.6); return [at[0] + Math.sin(yaw) * z, y - 0.13, at[2] + Math.cos(yaw) * z]; }, 3, 6, 0.02, { color: 0x3fb8bd, kind: 'water', ghost: true });
    onWall(b, all, (k + 1) * step - 0.06, y - 0.12, 0, () => b.at([0, 0, 0], Math.PI / 2, () => veil(b, 0.95, y - 0.12 - next, k + 1 < n ? 0.28 : 0.5)));
  }
  // The head of the canal, closed with great stones under the last fall.
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) b.at(spot(148.25, CANAL.near - 0.42 - k * 0.83, streetLevel(148) - 0.42 - row * 0.42), 0, () => b.at([0, 0, 0], Math.atan2(spot(149, 0)[0] - spot(148, 0)[0], spot(149, 0)[2] - spot(148, 0)[2]), () => b.at([0, 0, 0], 0, () => b.box(0.81, 0.41, 0.5, { ...STONE, color: tinted(b, 0xb99a72, 0.05), wear: 0.2, soft: true, bevel: 0.05 }))));
  coping(b, across(148.3, CANAL.near + 0.2, CANAL.far - 0.2, streetLevel(148.3)), { wide: 0.5, h: 0.13, look: STONE });
  // Those who live in the water, and what is left on the edge.
  for (const [k, z] of [[2, -1.0], [4, 1.0], [5, -1.0]]) onWall(b, all, (k + 0.35) * step, rim(k) + 0.1, z, () => pot(b, 0.17, 0.28, b.pick([HUE.tile, HUE.water]), 'flower'));
  for (const [k, z] of [[1, 0.3], [3, -0.35], [6, 0.3]]) onWall(b, all, (k + 0.6) * step, rim(k) - 0.14, z, () => { for (let j = 0; j < 14; j++) b.blade([b.between(-0.25, 0.25), 0, b.between(-0.15, 0.15)], b.random() * 6.3, b.between(1.1, 1.5), b.between(0.45, 0.85), 0.045, 0.35, 0x5f8a3c, 0xa9b84c, 3); });
}
