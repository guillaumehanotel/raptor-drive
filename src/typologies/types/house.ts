import { course, stairs, tinted, vigas } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, fuse, lathe, prism, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type P3 } from '../../architecture/mesh';
import { basket, crate, foliage, HUE, jug, lantern, pot, timber } from '../../quarter/fittings';
import { bigJar, child, copperLeaf, hung, sock } from '../../quarter/parts-C';
import { bench, roofing } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { bleached, type Own, type Typology } from '../design';
import { Front } from '../front';

/** Neighbours do not buy their paint on the same day: a wall, a foot, a door, the jar, and what climbs there. No two doors nearer than 20° of hue. */
interface Family { wall: number; foot: number; door: number; jar: number; bloom: readonly number[]; cloth: readonly [number, number] }
const FAMILIES: readonly Family[] = [
  { wall: HUE.cream, foot: 0x6f8a7a, door: 0xa8402e, jar: 0x3b4a9a, bloom: [HUE.fuchsia, HUE.fuchsiaLight, HUE.fuchsiaDeep], cloth: [0x3f8f83, HUE.linen] },
  { wall: HUE.apricot, foot: HUE.foot, door: HUE.door, jar: 0xc98a3c, bloom: [0xe89a2c, 0xf0b04a, 0xd9722a], cloth: [HUE.red, HUE.ivory] },
  { wall: HUE.rose, foot: 0x7a4a5a, door: 0xc98f2e, jar: 0x5d7f5c, bloom: [HUE.linen, 0xf4ead2, 0xe6c7d0], cloth: [0x46548c, HUE.ivory] },
  { wall: HUE.olive, foot: 0x8a5a3e, door: 0x46548c, jar: HUE.tile, bloom: [0xd24a35, 0xe0782f, 0xc83a4c], cloth: [HUE.chevron, HUE.ivory] },
];
let family: Family = FAMILIES[0];
/** Growth that has had water, in the colour of the family. */
function creeper(b: Builder, own: Own, line: P3[], from = 0.35, flower = 0.4): void {
  own.extra(b, from, () => {
    const path = curve(line, line.length * 5), count = Math.max(2, Math.round(path.length * 0.62)), clumps: { at: P3; r: number }[] = [], many = own.alive ? flower : 0;
    for (const s of [-0.03, 0.04]) b.tube(path.map(([x, y, z], k) => [x + s + 0.03 * Math.sin(k * 0.9 + s * 60), y, z - 0.02] as P3), (t) => 0.034 * (1 - 0.6 * t), 6, { color: 0x6d5138, kind: 'wood', ghost: true });
    for (let k = 0; k <= count; k++) { const [x, y, z] = path[Math.round((k / count) * (path.length - 1))], r = 0.26 * b.between(0.65, 1.2) * (0.6 + 0.5 * (k / count)); clumps.push({ at: [x + b.between(-0.1, 0.1), y + b.between(-0.05, 0.12), z + r * 0.45], r }); if (k > count * 0.4 && b.random() < 0.6) clumps.push({ at: [x + b.between(-0.16, 0.16), y - b.between(0.2, 0.42), z + 0.1], r: r * 0.62 }); }
    foliage(b, clumps, { flower: many, thick: own.alive ? 1.05 : 0.5, leaf: 0.17, tints: family.bloom });
  });
}
const BLANKETS: readonly [number, number][] = [[0x7d8a45, HUE.linen], [0xd9a03c, 0x8a5a3a], [0x56697f, HUE.linen], [0xb8492f, HUE.chevron], [0x3f8f83, 0xe9dcc0]];
/** Nests moulded in the wall, where the children sleep in their pots; one more than there are children. */
function nests(b: Builder, own: Own, front: Front, places: readonly [x: number, y: number][]): Shape[] {
  return places.map(([x, y]) => { front.hole({ flat: archway(0.48, 0.56), at: [x, y, 0.1], deep: 0.56, flare: 0.04 }); return ellipsoid(0.44, 0.19, 0.32).at(x, y + 0.66, -0.02); }).concat(places.map(([x, y]) => ellipsoid(0.42, 0.12, 0.35).at(x, y - 0.04, 0)));
}
function sleepers(b: Builder, own: Own, places: readonly [x: number, y: number][]): void {
  places.forEach(([x, y], k) => b.at([x, y, 0], 0, () => b.apart(() => {
    if (!own.alive) { if (k % 2) b.at([0, 0.02, 0.02], 0, () => drift(b, 0.44, 0.14, 0.2)); else b.at([0.05, 0.02, 0.06], 0, () => pot(b, 0.1, 0.13, HUE.tile, 'none')); return; }
    const [a, c] = BLANKETS[k % BLANKETS.length];
    if (k === places.length - 1) { b.at([0, 0.04, 0.06], 0.1, () => { for (let q = 0; q < 3; q++) b.at([0, 0.035 * q, 0], 0, () => b.box(0.3, 0.034, 0.18, { color: q % 2 ? c : a, kind: 'cloth', bevel: 0.012, soft: true, ghost: true })); }); return; }
    b.at([0, 0.02, 0.1], 0, () => child(b, { r: 0.105, skin: b.pick([0x9db24e, 0xd8a640, 0xd26034]), mood: k ? 'asleep' : 'awake', crown: 'tomato', look: 0.3 }));
    b.at([0, 0.05, 0.34], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.28, -0.3 * v + 0.02 * Math.cos(u * 14), 0.03 + 0.03 * v + 0.012 * Math.sin(u * 11)], 9, 6, 0.014, { color: a, kind: 'cloth', wear: 0.1, ghost: true }, undefined, (_, v) => (Math.abs(v - 0.7) < 0.1 ? c : a)));
  })));
}
/** Three holes in a cone: the chimney one recognises from the end of the plain. */
function threeHoles(b: Builder, own: Own, h = 1.25, r = 0.44): void {
  const cone = lathe({ box: [-r, -0.4, r, h], d: (x, y) => Math.max(x - r * (1 - 0.42 * Math.max(0, y / h) ** 1.4), -0.4 - y, y - h) * 0.9 }), eyes = [0, 1, 2].map((k) => cylinder(0.085, 1).at(0, 0, 0, 0, Math.PI / 2).at(0, h * 0.7, 0, (k * Math.PI * 2) / 3 + 0.25));
  b.clay(fuse(0.05, cone, ellipsoid(r * 0.66, 0.16, r * 0.66).at(0, h, 0)).uneven(0.02, 0.4, 4), (_, y) => ({ ...own.wall, color: y > h * 0.86 ? own.dress.foot : own.wall.color }), { cell: 0.06, zones: [{ in: fuse(0, ...eyes.map((one) => one.grow(0.02))), look: { color: 0x2c1b15, wear: 0 } }] });
}
/** Something wide pegged by two corners: it sags between them, and the wind opens its folds toward the bottom. `sleeves`: a shirt, hung by its hem. */
function wash(b: Builder, w: number, h: number, color: number, band: number, sleeves = false): void {
  const from = b.random() * 6, wide = (v: number): number => (sleeves ? (v < 0.55 ? 0.8 : v < 0.62 ? 0.8 + (v - 0.55) * 8 : 1.36 - (v - 0.62) * 1.1) : 1 - 0.06 * v);
  b.sheet((u, v) => { const x = (u - 0.5) * w * wide(v), side = Math.abs(u - 0.5) * 2, fold = (0.02 + 0.075 * v) * Math.sin(u * 15 + from + v * 1.6); return [x + 0.03 * v * Math.sin(from + v * 4), -h * v * (sleeves ? 1 + 0.1 * side - (v > 0.8 ? 0.12 * (1 - side) : 0) : 1) - 0.05 * Math.sin(Math.PI * u) * (1 - v), fold + 0.16 * v * v]; }, 18, 9, 0.012, { color, kind: 'cloth', wear: 0.1, ghost: true }, undefined, (_, v) => (band && [0.22, 0.4, 0.58].some((y) => Math.abs(v - y) < 0.045) ? band : color));
}
/** What the wet cloth of a family says of it. */
function line(b: Builder, own: Own, from: P3, to: P3): void {
  own.lived(b, () => own.extra(b, 0.3, () => hung(b, from, to, 0.16, [[0.18, () => wash(b, 0.44, 0.5, own.dress.cloth[0], own.dress.cloth[1], true)], [0.4, () => sock(b, 0.26, HUE.chevron, own.dress.door)], [0.52, () => sock(b, 0.26, HUE.chevron, own.dress.door)], [0.76, () => wash(b, 0.72, 0.74, HUE.linen, 0)]])), () => hung(b, from, to, 0.3, [[0.62, () => sock(b, 0.24, 0xb9a98a, 0x9a8a70)]]));
}
function threshold(b: Builder, own: Own, x: number): void {
  b.at([x - 0.62, 0, 0.32], 0, () => course(b, 1.24, 0.13, 0.42, { color: HUE.pale, kind: 'stone', wear: 0.15 }, { each: 0.7 }));
  own.lived(b, () => own.extra(b, 0.2, () => b.at([x + 0.9, 0, 0.42], 0.3, () => basket(b, 0.21, 0.24, () => foliage(b, [{ at: [0, 0.03, 0], r: 0.17 }], { low: 0x8a5a26, high: 0xcf9440, leaf: 0.11, thick: 1.6 })))), () => b.at([x + 0.15, 0, 0.12], 0.1, () => drift(b, 1.9, 0.34, 0.62)));
}

/** One room as wide as it is deep, thick as a loaf; the roof is one more room, on dry nights. */
function boundary(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, h = 2.65, front = new Front(b, own), out = b.random() < 0.5 ? -1 : 1, doorX = out * w * 0.2, places: [number, number][] = own.design.rich > 0.25 ? ([[-out * w * 0.31, 0.5], [-out * w * 0.31, 1.45], [-out * w * 0.1, 0.92]] as [number, number][]).slice(0, own.some(3, 1)) : [], lips = nests(b, own, front, places), d = 5.4;
  front.door({ at: [doorX, 0, 0], top: b.random() < 0.6 ? 'arch' : 'lintel' });
  if (!places.length) front.window({ at: [-out * w * 0.24, 0.98, 0], leaves: true });
  front.window({ at: [out * w * 0.385, 1.35, 0], w: 0.32, h: 0.46, top: 'arch', sill: false });
  front.window({ at: [w / 2, 1.0, -d * 0.45], yaw: Math.PI / 2, w: 0.55, h: 0.7 }).window({ at: [-w / 2, 1.0, -d * 0.5], yaw: -Math.PI / 2, w: 0.55, h: 0.7 });
  const bodies = [{ w, h: h + 0.35, d, at: [0, 0, -d / 2] as P3, round: 0.55, batter: 0.26, parapet: [0.42, 0.42] as [number, number], worn: 1 }];
  if (floors > 1) { bodies.push({ w: w * 0.52, h: h + 2.45, d: d * 0.55, at: [-out * w * 0.2, 0, -d * 0.62], round: 0.6, batter: 0.12, parapet: [0.3, 0.36], worn: 0 }); front.window({ at: [-out * w * 0.2 - 0.45, h + 0.95, -d * 0.345], w: 0.5, h: 0.7, pot: 0.4 }).window({ at: [-out * w * 0.2 + 0.55, h + 1.1, -d * 0.345], w: 0.4, top: 'round' }); }
  // The oven comes out of the side wall, with its own shoulder.
  const oven = ellipsoid(0.95, 1.15, 0.9).at(out * (w / 2 + 0.08), 0.5, -d * 0.72);
  front.raise(bodies, { more: [...lips, oven, box(1.5, 0.44, 0.42, 0.12).at(doorX + out * 1.35, 0, 0.14)] });
  sleepers(b, own, places);
  b.at([out * w * 0.31, h + 0.2, -d * 0.74], 0, () => threeHoles(b, own));
  b.at([0, h - 0.02, 0.0], 0, () => vigas(b, w * 0.84, Math.round(w / 0.85), 0.34, 0.08));
  threshold(b, own, doorX);
  b.at([doorX - out * 0.72, 2.02, 0.02], 0, () => { timber(b, [0, 0, 0], [0, 0.03, 0.36], 0.05, 0.06, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.32], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
  own.extra(b, 0.35, () => b.at([out * w * 0.05, h + 0.06, -1.1], 0, () => bigJar(b, 0.3, 0.62, family.jar)));
  // Up there: a sail against the sun, held by three poles and somebody's patience.
  own.extra(b, 0.5, () => {
    const y = h + 0.02, z0 = -0.75, z1 = -2.3, x0 = out * 0.9, x1 = out * (w * 0.44), high = own.alive ? 1.75 : 1.3;
    if (floors < 2 || out > 0) for (const [x, z, t] of [[x0, z0, 0], [x1, z0, 0.12], [x1, z1, 0.2], [x0, z1, 0.25]] as const) timber(b, [x, y, z], [x + 0.03, y + high + t, z], 0.06, 0.06, own.wood);
    const [a, c] = own.dress.cloth;
    b.sheet((u, v) => [x0 + (x1 - x0) * u, y + high + 0.2 * v + 0.12 * u - (own.alive ? 0.3 : 0.75) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), z0 + (z1 - z0) * v], 16, 12, 0.02, { color: a, kind: 'cloth', wear: own.alive ? 0.1 : 0.4, ghost: true }, undefined, (u) => (Math.floor(u * 7) % 2 ? a : c));
  });
  line(b, own, [-out * (w / 2 - 0.3), h + 1.5, -0.6], [out * 0.7, h + 1.62, -0.8]);
  if (own.design.rich > 0.3) for (const s of [-1, 1]) timber(b, [s < 0 ? -out * (w / 2 - 0.3) : out * 0.7, h, s < 0 ? -0.6 : -0.8], [s < 0 ? -out * (w / 2 - 0.3) : out * 0.7, h + 1.68, s < 0 ? -0.6 : -0.8], 0.06, 0.06, own.wood);
  creeper(b, own, [[out * (w / 2 + 0.06), 0, 0.12], [out * (w / 2 + 0.02), 1.1, 0.14], [out * (w / 2 - 0.15), 2.1, 0.16], [out * (w / 2 - 0.9), 2.62, 0.14], [out * w * 0.18, 2.66, 0.12]], 0.4);
  own.extra(b, 0.6, () => b.at([doorX + out * 1.35, 0.44, 0.18], 0, () => jug(b, 0.3, 0x56697f)));
}

/** The low room of the day, the high room of the night, and the steps outside: they were built twelve years apart. */
function shoulders(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, side = b.random() < 0.5 ? -1 : 1, lowW = w * 0.56, highW = w - lowW + 0.35, xl = side * (w / 2 - lowW / 2), xh = -side * (w / 2 - highW / 2), hl = 2.55, hh = floors > 1 ? 4.95 : 3.5, front = new Front(b, own);
  front.door({ at: [xl + side * lowW * 0.12, 0, 0], top: 'lintel', w: 0.9 }).window({ at: [xl - side * lowW * 0.27, 1.02, 0], w: 0.66, leaves: true, pot: 0.2 });
  front.window({ at: [xh, 1.05, 0.55], w: 0.5, h: 0.72, top: 'arch', frame: true });
  if (floors > 1) front.window({ at: [xh + side * 0.0, 3.35, 0.55], w: 0.72, h: 0.92, top: 'arch', leaves: true, frame: true, pot: 0.1 });
  front.window({ at: [-side * w / 2, 1.1, -2.1], yaw: (-side * Math.PI) / 2, w: 0.5, h: 0.7 });
  // The door of the night, over the roof of the day: one goes to bed by the outside.
  if (floors > 1) front.door({ at: [xh + side * (highW / 2), hl - 0.12, -1.7], yaw: (side * Math.PI) / 2, w: 0.74, h: 1.75, color: own.dress.bright, ajar: own.alive ? 0.7 : 0.1 });
  front.raise([
    { w: lowW, h: hl + 0.3, d: 5, at: [xl, 0, -2.5], round: 0.42, batter: 0.2, parapet: [0.36, 0.38], worn: 1 },
    { w: highW, h: hh, d: 4.2, at: [xh, 0, -1.55], round: 0.5, batter: 0.24, parapet: [0.34, 0.36], worn: 0 },
  ], { more: [box(1.3, 0.44, 0.4, 0.12).at(xl - side * lowW * 0.27, 0, 0.13)], cut: floors > 1 ? [ellipsoid(0.7, 0.2, 0.8).at(xh, hh + 0.05, 0.5)] : [] });
  b.at([xl, hl - 0.2, 0], 0, () => vigas(b, lowW * 0.86, 4, 0.42, 0.085));
  if (floors > 1) b.at([xh, hh - 0.72, 0.55], 0, () => vigas(b, highW * 0.8, 3, 0.36, 0.08));
  threshold(b, own, xl + side * lowW * 0.12);
  b.at([side * (w / 2 + 0.55), 0, 0.15], 0, () => stairs(b, 14, 0.95, { rise: hl / 14 + 0.004, go: 0.29, wall: side > 0 ? 1 : -1, high: 0.5, look: own.wall, tread: { color: own.dress.foot, kind: 'terracotta' } }));
  b.at([xh - side * highW * 0.2, hh - 0.3, -2.6], 0, () => threeHoles(b, own, 1.1, 0.38));
  // A leaf that brings the dew to the jar by the door.
  const jarX = xl + side * lowW * 0.42;
  b.at([jarX, 0, 0.42], 0, () => bigJar(b, 0.34, 0.8, family.jar));
  own.extra(b, 0.3, () => { b.at([jarX, hl + 0.32, -0.05], 0, () => copperLeaf(b, 0.85, 0.95, 0.34), 0.3); });
  line(b, own, [xh + side * (highW / 2), hl + 2.0, -0.4], [side * (w / 2 - 0.25), hl + 1.55, -0.4]);
  if (own.design.rich > 0.3) timber(b, [side * (w / 2 - 0.25), hl, -0.4], [side * (w / 2 - 0.22), hl + 1.62, -0.4], 0.07, 0.07, own.wood);
  own.extra(b, 0.45, () => { for (const [x, z, r] of [[0.2, -0.75, 0.2], [0.55, -0.95, 0.15], [-0.15, -1.0, 0.13]] as const) b.at([xl + side * (x + lowW * 0.12), hl - 0.05, z], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.18 ? 'agave' : 'herb')); });
  creeper(b, own, [[xh + side * (highW / 2 + 0.1), 0, 0.3], [xh + side * (highW / 2 + 0.08), 1.2, 0.32], [xh + side * (highW / 2 - 0.02), 2.4, 0.35], [xh + side * (highW / 2 - 0.3), 3.05, 0.62], [xh - side * 0.3, 3.1, 0.66]], 0.3, 0.55);
  b.at([xl + side * lowW * 0.12 - side * 0.8, 2.05, 0.02], 0, () => { timber(b, [0, 0, 0], [0, 0.03, 0.34], 0.05, 0.06, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.3], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
}

/** A barrel of clay, its back round to the rain, and a porch of poles where the whole family lives. */
function barrel(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, r = w * 0.36, spring = floors > 1 ? 2.5 : 1.35, d = 6, front = new Front(b, own), side = b.random() < 0.5 ? -1 : 1, x = -side * (w / 2 - r - 0.1);
  const arch = archway(r * 2, spring + r * 0.92, 0, 0, r * 0.92), vault = prism(arch, -d, 0, 0.16).at(x, 0, 0), ribs = [0.0, -d * 0.36, -d * 0.72].map((z) => prism(archway(r * 2 + 0.34, spring + r * 0.92 + 0.17, 0, 0, r * 0.92 + 0.17), -0.42, 0.04, 0.09).at(x, 0, z));
  front.door({ at: [x + side * r * 0.28, 0, 0.04], frame: true, w: 0.86 }).window({ at: [x - side * r * 0.42, 0.98, 0.04], w: 0.54, h: 0.72, top: 'arch', pot: 0.2 }).window({ at: [x, spring + r * 0.28, 0.04], w: floors > 1 ? 0.78 : 0.5, top: 'round', frame: true });
  const wing = w - r * 2 - 0.1, wx = side * (w / 2 - wing / 2), inner = 1.9;
  front.window({ at: [wx, 1.0, -inner], w: 0.58, leaves: true });
  front.raise([{ w: r * 2 - 0.3, h: 0.5, d: d - 0.4, at: [x, 0, -d / 2 - 0.1], round: 0.2, batter: 0.1 }, { w: wing + 0.5, h: 2.5, d: d - inner - 0.6, at: [wx - side * 0.25, 0, -inner - (d - inner - 0.6) / 2], round: 0.4, batter: 0.16, parapet: [0.3, 0.36], worn: 1 }], { more: [fuse(0.1, vault, ...ribs)] });
  // The porch: four poles, a roof of palms or of tiles, and a bench which has seen three generations.
  const low = 2.0, back = 2.42, z1 = 0.55;
  for (const px of [wx - wing / 2 + 0.35, wx + wing / 2 - 0.12]) b.apart(() => { timber(b, [px, 0, z1 - 0.12], [px + b.between(-0.05, 0.05), low, z1 - 0.1], 0.14, 0.14, own.wood); b.at([px, 0, z1 - 0.12], 0, () => b.box(0.32, 0.16, 0.32, { color: HUE.pale, kind: 'stone', bevel: 0.04, soft: true })); });
  timber(b, [wx - wing / 2 + 0.1, low + 0.05, z1 - 0.1], [wx + wing / 2 + 0.12, low + 0.02, z1 - 0.1], 0.15, 0.17, own.wood);
  b.at([wx, back + 0.3, -inner + 0.02], 0, () => roofing(b, wing + 0.35, { run: inner + z1 + 0.1, drop: 0.5, color: own.dress.roof === HUE.copper ? HUE.tile : own.dress.roof, sag: own.alive ? 0.06 : 0.18, droop: own.alive ? undefined : (u) => 0.34 * Math.max(0, side > 0 ? u - 0.55 : 0.45 - u), rafters: 0.5 }));
  own.extra(b, 0.15, () => b.at([wx, 0, -inner + 0.45], 0, () => bench(b, Math.min(1.5, wing - 0.5))));
  own.lived(b, () => { own.extra(b, 0.4, () => { b.at([wx - side * wing * 0.3, 0, -0.35], 0.4, () => bigJar(b, 0.3, 0.68, family.jar)); b.at([wx + side * wing * 0.26, 0, -0.1], -0.3, () => crate(b, 0.6, 0.42, 0.3, () => foliage(b, [{ at: [0, 0.06, 0], r: 0.24 }], { leaf: 0.12 }))); }); b.at([wx, low - 0.02, z1 - 0.3], 0, () => lantern(b, 0.14, 0.85, 1, 5)); }, () => b.at([wx, 0, 0.1], 0, () => drift(b, wing * 0.9, 0.45, 0.9)));
  threshold(b, own, x + side * r * 0.28);
  b.at([x, spring + r * 0.9 + 0.04, -d * 0.72 - 0.2], 0, () => threeHoles(b, own, 1.15, 0.36));
  own.extra(b, 0.5, () => { b.at([x, 0.0, 0], 0, () => line(b, own, [side * r * 0.98, 1.9, 0.12], [wx - x + side * wing * 0.4, 1.82, 0.42])); });
  creeper(b, own, [[x - side * (r + 0.05), 0, 0.12], [x - side * (r - 0.02), 1.0, 0.18], [x - side * r * 0.9, spring + r * 0.4, 0.22], [x - side * r * 0.5, spring + r * 0.86, 0.22], [x, spring + r * 1.05, 0.2]], 0.35, 0.5);
}

/** The house of anybody: niches to pots under its sills, and always one more than there are children. */
export const TYPE: Typology = {
  name: 'Maison populaire', floors: [1, 2], width: [5.4, 8.4], deep: 6.5, matters: ['adobe', 'lime', 'brick'], dresses: ['petals', 'gardens', 'under', 'belt', 'edge'],
  plans: ['La borne', 'Les deux épaules', 'Le tonneau'],
  draw(b, own) {
    family = FAMILIES[own.design.seed % FAMILIES.length];
    // Its own palette when nothing else is asked; the other palettes keep theirs.
    if (own.design.dress === 'petals') { const old = (color: number) => (own.alive ? color : bleached(color, 0.4)); own.repaint({ door: old(family.door), foot: old(family.foot), cloth: [old(family.cloth[0]), old(family.cloth[1])] }, own.design.matter === 'adobe' ? old(family.wall) : undefined); }
    [boundary, shoulders, barrel][own.plan](b, own);
  },
};
