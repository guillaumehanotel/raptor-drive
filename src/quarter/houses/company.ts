import { adobe, plinth, stone, STONE, tinted, voussoirs, worn } from '../../architecture/clay/masonry';
import { archway, box, capsule, carve, cylinder, drop, ellipsoid, fuse, lathe, outline, Path, prism } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { banner, boards, foliage, HUE, lantern, main, sash, shutters, sill, tiles, timber, valve } from '../fittings';
import type { House } from '../house';
import { ashlar, band, boots, chair, cup, drift, footing, footprint, hat, pane, pottedCactus, rope, ropePost, stool, suitcase, wateringCan, wrench } from '../parts-d';

const WALL: Look = { color: 0xf0e4cb, wear: 0.14 }, IN: Look = { color: 0xb08a62, wear: 0.2 }, PALE: Look = { ...STONE, color: 0xdcbf92 }, BASE: Look = { color: 0xb98a63, kind: 'stone', wear: 0.12 }, BRASS: Look = { color: 0xcf9f3e, kind: 'metal', wear: 0.06 };
/** Height of the landing; the fronts of the left wing, of the clock and of the right wing. */
const LAND = 0.64, LEFT = -1.7, MID = -1.2, RIGHT = -2.0;

/**
 * The column of the clock, in the frame of the house. The hour is a level: `low` is the first ring, `high` the twelfth.
 * It stopped at `stopped` (0..1). `drawn`: set it to false before drawing the house, and move `clockFloat` yourself.
 */
export const CLOCK = { at: [-0.1, 1.86, -1.08] as P3, r: 0.33, low: 0, high: 4, rings: 12, stopped: 4.35 / 12, drawn: true };

/**
 * The Company counted the water of twelve quarters, and gave the hour with what was left. Nobody has been behind the counter
 * for eleven years, but the queue still stands: each one has left something to hold a place, and nobody jumps it. One
 * signed there with a foot, in fresh clay: the frieze is made of the customers.
 */
export const house: House = {
  name: 'L’ancienne Compagnie des eaux', w: 18, deep: 8,
  draw(b) { walls(b); base(b); leftWing(b); clock(b); crown(b); rightWing(b); queue(b); },
};

function walls(b: Builder): void {
  const c = CLOCK.at[0];
  adobe(b, {
    look: WALL, reveal: IN, trim: { ...PALE, color: 0xdcbc8c }, soft: 0.045, chips: 5, cell: 0.1, hand: 0.03,
    foot: { h: 1.25, look: { color: 0xdcc196, wear: 0.24 }, out: 0.02 },
    bodies: [
      { w: 6.8, h: 6.25, d: 5.6, at: [-5.3, 0, LEFT - 2.8], batter: 0.07, round: 0.12, parapet: [0.4, 0.34] },
      { w: 4, h: 7.35, d: 4, at: [c, 0, MID - 2], batter: 0.1, round: 0.14 },
      { w: 6.9, h: 3.85, d: 4.6, at: [5.15, 0, RIGHT - 2.3], batter: 0.07, round: 0.14 },
    ],
    holes: [
      { flat: archway(2.1, 5.85), at: [c, 0.75, MID], deep: 0.46, flare: 0.06 },
      // Upstairs: one large bay and two others, then below them the door and two small ones, set lower than they should.
      { flat: archway(0.92, 1.72), at: [-7.35, 3.78, LEFT], deep: 0.3, frame: [0.17, 0.07] }, { flat: archway(0.92, 1.72), at: [-5.45, 3.78, LEFT], deep: 0.3, frame: [0.17, 0.07] }, { flat: archway(0.92, 1.72), at: [-3.5, 3.78, LEFT], deep: 0.3, frame: [0.17, 0.07] },
      { flat: archway(1.62, 2.35), at: [-3.5, LAND, LEFT], deep: 0.42, flare: 0.02 },
      { flat: archway(0.72, 1.12, 0, 0, 0.2), at: [-7.35, 1.42, LEFT], deep: 0.3 }, { flat: archway(0.72, 1.12, 0, 0, 0.2), at: [-5.6, 1.42, LEFT], deep: 0.3 },
      { flat: archway(1.05, 1.3), at: [3.25, 1.52, RIGHT], deep: 0.42 }, { flat: archway(1.05, 1.3), at: [5.2, 1.52, RIGHT], deep: 0.22 }, { flat: archway(1.05, 1.3), at: [7.1, 1.52, RIGHT], deep: 0.22 },
    ],
    cut: [box(1.75, 1.95, 1.5, 0.1).at(3.25, LAND + 0.2, RIGHT - 1.05)],
    // Under the tiles, the end walls go up with them.
    more: [prism(outline([[RIGHT - 4.4, 3.3], [RIGHT - 0.1, 3.3], [RIGHT - 0.1, 3.86], [RIGHT - 2.1, 4.56], [RIGHT - 4.4, 4.5]]), -3.42, 3.42, 0.04).at(5.15, 0, 0, -Math.PI / 2)],
    scars: [{ at: [-8.6, 5.3, LEFT], size: 1.0, tall: 0.8 }, { at: [-6.4, 3.0, LEFT], size: 0.6, tall: 0.6 }, { at: [8.45, 1.6, RIGHT], size: 0.9, tall: 1.2 }, { at: [1.7, 5.4, MID], size: 0.6, tall: 0.9 }, { at: [1.9, 6.4, MID - 1.6], size: 1.2, tall: 0.8 }],
    bare: { color: 0xb77a55, kind: 'brick' },
  });
}

/** Everything stands on a base; four steps, bowed as water is when it has fallen. */
function base(b: Builder): void {
  footing(b, -8.75, 8.65, -7.2, -2.05, BASE); footing(b, -4.7, 8.4, -2.2, 0.35, BASE, 0.05);
  b.at([-6.7, 0, LEFT - 0.05], 0, () => plinth(b, 4.1, 1.12, 0.24, BASE, 3));
  const arc = (out: number) => new Path(Array.from({ length: 41 }, (_, k) => { const t = k / 40, x = -4.75 - out * 0.55 + t * (13.2 + out * 1.1); return [x, 0, 0.32 + out + 0.75 * Math.sin(t * Math.PI) ** 0.8] as P3; }));
  for (let k = 0; k < 4; k++) {
    const path = arc((3 - k) * 0.33), count = Math.round(path.long / 1.5), step = path.long / count;
    for (let n = 0; n < count; n++) {
      const s = (n + 0.5) * step, use = Math.exp(-(((path.spot(s).at[0] + 0.3) / 1.6) ** 2)) * 0.02;
      b.clay(worn(b, box(step - 0.012, 0.3, 0.5, 0.035).at(s, k * 0.16 - 0.14 - use, -0.16), { bites: 4, deep: 0.05, nicks: 2 }).bend(path), { ...PALE, color: tinted(b, k === 3 ? 0xdcc49a : 0xcfb68c, 0.07) }, { cell: 0.08, error: 0.015, care: 0.35, bump: 0.05 });
    }
  }
  // The landing, in long slabs.
  for (let row = 0; row < 4; row++) for (let x = -4.6; x < 8.35;) { const w = Math.min(b.between(1.2, 1.9), 8.4 - x); b.at([x + w / 2, LAND - 0.12 + b.between(-0.005, 0.005), -1.72 + row * 0.62], b.between(-0.004, 0.004), () => b.box(w - 0.014, 0.115, 0.606, { ...PALE, color: tinted(b, 0xd6bd92, 0.08), bevel: 0.022, soft: true })); x += w; }
  footing(b, 7.6, 8.4, -2.0, 0.6, { ...BASE, color: 0xc9a87c }, LAND - 0.13);
  // It ends on a pier: somebody has left a lamp there.
  for (const x of [-4.9, 8.62]) b.at([x, 0, 0.42], 0, () => { ashlar(b, 0.62, 0.62, 0.75, PALE); b.at([0, 0.61, 0], 0, () => ashlar(b, 0.74, 0.16, 0.86, { ...PALE, color: 0xe0c79c })); });
  // Weeds in the joints, tiles that have come down.
  for (const [x, y, z] of [[-1.6, 0.32, 0.62], [0.9, 0.48, 0.5], [2.6, 0, 2.05], [4.7, 0.16, 1.28], [-3.3, 0, 1.75], [7.2, LAND, -1.55], [8.75, 0, -0.9], [-8.4, 0, -1.15], [1.7, LAND, -1.1]] as P3[]) for (let k = 0; k < 11; k++) b.blade([x + b.between(-0.09, 0.09), y - 0.02, z + b.between(-0.05, 0.05)], b.random() * 6.3, b.between(0.7, 1.4), b.between(0.16, 0.34), 0.03, b.between(0.3, 0.9), 0x9a8348, 0xcbb06c, 3);
  for (const [x, z, a] of [[6.6, -1.05, 0.4], [6.95, -0.8, 1.6], [2.9, 1.95, 2.2], [7.9, -0.9, 0.9]]) b.at([x, x === 2.9 ? 0.03 : LAND + 0.03, z], a, () => b.sheet((u, v) => { const t = (0.04 + u * 0.92) * Math.PI; return [Math.cos(t) * 0.13, Math.sin(t) * 0.09 - 0.03, (v - 0.5) * 0.42]; }, 5, 1, 0.018, { color: 0xb87857, kind: 'terracotta', wear: 0.2, ghost: true }), 0.05, 0.2);
  // Wind has gone up the steps too.
  b.at([-4.4, 0, 0.5], 0.12, () => drift(b, 3.6, 0.62, 0.95)); b.at([-7.3, 0, -1.2], 0, () => drift(b, 3.2, 0.5, 0.75)); b.at([-3.0, LAND, -1.45], 0, () => drift(b, 1.6, 0.26, 0.4)); b.at([8.1, 0, 0.0], -0.3, () => drift(b, 1.8, 0.4, 0.8));
}

/** The corner stones, long and short in turn. */
function quoins(b: Builder, x: number, z: number, from: number, to: number, side: number): void {
  const count = Math.round((to - from) / 0.5), h = (to - from) / count;
  for (let k = 0; k < count; k++) { const w = k % 2 ? 0.4 : 0.66; b.at([x - side * (w / 2 - 0.07), from + k * h, z - 0.13], 0, () => ashlar(b, w, h - 0.014, 0.4, PALE)); }
}
/** The sides and the head of a large bay: its opening `w` wide, from y = 0, springing at `spring`. */
function frame(b: Builder, w: number, spring: number, tall: number, out: number, each: number, key = 0xc9a06a): void {
  voussoirs(b, w, spring, { tall, deep: 0.16, out, look: PALE, key: { ...PALE, color: key }, count: Math.round((Math.PI * (w + tall)) / 2 / each) | 1 });
  const count = Math.max(1, Math.round(spring / (each * 1.5)));
  for (const s of [-1, 1]) for (let k = 0; k < count; k++) b.at([s * (w / 2 + tall / 2 - 0.02), (k * spring) / count, (out - 0.16) / 2], 0, () => ashlar(b, tall + (k % 2 ? 0.05 : 0), spring / count - 0.012, out + 0.16, PALE));
}
/** A cornice with its brackets, along x. */
function cornice(b: Builder, w: number, out: number, each = 0.62): void {
  b.at([0, 0, out / 2 - 0.12], 0, () => band(b, w + out, 0.15, out + 0.34, PALE));
  b.at([0, 0.13, out / 2 - 0.02], 0, () => band(b, w + out * 1.7, 0.13, out + 0.5, { ...PALE, color: 0xe2cba0 }, 1.5));
  const count = Math.round(w / each);
  for (let k = 0; k < count; k++) b.at([((k + 0.5) / count - 0.5) * w, -0.2, out * 0.3], 0, () => b.stamp(`modillion ${k % 3}`, (s) => s.clay(carve(0.02, box(0.17, 0.22, 0.36, 0.03), cylinder(0.13, 1).at(-0.5, 0.0, 0.22, 0, 0, -Math.PI / 2)), PALE, { cell: 0.04, error: 0.006, care: 0.4 })));
}

function leftWing(b: Builder): void {
  quoins(b, -8.68, LEFT, 1.1, 6.05, -1);
  b.at([-5.3, 3.34, LEFT], 0, () => band(b, 6.9, 0.16, 0.34, PALE, 1.4));
  b.at([-5.3, 6.1, LEFT], 0, () => cornice(b, 6.8, 0.36, 0.86));
  // Upstairs: somebody has shut the first, the wind the second; boards for the third.
  const dim = 0x5d7470;
  [-7.35, -5.45, -3.5].forEach((x, k) => b.at([x, 3.78, LEFT], 0, () => {
    b.at([0, 1.62, 0], 0, () => ashlar(b, 0.26, 0.4, 0.26, { ...PALE, color: 0xc9a06a }));
    b.at([0, 0.0, 0], 0, () => sill(b, 1.15, 0.36, PALE));
    b.at([0, 0, -0.27], 0, () => { b.slab([[-0.46, 0], [0.46, 0], [0.46, 1.3], ...Array.from({ length: 9 }, (_, n) => { const a = ((n + 1) / 10) * Math.PI; return [Math.cos(a) * 0.46, 1.26 + Math.sin(a) * 0.46] as [number, number]; }), [-0.46, 1.3]], 0.012, { color: k === 1 ? 0x2c2724 : HUE.glass, kind: k === 1 ? 'plain' : 'glass', front: true, bevel: 0 }); for (const px of [-0.42, 0, 0.42]) b.at([px, 0, 0.01], 0, () => b.slab(rectangle(0.06, px ? 1.35 : 1.68, 0, 0, px ? 0.67 : 0.84), 0.05, { color: dim, kind: 'wood', wear: 0.3, bevel: 0.01, soft: true, ghost: true })); for (const y of [0.03, 0.62, 1.24]) b.at([0, y, 0.015], 0, () => b.slab(rectangle(0.86, 0.055), 0.045, { color: dim, kind: 'wood', wear: 0.3, bevel: 0.01, soft: true, ghost: true })); });
    if (k === 0) shutters(b, 0.92, 1.24, dim, [0.06, 0.5]);
    if (k === 1) { b.at([-0.48, 0, 0.03], -0.25, () => b.at([-0.24, 0.02, 0], 0, () => boards(b, 0.46, 1.22, { color: dim, kind: 'wood', wear: 0.35 }, { each: 0.15 }))); b.at([0.7, -0.12, 0.05], 0, () => boards(b, 0.46, 1.22, { color: dim, kind: 'wood', wear: 0.35 }, { each: 0.15 }), 0, -0.2); }
    if (k === 2) for (const [y, tilt] of [[0.35, 0.09], [0.78, -0.14], [1.16, 0.05]]) b.at([0, y, 0.04], 0, () => b.slab(rectangle(1.25, 0.17), 0.04, { color: 0x9a8164, kind: 'wood', wear: 0.35, bevel: 0.014, soft: true, ghost: true }), 0, tilt);
  }));
  for (const x of [-7.35, -5.6]) b.at([x, 1.42, LEFT], 0, () => {
    b.at([0, 0, -0.28], 0, () => sash(b, 0.72, 1.1, { frame: dim, lit: 0, bars: [2, 3] })); sill(b, 0.8, 0.34, PALE);
    for (let k = 0; k < 4; k++) b.tube(curve([[-0.27 + k * 0.18, 0.02, 0.02], [-0.27 + k * 0.18, 0.25, 0.13], [-0.27 + k * 0.18, 0.75, 0.13], [-0.27 + k * 0.18, 1.02, 0.0]], 8), 0.016, 6, { color: HUE.iron, kind: 'metal', wear: 0.3, ghost: true });
    for (const y of [0.3, 0.72]) b.tube([[-0.33, y, 0.13], [0.33, y, 0.13]], 0.014, 6, { color: HUE.iron, kind: 'metal', wear: 0.3, ghost: true });
  });
  // The great door: one leaf has given way to the sand.
  b.at([-3.5, LAND, LEFT], 0, () => {
    frame(b, 1.62, 1.54, 0.32, 0.09, 0.42);
    for (const s of [-1, 1]) b.at([s * 0.79, 0, -0.36], s < 0 ? 0.42 : 0, () => b.at([-s * 0.39, 0, 0], 0, () => {
      const half = (x: number) => 1.54 + Math.sqrt(Math.max(0, 0.81 ** 2 - (x + s * 0.39) ** 2)), ring: [number, number][] = [[-0.38, 0], [0.38, 0], ...Array.from({ length: 9 }, (_, k) => { const x = 0.38 - (k / 8) * 0.76; return [x, half(x) - 0.02] as [number, number]; })];
      b.slab(ring, 0.07, { color: 0x4f6d68, kind: 'wood', wear: 0.3, bevel: 0.02, soft: true });
      for (const [y, h] of [[0.42, 0.55], [1.12, 0.62]]) b.at([0, y, 0.07], 0, () => { b.slab(rectangle(0.52, h, 0.03), 0.03, { color: 0x5b7a73, kind: 'wood', wear: 0.3, bevel: 0.016, soft: true, front: true, ghost: true }, [rectangle(0.36, h - 0.16, 0.02)]); });
      b.at([-s * 0.27, 1.0, 0.1], 0, () => { b.lathe([[0.05, 0], [0.04, 0.02], [0.02, 0.05], [0, 0.055]], 10, { ...BRASS, ghost: true }, Math.PI * 2); b.tube(Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return [Math.sin(a) * 0.075, -0.075 + Math.cos(a) * 0.075, 0.03] as P3; }), 0.013, 6, { ...BRASS, ghost: true }, false); });
    }));
    b.at([0, 0, -0.42], 0, () => b.slab([[-0.8, 0], [0.8, 0], [0.8, 1.6], [0, 2.3], [-0.8, 1.6]], 0.01, { color: 0x33261f, kind: 'plain', bevel: 0, front: true, ghost: true }));
  });
  b.at([-2.35, LAND + 2.25, LEFT + 0.02], 0, () => { timber(b, [0, 0, 0], [0, 0.03, 0.4], 0.06, 0.07, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.36], 0, () => lantern(b, 0.12, 1, 0, 1)); });
  b.at([-6.45, 5.9, LEFT + 0.05], 0, () => banner(b, 0.6, 1.9, 0x9a5648, 0xc9a25c));
  // What had climbed there, and what is left of it.
  const stem: Look = { color: 0x8a705a, kind: 'wood', wear: 0.2, ghost: true };
  for (const line of [[[-8.35, 0, -1.3], [-8.4, 1.6, -1.52], [-8.15, 3.1, -1.5], [-8.3, 4.6, -1.62], [-7.9, 5.9, -1.5], [-7.0, 6.45, -1.4]], [[-8.35, 0.4, -1.4], [-8.05, 1.5, -1.55], [-6.6, 3.05, -1.55], [-6.45, 3.6, -1.6]], [[-8.15, 3.1, -1.5], [-8.55, 3.9, -1.55], [-8.62, 5.2, -1.5]], [[-8.3, 4.6, -1.62], [-8.05, 5.1, -1.6], [-8.2, 5.7, -1.6]]] as P3[][]) b.tube(curve(line, line.length * 5).map(([x, y, z], k) => [x + 0.05 * Math.sin(k * 1.7), y, z + 0.02 * Math.cos(k * 2.3)] as P3), (t) => 0.045 * (1 - 0.72 * t), 6, stem);
  foliage(b, [{ at: [-7.2, 6.42, -1.35], r: 0.26 }, { at: [-7.75, 5.9, -1.45], r: 0.16 }, { at: [-6.5, 3.55, -1.5], r: 0.14 }], { low: 0x8a7440, high: 0xb89a58, leaf: 0.13, thick: 0.9 });
}

/** A day painted from the bottom to the top, twelve hours of it: the float tells which. */
const SKY = [0x7d6d92, 0xc07c86, 0xe59f82, 0xf0c592, 0xeadfb6, 0xb9d8d0, 0x8fc4d0, 0xaacfc4, 0xeed294, 0xe9a45e, 0xbd6350, 0x5b5080];
export function clockFloat(b: Builder): void {
  b.lathe([[0, -0.26], [0.12, -0.22], [0.245, -0.08], [0.27, 0.01], [0.245, 0.1], [0.13, 0.22], [0.035, 0.26], [0.022, 0.42], [0, 0.43]], 22, { color: 0xc23a2a, kind: 'metal', wear: 0.05, ghost: true });
  b.lathe([[0.262, -0.04], [0.279, -0.03], [0.279, 0.045], [0.262, 0.055]], 20, { color: 0xead9b2, kind: 'metal', ghost: true });
}
function clock(b: Builder): void {
  const [x, y0, z] = CLOCK.at, tall = CLOCK.high, r = CLOCK.r, each = tall / CLOCK.rings;
  b.at([x, 0.75, MID], 0, () => frame(b, 2.1, 4.8, 0.36, 0.1, 0.5));
  SKY.forEach((color, k) => b.at([x, y0 + k * each, MID - 0.455], 0, () => b.slab(k === 11 ? [[-1.04, 0], [1.04, 0], [0.96, 0.32], [0.72, 0.62], [0.36, 0.82], [0, 0.87], [-0.36, 0.82], [-0.72, 0.62], [-0.96, 0.32]] : rectangle(2.12, each - 0.008, 0, 0, each / 2), 0.03, { color: tinted(b, color, 0.04), kind: 'plaster', wear: 0.18, bevel: 0.006, front: true, ghost: true })));
  // The foot: stone, then brass, where the pipe comes in.
  b.at([x, LAND, z + 0.02], 0, () => {
    b.clay(fuse(0.02, box(1.5, 0.36, 1.05, 0.05), box(1.2, 0.2, 0.9, 0.05).at(0, 0.34, 0)).uneven(0.008, 0.3, 4), PALE, { cell: 0.055, error: 0.006 });
    b.lathe([[0.47, 0.52], [0.5, 0.56], [0.44, 0.66], [0.37, 0.78], [0.38, 0.98], [0.44, 1.06], [0.44, 1.16], [0.37, 1.2], [0, 1.2]], 26, BRASS);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.at([Math.sin(a) * 0.46, 0.6, Math.cos(a) * 0.46], 0, () => b.lathe([[0.03, 0], [0.03, 0.03], [0, 0.045]], 7, { ...BRASS, color: 0x8a6a38, ghost: true, fine: true })); }
  });
  // The glass is seen through: its back only, lit from the front, and the two edges the eye makes it from.
  b.at([x, y0, z], Math.PI / 2, () => b.lathe([[r, tall], [r, 0]], 26, { color: 0xd3ebe0, kind: 'glass', wear: -0.2, ghost: true }, Math.PI));
  b.at([x, y0, z], Math.PI / 2, () => b.lathe([[r - 0.004, CLOCK.stopped * tall - 0.15], [r - 0.004, 0]], 26, { color: 0xa9b893, kind: 'glass', wear: 0.4, ghost: true }, Math.PI));
  for (const s of [-1, 1]) { b.tube([[x + s * r, y0, z + 0.01], [x + s * r, y0 + tall, z + 0.01]], 0.012, 6, { color: 0xe3f0e8, kind: 'glass', wear: -0.3, ghost: true }); }
  b.at([x, y0, z], 0, () => b.sheet((u, v) => { const a = -0.62 + (u - 0.5) * 0.13; return [Math.sin(a) * r, 0.05 + v * (tall - 0.1), Math.cos(a) * r]; }, 1, 2, 0.003, { color: 0xf1faf3, kind: 'glass', wear: -0.3, ghost: true }));
  for (let k = 1; k <= CLOCK.rings; k++) {
    const y = y0 + k * each, great = k % 3 === 0, own = great ? 0.045 : 0.024;
    b.at([x, y, z], 0, () => {
      b.lathe([[r + 0.004, -own], [r + own * 0.9, -own * 0.6], [r + own * 1.2, 0], [r + own * 0.9, own * 0.6], [r + 0.004, own]], 26, { ...BRASS, ghost: true });
      // An arm to the wall every third hour, with a leaf on it; a short finger for the others.
      for (const s of [-1, 1]) if (great) { b.tube([[s * (r + 0.02), 0, -0.03], [s * 1.02, 0, -0.42]], 0.022, 7, { ...BRASS, ghost: true }); b.clay(prism(drop([0, 0.02], 0.014, [0, 0.19], 0.05), -0.016, 0.016, 0.01).at(s * 0.68, 0, -0.22), { ...BRASS, ghost: true }, { cell: 0.022, error: 0.004 }); }
      if (!great) b.tube([[r + 0.02, 0, 0], [r + 0.13, 0, 0]], 0.012, 6, { ...BRASS, ghost: true });
    });
  }
  b.at([x, y0 + tall, z], 0, () => { b.lathe([[0.34, 0], [0.43, 0.03], [0.43, 0.12], [0.3, 0.2], [0.15, 0.34], [0.15, 0.62]], 26, BRASS); });
  // It would have gone on: the wrench of the fountain maker holds it at the hour of the cut.
  b.at([x + 0.24, y0 + CLOCK.stopped * tall + 0.34, z + 0.27], -0.3, () => wrench(b), 0.12, 1.02, 1.15);
  // Somebody comes to light it every evening. Nobody says who.
  b.at([x - 0.66, y0 + 3 * each - 0.02, z - 0.2], 0, () => lantern(b, 0.06, 0.8, 0.9, 5));
  if (CLOCK.drawn) b.at([x, y0 + CLOCK.stopped * tall, z], 0, () => clockFloat(b));
  quoins(b, x - 1.92, MID, 0.7, 7.1, -1); quoins(b, x + 1.92, MID, 0.7, 7.1, 1);
  b.at([x, 7.22, MID], 0, () => cornice(b, 4, 0.34, 0.8));
}

/** A small collector of its own, from the time when the Company drank first. One pane has let go. */
function crown(b: Builder): void {
  b.at([CLOCK.at[0], 7.45, MID - 1.45], 0, () => {
    const foot = lathe(outline([[0, -0.1], [1.15, -0.1], [1.05, 0.06], [0.62, 0.22], [0.36, 0.5], [0.26, 0.85], [0.3, 1.02], [0, 1.02]]));
    b.clay(fuse(0.05, foot, ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2 + 0.5; return capsule([Math.sin(a) * 0.22, 0.7, Math.cos(a) * 0.22], [Math.sin(a) * 1.02, 0.02, Math.cos(a) * 1.02], 0.05, 0.1); })).uneven(0.01, 0.4, 3), { ...PALE, color: 0xe0cba2 }, { cell: 0.06, error: 0.009 });
    b.lathe([[0.27, 0.92], [0.33, 0.96], [0.33, 1.03], [0.2, 1.1], [0.16, 1.2]], 18, BRASS);
    b.at([0, 1.08, 0], 0.18, () => { for (let k = 0; k < 9; k++) if (k !== 1) pane(b, k, 9, 1.72, 0.62); }, 0.05, -0.05);
    b.at([0.62, 1.12, 1.08], 0.62, () => b.at([0, 0, -0.2], -0.35, () => pane(b, 0, 9, 1.5, 0.3)), 1.15, 0.2);
    // The birds have understood what a dish is for.
    for (let k = 0; k < 26; k++) { const a = k * 2.399, r = 0.12 + 0.3 * (k / 26); b.tube([[Math.sin(a) * r - 0.55, 1.42 + 0.004 * k, Math.cos(a) * r + 0.35], [Math.sin(a + 1.2) * r - 0.55, 1.46 + 0.004 * k, Math.cos(a + 1.2) * r + 0.35]], 0.013, 4, { color: 0x9a7a4a, kind: 'straw', ghost: true, fine: true }); }
  });
}

function rightWing(b: Builder): void {
  // What the crown gathers goes down behind the clock, under the roof, and out again at the foot.
  main(b, [[0.7, 7.62, MID - 1.5], [2.12, 7.62, MID - 1.5], [2.12, 4.2, MID - 1.5]], 0.13, { every: 1.7 });
  quoins(b, 8.52, RIGHT, 0.7, 3.6, 1);
  // A roof that has begun to let the sky in.
  b.at([5.2, 4.75, RIGHT - 2.05], 0, () => tiles(b, 7.3, 2.6, 0.924, 0xb87857, { moss: 0.12 }));
  b.at([5.15, 2.87, RIGHT], 0, () => band(b, 6.9, 0.1, 0.24, PALE, 1.5)); b.at([5.15, 3.46, RIGHT], 0, () => band(b, 6.9, 0.12, 0.28, PALE, 1.5));
  // The customers: a foot each. Some have come for theirs since.
  for (let k = 0; k < 14; k++) if (k !== 4 && k !== 9 && k !== 10) b.at([2.24 + k * 0.452, 3.215, RIGHT + 0.02], 0, () => footprint(b, k * 3 + (k >> 2)), 0, b.between(-0.03, 0.03));
  [3.25, 5.2, 7.1].forEach((x, k) => b.at([x, 1.52, RIGHT], 0, () => {
    frame(b, 1.05, 0.78, 0.2, 0.05, 0.42);
    b.at([0, 0.0, 0], 0, () => b.clay(carve(0.03, worn(b, box(1.5, 0.12, 0.62, 0.035).at(0, -0.12, -0.02), { bites: 4 }), ...(k === 0 ? [ellipsoid(0.24, 0.03, 0.14).at(0.05, 0.005, 0.16)] : [])), { ...PALE, color: 0xc9ab7c }, { cell: 0.045, error: 0.005 }));
    for (const s of [-1, 1]) b.at([s * 0.55, -0.42, 0.02], 0, () => stone(b, 0.16, 0.3, 0.34, PALE, { cell: 0.05 }));
    if (k) { b.at([0, 0, -0.2], 0, () => { for (let n = 0; n < 13; n++) b.at([0, 0.05 + n * 0.095, 0], 0, () => b.slab(rectangle(1.04, 0.088), 0.03, { color: tinted(b, 0x7f9d8f, 0.05), kind: 'copper', wear: 0.2, bevel: 0.02, soft: true, ghost: true, front: true }), -0.12); }); b.at([0.02, 0.12, -0.13], 0, () => b.tube(Array.from({ length: 13 }, (_, n) => { const a = (n / 12) * Math.PI * 2; return [Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0.02] as P3; }), 0.012, 6, { ...BRASS, ghost: true }, false)); return; }
    // The open one: bars of brass drawn aside, a bell, a tile that waits for its foot.
    b.tube([[-0.52, 0.74, -0.18], [0.52, 0.74, -0.18]], 0.02, 7, { ...BRASS, ghost: true });
    for (const px of [-0.44, -0.36, -0.29, 0.42]) b.tube([[px, 0.02, -0.18], [px, 0.74, -0.18]], 0.013, 6, { ...BRASS, ghost: true });
    b.at([-0.28, 0.0, 0.08], 0, () => { b.lathe([[0.075, 0], [0.075, 0.015], [0.062, 0.05], [0.03, 0.08], [0.01, 0.085], [0.012, 0.1], [0, 0.105]], 14, { ...BRASS, ghost: true }); });
    b.at([0.3, 0.012, 0.12], 0.2, () => b.box(0.25, 0.04, 0.25, { color: 0xb8684a, kind: 'terracotta', bevel: 0.012, soft: true, ghost: true }));
    b.at([0.05, -0.02, -0.95], 0, () => { for (let row = 0; row < 3; row++) for (let n = 0; n < 5; n++) b.at([-0.56 + n * 0.28, 0.1 + row * 0.33, -0.72], 0, () => { b.slab(rectangle(0.25, 0.29), 0.05, { color: 0x7a5536, kind: 'wood', wear: 0.2, bevel: 0.012, soft: true, front: true, ghost: true }); b.at([0, 0, 0.05], 0, () => b.lathe([[0.02, 0], [0.026, 0.02], [0, 0.03]], 8, { ...BRASS, ghost: true, fine: true }), Math.PI / 2); }); });
    b.at([0.1, 1.02, -0.55], 0, () => lantern(b, 0.05, 0.9, 0.9, 4.5));
  }));
  // Under the counters, the pipe that fed the twelve quarters. People have rubbed it with their feet.
  main(b, [[9.0, -0.6, RIGHT + 0.27], [9.0, LAND + 0.34, RIGHT + 0.27], [2.35, LAND + 0.34, RIGHT + 0.27], [2.35, LAND + 0.34, MID + 0.26], [0.35, LAND + 0.34, MID + 0.26]], 0.15, { every: 2.4 });
  b.at([1.45, LAND + 0.34, MID + 0.38], 0, () => valve(b, 0.3, 0.26));
}

/** From the open counter to the street: each thing holds the place of somebody. */
function queue(b: Builder): void {
  const y = LAND;
  b.at([3.2, y, -1.2], 0.3, () => { stool(b, 0.5, 0.17); b.at([0, 0.505, 0], 0.6, () => hat(b, 0x5d4636, 0.17, 0x8f3f34)); });
  b.at([3.88, y, -0.88], 0.5, () => { wateringCan(b, 0x7f9a90); b.at([0, 0.22, 0], 0, () => { b.tube(curve([[0, 0, 0], [0.02, 0.24, 0.02], [-0.03, 0.4, 0.05], [-0.13, 0.42, 0.08]], 8), 0.008, 5, { color: 0x8a7440, kind: 'straw', ghost: true }); for (let k = 0; k < 6; k++) b.blade([-0.13, 0.42, 0.08], k, -0.8, 0.07, 0.035, 0.4, 0x7d5a3a, 0xb58a54, 2); }); });
  b.at([4.55, y, -0.62], -0.35, () => suitcase(b)); 
  b.at([5.3, y, -0.42], 0.2, () => pottedCactus(b, 1.28));
  b.at([6.05, y, -0.2], 0.5, () => { chair(b); b.sheet((u, v) => { const t = (v - 0.5) * 2; return [(0.5 - u) * 0.42, 0.9 - 0.42 * Math.abs(t) ** 1.2 + 0.012 * Math.sin(u * 14), -0.25 + 0.035 * Math.sign(t) * Math.min(1, Math.abs(t) * 6) - (Math.abs(t) * 0.02 - (1 - Math.abs(t)) * 0.02) + 0.06 * Math.abs(t)]; }, 8, 16, 0.014, { color: 0xc7a878, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (_, v) => (Math.abs(v - 0.2) < 0.05 || Math.abs(v - 0.8) < 0.05 ? 0x8f4a40 : 0xcdb48a)); b.at([0.02, 0.41, 0.02], 0, () => cup(b, 0.045, 0.09, 0x6f7f9a)); });
  b.at([6.75, 0.48, 0.52], 0.4, () => boots(b, 0x7a4a2c, 0.95));
  // On the paving, a parasol in a jar, and last of all something small.
  b.at([7.45, 0, 2.02], 0, () => { b.lathe([[0.13, 0], [0.18, 0.12], [0.15, 0.3], [0.17, 0.32], [0.14, 0.31], [0, 0.26]], 14, { color: 0x4f5f86, kind: 'terracotta', wear: 0.2 }); b.tube([[0, 0.1, 0], [0.12, 1.62, 0.04]], 0.019, 7, { color: 0x8a5a36, kind: 'wood', ghost: true }); b.at([0.11, 1.55, 0.04], 0.3, () => { b.sheet((u, v) => { const a = -u * Math.PI * 2, bay = Math.abs(Math.sin(a * 4)), r = 0.02 + v * 0.62 * (1 - 0.07 * bay); return [Math.sin(a) * r, -0.24 * v * v - 0.03 * bay * v, Math.cos(a) * r]; }, 32, 5, 0.01, { color: 0xc98f62, kind: 'cloth', wear: 0.3, ghost: true }, { color: 0xa8704a, kind: 'cloth' }, (u) => (Math.floor(u * 8) % 2 ? 0xe0cba0 : 0xb5674c)); b.lathe([[0.02, 0], [0.012, 0.08], [0, 0.09]], 7, { color: 0x8a5a36, kind: 'wood', ghost: true }); }, 0.05, -0.1); });
  b.at([8.3, 0, 2.0], -0.4, () => { b.lathe([[0.085, 0], [0.115, 0.17], [0.12, 0.175], [0.105, 0.17], [0, 0.12]], 12, { color: 0xb5574a, kind: 'metal', wear: 0.3 }); b.tube(curve([[-0.115, 0.17, 0], [-0.06, 0.28, 0], [0.06, 0.28, 0], [0.115, 0.17, 0]], 9), 0.007, 5, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0.06, 0.11, 0], 0, () => b.tube([[0, 0, 0], [0.09, 0.2, 0.02]], 0.012, 5, { color: 0x9a6638, kind: 'wood', ghost: true })); });
  // On the steps: a roll of bedding, for those who thought it would take a night; a lantern gone out; a pair of children's boots.
  b.at([5.35, 0.48, 0.62], 0.25, () => { b.at([-0.28, 0.13, 0], 0, () => b.lathe([[0, 0], [0.1, 0], [0.13, 0.02], [0.135, 0.28], [0.13, 0.54], [0.1, 0.56], [0, 0.56]], 14, { color: 0x7d8a9c, kind: 'cloth', wear: 0.2 }), 0, -Math.PI / 2); for (const x of [-0.14, 0.14]) b.at([x, 0.13, 0], 0, () => b.lathe([[0.137, -0.02], [0.146, 0], [0.137, 0.02]], 12, { color: 0x6a4630, kind: 'plain', ghost: true }), 0, -Math.PI / 2); });
  b.at([4.35, 0.48, 0.72], -0.3, () => { b.lathe([[0.11, 0], [0.12, 0.03], [0.07, 0.07], [0.1, 0.14], [0.1, 0.24], [0.06, 0.31], [0.03, 0.34], [0, 0.35]], 12, { color: 0x6f6248, kind: 'metal', wear: 0.3 }); b.tube(curve([[-0.1, 0.2, 0], [-0.1, 0.42, 0], [0.1, 0.42, 0], [0.1, 0.2, 0]], 10), 0.008, 5, { color: HUE.iron, kind: 'metal', ghost: true }); });
  b.at([7.35, 0.16, 1.35], -0.5, () => boots(b, 0x9c4a42, 0.6));
  const posts: P3[] = [[2.62, y, -0.72], [3.75, y, -0.28], [4.9, y, 0.08], [6.05, y, 0.42]];
  posts.forEach((at, k) => { b.at(at, 0, () => ropePost(b), 0, k === 2 ? 0.05 : 0); if (k) rope(b, [posts[k - 1][0], posts[k - 1][1] + 0.71, posts[k - 1][2]], [at[0] + (k === 2 ? -0.03 : 0), at[1] + 0.71, at[2]]); });
  for (const [px, pz, h] of [[-2.35, -0.72, 0.62]]) b.at([px, y, pz], 0, () => { ashlar(b, 0.52, 0.24, 0.52, PALE); b.at([0, 0.24, 0], 0, () => { b.lathe([[0.16, 0], [0.13, 0.04], [0.1, 0.1], [0.2, 0.22], [0.27, 0.36], [0.28, 0.42], [0.33, 0.45], [0.33, 0.49], [0.27, 0.49], [0.25, 0.42], [0, 0.4]], 22, { color: 0xc9a878, kind: 'stone', wear: 0.1 }); for (let k = 0; k < 13; k++) b.blade([0, 0.4, 0], k * 2.4, 0.1 + 0.1 * k, h * (0.95 - 0.02 * k), 0.1, 1.5 - 0.09 * k, 0x8f7a4c, 0xc8aa6e, 4); }); });
}
