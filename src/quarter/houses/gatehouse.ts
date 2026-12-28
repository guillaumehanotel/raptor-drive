import { rubble, stone, voussoirs } from '../../architecture/clay/masonry';
import { archway, box, fuse, prism, round } from '../../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { banner, boards, climber, foliage, HUE, lantern, main, pot, sash, shelf, timber, valve } from '../fittings';
import type { House } from '../house';
import { bucket, chain, cup, deck, kettle, lerp, log, Masonry, slates, stool, table, throwOver } from '../parts-a';

const GOLD: Look = { color: 0xcda77a, kind: 'stone', wear: 0.1 }, LIME: Look = { color: 0xe6d9bd, kind: 'stone', wear: -0.08 };
const PLANK: Look = { color: 0x6f4a30, kind: 'wood', wear: 0.25 };
/** The right side of the pier at each height: it leans back, and steps back once. */
const pier = (y: number): number => -1.35 - 0.055 * y - (y > 5.9 ? 0.34 : 0);

/** The shadows of those who came: who they were, by their outline on the lime. From their feet up, x about 0. */
const LEEK: P2[] = [[-0.12, 0], [0.12, 0], [0.11, 0.62], [0.17, 0.98], [0.34, 1.42], [0.3, 1.5], [0.13, 1.18], [0.09, 1.6], [0.02, 1.62], [0, 1.2], [-0.14, 1.55], [-0.2, 1.52], [-0.12, 1.1], [-0.34, 1.24], [-0.36, 1.16], [-0.14, 0.86], [-0.11, 0.6]];
const HATTED: P2[] = (() => { const half: P2[] = [[0.05, 0.1], [0.05, 0], [0.19, 0], [0.18, 0.12], [0.33, 0.24], [0.41, 0.46], [0.36, 0.7], [0.23, 0.85], [0.6, 0.86], [0.62, 0.91], [0.27, 0.99], [0.22, 1.2], [0.1, 1.25]]; return [...half, ...half.map(([x, y]): P2 => [-x, y]).reverse()]; })();
const CAPPED: P2[] = [[-0.12, 0], [0.12, 0], [0.14, 0.42], [0.11, 0.72], [0.4, 0.74], [0.38, 0.92], [0.24, 1.08], [0, 1.15], [-0.24, 1.08], [-0.38, 0.92], [-0.4, 0.74], [-0.11, 0.72], [-0.14, 0.42]];
const CHILD: P2[] = [[-0.06, 0], [0.06, 0], [0.15, 0.16], [0.11, 0.34], [0.05, 0.46], [0.06, 0.56], [0, 0.57], [-0.05, 0.45], [-0.11, 0.34], [-0.15, 0.16]];

/**
 * Achille, a garlic, still guards a gate that nothing has passed for eleven years. The barrier has no spring and no motor:
 * its counterweight is a potted shrub, and it rises when the pot has been watered. When he forgets, the road closes by itself.
 * Whoever enters stands before the lime wall at a quarter to twelve, and leaves the outline of his shadow there.
 */
export const house: House = {
  name: 'Loge de l’arche', w: 9, deep: 5,
  draw(b) { stones(b); arrival(b); lodge(b); watch(b); barrier(b); shadows(b); water(b); ground(b); },
  folk: [{ who: 'garlic', at: [-0.74, 0.02, 0.52], face: -0.8, act: 'water', holds: 'watering' }],
};

function stones(b: Builder): void {
  const wall = new Masonry(b, GOLD, 0.13), niche = archway(0.98, 2.02), door = archway(1.75, 2.2), DOOR = 0.42;
  const free = (x: number, y: number, w: number, h: number): boolean => (Math.abs(x + 2.95) < 0.49 - w / 2 + 0.3 && y + h / 2 < 1.6) || (Math.abs(x - DOOR) < 0.7 && Math.abs(x - DOOR) + w / 2 < 1.0 && y + h / 2 < 1.7);
  // The pier: great rough stones, its left side cut straight for the arch.
  wall.face([0, 0, 0], 0, 9, (y) => [-4.5, pier(y)], { unit: [0.36, 0.34], deep: 0.62, lean: 0.012, skip: free });
  wall.face([-1.35, 0, 0], Math.PI / 2, 9, () => [0.25, 3.2], { unit: [0.42, 0.42], deep: 0.6, from: 3.0, lean: 0.055, out: 0.05 });
  // What one sees first, on the way in.
  wall.face([-4.5, 0, 0], -Math.PI / 2, 9, () => [-4.35, -0.3], { unit: [0.52, 0.44], deep: 0.6, out: 0.08, skip: (z, y) => Math.abs(z - PORCH[2]) < 1.12 && Math.hypot(z - PORCH[2], Math.max(0, y - 1.3)) < 1.2 });
  // The top goes up by steps, as the houses of the town do.
  ([[4.4, 0.3, 9.0, 3.5], [2.9, 0.5, 9.3, 3.2], [2.7, 0.2, 9.8, 3.4], [1.2, 0.5, 10.0, 3.0], [1.1, 0.2, 10.5, 3.2]] as const).forEach(([long, h, y, w]) => { const n = Math.max(2, Math.round(long / 0.8)); for (let k = 0; k < n; k++) wall.add(w, h, long / n - 0.02, [-3.05, y - 0.5, -2.32 + ((k + 0.5) / n - 0.5) * long], b.between(-0.01, 0.01), { round: 0.06 }); });
  // Where it steps back, a row of stones that hold nothing any more.
  for (const [x, w] of [[-4.1, 0.5], [-3.2, 0.42], [-2.42, 0.56]]) wall.add(w, 0.42, 0.8, [x, 5.62, 0.12], 0, { round: 0.1 });
  for (const [x, w] of [[-3.95, 1.05], [-2.98, 0.84], [-2.2, 0.66]]) wall.add(w, 0.26, 0.62, [x, 6.04, 0.12], b.between(-0.03, 0.03), { round: 0.08 });
  // The lodge, in the spur of the pier.
  wall.face([0, 0, 0], 0, 2.85, () => [-1.42, 1.72], { unit: [0.27, 0.27], deep: 0.5, out: 0.1, skip: free });
  wall.face([0, 0, -0.18], 0, 2.62, () => [1.6, 4.36], { unit: [0.3, 0.29], deep: 0.5, out: 0.06, skip: (x, y) => x < 4 && x > 1.95 && y > 0.3 && y < 2.3 });
  wall.face([4.3, 0, 0], Math.PI / 2, 2.62, () => [0.3, 4.2], { unit: [0.38, 0.36], out: 0.1 });
  // Corbels under the watch house.
  for (const z of [-0.55, -1.75]) { wall.add(0.75, 0.34, 0.34, [-1.32, 4.02, z], 0, { round: 0.08 }); wall.add(0.5, 0.3, 0.3, [-1.42, 3.72, z], 0, { round: 0.08 }); }
  const porch = prism(archway(2.2, 2.4), -0.66, 1).at(PORCH[0], 0.02, PORCH[2], -Math.PI / 2);
  const cave = box(2.35, 2.42, 2.9, 0.5).at(0.5, 0.02, -2.15);
  wall.draw(
    [box(2.91, 6.2, 4.3, 0.05).at(-2.91, -0.5, -2.3), box(2.58, 9.0, 4.2, 0.05).at(-3.07, -0.5, -2.3), box(5.8, 3.4, 4.2, 0.05).at(1.35, -0.5, -2.3)],
    [prism(niche, -0.85, 1.5, 0, 0.12, -0.3).at(-2.95, 0.1, 0), prism(door, -1.2, 1.5, 0, 0.1, -0.3).at(DOOR, 0.02, 0), cave, porch, prism(round(0.27), -5, 0).at(0.1, 1.62, -3)],
    { cell: 0.088, error: 0.0105, zones: [{ in: porch.grow(0.03), look: (_, y) => ({ color: y < 0.62 ? 0xa84a36 : 0xe9cfa0, kind: 'plaster', wear: y < 0.62 ? 0.2 : 0.14 }) }, { in: fuse(0, cave.grow(0.03), prism(niche, -0.9, -0.3).at(-2.95, 0.1, 0).grow(0.02)), look: (_, y) => (y < 0.09 ? { color: 0x8c6243, kind: 'stone', wear: 0.2 } : y < 0.8 ? { color: 0x8a4d36, kind: 'plaster', wear: 0.3 } : { color: 0xb98d62, kind: 'plaster', wear: 0.35 }) }] },
  );
  b.at([DOOR, 0, 0.06], 0, () => voussoirs(b, 1.75, 1.32, { tall: 0.36, deep: 0.42, out: 0.07, count: 9, look: { color: 0xdcb078, kind: 'stone' }, key: { color: 0xb9603f, kind: 'terracotta' }, jambs: 0 }));
  b.at([-2.95, 0.1, 0.02], 0, () => voussoirs(b, 0.98, 1.53, { tall: 0.24, deep: 0.3, out: 0.06, count: 7, look: { color: 0xc99a62, kind: 'stone' } }));
}

/** The hollow of the pier, open on the road. */
const PORCH: P3 = [-4.5, 0, -1.85];
/** The bench of those who wait for the gate. Somebody left a suitcase; what was packed in it has come up. */
function arrival(b: Builder): void {
  b.at([PORCH[0] - 0.06, 0.02, PORCH[2]], -Math.PI / 2, () => voussoirs(b, 2.2, 1.3, { tall: 0.34, deep: 0.34, out: 0.08, count: 11, look: { color: 0xd8b07a, kind: 'stone' }, key: { color: 0xb9503a, kind: 'terracotta' } }));
  b.at([-4.28, 0, PORCH[2]], -Math.PI / 2, () => {
    for (const [x, w] of [[-0.62, 0.34], [0.66, 0.38]]) b.at([x, -0.08, 0.2], 0, () => stone(b, w, 0.42, 0.34, { ...GOLD, color: 0xb98d62 }));
    b.at([0, 0.33, 0.2], 0, () => stone(b, 1.85, 0.14, 0.46, { ...GOLD, color: 0xd0ab7c }, { round: 0.05 }));
    b.at([0.3, 0.47, 0.18], 0.12, () => {
      const hide: Look = { color: 0x8a4a34, kind: 'plain', wear: 0.35, bevel: 0.03, soft: true };
      b.box(0.68, 0.24, 0.3, hide); b.at([0, 0.24, -0.15], 0, () => b.at([0, 0.1, 0.02], 0, () => b.box(0.68, 0.1, 0.3, hide), -0.42));
      for (const x of [-0.2, 0.2]) b.at([x, 0, 0], 0, () => b.box(0.05, 0.248, 0.318, { color: 0x5a3322, kind: 'plain', bevel: 0.01, ghost: true }));
      b.tube(curve([[-0.09, 0.15, 0.155], [-0.08, 0.1, 0.2], [0.08, 0.1, 0.2], [0.09, 0.15, 0.155]], 10), 0.014, 6, { color: 0x5a3322, kind: 'plain', ghost: true });
      foliage(b, [{ at: [-0.12, 0.46, 0.08], r: 0.22 }, { at: [0.14, 0.62, 0.06], r: 0.27 }, { at: [0.3, 0.3, 0.14], r: 0.13 }], { leaf: 0.13, thick: 1.3, flower: 0.3, tints: [0xf0b45a, 0xf7e0a0] });
    });
    b.at([-0.55, 0.47, 0.18], 0, () => cup(b, 0.05));
    b.at([-0.45, 2.16, 0.12], 0, () => lantern(b, 0.2, 1.05, 1.2, 6));
  });
  climber(b, [[-4.7, 0, -3.6], [-4.72, 1.5, -3.4], [-4.7, 3.0, -3.7], [-4.7, 4.6, -3.2], [-4.7, 6.2, -3.5]], { r: 0.34, hang: 0.5, flower: 0.2 });
}

function lodge(b: Builder): void {
  // The roof: slabs from the same quarry, sagging, higher against the pier.
  b.at([1.5, 3.62, -1.55], 0, () => slates(b, 6.0, 2.3, 0.86, { color: 0xa98a62, kind: 'stone', wear: 0.2 }), 0, -0.035);
  b.at([1.5, 3.62, -1.6], Math.PI, () => slates(b, 6.0, 2.2, 0.8, { color: 0x9a7c58, kind: 'stone', wear: 0.2 }, { rafters: 0, moss: 0.5 }), 0, 0.035);
  for (let k = 0; k < 9; k++) b.at([-1.2 + k * 0.68, 3.58 - k * 0.024, -1.58], b.between(-0.06, 0.06), () => stone(b, 0.64, 0.2, 0.44, { ...GOLD, color: 0xc0935e }, { round: 0.08 }));
  b.at([4.28, 2.5, -1.55], Math.PI / 2, () => { for (let k = 0; k < 13; k++) { const x = (k - 6) * 0.29, h = 1.02 - Math.abs(x) * 0.38; if (k !== 9) b.at([x, 0, b.between(0, 0.02)], b.between(-0.02, 0.02), () => b.slab(rectangle(0.27, h, 0.01, 0, h / 2), 0.04, { ...PLANK, color: b.pick([0x7a5a40, 0x6f4a30, 0x8a6a4c]), bevel: 0.01, soft: true, ghost: true })); } });
  b.at([1.5, 2.72, 0.42], 0, () => log(b, [-2.75, 0.1, 0], [2.85, -0.1, 0], 0.13, 0.11, PLANK));
  for (const x of [1.62, 4.12]) log(b, [x, 0, 0.5], [x + 0.03, 2.72, 0.42], 0.12, 0.1, PLANK);
  log(b, [1.64, 2.0, 0.46], [2.3, 2.66, 0.44], 0.06, 0.055, PLANK); log(b, [4.12, 2.0, 0.46], [3.5, 2.62, 0.44], 0.06, 0.055, PLANK);
  b.at([3.2, 3.3, -2.0], 0, () => { b.tube(curve([[0, -0.4, 0], [0.02, 0.7, 0], [0.1, 1.15, 0.02], [0.08, 1.5, 0.02]], 10), 0.1, 12, { color: 0x4f5f63, kind: 'metal', wear: 0.4 }); for (const a of [0, 2.1, 4.2]) b.tube([[0.08 + 0.09 * Math.cos(a), 1.42, 0.09 * Math.sin(a)], [0.08 + 0.13 * Math.cos(a), 1.6, 0.13 * Math.sin(a)]], 0.01, 4, { color: 0x5a4a42, kind: 'metal', ghost: true, fine: true }); b.at([0.08, 1.56, 0.02], 0, () => b.lathe([[0.2, 0], [0.19, 0.03], [0.04, 0.16], [0, 0.17]], 12, { color: 0x6e5a4c, kind: 'metal', wear: 0.4, ghost: true }), 0, 0.12); });

  // Inside: a bed that has not been moved for thirty years, a board of keys that open nothing.
  b.at([0.42, 0.05, 0], 0, () => {
    b.at([0.62, 0, -2.6], 0, () => {
      for (const x of [-0.42, 0.42]) { log(b, [x, 0, 0.75], [x, 0.72, 0.75], 0.045); log(b, [x, 0, -0.72], [x, 0.9, -0.72], 0.045); }
      b.at([0, 0.42, 0], 0, () => b.box(0.88, 0.16, 1.5, { color: HUE.linen, kind: 'cloth', bevel: 0.05, soft: true, ghost: true }));
      throwOver(b, (u, v) => { const x = (u - 0.5) * 1.12, side = Math.max(0, Math.abs(x) - 0.44); return [Math.sign(x) * Math.min(0.47, Math.abs(x)), 0.6 - side * 2.6 + 0.012 * Math.sin(u * 20 + v * 5), 0.78 - v * 1.05]; }, 0x4f6b5a, 0xd9a441);
      b.at([0, 0.6, -0.55], 0, () => b.box(0.6, 0.12, 0.3, { color: HUE.ivory, kind: 'cloth', bevel: 0.05, soft: true, ghost: true }));
    });
    b.at([-0.05, 1.0, -3.52], 0, () => { b.slab(rectangle(0.8, 0.62, 0.03), 0.03, { color: 0x5a3826, kind: 'wood', bevel: 0.01, ghost: true, front: true }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (i !== 2 || j !== 1) b.at([-0.28 + i * 0.19, 0.2 - j * 0.19, 0.045], 0, () => { b.tube([[0, 0, 0], [0.005, -0.1, 0]], 0.011, 5, { color: HUE.brass, kind: 'metal', ghost: true, fine: true }); b.lathe([[0.03, -0.008], [0.036, 0], [0.03, 0.008]], 8, { color: HUE.brass, kind: 'metal', ghost: true, fine: true }); }); });
    b.at([-0.72, 0, -1.72], Math.PI / 2, () => { table(b, 0.95, 0.5, 0.6); b.at([0.2, 0.6, 0.02], 0.2, () => { b.box(0.3, 0.05, 0.4, { color: 0x7a3a2a, kind: 'plain', bevel: 0.012, soft: true, ghost: true }); b.at([0, 0.05, 0], 0, () => b.box(0.27, 0.012, 0.37, { color: HUE.linen, kind: 'plain', ghost: true })); }); b.at([-0.2, 0.6, 0.05], 0, () => cup(b)); b.at([-0.3, 0.6, -0.12], 0, () => lantern(b, -0.42, 0.8, 0.8, 4)); });
    b.at([-0.2, 0, -1.55], 0, () => stool(b, 0.34));
    b.lamp([0, 1.9, -1.6], 5, 1.2);
  });
  b.at([0.1, 1.33, -3.7], 0, () => sash(b, 0.56, 0.56, { round: 1, lit: 0.7 }));
  // His door, in two halves: the lower one shut on the street, the upper one always open.
  b.at([-0.42, 0.05, -0.3], 0.18, () => b.at([0.42, 0, 0], 0, () => boards(b, 0.84, 0.86, { color: 0x5d7f5c, kind: 'wood', wear: 0.35 }, { bars: false })));
  b.at([1.27, 0.05, -0.3], 0.95, () => b.at([-0.0, 0, 0], 0, () => boards(b, 0.7, 0.86, { color: 0x5d7f5c, kind: 'wood', wear: 0.35 }, { bars: true })));
  // The niche: where one stands at night. The seat was worn by one body only.
  b.at([-2.95, 0.12, -0.5], 0, () => {
    b.at([0, 0.36, -0.06], 0, () => { b.box(0.9, 0.09, 0.4, { ...PLANK, bevel: 0.02, soft: true }); });
    b.at([0.2, 1.62, -0.24], 0, () => { b.tube([[0, 0, 0], [0, 0.02, 0.13], [0, 0.07, 0.15]], 0.014, 6, { color: HUE.iron, kind: 'metal', ghost: true }); throwOver(b, (u, v) => { const a = (u - 0.5) * 2.4, r = 0.07 + 0.17 * v ** 0.7; return [Math.sin(a) * r, 0.05 - v * 1.0, 0.06 + Math.cos(a) * r * 0.55 + 0.02 * Math.sin(u * 22) * v]; }, 0x4f6b3a); });
    log(b, [-0.36, -0.05, 0.18], [-0.3, 1.45, -0.18], 0.022, 0.02);
  });
  b.at([-2.35, 2.35, 0.12], 0, () => { timber(b, [0, 0.08, -0.1], [0, 0.1, 0.42], 0.06, 0.07, { color: HUE.iron, kind: 'metal' }); b.at([0, 0.06, 0.36], 0, () => lantern(b, 0.12, 1.15, 1, 7)); });
  b.at([-2.95, 0, 0.35], 0, () => stone(b, 1.35, 0.17, 0.62, { ...GOLD, color: 0xb98c5e }, { round: 0.05 }));
  b.at([-3.35, 5.5, 0.12], Math.PI / 2 - 1.57, () => banner(b, 0.78, 1.9));
}

/** The watch house, hung on the side of the pier: one sees both ends of the street from there, and the sea if there were one. */
function watch(b: Builder): void {
  b.at([-0.68, 4.42, -1.05], 0.06, () => {
    const w = 1.7, d = 1.85, h = 1.7;
    deck(b, w + 0.3, d + 0.34, PLANK);
    for (const [x, z] of [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]] as const) log(b, [x, -0.25, z], [x, h, z], 0.075, 0.07, PLANK);
    const pane = (yaw: number, at: P3, wide: number, open: number) => b.at(at, yaw, () => {
      boards(b, wide, 0.72, { color: 0x8a5f3f, kind: 'wood', wear: 0.35 }, { bars: false, each: 0.15 });
      b.at([0, 1.36, 0], 0, () => boards(b, wide, 0.22, { color: 0x7d5236, kind: 'wood', wear: 0.35 }, { bars: false, each: 0.15 }));
      b.at([0, 0.72, 0.03], 0, () => b.box(wide + 0.06, 0.06, 0.14, { ...PLANK, bevel: 0.015, soft: true, ghost: true }));
      // The shutter is lifted on a stick.
      if (open) b.at([0, 1.38, 0.06], 0, () => { b.at([0, -0.6, 0], 0, () => boards(b, wide * 0.92, 0.6, { color: HUE.door, kind: 'wood', wear: 0.4 }, { bars: false })); }, -open);
      if (open) b.tube([[wide * 0.3, 0.76, 0.08], [wide * 0.32, 1.0, 0.45]], 0.013, 5, { ...PLANK, ghost: true });
    });
    pane(0, [0, 0, d / 2 - 0.03], w - 0.1, 1.0); pane(Math.PI / 2, [w / 2 - 0.03, 0, 0], d - 0.1, 0); pane(Math.PI, [0, 0, -d / 2 + 0.03], w - 0.1, 0);
    b.at([0, 0.02, 0], 0, () => b.box(w - 0.1, 0.02, d - 0.1, { color: 0x3a261b, kind: 'wood', ghost: true }));
    b.at([0, h, 0], 0, () => cap(b, w * 0.5 + 0.34, d * 0.5 + 0.34, 1.15));
    // Two struts to the pier, and the speaking horn through the front.
    log(b, [w / 2, -0.1, d / 2 - 0.1], [-0.55, -1.25, d / 2 - 0.15], 0.07, 0.065, PLANK); log(b, [w / 2, -0.1, -d / 2 + 0.1], [-0.55, -1.25, -d / 2 + 0.15], 0.07, 0.065, PLANK);
    b.at([0.36, 0.98, d / 2 - 0.25], 0.5, () => b.lathe([[0.035, -0.3], [0.045, 0.1], [0.075, 0.36], [0.14, 0.55], [0.24, 0.66], [0.25, 0.67], [0.23, 0.665], [0.13, 0.53], [0.06, 0.3], [0, 0.2]], 18, { color: HUE.brass, kind: 'metal', wear: 0.2, ghost: true }), Math.PI / 2 - 0.12);
    b.at([-0.42, 0.78, d / 2 + 0.05], 0, () => pot(b, 0.1, 0.17, HUE.tile, 'herb'));
    b.at([w / 2 + 0.05, 1.42, d / 2 + 0.1], 0, () => lantern(b, 0.12, 0.8, 0.7, 5));
  });
  // Up from the roof by a ladder that he pulls after him.
  const foot: P3 = [0.62, 3.1, 0.12], top: P3 = [-0.2, 4.55, -0.12];
  for (const s of [-0.19, 0.19]) log(b, [foot[0], foot[1], foot[2] + s], [top[0] - 0.12, top[1] + 0.22, top[2] + s], 0.035, 0.03);
  for (let k = 0; k < 6; k++) { const t = 0.08 + k * 0.17, p: P3 = [lerp(foot[0], top[0], t), lerp(foot[1], top[1], t), lerp(foot[2], top[2], t)]; b.tube([[p[0], p[1], p[2] - 0.2], [p[0], p[1], p[2] + 0.2]], 0.02, 6, { color: 0x9a6d42, kind: 'wood', ghost: true }); }
}
/** A hat of split wood, four sides that meet too high, its edge curling up. */
function cap(b: Builder, a: number, d: number, tall: number): void {
  const rows = 6, tip: P3 = [0.12, tall, -0.08];
  for (let side = 0; side < 4; side++) {
    const [w, e] = side % 2 ? [d, a] : [a, d];
    for (let row = 0; row < rows; row++) {
      const t0 = row / rows, wide = w * (1 - t0) * 2 + 0.05, n = Math.max(1, Math.round(wide / 0.2));
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n, long = b.between(1.25, 1.55) / rows, own = b.between(0, 0.02), color = b.pick([0x8a6a4c, 0x7a5a40, 0x967658, 0x6d5140]);
        const at = (u: number, t: number): P3 => { const flat = (1 - t) ** 1.25, x = (u * 2 - 1) * w * flat, z = e * flat, y = t * tall, p: P3 = side === 0 ? [x, y, z] : side === 1 ? [z, y, -x] : side === 2 ? [-x, y, -z] : [-z, y, x]; return [p[0] + tip[0] * t, p[1], p[2] + tip[2] * t]; };
        b.sheet((u, v) => { const p = at(lerp(u0 + 0.01, u1 - 0.01, u), Math.min(1, t0 + (1 - v) * long)), out = 0.03 * v + own; return [p[0], p[1] + out, p[2]]; }, 1, 2, 0.022, { color, kind: 'wood', wear: 0.4, ghost: k + row > 0 });
      }
    }
  }
  b.at([tip[0], tall - 0.06, tip[2]], 0, () => { b.lathe([[0.09, -0.05], [0.07, 0.03], [0.03, 0.08], [0.025, 0.42], [0.05, 0.46], [0.02, 0.52], [0, 0.56]], 9, { color: HUE.iron, kind: 'metal', wear: 0.2, ghost: true }); });
}

/** Yellow where the hand takes it; the rest is bleached red and lime. */
function barrier(b: Builder): void {
  const at: P3 = [-1.38, 1.62, 1.6], up = 1.02, long = 6.1, back = 1.35, pole = (t: number): P3 => [at[0] + 0.02 * Math.sin(t), at[1] + Math.sin(up) * t - 0.012 * Math.max(0, t) ** 2, at[2] + Math.cos(up) * t];
  // What carries it: a forked trunk in a heap of stones.
  log(b, [at[0] - 0.34, -0.3, at[2] + 0.02], [at[0] - 0.24, at[1] + 0.3, at[2]], 0.135, 0.11, PLANK); log(b, [at[0] - 0.33, 0.62, at[2] + 0.05], [at[0] - 0.2, 1.1, at[2] + 0.5], 0.06, 0.05, PLANK);
  for (const [x, z, k] of [[-0.62, 0.1, 0.44], [-0.24, 0.32, 0.36], [-0.3, -0.26, 0.34]]) b.at([at[0] + x, 0, at[2] + z], x * 9, () => stone(b, k, k * 0.6, k * 0.9, { ...GOLD, color: 0xb98c62 }, { round: 0.08 }));
  b.tube([[at[0] - 0.46, at[1], at[2]], [at[0] + 0.13, at[1], at[2]]], 0.045, 10, { color: HUE.iron, kind: 'metal', wear: 0.2 });
  const bands = 13;
  for (let k = 0; k < bands; k++) { const t0 = lerp(-back, long, k / bands), t1 = lerp(-back, long, (k + 1) / bands), r = (t: number) => 0.085 - 0.045 * ((t + back) / (long + back)); b.tube([pole(t0), pole((t0 + t1) / 2), pole(t1)], (q) => r(lerp(t0, t1, q)), 9, { color: k % 2 ? 0xe2cfa6 : 0xa8452f, kind: 'wood', wear: 0.3 }, k === 0 || k === bands - 1); }
  b.at(pole(long), 0, () => b.lathe([[0, -0.08], [0.07, -0.04], [0.08, 0.02], [0.04, 0.07], [0, 0.08]], 10, { color: HUE.iron, kind: 'metal', ghost: true }));
  // The pot at the short end, and everything that has grown in it since it became the machine.
  const hook = pole(-back + 0.1), ring: P3 = [hook[0], hook[1] - 0.02, hook[2]], tub: P3 = [hook[0], 0.09, hook[2] - 0.02], R = 0.37, tall = 0.5;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.283 + 0.5; chain(b, ring, [tub[0] + Math.sin(a) * R * 1.02, tub[1] + tall * 0.9, tub[2] + Math.cos(a) * R * 1.02], 0.04); }
  b.at(tub, 0.3, () => {
    b.lathe([[0.2, 0], [0.24, 0.02], [R * 0.98, tall * 0.55], [R * 1.0, tall * 0.78], [R * 1.13, tall * 0.8], [R * 1.15, tall * 0.97], [R * 0.96, tall], [R * 0.9, tall * 0.85], [0, tall * 0.83]], 22, { color: 0xa9563a, kind: 'terracotta', wear: 0.2 });
    // Wet from this morning.
    b.at([0, tall * 0.85, 0], 0, () => b.slabRound(R * 0.9, { color: 0x3a2418, kind: 'sand', ghost: true, front: true }));
    foliage(b, [{ at: [0, tall + 0.26, 0.02], r: 0.36 }, { at: [0.26, tall + 0.1, 0.16], r: 0.24 }, { at: [-0.27, tall + 0.14, 0.12], r: 0.24 }, { at: [0.05, tall + 0.5, -0.08], r: 0.2 }], { leaf: 0.15, thick: 1.4, flower: 0.16, tints: [0xe9b23c, 0xf0c95a, 0xd98a2b] });
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.2; for (let d = 0; d < 0.42; d += 0.09) b.blade([Math.sin(a) * R * 1.12, tall * 0.95 - d, Math.cos(a) * R * 1.12], a + (k % 2 ? 0.6 : -0.6), -0.7, 0.12, 0.08, 0.7, HUE.leaf, HUE.young, 2); }
  });
  b.at([tub[0] + 0.05, 0.012, tub[2]], 0.4, () => b.slabRound(0.46, { color: 0x5d4436, kind: 'sand', ghost: true }));
  // The handle to pull it down on the days when nobody watered.
  b.at(pole(-0.62), 0, () => { b.tube([[-0.02, 0, 0], [0.24, 0, 0.02]], 0.022, 7, { color: HUE.hand, kind: 'metal', ghost: true }); b.at([0.26, 0, 0.02], 0, () => b.lathe([[0, -0.05], [0.045, -0.02], [0.045, 0.02], [0, 0.05]], 10, { color: HUE.hand, kind: 'metal', ghost: true })); });
}

/** The lime wall, and the shadows that were drawn on it. */
function shadows(b: Builder): void {
  const X = 2.95, Z = -0.12, W = 2.0, H = 2.05;
  b.at([X, 0.3, Z], 0, () => {
    b.clay(box(W + 0.12, H + 0.1, 0.5, 0.05).at(0, 0, -0.17).uneven(0.012, 0.5, 4, 2), (x, y) => ({ ...LIME, color: y < 0.16 ? 0xd2bd98 : Math.abs(x) < W / 2 ? LIME.color : 0xd8c6a4 }), { cell: 0.07, error: 0.005, care: 0.6 });
    const trace = (ring: P2[], x: number, size: number, tone: number, z: number) => b.at([x, 0.03, z], 0, () => {
      const own = curve([...ring, ring[0]].map(([u, v]) => [u * size, v * size * 1.12, 0] as P3), ring.length * 3).slice(0, -1).map(([u, v]) => [u, v] as P2);
      b.slab(own, 0.004, { color: tone, kind: 'plain', wear: 0.3, bevel: 0, front: true, ghost: true });
    });
    // The oldest have almost gone. The last one has a hat.
    trace(LEEK, -0.66, 1.08, 0xcdb58d, 0.084); trace(CAPPED, 0.48, 1.18, 0xbf9f76, 0.088); trace(CHILD, 0.72, 1.3, 0xb08d66, 0.092); trace(HATTED, -0.2, 1.06, 0x9c7654, 0.096);
    // The rule: brass nails every hand, and the pointer of the day.
    b.at([W / 2 - 0.02, 0.02, 0.09], 0, () => { b.slab(rectangle(0.1, 1.94, 0.01, 0, 0.97), 0.025, { color: 0x6b4229, kind: 'wood', bevel: 0.008, ghost: true, front: true }); for (let k = 1; k < 19; k++) b.at([k % 5 ? 0.02 : 0, k * 0.1, 0.027], 0, () => b.slab(rectangle(k % 5 ? 0.04 : 0.085, 0.014), 0.008, { color: HUE.brass, kind: 'metal', ghost: true, front: true, fine: true, bevel: 0 })); b.at([0, 1.42, 0.03], 0, () => { b.slab([[-0.2, 0], [-0.04, -0.05], [0.07, -0.05], [0.07, 0.05], [-0.04, 0.05]], 0.025, { color: HUE.hand, kind: 'metal', bevel: 0.006, ghost: true, front: true }); }); });
  });
  // One stands here, back to the sun: the stone keeps the feet of eleven years of visitors.
  b.at([2.95, 0, 1.15], 0.04, () => { stone(b, 1.05, 0.12, 0.72, { ...GOLD, color: 0xc9a375 }, { round: 0.04 }); for (const s of [-1, 1]) b.at([s * 0.16, 0.112, 0], 0, () => { b.slab([[-0.06, -0.14], [0.06, -0.14], [0.075, 0.05], [0.04, 0.16], [-0.04, 0.16], [-0.075, 0.05]], 0.012, { color: 0x8a6647, kind: 'stone', bevel: 0.004, front: true, ghost: true }); for (let k = -2; k <= 2; k++) b.tube([[k * 0.02, 0.14, 0.008], [k * 0.05, 0.24 - Math.abs(k) * 0.02, 0.008]], 0.011, 4, { color: 0x8a6647, kind: 'stone', ghost: true, fine: true }); }, -Math.PI / 2, 0); });
  // Charcoal in a tin, a cloth, the brush for the lime.
  b.at([1.84, 1.05, 0.1], 0, () => { shelf(b, 0.42, 0.2); b.at([-0.08, 0, 0.1], 0, () => { cup(b, 0.055, 0x7a6a5c); for (let k = 0; k < 4; k++) b.tube([[0, 0.02, 0], [0.03 * Math.sin(k * 2), 0.17, 0.03 * Math.cos(k * 2)]], 0.011, 5, { color: 0x2b211c, kind: 'plain', ghost: true, fine: true }); }); });
}

function water(b: Builder): void {
  // From the channel of the aqueduct, down the edge of the pier, to the tap where he fills his can.
  main(b, [[-1.95, 9.05, 0.3], [-1.95, 6.55, 0.3], [-1.76, 6.2, 0.52], [-1.76, 3.12, 0.36], [-4.12, 3.02, 0.36], [-4.12, 0.95, 0.36]], 0.125, { every: 1.7 });
  b.tube(bent([[-4.12, 0.98, 0.36], [-4.12, 0.74, 0.36], [-4.12, 0.74, 0.62], [-4.12, 0.62, 0.62]], 0.08), 0.05, 10, { color: HUE.brass, kind: 'metal', wear: 0.15, ghost: true });
  b.at([-4.12, 0.82, 0.42], 0, () => valve(b, 0.17, 0.2, 4));
  for (const [x, y] of [[-1.76, 4.6], [-1.95, 7.6], [-4.12, 1.7]]) timber(b, [x - 0.24, y, 0.2], [x + 0.24, y, 0.2], 0.09, 0.07, { color: HUE.iron, kind: 'metal' });
  for (const x of [-3.5, -2.3]) timber(b, [x, 2.88, 0.02], [x, 2.88, 0.5], 0.08, 0.09, { color: HUE.dark, kind: 'wood' });
  b.at([-4.12, 0, 0.68], 0.7, () => bucket(b, 0.17, 0.3, 0x9b938a, HUE.water));
}

function ground(b: Builder): void {
  // A brazier, for a stool and the one who used to come and sit there.
  b.at([1.72, 0, 1.02], 0, () => {
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.3; b.tube([[Math.sin(a) * 0.16, 0.34, Math.cos(a) * 0.16], [Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25]], 0.018, 6, { color: HUE.iron, kind: 'metal', ghost: true }); }
    b.lathe([[0.1, 0.27], [0.22, 0.32], [0.27, 0.5], [0.28, 0.52], [0.25, 0.51], [0.2, 0.4], [0, 0.38]], 16, { color: 0x4d3a33, kind: 'metal', wear: 0.4 });
    for (let k = 0; k < 9; k++) b.at([Math.sin(k * 2.4) * 0.05 * Math.sqrt(k), 0.41, Math.cos(k * 2.4) * 0.05 * Math.sqrt(k)], k, () => b.box(0.08, 0.06, 0.07, { color: k % 3 ? 0x3a2a24 : HUE.fire, kind: k % 3 ? 'plain' : 'lamp', glow: k % 3 ? 0 : 0.9, bevel: 0.015, ghost: true, fine: true }));
    b.tube([[-0.29, 0.53, 0], [0.29, 0.53, 0]], 0.012, 5, { color: HUE.iron, kind: 'metal', ghost: true }); b.tube([[-0.27, 0.53, 0.1], [0.27, 0.53, 0.1]], 0.012, 5, { color: HUE.iron, kind: 'metal', ghost: true });
    b.at([0.03, 0.545, 0.05], 0.6, () => kettle(b, 0.115));
    b.lamp([0, 0.7, 0], 4, 0.8);
  });
  b.at([1.3, 0, 1.42], 0.4, () => stool(b, 0.36)); b.at([2.12, 0, 0.72], 1.2, () => stool(b, 0.36, 0.16, 0x8a5f3f)); b.at([2.12, 0.36, 0.72], 0, () => cup(b, 0.045, 0x7fa0a0));
  // Green where the pipe weeps, and between the stones.
  climber(b, [[-2.1, 9.0, 0.1], [-2.3, 7.9, 0.16], [-2.7, 6.9, 0.18]], { r: 0.36, hang: 1.6, flower: 0 });
  climber(b, [[-4.35, 8.6, 0.12], [-4.0, 7.6, 0.18]], { r: 0.3, hang: 1.1, flower: 0 });
  climber(b, [[-4.35, 0.0, 0.35], [-4.4, 1.2, 0.2], [-4.32, 2.5, 0.2], [-3.7, 3.25, 0.25], [-2.6, 3.3, 0.3]], { r: 0.2, hang: 0.4, flower: 0 });
  for (const [x, y, z] of [[3.6, 3.05, -0.4], [2.2, 3.35, -1.0], [0.9, 3.75, -1.7]] as const) foliage(b, [{ at: [x, y, z], r: 0.16 }], { leaf: 0.11, thick: 1.2, low: 0x6d7a35, high: 0xa8a03c });
  b.at([-3.72, 0, 0.62], 0.4, () => pot(b, 0.17, 0.28, HUE.tile, 'herb')); b.at([-2.02, 0, 0.5], 0.4, () => pot(b, 0.24, 0.4, 0x9c5a3a, 'agave'));
  for (const [x, z, r, n] of [[-4.2, 0.3, 0.35, 5], [-1.5, 0.28, 0.3, 4], [4.45, 0.3, 0.4, 5]] as const) b.at([x, 0, z], x, () => rubble(b, r, n, 0.17, { color: 0xb98d62, kind: 'stone' }));
  for (const [x, z] of [[-4.5, 0.4], [-2.35, 0.3], [-0.95, 0.24], [1.62, 0.7], [3.4, 0.2], [4.55, 0.55], [2.35, 1.5]] as const) for (let k = 0; k < 11; k++) b.blade([x + b.between(-0.1, 0.1), 0, z + b.between(-0.06, 0.06)], b.random() * 6.3, b.between(0.8, 1.4), b.between(0.14, 0.32), 0.03, 0.6, 0x7d7a3a, 0xc2ab5a, 3);
  b.at([4.25, 0, 0.85], 0, () => pot(b, 0.24, 0.4, HUE.tile, 'agave'));
}
