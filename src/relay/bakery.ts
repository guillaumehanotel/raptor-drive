import * as THREE from 'three';
import { tinted, voussoirs } from '../architecture/clay/masonry';
import { archway, box, capsule, carve, cylinder, ellipsoid, fuse, less, meet, noise, prism, rect, round, rule, wider, type Shape } from '../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P3 } from '../architecture/mesh';
import { awning, baguette, basket, door, HUE, jug, lantern, pot, roundLoaf, sack, shelf, sill, timber, towel } from '../quarter/fittings';
import { cup, lerp, TAU } from '../quarter/parts-a';
import { iron, LIME, oak, paint, panes } from './station';

/**
 * Fernand's bakery: a vault with the earth of the hill thrown over it, where the heat stays. Its front at z = 0, the door on the right.
 * He fell asleep across his own counter, one hand out, on a Monday.
 */
export const VAULT = { w: 11, h: 4.5, deep: 7.4 } as const;
export const COUNTER = { x: -1.15, y: 0.98, w: 5.0, h: 1.95 } as const, DOOR = { x: 3.45, w: 1.25, h: 2.4 } as const;
const arch = archway(VAULT.w, VAULT.h + 0.6, 0, -0.6, VAULT.h), counter = archway(COUNTER.w, COUNTER.h, 0, 0, 0.62);
const EARTH = new THREE.Color(0xc99a63), DARK = new THREE.Color(0xa8774c);

export function bakery(b: Builder): void {
  const wall = prism(arch, -0.75, 0, 0.09), rib = prism(less(arch, wider(arch, -0.55)), -0.6, 0.16, 0.07);
  // The hill: it comes down on both sides as sand does, higher on the side of the wind.
  const hill: Shape = fuse(0.9, ellipsoid(6.9, 4.75, 5.4).at(0.2, 0, -5.0), ellipsoid(4.6, 2.7, 4.6).at(-4.9, -0.35, -4.6), ellipsoid(4.9, 2.4, 4.4).at(5.4, -0.4, -4.9), ellipsoid(6.6, 2.1, 3.6).at(0.6, -0.2, -9.6)).uneven(0.09, 1.6, 6, 2);
  const front = rule((_x, _y, z) => z + 0.42, [-20, -5, -20, 20, 9, -0.42], 1), inside = prism(archway(VAULT.w - 1.5, VAULT.h - 0.55, 0, 0, VAULT.h - 0.6), -6.6, -0.62, 0.1);
  b.clay(carve(0.05, fuse(0.1, wall, meet(0.05, hill, front)), prism(counter, -2, 1, 0, 0.05, -0.4).at(COUNTER.x, COUNTER.y, 0), prism(archway(DOOR.w + 0.02, DOOR.h), -2, 1).at(DOOR.x, 0.03, 0), inside, ellipsoid(0.5, 0.55, 0.9).at(-2.3, 4.55, -4.2)), (x, y, z) => {
    const u = noise(x * 0.9, y * 0.9, z * 0.9);
    return z < -0.7 ? { color: EARTH.clone().lerp(DARK, 0.5 + 0.5 * u).getHex(), kind: 'sand', wear: 0 } : { color: LIME, kind: 'plaster', wear: 0.25 + 0.1 * u };
  }, { cell: 0.095, error: 0.01, floor: -0.1, zones: [
    { in: inside.grow(0.04), look: (_x, y) => ({ color: new THREE.Color(0xb98d62).lerp(new THREE.Color(0x4b3022), Math.min(1, Math.max(0, (y - 1.6) / 2.2))).getHex(), wear: 0.3 }) },
    { in: rule((x, y, z) => Math.max(y - 0.62 - 0.05 * noise(x * 3, 0, 1), -0.6 - z), [-9, -1, -1, 9, 1, 1], 1.2), look: { color: 0xa5532f, kind: 'plaster', wear: 0.3 } },
    { in: fuse(0.05, ellipsoid(0.5, 0.34, 0.4).at(-4.1, 1.75, 0), ellipsoid(0.32, 0.26, 0.4).at(-3.8, 1.5, 0), ellipsoid(0.42, 0.3, 0.4).at(1.9, 3.35, 0.05)).uneven(0.1, 0.18, 4, 2), look: { color: 0xb4553c, kind: 'brick' } },
  ] });
  b.clay(rib.uneven(0.02, 0.6, 3, 2), { color: 0xdcc8a4, kind: 'plaster', wear: 0.3 }, { cell: 0.07, error: 0.007, floor: -0.1 });
  // Stones of the arch, seen where the coat is gone.
  b.at([COUNTER.x, COUNTER.y, 0], 0, () => voussoirs(b, COUNTER.w, COUNTER.h - 0.62, { rise: 0.62, tall: 0.27, deep: 0.25, out: 0.05, count: 19, look: { color: 0xc89a66, kind: 'stone' } }));
  // The counter, worn in its middle by hands and coins; a step under it for children.
  b.at([COUNTER.x, COUNTER.y, 0], 0, () => b.clay(carve(0.06, box(COUNTER.w - 0.04, 0.13, 1.0, 0.05).at(0, -0.02, 0.02), ellipsoid(0.5, 0.05, 0.3).at(0.35, 0.115, 0.32)).uneven(0.01, 0.3, 3), (x, y, z) => ({ color: Math.hypot(x - 0.35, z - 0.32) < 0.4 && y > 0.05 ? 0xd39b6c : 0xa86a40, kind: 'wood', wear: 0.12 }), { cell: 0.05, error: 0.005 }));
  b.at([COUNTER.x, 0, 0.32], 0, () => b.clay(box(3.4, 0.36, 0.5, 0.07).at(0, -0.08, 0).uneven(0.016, 0.4, 5, 2), { color: 0xc9a67a, kind: 'stone', wear: 0.2 }, { cell: 0.07 }));
  // Half of the opening has its panes, the other half slides over it: open on the day it happened.
  panes(b, COUNTER.x - 1.62, COUNTER.y + 0.1, 1.55, 1.36, 3, 3, [2, 6], -0.42, 0.4); panes(b, COUNTER.x + 1.8, COUNTER.y + 0.1, 1.2, 1.36, 2, 3, [5], -0.42, 0.4);
  b.at([DOOR.x, 0.03, -0.32], 0, () => { door(b, DOOR.w - 0.04, DOOR.h - 0.04, 0x8e4a2c); b.at([0, 1.62, 0.055], 0, () => { b.slab(Array.from({ length: 20 }, (_, k) => [Math.sin((k / 20) * TAU) * 0.2, Math.cos((k / 20) * TAU) * 0.2]), 0.025, { color: HUE.glass, kind: 'glass', glow: 0.55, front: true, ghost: true }); b.tube(Array.from({ length: 21 }, (_, k) => [Math.sin((k / 20) * TAU) * 0.215, Math.cos((k / 20) * TAU) * 0.215, 0.02] as P3), 0.03, 7, iron(HUE.brass, 0.2), false); }); });
  b.at([DOOR.x, 0, 0.35], 0, () => b.box(1.7, 0.13, 0.75, { color: 0xc9a67a, kind: 'stone', bevel: 0.03 }, 0.1));
  // What holds the hill off the front: a kerb of ties, and three vents one hears breathing when the oven is on.
  for (const [x, z, h] of [[-3.4, -1.6, 0.9], [2.9, -2.4, 0.7]] as const) b.at([x, 3.4, z], 0, () => { b.tube([[0, 0, 0], [0, h + 0.4, 0]], 0.09, 9, iron(0x7c4a34, 0.5)); b.at([0, h + 0.42, 0], 0, () => b.lathe([[0.2, -0.05], [0.2, 0], [0, 0.16]], 12, iron(0x7c4a34, 0.5))); });
  b.at([-2.3, 3.9, -4.2], 0, () => { b.clay(carve(0.03, cylinder(0.52, 1.9, 0.08).uneven(0.03, 0.5, 5, 2), cylinder(0.32, 1).at(0, 1.4, 0)), (_, y) => ({ color: y > 1.55 ? 0x6b4334 : 0xb87a52, kind: 'brick', wear: 0.25 }), { cell: 0.07 }); });
  ear(b);
}
/** The ear of wheat: five metres of beaten brass on its stem, bent by a wind that has stopped. Fernand's father ordered it by letter and got the size wrong. */
function ear(b: Builder): void {
  const stem = curve([[-0.9, 3.9, -1.6], [-0.5, 5.2, -1.3], [0.5, 6.3, -0.9], [1.9, 7.15, -0.55], [6.7, 8.55, -0.1]], 40), gold = (k: number) => [0xd69a34, 0xe0aa46, 0xc88a2c, 0xdba03c][k % 4];
  b.tube(stem, (t) => 0.13 - 0.07 * t, 9, { color: 0x9a5f2c, kind: 'metal', wear: 0.25 });
  b.tube(bent([[-3.1, 3.6, -1.8], [-3.0, 5.0, -1.7], [-1.6, 5.75, -1.5], [-0.35, 5.55, -1.25]], 0.7), 0.06, 7, iron(0x7c4a34, 0.4));
  const at = (t: number): { p: THREE.Vector3; way: THREE.Vector3 } => { const s = Math.min(39, t * 39), k = Math.floor(s), a = new THREE.Vector3(...stem[k]), c = new THREE.Vector3(...stem[Math.min(40, k + 1)]); return { p: a.clone().lerp(c, s - k), way: c.sub(a).normalize() }; };
  // Grains by threes along it, each in its husk; one of them fell in the second year and is on the roof.
  for (let k = 0; k < 10; k++) for (const side of [-1, 0, 1]) {
    if (k === 2 && side === 1) continue;
    const { p, way } = at(0.44 + k * 0.053), yaw = Math.atan2(way.x, way.z), pitch = -Math.asin(way.y), size = 1.08 - 0.045 * k;
    b.at([p.x, p.y, p.z], yaw, () => b.at([0, side * 0.24 * size, 0.1 + 0.1 * Math.abs(side)], 0, () => {
      b.clay(fuse(0.03, ellipsoid(0.2 * size, 0.17 * size, 0.42 * size), ellipsoid(0.13 * size, 0.1 * size, 0.3 * size).at(0, 0.03, 0.22 * size)).uneven(0.008, 0.2, k * 3 + side), { color: gold(k + side + 1), kind: 'metal', wear: 0.12, ghost: true }, { cell: 0.06, error: 0.007 });
      b.tube(curve([[0, 0, 0.35 * size], [0, side * 0.12, 0.8 * size], [side * 0.05, side * 0.34, (1.35 + 0.04 * k) * size]], 7), (t) => 0.022 * (1 - 0.7 * t), 5, iron(0xc98f38, 0.15));
    }, -side * 0.42), pitch);
  }
  b.at([-1.4, 4.42, -2.3], 0.9, () => b.clay(ellipsoid(0.2, 0.16, 0.42).at(0, 0.05, 0), { color: 0xb98a3c, kind: 'metal', wear: 0.4, ghost: true }, { cell: 0.06 }));
}

export const OVEN: P3 = [0.35, 0, -5.55];
/** Behind him: the oven in its bricks, the trough, the shelves, a peel on two hooks. All as it was at five past eleven. */
export function bakehouse(b: Builder): void {
  b.at([0, 0.02, -3.4], 0, () => b.box(8.4, 0.04, 5.6, { color: 0xb88b62, kind: 'paving', wear: 0.25 }));
  const mouth = archway(1.75, 1.15, 0, 0, 0.75);
  b.at(OVEN, 0, () => {
    b.clay(carve(0.04, fuse(0.3, ellipsoid(1.85, 1.75, 1.0).at(0, 1.3, -0.05), box(3.4, 1.35, 1.1, 0.2).at(0, -0.1, 0.12)), prism(mouth, -0.9, 2).at(0, 1.08, 0), prism(archway(1.1, 0.5, 0, 0, 0.3), -0.5, 2).at(0, 0.32, 0)).uneven(0.016, 0.3, 8), (x, y, z) => { const deep = Math.abs(x) < 0.9 && y > 0.3 && y < 2.3 && z < 0.72; return { color: deep ? (z < 0.05 ? 0x25130d : 0x4d2718) : new THREE.Color(0xb98457).lerp(new THREE.Color(0x3a231a), Math.min(1, Math.max(0, (y - 1.9) / 0.9))).getHex(), kind: deep ? 'brick' : 'plaster', wear: 0.25, ghost: true }; }, { cell: 0.065, floor: 0 });
    b.at([0, 1.08, 0.86], 0, () => voussoirs(b, 1.75, 0.4, { rise: 0.76, tall: 0.24, deep: 0.2, out: 0.04, count: 13, look: { color: 0x9c4a30, kind: 'brick', ghost: true } }));
    b.at([0, 1.05, 0.95], 0, () => b.box(2.2, 0.1, 0.42, { color: 0x9a6a4c, kind: 'stone', bevel: 0.03, ghost: true }));
  });
  // The trough, a cloth over it: the last dough has become a stone with a thumb mark.
  b.at([-3.0, 0, -3.5], 0.35, () => { b.clay(carve(0.03, box(1.7, 0.42, 0.75, 0.08).at(0, 0.5, 0).taper(-0.06), box(1.5, 0.5, 0.56, 0.08).at(0, 0.62, 0)), { color: 0x9a6a42, kind: 'wood', wear: 0.2, ghost: true }, { cell: 0.05 }); for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) timber(b, [s * 0.68, 0, z], [s * 0.62, 0.55, z * 0.9], 0.09, 0.09, oak()); b.at([0.1, 0.64, 0], 0, () => b.clay(carve(0.03, ellipsoid(0.58, 0.22, 0.24).uneven(0.03, 0.3, 4), ellipsoid(0.05, 0.08, 0.05).at(0.12, 0.2, 0.05)), { color: 0xd8c39a, kind: 'plaster', wear: 0.3, ghost: true }, { cell: 0.045 })); });
  for (const [x, y, w, z, yaw] of [[-3.55, 1.55, 1.5, -4.6, 0.75], [-3.55, 2.1, 1.3, -4.6, 0.75], [3.1, 1.5, 1.6, -5.2, -0.62], [3.1, 2.05, 1.4, -5.2, -0.62]] as const) b.at([x, y, z], yaw, () => { shelf(b, w, 0.36); });
  b.at([2.2, 1.9, -5.35], 0, () => { b.tube([[-1.0, -1.9, 0.4], [-0.5, 0.35, 0.1]], 0.026, 7, oak(0xa5733f)); b.at([-0.47, 0.3, 0.1], 0, () => b.slab([[-0.05, 0], [0.05, 0], [0.21, 0.18], [0.2, 0.56], [-0.2, 0.56], [-0.21, 0.18]], 0.025, oak(0xb98348)), -0.1, -0.2); });
  for (const [x, z, h] of [[3.7, -3.2, 0.66], [3.3, -3.75, 0.56], [4.0, -3.9, 0.6]] as const) b.at([x, 0, z], x * 3, () => sack(b, h));
  // The till, the slate, the calendar: Monday; and the coins in the saucer, somebody's change.
  b.at([COUNTER.x + 1.35, COUNTER.y + 0.11, 0.0], -0.1, () => { b.at([0, 0, -0.1], 0, () => { b.clay(fuse(0.02, box(0.46, 0.2, 0.42, 0.04), box(0.42, 0.28, 0.2, 0.06).at(0, 0.16, -0.08)), { color: 0x9a6a34, kind: 'copper', wear: 0.3, ghost: true }, { cell: 0.035 }); for (let k = 0; k < 8; k++) b.at([-0.13 + (k % 4) * 0.085, 0.205 + 0.0 * k, 0.05 + 0.08 * Math.floor(k / 4)], 0, () => b.lathe([[0.026, 0], [0.026, 0.02], [0, 0.026]], 8, paint(0xefe0c0))); }); });
  b.at([-0.32, COUNTER.y + 0.115, 0.36], 0, () => { b.lathe([[0, 0], [0.09, 0.005], [0.12, 0.03], [0.1, 0.026], [0, 0.012]], 14, paint(0xe9dcc0)); for (const [x, z] of [[0.02, 0.02], [-0.03, 0], [0.01, -0.04]] as const) b.at([x, 0.018, z], 0, () => b.lathe([[0.02, 0], [0.02, 0.006], [0, 0.007]], 9, iron(HUE.brass, 0.1))); });
  b.at([-4.05, 2.1, -1.9], 1.15, () => { b.slab(rectangle(0.42, 0.56), 0.012, paint(0xefe2c6, 0.3)); b.at([0, 0.2, 0.013], 0, () => b.slab(rectangle(0.42, 0.13), 0.004, paint(0xa83a2c))); b.at([0, -0.06, 0.013], 0, () => b.slab([[-0.03, -0.12], [0.03, -0.12], [0.03, 0.12], [-0.05, 0.08], [-0.05, 0.05], [-0.03, 0.06]], 0.004, paint(0x3a2418))); });
  b.at([0.9, 3.35, -2.1], 0, () => lantern(b, 0.55, 1.15, 1.1, 5.5));
  b.at([COUNTER.x, 0, -0.95], 0, () => { b.box(3.6, 0.6, 0.85, oak(0x8a6545, 0.35)); b.at([0, 0, -0.62], 0, () => b.box(1.2, 0.3, 0.4, oak(0x7a5238, 0.35))); });
}
/** What he had in hand when it stopped: a basket gone grey, the paper, a loaf so dry it rings. */
export function stale(b: Builder): void {
  const grey: Look = { color: 0x9a8a72, kind: 'plaster', wear: 0.4, ghost: true };
  b.at([COUNTER.x + 0.25, COUNTER.y + 0.115, 0.05], 0.3, () => b.clay(ellipsoid(0.22, 0.13, 0.2).at(0, 0.09, 0).uneven(0.02, 0.1, 3), grey, { cell: 0.035 }));
  b.at([COUNTER.x - 1.9, COUNTER.y + 0.115, 0.15], 0.1, () => { basket(b, 0.24, 0.16); for (const [x, a] of [[-0.05, 0.1], [0.06, -0.15]] as const) b.at([x, 0.1, 0], 1.45 + a, () => b.clay(capsule([-0.28, 0.05, 0], [0.28, 0.05, 0], 0.05).uneven(0.012, 0.08, 4), grey, { cell: 0.03 }), 0, 0.15); });
  b.at([COUNTER.x - 0.3, COUNTER.y + COUNTER.h - 0.1, 0], 0, () => web(b, 0.7));
}
export function web(b: Builder, r: number): void {
  const thread: Look = { color: 0xe6dcc4, kind: 'plain', wear: 0, ghost: true, fine: true };
  for (let k = 0; k < 7; k++) { const a = -Math.PI * (k / 6); b.tube([[0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r * 0.7, 0]], 0.003, 3, thread, false); }
  for (const t of [0.3, 0.5, 0.72, 0.92]) b.tube(Array.from({ length: 7 }, (_, k) => { const a = -Math.PI * (k / 6); return [Math.cos(a) * r * t, Math.sin(a) * r * 0.7 * t, 0] as P3; }), 0.0025, 3, thread, false);
}
/** Cloth of the shop, on its two arms. `torn`: eleven summers. */
export function storeAwning(b: Builder, torn: boolean): void {
  b.at([COUNTER.x, 3.24, 0.12], 0, () => {
    if (!torn) { awning(b, 5.3, { out: 1.6, drop: 0.7, arms: 2 }); return; }
    // What is left: strips that hold by a thread, their ends eaten.
    const w = 5.3, bands = 15, one = w / bands;
    for (let k = 0; k < bands; k++) {
      if (k === 6 || k === 7 || k === 11) continue;
      const x0 = -w / 2 + k * one, long = [1, 0.9, 1, 0.62, 0.8, 0.35, 0, 0, 0.45, 0.9, 0.7, 0, 0.5, 0.95, 1][k], down = k > 7 && k < 13 ? 0.55 : 0, look: Look = { color: tinted(b, k % 2 ? 0xcdbb98 : 0x9c5444, 0.08), kind: 'cloth', wear: 0.55, ghost: true };
      b.sheet((u, v) => { const t = v * long * 1.22, rag = v > 0.9 ? 0.06 * Math.sin(u * 14 + k * 3) : 0, out = Math.min(1, t); return [x0 + one * (1 - u) + 0.05 * v * Math.sin(k * 2.1), -0.7 * out - 0.09 * Math.sin(out * Math.PI) - down * v * v - Math.max(0, t - 1) * 1.1 - rag, 1.6 * out * (1 - 0.35 * down * v) + 0.03 * Math.sin(u * 5 + k)]; }, 4, 10, 0.014, look, { ...look, color: k % 2 ? 0xa89373 : 0x6e3228 });
    }
    timber(b, [-w / 2 - 0.12, 0.02, 0.06], [w / 2 + 0.12, 0.02, 0.06], 0.13, 0.13, oak()); timber(b, [-w / 2 - 0.1, -0.79, 1.54], [0.6, -0.82, 1.54], 0.075, 0.075, oak()); timber(b, [0.6, -0.82, 1.54], [w / 2 - 0.2, -1.6, 1.15], 0.075, 0.075, oak());
    for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) timber(b, [x, -1.45, 0.04], [x, -0.82, 1.5], 0.09, 0.11, oak());
  });
}
/** Boards somebody nailed over the panes, for a week. */
export function boarded(b: Builder): void {
  for (const [x, y, w, roll] of [[COUNTER.x - 1.7, 1.55, 1.9, 0.1], [COUNTER.x - 1.55, 2.1, 1.8, -0.16], [COUNTER.x + 1.85, 1.75, 1.5, 0.22]] as const) b.at([x, y, -0.05], 0, () => { b.slab(rectangle(w, 0.21, 0.02), 0.04, { ...oak(0x8a6a4c, 0.55), bevel: 0.012 }); for (const s of [-1, 1]) b.at([s * (w / 2 - 0.1), 0, 0.045], 0, () => b.lathe([[0.018, 0], [0, 0.012]], 6, iron(0x574a42)), Math.PI / 2); }, 0, roll);
}
/** One tongue of the fire. */
function tongue(b: Builder, x: number, z: number, h: number, w: number, color: number, glow: number): void {
  const lean = b.between(-0.1, 0.1), turn = b.random() * 6;
  b.tube(Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [x + lean * t + 0.09 * h * Math.sin(t * 5 + turn) * (0.2 + t), h * t, z + 0.03 * Math.sin(t * 4 + turn)] as P3; }), (t) => w * Math.sin(Math.PI * Math.min(1, 0.24 + 0.76 * t)) ** 0.85 + 0.001, 9, { color, kind: 'lamp', glow, ghost: true }, false);
}
/** The first batch: fire, loaves on every shelf, more than anybody could eat. */
export function batch(b: Builder): void {
  b.at([OVEN[0], 1.12, OVEN[2] + 0.2], 0, () => {
    const row = (list: readonly number[], z: number, wide: number, w: number, color: number, glow: number) => list.forEach((h, k) => tongue(b, ((k + 0.5) / list.length - 0.5) * wide + b.between(-0.03, 0.03), z, h, w, color, glow));
    row([0.42, 0.78, 0.6, 1, 0.66, 0.86, 0.38], -0.2, 1.5, 0.17, 0xb81e00, 0.17); row([0.36, 0.62, 0.8, 0.5, 0.66, 0.3], -0.06, 1.3, 0.13, 0xff4a08, 0.33); row([0.26, 0.5, 0.34, 0.44], 0.06, 0.9, 0.11, 0xff7a18, 0.8);
    for (const [x, a] of [[-0.3, 0.35], [0.3, -0.3]] as const) b.at([x, 0.05, 0.12], a, () => b.tube([[-0.35, 0, 0], [0.35, 0, 0]], 0.065, 8, oak(0x3a2418)));
    b.lamp([0, 0.5, 0.9], 6.5, 2.8);
  });
  b.at([OVEN[0], 1.16, OVEN[2] + 0.98], 0, () => { for (const x of [-0.7, 0.72]) b.at([x, 0, 0], x, () => roundLoaf(b, 0.2)); });
  for (const [x, y, w, z, yaw] of [[-3.55, 1.55, 1.5, -4.6, 0.75], [-3.55, 2.1, 1.3, -4.6, 0.75], [3.1, 1.5, 1.6, -5.2, -0.62], [3.1, 2.05, 1.4, -5.2, -0.62]] as const) b.at([x, y, z], yaw, () => { for (let k = 0, n = Math.floor(w / 0.36); k < n; k++) b.at([(k + 0.5) * (w / n) - w / 2, 0.01, 0.2], k * 2.2, () => b.at([0, 0, 0], 0, () => roundLoaf(b), 0, 0, 1.05)); });
  const y = COUNTER.y + 0.115;
  b.at([COUNTER.x - 1.85, y, 0.12], 0.2, () => basket(b, 0.28, 0.17, () => { for (let k = 0; k < 7; k++) b.at([b.between(-0.05, 0.05), 0.05 + k * 0.025, (k - 3) * 0.075], b.between(-0.3, 0.3), () => baguette(b), 0, b.between(-0.1, 0.22)); }));
  for (const [x, z, a, s] of [[-0.95, 0.24, 0.3, 1.25], [-1.28, -0.12, 1.4, 1.1], [0.98, 0.3, 2.2, 1.2], [1.95, 0.22, 0.4, 1.3], [2.12, -0.12, 1.2, 1.1]] as const) b.at([COUNTER.x + x, y, z], a, () => roundLoaf(b), 0, 0, s);
  b.at([COUNTER.x + 0.62, y, 0.18], 0.1, () => { b.box(0.7, 0.03, 0.34, oak(0xc99b63, 0.05)); for (const z of [-0.08, 0.04]) b.at([0, 0.07, z], z * 3, () => baguette(b)); });
  b.at([COUNTER.x - 0.4, y - 0.04, 0.5], 0, () => towel(b, 0.42, 0.55));
  b.at([COUNTER.x + 2.2, y, 0.32], 0, () => jug(b, 0.3));
}
/** By the door, on both sides: where one waits one's turn, when there are turns. */
export function threshold(b: Builder): void {
  for (const [x, z, r, h] of [[4.55, 0.45, 0.3, 0.48], [4.95, 0.95, 0.2, 0.32], [2.45, 0.42, 0.24, 0.4]] as const) b.at([x, 0, z], x, () => pot(b, r, h, 0xb0603c, 'none'));
  b.at([-4.55, 0, 0.75], 0.12, () => { b.at([0, 0.42, 0], 0, () => b.box(1.5, 0.07, 0.42, oak(0x9a6a42, 0.35))); for (const s of [-0.55, 0.55]) b.at([s, 0, 0], 0, () => b.box(0.12, 0.42, 0.36, { color: 0xc9a67a, kind: 'stone', bevel: 0.03 })); b.at([0.35, 0.49, 0.02], 0.4, () => cup(b, 0.05, 0xb9d0c4)); });
}
export { lerp, rect, round, sill };
