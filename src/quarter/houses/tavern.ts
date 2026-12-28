import { adobe, buttress, coping, course } from '../../architecture/clay/masonry';
import { archway, both, box, capsule, carve, drop, fuse, less, outline, prism, rect, type Flat } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { bracket, climber, crate, foliage, HUE, lantern, main, pot, sash, shelf, sill, timber, towel, valve } from '../fittings';
import type { House } from '../house';
import { boot, boots, collar, cup, deck, demijohn, drift, drip, footing, gutter, hat, hungRock, IRON, sock, sourceRock, stool, tap, tin, WOOD, ZINC } from '../parts-d';

const WALL: Look = { color: HUE.apricot, wear: 0.14 }, FOOT: Look = { color: 0x9c5238, wear: 0.2 }, IN: Look = { color: 0xa9744a, wear: 0.2 }, BOARD: Look = { color: 0xd8c29a, kind: 'wood', wear: 0.3 }, OLD: Look = { color: 0x8a7358, kind: 'wood', wear: 0.3 };
/** The waters: red sandstone, chalk, green copper rock, black lava. */
const WATERS = [{ rock: 0xb0583a, water: 0xb9683c }, { rock: 0xe4dcc6, water: 0xcfd8c4 }, { rock: 0x5f8f7c, water: 0x5f9a84 }, { rock: 0x62525a, water: 0x6d5a6a }];
/** A cup with a root in it: one drinks here from both ends. */
const CUP: Flat[] = (() => {
  const water = outline([[-0.225, 0.02], [-0.19, -0.4], [-0.15, -0.44], [0.15, -0.44], [0.19, -0.4], [0.225, 0.02]]), toe = (x: number, y: number): Flat => drop([x * 0.25, 0.0], 0.034, [x, y], 0.02);
  const side = (s: number): Flat => { const ring: P2[] = [[0.3, 0.16], [0.24, -0.46], [0.18, -0.5], [0, -0.5], [0, -0.47], [0.16, -0.47], [0.21, -0.42], [0.265, 0.16]]; return outline(ring.map(([x, y]) => [x * s, y])); };
  return [less(less(water, both(toe(-0.13, -0.17), toe(-0.07, -0.25), toe(0, -0.29), toe(0.07, -0.25), toe(0.13, -0.17))), rect(0.17, 0.12, 0, 0.0)), side(1), side(-1), outline([[-0.1, 0.52], [0.1, 0.52], [0.075, 0.24], [0.07, 0.05], [-0.07, 0.05], [-0.075, 0.24]])];
})();
const FLOOR = 0.32, BACK = -1.75, TOP = 1.16;

/**
 * Rosa, a beet, serves the waters of four rocks, by the cup for the mouth and by the metre for the feet: what is spilt runs
 * in a zinc gutter under the stools. The rock on the roof gives the fifth. One leaves one's boots outside; a pair has been
 * in the sand since the evening of the cut, and nobody moves it.
 */
export const house: House = {
  name: 'La buvette', w: 12, deep: 6.4,
  draw(b) { walls(b); falseFront(b); gallery(b); bar(b); door(b); tower(b); flank(b); left(b); },
  folk: [
    { who: 'beet', at: [-2.35, 0.8, -2.42], face: 0.1, act: 'serve', holds: 'cup' },
    { who: 'potato', at: [-3.05, 0.76, -1.0], face: Math.PI + 0.95, act: 'sip', holds: 'cup' },
    { who: 'garlic.1', at: [-4.05, 0.76, -1.02], face: Math.PI - 0.95, act: 'sip', holds: 'cup' },
    { who: 'leek.2', at: [1.55, FLOOR, -0.6], face: -0.9, act: 'talk' }, { who: 'carrot.4', at: [0.65, FLOOR, -0.4], face: 1.5, act: 'laugh' },
  ],
};

function walls(b: Builder): void {
  adobe(b, {
    look: WALL, foot: { h: 0.72, look: FOOT, out: 0.05 }, reveal: IN, soft: 0.06, chips: 7, cell: 0.085,
    bodies: [
      { w: 8, h: 3.45, d: 4.6, at: [-1.95, 0, BACK - 2.3], parapet: [0.4, 0.34], batter: 0.08, round: 0.2 },
      { w: 3.5, h: 4.05, d: 4.4, at: [4.02, 0, -0.42 - 2.2], parapet: [0.45, 0.42], worn: 1, batter: 0.2, round: 0.3 },
    ],
    holes: [
      { flat: rect(4.5, 1.42, 0, 0.71, 0.1), at: [-3.1, TOP - 0.1, BACK], deep: 0.6, flare: 0.03 },
      { flat: archway(1.12, 2.05, 0, 0, 0.25), at: [0.62, FLOOR, BACK], deep: 0.7 },
      { flat: archway(1.5, 1.35, 0, 0, 0.55), at: [3.62, 0.5, -0.42], deep: 0.62, flare: 0.12 },
      { flat: rect(0.5, 0.72, 0, 0.36, 0.06), at: [4.95, 2.35, -0.42], deep: 0.32, flare: 0.1 },
      { flat: rect(0.24, 0.46, 0, 0.23, 0.06), at: [2.9, 2.75, -0.42], deep: 0.3, flare: 0.15 },
    ],
    cut: [box(5.1, 2.35, 2.5, 0.12).at(-3.05, FLOOR, -3.55), box(1.5, 2.2, 2.6, 0.1).at(0.62, FLOOR, -3.6), box(1.1, 1.7, 0.6, 0.08).at(-0.2, FLOOR, -3.6)],
    more: [buttress(0.7, 2.9, 0.55).at(5.45, 0, -0.46), box(2.05, 0.66, 0.62, 0.1).at(3.62, 0, -0.32), box(0.6, 0.5, 0.55, 0.12).at(2.62, 0, -0.35)],
    scars: [{ at: [2.45, 1.7, -0.42], size: 0.7, tall: 1.1 }, { at: [4.7, 3.75, -0.42], size: 1.0, tall: 0.5 }, { at: [5.6, 1.25, -0.42], size: 0.7, tall: 0.9 }, { at: [1.6, 0.9, BACK], size: 0.6, tall: 0.9 }],
  });
  footing(b, -5.95, 2.2, -6.3, 0.02, FOOT, -0.02); footing(b, 2.2, 5.85, -4.8, -0.4, FOOT, -0.02);
}

/** Boards that pretend there is a storey. From the side one sees what holds them. */
function falseFront(b: Builder): void {
  const steps: [x0: number, x1: number, y: number][] = [[-6.05, -5.1, 3.95], [-5.1, -4.0, 4.62], [-4.0, -0.35, 5.45], [-0.35, 0.95, 4.62], [0.95, 2.05, 3.95]], base = 2.85;
  b.at([0, base, BACK + 0.12], 0, () => {
    const each = 0.215, count = Math.round(8.1 / each);
    for (let k = 0; k < count; k++) {
      const x = -6.05 + (k + 0.5) * (8.1 / count), top = steps.find(([a, c]) => x >= a && x < c)![2] - base, low = b.between(-0.05, 0.03);
      // One is missing: the sky is on the first floor.
      if (k === 31) { b.at([x + 0.05, 0.35, 0.1], 0, () => b.slab(rectangle(0.19, 0.95), 0.04, { ...OLD, bevel: 0.012, soft: true, ghost: true }), 0, 0.42); continue; }
      b.at([x, 0, b.between(-0.012, 0.012)], 0, () => b.slab([[-0.1, low], [0.1, low + b.between(-0.02, 0.02)], [0.1, top], [-0.1, top]], 0.055, { ...(k % 9 === 4 ? OLD : BOARD), color: b.random() < 0.16 ? 0xb99e74 : b.random() < 0.2 ? 0xe2cfa8 : BOARD.color, bevel: 0.013, soft: true }), 0, b.between(-0.004, 0.004));
    }
    // A cap on every step, an upright under each end.
    for (const [x0, x1, y] of steps) timber(b, [x0 - 0.12, y - base + 0.05, 0.03], [x1 + 0.12, y - base + 0.05, 0.03], 0.3, 0.13, { ...WOOD, color: HUE.dark });
    for (const [x, from, to] of [[-6.03, 0, 1.1], [-5.08, 0, 1.78], [-3.98, 0, 2.62], [-0.37, 0, 2.62], [0.93, 0, 1.78], [2.03, 0, 1.1]] as const) timber(b, [x, from, 0.05], [x, to, 0.05], 0.14, 0.14, { ...WOOD, color: HUE.dark });
    b.at([-2.17, 1.42, 0.06], 0.0, () => {
      b.slab(rectangle(2.7, 1.42, 0.12), 0.07, { color: 0x2f3d63, kind: 'wood', wear: 0.25, bevel: 0.02, soft: true });
      for (const [w, h, x, y] of [[2.86, 0.12, 0, 0.72], [2.86, 0.12, 0, -0.72], [0.12, 1.46, -1.37, 0], [0.12, 1.46, 1.37, 0]] as const) b.at([x, y, 0.02], 0, () => b.slab(rectangle(w, h), 0.1, { ...WOOD, color: 0x8a5a36, bevel: 0.02, soft: true }));
      const size = 1.2, paint: Look = { color: 0xeedcb4, kind: 'plain', wear: 0.15, ghost: true };
      b.at([0, -0.03, 0.05], 0, () => { for (const one of CUP) { const own: Flat = { box: one.box.map((v) => v * size) as Flat['box'], d: (x, y) => one.d(x / size, y / size) * size }; b.clay(prism(own, 0, 0.055, 0.016), paint, { cell: 0.028, error: 0.004, care: 0.3 }); } });
      // Drops, thrown out as leaves are.
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = 0.62 + k * 0.5, f: P3 = [s * Math.sin(a) * 0.72, Math.cos(a) * 0.66 - 0.2, 0.05]; b.clay(prism(drop([f[0], f[1]], 0.018, [f[0] * 1.42, (f[1] + 0.2) * 1.42 - 0.2], 0.052), 0.04, 0.095, 0.014), { ...paint, color: 0xd9a65a }, { cell: 0.028, error: 0.004, care: 0.3 }); }
    });
  }, -0.02, 0.008);
  for (const [x, y] of [[-4.6, 4.4], [-2.2, 5.2], [0.4, 4.4]] as const) { timber(b, [x, y, BACK], [x, 3.2, BACK - 2.0], 0.1, 0.12, OLD); timber(b, [x, 3.7, BACK], [x, 3.65, BACK - 1.25], 0.08, 0.09, OLD); }
}

function gallery(b: Builder): void {
  b.at([0, FLOOR, 0], 0, () => deck(b, -6.0, 2.25, 1.8, { ...WOOD, color: 0x94714e, wear: 0.35 }));
  b.at([-5.95, 0, -0.17], 0, () => course(b, 8.1, 0.27, 0.24, { color: 0xb98d63, kind: 'stone', wear: 0.12 }, { each: 0.62 }));
  b.at([0.55, 0, 0.36], 0.02, () => course(b, 0.72, 0.17, 0.46, { color: 0xc4a37c, kind: 'stone', wear: 0.1 }, { each: 0.8 })); b.at([-0.2, 0, 0.36], -0.01, () => course(b, 0.72, 0.17, 0.46, { color: 0xb99470, kind: 'stone', wear: 0.1 }, { each: 0.8 }));
  // Posts: three squared ones, and one that was still alive.
  for (const [x, y] of [[-5.78, 2.52], [1.98, 2.52]] as const) { timber(b, [x, FLOOR, -0.13], [x, y, -0.13], 0.19, 0.19); b.at([x, FLOOR, -0.13], 0, () => b.box(0.28, 0.15, 0.28, { ...WOOD, color: HUE.dark, bevel: 0.03, soft: true })); }
  for (const [x, s, long] of [[-5.78, 1, 0.75], [1.98, -1, 0.62]] as const) timber(b, [x + s * 0.04, 2.52 - long, -0.13], [x + s * long, 2.5, -0.13], 0.11, 0.12);
  const trunk: P3[] = [[-0.52, 0.1, -0.12], [-0.6, 0.8, -0.16], [-0.44, 1.45, -0.08], [-0.58, 2.0, -0.13], [-0.52, 2.35, -0.13]];
  const bark = { color: 0x7d5a3c, kind: 'wood', wear: 0.05 } as const, line = curve(trunk, 9), limb = (from: P3, to: P3, r0: number, r1: number) => capsule(from, to, r0, r1);
  b.clay(fuse(0.07, ...line.slice(1).map((p, k) => limb(line[k], p, 0.15 - 0.045 * (k / 9), 0.15 - 0.045 * ((k + 1) / 9))), limb([-0.52, 2.1, -0.13], [-1.0, 2.52, -0.13], 0.085, 0.07), limb([-0.52, 2.1, -0.13], [0.0, 2.52, -0.13], 0.085, 0.065), limb([-0.52, 0.22, -0.12], [-0.86, 0.3, 0.02], 0.1, 0.03), limb([-0.52, 0.22, -0.12], [-0.25, 0.3, 0.06], 0.1, 0.03), limb([-0.52, 0.25, -0.12], [-0.6, 0.02, 0.2], 0.1, 0.05)).uneven(0.02, 0.16, 4, 2), bark, { cell: 0.045, error: 0.005 });
  // The beam has given way a little between the two.
  b.tube(curve([[-6.15, 2.6, -0.13], [-4.6, 2.57, -0.13], [-3.2, 2.54, -0.13], [-1.6, 2.58, -0.13], [0.2, 2.63, -0.13], [2.25, 2.6, -0.13]], 18), 0.115, 9, { ...WOOD, color: 0x6e4429 });
  timber(b, [-6.0, 2.98, BACK + 0.24], [2.1, 2.98, BACK + 0.24], 0.13, 0.13, { ...WOOD, color: HUE.dark });
  for (let k = 0; k < 11; k++) { const x = -5.85 + k * 0.785; timber(b, [x, 3.06, BACK + 0.12], [x, 2.66, 0.2 + b.between(-0.05, 0.08)], 0.09, 0.11); }
  // One board in two over the drinkers: a plant takes its sun with its water. The door has a real roof.
  const lean = Math.atan2(0.42, 1.95);
  for (let k = 0; k < 9; k++) { const t = 0.05 + k * 0.118; if (k === 6) continue; b.at([-3.35 + b.between(-0.05, 0.05), 3.13 - 0.42 * t, BACK + 0.15 + 1.95 * t], b.between(-0.006, 0.006), () => b.box(5.3 + b.between(-0.15, 0.25), 0.045, 0.125, { ...OLD, color: b.pick([0x8a7358, 0x9c8260, 0x7d6448]), bevel: 0.014, soft: true, ghost: true }), lean, 0); }
  b.at([0.12, 3.14, BACK + 0.1], 0, () => tin(b, 1.35, 2.1, 0.46, 0x9d5c46)); b.at([1.42, 3.17, BACK + 0.1], 0.015, () => tin(b, 1.45, 2.06, 0.45, 0xa3948a));
  foliage(b, [{ at: [-1.02, 2.72, 0.0], r: 0.36 }, { at: [-0.55, 2.86, 0.05], r: 0.44 }, { at: [0.02, 2.8, 0.05], r: 0.32 }, { at: [-1.5, 2.82, -0.05], r: 0.34 }, { at: [-0.75, 3.2, -0.1], r: 0.36 }, { at: [0.42, 2.92, 0.0], r: 0.24 }, { at: [-0.2, 3.12, -0.1], r: 0.3 }], { leaf: 0.21, thick: 1.35, low: 0x5c7434, high: 0x9aab42 });
  b.at([-4.35, 2.5, -0.13], 0, () => lantern(b, 0.14, 0.9, 1, 6)); b.at([0.68, 2.55, -0.45], 0, () => lantern(b, 0.12, 0.9, 1, 6));
}

function bar(b: Builder): void {
  const lintel: Look = { ...WOOD, color: 0x6a4229 };
  timber(b, [-5.55, 2.6, BACK + 0.04], [-0.62, 2.6, BACK + 0.04], 0.2, 0.24, lintel);
  // The counter: one plank from a ship nobody saw, hollowed where Rosa slides the cups.
  b.at([-3.1, TOP - 0.1, BACK + 0.04], 0, () => b.clay(carve(0.03, box(4.85, 0.11, 0.66, 0.035), capsule([-1.5, 0.15, 0.12], [1.3, 0.155, 0.1], 0.06)).wobble(0.012, 1.3, 3), { color: 0x8f5a30, kind: 'wood', wear: 0 }, { cell: 0.045, error: 0.004 }));
  for (let k = 0; k < 17; k++) b.at([-5.3 + k * 0.275, FLOOR, BACK + 0.06], 0, () => b.slab([[-0.13, 0.02], [0.13, 0.02], [0.13, TOP - 0.1 - FLOOR], [-0.13, TOP - 0.1 - FLOOR]], 0.05 + b.between(0, 0.012), { color: b.pick([0x7c5a3a, 0x8b6642, 0x73513a]), kind: 'wood', wear: 0.2, bevel: 0.014, soft: true, front: true }));
  // Under the stools, where a saloon has a rail for the boots: water, for the feet.
  b.at([-3.2, 0.8, -1.32], 0, () => gutter(b, 5.0, 0.32, 0.17), 0, 0.006);
  for (const x of [-5.4, -4.2, -3.0, -1.8, -0.9]) b.tube(curve([[x, 0.92, BACK + 0.12], [x, 0.62, BACK + 0.2], [x, 0.58, -1.32], [x, 0.76, -1.13]], 9), 0.018, 6, IRON);
  b.at([-5.72, 0.79, -1.32], 0, () => { b.sheet((u, v) => { const a = Math.PI * v; return [0.14 - 0.3 * u, -Math.sin(a) * 0.1 - 0.12 * u * u, -Math.cos(a) * 0.12]; }, 4, 8, 0.01, ZINC); b.at([-0.16, -0.13, 0], 0, () => drip(b, 0, -0.3)); });
  b.at([-5.88, FLOOR, -1.32], 0, () => { b.lathe([[0.11, 0], [0.15, 0.24], [0.16, 0.25], [0.14, 0.24], [0.1, 0.05], [0, 0.17]], 14, { color: 0xc9c2b2, kind: 'metal', wear: 0.3 }); foliage(b, [{ at: [0, 0.3, 0], r: 0.19 }], { leaf: 0.1, thick: 1.6 }); });
  for (const x of [-4.85, -4.05, -3.05, -1.95]) b.at([x, FLOOR, -0.98 + b.between(-0.04, 0.03)], b.random() * 3, () => stool(b));
  b.at([-4.85, FLOOR + 0.625, -0.98], 0.7, () => hat(b, 0x6d4a30, 0.17, 0x9c3f30));
  // Four rocks in their nets, four jars: the water takes its time and their taste.
  timber(b, [-5.5, 2.36, BACK - 0.42], [-1.9, 2.36, BACK - 0.42], 0.1, 0.1, lintel);
  b.tube([[-5.5, 2.76, BACK + 0.29], [2.45, 2.7, BACK + 0.29]], 0.052, 10, { color: HUE.water, kind: 'metal', wear: 0.2, ghost: true });
  for (const px of [-5.5, -2.9, -0.2]) collar(b, [px, 2.76 - (px + 5.5) * 0.0075, BACK + 0.29], [1, 0, 0], 0.052, { color: HUE.water, kind: 'metal', wear: 0.3 });
  WATERS.forEach(({ rock, water }, k) => {
    const x = -5.0 + k * 0.56 + (k === 3 ? 0.06 : 0), z = BACK - 0.36, r = [0.2, 0.235, 0.19, 0.21][k], tall = [0.52, 0.58, 0.5, 0.55][k];
    b.at([x, TOP, z], 0.1 * (k - 1.5), () => demijohn(b, tall, 0.215, water, [0.55, 0.85, 0.32, 0.7][k]));
    b.at([x, 2.03, z - 0.04], 0, () => { hungRock(b, r, 0.36, { color: rock, kind: 'rock', wear: 0.05 }); b.at([0, 0, 0.02], 0, () => drip(b, -r - 0.02, TOP + tall - 2.04)); });
    b.tube(curve([[x + 0.02, 2.74, BACK + 0.29], [x + 0.02, 2.46, BACK + 0.27], [x + 0.02, 2.43, BACK - 0.1], [x + 0.02, 2.42, z], [x + 0.02, 2.33, z]], 12), 0.016, 7, { color: HUE.brass, kind: 'metal', ghost: true });
  });
  // What stands on the counter.
  for (const [x, z, w] of [[-4.72, 0.2, 0], [-4.58, 0.13, 0], [-3.55, 0.22, 3], [-2.95, 0.16, 1], [-2.86, 0.25, 1], [-1.62, 0.18, 2]] as const) b.at([x, TOP + 0.005, BACK + z], 0, () => cup(b, 0.05, 0.12, 0xb9c9bd, WATERS[w].water));
  b.at([-1.3, TOP + 0.01, BACK + 0.28], 0.06, () => towel(b, 0.3, 0.45, 0xe6d9bb, 0x3d5a78));
  b.at([-1.32, TOP, BACK - 0.02], -0.3, () => crate(b, 0.5, 0.34, 0.2, () => { for (let k = 0; k < 6; k++) b.at([-0.16 + (k % 3) * 0.16, -0.02, (k > 2 ? 0.07 : -0.08)], 0, () => b.lathe([[0.06, 0], [0.05, 0.11], [0, 0.112]], 10, { color: 0xb9c9bd, kind: 'glass', ghost: true })); }));
  // Behind her, everything that has a neck.
  for (const [y, n] of [[1.42, 11], [1.86, 7]] as const) b.at([-1.75, y, -4.72], 0, () => { shelf(b, 2.3, 0.3); for (let k = 0; k < n; k++) { const h = b.between(0.2, 0.34), r = b.between(0.045, 0.075); b.at([-1.0 + (k * 2) / (n - 1), 0, 0.14 + b.between(-0.04, 0.04)], 0, () => b.lathe([[0, 0], [r, 0.005], [r, h * 0.55], [r * 0.4, h * 0.78], [r * 0.4, h], [0, h]], 9, { color: b.pick([0x9fb8a8, 0xb9683c, 0xcfd8c4, 0x5f9a84, 0xd9b36a, 0x7b8f96]), kind: 'glass', ghost: true })); } });
  b.lamp([-3.0, 2.15, -2.9], 5, 1.9);
  b.at([-3.0, 2.6, -2.9], 0, () => lantern(b, 0.1, 0.9, 0, 1));
}

function door(b: Builder): void {
  const at = 0.62;
  timber(b, [at - 0.86, FLOOR + 2.12, BACK + 0.06], [at + 0.86, FLOOR + 2.15, BACK + 0.06], 0.2, 0.22);
  for (const s of [-1, 1]) timber(b, [at + s * 0.6, FLOOR, BACK + 0.02], [at + s * 0.6, FLOOR + 2.05, BACK + 0.02], 0.13, 0.13);
  // Two leaves that never shut, one lower than the other: it has come off its hinge.
  for (const s of [-1, 1]) b.at([at + s * 0.53, FLOOR + 0.42 - (s > 0 ? 0.05 : 0), BACK + 0.02], s < 0 ? 0.5 : -0.16, () => b.at([-s * 0.255, 0, 0], 0, () => {
    const top = (x: number) => 0.98 - 0.2 * Math.max(0, -s * x + 0.05) ** 0.8 - 0.03 * Math.cos(x * 9), ring = [[-0.25, 0], [0.25, 0], ...Array.from({ length: 9 }, (_, k) => { const x = 0.25 - (k / 8) * 0.5; return [x, top(x)]; })] as [number, number][], paint: Look = { color: 0x6f7f52, kind: 'wood', wear: 0.35, bevel: 0.014, soft: true, ghost: true };
    b.slab(ring, 0.045, paint, [rectangle(0.36, 0.52, 0.03, 0, 0.42)]);
    for (let k = 0; k < 7; k++) b.at([0, 0.2 + k * 0.074, 0.022], 0, () => b.slab(rectangle(0.37, 0.075), 0.013, { ...paint, bevel: 0.004, fine: true }), -0.6);
  }), 0, s > 0 ? 0.03 : 0);
  // Hats wait by the door; one has waited longer.
  b.at([1.5, 2.02, BACK + 0.02], 0, () => { b.box(0.72, 0.08, 0.05, { ...WOOD, bevel: 0.012, soft: true, ghost: true }); [[-0.24, 0xcaa65f], [0.02, 0x54402f], [0.27, 0x8c4a34]].forEach(([x, color], k) => { b.tube([[x, 0.04, 0.02], [x, 0.07, 0.13]], 0.014, 6, IRON); b.at([x, 0.0 - k * 0.015, 0.09], 0.2 * k, () => hat(b, color, 0.15), Math.PI / 2 - 0.16, (k - 1) * 0.12); }); });
}

/** The fifth water is free: a rock of two tons on the roof drinks the night, and gives it back all day at the foot of the wall. */
function tower(b: Builder): void {
  const x = 4.0, z = -2.3, y = 4.3;
  for (const s of [-1, 1]) { timber(b, [x + s * 0.62, y, z - 2.0], [x + s * 0.62, y - 0.02, z + 2.05], 0.24, 0.26, { ...WOOD, color: 0x6a4229 }); timber(b, [x - 1.35, y + 0.24, z + s * 0.6], [x + 1.35, y + 0.22, z + s * 0.6], 0.2, 0.2); }
  b.at([x, y + 0.34, z], 0.5, () => sourceRock(b, 3.1, 2.15, 2.4, [0xb86a48, 0xc98a60, 0xa65a40, 0xd6a67c, 0xb4623f]), 0, -0.05);
  for (const a of [-0.5, 0.55]) b.tube(Array.from({ length: 17 }, (_, k) => { const t = (k / 16) * Math.PI; return [x + a, y + 0.3 + Math.sin(t) * 2.12, z - Math.cos(t) * 1.3] as P3; }), 0.035, 7, { ...IRON, color: 0x5e4034 });
  // It weighs: the tower has been held up since.
  b.clay(capsule([5.72, -0.1, 0.92], [5.4, 3.42, -0.3], 0.125, 0.095).uneven(0.02, 0.22, 7, 2), OLD, { cell: 0.05, error: 0.006, care: 0.4 }); b.at([5.36, 3.36, -0.33], 0, () => b.box(0.85, 0.2, 0.13, { ...OLD, bevel: 0.025, soft: true }), 0, 0.03); b.at([5.72, -0.06, 0.98], 0.3, () => b.box(0.52, 0.16, 0.4, { color: 0xb99470, kind: 'stone', bevel: 0.05, soft: true }));
  // What the night has left on it runs down to a plant or two, then to the funnel.
  foliage(b, [{ at: [x - 0.75, y + 1.95, z + 0.45], r: 0.3 }, { at: [x - 0.35, y + 2.22, z + 0.2], r: 0.26 }, { at: [x + 0.95, y + 1.0, z + 0.75], r: 0.22 }], { leaf: 0.14, thick: 1.2 });
  climber(b, [[x - 0.6, y + 2.0, z + 0.6], [x - 0.85, y + 1.4, z + 1.0], [x - 1.0, y + 0.7, z + 1.15]], { r: 0.17, hang: 0.5, flower: 0, stem: false });
  b.at([x + 0.35, 0, 0], 0, () => {
    b.at([0, y - 0.12, z + 1.55], 0, () => b.lathe([[0.1, -0.32], [0.15, -0.2], [0.4, 0.02], [0.44, 0.06], [0.4, 0.05], [0.12, -0.16]], 20, { color: 0x8fc4ae, kind: 'copper', wear: 0.15 }));
    main(b, [[0, y - 0.4, z + 1.55], [0, 3.62, z + 1.55], [0, 3.62, -0.16], [0, 2.12, -0.16], [-0.74, 2.12, -0.16], [-0.74, 1.62, -0.16]], 0.105, { every: 1.2 });
    b.at([0, 2.85, -0.06], 0, () => valve(b, 0.21, 0.2));
  });
  b.at([3.62, 1.52, -0.24], 0, () => tap(b, [0, 0.02, 0.02], 1.25, HUE.brass));
  for (const x of [3.3, 4.12]) b.at([x, 0.3, -0.42], x, () => b.box(0.24, 0.2, 0.5, { color: 0xb08a62, kind: 'stone', bevel: 0.05, soft: true }));
  b.at([3.72, 0.6, -0.42], 0, () => { b.clay(carve(0.03, box(1.25, 0.3, 0.72, 0.07).at(0, -0.12, 0.12), box(0.98, 0.3, 0.46, 0.08).at(0, 0.0, 0.12)), { color: 0xc9a878, kind: 'stone', wear: 0.1 }, { cell: 0.04, error: 0.004 }); b.at([0, 0.1, 0.12], 0, () => b.slab(rectangle(1.0, 0.48), 0.004, { color: 0x3f9a9c, kind: 'water', ghost: true, front: true, bevel: 0 }), -Math.PI / 2); });
  b.at([3.62, 1.5, 0.08], 0, () => drip(b, -0.16, -0.72));
  b.at([4.62, 1.95, -0.4], 0, () => { timber(b, [0, 0, 0], [0, 0.02, 0.36], 0.05, 0.06, IRON); b.at([0, 0, 0.32], 0, () => lantern(b, 0.1, 0.8, 0.9, 5)); });
  b.at([4.95, 2.35, -0.72], 0, () => sash(b, 0.5, 0.72, { frame: 0x6f7f52, lit: 0.55 })); b.at([4.95, 2.34, -0.42], 0, () => { sill(b, 0.55, 0.36, { color: 0x9c5238, kind: 'terracotta' }); b.at([-0.06, 0, 0.1], 0, () => pot(b, 0.1, 0.16, HUE.tile, 'herb')); });
  b.at([2.55, 3.35, -0.42], 0, () => bracket(b, 0.95, () => b.at([0, -0.02, 0], 0, () => {
    // The sign one sees from the end of the street: the cup itself, for somebody very large.
    b.tube(curve([[0, -0.15, 0.2], [0, -0.13, 0.36], [0, -0.24, 0.42], [0, -0.38, 0.34], [0, -0.42, 0.18]], 14), 0.03, 8, { color: 0xe9dfca, kind: 'metal', wear: 0.25, ghost: true });
    b.lathe([[0.17, -0.5], [0.2, -0.485], [0.225, -0.08], [0.24, -0.06], [0.23, -0.045], [0.205, -0.08], [0.17, -0.45]], 22, { color: 0xe9dfca, kind: 'metal', wear: 0.2 });
    b.lathe([[0.228, -0.09], [0.246, -0.06], [0.234, -0.04]], 22, { color: 0x39507e, kind: 'metal', ghost: true });
    b.tube([[-0.21, -0.06, 0], [0, 0.03, 0], [0.21, -0.06, 0]], 0.014, 6, IRON);
  })));
}

/** What the customers have put down. */
/** The side one walks back to: what the rock sweats at noon comes down in three long chutes, and mint grows at each turn. */
function flank(b: Builder): void {
  const green: Look = { color: 0x86c2aa, kind: 'copper', wear: 0.06 }, runs: [number, number, number, number][] = [[-4.45, 3.62, -1.15, 3.2], [-0.95, 2.72, -4.1, 2.3], [-4.3, 1.84, -1.55, 1.46]], x = 6.12;
  b.tube(curve([[4.55, 4.5, -3.35], [5.3, 4.4, -3.8], [5.95, 4.28, -4.12], [6.12, 4.05, -4.2], [6.12, 3.82, -4.2]], 16), 0.075, 10, green);
  timber(b, [5.62, 3.3, -4.04], [5.72, 4.27, -4.0], 0.09, 0.09, { color: 0x6a4229, kind: 'wood', ghost: true });
  runs.forEach(([z0, y0, z1, y1], k) => {
    const at = (u: number, v: number): P3 => { const a = Math.PI * v; return [x + Math.cos(a) * 0.17, y0 + (y1 - y0) * u - Math.sin(a) * 0.15, z0 + (z1 - z0) * u]; };
    b.sheet(k === 1 ? at : (u, v) => at(u, 1 - v), 10, 10, 0.016, { color: 0xa9d8c2, kind: 'copper', wear: 0.04 }, green);
    for (const v of [0, 1]) b.tube([at(0, v), at(0.5, v), at(1, v)], 0.02, 7, { ...green, ghost: true });
    for (const u of [0.12, 0.5, 0.88]) b.tube(Array.from({ length: 9 }, (_, j) => { const p = at(u, j / 8); return [x + (p[0] - x) * 1.07, p[1] - 0.012, p[2]] as P3; }), 0.018, 6, { color: 0x9a6a48, kind: 'copper', ghost: true });
    // Two arms let into the wall carry each of them.
    for (const u of [0.2, 0.8]) { const [, y, z] = at(u, 0.5); timber(b, [5.4, y - 0.09, z], [6.36, y - 0.09, z], 0.12, 0.13, { color: 0x6a4229, kind: 'wood' }); timber(b, [5.62, y - 0.62, z], [6.12, y - 0.14, z], 0.09, 0.09, { color: 0x6a4229, kind: 'wood', ghost: true }); }
    const down = runs[k + 1]?.[1] ?? 0.72, way = Math.sign(z1 - z0);
    b.tube([[x, y1 - 0.08, z1 - way * 0.02], [x, y1 - 0.12, z1 + way * 0.07], [x, (y1 + down) / 2 - 0.05, z1 + way * 0.11], [x, down - 0.1, z1 + way * 0.12]], (t) => 0.035 - 0.014 * t, 8, { color: 0x9fdcd6, kind: 'glass', ghost: true }, false);
    foliage(b, [{ at: [x, y0 + 0.06, z0 + way * 0.3], r: 0.24 }, { at: [x + 0.06, y0 - 0.02, z0 + way * 0.62], r: 0.16 }], { leaf: 0.12, thick: 1.5 });
    climber(b, [[x + 0.12, y0 + 0.02, z0 + way * 0.25], [x + 0.2, y0 - 0.12, z0 + way * 0.7]], { r: 0.13, hang: 0.42, flower: 0, stem: false });
  });
  // The jar where it ends; it is never full, and never empty.
  b.at([6.14, 0, -1.42], 0.4, () => { b.lathe([[0, 0], [0.24, 0], [0.4, 0.3], [0.42, 0.52], [0.3, 0.74], [0.27, 0.8], [0.34, 0.86], [0.31, 0.87], [0.23, 0.78], [0, 0.76]], 24, { color: 0x2f5f9a, kind: 'terracotta', wear: 0.18 }); b.at([0, 0.79, 0], 0, () => b.lathe([[0, 0.004], [0.245, 0]], 20, { color: 0x3f9a9c, kind: 'water', ghost: true })); });
}
function left(b: Builder): void {
  // Socks with five toes, washed on the house.
  const from: P3 = [-0.3, 5.36, BACK + 0.3], to: P3 = [3.0, 4.62, -1.0], on = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.42 * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  b.tube(Array.from({ length: 15 }, (_, k) => on(k / 14)), 0.011, 5, { color: 0xcdb98e, kind: 'straw', ghost: true });
  ([[0.2, 0xd9c49a, 0x9c4a38], [0.3, 0xd9c49a, 0x9c4a38], [0.46, 0x7f8f8a, 0xe6d9bb], [0.57, 0x7f8f8a, 0xe6d9bb], [0.74, 0xc98a4a, 0x5a3e30]] as const).forEach(([t, color, stripe]) => b.at(on(t), -0.35, () => sock(b, color, stripe, 1.7), 0, b.between(-0.12, 0.12)));
  [[-4.95, 0x7a4a2c, 1.02], [-4.42, 0x4e3a30, 0.8], [-3.35, 0x9c6a3c, 1.12], [-1.62, 0x59503a, 0.66]].forEach(([x, color, size]) => b.at([x, FLOOR, -0.13], b.between(-0.15, 0.15), () => boots(b, color, size)));
  b.at([-2.2, FLOOR, -0.2], 0.2, () => boot(b, 0x6d2f26, 0.92)); b.at([-1.98, FLOOR + 0.055, -0.1], 1.2, () => boot(b, 0x6d2f26, 0.92), 0, 1.5);
  // Eleven years: the sand has the ankles, a seed has the left one.
  b.at([-5.35, 0, 0.42], 0, () => drift(b, 1.7, 0.2, 0.42)); b.at([-4.4, 0, 0.18], 0, () => drift(b, 1.5, 0.13, 0.2));
  b.at([-5.38, 0.07, 0.6], 0.25, () => { boots(b, 0x8f7a62, 1.12, 0.2); b.at([-0.11, 0.3, -0.01], 0, () => { for (let k = 0; k < 7; k++) b.blade([0, 0, 0], k * 2.4, 0.9 + 0.08 * k, 0.16 + 0.012 * k, 0.06, 0.6, HUE.leaf, HUE.young, 3); b.at([0, 0, 0], 0, () => b.bud([0.01, 0.2, 0.01], 0.032, 0.05, 0xe7c25a)); }); }, 0.06, -0.05);
  b.at([2.65, 0.5, -0.2], 0.1, () => pot(b, 0.19, 0.3, 0xa9583a, 'agave')); b.at([4.98, 0, 0.34], 0.4, () => pot(b, 0.24, 0.4, 0x8f4a36, 'herb'));
  b.at([2.35, 0, 0.28], 0.2, () => crate(b, 0.6, 0.42, 0.32, () => { for (let k = 0; k < 6; k++) b.at([-0.18 + (k % 3) * 0.18, -0.04, k > 2 ? 0.1 : -0.09], 0, () => b.lathe([[0, 0], [0.065, 0.005], [0.065, 0.2], [0.026, 0.28], [0.026, 0.34], [0, 0.34]], 9, { color: b.pick([0x9fb8a8, 0xb9683c, 0x5f9a84]), kind: 'glass', ghost: true })); }));
  b.at([-6.0, 3.44, BACK - 2.6], Math.PI / 2, () => coping(b, 3.4, 0.4, 0.11, { color: 0xc78f58, kind: 'plaster', wear: 0.2 }));
}
