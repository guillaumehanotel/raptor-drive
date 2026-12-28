import { chimney, course, vigas } from '../../architecture/clay/masonry';
import { archway, box, carve, ellipsoid, fuse, round, type Shape } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { basket, climber, crate, door, foliage, HUE, jug, lantern, pot, sash, timber, towel } from '../fittings';
import type { House } from '../house';
import { adobeWith, bigJar, child, copperLeaf, hung, sock } from '../parts-C';

const WALL: Look = { color: 0xe2b07c, wear: 0.14 }, FOOT: Look = { color: 0xb0603f, wear: 0.18 }, IN: Look = { color: 0xb87f4e, wear: 0.2 }, WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.18 };
const WICK: Look = { color: 0x9fd2c8, kind: 'cloth', wear: 0.1, ghost: true };
interface Nest { x: number; y: number; ring: number; blanket: [number, number]; skin: number; r: number }
/** From the last born to the eldest: they ripen in that order. */
const NESTS: Nest[] = [
  { x: -3.12, y: 0.42, ring: 0xf0e0bc, blanket: [0x7d8a45, HUE.linen], skin: 0x9db24e, r: 0.105 },
  { x: -0.82, y: 0.38, ring: 0x9cb08a, blanket: [0xd9a03c, 0x8a5a3a], skin: 0xbdb848, r: 0.115 },
  { x: -3.0, y: 1.38, ring: 0x6f95a0, blanket: [0xe9dcc0, 0xb8492f], skin: 0xd8a640, r: 0.125 },
  { x: 0.1, y: 0.62, ring: 0xd98a6a, blanket: [0x56697f, HUE.linen], skin: 0xdb8238, r: 0.13 },
  { x: -0.62, y: 1.42, ring: 0xe3c05e, blanket: [0x3f8f83, 0xe9dcc0], skin: 0xd26034, r: 0.135 },
  { x: 0.98, y: 1.12, ring: 0xeed9b4, blanket: [0xb8492f, HUE.chevron], skin: 0xc23a2a, r: 0.14 },
];
const JAR: P3 = [-0.25, 2.52, -0.3];

/**
 * Six children, six nests moulded in the wall. At night nobody is thirsty: a wet wick goes down from the mother's jar to
 * each pot. The eldest was ripe; he lives on the neighbour's wall now. His lamp is still lit, and his wick still reaches him.
 */
export const house: House = {
  name: 'Maison aux six pots', w: 8, deep: 5,
  draw(b: Builder): void { body(b); nests(b); wicks(b); roof(b); patio(b); neighbour(b); },
  folk: [
    { who: 'aubergine.2', at: [1.62, 0.02, 0.95], face: 0.95, act: 'watch' },
    { who: 'tomato', at: [-1.5, 2.5, -0.62], face: 0.35, act: 'water', holds: 'watering', size: 0.92 },
    { who: 'garlic.5', at: [3.5, 0.72, -0.95], face: -0.5, act: 'watch', size: 1.05 },
  ],
};

function body(b: Builder): void {
  const lips: Shape[] = NESTS.flatMap(({ x, y }) => [ellipsoid(0.46, 0.2, 0.34).at(x, y + 0.7, -0.02), ellipsoid(0.42, 0.13, 0.36).at(x, y - 0.04, 0.0)]);
  adobeWith(b, {
    look: WALL, foot: { h: 0.32, look: FOOT, out: 0.06 }, reveal: IN, soft: 0.14, chips: 5, cell: 0.07,
    bodies: [
      { w: 5.35, h: 2.78, d: 4.2, at: [-1.05, 0, -2.1], round: 0.75, batter: 0.24, parapet: [0.34, 0.4], worn: 1 },
      { w: 2.3, h: 3.72, d: 2.1, at: [-2.5, 0, -2.55], round: 0.95, batter: 0.2 },
      { w: 1.5, h: 1.5, d: 2.2, at: [1.35, 0, -2.6], round: 0.6, batter: 0.2 },
    ],
    // The top of a wall that hands have passed over for a hundred years.
    cut: [box(1.7, 1.9, 1.5, 0.15).at(-2.0, 0.02, -1.35), ellipsoid(1.25, 0.36, 1.2).at(0.55, 2.86, 0), ellipsoid(0.7, 0.2, 1.2).at(-1.2, 2.86, 0)],
    more: lips,
    holes: [
      ...NESTS.map(({ x, y }) => ({ flat: archway(0.5, 0.6, 0, 0), at: [x, y, 0.1] as P3, deep: 0.62, flare: 0.04 })),
      { flat: archway(0.84, 1.72, 0, 0), at: [-1.98, 0.02, 0], deep: 0.5, flare: 0.05 },
      { flat: round(0.2, 0, 0.2), at: [0.32, 1.72, 0], deep: 0.4, flare: 0.1 },
      { flat: archway(0.5, 0.85, 0, 0), at: [-2.5, 2.42, -1.55], deep: 0.3 },
      { flat: archway(0.46, 0.62, 0, 0), at: [-3.7, 1.25, -2.3], yaw: -Math.PI / 2, deep: 0.35, flare: 0.05 },
    ],
    scars: [{ at: [1.55, 0.7, 0.05], size: 0.75, tall: 0.8 }, { at: [-2.3, 2.45, 0], size: 0.6, tall: 0.35 }, { at: [-3.7, 2.1, -0.2], size: 0.7, tall: 0.6 }],
  }, NESTS.map(({ x, y, ring }, k) => ({ in: ellipsoid(0.5, 0.56, 0.6).at(x, y + 0.3, 0.05).uneven(0.03, 0.25, 40 + k, 2), look: { color: ring, wear: 0.1 } })));
  b.at([-1.98, 0.02, -0.26], 0, () => door(b, 0.8, 1.7, HUE.door, { ajar: 0.95 }));
  b.lamp([-1.9, 1.6, -1.0], 4, 1.2);
  // Eight bowls, one of them dusty; the coats of the big ones.
  for (const y of [0.85, 1.25]) b.at([-2.0, y, -1.85], 0, () => { b.box(1.3, 0.04, 0.26, { ...WOOD, soft: true }); for (let k = 0; k < 4; k++) b.at([-0.45 + k * 0.3, 0.04, 0.02], 0, () => b.lathe([[0.04, 0], [0.1, 0.08], [0.09, 0.085], [0, 0.03]], 12, { color: [0xe9dcc0, 0xc4623c, 0x3f8f83, 0xd9a03c][(k + Math.round(y * 3)) % 4], kind: 'terracotta', ghost: true })); });
  b.at([-1.95, 0.02, -1.55], 0.1, () => { b.at([0, 0.42, 0], 0, () => b.box(0.8, 0.05, 0.4, { ...WOOD, soft: true })); for (const s of [-1, 1]) timber(b, [s * 0.33, 0, 0], [s * 0.33, 0.42, 0], 0.06, 0.3); b.at([0.1, 0.47, 0], 0, () => jug(b, 0.24, 0x56697f)); });
  b.at([0.32, 1.72, -0.16], 0, () => sash(b, 0.4, 0.4, { round: 1, frame: HUE.door, lit: 0.6 }));
  b.at([-2.5, 2.42, -1.75], 0, () => door(b, 0.48, 0.83, HUE.slate, { ajar: 0.3 }));
  // A leaf of copper for a porch.
  b.at([-1.98, 2.02, 0.02], 0.06, () => { copperLeaf(b, 0.82, 1.15, 0.24); }, 0.06);
  for (const s of [-1, 1]) b.tube([[-1.98 + s * 0.12, 1.98, 0.02], [-1.98 + s * 0.3, 1.82, 0.12], [-1.98 + s * 0.32, 1.96, 0.42]], 0.018, 6, { color: HUE.iron, kind: 'metal', ghost: true });
  // The side of the wind: a window, and a creeper that has had time.
  b.at([-3.45, 1.25, -2.3], -Math.PI / 2, () => { sash(b, 0.44, 0.6, { frame: HUE.door, lit: 0.5 }); b.at([0, -0.02, 0.3], 0, () => pot(b, 0.1, 0.15, HUE.tile, 'flower')); });
  climber(b, [[-3.86, 0, -1.2], [-3.84, 0.9, -1.1], [-3.76, 1.7, -1.35], [-3.66, 2.35, -1.9], [-3.55, 2.6, -2.7]], { r: 0.28, hang: 0.45, flower: 0.12 });
  // The step, worn in the middle by one family only.
  b.clay(carve(0.08, box(1.2, 0.14, 0.5, 0.05).at(-1.98, -0.03, 0.18), ellipsoid(0.4, 0.05, 0.3).at(-1.98, 0.13, 0.3)).uneven(0.012, 0.3, 3), { color: HUE.pale, kind: 'stone', wear: 0.15 }, { cell: 0.045, error: 0.005 });
  // Six notches by the door for six heights, and theirs beside.
  [0.3, 0.38, 0.46, 0.55, 0.66, 0.8].forEach((y, k) => b.at([-1.46, 0.1 + y, 0.075 - y * 0.05], 0, () => b.slab(rectangle(0.11 + 0.012 * k, 0.022), 0.012, { color: NESTS[k].skin, kind: 'plain', bevel: 0, ghost: true, front: true })));
}
function nests(b: Builder): void {
  NESTS.forEach(({ x, y, blanket, skin, r }, k) => b.at([x, y, 0], 0, () => {
    const gone = k === 5;
    // Bedding of straw, a blanket over the edge.
    b.at([0, 0.0, 0.06], 0, () => { for (let q = 0; q < 26; q++) { const a = b.random() * 6.3, d = b.between(0.1, 0.2); b.tube([[Math.sin(a) * d, 0.02 + 0.03 * b.random(), Math.cos(a) * d * 0.8], [Math.sin(a + 0.9) * d, 0.03 + 0.05 * b.random(), Math.cos(a + 0.9) * d * 0.9]], 0.006, 3, { color: q % 2 ? 0xd9b45c : 0xc49a48, kind: 'straw', ghost: true, fine: true }); } });
    if (gone) b.at([0.02, 0.02, -0.12], 0.12, () => { for (let q = 0; q < 4; q++) b.at([b.between(-0.01, 0.01), 0.035 * q, 0], b.between(-0.05, 0.05), () => b.box(0.3, 0.036, 0.17, { color: q % 2 ? blanket[1] : blanket[0], kind: 'cloth', bevel: 0.012, soft: true, ghost: true })); });
    else b.at([k % 2 ? 0.09 : -0.09, 0.055, 0.36], k % 2 ? 0.1 : -0.1, () => towel(b, 0.27, b.between(0.22, 0.32), ...blanket));
    if (!gone) { b.at([k % 2 ? -0.03 : 0.03, 0.03, 0.12], 0, () => child(b, { r, skin, crown: 'tomato', mood: k === 1 ? 'awake' : k === 4 ? 'awake' : 'asleep', look: k === 4 ? 0.75 : k === 1 ? 0.3 : b.between(-0.2, 0.2), tilt: k === 1 || k === 4 ? 0 : k % 2 ? 0.2 : -0.2, pot: [HUE.tile, 0x9c5a3a, 0x7d8a5a, 0x56697f, HUE.tile][k], leaf: 0x5f8f3e })); return; }
    // The round of the sixth pot: the sun has not touched it for years.
    b.at([0, 0.045, 0.2], 0, () => { b.lathe([[0.17, 0], [0.165, 0.012], [0.135, 0.012], [0.13, 0]], 20, { color: 0xf8edd2, kind: 'plain', ghost: true }); });
    b.at([0, 0.52, 0.0], 0, () => { b.lathe([[0, -0.1], [0.045, -0.08], [0.05, -0.03], [0, 0.0]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true }); b.lathe([[0.075, -0.02], [0.02, 0.03], [0, 0.03]], 10, { color: HUE.iron, kind: 'metal', ghost: true }); });
    b.lamp([0, 0.4, 0.22], 2.6, 1.1);
  }));
}
/** A wet cord from the jar: it drips a little on its way, and there is moss where it touches. */
function wick(b: Builder, path: P3[], r = 0.017): void {
  const line = curve(path, 26);
  for (const s of [0, 1]) b.tube(line.map(([x, y, z], k) => [x + Math.cos(k * 1.1 + s * Math.PI) * r * 0.55, y + Math.sin(k * 1.1 + s * Math.PI) * r * 0.55, z] as P3), r * 0.72, 5, { ...WICK, color: s ? 0x86c2b8 : 0xd6e4d0 });
}
function wicks(b: Builder): void {
  b.at(JAR, 0, () => bigJar(b, 0.34, 0.66, 0x3b4a9a));
  const [jx, jy, jz] = JAR, lip = jy + 0.63;
  for (const [k, { x, y, r }] of NESTS.entries()) {
    const a = Math.atan2(x - jx, 1.1), from: P3 = [jx + Math.sin(a) * 0.12, lip - 0.06, jz + Math.cos(a) * 0.12], over: P3 = [jx + Math.sin(a) * 0.3, lip + 0.02, jz + Math.cos(a) * 0.3];
    if (k === 5) continue;
    const side = x < jx ? 1 : -1, hook: P3 = [x + side * 0.3, y + 0.86, 0.3];
    // The last born's goes round the door.
    if (k === 0) wick(b, [from, over, [-1.5, 2.6, 0.24], [-2.6, 2.34, 0.26], [-2.62, 1.8, 0.36], hook, [x + 0.26, y + 0.5, 0.36], [x + r * 0.8, y + r * 1.75, 0.2]]);
    else wick(b, [from, over, [jx + (x - jx) * 0.35, 2.52 - 0.04 * k, 0.24], [hook[0] + (jx - hook[0]) * 0.3, hook[1] + (2.4 - hook[1]) * 0.35, 0.22], hook, [x + side * 0.26, y + 0.5, 0.36], [x + side * r * 0.8, y + r * 1.75, 0.2]]);
    b.tube([[hook[0], hook[1] + 0.03, 0.0], [hook[0], hook[1] - 0.02, 0.3], [hook[0], hook[1] + 0.05, 0.34]], 0.012, 5, { color: HUE.iron, kind: 'metal', ghost: true });
  }
  // The sixth: over his empty nest, across the gap.
  const pole: P3 = [1.66, 2.14, 0.34];
  timber(b, [1.4, 2.16, -0.3], [1.72, 2.12, 0.4], 0.06, 0.07);
  wick(b, [[jx + 0.12, lip - 0.06, jz + 0.05], [jx + 0.3, lip + 0.02, jz + 0.1], [0.55, 2.62, 0.16], [1.1, 2.36, 0.26], pole], 0.021);
  const far: P3 = [3.4, 1.44, -0.16]; wick(b, [pole, [2.1, 1.8, 0.28], [2.65, 1.55, 0.14], [3.1, 1.46, -0.04], far, [3.54, 1.4, -0.19], [3.58, 1.32, -0.15]], 0.021);
  const drops = curve([pole, [2.1, 1.8, 0.28], [2.65, 1.55, 0.14], [3.1, 1.46, -0.04], far], 20); for (const k of [5, 9, 14]) b.at([drops[k][0], drops[k][1] - 0.02, drops[k][2]], 0, () => b.lathe([[0, -0.06], [0.016, -0.036], [0.01, -0.012], [0, 0.004]], 7, { color: 0xd4f2f0, kind: 'plain', ghost: true }));
}

/** Up there the grown-ups take the sun, tied to their stakes with what was at hand. */
function roof(b: Builder): void {
  const y = 2.32;
  for (const [x, z, h, lean] of [[0.62, -0.8, 1.25, 0.05], [1.05, -1.5, 1.72, -0.06], [0.2, -1.8, 1.6, 0.08], [-0.95, -1.2, 1.35, -0.08]] as const) b.at([x, y, z], 0, () => {
    pot(b, 0.2, 0.27, x > 1 ? 0x56697f : HUE.tile, 'none');
    timber(b, [0, 0.1, 0], [lean, h, 0.02], 0.035, 0.035, { ...WOOD, color: 0xb08a55 });
    b.tube(curve([[0.03, 0.2, 0.02], [-0.05, h * 0.45, 0.05], [lean + 0.06, h * 0.8, 0.03], [lean - 0.12, h * 0.98, 0.08]], 12), 0.02, 6, { color: 0x6f8f3e, kind: 'plain', ghost: true });
    foliage(b, [{ at: [-0.05, h * 0.42, 0.05], r: 0.2 }, { at: [lean + 0.06, h * 0.66, 0.0], r: 0.23 }, { at: [lean - 0.08, h * 0.92, 0.05], r: 0.18 }], { low: 0x3f6a34, high: 0x8fae48, leaf: 0.15 });
    for (let k = 0; k < 7; k++) { const t = 0.34 + k * 0.095, a = k * 2.2; b.at([lean * t + Math.sin(a) * 0.2, h * t, 0.06 + Math.abs(Math.cos(a)) * 0.17], a * 0.3, () => { for (let q = 0; q < 5; q++) b.at([0, 0, 0], 0, () => b.slab([[-0.02, 0.01], [0.02, 0.01], [0, 0.075]], 0.006, { color: 0xe6bd4a, kind: 'cloth', bevel: 0, ghost: true, fine: true }), 0.2, q * 1.257); }); }
    for (const t of [0.5, 0.75]) b.at([lean * t, h * t, 0.02], b.random(), () => { b.lathe([[0.045, -0.02], [0.05, 0], [0.045, 0.02]], 8, { color: t > 0.6 ? 0xb8492f : 0xe9dcc0, kind: 'cloth', ghost: true }); b.at([0.05, -0.05, 0], 0, () => b.slab(rectangle(0.035, 0.12), 0.008, { color: t > 0.6 ? 0xb8492f : 0xe9dcc0, kind: 'cloth', bevel: 0, ghost: true }), 0, 0.4); });
  });
  b.at([1.05, 1.9, -3.0], 0.1, () => chimney(b, 1.95, 0.56, { color: 0xe0a468 }));
  b.at([-1.05, 2.12, 0.0], 0, () => vigas(b, 4.4, 6, 0.32, 0.07));
  // The ladder of whoever fills the jar.
  const foot: P3 = [-3.95, 0, 0.62], head: P3 = [-3.5, 2.75, -0.35];
  for (const s of [-0.19, 0.19]) timber(b, [foot[0] + s * 0.4, -0.05, foot[2] + s], [head[0] + s * 0.4, head[1], head[2] + s], 0.055, 0.055);
  for (let k = 1; k < 10; k++) { const t = k / 10, at = (s: number): P3 => [foot[0] + (head[0] - foot[0]) * t + s * 0.4, head[1] * t, foot[2] + (head[2] - foot[2]) * t + s]; timber(b, at(-0.22), at(0.22), 0.035, 0.04, { ...WOOD, color: 0xb08a55 }); }
}
/** The gap: a hearth, a table for eight, the socks of everybody by order of size. */
function patio(b: Builder): void {
  b.clay(carve(0.05, fuse(0.1, ellipsoid(0.62, 0.62, 0.6).at(2.42, 0.62, -1.5), box(1.3, 0.62, 1.2, 0.12).at(2.42, 0, -1.5), box(0.24, 0.5, 0.24, 0.08).at(2.42, 1.1, -1.65)), ellipsoid(0.24, 0.26, 0.6).at(2.42, 0.74, -0.95), box(0.5, 0.34, 0.6, 0.12).at(2.42, 0.05, -0.95)).uneven(0.03, 0.4, 9), { color: 0xd39a68, wear: 0.22 }, { cell: 0.055, error: 0.006, zones: [{ in: ellipsoid(0.36, 0.42, 0.5).at(2.42, 0.82, -0.85).uneven(0.05, 0.2, 4), look: { color: 0x4a3226 } }] });
  b.at([2.42, 0.62, -1.15], 0, () => { b.lamp([0, 0.2, 0.15], 2.6, 0.9); for (let k = 0; k < 9; k++) b.at([Math.sin(k * 2.4) * 0.05 * Math.sqrt(k), 0.0, Math.cos(k * 2.4) * 0.04 * Math.sqrt(k)], k, () => b.lathe([[0.045, 0], [0.03, 0.045], [0, 0.05]], 6, { color: k % 3 ? 0x3a2620 : 0xff7a30, kind: k % 3 ? 'rock' : 'lamp', glow: k % 3 ? 0 : 0.7, ghost: true })); b.at([0.02, 0.09, 0.02], 0, () => { b.lathe([[0.1, 0], [0.16, 0.07], [0.15, 0.17], [0.17, 0.18], [0.13, 0.19], [0, 0.17]], 14, { color: 0x3b3a3c, kind: 'metal', wear: 0.4, ghost: true }); }); });
  b.at([2.42, 0.08, -0.9], 0, () => { for (let k = 0; k < 6; k++) b.at([-0.16 + (k % 3) * 0.15, 0.05 + Math.floor(k / 3) * 0.1, 0], k, () => b.lathe([[0, -0.17], [0.05, -0.17], [0.045, 0.17], [0, 0.17]], 7, { color: 0x7a4a2c, kind: 'wood', ghost: true }), Math.PI / 2); });
  // Seven cups for eight; the eighth is turned over.
  b.at([2.35, 0, 0.18], 0.12, () => {
    b.at([0, 0.4, 0], 0, () => b.box(1.15, 0.055, 0.5, { ...WOOD, bevel: 0.02, soft: true })); for (const s of [-1, 1]) for (const z of [-0.17, 0.17]) timber(b, [s * 0.5, -0.02, z * 1.15], [s * 0.45, 0.41, z], 0.055, 0.055);
    for (let k = 0; k < 8; k++) b.at([-0.45 + (k % 4) * 0.29 + b.between(-0.02, 0.02), 0.455, k < 4 ? 0.13 : -0.12], 0, () => { const c = [0xe9dcc0, 0xc4623c, 0x7d8a45, 0x56697f][(k * 3) % 4], look: Look = { color: c, kind: 'terracotta', ghost: true }; if (k === 3) b.lathe([[0.045, 0], [0.035, 0.075], [0, 0.075]], 10, look); else b.lathe([[0.032, 0], [0.045, 0.075], [0.037, 0.075], [0.028, 0.02], [0, 0.02]], 10, look); });
    b.at([0.02, 0.455, 0], 0, () => jug(b, 0.2, 0xb9774c));
  });
  for (const [x, z, h] of [[1.85, 0.62, 0.26], [2.55, 0.72, 0.24]] as const) b.at([x, 0, z], x, () => { b.at([0, h - 0.045, 0], 0, () => b.lathe([[0, 0], [0.15, 0], [0.155, 0.04], [0, 0.045]], 12, { ...WOOD, color: 0x9a6b40 })); for (let k = 0; k < 3; k++) { const a = k * 2.09; timber(b, [Math.sin(a) * 0.15, -0.02, Math.cos(a) * 0.15], [Math.sin(a) * 0.08, h - 0.03, Math.cos(a) * 0.08], 0.035, 0.035); } });
  // Socks, from father to last born: an empty pair of pegs where his were.
  timber(b, [3.2, -0.3, -2.3], [3.24, 2.75, -2.25], 0.09, 0.09);
  const line: [number, () => void][] = []; [0.42, 0.4, 0.34, 0, 0.29, 0.26, 0.23, 0.2].forEach((h, k) => { for (const s of [0, 1]) line.push([0.08 + k * 0.115 + s * 0.045, () => { if (h) sock(b, h, [0x56697f, 0xb8492f, 0xd9a03c, 0, 0x3f8f83, 0xe9dcc0, 0xc4623c, 0x7d8a45][k], [HUE.linen, HUE.chevron][k % 2]); }]); });
  hung(b, [1.45, 2.35, -1.6], [3.24, 2.6, -2.25], 0.12, line);
  // Mother spins them. On the needles, already, a sock of his size.
  b.at([1.2, 0, 0.62], 0.3, () => { basket(b, 0.24, 0.24, () => { for (let k = 0; k < 5; k++) b.at([Math.sin(k * 2.4) * 0.11, 0.05 + 0.03 * (k % 2), Math.cos(k * 2.4) * 0.11], k, () => { const c = [0x9fd2c8, 0xe9dcc0, 0xb8492f, 0x9fd2c8, 0xd6e4d0][k]; b.lathe([[0, -0.08], [0.06, -0.055], [0.082, 0], [0.06, 0.055], [0, 0.08]], 12, { color: c, kind: 'cloth', ghost: true }); for (let q = 0; q < 3; q++) b.tube(Array.from({ length: 13 }, (_, i) => { const a = i * 0.5236; return [Math.cos(a) * 0.083, Math.sin(a) * 0.083 * Math.cos(q), Math.sin(a) * 0.083 * Math.sin(q)] as P3; }), 0.007, 4, { color: c, kind: 'cloth', ghost: true, fine: true }, false); }); }); for (const s of [-1, 1]) b.tube([[s * 0.02, 0.2, 0.05], [s * 0.16, 0.52, 0.0]], 0.009, 5, { color: 0xb08a55, kind: 'wood', ghost: true }); b.at([0.02, 0.4, 0.2], 0, () => sock(b, 0.34, 0xb8492f, HUE.chevron)); });
  b.at([-2.72, 0, 0.62], 0, () => pot(b, 0.17, 0.28, 0x9c5a3a, 'agave'));
  b.at([-1.2, 0, 0.62], -0.2, () => crate(b, 0.46, 0.34, 0.24, () => { for (const [x, z] of [[-0.12, 0.04], [0.02, -0.05], [0.13, 0.05]] as const) { b.at([x, -0.05, z], x, () => pot(b, 0.07, 0.12, x > 0.1 ? 0x56697f : HUE.tile, 'none')); foliage(b, [{ at: [x, 0.2, z], r: 0.11 }], { leaf: 0.12, thick: 1.4, flower: 0.15 }); } }));
  [0, 1, 2, 3, 4, 5].forEach((k) => { const pair = [0xd9a03c, 0x7d8a45, 0x56697f, 0xb8492f, 0x3f8f83, 0xc9a675][k], size = 0.05 + 0.008 * k; if (k < 5) for (const s of [-1, 1]) b.at([-0.42 + k * 0.23 + s * size * 0.75, 0, 0.42 + 0.05 * Math.sin(k * 2)], b.between(-0.25, 0.25), () => { b.lathe([[size * 0.55, 0], [size * 0.6, size * 1.9], [size * 0.5, size * 1.9], [0, size * 1.2]], 9, { color: pair, kind: 'cloth', ghost: true }); b.at([0, 0, size * 0.7], 0, () => b.lathe([[size * 0.6, 0], [size * 0.55, size * 0.5], [0, size * 0.85]], 9, { color: pair, kind: 'cloth', ghost: true })); }); });
  b.at([-1.98, 1.98, 0.1], 0, () => { timber(b, [0.62, 0, -0.1], [0.62, 0.02, 0.36], 0.05, 0.06, { color: HUE.iron, kind: 'metal' }); b.at([0.62, 0, 0.32], 0, () => lantern(b, 0.1, 0.85, 0.9, 5)); });
}
/** Another stone, another hand, another colour: it is not their wall. */
function neighbour(b: Builder): void {
  const look: Look = { color: 0xd9d0bc, kind: 'stone', wear: 0.12 };
  [[0, 0.36], [0.35, 0.34], [0.68, 0.32]].forEach(([y, h], k) => b.at([3.02 + k * 0.05, y - (k ? 0 : 0.2), -0.12], 0, () => course(b, 1.02 - k * 0.05, h + (k ? 0 : 0.2) - 0.012, 0.52, k % 2 ? look : { ...look, color: 0xcbbfa6 }, { each: 0.36 + 0.08 * k, bites: 3 })));
  for (let k = 0; k < 3; k++) b.at([3.98 - 0.0, [0, 0.35, 0.68][k] - (k ? 0 : 0.2), -0.4], Math.PI / 2, () => course(b, 3.4, [0.55, 0.32, 0.31][k], 0.4, look, { each: 0.5, bites: 2 }));
  b.clay(fuse(0.03, box(1.12, 0.09, 0.62, 0.03).at(3.54, 0.99, -0.12)).uneven(0.014, 0.3, 6), { ...look, color: 0xe4dcc8 }, { cell: 0.05, error: 0.005 });
  b.at([3.5, 0, -0.95], 0, () => crate(b, 0.6, 0.5, 0.7));
  b.at([3.92, 1.08, 0.02], 0, () => { b.lathe([[0.05, 0], [0.055, 0.012], [0.022, 0.02], [0.022, 0.08], [0, 0.085]], 10, { color: 0xf0e4cc, kind: 'plain', ghost: true }); b.at([0, 0.085, 0], 0, () => b.lathe([[0, 0], [0.014, 0.018], [0, 0.055]], 7, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true })); b.lamp([0, 0.2, 0.12], 1.6, 0.45); });
  // He looks at the road. All he took is in the bundle.
  b.at([3.62, 1.08, -0.06], 0, () => child(b, { r: 0.16, skin: NESTS[5].skin, crown: 'tomato', look: 0.55, pot: HUE.tile, leaf: 0x5f8f3e, scarf: 0xe3c05e }));
  b.at([3.24, 1.08, 0.0], 0.3, () => { b.clay(fuse(0.04, ellipsoid(0.11, 0.09, 0.1).at(0, 0.085, 0), ellipsoid(0.03, 0.06, 0.03).at(0.01, 0.18, 0)).wobble(0.02, 0.12, 3), { color: 0xb8492f, kind: 'cloth' }, { cell: 0.03, error: 0.003 }); for (const s of [-1, 1]) b.at([0.01, 0.19, 0], 0, () => b.slab([[-0.025, 0], [0.025, 0], [0.05, 0.1], [-0.02, 0.11]], 0.012, { color: 0xb8492f, kind: 'cloth', ghost: true }), 0, s * 0.9); b.tube([[-0.3, 0.02, 0.1], [0.12, 0.24, -0.03]], 0.014, 5, { ...WOOD, ghost: true }); });
  foliage(b, [{ at: [3.95, 0.12, 0.3], r: 0.2 }, { at: [3.7, 0.08, 0.32], r: 0.14 }], { low: 0x5a7a4a, high: 0xa9b878, leaf: 0.12 });

}
