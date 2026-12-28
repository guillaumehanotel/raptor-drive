import { adobe, buttress, chimney, ground, stone, tinted, vigas } from '../../architecture/clay/masonry';
import { archway, box, capsule, carve, cylinder, ellipsoid, fuse, noise, outline, prism, rect, round, rule, type Flat } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2 } from '../../architecture/mesh';
import { awning, basket, bracket, crate, door, foliage, heap, HUE, jug, lantern, main, plaque, pot, roundLoaf, sack, sash, shelf, shutters, sill, tiles, timber, towel, valve } from '../../quarter/fittings';
import { bucket, kettle, washingLine } from '../../quarter/parts-a';
import { bowl, ladle } from '../../quarter/parts-b';
import { jar, pool, steam } from '../../quarter/parts-e';
import { COUNTER, DOOR, HATCH, HOUSE, SPOUT, SWITCH } from './plan';

const WALL: Look = { color: 0xe0a070, wear: 0.14 }, FOOT: Look = { color: 0x9c4a34, wear: 0.2 }, IN: Look = { color: 0x8f5a3a, wear: 0.2 }, TRIM: Look = { color: 0xeccf9d, wear: 0.12 };
const WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.15 }, F = HOUSE.front, TOWER = { x: 3.7, w: 5.0, h: 7.0, d: 4.6 } as const;
/** A bowl, its steam drawn as a root: the mark of the house. */
export const BOWL: Flat[] = [outline([[-0.5, 0.02], [0.5, 0.02], [0.44, -0.2], [0.27, -0.38], [0.14, -0.42], [0.14, -0.49], [-0.14, -0.49], [-0.14, -0.42], [-0.27, -0.38], [-0.44, -0.2]]), ...[-0.24, 0, 0.24].map((x, k): Flat => outline([...Array.from({ length: 9 }, (_, n): P2 => [x + 0.055 * Math.sin(n * 0.95 + k) - 0.032 * (1 - n / 10), 0.09 + n * 0.048]), ...Array.from({ length: 9 }, (_, n): P2 => [x + 0.055 * Math.sin((8 - n) * 0.95 + k) + 0.032 * (0.2 + n / 9), 0.09 + (8 - n) * 0.048])]))];

export function house(b: Builder): void {
  const { w, h, d } = HOUSE;
  adobe(b, {
    look: WALL, foot: { h: 0.8, look: FOOT, out: 0.05 }, reveal: IN, trim: TRIM, soft: 0.06, chips: 9, cell: 0.09,
    bodies: [{ w, h, d, at: [0, 0, F - d / 2], parapet: [0.45, 0.36], batter: 0.12, round: 0.34, worn: 1 }, { w: TOWER.w, h: TOWER.h, d: TOWER.d, at: [TOWER.x, 0, F - 0.1 - TOWER.d / 2], parapet: [0.42, 0.36], batter: 0.14, round: 0.42 }],
    holes: [
      { flat: rect(HATCH.w, HATCH.h, 0, HATCH.h / 2, 0.16), at: [HATCH.x, HATCH.sill, F], deep: 0.7, flare: 0.04, frame: [0.16, 0.06] },
      { flat: archway(DOOR.w, DOOR.h, 0, 0, 0.45), at: [DOOR.x, 0.12, F - 0.1], deep: 0.42, flare: 0.1, frame: [0.16, 0.07] },
      { flat: round(0.62, 0, 0), at: [TOWER.x + 0.9, 5.25, F - 0.1], deep: 0.34, flare: 0.1, frame: [0.17, 0.08] },
      { flat: archway(0.8, 1.5, 0, 0, 0.4), at: [TOWER.x - 1.15, 4.42, F - 0.1], deep: 0.34, frame: [0.12, 0.06] },
      { flat: archway(0.7, 1.0, 0, 0, 0.35), at: [TOWER.x + TOWER.w / 2, 4.7, F - 2.4], yaw: Math.PI / 2, deep: 0.3, frame: [0.12, 0.05] },
      { flat: archway(0.8, 1.1, 0, 0, 0.4), at: [-w / 2, 1.3, F - 3.2], yaw: -Math.PI / 2, deep: 0.3, frame: [0.12, 0.05] },
      { flat: rect(0.34, 0.5, 0, 0.25, 0.08), at: [DOOR.x + 1.5, 1.6, F - 0.1], deep: 0.26, flare: 0.15 },
    ],
    // The kitchen: seen whole through its opening.
    cut: [box(5.7, 2.65, 3.0, 0.2).at(HATCH.x, 0.2 + 1.32, F - 0.5 - 1.5)],
    more: [buttress(0.9, 3.0, 0.7).at(-w / 2 + 0.7, 0, F + 0.02), buttress(0.8, 4.6, 0.6).at(TOWER.x + TOWER.w / 2 - 0.5, 0, F - 0.12), box(1.9, 0.5, 0.62, 0.12).at(-5.3, 0.16, F + 0.24)],
    scars: [{ at: [-5.4, 2.7, F], size: 0.9, tall: 0.8 }, { at: [1.6, 3.4, F], size: 0.8, tall: 0.6 }, { at: [5.7, 2.4, F - 0.1], size: 0.8, tall: 1.2 }, { at: [2.0, 6.3, F - 0.1], size: 0.7, tall: 0.5 }],
  });
  roof(b); front(b); kitchen(b); stairs(b);
}

function front(b: Builder): void {
  // The counter: a slab of root wood, as long as the opening, worn in the middle by the elbows.
  const { x, w } = HATCH;
  b.clay(rule((px, y, z) => { const u = (px - x) / (w / 2 + 0.22), edge = 0.34 + 0.05 * noise(px * 0.9, 3, 1); return Math.max(Math.abs(y + 0.05) - 0.055 + 0.02 * (1 - u * u) * (y > -0.05 ? 1 : 0), Math.abs(px - x) - w / 2 - 0.22, Math.abs(z - 0.1) - edge) * 0.8; }, [x - w / 2 - 0.35, -0.2, -0.5, x + w / 2 + 0.35, 0.1, 0.65], 1.3).at(0, COUNTER.y, F).uneven(0.008, 0.2, 5, 2), { color: 0x8a5a36, kind: 'wood', wear: 0.22 }, { cell: 0.05, error: 0.005 });
  for (const k of [-1.8, -0.6, 0.6, 1.8]) timber(b, [x + k, 0.42, F + 0.03], [x + k, COUNTER.y - 0.12, F + 0.32], 0.12, 0.12, WOOD);
  // Tiles of blue and cream under it.
  for (let k = 0; k < 22; k++) for (let j = 0; j < 2; j++) b.at([x - w / 2 + 0.12 + k * 0.227, 0.36 + j * 0.23, F + 0.03], 0, () => b.slab([[-0.105, -0.105], [0.105, -0.105], [0.105, 0.105], [-0.105, 0.105]], 0.03, { color: tinted(b, (k + j) % 2 ? HUE.water : HUE.ivory, 0.07), kind: 'terracotta', wear: 0.12, bevel: 0.012, ghost: true, front: true }));
  b.at([x, HATCH.sill + HATCH.h + 0.5, F + 0.02], 0, () => awning(b, w + 0.9, { out: 1.75, drop: 0.62, arms: 4, tired: 0.12, band: 0.4 }));
  // The door, blue-green, its lantern, the plate with the bowl.
  b.at([DOOR.x, 0.12, F - 0.46], 0, () => door(b, DOOR.w - 0.08, DOOR.h - 0.05, HUE.door, { arch: 0.45, pane: true }));
  for (const [y, z, wide] of [[0.0, F + 0.32, 2.2], [0.1, F + 0.08, 1.7]] as const) b.at([DOOR.x, y, z], 0, () => stone(b, wide, 0.14, 0.55, { color: 0xc99672, kind: 'stone' }, { bites: 7 }));
  b.at([DOOR.x - 1.15, 3.25, F - 0.06], 0, () => bracket(b, 1.1, () => b.at([0, 0, 0], 0, () => plaque(b, 0.95, 0.95, 0x2f3d63, BOWL, 0xf1dcae))));
  b.at([DOOR.x + 1.06, 2.75, F - 0.06], 0, () => { b.tube(curve([[0, -0.2, 0], [0, 0.05, 0.22], [0, 0.02, 0.45]], 8), 0.025, 6, { ...WOOD, color: 0x4a3530, kind: 'metal', ghost: true }); b.at([0, 0.02, 0.45], 0, () => lantern(b, 0.12, 1.25, 0.5, 4.5)); });
  b.at([-4.9, 3.15, F], 0, () => { b.tube(curve([[0, -0.2, 0], [0, 0.05, 0.22], [0, 0.02, 0.45]], 8), 0.025, 6, { ...WOOD, color: 0x4a3530, kind: 'metal', ghost: true }); b.at([0, 0.02, 0.45], 0, () => lantern(b, 0.12, 1.25, 0.5, 4.5)); });
  // The switch: a plate of porcelain, the wires go up to the roots.
  b.at([SWITCH[0], SWITCH[1], F], 0, () => { b.slab([[-0.2, -0.28], [0.2, -0.28], [0.2, 0.28], [-0.2, 0.28]], 0.06, { color: 0xefe2c6, kind: 'plain', wear: 0.2, bevel: 0.02, ghost: true }); for (const y of [-0.16, 0.16]) b.box(0.06, 0.02, 0.02, { color: HUE.brass, kind: 'metal', ghost: true }); b.tube(curve([[0, 0.28, 0.03], [0.05, 1.1, 0.04], [-0.1, 2.0, 0.05], [0.1, 2.6, 0.1]], 12), 0.022, 5, { color: 0x3d2f2b, kind: 'metal', ghost: true }); });
  // Windows upstairs, her washing, the balcony that is only a sill.
  b.at([TOWER.x + 0.9, 5.25 - 0.55, F - 0.42], 0, () => sash(b, 1.1, 1.1, { round: 1, lit: 0.7 })); b.at([TOWER.x - 1.15, 4.42, F - 0.42], 0, () => sash(b, 0.8, 1.4, { lit: 0.6 }));
  b.at([TOWER.x - 1.15, 4.42, F - 0.08], 0, () => { shutters(b, 0.86, 1.35, HUE.door, [0.12, 0.3]); sill(b, 1.0, 0.44); b.at([0, 0.02, 0.2], 0, () => crate(b, 0.8, 0.24, 0.18, () => foliage(b, [{ at: [-0.2, 0.1, 0], r: 0.2 }, { at: [0.15, 0.1, 0.05], r: 0.22 }], { leaf: 0.1, flower: 0.6, tints: [HUE.red, 0xe0603a, 0xd84a5a] }))); });
  b.at([TOWER.x + TOWER.w / 2 + 0.3, 4.7, F - 2.4], Math.PI / 2, () => { b.at([0, 0, -0.62], 0, () => sash(b, 0.7, 0.95, { lit: 0.5 })); b.at([0, 0, -0.28], 0, () => shutters(b, 0.76, 0.95, HUE.door)); });
  b.at([-HOUSE.w / 2 - 0.02, 1.3, F - 3.2], -Math.PI / 2, () => { b.at([0, 0, -0.28], 0, () => sash(b, 0.8, 1.05, { lit: 0.6 })); shutters(b, 0.86, 1.05, HUE.door); sill(b, 1.0); });
  // Beams of the ceiling that come out, chilies that dry on them.
  b.at([-1.7, 3.42, F + 0.02], 0, () => vigas(b, 7.6, 9, 0.34, 0.085));
  b.at([TOWER.x, 6.35, F - 0.12], 0, () => vigas(b, 3.9, 5, 0.4, 0.085));
  for (const [x0, long] of [[-5.55, 0.9], [-5.35, 0.7], [1.42, 0.8]] as const) for (let k = 0; k < long * 26; k++) b.at([x0 + b.between(-0.06, 0.06), 3.25 - k / 26, F + 0.14 + b.between(-0.05, 0.05)], b.random() * 6, () => b.lathe([[0, -0.075], [0.014, -0.04], [0.02, 0.02], [0, 0.035]], 6, { color: b.pick([0xb8301e, 0xd0482a, 0x9a2418]), kind: 'plain', ghost: true, fine: k % 3 > 0 }), 0.5);
}

function kitchen(b: Builder): void {
  const back = F - 3.42, x = HATCH.x;
  // The stove under its hood, the fire that shows, the pot of yesterday.
  b.at([x - 1.5, 0.2, back + 0.55], 0, () => {
    b.clay(carve(0.03, fuse(0.07, box(1.7, 0.95, 1.0, 0.1).at(0, 0.47, 0), prism(outline([[-0.95, 1.65], [0.95, 1.65], [0.4, 2.6], [-0.4, 2.6]]), -0.5, 0.45, 0.06)), prism(archway(0.62, 0.52, 0, 0.14, 0.3), 0, 1)).uneven(0.02, 0.3, 6), { color: 0xc27a52, wear: 0.2 }, { cell: 0.07, error: 0.007 });
    b.at([0, 0.16, 0.3], 0, () => { for (let k = 0; k < 7; k++) { const h = [0.2, 0.34, 0.26, 0.4, 0.3, 0.36, 0.2][k], px = (k - 3) * 0.075; b.tube([[px, 0, 0], [px + 0.02, h * 0.5, 0.02], [px - 0.01, h, 0]], (t) => 0.045 * (1 - t) + 0.004, 6, { color: k % 2 ? 0xff7a18 : 0xffb030, kind: 'lamp', glow: 0.9, ghost: true }); } b.lamp([0, 0.4, 0.4], 3.2, 0.4); });
    b.at([-0.3, 0.95, 0.05], 0, () => { b.lathe([[0.2, 0], [0.34, 0.06], [0.38, 0.22], [0.33, 0.4], [0.35, 0.44], [0.31, 0.44], [0.3, 0.36], [0, 0.35]], 20, { color: 0x3f3a3a, kind: 'metal', wear: 0.25, ghost: true }); b.at([0, 0.36, 0], 0, () => pool(b, 0, 0.29, 0, Math.PI * 2, { color: 0xd98a34, kind: 'plain', ghost: true })); b.at([0.1, 0.3, 0], 0.4, () => ladle(b, 0.6, 0.08), 0.4); b.at([0, 0.4, 0], 0, () => steam(b, 1.0, 0.2)); });
    b.at([0.48, 0.95, 0.1], 0.5, () => kettle(b, 0.17));
  });
  // Shelves: bowls in piles, jars, bread; an empty nail in a clean oval, where the big ladle hung.
  for (const [y, n] of [[1.55, 0], [2.15, 1]] as const) b.at([x + 1.15, y, back + 0.02], 0, () => { shelf(b, 2.7, 0.36); for (let k = 0; k < 8; k++) { const px = -1.2 + k * 0.34; b.at([px, 0, 0.19], b.random() * 6, () => { if ((k + n) % 4 === 0) for (let j = 0; j < 4; j++) b.at([0, j * 0.045, 0], 0, () => bowl(b, 0.12, [HUE.water, HUE.ivory, HUE.red][(j + k) % 3])); else if ((k + n) % 4 === 1) jar(b, 0.34, b.pick([0x3b4a9a, 0x9c5238, 0x5f7f6c])); else if ((k + n) % 4 === 2) roundLoaf(b); else jug(b, 0.3, 0xb98a4a); }); } });
  b.at([x + 1.1, 0.2, back + 0.45], 0, () => { b.at([0, 0, 0], 0, () => b.box(2.8, 0.82, 0.62, { color: 0x9a6240, kind: 'wood', wear: 0.2, bevel: 0.02, soft: true })); b.at([-0.8, 0.82, 0], 0.2, () => crate(b, 0.6, 0.4, 0.2, () => heap(b, 0.52, 0.34, 0.06, [0x8f9a3e, 0xc98a32, 0xb8542e]))); b.at([0.1, 0.82, 0.05], 0, () => basket(b, 0.2, 0.18, () => { for (let k = 0; k < 4; k++) b.at([b.between(-0.1, 0.1), 0.02, b.between(-0.1, 0.1)], k, () => roundLoaf(b, 0.1)); })); b.at([0.9, 0.82, 0], 0, () => bucket(b, 0.14, 0.24)); });
  // What hangs from the ceiling: ladles, garlic, a lamp for her hands.
  for (const [px, k] of [[-0.2, 0], [0.15, 1], [0.5, 2]] as const) b.at([x + px, 2.72, back + 1.4], 0, () => { b.tube([[0, 0.1, 0], [0, -0.05, 0]], 0.012, 5, { color: 0x4a3530, kind: 'metal', ghost: true }); b.at([0, -0.1 - 0.4, 0], k, () => ladle(b, 0.42, 0.07), 0.1); });
  for (const px of [-1.4, 1.5]) b.at([x + px, 2.86, F - 1.25], 0, () => lantern(b, 0.18, 1.1, 0.42, 4.5));
  // On the counter: the bowls that wait, the bread.
  for (const [px, k] of [[-2.1, 5], [-1.85, 3]] as const) b.at([x + px, COUNTER.y + 0.005, F + 0.1], k, () => { for (let j = 0; j < k; j++) b.at([0, j * 0.045, 0], 0, () => bowl(b, 0.12, [HUE.ivory, HUE.water, HUE.red][(j + k) % 3])); });
  b.at([x + 1.9, COUNTER.y, F + 0.08], 0.3, () => basket(b, 0.2, 0.16, () => { for (let k = 0; k < 3; k++) b.at([b.between(-0.07, 0.07), 0.02, b.between(-0.07, 0.07)], k, () => roundLoaf(b, 0.1)); }));
  b.at([x + 0.9, COUNTER.y - 0.02, F + 0.38], 0, () => towel(b, 0.4, 0.5));
}

function roof(b: Builder): void {
  const { w, h, d } = HOUSE;
  b.at([-4.6, h - 0.05, F - 4.6], 0.1, () => chimney(b, 2.3, 0.85, { color: 0xc77a52, wear: 0.2 }));
  b.at([-3.0, h - 0.4, F - 1.2], 0, () => pot(b, 0.32, 0.5, HUE.tile, 'herb')); b.at([-3.8, h - 0.4, F - 1.0], 0, () => pot(b, 0.26, 0.42, 0x3b6a7a, 'flower')); b.at([-0.2, h - 0.4, F - 1.1], 0, () => pot(b, 0.36, 0.5, HUE.tile, 'agave'));
  b.at([0.35, h - 0.4, F - 1.0], 0, () => pot(b, 0.24, 0.4, 0xc98a4a, 'herb'));
  // Her washing between the chimney and the tower.
  washingLine(b, [-4.2, h + 1.7, F - 4.3], [1.1, h + 1.9, F - 3.2], 0.35, [['towel', HUE.ivory, HUE.red], ['shirt', 0x5f86a8], ['sock', HUE.red], ['sock', HUE.chevron], ['sheet', 0xf0dfc0], ['towel', 0xd9a66b, HUE.water]]);
  // A roof of tiles over the tower, a little askew, and the vane: a spoon.
  b.at([TOWER.x, TOWER.h + 0.95, F - 0.1 - TOWER.d / 2], 0, () => { for (const s of [0, 1]) b.at([0, 0, 0], s * Math.PI, () => tiles(b, TOWER.w + 0.7, TOWER.d / 2 + 0.55, 0.95, HUE.tile, { rafters: true, moss: 0.3 })); timber(b, [-TOWER.w / 2 - 0.4, 0.05, 0], [TOWER.w / 2 + 0.4, 0.05, 0], 0.2, 0.2, WOOD); });
  for (const s of [-1, 1]) b.at([TOWER.x + s * (TOWER.w / 2 - 0.2), TOWER.h - 0.1, F - 0.1 - TOWER.d / 2], 0, () => b.clay(prism(outline([[-TOWER.d / 2 + 0.05, 0], [TOWER.d / 2 - 0.05, 0], [0, 0.95]]), -0.16, 0.16, 0.05).at(0, 0, 0, Math.PI / 2), WALL, { cell: 0.09, error: 0.01 }));
  b.at([TOWER.x - 1.6, TOWER.h + 1.0, F - 0.1 - TOWER.d / 2], 0, () => { b.tube([[0, 0, 0], [0, 1.5, 0]], 0.028, 6, { color: 0x4a3530, kind: 'metal', ghost: true }); b.at([-0.45, 1.5, 0], 0, () => b.clay(fuse(0.04, capsule([0, 0, 0], [0.95, 0.03, 0], 0.03, 0.035), ellipsoid(0.2, 0.05, 0.13).at(-0.12, 0, 0)), { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true }, { cell: 0.03, error: 0.004 })); });
}
/** At the back: wood, sacks, where she sits to peel. */
function stairs(b: Builder): void {
  for (let j = 0; j < 4; j++) for (let k = 0; k < 9 - j; k++) b.at([-6.9, 0.14 + j * 0.23, F - 1.6 - k * 0.27 - j * 0.13], Math.PI / 2, () => b.lathe([[0, -0.4], [0.125, -0.4], [0.13, 0.4], [0, 0.4]], 8, { color: tinted(b, 0x8a5f3c, 0.15), kind: 'wood', wear: 0.2, ghost: j > 0 }), 0, Math.PI / 2);
  b.at([6.75, 0, F - 1.4], 0, () => sack(b, 0.72)); b.at([6.9, 0, F - 2.2], 0, () => sack(b, 0.6, 0xb98a5a, 0xc98a4a)); b.at([6.8, 0, F - 3.1], 0, () => jar(b, 1.0));
}
/** The spout of the house: a jar under a brass tap. What runs in it is in `wet`. */
export function spout(b: Builder): void {
  const [x, , z] = SPOUT.at;
  b.at([x, 0, z], 0, () => { b.clay(carve(0.05, cylinder(SPOUT.r, 0.55, 0.12), cylinder(SPOUT.r - 0.16, 1, 0.1).at(0, 0.14, 0)).uneven(0.02, 0.4, 3), { color: 0xd4a577, kind: 'stone', wear: 0.2 }, { cell: 0.06, error: 0.006, floor: 0, among: ground() }); });
  main(b, [[x + 1.4, 0.62, F - 0.7], [x + 1.4, 0.62, z - 0.9], [x, 0.62, z - 0.9], [x, 1.5, z - 0.9], [x, 1.5, z - 0.2]], 0.1, { every: 1.4 });
  b.at([x, 1.62, z - 0.9], 0, () => valve(b, 0.17, 0.12), -Math.PI / 2);
}
