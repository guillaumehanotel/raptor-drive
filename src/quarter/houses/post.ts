import { ground, vigas } from '../../architecture/clay/masonry';
import { archway, box, carve, prism, rect, round, type Flat } from '../../architecture/clay/sdf';
import { rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { bracket, climber, crate, door, HUE, jug, lantern, main, parcel, plaque, pot, sack, sash, sill, timber, valve } from '../fittings';
import type { House } from '../house';
import { adobeWith, archStones, bundle, clockPlant, copperLeaf, envelope, flyer, footBath, handcart, louvre, PAPER, rope, tileCap, trickle } from '../parts-C';

const POST = 0xa83a2c, TUBE = 0x9e3c2c, WALL: Look = { color: HUE.cream, wear: 0.12 }, FOOT: Look = { color: HUE.foot, wear: 0.16 }, IN: Look = { color: 0xb98a5c, wear: 0.2 }, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true };
/** A sealed letter: a plate, the line of its flap cut in it. */
const LETTER: Flat[] = [{ box: [-0.5, -0.33, 0.5, 0.33], d: (x, y) => { const plate = Math.max(Math.abs(x) - 0.5, Math.abs(y) - 0.33), fold = Math.abs(y - (0.33 - 0.42 * (1 - Math.abs(x) / 0.5))) - 0.025; return Math.max(plate, -fold); } }];

/**
 * Séraphin, a carrot, still sorts what the trucks brought before the cut. What is light leaves by itself: tied to a
 * dandelion seed, from the loft of the tower, when the wind is right. One waits with one's feet in the basin, and each
 * finds a slot at the height of his arm.
 */
export const house: House = {
  name: 'Poste', w: 10, deep: 7,
  draw(b: Builder): void { b.at([0, 0, 0], 0, () => office(b), 0, 0.007); },
  folk: [
    { who: 'carrot', at: [0.8, 0.42, -0.86], face: -0.1, act: 'fret' },
    { who: 'onion', at: [-1.02, 0.25, 0.06], face: 1.35, act: 'bathe' },
    { who: 'pear', at: [-4.6, 0, 0.52], face: 2.45, act: 'stand', holds: 'letters' },
  ],
};
const TOWER = -3.15, HALL = 1.7;
function office(b: Builder): void {
  const front = -0.3, desk = rect(3.0, 1.38, 0, 0.69, 0.16);
  adobeWith(b, {
    look: WALL, foot: { h: 0.55, look: FOOT, out: 0.05 }, reveal: IN, soft: 0.06, chips: 8, cell: 0.08,
    bodies: [{ w: 3.1, h: 6.0, d: 3.2, at: [TOWER, 0, -1.6], round: 0.24, batter: 0.24 }],
    more: [prism(archway(6.5, 4.6, 0, -0.6, 1.75), -6.4, 0, 0.12).at(HALL, 0, front), box(3.7, 0.86, 0.5, 0.1).at(0.92, 0, front + 0.02)],
    holes: [
      { flat: desk, at: [0.92, 0.88, front], deep: 0.7, flare: 0.05 },
      { flat: archway(0.92, 1.92), at: [3.5, 0.04, front], deep: 0.36, flare: 0.05, frame: [0.12, 0.05] },
      { flat: round(0.42, 0, 0.42), at: [HALL, 2.72, front], deep: 0.34, flare: 0.3, frame: [0.13, 0.06] },
      { flat: rect(0.26, 0.5, 0, 0.25, 0.05), at: [TOWER - 0.75, 2.85, 0], deep: 0.34, flare: 0.25 },
      { flat: archway(0.66, 0.95), at: [TOWER - 0.42, 4.35, 0], deep: 0.3 },
      { flat: rect(0.26, 0.5, 0, 0.25, 0.05), at: [TOWER + 1.55, 5.25, -1.9], yaw: Math.PI / 2, deep: 0.34, flare: 0.25 },
    ],
    cut: [box(5.4, 2.35, 2.9, 0.2).at(HALL - 0.1, 0.32, front - 2.05)],
    scars: [{ at: [TOWER + 1.35, 3.2, 0], size: 0.9, tall: 1.0 }, { at: [TOWER - 1.3, 5.4, 0], size: 0.9, tall: 0.6 }, { at: [4.75, 1.0, front], size: 0.9, tall: 0.9 }, { at: [0.2, 0.5, front + 0.3], size: 1.1, tall: 0.5 }],
  });
  b.at([HALL, 0, front], 0, () => archStones(b, 6.5, 3.98, 1.75, { tall: 0.26, deep: 0.5, out: 0.12, each: 0.4, look: { color: 0xcda671, kind: 'stone', wear: 0.05 } }));

  // --- The hall: a wall of pigeonholes, a table that never empties.
  b.at([0.92, 0, front], 0, () => {
    timber(b, [-1.95, 2.33, -0.02], [1.95, 2.36, 0.0], 0.34, 0.24);
    for (const s of [-1, 1]) timber(b, [s * 1.62, 0.9, 0.0], [s * 1.62, 2.24, 0.0], 0.2, 0.2);
    b.clay(carve(0.05, box(3.75, 0.1, 0.78, 0.04).at(0, 0.88, 0.0), box(0.9, 0.05, 0.3, 0.02).at(-0.4, 0.965, 0.32)).uneven(0.007, 0.3, 3), { color: HUE.wood, kind: 'wood', wear: 0.08 }, { cell: 0.045, error: 0.005 });
    b.at([0.1, 0.5, -2.98], 0, () => pigeonholes(b, 4.9, 2.05));
    b.lamp([-0.9, 2.2, -1.5], 5.5, 1.5); b.lamp([1.2, 2.2, -1.8], 5, 1.2);
    for (const x of [-0.95, 0.95]) b.at([x, 2.62, -1.15], 0, () => shade(b));
    b.at([0.2, 0.32, -2.05], 0, () => {
      b.at([0, 0.78, 0], 0, () => b.box(2.7, 0.07, 0.8, { color: HUE.wood, kind: 'wood', bevel: 0.02, soft: true, ghost: true }));
      for (let k = 0; k < 11; k++) b.at([-1.2 + k * 0.24, 0.85, b.between(-0.2, 0.25)], b.between(-0.5, 0.5), () => bundle(b, b.between(0.2, 0.27), 4 + Math.floor(b.random() * 9)));
    });
    b.at([2.45, 0.32, -2.2], 0.1, () => { sack(b, 0.8, 0xb99a6c, PAPER); b.at([-0.62, 0, 0.1], 1, () => sack(b, 0.62, 0xc7ae80, PAPER)); b.at([0.1, 0.78, 0], 0.5, () => parcel(b, 0.5, 0.34, 0.4)); b.at([0.15, 1.12, 0], 0.2, () => parcel(b, 0.36, 0.26, 0.3)); b.at([0.5, 0, 0.75], 2, () => sack(b, 0.7, 0xc7ae80, PAPER)); b.at([0.5, 0.68, 0.72], 0.2, () => parcel(b, 0.4, 0.3, 0.34)); });
    // What one posts by weight: if the seed lifts it, it goes by the wind.
    b.at([-1.05, 0.98, 0.02], 0.25, () => windScale(b));
    b.at([0.62, 0.98, 0.1], -0.2, () => { parcel(b, 0.4, 0.26, 0.3); b.at([0.02, 0.27, 0], 0.5, () => parcel(b, 0.26, 0.16, 0.2)); });
    b.at([1.2, 0.98, 0.02], 0.3, () => bundle(b, 0.27, 9)); b.at([1.22, 1.18, 0.02], 0.1, () => bundle(b, 0.22, 4));
    b.at([0.15, 0.98, 0.16], -0.25, () => bundle(b, 0.24, 3));
    b.at([-1.42, 0.98, 0.0], 0, () => jug(b, 0.22, 0x56697f));
  });
  b.at([HALL, 2.72, front - 0.32], 0, () => sash(b, 0.84, 0.84, { round: 1, lit: 0.7, frame: HUE.slate }));
  b.at([3.5, 0.04, front - 0.34], 0, () => door(b, 0.86, 1.86, HUE.slate, { ajar: 0.32, pane: true }));

  // --- Six boxes, for six lengths of arm. The lowest is full.
  for (let k = 0; k < 6; k++) b.at([TOWER - 1.05 + k * 0.43 + [0, 0.02, -0.02, 0.03, 0, 0.02][k], 0.3 + k * 0.285 + [0, 0.05, -0.03, 0.02, 0.06, 0][k], 0.0], b.between(-0.03, 0.03), () => letterBox(b, [0.31, 0.36, 0.33, 0.4, 0.32, 0.37][k], k), 0, b.between(-0.035, 0.035));

  // --- The tower: one climbs it with what weighs less than a seed.
  b.at([TOWER - 0.42, 4.35, -0.28], 0, () => sash(b, 0.62, 0.9, { frame: HUE.slate, lit: 0.6 }));
  b.at([TOWER - 0.42, 4.33, 0], 0, () => { sill(b, 0.62); b.at([0.1, 0, 0.12], 0, () => pot(b, 0.12, 0.18, HUE.tile, 'herb')); });
  b.at([TOWER, 6.0, -1.6], 0, () => loft(b));
  b.at([TOWER + 1.0, 3.55, 0.02], 0, () => bracket(b, 1.35, () => plaque(b, 0.95, 0.66, POST, LETTER)));

  // --- The heavy mail: blown from the tower to the street.
  const x = 4.44;
  main(b, [[-2.4, 4.95, -0.62], [x, 4.72, -0.62], [x, 4.72, 0.28], [x, 1.72, 0.28], [x, 1.22, 0.78]], 0.22, { every: 2.6, color: TUBE });
  b.at([x, 1.15, 0.85], 0, () => { b.lathe([[0.22, -0.1], [0.26, 0.02], [0.38, 0.16], [0.4, 0.2], [0.37, 0.2], [0.23, 0.02], [0, -0.05]], 22, BRASS); b.at([0, 0.05, 0.04], 0.4, () => parcel(b, 0.3, 0.2, 0.24), -0.7); }, Math.PI * 0.75);
  // Two forks of wood on the back of the vault.
  for (const [at, y] of [[1.0, 3.98], [3.1, 3.7]] as const) { timber(b, [at, y - 0.1, -0.62], [at, 4.5, -0.62], 0.16, 0.18); for (const s of [-1, 1]) timber(b, [at, 4.4, -0.62], [at, 4.86, -0.62 + s * 0.3], 0.1, 0.12); }
  timber(b, [x, 2.45, front - 0.1], [x, 2.45, 0.16], 0.1, 0.12, { color: HUE.iron, kind: 'metal' });

  // --- The water: a leaf on the vault, a pipe in the corner, a basin for the feet of those who wait.
  b.at([-0.75, 4.35, -1.9], 0.35, () => { b.tube([[0, -1.6, 0], [0, 0.05, 0]], 0.1, 12, { color: HUE.water, kind: 'metal', wear: 0.2 }); b.at([0, 0.02, -0.6], 0, () => copperLeaf(b, 1.75, 1.4, 0.14), -0.16); });
  main(b, [[-1.05, 3.05, -1.7], [-1.42, 3.05, -1.7], [-1.42, 3.05, 0.0], [-1.42, 0.62, 0.0], [-1.42, 0.62, 0.3]], 0.095, { every: 3 });
  b.at([-1.42, 1.3, 0.09], 0, () => valve(b, 0.34, 0.3), 0, 0, 0.52);
  trickle(b, [-1.42, 0.55, 0.36], 0.32, 0.03);
  b.at([0.55, 0, 0.08], 0, () => footBath(b, 4.3, 0.56, 0.33));
  b.clay(box(0.5, 0.46, 0.6, 0.07).at(-1.05, 0, 0.0).uneven(0.012, 0.3, 4), { color: HUE.pale, kind: 'stone', wear: 0.1 }, { cell: 0.05, among: ground(), floor: -0.05 });

  // --- Eleven years of late mail.
  b.at([3.05, 0, 0.35], 0.25, () => sack(b, 0.72, 0xc7ae80, PAPER)); b.at([2.95, 0.66, 0.35], 0.4, () => bundle(b, 0.24, 4));
  b.at([3.42, 0, 0.75], 0.9, () => sack(b, 0.5, 0xb99a6c, PAPER));
  b.at([-2.05, 0, 1.15], 1.15, () => handcart(b, () => { b.at([-0.1, 0, -0.18], 0.1, () => parcel(b, 0.38, 0.3, 0.42)); b.at([0.12, 0, 0.2], -0.2, () => parcel(b, 0.3, 0.22, 0.3)); b.at([-0.02, 0.31, -0.12], 0.5, () => parcel(b, 0.3, 0.18, 0.26)); b.at([0.1, 0.22, 0.22], 0.2, () => bundle(b, 0.24, 6)); }));
  b.at([4.72, 0, 0.3], 0.1, () => { crate(b, 0.6, 0.46, 0.4, () => { for (let k = 0; k < 4; k++) b.at([-0.2 + k * 0.13, 0.02, b.between(-0.06, 0.06)], b.between(-0.3, 0.3), () => bundle(b, 0.2, 5)); }); });
  b.at([TOWER - 1.05, 2.5, 0.03], 0, () => { timber(b, [0, 0, 0], [0, 0.03, 0.4], 0.055, 0.065, { color: HUE.iron, kind: 'metal' }); b.at([0, 0.01, 0.35], 0, () => lantern(b, 0.2, 1.1, 1, 5)); });
  b.at([-3.05, 0, 0.36], 0, () => pot(b, 0.23, 0.42, HUE.tile, 'agave'));
  b.at([2.78, 2.25, front + 0.04], 0, () => { timber(b, [0, 0, 0], [0, 0.02, 0.36], 0.055, 0.065, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.32], 0, () => lantern(b, 0.14, 1, 1, 6)); });
  // What drinks at the basin has climbed as far as the sign.
  climber(b, [[-1.62, 0.3, 0.22], [-1.72, 1.5, 0.12], [-1.6, 2.6, 0.12], [-1.9, 3.3, 0.1], [-2.5, 3.75, 0.1], [-3.1, 3.7, 0.1]], { r: 0.28, hang: 0.6, flower: 0.1, thick: 1.25 });
  climber(b, [[-1.5, 2.7, 0.1], [-0.9, 3.35, 0.0], [0.0, 3.85, -0.05], [0.7, 4.0, -0.1]], { r: 0.24, hang: 0.55, flower: 0.12, stem: false });
  // Two that did not go far.
  b.at([2.35, 4.5, -0.2], 0, () => flyer(b, 0.3, 0.26, POST), 0.5, 0.5); b.at([-4.62, 4.5, 0.16], 0, () => flyer(b, 0.26, 0.24, HUE.water), 0.9, 0.2);
}
/** The whole back wall: a box for each door of the town. */
function pigeonholes(b: Builder, w: number, h: number): void {
  const cols = 13, rows = 6, wood: Look = { color: 0x8a5a34, kind: 'wood', wear: 0.05, bevel: 0, ghost: true, front: true }, cw = w / cols, ch = h / rows;
  b.at([0, h / 2, 0], 0, () => b.slab(rectangle(w, h), 0.03, { ...wood, color: 0x4a2c1a }));
  for (let k = 0; k <= cols; k++) b.at([k * cw - w / 2, h / 2, 0.03], 0, () => b.slab(rectangle(0.028, h), 0.3, wood));
  for (let k = 0; k <= rows; k++) b.at([0, k * ch, 0.03], 0, () => b.slab(rectangle(w + 0.03, 0.03), 0.31, wood));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const kind = b.random(), at: P3 = [(i + 0.5) * cw - w / 2, j * ch + 0.02, 0.2];
    if (kind < 0.16) continue;
    if (kind < 0.36) b.at(at, b.between(-0.2, 0.2), () => b.box(cw * 0.7, ch * b.between(0.4, 0.75), 0.24, { color: [0xc69558, 0xb07f48, 0x8f5a3a][Math.floor(b.random() * 3)], kind: 'plain', bevel: 0, ghost: true }));
    else if (kind < 0.62) for (let n = 0, m = 3 + Math.floor(b.random() * 4); n < m; n++) b.at([at[0] - cw * 0.34 + n * 0.042, at[1], 0.2], 0, () => b.box(0.016, ch * b.between(0.55, 0.8), 0.24, { color: [PAPER, 0xdcc08c, 0xe8b9a0, 0xc9d2c4][Math.floor(b.random() * 4)], kind: 'cloth', bevel: 0, ghost: true }), 0, b.between(-0.22, 0.05));
    else b.at(at, 0, () => bundle(b, cw * 0.72, 2 + Math.floor(b.random() * 8)));
  }
}
/** A shade of enamel over a bulb. */
function shade(b: Builder): void {
  b.tube([[0, 0, 0], [0, 0.35, 0]], 0.01, 4, { color: HUE.iron, kind: 'metal', ghost: true });
  b.lathe([[0.2, -0.1], [0.21, -0.09], [0.07, 0.0], [0, 0.02]], 16, { color: 0x3f6f68, kind: 'metal', ghost: true });
  b.lathe([[0, -0.13], [0.05, -0.11], [0.05, -0.06], [0, -0.04]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true });
}
/** A ring, a hook, a seed over it: the letter that rises goes by the wind, the one that sinks goes by the tube. */
function windScale(b: Builder): void {
  b.lathe([[0.15, 0], [0.15, 0.025], [0.05, 0.04], [0.022, 0.07], [0.018, 0.62], [0.03, 0.64], [0, 0.67]], 14, BRASS);
  b.tube([[0, 0.6, 0], [0.12, 0.62, 0], [0.24, 0.56, 0]], 0.012, 6, BRASS);
  b.tube(Array.from({ length: 17 }, (_, k) => [0.24 + Math.cos((k / 16) * 6.283) * 0.1, 0.42, Math.sin((k / 16) * 6.283) * 0.1] as P3), 0.01, 5, BRASS, false);
  b.tube([[0.02, 0.42, 0], [0.14, 0.42, 0]], 0.009, 5, BRASS);
  b.at([0.24, 0.72, 0], 0, () => flyer(b, 0.24, 0));
  b.at([0.24, 0.41, 0.0], 0.3, () => envelope(b, 0.17));
}
/** An iron box on the wall, its brass mouth polished by one size of hands. */
function letterBox(b: Builder, w: number, k: number): void {
  const h = w * 1.12, d = 0.2, rise = w * (k % 2 ? 0.28 : 0.42), paint: Look = { color: [0x9c3526, 0xb0705a, 0x8f3024, 0xa8442e, 0x7c4234, 0xa23c28][k], kind: 'metal', wear: 0.32 };
  b.clay(prism(archway(w, h, 0, 0, rise), -0.1, d, 0.035).uneven(0.004, 0.2, k), paint, { cell: 0.03, error: 0.006, care: 0.35, bump: 0.08 });
  // Its lid comes over the front.
  b.clay(carve(0, prism(archway(w + 0.07, h + 0.045, 0, 0, rise + 0.03), -0.02, d + 0.075, 0.02), prism(archway(w + 0.0, h - 0.005, 0, -1, rise), -1, d + 0.055), box(1, h - rise * 0.9, 1).at(0, -0.2, 0)), paint, { cell: 0.026, error: 0.006, care: 0.3 });
  b.at([0, h - rise * 0.9 + 0.055, d + 0.072], 0, () => {
    b.slab(rectangle(w * 0.8, 0.11, 0.035), 0.022, { ...BRASS, bevel: 0.008, soft: true, wear: 0.02 }, [rectangle(w * 0.6, 0.035, 0.012)]);
    b.slab(rectangle(w * 0.66, 0.05), 0.005, { color: 0x1c1210, kind: 'plain', bevel: 0, front: true, ghost: true });
    if (k === 0) for (let n = 0; n < 4; n++) b.at([-0.06 + n * 0.04, 0.008 * n, 0.05], 0, () => envelope(b, 0.17), -1.15 + n * 0.12, (n - 1.5) * 0.25);
    if (k === 3) b.at([0.02, 0.0, 0.05], 0.1, () => envelope(b, 0.19), -1.3, 0.2);
  });
  b.at([0, h * 0.24, d], 0, () => b.lathe([[0.022, 0], [0.02, 0.012], [0, 0.016]], 8, { ...BRASS, fine: true }), Math.PI / 2);
}
/** Where the seeds leave: four shutters, whatever the wind; the clocks are grown there, in earth. */
function loft(b: Builder): void {
  const side = 3.36, half = 1.42, high = 1.62, wood: Look = { color: HUE.wood, kind: 'wood', wear: 0.15 };
  b.at([0, -0.16, 1.62], 0, () => vigas(b, 2.8, 4, 0.34, 0.08)); b.at([1.57, -0.16, 0], Math.PI / 2, () => vigas(b, 2.8, 4, 0.34, 0.08));
  b.at([0, 0, 0], 0, () => b.box(side, 0.12, side, { ...wood, color: HUE.dark, bevel: 0.03, soft: true }));
  for (const x of [-half, half]) for (const z of [-half, half]) timber(b, [x, 0.1, z], [x + 0.02, high, z], 0.17, 0.17, wood);
  for (const s of [-1, 1]) { timber(b, [-half - 0.15, high, s * half], [half + 0.15, high, s * half], 0.15, 0.17, wood); timber(b, [s * half, high + 0.02, -half - 0.15], [s * half, high + 0.02, half + 0.15], 0.15, 0.17, wood); }
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], (turn * Math.PI) / 2, () => {
    for (const y of [0.22, 0.42]) timber(b, [-half, y, half], [half, y + 0.02, half], 0.06, 0.1, wood);
    // Two leaves, hung by their tops, each open as far as its stick allows.
    for (const s of [-1, 1]) { const open = [[1.42, 1.3], [1.35, 1.15], [0.5, 1.3], [0.9, 1.3]][turn][s < 0 ? 0 : 1]; b.at([s * 0.7, high - 0.06, half + 0.1], 0, () => { b.at([0, -0.98, 0], 0, () => louvre(b, 1.3, 0.98, HUE.slate)); }, -open); timber(b, [s * 0.7 + 0.3, 0.45, half + 0.02], [s * 0.7 + 0.3, high - 0.06 - Math.cos(open) * 0.86, half + 0.1 + Math.sin(open) * 0.86], 0.035, 0.035, wood); }
  });
  // They grow in boxes hung outside, where the wind comes by.
  for (const [turn, list] of [[0, [[-1.15, 0.5, 0.36, 0, -0.1], [-0.42, 0.72, 0.43, 0.2, 0.04], [0.35, 0.46, 0.38, 0, 0.02], [1.05, 0.66, 0.42, 0.45, 0.12]]], [1, [[-1.0, 0.6, 0.4, 0, -0.05], [-0.1, 0.45, 0.36, 0.45, 0.05], [0.85, 0.68, 0.42, 0, 0.1]]], [3, [[-0.6, 0.6, 0.4, 0, 0], [0.5, 0.5, 0.38, 0, 0.1]]]] as const) b.at([0, 0, 0], (turn * Math.PI) / 2, () => b.at([0, 0.16, half + 0.24], 0, () => {
    crate(b, 2.7, 0.3, 0.24, () => {}, 0x8a5c38);
    for (const [x, h, r, bare, lean] of list) b.at([x, 0.14, 0], 0, () => clockPlant(b, h, r, bare, [lean, 0.12]));
  }));
  b.lamp([0, 0.9, 0], 5, 1.1); b.at([-0.9, high - 0.02, 0.4], 0, () => shade(b));
  b.at([0, high + 0.12, 0], 0, () => tileCap(b, 3.8, 1.75));
  // The clock on the mast tells the wind: half of it is gone, the wind is good.
  b.at([0, high + 1.8, 0], 0, () => { b.lathe([[0.2, 0], [0.16, 0.12], [0.07, 0.2], [0.05, 0.32]], 12, { color: HUE.foot, kind: 'terracotta' }); clockPlant(b, 1.0, 0.6, 0.35, [0.16, 0]); });
  // The boom of departures: they pull on their threads.
  const tip: P3 = [2.35, 0.95, 2.35];
  timber(b, [0.9, 0.5, 0.9], tip, 0.09, 0.1, wood);
  ([[1.95, 0.8, 1.95, 0.9, 1.15, 0.0, 0.5], [2.35, 0.95, 2.35, 1.35, 0.35, 0.3, 0.55], [2.35, 0.95, 2.35, 2.1, 1.5, 0.0, 0.46]] as const).forEach(([x, y, z, dx, dy, dz, r], k) => {
    b.at([x + dx, y + dy, z + dz], 0.5 + k, () => flyer(b, r, 0.36, k % 2 ? HUE.water : POST), 0, -0.18);
    rope(b, [x, y, z], [x + dx - 0.05, y + dy - r * 0.95, z + dz], 0.07, 0.009, 0xd9c79c);
  });
}
