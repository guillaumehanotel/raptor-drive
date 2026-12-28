import { boards, crate, door, main, pot, sash, sill, stackOf, valve } from './more';
import { archway } from '../architecture/clay/masonry';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { SHIP } from './cargo';
import { balk, barrel, bulbs, capsule, chain, drift, fence, fuse, H, jar, mixed, mud, rect, rope, shipLamp, small, tin, tinted, washing, bar, box, porthole, coil } from './kit';
import { ROOMS } from './folk';
import { CARGO, QUAY } from './plan';

/**
 * The rooms of the flank: they were built from above, let down on ropes the year when the land at the foot was still too salt to sleep on.
 * Frame of the cargo: x from the stem, y from the keel, z = 11 the skin.
 */
const WOOD: Look = { color: 0x74482e, kind: 'wood', wear: 0.28 }, SKIN = 10.9, OUT = 13.4;
const cream = 0xefe2c8, chalk = 0xe9dfd2, straw = 0xe8d08c;

/** m from the middle: the skin of the ship at that height, over the keel or under it. */
const skinAt = (x: number, y: number): number => SHIP.half(SHIP.find(x, Math.max(1, y))[0], Math.max(0.25, y));
/** The lower ones stand on legs of their own. In the frame of a room: `under` and `z` where the leg starts, `y` the floor over the keel. */
function stilt(b: Builder, x: number, under: number, z: number, y: number): void { const foot = (x > 43.2 ? -3.4 : QUAY - CARGO.keel) - (under < 0 ? y : 0); balk(b, [under < 0 ? x : 0, foot, z + 0.25], [under < 0 ? x : 0, under < 0 ? under : under - y, z], 0.26, 0.26, WOOD); }
/** One room of clay on its brackets: its front at z = SKIN + deep. */
function room(b: Builder, x: number, y: number, w: number, h: number, deep: number, color: number, open: { win?: [x: number, y: number, w: number, h: number][]; door?: [x: number, w: number]; wide?: [x: number, w: number, h: number]; side?: [z: number, y: number] }, lit = 0.9): void {
  const front = SKIN + deep, holes = [...(open.win ?? []).map(([wx, wy, ww, wh]) => ({ flat: rect(ww, wh, 0, wh / 2, 0.05), deep: 0.24, flare: 0.3, at: [wx, wy, deep] as P3 })), ...(open.door ? [{ flat: archway(open.door[1], 1.95, 0, 0, 0.28), deep: 0.3, flare: 0.15, at: [open.door[0], 0.02, deep] as P3 }] : []), ...(open.wide ? [{ flat: rect(open.wide[1], open.wide[2], 0, open.wide[2] / 2, 0.12), deep: deep - 0.5, flare: 0.05, at: [open.wide[0], 0.12, deep] as P3 }] : []), ...(open.side ? [{ flat: rect(0.55, 0.7, 0, 0.35, 0.05), deep: 0.24, flare: 0.3, at: [w / 2, open.side[1], open.side[0]] as P3, yaw: Math.PI / 2 }] : [])];
  b.at([x, y, SKIN], 0, () => {
    mud(b, { bodies: [{ w, h, d: deep + 1, at: [0, 0, deep / 2 - 0.5], round: 0.3, batter: 0.02, parapet: [0.34, 0.3], worn: b.random() < 0.5 ? 1 : 0 }], holes, look: { color, kind: 'plaster', wear: 0.2 }, reveal: { color: mixed(color, 0xc98a5a, 0.4) }, tide: -9, chips: 4, scars: [{ at: [w * 0.32, h * 0.2, deep], size: 0.7 }, { at: [-w * 0.4, h * 0.75, deep], size: 0.5 }], bare: { color: 0xb07355, kind: 'brick' }, cell: 0.09 });
    // What carries it: a floor of beams, struts that go back to the skin of the ship.
    balk(b, [-w / 2 - 0.35, -0.02, deep - 0.2], [w / 2 + 0.35, -0.02, deep - 0.2], 0.3, 0.32, WOOD); balk(b, [-w / 2 - 0.35, -0.02, 0.5], [w / 2 + 0.35, -0.02, 0.5], 0.3, 0.3, WOOD);
    for (let k = 0, n = Math.round(w / 1.3); k <= n; k++) { const px = -w / 2 + 0.2 + (k / n) * (w - 0.4); balk(b, [px, -0.12, skinAt(x + px, y - 0.3) - SKIN - 0.2], [px, -0.12, deep + 0.35], 0.2, 0.24, WOOD); if (k % 2 === 0) { if (y > 3.5) balk(b, [px, -2, skinAt(x + px, y - 2) - SKIN - 0.1], [px, -0.35, deep - 0.1], 0.2, 0.22, WOOD); else stilt(b, x + px, y - 0.36, deep - 0.25, y); } }
    for (const [wx, wy, ww, wh] of open.win ?? []) b.at([wx, wy, deep - 0.22], 0, () => { sash(b, ww, wh, { lit: b.random() < 0.8 ? lit : 0.1, frame: 0x7a4c30 }); });
    if (open.side) b.at([w / 2 - 0.22, open.side[1], open.side[0]], Math.PI / 2, () => sash(b, 0.55, 0.7, { lit, frame: 0x7a4c30 }));
    if (open.door) b.at([open.door[0], 0.02, deep - 0.28], 0, () => door(b, open.door![1] - 0.06, 1.92, b.pick([0x8a3a2c, 0x5f7f86]), { arch: 0.26, ajar: 0.5 }));
    if (open.wide) b.at([open.wide[0], 0.12, 0.6], 0, () => { b.sheet((u, v) => [(u - 0.5) * open.wide![1], v * open.wide![2], 0], 1, 1, 0.02, { color: 0xf0a850, kind: 'glass', glow: 0.42 }); });
  });
}
/** A balcony of planks before a room, its rail, its roof of tin on two poles. */
function balcony(b: Builder, x: number, y: number, w: number, from: number, deep: number, roof: number, gap: number | null = null): void {
  const z1 = from + deep, n = Math.round(w / 0.2);
  for (let k = 0; k < n; k++) b.at([x - w / 2 + ((k + 0.5) / n) * w, y - 0.07, (from + z1) / 2], b.between(-0.02, 0.02), () => b.box(w / n - 0.015, 0.06, deep + b.between(0, 0.14), { ...WOOD, color: tinted(b, 0x8a5c3c, 0.12), bevel: 0.01, ghost: k % 2 > 0 }));
  for (const s of [-1, 0, 1]) { balk(b, [x + s * (w / 2 - 0.1), y - 0.1, skinAt(x + s * (w / 2 - 0.1), y) - 0.2], [x + s * (w / 2 - 0.1), y - 0.1, z1 + 0.1], 0.18, 0.22, WOOD); const px = x + s * (w / 2 - 0.1); if (y > 3.5) balk(b, [px, y - 1.9, from - 0.4], [px, y - 0.25, z1 - 0.25], 0.18, 0.2, WOOD); else if (s) b.at([0, y, SKIN], 0, () => stilt(b, px, -0.36, z1 - SKIN - 0.15, y)); }
  const line: P3[] = []; for (let k = 0; k <= 4; k++) line.push([x - w / 2 + 0.06 + (k / 4) * (w - 0.12), y - 0.02, z1 - 0.04]);
  const rail: Look = { color: 0x7c4a2e, kind: 'wood', wear: 0.3 };
  if (gap === null) fence(b, line, 0.86, rail); else { const cut = line.filter(([px]) => px < gap - 0.5 || px > gap + 0.5), left = cut.filter(([px]) => px < gap), right = cut.filter(([px]) => px > gap); if (left.length > 1) fence(b, left, 0.86, rail); if (right.length > 1) fence(b, right, 0.86, rail); }
  fence(b, [[x - w / 2 + 0.06, y - 0.02, from + 0.1], line[0]], 0.86, rail); fence(b, [[x + w / 2 - 0.06, y - 0.02, from + 0.1], line[4]], 0.86, rail);
  if (roof) {
    for (const s of [-1, 1]) balk(b, [x + s * (w / 2 - 0.1), y, z1 - 0.1], [x + s * (w / 2 - 0.1), y + roof, z1 - 0.1], 0.13, 0.13, WOOD);
    balk(b, [x - w / 2 - 0.3, y + roof + 0.1, z1 - 0.1], [x + w / 2 + 0.3, y + roof + 0.1, z1 - 0.1], 0.15, 0.18, WOOD);
    const run = deep + 0.7; b.at([x, y + roof + 0.62, from - 0.15], 0, () => tin(b, w + 0.7, run + 0.25, [0x8c4a30, 0xa05a3a, 0x7b4a2e, 0x94685a], { wear: 0.45 }), Math.PI / 2 + 0.17);
    bulbs(b, [x - w / 2, y + roof - 0.08, z1], [x + w / 2, y + roof - 0.08, z1], { sag: 0.18, each: 0.75, level: 0.7, reach: 4.2, size: 1.25 });
  }
}
/** Steps of planks between two strings, from the lower point to the upper one, along x. */
function flight(b: Builder, [x0, y0, z]: P3, [x1, y1]: P3, wide = 0.95): void {
  const n = Math.round((y1 - y0) / 0.17), way = Math.sign(x1 - x0);
  for (const s of [-1, 1]) balk(b, [x0, y0 + 0.06, z + (s * wide) / 2], [x1, y1 + 0.06, z + (s * wide) / 2], 0.09, 0.3, WOOD);
  for (let k = 0; k < n; k++) { const t = (k + 0.7) / n; b.at([x0 + (x1 - x0) * t, y0 + ((k + 1) / n) * (y1 - y0) - 0.05, z], b.between(-0.03, 0.03), () => b.box(Math.abs(x1 - x0) / n + 0.05, 0.05, wide, { ...WOOD, color: tinted(b, 0x94643f, 0.12), bevel: 0.008, ghost: true })); }
  // Feet and wheels meet a slope, not teeth.
  b.at([(x0 + x1) / 2, (y0 + y1) / 2, z], 0, () => b.at([0, 0, 0], 0, () => b.stopPlate(Math.hypot(x1 - x0, y1 - y0), wide), -Math.PI / 2), 0, way * Math.atan2(y1 - y0, Math.abs(x1 - x0)));
  const line: P3[] = Array.from({ length: 6 }, (_, k) => [x0 + (x1 - x0) * (k / 5), y0 + (y1 - y0) * (k / 5), z + wide / 2 + 0.02]); fence(b, line, 0.9, { color: 0x7c4a2e, kind: 'wood', wear: 0.3 });
}

export function flank(b: Builder): void {
  const [ax, ay] = ROOMS.a, [bx, by] = ROOMS.b, [cx, cy] = ROOMS.c, [dx, dy] = ROOMS.d;
  // The first: she repairs nets, all her front is open to the sea that is not there.
  room(b, ax, ay, 4.2, 2.9, 2.2, cream, { wide: [-0.3, 2.9, 2.1], side: [1.1, 1.1] }); balcony(b, ax - 0.1, ay, 5, 13.1, 1.7, 2.35, ax + 1.9);
  // The second: a clockmaker of tides, one window, a door on the stairs.
  room(b, bx, by, 3.6, 2.7, 2.1, chalk, { win: [[0.95, 1.05, 0.62, 0.82]], side: [1.2, 1.1] });
  // The highest: its window is that of a cabin, its garden a watering can and three pots.
  room(b, cx, cy, 3.7, 4.2, 2.3, 0xf1e8dc, { win: [[-0.7, 0.95, 0.6, 0.85]], door: [0.9, 0.85] }); balcony(b, cx + 0.2, cy, 4.4, 13.2, 1.15, 0);
  b.at([cx + 0.4, cy + 2.95, SKIN + 2.3], 0, () => porthole(b, 0.27, 1));
  // The fourth: the ropemaker's, with the long balcony where he walks backward all day.
  room(b, dx, dy, 4.6, 2.8, 2.1, cream, { win: [[-1.4, 1, 0.65, 0.85]], wide: [0.8, 2, 2.05] }); balcony(b, dx + 0.1, dy, 5.6, 13, 1.8, 2.3, dx - 2.2);
  // Stairs: from the roof of the water house to the ropemaker, then up the flank.
  flight(b, [47.6, -2.6, 14.2], [45.4, dy, 14.2]);
  flight(b, [40.2, dy, 14.3], [31.6, ay, 14.3]);
  flight(b, [32.8, 4.85, 13.55], [36, cy + 0.02, 13.55], 0.85);
  b.at([bx, by - 0.02, 14.2], 0, () => b.box(1.6, 0.08, 0.7, { ...WOOD, bevel: 0.01 }));
  // Life on the ledges.
  for (const [x, y, z, c] of [[ax - 2.1, ay, 14.4, 'agave'], [cx - 1.7, cy, 14.05, 'agave'], [cx + 2.05, cy, 14.05, 'herb'], [dx + 2.5, dy, 14.4, 'agave']] as const) b.at([x, y, z], b.random() * 3, () => pot(b, 0.2, 0.32, b.pick([0xb8694a, H.jar, 0xc9a66a]), c));
  b.at([dx + 1.4, dy, 13.8], 0, () => coil(b, 0.4, 7, 0.04)); b.at([ax + 0.6, ay, 13.9], 0, () => barrel(b, 0.62, 0.24)); b.at([dx + 0.2, dy, 13.2], 0.3, () => stackOf(b));
  washing(b, [bx - 1.9, by + 3.3, 13.6], [bx + 1.8, by + 3.5, 13.7], [0xd8c8a8, 0xa8483a, 0x7d9db5, 0xe6dccb], 0.15);
  rope(b, [ax - 2.4, ay + 2.4, 14.6], SHIP.at(...SHIP.find(24, 12), 1, 0.2), 0.3, 0.03); rope(b, [cx, cy + 4.1, 13], SHIP.at(...SHIP.find(38.2, 15.5), 1, 0.2), 0, 0.04); chain(b, [cx + 1.6, cy + 4.1, 13], SHIP.at(...SHIP.find(40.2, 15.3), 1, 0.2), 0.09);
  for (const [x, y, z] of [[bx + 1.5, by + 2.2, 13.35], [cx + 1.6, cy + 2.4, 13.55], [dx - 2.4, dy + 2.1, 13.4]] as P3[]) b.at([x, y, z], 0, () => { bar(b, [0, 0.12, -0.4], [0, 0.12, 0.05], 0.05, WOOD); shipLamp(b, 1.1, 1.1, 6); });
}

/**
 * The water house, at the foot of the cradle: what the copper drinks at night on the deck comes down here, and leaves under the paving.
 * Its frame is that of the cargo too. Its roof is the first landing of the stairs.
 */
export function waterHouse(b: Builder): void {
  const y = QUAY - CARGO.keel, top = 4.6;
  b.at([47.4, y, 13.6], 0, () => {
    mud(b, { bodies: [{ w: 7.6, h: top, d: 5.4, round: 0.4, batter: 0.24, parapet: [0.5, 0.36], worn: 1 }, { w: 3.4, h: 3, d: 3, at: [-5, 0, 0.8], round: 0.35, batter: 0.2, parapet: [0.3, 0.3] }], holes: [{ flat: rect(0.7, 0.9, 0, 0.45, 0.06), deep: 0.28, flare: 0.3, at: [2.4, 2.5, 2.7] }, { flat: rect(0.62, 0.8, 0, 0.4, 0.06), deep: 0.28, flare: 0.3, at: [-0.2, 2.6, 2.7] }, { flat: archway(1.05, 2.05, 0, 0, 0.4), deep: 0.34, flare: 0.12, frame: [0.16, 0.05], at: [-5, 0.02, 2.3] }, { flat: rect(0.6, 0.8, 0, 0.4, 0.05), deep: 0.28, flare: 0.3, at: [3.8, 2.3, 0.4], yaw: Math.PI / 2 }], look: { color: straw, kind: 'plaster', wear: 0.25 }, foot: { h: 0.7, look: { color: 0xc3a08c, kind: 'plaster', wear: 0.3 } }, reveal: { color: 0xd8a868 }, chips: 8, scars: [{ at: [1, 0.9, 2.7], size: 1.2 }, { at: [3.6, 3.6, 2.4], size: 0.9 }, { at: [-2.6, 3.7, 2.7], size: 0.8 }], cell: 0.1 });
    for (const [x, py] of [[2.4, 2.5], [-0.2, 2.6]]) b.at([x, py, 2.44], 0, () => sash(b, 0.68, 0.88, { lit: 0.95, frame: 0x7a4c30 }));
    b.at([3.54, 2.3, 0.4], Math.PI / 2, () => sash(b, 0.6, 0.8, { lit: 0.9, frame: 0x7a4c30 })); b.at([-5, 0.02, 1.98], 0, () => door(b, 0.98, 2, 0x7a3a2a, { arch: 0.38, ajar: 0.7, pane: true })); b.at([-5, 2.55, 2.35], 0, () => { bar(b, [0, 0.14, -0.1], [0, 0.14, 0.4], 0.05, WOOD); b.at([0, 0.1, 0.38], 0, () => shipLamp(b, 1.1, 1.2, 6)); });
    b.at([2.4, 2.46, 2.75], 0, () => sill(b, 0.7, 0.3, { color: 0xa8694c, kind: 'terracotta' }));
    // The main of the town and its yellow wheel: the keeper opens it at six, the whole street hears it.
    main(b, [[3.2, 0.1, 5.2], [-0.4, 0.1, 5.2], [-0.4, 2.1, 5.2], [3.6, 2.1, 5.2], [3.6, 2.1, 2.2]].map(([x, h, z]) => [x, h + 0.4, z - 0.4] as P3), 0.4, { every: 2, mended: 2 });
    b.at([1.7, 2.85, 4.8], 0, () => { b.lathe([[0.26, -0.1], [0.28, 0.1], [0.14, 0.2], [0.12, 0.46]], 14, { color: H.brass, kind: 'metal', wear: 0.25 }); b.at([0, 0.3, 0], 0, () => valve(b, 0.46, 0.42, 5), -Math.PI / 2); });
    for (const x of [0.6, 3]) b.at([x, 0, 4.8], 0, () => small(b, box(0.7, 2.06, 0.6, 0.07).uneven(0.02, 0.4, 2), { color: H.stone, kind: 'stone', wear: 0.2 }, 0.08));
    main(b, [[-0.4, 0.5, 4.8], [-3, 0.5, 4.8], [-3, -0.6, 4.8]], 0.28);
    // Jars that wait for their owners; a tap over a trough that never overflows.
    for (const [x, z, h] of [[-2.2, 3.6, 0.8], [-1.6, 3.4, 0.62], [-2.7, 3.2, 0.7], [4.7, 2.6, 0.75], [5.2, 2, 0.6]]) b.at([x, 0, z], b.random(), () => jar(b, h, b.pick([H.jar, 0x4a63a0, 0xb8744a])));
    b.at([4.9, 0, 0.6], 0.2, () => crate(b, 0.9, 0.6, 0.5)); b.at([4.9, 0.5, 0.6], 0.5, () => crate(b, 0.8, 0.55, 0.42));
    b.at([0, 0, -3.4], 0, () => drift(b, 9, 2, 0.6, 4)); b.at([4.6, 0, 3.6], 0.4, () => drift(b, 3, 1.4, 0.35, 9));
    fence(b, [[-3.6, top - 0.5, -2.4], [-3.6, top - 0.5, 0], [-3.6, top - 0.5, 2.5], [-1.2, top - 0.5, 2.5], [1.2, top - 0.5, 2.5], [3.6, top - 0.5, 2.5], [3.6, top - 0.5, 0]], 1.35, { color: 0x7c4a2e, kind: 'wood', wear: 0.3 });
    bulbs(b, [-3.6, top + 1.3, 2.5], [3.6, top + 1.3, 2.5], { sag: 0.4, each: 0.9, size: 1.2, level: 0.6 });
  });
}
void fuse; void capsule; void boards;
