import { stone, tinted } from '../../architecture/clay/masonry';
import { archway, box, outline, prism, rect, round, torus, type Flat } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { basket, bracket, climber, door, foliage, HUE, jug, lantern, main, plaque, pot, sash, sill, timber, towel } from '../fittings';
import { bench, bowl, cushion, cuttings, hat, shears, topiary, walls } from '../parts-b';
import type { House } from '../house';
import * as THREE from 'three';

const WALL: Look = { color: 0xf0c2ac, wear: 0.13 }, FOOT: Look = { color: 0xa84a38, wear: 0.16 }, SIDE: Look = { color: 0xf4dcb8, wear: 0.14 }, IN: Look = { color: 0xf2e3c0, wear: 0.08 }, LOW: Look = { color: 0x8fb8a6, wear: 0.16 };
const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.14, ghost: true }, TEAL = 0x3f8f83, TIMBER: Look = { color: TEAL, kind: 'wood', wear: 0.2, ghost: true }, IRON: Look = { color: 0x3a3634, kind: 'metal', wear: 0.14, ghost: true }, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.12, ghost: true };
/** The front wall, the bay in plan, its sill and its head; the chair under the glass. */
const FRONT = -0.45, SILL = 0.62, HEAD = 2.24, FLOOR = 0.36;
const BAY: P2[] = [[-3.75, FRONT], [-3.1, 0.42], [-0.35, 0.42], [0.3, FRONT]];
const CHAIR: P3 = [-2.42, FLOOR, -1.4], RILL = -2.45;

/**
 * She was in the chair, half her crown done, when the fountains stopped; she went out to see, for a minute. He has kept
 * the shears open since then. Her hat is on its hook and the chair stays free: the others are pruned standing. What he
 * cuts leaves by a rill under the window and crosses the street to the depot.
 */
export const house: House = {
  name: 'Salon de taille', w: 9, deep: 6,
  draw(b: Builder): void { shell(b); bay(b); glasshouse(b); salon(b); yard(b); street(b); },
  folk: [
    { who: 'leek', at: [-1.18, FLOOR, -1.22], face: -0.3, act: 'sleep' },
    { who: 'beet', at: [3.05, 0.02, -1.12], face: -0.1, act: 'sit' },
    { who: 'tomato.4', at: [3.85, 0.02, -1.1], face: -0.7, act: 'sit' },
  ],
};

function shell(b: Builder): void {
  const plan = outline(BAY.map(([x, z]) => [x, -z] as P2));
  const under = prism(plan, -0.6, SILL - 0.06, 0.04).at(0, 0, 0, 0, -Math.PI / 2);
  walls(b, {
    look: WALL, foot: { h: 0.4, look: FOOT, out: 0.04 }, reveal: IN, soft: 0.06, chips: 5, cell: 0.09, hand: 0.05,
    bodies: [
      { w: 6.5, h: 3.2, d: 4.9, at: [-1.2, 0, FRONT - 2.45], parapet: [0.3, 0.36], worn: 1, batter: 0.05, round: 0.2 },
      { w: 2.7, h: 2.45, d: 2.8, at: [3.12, 0, -3.25], parapet: [0.22, 0.32], batter: 0.05, round: 0.18 },
    ],
    more: [under, box(0.6, 3.45, 0.6, 0.16).at(-4.1, 0, FRONT - 0.3)],
    cut: [box(5.5, 2.3, 2.4, 0.08).at(-1.35, FLOOR - 0.02, -2.1), box(1.95, 3, 1.5, 0.05).at(-1.5, 1.6, -1.95), box(0.46, 0.4, 3.2, 0.1).at(RILL, -0.02, 0)],
    holes: [
      { flat: rect(3.5, HEAD - SILL, 0, (HEAD - SILL) / 2, 0.05), at: [-1.72, SILL, FRONT], deep: 0.6, flare: 0 },
      { flat: archway(0.92, 1.9), at: [1.22, 0.02, FRONT], deep: 0.6, flare: 0.05 },
      { flat: archway(0.7, 1.7), at: [2.75, 0.02, -1.85], deep: 0.4 },
      { flat: round(0.24), at: [3.8, 1.5, -1.85], deep: 0.3 },
      { flat: rect(0.55, 0.3, 0, 0.15, 0.06), at: [1.22, 2.5, FRONT], deep: 0.28 },
    ],
    scars: [{ at: [0.62, 2.95, FRONT], size: 0.8, tall: 0.5 }, { at: [1.95, 0.6, FRONT], size: 0.6, tall: 0.7 }, { at: [-4.2, 1.5, FRONT], size: 0.5, tall: 0.8 }, { at: [-0.7, 0.2, 0.44], size: 0.7, tall: 0.45 }],
  }, [{ in: box(5.7, 0.7, 2.64).at(-1.35, FLOOR, -2.1), look: LOW }, { in: box(5.7, 2.6, 2.64).at(-1.35, FLOOR, -2.1), look: IN }, { in: box(2.9, 3.2, 3.2).at(3.3, 0, -3.35), look: SIDE }]);
}
/** What follows the three faces of the bay: middle, yaw, width. */
function faces(b: Builder, draw: (w: number, k: number) => void): void { for (let k = 0; k < 3; k++) { const [x0, z0] = BAY[k], [x1, z1] = BAY[k + 1]; b.at([(x0 + x1) / 2, 0, (z0 + z1) / 2], -Math.atan2(z1 - z0, x1 - x0), () => draw(Math.hypot(x1 - x0, z1 - z0), k)); } }

function bay(b: Builder): void {
  // The sill is one plank, worn by eleven years of elbows.
  b.clay(prism(outline(BAY.map(([x, z]) => [x * 1.02 + 0.03, -z + (z > 0 ? -0.12 : 0.02)] as P2)), 0, 0.085, 0.025).at(0, SILL - 0.06, 0, 0, -Math.PI / 2).uneven(0.006, 0.25, 4), { color: 0xa8703f, kind: 'wood', wear: 0.18 }, { cell: 0.05, error: 0.005, care: 0.4 });
  for (const [k, [x, z]] of BAY.entries()) timber(b, [x + (k === 0 ? 0.06 : k === 3 ? -0.06 : 0), SILL, z - 0.03], [x + (k === 0 ? 0.06 : k === 3 ? -0.06 : 0), HEAD + 0.12, z - 0.03], 0.12, 0.12, TIMBER);
  faces(b, (w, k) => {
    timber(b, [-w / 2, HEAD + 0.1, -0.03], [w / 2, HEAD + 0.1, -0.03], 0.15, 0.17, TIMBER);
    timber(b, [-w / 2, 1.86, -0.03], [w / 2, 1.86, -0.03], 0.06, 0.07, TIMBER);
    // Small panes above, clear air below: the glass was sold, one pane each winter.
    const count = k === 1 ? 7 : 2, each = (w - 0.14) / count;
    for (let n = 0; n < count; n++) { const x = -w / 2 + 0.07 + (n + 0.5) * each; if (k === 1 && n === 4) continue; b.at([x, 2.05, -0.03], 0, () => b.slab(rectangle(each - 0.02, 0.36), 0.012, { color: [0xa9c6b8, 0xcf9f58, 0x93b8b4, 0xb86a50][(n * 3 + k) % 4], kind: 'glass', glow: 0.35, ghost: true, bevel: 0 })); if (n) timber(b, [x - each / 2, 1.88, -0.03], [x - each / 2, HEAD + 0.02, -0.03], 0.035, 0.05, TIMBER); }
    if (k !== 1) timber(b, [0, SILL, -0.03], [0, 1.86, -0.03], 0.05, 0.06, TIMBER);
    else timber(b, [-w * 0.37, SILL, -0.03], [-w * 0.37, 1.93, -0.03], 0.06, 0.07, TIMBER);
  });
  // A hood of beaten copper, turned green where the rain ran.
  const edge = (u: number, out: number): [number, number] => { const s = u * 3, k = Math.min(2, Math.floor(s)), t = s - k, x = BAY[k][0] + (BAY[k + 1][0] - BAY[k][0]) * t, z = BAY[k][1] + (BAY[k + 1][1] - BAY[k][1]) * t; return [-1.72 + (x + 1.72) * (1 + out * 0.09), z + (z > FRONT + 0.02 ? out * 0.24 : 0)]; };
  const hood = (u: number, v: number): P3 => { const [x, z] = edge(u, 1), inn = -1.72 + (x + 1.72) * 0.72; return [x + (inn - x) * v, 2.4 + 0.5 * v ** 0.72 + 0.012 * Math.sin(u * 38) * (1 - v), z + (FRONT - 0.02 - z) * v]; }, green = new THREE.Color(0x5f9c88), red = new THREE.Color(0xa8623c);
  b.sheet(hood, 36, 6, 0.03, { color: 0xa8623c, kind: 'copper', wear: 0.2 }, { color: 0x6a4530, kind: 'copper' }, (u, v) => red.clone().lerp(green, Math.min(1, Math.max(0, 0.45 + 0.5 * Math.sin(u * 23) * Math.sin(u * 7 + 1) + 0.5 * (0.5 - v)))).getHex());
  for (let k = 0; k <= 9; k++) { const u = Math.round((0.03 + (k / 9) * 0.94) * 36) / 36; b.tube(Array.from({ length: 7 }, (_, n) => { const [x, y, z] = hood(u, n / 6); return [x, y + 0.012, z] as P3; }), 0.018, 6, { color: 0x7f8f70, kind: 'copper', ghost: true }); }
  // One leaves with a cutting of oneself, once it has roots.
  for (const [x, z, h] of [[-1.5, 0.33, 0.13], [-1.32, 0.27, 0.16], [-1.12, 0.34, 0.12]] as const) b.at([x, SILL + 0.025, z], x * 9, () => { b.lathe([[0.045, 0], [0.05, 0.01], [0.05, h * 0.75], [0.036, h * 0.9], [0.04, h], [0, h * 0.8]], 12, { color: 0x9fc6bd, kind: 'glass', ghost: true }); b.tube([[0, 0.03, 0], [0.01, h + 0.12, 0]], 0.006, 4, { color: 0x6f8a3c, ghost: true }); for (let k = 0; k < 5; k++) b.blade([0.005, h + 0.02 + k * 0.025, 0], k * 2.4, 0.5, 0.075, 0.045, 0.5, 0x55753a, 0xa9c552, 2); });
  // The cuts one may ask for, tried on small trees. The last one is a before.
  for (const [x, z, k, s, c] of [[-3.0, 0.14, 1, 1.15, 0x3f6f9a], [-2.62, 0.26, 0, 0.95, 0xb5694a], [-2.92, -0.16, 3, 0.85, 0xe0cba4], [-0.62, 0.22, 2, 1.12, 0xe0cba4], [-0.34, 0.02, 4, 0.95, 0x3f6f9a], [-0.12, -0.24, 5, 0.95, 0xb5694a]] as const) b.at([x, SILL + 0.025, z], k, () => topiary(b, k, c, s));
  b.at([-1.85, SILL + 0.025, 0.24], 0.4, () => { b.lathe([[0.07, 0], [0.075, 0.01], [0.08, 0.13], [0.074, 0.13], [0.07, 0.02], [0, 0.02]], 14, { color: 0xe0cba4, kind: 'terracotta', ghost: true }); b.at([0.02, 0.16, 0], 0.3, () => shears(b, 0.3, 0.3), 0, Math.PI + 0.2); b.at([-0.02, 0.15, 0.01], -0.5, () => shears(b, 0.24, 0.2), 0, Math.PI - 0.25); });
}

/** A small greenhouse lets the sun fall on the chair. */
function glasshouse(b: Builder): void {
  const x0 = -2.6, x1 = -0.4, z0 = -2.85, z1 = -1.05, eave = 3.5, ridge = 4.2, foot = 2.8, mid = (z0 + z1) / 2;
  for (const x of [x0, x1]) for (const z of [z0, z1]) timber(b, [x, foot, z], [x, eave, z], 0.1, 0.1, TIMBER);
  for (const z of [z0, z1]) { timber(b, [x0 - 0.1, eave, z], [x1 + 0.1, eave, z], 0.1, 0.09, TIMBER); timber(b, [x0, foot + 0.12, z], [x1, foot + 0.12, z], 0.09, 0.12, TIMBER); }
  for (const x of [x0, x1]) { timber(b, [x, eave, z0], [x, eave, z1], 0.08, 0.09, TIMBER); timber(b, [x, foot + 0.12, z0], [x, foot + 0.12, z1], 0.09, 0.12, TIMBER); }
  timber(b, [x0 - 0.16, ridge, mid], [x1 + 0.16, ridge - 0.02, mid], 0.11, 0.1, TIMBER);
  const pane = (a: P3, c: P3, d: P3, e: P3, hue: number, glow = 0) => b.sheet((u, v) => [0, 1, 2].map((i) => (a[i] * (1 - u) + c[i] * u) * (1 - v) + (e[i] * (1 - u) + d[i] * u) * v) as unknown as P3, 1, 1, 0.012, { color: hue, kind: 'glass', glow, ghost: true });
  const count = 5;
  for (let k = 0; k <= count; k++) { const x = x0 + ((x1 - x0) * k) / count; for (const z of [z0 - 0.12, z1 + 0.12]) timber(b, [x, eave - 0.05, z], [x, ridge, mid], 0.055, 0.06, TIMBER); if (k && k < count) timber(b, [x, foot, z1], [x, eave, z1], 0.045, 0.05, TIMBER); }
  for (let k = 0; k < count; k++) {
    const a = x0 + ((x1 - x0) * (k + 0.03)) / count, c = x0 + ((x1 - x0) * (k + 0.97)) / count, hue = [0xa9cbbd, 0xb7d3c0, 0x98bfb4][k % 3];
    // One pane is held open by a stick; another is a board.
    const lift = k === 3 ? 0.34 : 0;
    if (k === 1) b.sheet((u, v) => [a + (c - a) * u, eave + 0.01 + (ridge - eave) * v, z1 + 0.06 + (mid - z1 - 0.06) * v], 2, 2, 0.03, { color: 0x9a7048, kind: 'wood', wear: 0.2 });
    else if (k !== 2) pane([a, eave + lift, z1 + 0.06 + lift * 0.5], [c, eave + lift, z1 + 0.06 + lift * 0.5], [c, ridge, mid], [a, ridge, mid], hue);
    if (lift) b.tube([[(a + c) / 2, eave, z1], [(a + c) / 2, eave + lift, z1 + 0.2]], 0.014, 5, WOOD);
    if (k !== 3 && k !== 0) pane([c, eave, z0], [a, eave, z0], [a, ridge, mid], [c, ridge, mid], hue); pane([a, foot + 0.18, z1], [c, foot + 0.18, z1], [c, eave - 0.03, z1], [a, eave - 0.03, z1], hue); 
  }
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) { pane([x, foot + 0.18, s < 0 ? z0 : z1], [x, foot + 0.18, s < 0 ? z1 : z0], [x, eave, s < 0 ? z1 : z0], [x, eave, s < 0 ? z0 : z1], 0xa9cbbd); b.at([x, 0, mid], s * Math.PI / 2, () => b.slab([[-0.86, eave], [0.86, eave], [0, ridge - 0.03]], 0.012, { color: 0xa9cbbd, kind: 'glass', glow: 0.5, ghost: true, bevel: 0 })); }
  // The vane: open shears, stuck since the wind of that day.
  b.at([x1 - 0.1, ridge + 0.03, mid], 0.5, () => { b.tube([[0, 0, 0], [0, 0.1, 0]], 0.016, 6, IRON); b.at([0, 0.11, 0], 0, () => shears(b, 0.42, 0.5, 0x6a5a4c), 0, -Math.PI / 2 + 0.1); });
  b.lamp([-1.5, 3.0, -1.9], 4.5, 0.8);
}

function salon(b: Builder): void {
  // The floor: squares of two colours, laid when business was good.
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) b.at([-3.85 + i * 0.455, FLOOR - 0.035, -3.08 + j * 0.455], b.between(-0.012, 0.012), () => b.box(0.44, 0.05, 0.44, { color: tinted(b, (i + j) % 2 ? 0xe6d5ae : 0xb87058, 0.1), kind: 'terracotta', wear: 0.16, bevel: 0.01, front: true, ghost: true }));
  b.at(CHAIR, 0.42, () => chair(b));
  // The shears hang from a counterweight; his hand was on them.
  const at: P3 = [-1.7, 1.56, -0.86];
  b.tube([[at[0], 2.64, at[2]], [at[0], at[1] + 0.02, at[2]]], 0.007, 4, { color: 0xc9a86a, kind: 'straw', ghost: true });
  b.at(at, 0.1, () => shears(b, 0.8, 0.75, 0xb4c0c0), 0, 1.9);
  // Mirrors, low, high, leaning: crowns are not all worn at the same height.
  for (const [x, y, w, h, tip, turn] of [[-2.75, 1.05, 0.62, 1.0, 0.03, 0.05], [-1.85, 1.18, 0.5, 0.72, -0.02, -0.03], [-0.95, 0.98, 0.72, 1.15, 0.02, 0.02], [0.05, 1.2, 0.44, 0.6, 0, -0.05]] as const) b.at([x, y + 0.14, -3.24], 0, () => { const ring = Array.from({ length: 24 }, (_, n) => { const a = (n / 24) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.7 * w / 2, h / 2 + Math.sign(s) * Math.abs(s) ** 0.75 * h / 2] as P2; }); b.slab(ring, 0.02, { color: 0xb9d2cf, kind: 'metal', wear: -0.05, front: true, bevel: 0, ghost: true }); b.slab(ring, 0.07, { color: 0xb98a3a, kind: 'wood', wear: 0.16, bevel: 0.015, ghost: true }, [ring.map(([px, py]) => [px * (1 - 0.13 / w), h / 2 + (py - h / 2) * (1 - 0.13 / h)] as P2)]); }, tip, turn);
  // The shelf under them: wax for the wounds, one jar per bark.
  b.at([-1.4, 1.08, -3.12], 0, () => { b.box(4.2, 0.06, 0.34, { ...WOOD, color: 0xa8703f, bevel: 0.015 }); for (let k = 0; k < 13; k++) { if (k === 5 || k === 9) continue; const h = b.between(0.12, 0.26), r = b.between(0.045, 0.075); b.at([-1.95 + k * 0.32, 0.06, b.between(-0.05, 0.05)], 0, () => { b.lathe([[r * 0.9, 0], [r, 0.02], [r, h * 0.7], [r * 0.45, h * 0.88], [r * 0.5, h], [0, h]], 12, { color: b.pick([0x3f8f83, 0xd9a24a, 0xa8452f, 0xe2cfa4, 0x3f6f9a, 0x8a5a36]), kind: k % 2 ? 'glass' : 'terracotta', ghost: true }); b.at([0, h, 0], 0, () => b.lathe([[r * 0.5, 0], [r * 0.3, 0.03], [0, 0.035]], 8, BRASS)); }); } });
  b.at([-0.05, FLOOR, -2.0], 0, () => { b.lathe([[0.2, 0], [0.05, 0.04], [0.035, 0.6], [0.24, 0.66], [0.26, 0.69], [0, 0.69]], 16, IRON); b.at([0.02, 0.69, 0], 0.4, () => bowl(b, 0.13, HUE.ivory, HUE.water)); b.at([-0.13, 0.7, 0.1], 0, () => jug(b, 0.24, 0xb8693c)); });
  // Her hat, dusted every morning; her shawl; her basket under them.
  b.at([1.96, 1.42, FRONT + 0.04], 0, () => { b.box(0.5, 0.1, 0.045, { ...WOOD, bevel: 0.012 }); b.tube([[0, 0.05, 0], [0, 0.06, 0.09], [0, 0.12, 0.12]], 0.015, 6, BRASS); b.at([0, -0.02, 0.09], 0, () => hat(b, 0.27, 0xe0c07c, HUE.red), Math.PI / 2 - 0.25); b.at([-0.18, 0.02, 0.05], 0, () => towel(b, 0.2, 0.62, 0x6d5a86, 0xe0cba4)); });
  b.at([2.0, 0, FRONT + 0.32], 0.2, () => basket(b, 0.19, 0.2, () => b.at([0, 0.02, 0], 0, () => cushion(b, 0.24, 0.22, 0.1, 0xc9a86a, 0x6d5a86))));
  b.at([-2.95, 2.58, -1.4], 0, () => lantern(b, 0.3, 0.9, 0.9, 6));
  b.at([1.22, 0.02, FRONT - 0.38], 0, () => door(b, 0.88, 1.88, TEAL, { ajar: 0.9 }));
  b.at([0.78, 2.32, FRONT + 0.2], 0, () => { b.tube([[0, 0.0, -0.22], [0, 0.02, 0]], 0.016, 5, IRON); lantern(b, 0.06, 0.72, 0.7, 4.5); });
  b.at([1.22, 2.5, FRONT - 0.24], 0, () => sash(b, 0.55, 0.3, { lit: 0.5, frame: TEAL, bars: [3, 1] }));
  // What falls round the chair, waiting for the broom.
  b.at([-3.0, FLOOR, -2.1], 0, () => cuttings(b, 90, () => { const a = b.random() * 6.3, d = Math.sqrt(b.random()) * 0.42; return [Math.sin(a) * d, 0.24 * (1 - d / 0.42), Math.cos(a) * d]; }, 0.13));
  cuttings(b, 120, () => { const a = b.random() * 6.3, d = 0.3 + b.random() * 0.75; return [CHAIR[0] + Math.sin(a) * d, FLOOR + 0.03, CHAIR[2] + Math.cos(a) * d]; });
}
/** Cast iron, a dish of earth for a seat, a ring that holds the crown. */
function chair(b: Builder): void {
  b.lathe([[0.36, 0], [0.37, 0.025], [0.3, 0.06], [0.12, 0.1], [0.07, 0.17], [0.06, 0.34], [0.1, 0.38], [0.06, 0.42], [0.09, 0.48], [0, 0.48]], 22, { ...IRON, color: 0xa04a38 });
  b.lathe([[0.1, 0.46], [0.26, 0.5], [0.33, 0.6], [0.35, 0.61], [0.35, 0.645], [0.31, 0.645], [0.28, 0.6], [0, 0.585]], 24, { ...IRON, color: 0xa04a38 }); b.lathe([[0.3, 0.6], [0.2, 0.625], [0, 0.635]], 18, { color: 0x4a3228, kind: 'sand', ghost: true });
  b.at([0, 0.62, 0.02], 0, () => cushion(b, 0.42, 0.4, 0.1, HUE.red, HUE.chevron));
  // The back: one bar bent like a stem, two scrolls.
  const bar = curve([[-0.3, 0.6, -0.12], [-0.34, 0.95, -0.24], [-0.24, 1.26, -0.32], [0, 1.36, -0.34], [0.24, 1.26, -0.32], [0.34, 0.95, -0.24], [0.3, 0.6, -0.12]], 26); b.tube(bar, 0.026, 7, IRON);
  for (const s of [-1, 1]) { b.tube(Array.from({ length: 24 }, (_, k) => { const t = k / 23, a = t * 8.4, r = 0.13 * (1 - t * 0.8); return [s * (0.13 - Math.cos(a) * r * 0.9), 1.0 + Math.sin(a) * r * 1.3, -0.27 - 0.02 * t] as P3; }), 0.014, 5, IRON); b.tube(curve([[s * 0.32, 0.86, -0.2], [s * 0.4, 0.92, 0.0], [s * 0.38, 0.9, 0.2], [s * 0.34, 0.8, 0.27], [s * 0.33, 0.62, 0.12]], 14), 0.02, 6, IRON); b.tube([[s * 0.4, 0.935, -0.04], [s * 0.39, 0.93, 0.18]], 0.032, 7, { ...WOOD, color: 0x8a4a2e }); }
  b.tube([[0, 1.36, -0.34], [0, 1.6, -0.36], [0, 1.68, -0.28]], 0.016, 6, IRON); b.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return [Math.sin(a) * 0.17, 1.68, -0.11 + Math.cos(a) * 0.17] as P3; }), 0.013, 5, BRASS, false);
  b.tube([[0.05, 0.12, 0.1], [0.1, 0.16, 0.36], [0.2, 0.17, 0.4]], 0.018, 6, IRON); b.at([0, 0.2, 0.42], 0, () => b.box(0.34, 0.025, 0.16, { ...IRON, bevel: 0.006 }));
}

/** Where one waits, under a vine that nobody is allowed to touch. */
function yard(b: Builder): void {
  b.at([3.3, 0, -1.35], 0, () => bench(b, 2.0, 0.34, 0.42)); b.at([2.45, 0.34, -1.35], 0, () => cushion(b, 0.4, 0.36, 0.09, TEAL, 0xe0cba4));
  for (const [x, z] of [[4.32, -0.35], [2.32, -0.3]] as const) b.tube(curve([[x, -0.1, z], [x + 0.05, 1.0, z - 0.02], [x - 0.02, 2.36, z]], 9), (t) => 0.075 - 0.015 * t, 8, { ...WOOD, color: 0x7d5a3c });
  b.tube(curve([[2.0, 2.4, -0.3], [3.2, 2.33, -0.3], [4.5, 2.42, -0.34]], 8), 0.075, 8, { ...WOOD, color: 0x7d5a3c });
  for (let k = 0; k < 5; k++) b.tube([[2.3 + k * 0.5, 2.5, -2.0], [2.32 + k * 0.49, 2.47, 0.05 + b.between(-0.05, 0.12)]], 0.042, 6, { ...WOOD, color: 0x8a6444 });
  climber(b, [[4.42, 0.0, -0.25], [4.38, 1.1, -0.2], [4.3, 2.2, -0.24], [3.7, 2.6, -0.5], [2.9, 2.62, -0.9], [2.2, 2.62, -1.2]], { r: 0.34, hang: 0.55, flower: 0.12, thick: 1.0 });
  // While they wait: a bottle each, drop by drop.
  for (const [x, z, h] of [[2.72, -1.42, 1.9], [4.14, -1.4, 1.78]] as const) b.at([x, h, z], 0, () => {
    b.tube([[0, 0.62, 0], [0, 0.24, 0]], 0.008, 4, { color: 0xc9a86a, kind: 'straw', ghost: true });
    b.lathe([[0.02, -0.06], [0.026, 0], [0.085, 0.05], [0.09, 0.2], [0.07, 0.24], [0, 0.25]], 14, { color: 0x8fc0ba, kind: 'glass', ghost: true }); b.lathe([[0.092, 0.1], [0.094, 0.125], [0.092, 0.15]], 14, { color: 0xc9a86a, kind: 'straw', ghost: true });
    b.tube(curve([[0, -0.05, 0], [0.02, -0.3, 0.05], [0.12 * (x < 3 ? 1 : -1), -0.55, 0.1], [0.24 * (x < 3 ? 1 : -1), -0.62, 0.16]], 12), 0.009, 5, { color: 0x4d6b34, ghost: true });
  });
  b.at([2.75, 0.02, -2.12], 0, () => door(b, 0.66, 1.66, 0x8a5a36)); b.at([3.8, 1.26, -2.06], 0, () => sash(b, 0.46, 0.48, { lit: 0.5, frame: TEAL, round: 0.24 }));
  b.at([3.55, 2.36, -0.95], 0, () => lantern(b, 0.16, 0.8, 0.75, 4.5));
  b.at([2.42, 0, 0.12], 0, () => pot(b, 0.2, 0.36, 0x3f6f9a, 'flower')); b.at([4.15, 0, 0.1], 0, () => pot(b, 0.24, 0.42, 0xb5694a, 'agave'));
}

function street(b: Builder): void {
  // The rill: the leaves go out under the window, and over the road when there was water to carry them.
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.at([RILL + s * 0.27, -0.12, -0.05 + k * 0.33], 0, () => stone(b, 0.17, 0.2 + b.between(-0.015, 0.02), 0.315, { color: tinted(b, 0xc4a47a, 0.09), kind: 'stone', wear: 0.12 }, { bites: 4, deep: 0.03, round: 0.03 }, { error: 0.008, care: 0.2 }));
  b.at([RILL, 0.012, 0.0], 0, () => b.box(0.4, 0.03, 2.5, { color: 0x5f7a3c, kind: 'straw', ghost: true, front: true, bevel: 0 }));
  cuttings(b, 330, () => { const z = -1.2 + b.random() * 2.5; return [RILL + b.between(-0.17, 0.17), 0.05 + 0.03 * Math.cos(z * 5) + b.random() * 0.03, z]; }, 0.12);
  cuttings(b, 60, () => { const a = b.random() * 6.3, d = b.random() * 0.45; return [RILL + Math.sin(a) * d, 0.025, 1.3 + Math.cos(a) * d * 0.6]; });
  // The barrow of the depot, half full.
  b.at([-0.95, 0, 0.98], 1.25, () => {
    b.at([0, 0.3, 0], 0, () => { b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.24 + 0.13 * v; return [Math.sin(a) * r * 1.35, v * 0.26, Math.cos(a) * r]; }, 22, 3, 0.025, { color: 0x6d8a5a, kind: 'metal', wear: 0.24 }); foliage(b, [{ at: [0, 0.2, 0], r: 0.27 }, { at: [0.17, 0.2, 0], r: 0.2 }, { at: [-0.17, 0.2, 0.02], r: 0.2 }], { leaf: 0.12, thick: 1.5, low: 0x4f6f34, high: 0xa3bb4c }); });
    for (const s of [-1, 1]) { b.tube([[0.52, 0.2, s * 0.06], [0.2, 0.28, s * 0.17], [-0.85, 0.46, s * 0.27]], 0.022, 6, { ...WOOD, color: 0x8a5a36 }); b.tube([[-0.28, 0.36, s * 0.2], [-0.34, 0.0, s * 0.22]], 0.02, 6, { ...WOOD, color: 0x8a5a36 }); }
    b.at([0.56, 0.17, 0], 0, () => { b.clay(torus(0.145, 0.028).at(0, 0, 0, 0, Math.PI / 2), IRON, { cell: 0.03, error: 0.004, care: 0.2 }); for (let k = 0; k < 3; k++) b.tube([[Math.cos(k * 1.05) * 0.14, Math.sin(k * 1.05) * 0.14, 0], [-Math.cos(k * 1.05) * 0.14, -Math.sin(k * 1.05) * 0.14, 0]], 0.012, 5, WOOD); });
  });
  // The pole of the trade: a bean follows the stripe, or the other way round.
  b.at([0.5, 0.74, FRONT + 0.2], 0, () => {
    b.lathe([[0.04, 0], [0.09, 0.03], [0.085, 0.09], [0.07, 0.1], [0.07, 1.24], [0.085, 1.25], [0.09, 1.31], [0.05, 1.34], [0.06, 1.4], [0, 1.46]], 16, { color: HUE.ivory, kind: 'wood', wear: 0.14 });
    for (const [hue, turn] of [[HUE.red, 0], [TEAL, Math.PI]] as const) b.tube(Array.from({ length: 34 }, (_, k) => { const t = k / 33, a = turn + t * 15; return [Math.sin(a) * 0.066, 0.12 + t * 1.1, Math.cos(a) * 0.066] as P3; }), 0.026, 6, { color: hue, kind: 'wood', wear: 0.12, ghost: true });
    for (const y of [0.05, 1.28]) b.tube([[0, y, -0.2], [0, y, 0]], 0.022, 6, IRON);
    b.tube(Array.from({ length: 30 }, (_, k) => { const t = k / 29, a = 1.5 + t * 15; return [Math.sin(a) * 0.1, -0.86 + t * 2.3, Math.cos(a) * 0.1] as P3; }), 0.011, 5, { color: 0x6f8a3c, ghost: true }); for (let k = 0; k < 16; k++) { const t = k / 16, a = 1.5 + t * 15; b.blade([Math.sin(a) * 0.1, -0.8 + t * 2.3, Math.cos(a) * 0.1], a, 0.2, 0.12, 0.09, 0.6, 0x55753a, 0x9cbb48, 2); }
  });
  main(b, [[-4.05, 3.28, FRONT - 0.7], [-4.05, 3.28, 0.02], [-4.05, -0.3, 0.02]], 0.15, { every: 1.7 });
  b.at([-3.95, 0, 0.5], 0.2, () => pot(b, 0.2, 0.34, 0x9a5a3a, 'herb'));
  b.at([1.74, 2.02, FRONT], 0, () => bracket(b, 1.0, () => plaque(b, 0.98, 0.92, 0x7a4a2c, SIGN, 0xf6e7c2, 'arch', 0x1f6a60)));
  b.at([1.22, -0.06, FRONT + 0.24], 0, () => stone(b, 1.15, 0.12, 0.5, { color: 0xc4a47a, kind: 'stone', wear: 0.14 }, { bites: 5, deep: 0.05 }));
  // The largest customer lives on the roof; nobody has dared.
  b.at([1.15, 2.98, -1.15], 0, () => { b.lathe([[0.3, 0], [0.33, 0.02], [0.42, 0.42], [0.45, 0.43], [0.45, 0.5], [0.4, 0.5], [0.38, 0.45], [0, 0.44]], 22, { color: 0x3f6f9a, kind: 'terracotta', wear: 0.16 }); b.tube(curve([[0, 0.4, 0], [0.05, 0.6, 0], [0, 0.8, 0]], 5), 0.05, 7, { color: 0x7a5a3c, kind: 'wood', ghost: true }); foliage(b, [{ at: [0, 0.95, 0], r: 0.42 }, { at: [0.36, 0.8, 0.1], r: 0.3 }, { at: [-0.38, 0.86, 0.05], r: 0.32 }, { at: [0.05, 1.2, 0], r: 0.28 }, { at: [0.4, 0.45, 0.2], r: 0.18 }], { leaf: 0.15, thick: 1.6 }); });
  b.at([1.22, 2.5, FRONT], 0, () => sill(b, 0.55, 0.3, FOOT));
}
/** Open shears. */
const SIGN: Flat[] = [{ box: [-0.4, -0.46, 0.4, 0.46], d: (x, y) => { let e = Math.hypot(x, y) - 0.05; for (const s of [-1, 1]) { const c = Math.cos(0.42 * s), n = Math.sin(0.42 * s), u = x * c - y * n, v = x * n + y * c; e = Math.min(e, Math.max(Math.abs(u) - 0.062 * Math.min(1, (0.43 - v) * 3.4), v - 0.43, 0.0 - v), Math.abs(Math.hypot((u - 0.03 * s) * 1.12, v + 0.27) - 0.115) - 0.036, Math.max(Math.abs(u) - 0.038, Math.abs(v + 0.08) - 0.1)); } return e; } }];
