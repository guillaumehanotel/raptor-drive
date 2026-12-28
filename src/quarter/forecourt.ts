import { box, carve, cylinder, lathe, outline, Path, rule, type Flat, type Shape } from '../architecture/clay/sdf';
import { archway, ground, rect, round, tinted } from '../architecture/clay/masonry';
import type { Builder, Look, P2, P3 } from '../architecture/mesh';
import { awning, banner, basket, crate, flange, foliage, HUE, lantern, main, pot, sack, sail, shelf, timber, towel } from './fittings';
import * as THREE from 'three';
import { archStones, child, footBath } from './parts-C';
import { bench } from './parts-b';
import { pile, stool, trestle } from './parts-e';
import { COURT, streetLevel, WAY } from './plan';
import { beside, citrus, COPE, flight, foam, jar, mass, onWall, PALE, rail, rampart, room, tress, veil, type Opening } from './ramparts';

const { yaw: YAW, low: LOW, high: HIGH, off: SIDE } = COURT, EVEN = 20.04;
/** m along the street: where the last wall of the climb turns away. */
const START = 168.6;
const STONE: Look = { color: 0xe0c89c, kind: 'stone', wear: 0.06 };
/** The frame of the forecourt: x to the right of who comes up the street, z away from the tower. */
const court = (s: number, off: number, up = 0): P3 => { const [x, z] = WAY.beside(s, off), sin = Math.sin(YAW), cos = Math.cos(YAW); return [x * cos - z * sin, streetLevel(s) + up, x * sin + z * cos]; };
const ring = (r: number, from: number, to: number, y: number): Path => { const n = Math.max(2, Math.ceil(Math.abs(to - from) / 0.5)); return new Path(Array.from({ length: n + 1 }, (_, k): P3 => { const a = (from + ((to - from) * k) / n) / r; return [Math.sin(a) * r, y, Math.cos(a) * r]; })); };
/** On a ring: `u` m from its middle. */
const around = (b: Builder, r: number, u: number, y: number, draw: () => void, turn = 0) => b.at([Math.sin(u / r) * r, y, Math.cos(u / r) * r], u / r + turn, draw);
const arch = (w: number, h: number): Flat => archway(w, h);

/** A bowl turned from one stone, on its foot, its rim painted with the petals of the town. Its water at `h` - 0.16. */
export function bowl(b: Builder, r: number, h: number, foot: P2[], deep = 0.5, scale: P3 = [1, 1, 1], cell = 0.09, wet: readonly number[] = []): void {
  b.at([0, 0, 0], 0, () => {
    const body = lathe(outline([[-0.1, foot[0][1]], ...foot, [r * 0.93, h - deep], [r, h - deep * 0.45], [r + 0.03, h - 0.1], [r - 0.02, h], [r - 0.22, h], [r - 0.32, h - 0.1], [r - 0.42, h - deep * 0.7], [-0.1, h - deep * 0.75]])), petals = Math.round(r * 9);
    const band: Shape = rule((x, y, z) => { const top = h - 0.1 - deep * 0.62 * (1 - Math.abs(Math.sin(Math.atan2(x, z) * petals * 0.5)) ** 0.7); return Math.max(top - y, y - h + 0.1, r * 0.8 - Math.hypot(x, z)) * 0.6; }, [-r * 1.1, h - deep * 1.2, -r * 1.1, r * 1.1, h, r * 1.1], 1.8);
    b.clay(body.wobble(0.025, 1.3, 2).uneven(0.01, 0.35, 3, 2), STONE, { cell, error: cell * 0.16, zones: [{ in: band, look: { color: HUE.foot, kind: 'terracotta', wear: 0.1 } }, { in: cylinder(r, 0.34).at(0, foot[0][1] - 0.05, 0), look: { color: HUE.foot, wear: 0.15 } },
      // Where the water runs down the stone it is dark, and green beside.
      ...wet.flatMap((wide, k) => [{ in: box(wide, 9, r * 1.4).at(0, h - 9.4, r * 0.7).uneven(0.22, 0.5, k, 2), look: { color: 0x74603f, kind: 'stone', wear: -0.1 } as Look }, { in: box(wide * 1.5, 9, r * 1.4).at(0, h - 9.6, r * 0.7).uneven(0.35, 0.6, k + 3, 2), look: { color: 0x7f8447, kind: 'stone', wear: 0.1 } as Look }])] });
    b.at([0, h - 0.16, 0], 0, () => b.lathe([[r - 0.3, 0], [0, 0.01]], 26, { color: 0x3fb8bd, kind: 'water', ghost: true }));
  }, 0, 0, scale);
}
/** A lamp on the wall, on an iron arm. */
const sconce = (b: Builder) => { b.tube([[0, 0, 0], [0, 0.1, 0.18], [0, 0.06, 0.42]], 0.02, 5, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, 0.06, 0.42], 0, () => lantern(b, 0.08, 1.15, 1, 7)); };
/** A red banner flat on the wall, seen from the street. */
const flag = (b: Builder, w: number, long: number) => b.at([-w / 2 - 0.08, 0, 0.16], Math.PI / 2, () => banner(b, w, long));

/** Where the street arrives: the pool of the falls, two flights of steps about it, the first terrace, the arcades under it and over it. */
export function forecourt(b: Builder): void {
  b.at([0, 0, 0], YAW, () => {
    falls(b); arcades(b); upper(b); terrace(b); sides(b);
    for (const s of [-1, 1]) {
      const line = new Path([[8.4, 74.9], [7.6, 73], [6.6, 70.6], [5.75, 68.2], [5.3, 65.95]].map(([u, r]) => [s * u, EVEN, r] as P3));
      flight(b, line, 23, 2.5, (LOW.y - EVEN) / 23);
      // On the piers of their feet, a pot each.
      for (const z of [-1, 1]) onWall(b, line, 0.1, 1.05, z * 1.44, () => pot(b, 0.27, 0.42, s * z > 0 ? HUE.tile : HUE.water, z > 0 ? 'flower' : 'agave'));
      onWall(b, line, 7.25, 0.03, s < 0 ? -1.32 : 1.32, () => (s < 0 ? child(b, { mood: 'asleep', r: 0.17, scarf: HUE.red }) : pot(b, 0.24, 0.4, HUE.tile, 'herb')), s < 0 ? Math.PI : 0);
    }
  });
}
/** From the cups of the tower to the canal: a bowl over a bowl over a pool, each on its own foot. */
function falls(b: Builder): void {
  const cut = (y: number): P2[] => [[1.15, y], [1.2, y + 0.3], [0.85, y + 0.55], [0.72, y + 1.6]];
  b.at([0, 0, 61.2], 0, () => bowl(b, 2.35, 30.05, [...cut(24.05), [0.7, 26.6], [0.85, 27.7], [1.35, 28.6], [1.95, 29.3]], 0.62, undefined, undefined, [1.5]));
  b.at([0, 0, 65.35], 0, () => bowl(b, 3.05, 25.15, [[1.9, 19.9], [2.0, 20.5], [1.5, 20.9], [1.25, 21.9], [1.35, 22.9], [1.85, 23.7], [2.5, 24.3]], 0.66, [1, 1, 0.72], undefined, [2.6]));
  b.at([0, 29.92, 63.42], 0, () => veil(b, 1.7, 4.95, 0.62));
  b.at([0, 25.02, 67.42], 0, () => veil(b, 2.9, 4.24, 0.75));
  for (const s of [-1, 1]) b.at([s * 2.5, 25.02, 66.62], s * 0.85, () => veil(b, 0.55, 4.2, 0.4));
  // White where they strike, moss where it is always wet.
  b.at([0, 24.99, 64.1], 0, () => foam(b, 2.8, 1.5)); b.at([0, 20.78, 68.35], 0, () => foam(b, 4.6, 2.7));
  for (const s of [-1, 1]) b.at([s * 2.85, 20.78, 67.0], 0, () => foam(b, 1.5, 1.1));
  for (const [x, y, z, n] of [[-1.7, 24.9, 67.35, 5], [1.75, 24.85, 67.3, 6], [-1.15, 29.75, 63.3, 4], [1.1, 29.75, 63.35, 4], [-3.3, 20.9, 67.9, 6], [3.35, 20.9, 68.2, 5], [2.9, 20.9, 72.1, 4]] as const) foliage(b, Array.from({ length: n }, (_, k) => ({ at: [x + 0.17 * (k - n / 2) * Math.sign(-x * z), y - 0.05 - 0.1 * (k % 3), z + 0.04 * Math.sin(k * 5)] as P3, r: b.between(0.1, 0.19) })), { leaf: 0.09, thick: 0.9, low: 0x4c6b2c, high: 0x86a046, flower: 0 });
  // The pool: a thick rim one sits on.
  const r = 3.85, wall = lathe(outline([[r - 0.62, 19], [r + 0.02, 19], [r + 0.02, 20.38], [r + 0.13, 20.5], [r + 0.13, 20.78], [r + 0.04, 20.9], [r - 0.5, 20.9], [r - 0.6, 20.78], [r - 0.62, 20.4]]));
  b.at([0, 0, 69.6], 0, () => {
    b.clay(carve(0.05, wall, cylinder(0.5, 1, 0.1).at(0.9, 20.8, r - 0.2)).wobble(0.03, 1.2, 5).uneven(0.012, 0.35, 6, 2), STONE, { cell: 0.09, error: 0.014, among: ground(EVEN), zones: [{ in: cylinder(r + 0.5, 1.36).at(0, 19, 0), look: { color: HUE.foot, wear: 0.2 } }] });
    b.at([0, 20.77, 0], 0, () => b.lathe([[r - 0.5, 0], [0, 0.01]], 34, { color: 0x3fb8bd, kind: 'water', ghost: true }));
    b.at([0.9, 20.76, r - 0.05], 0.1, () => veil(b, 0.8, 0.62, 0.3));
  });
  // The two mains of the company come down from the tower and end in the bowl.
  for (const s of [-1, 1]) {
    main(b, [[s * 3.35, 29.6, 59.2], [s * 3.35, 29.6, 60.75], [s * 3.35, 25.75, 60.75], [s * 3.35, 25.75, 63.6], [s * 2.5, 25.75, 64.7]] as P3[], 0.3, { every: 5 });
    b.at([s * 3.35, 24.15, 62.2], 0, () => { b.box(0.42, 1.36, 0.5, { ...STONE, bevel: 0.05 }); });
    flange(b, [s * 2.55, 25.75, 64.64], new THREE.Vector3(-s * 0.75, 0, 0.66).normalize(), 0.3, { color: HUE.water, kind: 'metal', wear: 0.3 });
    b.at([s * 2.42, 25.62, 64.76], -s * 0.85, () => veil(b, 0.24, 0.58, 0.16));
  }
}
/** Under the first terrace: open rooms, each somebody's. */
function arcades(b: Builder): void {
  const half = LOW.half * LOW.r, line = ring(LOW.r, -half - 0.6, half + 0.6, EVEN - 0.1), x = (u: number) => u + half + 0.6, h = LOW.y - EVEN + 0.1;
  const doors: [u: number, w: number, tall: number][] = [[-12.4, 2.7, 2.9], [-8.9, 2.3, 2.65], [-1.75, 1.7, 2.5], [1.75, 1.7, 2.5], [8.7, 3.0, 3.05], [12.7, 1.9, 2.5]];
  const holes: Opening[] = doors.map(([u, w, tall]) => ({ x: x(u), y: 0.05, flat: arch(w, tall) }));
  rampart(b, line, h, { thick: 1, holes, foot: 0.55, sink: 0.8, each: 4.3, cope: false, scars: 0.2 });
  for (const [u, w, tall] of doors) onWall(b, line, x(u), 0.05, 0.02, () => { if (Math.abs(u) > 5) archStones(b, w, tall, w / 2, { tall: 0.3, deep: 0.3, out: 0.05, each: 0.6 }); b.at([0, 0, 0], 0, () => room(b, w + 0.7, h - 0.45, -0.95, 2.7, Math.abs(u) < 5 ? 0x6f5a4a : 0x9a6644)); });
  const inside = (u: number, z: number, draw: () => void, turn = 0) => onWall(b, line, x(u), 0.1, z, draw, turn);
  // Jars that wait for their owners.
  inside(-12.4, -2.6, () => { for (const [dx, dz, r, j, c] of [[-0.95, 0, 0.42, 1.0, 0x3b4a9a], [0.05, -0.25, 0.46, 1.15, 0xa9553b], [0.98, 0.1, 0.38, 0.86, 0x3b4a9a], [-0.35, 0.75, 0.27, 0.6, 0xc08a52]] as const) b.at([dx, 0, dz], b.random() * 6, () => jar(b, r, j, c)); b.at([0, 2.35, 1.1], 0, () => lantern(b, 0.2, 1.1, 1.1, 6)); b.at([0, 1.72, -0.55], 0, () => shelf(b, 2.3, 0.34)); for (let k = 0; k < 5; k++) b.at([-0.9 + k * 0.45, 1.72, -0.36], 0, () => pot(b, b.between(0.1, 0.15), b.between(0.2, 0.3), b.pick([HUE.tile, HUE.water, 0xc9a36a]), 'none')); });
  // A counter: what has fallen this morning.
  inside(-8.9, -0.55, () => { trestle(b, 1.9, 0.62, 0.8, 0x8a5a38); for (const [k, colors] of [[-0.6, [0xe39a2e, 0xd98324]], [0, [0xb23a26, 0xc9482c]], [0.6, [0x7f9a48, 0x98a850]]] as const) b.at([k, 0.82, 0], 0, () => crate(b, 0.54, 0.46, 0.2, () => pile(b, 0.46, 0.38, 0.075, colors, 0.09))); b.at([0, 2.15, -0.7], 0, () => lantern(b, 0.15, 1, 1.1, 6)); b.at([0.2, 0, -1.5], 0, () => sack(b, 0.6)); });
  // The bath of those who have walked a long way.
  inside(8.7, -1.5, () => { b.at([0, 0, -1.2], 0, () => footBath(b, 2.7, 0.62, 0.34)); b.at([0, 0, -1.55], 0, () => bench(b, 2.6, 0.44, 0.36)); b.at([1.1, 1.2, -1.9], 0, () => main(b, [[0, 0, 0], [0, 0, 0.62], [0, -0.42, 0.62]], 0.07, { every: 4 })); b.at([-0.2, 2.45, 0.1], 0, () => lantern(b, 0.2, 1.1, 1.1, 6)); b.at([-1.15, 0, 0.35], 0, () => stool(b)); });
  inside(12.7, -1.4, () => { for (const [dx, dz, y] of [[-0.5, 0, 0], [0.32, -0.2, 0], [-0.1, -0.1, 0.42]]) b.at([dx, y, dz], b.random() * 0.4, () => basket(b, 0.3, 0.34, () => pile(b, 0.4, 0.4, 0.07, [0xcaa14a, 0xb9803a, 0x9aa04a], 0.06))); b.at([0, 2.0, 0.2], 0, () => lantern(b, 0.12, 1, 1, 5)); });
  for (const u of [-10.65, 10.75, -14.4]) onWall(b, line, x(u), 2.7, 0, () => sconce(b));
  // Red and cream over two of them.
  onWall(b, line, x(-8.9), 3.25, 0.06, () => awning(b, 3.0, { out: 1.25, drop: 0.5 }));
  onWall(b, line, x(12.7), 3.1, 0.06, () => awning(b, 2.6, { out: 1.1, drop: 0.42, a: 0xc98a36, tired: 0.3 }));
}
/** The first terrace: its floor, its balustrade, shade and benches for whoever looks back at the street. */
function terrace(b: Builder): void {
  const { half } = LOW, end = half * LOW.r + 0.4;
  b.sheet((u, v) => { const a = half + 0.012 - (half + 0.012) * 2 * u, r = HIGH.r - 0.3 + (LOW.r + 0.1 - HIGH.r + 0.3) * v; return [Math.sin(a) * r, LOW.y, Math.cos(a) * r]; }, 40, 8, 0.36, { color: 0xb98a72, kind: 'paving', wear: 0.05 });
  // A string of brick under the balustrade.
  const band = ring(LOW.r, -end, end, LOW.y - 0.3), long = band.long;
  for (const [from, to] of [[0, long / 2 - 6.75], [long / 2 - 3.85, long / 2 - 2.9], [long / 2 + 2.9, long / 2 + 3.85], [long / 2 + 6.75, long]]) {
    const n = Math.max(1, Math.round((to - from) / 0.8));
    for (let k = 0; k < n; k++) onWall(b, band, from + ((k + 0.5) * (to - from)) / n, 0, 0.06, () => b.box((to - from) / n - 0.015, 0.26, 0.42, { ...COPE, color: tinted(b, HUE.foot, 0.09), bevel: 0.04, soft: true }));
    if (to - from > 2) rail(b, beside(band, -0.24, 0.3, from, to));
  }
  // On the left, a cloth from the wall to two stakes: one sits there and watches who comes.
  const y = LOW.y, on = (r: number, u: number, draw: () => void, turn = 0, up = 0) => around(b, r, (u * r) / LOW.r, y + up, draw, turn);
  const at = (r: number, u: number, up: number): P3 => { const a = u / LOW.r; return [Math.sin(a) * r, y + up, Math.cos(a) * r]; };
  sail(b, [at(60.1, -13.6, 3.7), at(60.1, -8.4, 3.35), at(65.2, -8.1, 2.45), at(65.3, -13.9, 2.7)], HUE.ivory, 0.55);
  sail(b, [at(60.1, 8.2, 3.5), at(60.1, 13.2, 3.75), at(65.2, 13.7, 2.65), at(65.3, 8.0, 2.4)], HUE.red, 0.5);
  for (const [u, up] of [[-8.1, 2.55], [-13.9, 2.8], [13.7, 2.75], [8.0, 2.5]]) on(65.25, u, () => timber(b, [0, 0, 0], [0.04, up, 0.02], 0.11));
  for (const u of [-11, 10.6]) on(64.6, u, () => bench(b, 2, 0.42, 0.42));
  on(63, -12.6, () => { b.at([0, 0, 0], 0.2, () => stool(b)); });
  for (const [u, r] of [[-7.6, 61.2], [7.7, 61.2], [-14.3, 61.4]]) on(r, u, () => { pot(b, 0.46, 0.62, u > 0 ? HUE.water : HUE.tile, 'none'); b.at([0, 0.5, 0], 0, () => citrus(b, 1.45, 0.62)); });
  for (const [u, plant] of [[-6.95, 'flower'], [6.95, 'agave'], [14.3, 'flower']] as const) on(65.0, u, () => pot(b, 0.3, 0.46, HUE.tile, plant));
}
/** Over the first terrace: the second wall, its arches, its balustrade, and what grows over it. */
function upper(b: Builder): void {
  const far = HIGH.half * HIGH.r, line = ring(HIGH.r, -far, far, LOW.y), x = (u: number) => u + far, h = HIGH.y - LOW.y;
  const arches: [u: number, w: number, tall: number][] = [[-30, 2.6, 3.2], [-25, 2.2, 3], [-19.5, 2.9, 3.3], [-11, 3.1, 3.35], [-6.2, 2.1, 2.9], [6.2, 2.1, 2.9], [14.2, 2.9, 3.3], [21, 2.6, 3.1], [27, 2.4, 3.2]];
  const holes: Opening[] = [...arches.map(([u, w, tall]) => ({ x: x(u), y: 0.04, flat: arch(w, tall), deep: 1.75 })), { x: x(-14.9), y: 2.1, flat: round(0.62), deep: 0.6 }, { x: x(9.2), y: 1.0, flat: arch(0.7, 1.05), deep: 0.45 }, { x: x(10.5), y: 1.0, flat: arch(0.7, 1.05), deep: 0.45 }, { x: x(11.8), y: 1.3, flat: arch(0.7, 1.05), deep: 0.45 }, { x: x(0), y: 0.04, flat: rect(3.2, 0.1, 0, 0.05), deep: 0.1 }];
  rampart(b, line, h, { thick: 2, holes, foot: 0.5, sink: 0.7, cell: 0.22, each: 4.8, look: { ...PALE, color: 0xead2a4 }, seed: 11, scars: 0.3 });
  for (const [u, w, tall] of arches) if (Math.abs(u) < 20) onWall(b, line, x(u), 0.04, 0.02, () => { archStones(b, w, tall, w / 2, { tall: 0.3, deep: 0.3, out: 0.05, each: 0.7 }); b.at([0, tall * 0.84, -0.9], 0, () => lantern(b, 0.1, 1.1, 1.1, 7)); b.at([0, 0, -1.72], 0, () => b.box(w + 0.1, tall, 0.06, { color: 0x7a4f38, wear: 0.3, ghost: true })); });
  const inside = (u: number, z: number, draw: () => void) => onWall(b, line, x(u), 0.05, z, draw);
  inside(-11, -0.85, () => { trestle(b, 2.2, 0.6, 0.78); for (const dx of [-0.7, 0, 0.7]) b.at([dx, 0.8, 0], 0, () => pot(b, 0.17, 0.28, b.pick([HUE.water, HUE.tile]), 'herb')); });
  inside(6.2, -1.1, () => { for (const dx of [-0.5, 0.45]) b.at([dx, 0, 0], 0, () => jar(b, 0.4, 0.95, dx > 0 ? 0x3b4a9a : 0xb8623c)); });
  inside(-6.2, -1.0, () => bench(b, 1.5));
  for (const [u, up] of [[9.2, 1.02], [10.5, 1.02], [11.8, 1.32]]) onWall(b, line, x(u), up, -0.22, () => (u < 11 ? child(b, { mood: u < 10 ? 'asleep' : 'awake', r: 0.15, scarf: u < 10 ? HUE.water : HUE.red, crown: u < 10 ? 'seed' : 'tomato', skin: u < 10 ? 0xd9d59a : 0xc9482c }) : pot(b, 0.2, 0.34, HUE.water, 'flower')));
  for (const [u, w, long] of [[-4.55, 1.05, 2.5], [4.55, 1.05, 2.5], [-16.9, 1.2, 2.9], [17.2, 1.2, 2.9]]) onWall(b, line, x(u), h - 0.35, 0, () => flag(b, w, long));
  for (const u of [-8.6, 8.0]) onWall(b, line, x(u), 2.8, 0, () => sconce(b));
  // The second terrace and its balustrade, open where the bowl stands.
  b.sheet((u, v) => { const a = HIGH.half - HIGH.half * 2 * u, r = 53.6 + (HIGH.r - 0.1 - 53.6) * v; return [Math.sin(a) * r, HIGH.y + 0.05, Math.cos(a) * r]; }, 30, 1, 0.3, { color: 0xc09078, kind: 'paving' });
  const edge = ring(HIGH.r - 0.5, -far, far, HIGH.y + 0.1), middle = edge.long / 2;
  for (const [from, to] of [[middle - 18.5, middle - 2.6], [middle + 2.6, middle + 18.5]]) rail(b, beside(edge, 0, 0, from, to), { h: 0.82, bay: 1.36 });
  const lumps = (from: number, to: number, flower: number) => { const list: { at: P3; r: number }[] = []; for (let u = from; u < to; u += 1.0) { const a = u / 60, r = 60 + b.between(-0.7, 0.25); list.push({ at: [Math.sin(a) * r, HIGH.y + b.between(0.35, 0.95), Math.cos(a) * r], r: b.between(0.5, 0.85) }); } mass(b, list, flower); };
  lumps(-29, -20, 0.5); lumps(-9.6, -7, 0.55); lumps(12.4, 16.5, 0.12); lumps(20, 31, 0.5);
  for (const [u, down] of [[-8.6, 2.4], [15.9, 3.0]]) onWall(b, line, x(u), h, 0.1, () => tress(b, [[0, 0.5, -0.2], [0.35, -0.3, 0.12], [0.1, -down * 0.5, 0.12], [0.3, -down, 0.12]], { r: 0.5 }));
}
/** The two sides of the forecourt: stalls on the left, on the right a long shade and those who wait their turn. */
function sides(b: Builder): void {
  const wall = (side: number): Path => { const list: P3[] = []; for (let k = 0; k <= 26; k++) { const [u, , r] = court(START + ((193.6 - START) * k) / 26, side * SIDE); list.push([u, 19.4, r]); } return new Path(side > 0 ? list : list.reverse()); };
  const left = wall(1), right = wall(-1), h = LOW.y - 19.4, level = (path: Path, x: number) => streetLevel(180 + court(180, 0)[2] - path.spot(x).at[2]) - 19.4;
  rampart(b, left, h, { foot: 0.95, sink: 1.2, holes: [{ x: 20.6, y: 0.9, flat: arch(1.5, 2.2), deep: 0.55 }], look: { ...PALE, color: 0xe2b77f }, seed: 21 });
  rampart(b, right, h, { foot: 0.95, sink: 1.2, holes: [{ x: 6.2, y: 1.7, flat: arch(1.1, 1.5), deep: 0.5 }, { x: 8.4, y: 1.9, flat: arch(0.8, 1.1), deep: 0.45 }], look: { ...PALE, color: 0xe6cf9f }, seed: 27 });
  // Three stalls against the wall that has the sun, none like the next.
  const stall = (x: number, w: number, a: number, fill: () => void) => onWall(b, left, x, level(left, x) + 0.04, 0.12, () => { b.at([0, 2.75, 0], 0, () => awning(b, w, { out: 1.9, drop: 0.62, a, arms: 2 })); for (const s of [-1, 1]) timber(b, [s * (w / 2 - 0.05), 0, 1.82], [s * (w / 2 - 0.05), 2.08, 1.82], 0.1); fill(); });
  const FRUIT = [[0xe39a2e, 0xd98324, 0xe8b140], [0xb23a26, 0xc9482c, 0xd46a35], [0x7f9a48, 0x98a850, 0x667f3c], [0x5a3550, 0x74415e], [0xd9b878, 0xc79a55]] as const;
  stall(3.6, 3.4, HUE.red, () => { b.at([0, 0, 1.15], 0, () => trestle(b, 3, 0.8, 0.74)); for (let k = 0; k < 4; k++) b.at([-1.08 + k * 0.72, 0.77, 1.15], b.between(-0.05, 0.05), () => crate(b, 0.64, 0.6, 0.2, () => pile(b, 0.54, 0.5, 0.08, FRUIT[k], 0.12))); for (const dx of [-1.2, 1.25]) b.at([dx, 0, 1.72], 0, () => basket(b, 0.25, 0.3, () => pile(b, 0.36, 0.36, 0.07, FRUIT[dx > 0 ? 4 : 1], 0.06))); });
  stall(8.4, 2.9, 0x3f6a78, () => { for (const [dx, dz, r, j, c] of [[-1, 0.6, 0.36, 0.86, 0x3b4a9a], [-0.2, 0.5, 0.42, 1.05, 0xa9553b], [0.7, 0.62, 0.33, 0.75, 0x3b4a9a], [1.05, 1.3, 0.24, 0.5, 0xc08a52], [-0.65, 1.35, 0.26, 0.56, 0xb8623c]] as const) b.at([dx, 0, dz], b.random() * 6, () => jar(b, r, j, c)); });
  stall(13.2, 3.3, 0xc98a36, () => { b.at([0, 0, 1.0], 0, () => trestle(b, 2.9, 0.7, 0.7)); for (let k = 0; k < 9; k++) b.at([-1.2 + k * 0.3, 0.72, 0.95 + 0.14 * (k % 2)], b.random() * 6, () => pot(b, b.between(0.1, 0.14), b.between(0.18, 0.26), b.pick([HUE.tile, HUE.water, 0xc9a36a]), b.pick(['herb', 'agave', 'flower'] as const))); for (const dx of [-0.9, 0.2]) b.at([dx, 0, 1.75], 0, () => sack(b, 0.5)); });
  for (const x of [6.1, 11, 17]) onWall(b, left, x, level(left, x) + 2.75, 0, () => sconce(b));
  onWall(b, left, 17.1, h - 0.3, 0, () => flag(b, 1.15, 2.6));
  // The old tree, older than the walls: a round bench about it, and its shade on the stones all afternoon.
  const [tu, ty, tr] = court(176.4, 7.3);
  b.at([tu, ty, tr], 0.4, () => {
    b.clay(carve(0.05, cylinder(1.55, 1.05).at(0, -0.6, 0), cylinder(1.12, 1).at(0, 0.3, 0)).wobble(0.03, 1.1, 4).uneven(0.012, 0.35, 4, 2), STONE, { cell: 0.12, error: 0.014, zones: [{ in: cylinder(3, 0.72).at(0, -0.6, 0), look: { color: HUE.foot, wear: 0.2 } }] });
    b.lathe([[1.14, 0.36], [0, 0.42]], 16, { color: 0x6b4630, kind: 'sand', ghost: true });
    const bark: Look = { color: 0x8a6a4c, kind: 'wood', wear: 0.25 }, crown: { at: P3; r: number }[] = [{ at: [0.1, 4.9, 0], r: 1.2 }];
    b.tube([[0.1, 0.1, 0], [0.02, 0.5, 0], [-0.12, 1.4, 0.06], [0.1, 2.3, 0], [0.05, 3.0, 0]], (t) => 0.42 - 0.2 * t ** 0.6, 12, bark);
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + b.between(-0.2, 0.2), out = b.between(1.5, 2), y = b.between(3.9, 4.6); b.tube([[0.08, 2.2 + 0.12 * k, 0], [Math.sin(a) * out * 0.45, 3.1 + 0.1 * k, Math.cos(a) * out * 0.45], [Math.sin(a) * out, y, Math.cos(a) * out]], (t) => 0.17 - 0.12 * t, 6, bark); crown.push({ at: [Math.sin(a) * out, y + 0.15, Math.cos(a) * out], r: b.between(0.85, 1.1) }); }
    for (let k = 0; k < 5; k++) b.tube([[Math.sin(k * 1.3) * 0.2, 0.7, Math.cos(k * 1.3) * 0.2], [Math.sin(k * 1.3) * 0.5, 0.42, Math.cos(k * 1.3) * 0.5], [Math.sin(k * 1.3 + 0.2) * 0.95, 0.32, Math.cos(k * 1.3 + 0.2) * 0.95]], (t) => 0.15 - 0.1 * t, 6, bark);
    mass(b, crown, 0.04);
    b.at([0.95, 2.35, 0.5], 0, () => { b.tube([[-0.45, 0.95, -0.2], [0, 0.32, 0]], 0.012, 4, { color: 0xb08a58, kind: 'straw', ghost: true }); lantern(b, 0.05, 1.1, 1, 7); });
  });
  // On the right, a cloth over a bench, and two small ones in the wall.
  const [r0, r1] = [right.long - 13.5, right.long - 3], up = (x: number, z: number, y: number): P3 => { const { at: [u, , r], yaw } = right.spot(x); return [u + Math.sin(yaw) * z, 19.4 + level(right, x) + y, r + Math.cos(yaw) * z]; };
  sail(b, [up(r0, 0.1, 3.75), up(r1, 0.1, 4.05), up(r1 - 0.4, 4.1, 2.7), up(r0 + 0.7, 4.3, 3.0)], 0xe9c98a, 0.75);
  for (const [x, z, y] of [[r1 - 0.4, 4.1, 2.8], [r0 + 0.7, 4.3, 3.1]]) onWall(b, right, x, level(right, x), z, () => timber(b, [0, 0, 0], [0.05, y, 0], 0.13));
  // The bath of the road, the one that is free: a bench of tiles, a long trough, towels, jars of clean water, a lamp for the late ones.
  const bath = (r0 + r1) / 2 + 1.4, wash = (dx: number, z: number, draw: () => void, y = 0, turn = 0) => onWall(b, right, bath + dx, level(right, bath) + 0.03 + y, z, draw, turn);
  wash(0, 0.4, () => {
    b.box(5.2, 0.44, 0.62, { color: 0xe6cf9f, wear: 0.15, bevel: 0.05 }); b.at([0, 0.44, 0.02], 0, () => b.box(5.3, 0.06, 0.7, { color: HUE.foot, kind: 'terracotta', wear: 0.15, bevel: 0.03 }));
    for (let k = 0; k < 17; k++) for (const y of [0.07, 0.25]) b.at([-2.4 + k * 0.3, y, 0.32], 0, () => b.box(0.17, 0.16, 0.02, { color: (k + (y > 0.1 ? 1 : 0)) % 2 ? 0x3f8f9a : HUE.ivory, kind: 'terracotta', bevel: 0.01, ghost: true, fine: true }), 0, 0);
  });
  wash(0, 0.86, () => footBath(b, 5, 0.8, 0.34));
  wash(-2.1, 0.12, () => { main(b, [[0, 1.6, -0.1], [0, 1.6, 0.16], [0, 1.15, 0.16], [0, 1.15, 1.05], [0, 0.95, 1.05]], 0.075, { every: 4 }); b.at([0, 0.93, 1.05], 0, () => veil(b, 0.16, 0.66, 0.02)); });
  for (const [dx, c, d] of [[-0.8, HUE.linen, HUE.red], [-0.3, 0xd9a24a, HUE.ivory], [1.5, HUE.linen, 0x3f8f9a], [2.0, HUE.red, HUE.ivory]] as const) wash(dx, 0.1, () => { b.lathe([[0.03, -0.02], [0.03, 0.05], [0, 0.06]], 6, { color: HUE.wood, kind: 'wood', ghost: true }); b.at([0, 0, 0.03], 0, () => towel(b, 0.42, 0.72, c, d)); }, 1.75);
  for (const [dx, z, r, j, c] of [[3.1, 0.5, 0.36, 0.86, 0x3b4a9a], [3.75, 0.75, 0.29, 0.62, 0xb8623c], [-3.1, 0.55, 0.33, 0.78, 0xa9553b]] as const) wash(dx, z, () => jar(b, r, j, c), 0, b.random() * 6);
  wash(-2.95, 1.5, () => { stool(b); b.at([0, 0.42, 0], 0, () => basket(b, 0.17, 0.16)); });
  wash(0.7, 2.2, () => lantern(b, 0.55, 1.25, 1.25, 8), 2.95); wash(0.7, 0.3, () => timber(b, [0, 0, -0.3], [0, 0.1, 2.05], 0.07), 2.95);
  onWall(b, right, 6.2, 1.72, -0.28, () => { b.at([0, 0, 0], 0, () => pot(b, 0.3, 0.6, HUE.water, 'none')); b.at([0.36, 0, 0.12], 0, () => b.lathe([[0.05, 0], [0.05, 0.1], [0.015, 0.12], [0, 0.15]], 8, { color: HUE.light, kind: 'lamp', glow: 0.7, ghost: true })); });
  onWall(b, right, 8.4, 1.92, -0.25, () => child(b, { mood: 'asleep', r: 0.16, scarf: HUE.red }));
  for (const x of [3.3, right.long - 2]) onWall(b, right, x, h - 0.3, 0, () => flag(b, 1.05, 2.4));
  // The earth of the hill over both, and what leans from it.
  for (const [path, spans] of [[left, [[0.5, 6], [9, 13], [19, 24]]], [right, [[1, 4.5], [9, 14], [18, 24]]]] as const) for (const [from, to] of spans) { const list: { at: P3; r: number }[] = []; for (let x = from; x < to; x += 1.05) { const { at: [u, , r], yaw } = path.spot(x), z = -b.between(0.5, 1.3); list.push({ at: [u + Math.sin(yaw) * z, LOW.y + b.between(0.3, 0.8), r + Math.cos(yaw) * z], r: b.between(0.5, 0.9) }); } mass(b, list, from < 5 ? 0.5 : 0.08); }
}
