import { adobe, chimney, parapet, stone, tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, noise, outline, Path, prism, rect, round } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { banner, basket, climber, door, flange, foliage, HUE, jug, lantern, pot, sash, shelf, shutters, sill, timber, towel, valve } from '../fittings';
import { bowl, cushion, hat, hung, pegs, pour, prop, roofing, rootSock, rope, walls } from '../parts-b';
import type { House } from '../house';
import { SEATS as PLACES, waterLevel } from '../plan';
import * as THREE from 'three';

const WALL: Look = { color: 0xdcc284, wear: 0.12 }, FOOT: Look = { color: HUE.foot, wear: 0.16 }, IN: Look = { color: 0xc08e58, wear: 0.16 }, PILLAR: Look = { color: 0xd9c39b, wear: 0.14 }, CAP: Look = { color: HUE.foot, kind: 'terracotta', wear: 0.14 };
const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.12, ghost: true }, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.12 };
const GLAZED = 0x34473f, PALE = 0xecd9ae;
/** The water before the house, in its frame: it goes down with the street. */
const water = (x: number): number => { const own = PLACES.get('repose')!; return waterLevel((own.s0 + own.s1) / 2 - x) - own.y; };
/** Where they sit, and the wet step their roots lie on: the last one, at the level of the water before them. */
const SEAT = -0.12, WET = water(-0.2) + 0.035;
/** The steps: how high each one is, and where it ends. */
const STEPS: [top: number, from: number, to: number][] = [[SEAT + 0.03, -0.06, 0.5], [SEAT, 0.44, 1.02], [WET, 0.96, 1.6], [WET - 0.3, 1.54, 2.3]];
/** Where people sit: two hollows, and a third one that nobody takes. */
const SEATS = [-0.64, 0.34, 1.78];

/**
 * The elders came to sit here on the evening of the cut, by the last mouth that ran, and never left: two places are worn
 * into the stone, and a third one, whose cup is still filled each morning. Those who can no longer walk are planted in
 * armchairs, great pots on wheels, which a rail takes from the shade to the sun.
 */
export const house: House = {
  name: 'Le Repos', w: 16, deep: 6.6,
  draw(b: Builder): void { bank(b); roots(b); loggia(b); kitchen(b); spring(b); armchairs(b); belongings(b); },
  folk: [
    { who: 'onion', at: [SEATS[0], SEAT - 0.24, 0.8], face: 0.3, act: 'tell', size: 1.32 },
    { who: 'beet', at: [SEATS[1], SEAT - 0.23, 0.8], face: -0.3, act: 'hark', size: 1.24 },
    { who: 'aubergine.4', at: [1.05, 0.45, -1.5], face: -0.25, act: 'sleep' },
    { who: 'garlic.2', at: [-5.5, 0.45, -1.5], face: 0.5, act: 'sleep' },
  ],
};

function bank(b: Builder): void {
  // The quay itself, then the steps cut in it.
  b.clay(fuse(0, box(16, 1.44, 5.8, 0.04).at(0, -1.5, -2.9)), { color: 0xb6956a, kind: 'stone', wear: 0.2 }, { cell: 0.16, error: 0.012 });
  const x0 = -2.95, x1 = 5.1;
  STEPS.forEach(([top, from, to], row) => {
    const count = 6 + (row % 2), each = (x1 - x0) / count;
    let x = x0;
    for (let k = 0; k < count; k++) {
      const w = k === count - 1 ? x1 - x : each * b.between(0.78, 1.22), middle = x + w / 2, tone = tinted(b, row > 1 ? b.pick([0xb39a74, 0xa98f70]) : b.pick([0xcdb088, 0xc4a08c, 0xd9c19a, 0xb99c88, 0xcbb08a]), 0.09), damp = tinted(b, 0x7d7455, 0.1), moss = 0x5c6a42, d = to - from;
      // Two places are hollow: eleven years of the same people.
      const seats = row === 1 ? SEATS.map((s, n) => ellipsoid(0.27, n === 2 ? 0.02 : 0.05, 0.3).at(s - middle, top + 0.012, d / 2 - 0.12)) : [];
      const own = box(w - 0.014, 0.5, d, 0.045).at(0, top - 0.5, 0).uneven(0.012, 0.3, k + row * 7, 2);
      const lip = ellipsoid(w * 0.4, 0.03, d * 0.7).at(b.between(-0.2, 0.2), top + 0.012, d * 0.35);
      b.at([middle, 0, (from + to) / 2], b.between(-0.01, 0.01), () => b.clay(carve(0.02, own, lip, ...seats), (px, y, z) => { const n = noise(px * 3 + x * 3, y * 6, z * 3) * 0.05, h = y + n; return { color: row > 1 && h < water(middle + px) + 0.012 ? moss : row > 1 && h < water(middle + px) + 0.06 ? damp : tone, kind: 'stone', wear: 0.08 }; }, { cell: 0.06, error: 0.009, care: 0.3, floor: top - 0.44 }));
      x += w;
    }
  });
  // Two blocks at the end of the steps, for the pots.
  b.at([3.12, -0.95, 1.6], 0.03, () => stone(b, 1.1, 0.82, 0.8, { color: 0xc9ab80, kind: 'stone', wear: 0.1 }, { bites: 7, deep: 0.08, round: 0.06 }));
  b.at([4.36, -0.95, 1.52], -0.03, () => stone(b, 1.34, 0.66, 0.66, { color: 0xb99b74, kind: 'stone', wear: 0.1 }, { bites: 7, deep: 0.08, round: 0.06 }));
  // The two cheeks: one carries the pipe.
  for (const [cx, w, list] of [[-3.72, 1.5, [[0.02, 0.72], [-0.2, 1.42]]], [5.62, 1.0, [[0.02, 0.95], [-0.24, 1.75]]]] as const) for (const [top, far] of list) { b.at([cx, 0, 0], 0, () => { for (const s of [-0.25, 0.25]) b.at([s * w, -1.5, far / 2 - 0.05], b.between(-0.012, 0.012), () => stone(b, w / 2 - 0.01, 1.5 + top + b.between(-0.012, 0.012), far + 0.1, { color: tinted(b, 0xc4a77c, 0.09), kind: 'stone', wear: 0.1 }, { bites: 6, deep: 0.07, round: 0.055, cell: 0.075 }, { error: 0.009, care: 0.2 })); }); }
  // The quay on each side, courses of old stone down to the bed.
  for (const [from, to] of [[-8, -4.47], [6.12, 8]]) for (let row = 0; row < 3; row++) { let at = from; while (at < to - 0.05) { const w = Math.min(to - at, b.between(0.55, 1.0)), left = to - at - w; const own = left < 0.3 ? to - at : w; b.at([at + own / 2, -1.5 + row * 0.5, 0.02], b.between(-0.01, 0.01), () => stone(b, own - 0.014, 0.49 + (row === 2 ? 0.03 : 0), 0.34 + b.between(0, 0.05), { color: tinted(b, row ? 0xc0a378 : 0x8d8059, 0.1), kind: 'stone', wear: 0.12 }, { bites: 5, deep: 0.05, cell: 0.075 }, { error: 0.009, care: 0.2 })); at += own; } }
  // The floor: worn flags of terracotta, larger ones outside.
  paving(b, -1.6, 7.7, -3.9, -0.02, 0.44, 0xb5694a);
  paving(b, -7.9, -1.6, -3.2, -0.02, 0.66, 0xc29a72);
}
/** Square tiles laid by eye. */
function paving(b: Builder, x0: number, x1: number, z0: number, z1: number, size: number, color: number): void {
  const nx = Math.round((x1 - x0) / size), nz = Math.round((z1 - z0) / size), w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) b.at([x0 + (i + 0.5 + (j % 2 ? 0.18 : -0.12)) * w, -0.045 + b.between(-0.006, 0.006), z0 + (j + 0.5) * d], b.between(-0.012, 0.012), () => b.box(w - 0.016, 0.05, d - 0.016, { color: tinted(b, color, 0.12), kind: color === 0xb5694a ? 'terracotta' : 'stone', wear: 0.15, bevel: 0.014, front: true, ghost: true }));
}

const RUN = 5.2, DROP = 1.02, BACK = -4.25, TOP = 4.2;
/** Under the roof, at z. */
const under = (z: number): number => TOP - (DROP * (z - BACK)) / RUN - 0.2;
function loggia(b: Builder): void {
  const gable = (x: number, thick: number) => prism(outline([[-4.35, -0.6], [0, -0.6], [0, under(0)], [-4.35, under(-4.35)]]), -thick / 2, thick / 2, 0.06).at(x, 0, 0, -Math.PI / 2);
  const spring = 1.42;
  walls(b, {
    look: WALL, foot: { h: 0.4, look: FOOT, out: 0.03 }, reveal: IN, soft: 0.07, chips: 2, cell: 0.075, hand: 0.045,
    bodies: [
      { w: 9.4, h: under(-0.3) + 0.04, d: 0.62, at: [3.0, 0, -0.33], round: 0.1, batter: 0.03 },
      { w: 9.4, h: under(-4.1), d: 0.5, at: [3.0, 0, -4.1], round: 0.1, batter: 0.03 },
    ],
    more: [gable(-1.42, 0.6), gable(7.42, 0.5), box(0.8, 0.5, 2.6, 0.1).at(6.85, 0, -2.2)],
    holes: [
      { flat: archway(2.85, 2.7, 0, 0, 1.18), at: [0.72, -0.1, 0], deep: 1.1, flare: 0 },
      { flat: archway(2.15, 2.5, 0, 0, 0.96), at: [3.95, -0.1, 0], deep: 1.1, flare: 0 },
      { flat: rect(0.72, 0.85, 0, 0.42, 0.1), at: [6.35, 1.15, 0], deep: 1.1, flare: 0.05 },
      { flat: archway(2.3, 2.65, 0, 0, 1.08), at: [-1.72, -0.1, -2.2], yaw: -Math.PI / 2, deep: 0.9, flare: 0 },
      { flat: archway(1.7, 2.4, 0, 0, 0.82), at: [1.1, -0.1, -3.85], deep: 0.9, flare: 0 },
      { flat: rect(1.1, 0.75, 0, 0.37, 0.09), at: [3.1, 1.2, -3.85], deep: 0.22 },
    ],
    scars: [{ at: [2.35, 0.55, 0], size: 0.62, tall: 1.1 }, { at: [7.4, 2.7, 0], size: 0.8, tall: 0.7 }, { at: [5.4, 0.3, 0], size: 0.9, tall: 0.5 }, { at: [-1.72, 2.75, -0.4], size: 0.6, tall: 0.8 }],
  }, [
    // Under the capitals nobody has had the courage to paint again; inside, the ochre of the first year.
    { in: box(12, 2.4, 1.0).at(3, -1 + spring - 1.4, -0.33), look: PILLAR }, { in: box(8.55, 6, 3.72).at(3.0, -1, -2.0), look: (_, y) => ({ color: y > 2.3 ? 0xa9773f : 0xbf8d50, wear: 0.15 }) },
  ]);
  // The thresholds, hollowed by the wheels of the armchairs.
  for (const [x, w] of [[0.72, 2.85], [3.95, 2.15]]) for (const s of [-1, 1]) b.at([x + (s * w) / 4, -0.16, -0.32], b.between(-0.01, 0.01), () => stone(b, w / 2 - 0.012, 0.175, 0.7, { color: tinted(b, 0xcdb088, 0.07), kind: 'stone', wear: 0.1 }, { bites: 4, deep: 0.04 }));
  // Where the arches start: a course of fired earth, wider than its pillar.
  for (const [x, w, z, d] of [[-1.22, 1.06, -0.33, 0.8], [2.5, 0.88, -0.33, 0.8], [5.34, 0.72, -0.33, 0.8], [-1.44, 0.74, -3.66, 0.66]] as const) b.at([x, spring - 0.09, z], b.between(-0.012, 0.012), () => stone(b, w, 0.19, d, { ...CAP, color: tinted(b, CAP.color, 0.06) }, { round: 0.06, bites: 2, deep: 0.03, nicks: 3 }));
  b.at([2.94, 0, 0], 0, () => {
    b.at([0, TOP, BACK], 0, () => roofing(b, 9.9, { run: RUN, drop: DROP, sag: 0.1, droop: (u, t) => 0.42 * Math.max(0, 1 - u / 0.2) ** 2 * t + 0.1 * Math.max(0, (u - 0.85) / 0.15) ** 2, color: GLAZED, other: 0x9c5a3e, share: 0.1, moss: 0.28, tile: 0.31, step: 0.5, rafters: 0.62, thick: 0.16, past: 0.12, from: 0.02 }));
  });
  // Inside: the beams of the roof on a long one, a light in each bay.
  timber(b, [-1.3, under(-2.2) - 0.02, -2.2], [7.3, under(-2.2) - 0.05, -2.2], 0.17, 0.2);
  b.at([0.72, 2.6, -0.33], 0, () => { b.lathe([[0.1, 0.02], [0.09, -0.03], [0, -0.05]], 12, { color: HUE.iron, kind: 'metal', ghost: true }); lantern(b, 0.16, 1.3, 1, 7); });
  b.at([3.95, under(-2.2) - 0.16, -2.2], 0, () => lantern(b, 0.3, 1.0, 1, 7));
  b.at([-1.3, 2.72, 0.02], 0, () => banner(b, 0.66, 1.4));
}

/** Where the infusion is made: a low cube, its fat chimney, one door for the kettle and one for the news. */
function kitchen(b: Builder): void {
  adobe(b, {
    look: { color: 0xd3a878, wear: 0.14 }, foot: { h: 0.45, look: FOOT, out: 0.04 }, reveal: IN, soft: 0.06, chips: 6, cell: 0.08,
    bodies: [{ w: 5.1, h: 3.5, d: 3.4, at: [-5.35, 0, -4.7], parapet: [0.36, 0.34], worn: 1, batter: 0.13, round: 0.24 }, { w: 1.7, h: 2.5, d: 0.9, at: [-7.05, 0, -2.75], round: 0.2, batter: 0.08 }],
    holes: [
      { flat: archway(0.9, 1.88), at: [-4.75, 0.02, -3.0], deep: 0.34, flare: 0.05 },
      { flat: rect(0.6, 0.78, 0, 0.39, 0.05), at: [-3.55, 1.3, -3.0], deep: 0.3 },
      { flat: round(0.2, 0, 0.2), at: [-5.85, 2.35, -3.0], deep: 0.3 },
      { flat: archway(0.95, 0.85, 0, 0, 0.42), at: [-7.05, 0.72, -2.3], deep: 0.7, flare: 0.04 },
    ],
    scars: [{ at: [-7.7, 2.9, -3.0], size: 0.8, tall: 0.6 }, { at: [-2.85, 3.1, -3.0], size: 0.6, tall: 0.8 }],
  });
  b.at([-4.75, 0.02, -3.3], 0, () => door(b, 0.84, 1.84, HUE.slate, { ajar: 0.5 }));
  b.at([-3.55, 1.3, -3.28], 0, () => sash(b, 0.6, 0.78, { frame: HUE.slate, lit: 0.6 })); b.at([-3.55, 1.28, -3.0], 0, () => { sill(b, 0.62, 0.36); shutters(b, 0.62, 0.8, HUE.slate, [0.15, 0.5]); b.at([0, 0, 0.12], 0, () => pot(b, 0.11, 0.17, HUE.tile, 'flower')); });
  // The stove, open on the terrace: the kettle has not cooled since.
  b.at([-7.05, 0.72, -2.55], 0, () => {
    b.at([0, 0.02, -0.28], 0, () => { b.slab([[-0.36, 0], [0.36, 0], [0.3, 0.3], [-0.3, 0.3]], 0.02, { color: HUE.fire, kind: 'lamp', glow: 0.9, front: true, bevel: 0, ghost: true }); for (let k = 0; k < 7; k++) b.blade([b.between(-0.25, 0.25), 0, 0.1], b.random() * 6, 1.4, b.between(0.12, 0.26), 0.08, 0.1, 0xff8a1e, 0xffd45a, 3); });
    b.at([0.02, 0.24, 0.02], 0, () => { for (const x of [-0.3, 0.3]) b.tube([[x, -0.24, 0], [x, 0.02, 0]], 0.016, 5, { color: HUE.iron, kind: 'metal', ghost: true }); b.tube([[-0.34, 0.02, 0], [0.34, 0.02, 0]], 0.018, 5, { color: HUE.iron, kind: 'metal', ghost: true }); kettle(b); });
    b.lamp([0, 0.4, 0.5], 4, 1.6);
  });
  b.at([-7.05, 2.45, -2.95], 0, () => chimney(b, 1.65, 0.62, { color: 0xd3a878 }));
}
function kettle(b: Builder, r = 0.17): void {
  b.lathe([[r * 0.8, 0.03], [r, 0.07], [r * 0.94, 0.17], [r * 0.5, 0.25], [r * 0.46, 0.27], [r * 0.2, 0.29], [0, 0.31]], 16, { color: 0x8f6a52, kind: 'copper', wear: 0.2, ghost: true });
  b.tube(curve([[r * 0.85, 0.12, 0], [r * 1.35, 0.17, 0], [r * 1.6, 0.27, 0]], 6), (t) => 0.03 - 0.012 * t, 7, { color: 0x8f6a52, kind: 'copper', ghost: true });
  b.tube(curve([[-r * 0.7, 0.22, 0], [-r * 0.5, 0.4, 0], [r * 0.5, 0.4, 0], [r * 0.7, 0.22, 0]], 10), 0.012, 5, { color: HUE.iron, kind: 'metal', ghost: true });
}

/** From the main of the street, behind the parapet, out over the steps: the last mouth that ran. */
function spring(b: Builder): void {
  // The parapet comes down from the pillar in one curve and ends in a roll.
  const crest = (x: number): number => { const t = Math.min(1, Math.max(0, (-1.6 - x) / 2.1)); return 1.34 - 0.86 * t * t * (3 - 2 * t); }, line: P2[] = [[-1.55, -0.4]];
  line.push([-1.55, crest(-1.55)]); for (let k = 1; k <= 14; k++) { const x = -1.55 - k * 0.2; line.push([x, crest(x)]); } line.push([-4.35, -0.4]);
  const flat = outline(line.reverse());
  b.clay(prism(flat, -0.2, 0.2, 0.1).at(0, 0, -0.22).wobble(0.03, 1.2, 4).uneven(0.012, 0.4, 4, 2), (x, y) => (y > crest(x) - 0.1 - 0.02 * noise(x * 5, y * 5, 0) ? { ...CAP, kind: 'plaster' } : y < 0.16 + 0.05 * noise(x * 3, 0, 2) ? FOOT : WALL), { cell: 0.05, error: 0.005, floor: -0.1 });
  const x = -3.72, r = 0.185, iron: Look = { color: HUE.water, kind: 'metal', wear: 0.16 };
  // Up from under the terrace, over the parapet, down on its block, then out.
  const main = [[x, -0.1, -0.75], [x, 0.78, -0.75], [x, 0.92, -0.62], [x, 0.94, -0.3], [x, 0.9, -0.02], [x, 0.74, 0.12], [x, 0.44, 0.14], [x, 0.28, 0.24], [x, 0.24, 0.42], [x, 0.24, 1.12]] as P3[];
  b.tube([main[0], main[1], ...curve(main.slice(1, 9), 22).slice(1), main[9]], r, 18, iron);
  for (const [at, way] of [[[x, 0.62, -0.75], [0, 1, 0]], [[x, 0.93, -0.3], [0, 0, 1]], [[x, 0.56, 0.13], [0, -1, 0]], [[x, 0.24, 0.5], [0, 0, 1]], [[x, 0.24, 0.86], [0, 0, 1]]] as [P3, P3][]) flange(b, at, new THREE.Vector3(...way), r, { color: HUE.water, kind: 'metal', wear: 0.3 });
  // A strap of iron holds it on the stone.
  b.at([x, 0, 0.68], 0, () => { for (const s of [-1, 1]) b.at([s * 0.24, -0.2, 0], 0, () => b.box(0.07, 0.42, 0.12, { color: 0x4d4a52, kind: 'metal', wear: 0.2, bevel: 0.01 })); b.tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [Math.cos(a) * 0.235, 0.24 + Math.sin(a) * 0.235, 0] as P3; }), 0.04, 6, { color: 0x4d4a52, kind: 'metal', wear: 0.2, ghost: true }); });
  // The brass, polished by those who have checked that it still turns.
  b.clay(fuse(0.03, cylinder(0.21, 0.42, 0.04).at(x, 0.24, 1.02, 0, Math.PI / 2), cylinder(0.265, 0.07, 0.02).at(x, 0.24, 1.0, 0, Math.PI / 2), cylinder(0.265, 0.07, 0.02).at(x, 0.24, 1.38, 0, Math.PI / 2), cylinder(0.13, 0.4, 0.03).at(x, 0.24, 1.22), cylinder(0.17, 0.06, 0.02).at(x, 0.52, 1.22)), BRASS, { cell: 0.035, error: 0.004, care: 0.5 });
  b.at([x, 0.6, 1.22], 0, () => valve(b, 0.27, 0.16), -Math.PI / 2);
  b.tube(curve([[x, 0.24, 1.42], [x, 0.24, 1.55], [x, 0.18, 1.7], [x, 0.0, 1.76]], 12), 0.14, 14, iron);
  flange(b, [x, 0.02, 1.76], new THREE.Vector3(0, -1, 0), 0.13, { color: HUE.water, kind: 'metal', wear: 0.35 });
  b.at([x, -0.02, 1.76], 0, () => pour(b, -0.02 - water(x), 0.11, 0.02));
}

/** A great pot on four wheels, a back and two arms: one is planted there at breakfast. */
function armchair(b: Builder, cloth: number): void {
  for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) b.at([x, 0.1, z], 0, () => b.lathe([[0.02, -0.022], [0.09, -0.024], [0.112, -0.012], [0.095, 0.01], [0.095, 0.026], [0.02, 0.022]], 12, { color: HUE.iron, kind: 'metal', wear: 0.2, ghost: true }), 0, Math.PI / 2);
  b.at([0, 0.13, 0], 0, () => b.box(0.72, 0.06, 0.7, { ...WOOD, bevel: 0.015, soft: true }, 0.12));
  b.lathe([[0.27, 0.19], [0.285, 0.2], [0.365, 0.5], [0.37, 0.52], [0.43, 0.525], [0.445, 0.55], [0.445, 0.69], [0.42, 0.715], [0.375, 0.7], [0.36, 0.62]], 24, { color: tinted(b, HUE.tile, 0.09), kind: 'terracotta', wear: 0.14 });
  b.lathe([[0.37, 0.63], [0.2, 0.66], [0, 0.665]], 14, { color: 0x5f4230, kind: 'sand', ghost: true });
  // Bent staves out of the earth, a cushion tied to them, two arms polished by the hands.
  for (const s of [-1, 0, 1]) b.tube(curve([[s * 0.2, 0.6, -0.28], [s * 0.27, 0.95, -0.4], [s * 0.25, 1.42, -0.5]], 8), 0.03, 7, WOOD);
  b.tube(curve([[-0.33, 1.32, -0.44], [0, 1.45, -0.55], [0.33, 1.32, -0.44]], 10), 0.04, 7, WOOD);
  for (const s of [-1, 1]) b.tube(curve([[s * 0.27, 1.02, -0.42], [s * 0.47, 1.02, -0.12], [s * 0.46, 0.98, 0.2], [s * 0.4, 0.68, 0.26]], 12), 0.034, 7, { ...WOOD, color: 0x91603a });
  b.at([0, 0.88, -0.4], 0, () => b.clay(box(0.52, 0.44, 0.13, 0.06).uneven(0.012, 0.15, 5), (x) => ({ color: Math.abs(Math.abs(x) - 0.15) < 0.025 ? HUE.chevron : cloth, kind: 'cloth', wear: 0.2, ghost: true }), { cell: 0.032, error: 0.004, care: 0.5 }), -0.1);
}
function armchairs(b: Builder): void {
  // Two rails, from the back of the loggia to the end of the terrace: the shade costs nothing, one is pushed.
  for (const z of [-1.72, -1.28]) { b.at([0, 0.006, z], 0, () => { b.box(12.8, 0.03, 0.045, { ...BRASS, bevel: 0.006, ghost: true }); }); }
  for (const x of [-6.4, 6.4]) b.at([x, 0, -1.5], 0, () => timber(b, [0, 0.09, -0.34], [0, 0.09, 0.34], 0.16, 0.18));
  b.at([-5.5, 0, -1.5], 0.5, () => { armchair(b, 0x56697f); blanket(b, 0xa8452f); b.at([0.5, 0, -0.45], 0, () => prop(b, 1.3, -0.12)); });
  b.at([1.05, 0, -1.5], -0.25, () => { armchair(b, HUE.red); blanket(b, 0x4c6272); });
  b.at([3.45, 0, -1.5], 0.3, () => { armchair(b, 0x6d8a5a); b.at([0.05, 0.66, 0.02], 0, () => foliage(b, [{ at: [0, 0.1, 0], r: 0.16 }, { at: [0.1, 0.24, 0], r: 0.13 }], { leaf: 0.11, thick: 1.2 })); });
}
/** Over the rim of the pot, on the knees nobody has any more. */
function blanket(b: Builder, color: number): void {
  b.sheet((u, v) => { const a = (0.5 - u) * 2.6, r = 0.38 + 0.09 * Math.min(1, v * 3.3) + 0.02 * Math.sin(a * 7), y = v < 0.3 ? 0.735 - 0.02 * v : 0.729 - (v - 0.3) * 0.6; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 18, 9, 0.014, { color, kind: 'cloth', wear: 0.15, ghost: true }, undefined, (u, v) => (Math.abs(v - 0.62 - 0.06 * Math.asin(Math.sin(u * 40))) < 0.055 ? HUE.chevron : v > 0.93 ? HUE.ivory : color));
}

/** What they came for: long pale roots that spread on the wet stone, go over its edge and drink. */
function roots(b: Builder): void {
  [[SEATS[0], 0.3, 1.32, 0], [SEATS[1], -0.3, 1.24, 1]].forEach(([x, face, size, who]) => { for (const side of [-1, 1]) {
    const hx = side * 0.11 * size, hz = 0.21 * size, ax = x + Math.cos(face) * hx + Math.sin(face) * hz, az = 0.8 - Math.sin(face) * hx + Math.cos(face) * hz, floor = WET + 0.012;
    for (let k = 0; k < 5; k++) {
      const a = face * 0.5 + (k - 2) * 0.36 + side * 0.1 + b.between(-0.08, 0.08), long = b.between(0.42, 0.62) - 0.05 * Math.abs(k - 2), wave = b.between(-0.05, 0.05), end = az + Math.cos(a) * long, over = end > 1.58, thick = 0.034 - 0.003 * Math.abs(k - 2);
      const at = (t: number, y: number, by = 0): P3 => [ax + Math.sin(a) * long * t + by, y, az + Math.cos(a) * long * t];
      const line = [[ax + Math.sin(a) * 0.02, floor + 0.2, az] as P3, at(0.1, floor + 0.09), at(0.32, floor + 0.022, wave * 0.5), at(0.62, floor + 0.016, wave)];
      // Those that reach the edge hang in the current; the others only lie in the wet.
      if (over) line.push([ax + Math.sin(a) * long * 0.86, floor + 0.012, 1.585], [ax + Math.sin(a) * long, water(ax) - 0.02, 1.665], [ax + Math.sin(a) * long * 1.05 + wave, water(ax) - 0.16, 1.71]); else line.push(at(0.85, floor + 0.006, wave * 0.4), at(1, floor - 0.012, -wave));
      b.tube(curve(line, 16), (t) => thick * (1 - 0.72 * t) * (1 + 0.1 * Math.sin(t * 26 + k)) + 0.002, 7, { color: tinted(b, who ? 0xe6bfa0 : PALE, 0.05), kind: 'plain', ghost: true });
      if (over) for (const [d, turn] of [[0.045, 2.6], [0.085, 1.7]]) { const from = b.random() * 6; b.tube(Array.from({ length: 9 }, (_, n) => { const c = from + (n / 8) * turn; return [ax + Math.sin(a) * long + Math.cos(c) * d, water(ax) + 0.004, 1.68 + Math.sin(c) * d] as P3; }), (t) => 0.002 + 0.006 * Math.sin(Math.PI * t), 4, { color: 0xc9f0ee, kind: 'plain', ghost: true, fine: true }, false); }
    }
  } });
  // The water licks the edge of the stone.
  for (let x = -2.7; x < 2.4;) { const w = b.between(0.3, 0.8), y = water(x + w / 2) + 0.004, z = 1.615 + b.between(-0.01, 0.02); b.tube(Array.from({ length: 7 }, (_, k) => [x + (k / 6) * w, y, z + 0.015 * Math.sin(k * 1.9 + x)] as P3), (t) => 0.003 + 0.011 * Math.sin(Math.PI * t), 4, { color: 0xbfe6e4, kind: 'plain', ghost: true, fine: true }, false); x += w + b.between(0.05, 0.3); }
  // A lamp on a crook, for the evenings: it finds their two faces.
  b.at([1.12, SEAT, 0.72], 0, () => { b.tube(curve([[0, 0, 0], [0.02, 0.7, 0], [0, 1.18, 0.02], [-0.08, 1.36, 0.06], [-0.22, 1.36, 0.1], [-0.27, 1.27, 0.12]], 18), (t) => 0.026 - 0.008 * t, 7, WOOD); b.at([-0.27, 1.29, 0.12], 0, () => lantern(b, 0.05, 0.8, 0.9, 3.2)); });
}

function belongings(b: Builder): void {
  // Three cushions. The third one has a hat on it, and its cup is full.
  b.at([SEATS[0], SEAT, 0.74], 0.05, () => cushion(b, 0.56, 0.44, 0.05, 0x56697f, HUE.ivory)); b.at([SEATS[1], SEAT, 0.74], -0.04, () => cushion(b, 0.56, 0.44, 0.05, HUE.red));
  b.at([SEATS[2], SEAT, 0.72], 0.1, () => { cushion(b, 0.52, 0.42, 0.11, 0xc99a4a, HUE.ivory); b.at([0.02, 0.09, -0.02], 0.5, () => hat(b, 0.25, 0x7a5335, 0x56697f)); b.at([0.42, 0, 0.14], 0, () => bowl(b, 0.075, HUE.ivory, 0x9a5a2a)); });
  b.at([0.92, SEAT + 0.03, 0.2], 0.4, () => glasses(b)); b.at([-0.14, SEAT + 0.03, 0.26], 0.2, () => { b.lathe([[0.17, 0], [0.19, 0.015], [0.19, 0.03], [0, 0.02]], 16, { ...BRASS, ghost: true }); b.at([-0.06, 0.02, 0.02], 0, () => bowl(b, 0.055, HUE.ivory, 0x9a5a2a)); b.at([0.07, 0.02, -0.03], 0, () => bowl(b, 0.055, 0x3f6f9a, 0x9a5a2a)); b.at([0.02, 0.02, 0.09], 0, () => bowl(b, 0.05, 0xb8623c)); });
  b.tube([[-1.02, SEAT + 0.03, 0.42], [-1.36, 0.72, 0.1], [-1.42, 0.8, 0.02], [-1.38, 0.86, -0.04]], 0.02, 7, { ...WOOD, color: 0x91603a });
  // Bottles kept cool in the current, on a string tied to an iron ring.
  b.at([2.5, WET, 1.62], 0, () => { b.tube(curve([[0, 0.02, 0], [0.12, 0.28, 0.02], [0.35, 0.33, 0]], 8), 0.01, 4, { color: 0xb08a55, kind: 'straw', ghost: true }); for (const [x, z, c] of [[-0.05, 0, 0x5d7f5c], [0.07, 0.06, 0x7a4c2e], [0.02, -0.09, 0x3f6f9a]] as const) b.at([x, -0.06, z], 0, () => b.lathe([[0.045, 0], [0.048, 0.16], [0.018, 0.23], [0.02, 0.29], [0, 0.29]], 10, { color: c, kind: 'glass', ghost: true }), 0.12, x); });
  // Pots, where the splashes reach.
  b.at([3.1, -0.13, 1.55], 0.3, () => pot(b, 0.27, 0.42, HUE.tile, 'agave'));
  b.at([3.52, -0.13, 1.7], 0, () => pot(b, 0.12, 0.17, 0x9c5a3a, 'herb'));
  b.at([5.6, 0.02, 0.42], 0, () => pot(b, 0.3, 0.52, 0xa8552f, 'flower')); b.at([5.95, -0.24, 1.35], 0, () => pot(b, 0.2, 0.26, HUE.tile, 'agave')); b.at([5.35, -0.24, 1.4], 0, () => pot(b, 0.13, 0.22, 0x3f6f9a, 'herb'));
  b.at([-4.2, 0.0, 0.3], 0, () => pot(b, 0.2, 0.3, HUE.tile, 'agave'));
  b.at([-2.3, 0, -0.7], 0, () => pot(b, 0.24, 0.5, 0xb8623c, 'herb')); b.at([-2.75, 0, -0.78], 0, () => pot(b, 0.15, 0.24, 0x9c5a3a, 'agave'));
  // The low wall of the terrace, pierced: feet can be seen from the street.
  parapet(b, new Path([[-7.98, 0, -0.2], [-4.36, 0, -0.2]]), { h: 0.8, thick: 0.32, bay: 0.72, ends: false, look: { color: 0xd8bd8f, kind: 'stone', wear: 0.08 }, cap: CAP });
  b.at([-5.2, 0.82, -0.16], 0, () => pot(b, 0.14, 0.24, 0x9c5a3a, 'flower')); b.at([-6.3, 0.82, -0.18], 0, () => pot(b, 0.17, 0.2, HUE.tile, 'agave')); b.at([-7.35, 0.82, -0.14], 0.3, () => towel(b, 0.42, 0.46, 0x56697f, HUE.ivory));
  // Socks for five roots, on a line between two pillars.
  const at = rope(b, [2.92, 1.98, -0.55], [4.98, 1.92, -0.6], 0.1, 0.008);
  for (const [t, c, d] of [[0.16, 0xc9774a, HUE.ivory], [0.3, 0xc9774a, HUE.ivory], [0.68, 0x5d7f8c, HUE.red]] as const) b.at(at(t), t, () => rootSock(b, c, d, 1.15));
  hung(b, at(0.4), at(0.6), 0.42, 0xefe2c6, HUE.red);
  // On the back wall: three hooks, cloaks for the evening, the herbs of the infusion, jars in their niche.
  b.at([4.75, 1.62, -3.84], 0, () => pegs(b, 1.3, 4, (k) => { if (k === 1) b.at([0, -0.02, 0.05], 0.2, () => hat(b, 0.22, 0xc9a35a, HUE.red), 1.35); else if (k === 0) hung(b, [-0.14, 0, 0], [0.14, 0, 0.02], 0.8, 0x8c5a3e, HUE.chevron); else if (k === 3) hung(b, [-0.12, 0, 0], [0.13, 0, 0.02], 0.62, 0x56697f, HUE.ivory); }));
  for (const [x, c, h] of [[2.72, 0x9a7a4a, 0.36], [3.0, 0xb8623c, 0.44], [3.28, 0x3f6f9a, 0.3], [3.5, 0xc9a35a, 0.24]] as const) b.at([x, 1.21, -3.95], x, () => jug(b, h, c));
  for (let k = 0; k < 6; k++) { const x = -0.6 + k * 0.42 + b.between(-0.08, 0.08), y = under(-2.2) - 0.14; b.tube([[x, y, -2.2], [x, y - 0.16, -2.2]], 0.008, 4, { color: 0xb08a55, kind: 'straw', ghost: true }); for (let j = 0; j < 9; j++) b.blade([x, y - 0.14, -2.2], j * 0.7, -1.2, b.between(0.22, 0.34), 0.05, 0.2, k % 2 ? 0x8a8a4a : 0xa8743a, k % 3 ? 0xb5a55a : 0xc77a5a, 2); }
  // A table with a game on it, seeds for men; nobody may touch it, it is the turn of the third one.
  b.at([4.55, 0, -2.75], 0.2, () => { b.lathe([[0.2, 0], [0.17, 0.05], [0.06, 0.12], [0.05, 0.48], [0.12, 0.54], [0.36, 0.55], [0.38, 0.57], [0.38, 0.6], [0, 0.61]], 18, { color: 0x91603a, kind: 'wood', wear: 0.1 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const own = (i + j) % 2; if (b.random() < 0.55) b.at([(i - 1.5) * 0.1, 0.61, (j - 1.5) * 0.1], b.random() * 3, () => b.lathe([[0, 0], [0.03, 0.008], [0.026, 0.026], [0, 0.034]], 8, { color: own ? 0x4a2f22 : 0xe2c98e, kind: 'plain', ghost: true, fine: true })); } });
  for (const [x, z, c] of [[4.0, -3.05, 0x9c5a3a], [5.15, -2.6, 0x8d6a48]] as const) b.at([x, 0, z], x, () => { b.lathe([[0.17, 0], [0.19, 0.04], [0.15, 0.2], [0.2, 0.38], [0.18, 0.4], [0, 0.4]], 14, { color: c, kind: 'wood', wear: 0.15 }); });
  b.at([6.85, 0.5, -1.7], Math.PI / 2, () => { cushion(b, 0.7, 0.5, 0.12, 0x6d8a5a, HUE.ivory); b.at([0.8, 0, 0], 0, () => cushion(b, 0.6, 0.5, 0.14, 0xb9543c)); });
  b.at([6.35, 1.13, 0.0], 0, () => { sill(b, 0.74, 0.4); b.at([-0.14, 0, 0.1], 0, () => pot(b, 0.12, 0.17, 0x9c5a3a, 'flower')); b.at([0.2, 0, 0.08], 0, () => jug(b, 0.24, 0x9a9088)); });
  b.at([-6.1, 0, -2.6], 0.2, () => basket(b, 0.24, 0.26, () => foliage(b, [{ at: [0, 0.05, 0], r: 0.2 }], { low: 0x8a6a2e, high: 0xb99a4a, leaf: 0.1, thick: 1.5 })));
  b.at([-5.5, 1.55, -3.0], 0, () => { shelf(b, 0.7, 0.24); for (const [x, c] of [[-0.22, 0x3f6f9a], [0, HUE.ivory], [0.2, 0xb8623c]] as const) b.at([x, 0, 0.13], 0, () => bowl(b, 0.08, c)); });
  // It has climbed over the kitchen from the leak of the main, and leans over the terrace.
  climber(b, [[-2.55, 0, -2.75], [-2.62, 1.5, -2.7], [-2.75, 2.9, -2.75], [-3.7, 3.55, -2.85], [-5.0, 3.62, -2.9], [-5.9, 3.5, -2.85]], { r: 0.4, hang: 1.0, flower: 0.62, thick: 1.1 });
}
/** Opera glasses: nothing that happens in the street is lost. */
function glasses(b: Builder): void {
  for (const s of [-1, 1]) b.at([s * 0.04, 0.045, 0], 0, () => b.lathe([[0.026, -0.05], [0.03, -0.045], [0.026, 0], [0.038, 0.05], [0.042, 0.055], [0.034, 0.055], [0, 0.04]], 12, { ...BRASS, color: s < 0 ? HUE.brass : 0xb98a3a, ghost: true }), Math.PI / 2);
  b.tube([[-0.04, 0.05, 0], [0.04, 0.05, 0]], 0.012, 6, { ...BRASS, ghost: true });
}
