import { tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, outline, prism, rect } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { foliage, HUE, lantern, pot, tiles } from '../../quarter/fittings';
import { child, handMark, sock, tileCap } from '../../quarter/parts-C';
import { boots, stool, suitcase, wateringCan } from '../../quarter/parts-d';
import { planks } from '../../quarter/parts-e';
import { seedling } from '../craft';
import type { Own, Typology } from '../design';
import { bulbs, cuts, dune, glaze, IRON, lerp, mix, TAU, tree, yard, type Skin } from '../land';
import { bar, helia, Shell } from '../shell';

const HANDS = [0xc4623c, 0xd9a03c, 0x4f8f83, 0x7d8a45, 0x56697f], CLAY = [0xb5603a, 0xa8543a, 0xc27a4e, 0x8f6a52];
/** What small ones leave on a pane, and, twice as high, what those leave who came to look for them. */
function hands(b: Builder, own: Own, at: Skin, s0: number, s1: number, low: number, high: number, many: number): void {
  for (let k = 0; k < many; k++) { const tall = k % 4 === 3, s = b.between(s0, s1), t = (tall ? high : low) * b.between(0.75, 1.25), p = at(s, t, 0.022), q = at(s + 0.02, t, 0.022), up = at(s, t + 0.02, 0.022), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), pitch = Math.atan2(Math.hypot(up[0] - p[0], up[2] - p[2]), up[1] - p[1]); b.at(p, yaw, () => handMark(b, tall ? 0.15 : b.between(0.07, 0.1), own.alive ? b.pick(HANDS) : mix(b.pick(HANDS), 0xb8a888, 0.4)), -pitch, b.between(-0.5, 0.5)); }
}
/** A bench of pupils, by age: `from` to `to`, looking toward the board (`face`). About the origin, along x. */
function bench(b: Builder, own: Own, long: number, h: number, from: number, to: number, face: number, heads = 2): void {
  const wood: Look = { ...own.wood, ghost: true }, n = Math.max(3, Math.round(long / 0.38));
  b.at([0, h, 0], 0, () => planks(b, long, 0.42, own.wood.color, 0.21, 0.045)); for (const x of [-long * 0.42, long * 0.42]) for (const z of [-0.15, 0.15]) bar(b, [x, 0, z], [x * 0.98, h, z], 0.06, 0.06, wood);
  for (let k = 0; k < n; k++) { if (b.random() > 0.55 + own.design.rich * 0.5) continue; const age = lerp(from, to, k / (n - 1)) * b.between(0.8, 1.15), x = (k + 0.5) * (long / n) - long / 2; b.at([x, h + 0.03, b.between(-0.05, 0.05)], 0, () => { if (own.alive && k % Math.max(2, Math.round(n / heads)) === 1) child(b, { r: 0.1 + age * 0.03, skin: b.pick([0xd9d59a, 0xc6cf86, 0xe0c08a]), look: face, mood: b.pick(['awake', 'asking', 'asleep'] as const), pot: b.pick(CLAY) }); else seedling(b, b.between(0.1, 0.13), age, b.pick(CLAY), own.alive); }); }
}
/** What the lesson is about today: a sun, a stalk, a root, and one that somebody else has drawn. Stands on its feet. */
function board(b: Builder, own: Own, w: number, h: number): void {
  const chalk: Look = { color: 0xe9e2cc, kind: 'plain', ghost: true }, line = (points: P2[], r = 0.011) => b.tube(curve(points.map(([x, y]) => [x * w, y * h, 0.035] as P3), points.length * 4), r, 4, chalk);
  b.at([0, 0.75, 0], 0, () => { b.slab(rectangle(w, h, 0.02, 0, h / 2), 0.05, { color: 0x2f4a42, kind: 'plain', wear: 0.4 }); for (const s of [-1, 1]) bar(b, [s * w * 0.47, -0.75, -0.02], [s * w * 0.46, h + 0.08, -0.02], 0.07, 0.07, own.wood); bar(b, [-w * 0.5, -0.03, 0.05], [w * 0.5, -0.03, 0.05], 0.05, 0.1, own.wood);
    line(Array.from({ length: 11 }, (_, k): P2 => [-0.25 + 0.1 * Math.cos(k * 0.63), 0.75 + 0.13 * Math.sin(k * 0.63)])); for (let k = 0; k < 8; k++) { const c = Math.cos(k * 0.785), s = Math.sin(k * 0.785); line([[-0.25 + 0.13 * c, 0.75 + 0.17 * s], [-0.25 + 0.17 * c, 0.75 + 0.23 * s]]); }
    line([[-0.35, 0.3], [0.42, 0.32]]); line([[0.12, 0.31], [0.14, 0.5], [0.1, 0.72]]); line([[0.13, 0.5], [0.24, 0.62], [0.13, 0.6]]); line([[0.12, 0.6], [0.0, 0.7], [0.11, 0.68]]); line([[0.12, 0.31], [0.05, 0.18], [0.07, 0.08]]); line([[0.12, 0.31], [0.2, 0.2], [0.26, 0.08]]); });
}
const potting = (own: Own): Look => ({ color: own.alive ? 0x9a6a4c : 0xb29068, kind: 'terracotta', wear: 0.3, ghost: true });
/** The pupils' boots by the door: from the smallest to the one that has two left. */
function cloakroom(b: Builder, own: Own, many = 5): void {
  for (let k = 0; k < many; k++) if (own.alive || k === 1 || k === 4) b.at([(k - many / 2 + 0.5) * 0.3, 0, b.between(-0.02, 0.05)], b.between(-0.2, 0.2), () => boots(b, [0x8a4a34, 0x5f7a6a, 0x9a7a3c, 0x6a4128, 0x4f6070][k % 5], 0.42 + 0.1 * k, 0.1));
}

/** Rings of glass of all heights, like something that was crawling toward the road when it was told to stop. */
function caterpillar(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, hw = 2.7, x0 = -w / 2 + hw - 0.25, x1 = w / 2 - 0.75, n = Math.max(5, Math.round((x1 - x0) / 1.55)), bay = (x1 - x0) / n, low = 0.72, front = new Shell(b, own);
  // It arches its back once, two rings after the head, and tapers off.
  const rise = (k: number): number => [0.92, 1.18, 1.42, 1.3, 1.06, 1.14, 0.98, 0.86][Math.min(7, Math.max(0, k))] * (k === n - 1 ? 0.84 : 1), way = (s: number): number => -2.75 + 0.45 * Math.sin((s / n) * 5.2 + 0.4);
  const on: Skin = (s, t, out = 0) => { const k = Math.min(n - 1, Math.max(0, Math.floor(s))), f = s - k, by = f < 0.5 ? k - 1 : k + 1, near = rise(Math.min(n - 1, Math.max(0, by))), e = Math.min(1, 2 * Math.min(f, 1 - f)), high = ((rise(k) + near) / 2) * (1 - e) + rise(k) * e, belly = 0.24 * Math.sin(Math.PI * f) ** 0.75, a = t * Math.PI, d = 1.72 + 0.34 * (high - 1) + belly * 0.7 + out; return [x0 + s * bay, low + Math.sin(a) ** 0.82 * (2.05 * high + belly + out), way(s) + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.88 * d]; };
  const T = [0, 0.055, 0.2, 0.36, 0.5, 0.64, 0.82, 1], lifted: Record<number, number> = own.alive ? { 1: 0.8, 2: 0.6, [n - 2]: 0.95 } : { 2: 0.35 }, grown = n - 3, ss = cuts(0, n, n * 3).map((s, k) => (k % 3 ? s : s === n ? n - 1e-4 : s));
  glaze(b, own, on, ss, T, { how: (k, j) => { const ring = Math.floor(k / 3); if (ring in lifted && (j === 1 || j === 2)) return 'none'; if (ring === grown && j > 1 && j < 5 && k % 3 !== 2) return 'none'; return j === 0 ? (own.alive ? 'wash' : undefined) : undefined; }, fine: 2 });
  for (const [key, lift] of Object.entries(lifted)) { const k = Number(key), [, hy, hz] = on(k + 0.5, T[3]), up: Skin = (s, t, out = 0) => { const [x, y, z] = on(s, t, out), dy = y - hy, dz = z - hz; return [x, hy + 0.05 + dy * Math.cos(lift) + dz * Math.sin(lift), hz + 0.05 + dz * Math.cos(lift) - dy * Math.sin(lift)]; }; glaze(b, own, up, [k + 0.05, k + 1 / 3, k + 2 / 3, k + 0.95], T.slice(1, 4), { r: 0.04 }); b.tube([on(k + 0.12, T[1]), up(k + 0.12, T[1])], 0.02, 5, own.wood); if (k === 1) own.lived(b, () => { for (const [d, c] of [[0.55, 0xc4623c], [0.68, 0xc4623c], [0.8, 0xd9a03c]] as const) { const p = up(k + d, T[1]); b.at([p[0], p[1] - 0.02, p[2]], 0, () => sock(b, 0.22, c, HUE.linen)); } }); }
  // The tail: a round gable, and in it a door for those who are not a metre tall.
  const end = (t: number, r: number, out = 0): P3 => { const [x, y, z] = on(n - 1e-4, t); return [x + 0.03 + out + 0.55 * (1 - r) ** 0.8, low * 0.6 + (y - low * 0.6) * r, way(n) + (z - way(n)) * r]; };
  glaze(b, own, (s, t, out = 0) => end(s, 1 - t * 0.66, out), cuts(0.02, 0.98, 7), [0, 0.5, 1], { heavy: 7, r: 0.045 });
  // --- What is of earth: a wall as high as a knee that follows it, a foot under each iron.
  const wall = (z: 1 | -1) => { const top = Array.from({ length: n * 2 + 1 }, (_, k): P2 => [x0 + (k * bay) / 2, -on(Math.min(n - 1e-4, k / 2), z > 0 ? 0 : 1)[2]]), thick = 0.17; return prism(outline([...top.map(([x, y]): P2 => [x, y - thick]), ...top.reverse().map(([x, y]): P2 => [x, y + thick])]), -0.1, low, 0.07).at(0, 0, 0, 0, -Math.PI / 2); };
  const feet = Array.from({ length: n + 1 }, (_, k) => { const [x, , z] = on(Math.min(n - 1e-4, k), 0); return box(0.32, low + 0.1, 0.42, 0.1).at(x, 0, z + 0.03); });
  b.clay(fuse(0.05, wall(1), wall(-1), ...feet, box(0.36, low, 3.4, 0.1).at(x1 + 0.02, 0, way(n))).uneven(0.025, 0.35, 4, 2).swell((y) => 0.07 * Math.max(0, 1 - y / 0.6), 0.07, 0.07), (_, y) => (y < 0.24 ? own.foot : own.wall), { cell: 0.085, error: 0.009, floor: -0.1, care: 0.8 });
  // --- Its head: the stove, the bell, the one who teaches. One goes in there, and one goes in small.
  const h = floors > 1 ? 5.1 : 3.05, hx = -w / 2 + hw / 2, zf = -0.75;
  front.door({ at: [hx - 0.35, 0, zf], w: 0.86, ajar: own.alive ? 0.7 : 0.15, pane: true }).hole({ flat: archway(0.5, 0.86, 0, 0), at: [hx + 0.72, 0, zf], deep: 0.7 }).window({ at: [-w / 2, 1.1, zf - 1.8], yaw: -Math.PI / 2, w: 0.6, h: 0.8 }).window({ at: [hx, 1.1, zf - 3.6], yaw: Math.PI, w: 0.6, h: 0.8 });
  if (floors > 1) front.window({ at: [hx - 0.1, 3.4, zf], w: 0.8, h: 1.0, top: 'arch', leaves: true, box: 0.2 }).window({ at: [-w / 2, 3.5, zf - 1.7], yaw: -Math.PI / 2, w: 0.5, h: 0.7 }); else front.hole({ flat: rect(0.5, 0.5, 0, 0, 0.25), at: [hx - 0.35, 2.4, zf], deep: 0.35 });
  front.hole({ flat: archway(1.7, 2.1, 0, 0), at: [hx + hw / 2, 0.1, zf - 1.95], yaw: Math.PI / 2, deep: 0.8 });
  front.raise([{ w: hw, h, d: 3.6, at: [hx, 0, zf - 1.8], round: 0.7, batter: 0.24, worn: 1 }], { more: [ellipsoid(1.25, 0.55, 1.65).at(hx, h - 0.12, zf - 1.8)] });
  b.at([hx + 0.72, 0.02, zf - 0.28], 0, () => { b.slab([[-0.24, 0], [0.24, 0], [0.24, 0.6], [0.15, 0.79], [0, 0.85], [-0.15, 0.79], [-0.24, 0.6]], 0.05, { color: own.dress.cloth[0], kind: 'wood', wear: 0.3, bevel: 0.01 }); b.at([0.15, 0.4, 0.03], 0, () => b.lathe([[0.03, 0], [0.03, 0.02], [0, 0.03]], 8, { color: HUE.brass, kind: 'metal', ghost: true }), Math.PI / 2); });
  if (floors < 2) b.at([hx - 0.35, 2.4, zf - 0.12], 0, () => { b.slab(Array.from({ length: 20 }, (_, k): P2 => [0.27 * Math.cos(k * TAU / 20), 0.27 * Math.sin(k * TAU / 20)]), 0.012, { color: 0x9cc4b0, kind: 'glass', glow: own.alive ? 0.6 : 0, bevel: 0, ghost: true, front: true }); for (const [w2, h2] of [[0.03, 0.52], [0.52, 0.03]] as const) b.at([0, -h2 / 2, 0.02], 0, () => b.box(w2, h2, 0.03, { color: own.dress.door, kind: 'wood', ghost: true })); });
  // Two flues, for the stove draws from both ends. They lean toward each other.
  for (const [x, z, l, s] of [[hx - 0.55, zf - 1.1, 1.5, 0.16], [hx + 0.45, zf - 2.4, 1.15, -0.2]] as const) b.at([x, h + 0.12, z], 0, () => { b.tube(curve([[0, -0.3, 0], [s * 0.3, l * 0.5, 0], [s, l, 0]], 8), 0.095, 9, { color: 0x5b4a40, kind: 'metal', wear: 0.3 }); b.at([s, l + 0.08, 0], 0, () => b.lathe([[0.1, -0.1], [0.11, -0.02], [0.2, 0.02], [0, 0.16]], 10, IRON)); });
  // The bell: three strokes for water.
  b.at([-w / 2 + 0.02 + hw - 0.55, Math.min(2.25, h - 0.7), zf + 0.02], 0, () => { b.tube([[0, 0.3, -0.05], [0, 0.34, 0.34]], 0.022, 6, IRON); b.at([0, 0.3, 0.3], 0, () => { b.lathe([[0.02, 0.02], [0.06, 0], [0.085, -0.09], [0.13, -0.2], [0.12, -0.2], [0.0, -0.05]], 14, { color: HUE.brass, kind: 'metal', wear: 0.15, ghost: true }); b.tube([[0, -0.05, 0], [0, -0.8, 0.02]], 0.01, 4, { color: 0xb08a5a, kind: 'cloth', ghost: true }); }); });
  // --- The class.
  b.at([(x0 + x1) / 2, 0.03, -2.75], 0, () => b.box(x1 - x0, 0.04, 3.2, potting(own)));
  b.at([x0 + 0.35, 0.05, way(0) - 0.55], Math.PI / 2 - 0.15, () => board(b, own, 1.35, 0.85));
  for (let k = 0; k < n; k++) { const age = 0.05 + (k / n) * 0.8; if (k > 0) b.at([x0 + (k + 0.5) * bay, 0.05, way(k + 0.5) + 0.88], 0, () => bench(b, own, bay * 0.92, 0.62 + 0.02 * (k % 2), age, age + 0.1, -1.2)); if (k > 0 && k !== grown) b.at([x0 + (k + 0.5) * bay, 0.05, way(k + 0.5) - 0.85], 0, () => bench(b, own, bay * 0.92, 0.95, age + 0.1, Math.min(1, age + 0.25), -1.0, 1)); }
  // One pupil has not left. They took out the panes for him, one after the other.
  const gx = x0 + (grown + 0.45) * bay, gz = way(grown + 0.5) + 0.05, top = on(grown + 0.5, 0.5)[1]; b.at([gx, 0.05, gz], 0, () => { b.lathe([[0.34, 0], [0.46, 0.5], [0.52, 0.52], [0.52, 0.62], [0.44, 0.62], [0.42, 0.55], [0, 0.55]], 16, { color: HUE.tile, kind: 'terracotta', wear: 0.3 }); b.at([0, 0.5, 0], 0, () => helia(b, top + 1.25, 0.72, { yaw: 0.25, up: own.alive ? 0.35 : 0, past: !own.alive })); });
  own.lived(b, () => { for (const [s, z, r] of [[grown + 0.95, 0.35, 0.3], [grown + 0.05, -0.5, 0.26]] as const) b.at([x0 + s * bay, 0.6, way(s) + z], 0, () => foliage(b, [{ at: [0, 0.4, 0], r }], { leaf: 0.17 })); for (const s of [1.5, n - 1.4]) { const p = on(s, 0.5); b.at([p[0], p[1] - 0.12, p[2]], 0, () => lantern(b, 0.45, 0.85, 1, 6)); } });
  hands(b, own, on, 0.3, n - 0.3, 0.028, 0.13, Math.round(10 + own.design.rich * 16));
  // --- Before it: the wash of the little cans, the bench where one waits for them at five.
  b.at([hx + 0.55, 0.02, zf + 0.42], 0, () => cloakroom(b, own));
  own.extra(b, 0.3, () => { for (let k = 0; k < 4; k++) if (own.alive || k % 2) b.at([x0 + bay * 1.2 + k * 0.42, 0, way(1.4) + 2.5 - 0.03 * k], 0.5 + 0.2 * k, () => b.at([0, 0, 0], 0, () => wateringCan(b, [0x7f9a90, 0xb9583f, 0x4f8f83, 0xc99a4a][k]), 0, 0, 0.75 + 0.13 * k)); });
  own.extra(b, 0.4, () => b.at([x1 - bay * 0.9, 0, way(n) + 2.45], -0.06, () => { planksBench(b, own); }));
  own.lived(b, () => { for (const [x, z, r] of [[x1 + 0.75, -1.2, 0.3], [x1 + 0.6, -0.5, 0.2]] as const) b.at([x, 0, z], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.25 ? 'agave' : 'flower')); }, () => { b.at([x1 - 1.5, 0.02, way(n) + 2.0], 0.1, () => dune(b, 5, 2.2, 0.75)); b.at([hx - 0.3, 0.02, zf + 0.3], 0, () => dune(b, 2.6, 1.6, 0.4)); b.at([x0 + bay * 2, 0.06, way(2)], 0.4, () => dune(b, 3.4, 1.8, 0.6)); });
  b.at([hx, 0, zf - 3.6], Math.PI, () => yard(b, own, hw - 0.4, h - 0.6));
}
function planksBench(b: Builder, own: Own, long = 1.7): void { b.at([0, 0.42, 0], 0, () => b.box(long, 0.07, 0.36, { ...own.wood, bevel: 0.02, soft: true })); for (const s of [-1, 1]) b.at([s * long * 0.36, 0, 0], 0, () => b.box(0.14, 0.42, 0.3, { ...own.wood, bevel: 0.02 })); }

/** A lantern as tall as a house, built around one pupil who was already there. */
function lanternHouse(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, R = Math.min(2.75, w * 0.2), cx = w * 0.06, cz = -R - 0.35, sill = 1.0, eave = floors > 1 ? 6.4 : 4.6, crown = 0.4, n = 18, front = new Shell(b, own);
  const on: Skin = (s, t, out = 0) => { const a = s * TAU, up = t <= 0.6 ? 0 : (t - 0.6) / 0.4, arc = up * 1.18, r = up ? R * (crown + (1 - crown) * Math.cos(arc * (Math.PI / 2) / 1.18)) : R * (1 + 0.03 * Math.sin((t / 0.6) * Math.PI)), y = up ? eave + R * 0.72 * Math.sin(arc * (Math.PI / 2) / 1.18) : lerp(sill, eave, t / 0.6); return [cx + Math.sin(a) * (r + out), y + out * up, cz + Math.cos(a) * (r + out)]; };
  const T = floors > 1 ? [0, 0.12, 0.29, 0.31, 0.45, 0.6, 0.74, 0.87, 1] : [0, 0.17, 0.39, 0.6, 0.76, 0.9, 1], doorHalf = 1.5 / n, ss = cuts(-0.5, 0.5, n);
  glaze(b, own, on, ss, T, { heavy: 3, r: 0.065, how: (k, j) => (Math.abs(ss[k] + 0.5 / n) < doorHalf && j < 2 ? 'none' : j === T.length - 2 && k % 4 === 1 ? 'none' : undefined) });
  // Where its two storeys meet, a hoop.
  for (const t of [0.6, ...(floors > 1 ? [0.3] : [])]) { const [, y] = on(0, t); b.at([cx, y, cz], 0, () => b.lathe([[R + 0.02, -0.12], [R + 0.13, -0.08], [R + 0.18, 0.04], [R + 0.05, 0.1]], 40, { color: own.dress.door, kind: 'metal', wear: 0.3 })); }
  // Over the crown, irons without glass: they had begun to raise it a third time, then they let him through.
  const [, cy] = on(0, 1), cage = own.alive ? 1.0 : 0.9, bone: Look = { color: own.dress.door, kind: 'metal', wear: 0.4, ghost: true }, rc = R * crown;
  b.at([cx, cy, cz], 0, () => { b.lathe([[rc - 0.04, -0.08], [rc + 0.1, -0.05], [rc + 0.12, 0.05], [rc, 0.09]], 26, bone); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, bent = !own.alive && k % 3 === 0 ? 0.7 : 0.12, l = k % 4 === 1 ? 0.6 : 1; b.tube(curve([[Math.sin(a) * rc, 0, Math.cos(a) * rc], [Math.sin(a) * (rc + 0.06), cage * 0.5 * l, Math.cos(a) * (rc + 0.06)], [Math.sin(a) * (rc + bent), cage * l, Math.cos(a) * (rc + bent)]], 6), 0.032, 5, bone); } const r = rc + 0.08; b.tube(Array.from({ length: own.alive ? 23 : 13 }, (_, k): P3 => { const a = 0.5 + (k / 26) * TAU; return [Math.sin(a) * r, cage * 0.56, Math.cos(a) * r]; }), 0.026, 5, bone); });
  // --- The ring wall, its porch.
  const ring = carve(0.04, fuse(0.12, cylinder(R + 0.24, sill, 0.1), box(1.75, 2.6, 0.9, 0.18).at(0, 0, R + 0.02)), cylinder(R - 0.22, 5, 0.02).at(0, -0.5, 0), prism(archway(0.98, 1.98, 0, 0), -1.5, 2).at(0, 0, R));
  b.clay(ring.at(cx, 0, cz).uneven(0.03, 0.4, 3, 2).swell((y) => 0.12 * Math.max(0, 1 - y / 0.9), 0.12, 0.12), (_, y) => (y < 0.34 ? own.foot : own.wall), { cell: 0.085, error: 0.009, floor: -0.1, care: 0.8 });
  b.at([cx, 2.52, cz + R + 0.1], 0, () => tileCap(b, 1.9, 0.95, own.dress.roof));
  b.at([cx - 0.44, 0.03, cz + R + 0.1], own.alive ? 1.9 : 0.35, () => b.at([0.44, 0, 0], 0, () => { b.slab([[-0.43, 0], [0.43, 0], [0.43, 1.52], [0.25, 1.82], [0, 1.93], [-0.25, 1.82], [-0.43, 1.52]], 0.055, { color: own.dress.door, kind: 'wood', wear: 0.25, bevel: 0.01 }, [rectangle(0.5, 0.5, 0.03, 0, 1.25), rectangle(0.5, 0.4, 0.03, 0, 0.55)]); }));
  // --- The pupil. When he came through the roof, they changed the roof.
  b.at([cx, 0.03, cz], 0, () => { b.lathe([[0, 0], [R - 0.24, 0], [R - 0.24, 0.03], [0, 0.03]], 30, potting(own)); b.lathe([[1.0, 0], [1.05, 0.34], [0.86, 0.4], [0.82, 0.3], [0, 0.34]], 22, own.wall); b.apart(() => tree(b, cy + 1.7, R * 0.95, { leaves: own.alive ? 1 : 0, thick: 0.24, from: 0.6, lean: 0.02, boughs: 5, flower: 0.08, leaf: 0.36 })); });
  if (own.alive) foliage(b, [{ at: [cx - 0.5, cy + 0.7, cz + 0.6], r: 1.0 }, { at: [cx + 0.7, cy + 0.9, cz - 0.1], r: 0.95 }, { at: [cx, cy + 1.6, cz], r: 0.85 }], { low: 0x3f6a3c, high: 0x86a348, leaf: 0.34, thick: 0.8, flower: 0.06 });
  // Around him the others, who still have a pot, on steps that turn with the wall.
  for (let k = 0; k < 13; k++) { const a = 0.75 + (k / 12) * (TAU - 1.5), r = R - 0.62; b.at([cx + Math.sin(a) * r, 0.05, cz + Math.cos(a) * r], a, () => { const h = 0.32 + 0.09 * k; for (const s of [-1, 1]) bar(b, [s * 0.32, 0, 0], [s * 0.32, h, 0], 0.07, 0.3, { ...own.wood, ghost: true }); b.at([0, h, 0], 0, () => b.box(0.86, 0.05, 0.42, { ...own.wood, ghost: true })); for (const s of [-0.24, 0.2]) b.at([s, h + 0.05, 0.02], Math.PI, () => (own.alive && (k + (s > 0 ? 1 : 0)) % 3 === 0 ? child(b, { r: 0.12, pot: b.pick(CLAY), mood: b.pick(['awake', 'asking'] as const) }) : seedling(b, 0.13, 0.1 + k * 0.06, b.pick(CLAY), own.alive))); }); }
  // A ladder that turns with the glass, for the panes one washes on Mondays.
  { const a = 0.155, [x, y, z] = on(a, floors > 1 ? 0.31 : 0.6, 0.12), yaw = a * TAU; b.at([x, 0, z], yaw, () => { for (const s of [-1, 1]) bar(b, [s * 0.2, 0, 0.75], [s * 0.18, y + 0.35, 0.02], 0.06, 0.06, own.wood); for (let k = 1; k < y / 0.3; k++) { const f = (k * 0.3) / (y + 0.35); b.tube([[-0.19, k * 0.3, lerp(0.75, 0.02, f)], [0.19, k * 0.3, lerp(0.75, 0.02, f)]], 0.02, 5, own.wood); } }); }
  hands(b, own, on, -0.3, -0.05, 0.035, 0.1, 9); hands(b, own, on, 0.05, 0.3, 0.035, 0.1, 9);
  own.lived(b, () => { b.lamp([cx, sill + 1.5, cz + 0.9], 6, 1.2); b.lamp([cx, eave - 0.5, cz], 6, 1.1); own.extra(b, 0.4, () => bulbs(b, [on(-0.25, 0.6, 0.18), on(-0.12, 0.6, 0.2), on(0, 0.6, 0.2), on(0.12, 0.6, 0.2), on(0.25, 0.6, 0.18)], own, 0.2)); });
  // --- To the left, where one pots; its roof comes down to where one can lay a tile without a ladder.
  const lw = cx - R - 0.1 + w / 2 + 0.3, lx = -w / 2 + lw / 2, zf = -1.1, d = 3.4, hf = 2.35;
  front.hole({ flat: archway(Math.min(1.9, lw * 0.5), 1.95, 0, 0, 0.5), at: [lx - lw * 0.1, 0.0, zf], deep: 1.6 }).window({ at: [-w / 2, 1.1, zf - 1.7], yaw: -Math.PI / 2, w: 0.55, h: 0.7 }).window({ at: [lx, 1.0, zf - d], yaw: Math.PI, w: 0.6, h: 0.8 });
  front.raise([{ w: lw, h: hf - 0.36, d, at: [lx, 0, zf - d / 2], round: 0.3, batter: 0.16 }], { more: [prism(outline([[-d / 2 + 0.05, hf - 0.2], [d / 2 - 0.05, hf - 0.4], [d / 2 - 0.05, hf - 0.3], [-d / 2 + 0.25, hf + 0.82], [-d / 2 + 0.05, hf + 0.82]]), -lw / 2 + 0.1, lw / 2 - 0.1, 0.05).at(lx, 0, zf - d / 2, Math.PI / 2 + Math.PI)] });
  b.at([lx - 0.08, hf + 1.05, zf - d + 0.2], 0, () => tiles(b, lw + 0.12, d + 0.35, 1.35, own.dress.roof === HUE.copper ? HUE.tile : own.dress.roof));
  b.at([lx - lw * 0.1, 0.02, zf - 0.7], 0, () => { b.at([0, 0, -0.35], 0, () => bench(b, own, 1.5, 0.82, 0.05, 0.7, 0)); own.lived(b, () => b.lamp([0, 1.6, 0], 4, 0.8)); });
  b.at([lx + lw * 0.32, 0, zf + 0.3], 0.1, () => cloakroom(b, own, 4));
  own.extra(b, 0.35, () => { for (let k = 0; k < 5; k++) b.at([-w / 2 + 0.42, 0.24 * k, zf + 0.42], b.random() * 6, () => b.lathe([[0.2, 0], [0.27, 0.3], [0.31, 0.31], [0.31, 0.38], [0.26, 0.38]], 14, { color: tinted(b, HUE.tile, 0.12), kind: 'terracotta', wear: 0.3 })); });
  // --- To the right, the nursery of the nursery: beds under lids, each propped by what was at hand.
  const rx = cx + R + 0.45, rw = w / 2 - rx, beds = Math.max(1, Math.round(rw / 1.5)); for (let k = 0; k < beds; k++) { const bw = rw / beds - 0.18, open = own.alive ? [0.75, 0.3, 0.55][k % 3] : [0.1, 0.9, 0][k % 3]; b.at([rx + (k + 0.5) * (rw / beds), 0, -1.25 - 0.4 * (k % 2)], 0.04 * (k % 2 ? 1 : -1), () => { for (const [x, z, ww, dd, hh] of [[0, 0.62, bw, 0.14, 0.42], [0, -0.75, bw, 0.14, 0.72], [-bw / 2, -0.06, 0.14, 1.5, 0.5], [bw / 2, -0.06, 0.14, 1.5, 0.5]] as const) b.at([x, 0, z], 0, () => b.box(ww, hh, dd, { color: own.foot.color, kind: 'brick', wear: 0.25 })); b.at([0, 0.3, -0.06], 0, () => b.box(bw - 0.1, 0.03, 1.3, { color: own.alive ? 0x4a2f20 : 0xb08a5c, kind: 'sand', ghost: true })); if (own.alive) for (let i = 0; i < 9; i++) { const p: P3 = [((i % 3) - 1) * bw * 0.28, 0.32, Math.floor(i / 3) * 0.38 - 0.45]; for (let q = 0; q < 5; q++) b.blade(p, q * 1.25 + i, 0.5, 0.2, 0.12, 0.8, HUE.leaf, HUE.young, 3); }
    const c = Math.cos(open + 0.2), s = Math.sin(open + 0.2); glaze(b, own, (u, t, out = 0) => [u * bw, 0.74 + (1 - t) * 1.45 * s * (open > 0.05 ? 1 : -0.6) + out, -0.75 + (1 - t) * 1.45 * c], [-0.5, 0, 0.5], [0, 0.5, 1], { heavy: 1, r: 0.03, fine: 1 }); if (open > 0.2) bar(b, [bw * 0.42, 0.42, 0.55], [bw * 0.42, 0.74 + 1.4 * s, -0.75 + 1.4 * c], 0.035, 0.035, own.wood); }); }
  own.lived(b, () => { b.at([rx + rw * 0.5, 0, -3.2], 0, () => pot(b, 0.36, 0.6, HUE.tile, 'agave')); b.at([rx + 0.1, 0, -0.35], 0.6, () => wateringCan(b)); }, () => { b.at([cx + 0.2, 0.02, -0.1], 0, () => dune(b, 3, 1.8, 0.5)); b.at([rx + rw * 0.4, 0.02, -0.4], 0.2, () => dune(b, 3.6, 2.2, 0.6)); });
  b.at([lx, 0, zf - d], Math.PI, () => yard(b, own, lw - 0.5, hf - 0.1));
}

/** One wall that keeps the warmth of the day, three classes that lean on it; one changes class when one touches the glass. */
function classes(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, sw = 2.3, room = w - sw + 0.2, zb = -4.4, front = new Shell(b, own);
  const share = [0.28, 0.33, 0.39], tall = [2.15, 3.15, 4.35], eave = [0.95, 1.5, 2.15], deep = [2.0, 2.6, 3.3], sill = [0.3, 0.5, 0.75], doors: [number, number][] = [[0.5, 0.92], [0.64, 1.4], [0.84, 1.98]];
  let x = -w / 2; const rooms = share.map((s, k) => { const from = x; x += s * room; return { from, to: x, k }; });
  // --- The wall: as thick as a loaf, waved so that it stands alone, a step at each class.
  const ribbon = (from: number, to: number, h: number) => { const line = Array.from({ length: 15 }, (_, i): P2 => { const u = lerp(from, to, i / 14); return [u, -(zb - 0.35 + 0.13 * Math.sin(u * 2.1))]; }); return prism(outline([...line.map(([u, v]): P2 => [u, v - 0.34]), ...line.reverse().map(([u, v]): P2 => [u, v + 0.34])]), -0.1, h, 0.1).at(0, 0, 0, 0, -Math.PI / 2); };
  b.clay(fuse(0.08, ...rooms.map((r) => ribbon(r.from, r.to + 0.1, tall[r.k] + 0.32)), ...rooms.map((r) => box(0.75, tall[r.k] + 1.0, 0.72, 0.14).at(lerp(r.from, r.to, 0.72), 0, zb - 0.55))).swell((y) => 0.16 * Math.max(0, 1 - y / 3), 0.16, 0.16).uneven(0.04, 0.5, 6, 2), (_, y) => (y < 0.45 ? own.foot : own.wall), { cell: 0.105, error: 0.012, floor: -0.1, care: 0.8 });
  for (const r of rooms) b.at([lerp(r.from, r.to, 0.72), tall[r.k] + 0.98, zb - 0.55], 0, () => { b.lathe([[0.46, 0], [0.5, 0.05], [0.42, 0.12], [0.3, 0.12], [0.28, 0.02]], 14, { color: own.dress.foot, kind: 'stone', wear: 0.3 }); for (const s of [-0.1, 0.1]) b.at([s * 1.3, 0.05, 0], 0, () => b.lathe([[0.1, 0], [0.11, 0.42], [0.14, 0.46], [0.09, 0.46]], 10, { color: tinted(b, HUE.tile, 0.1), kind: 'terracotta', wear: 0.3 })); });
  // --- The classes.
  for (const { from, to, k } of rooms) {
    const long = to - from - 0.1, x0 = from + 0.05, z0 = zb + deep[k], top = tall[k], foot = sill[k], [dw, dh] = doors[k], dx = x0 + long * (k === 1 ? 0.7 : 0.32), n = Math.max(4, Math.round(long / 0.5));
    // Its glass stands up as high as a pupil of that class, then bends back to the wall.
    const on: Skin = (s, t, out = 0) => { const u = Math.max(0, (t - 0.3) / 0.7), bow = Math.sin((u * Math.PI) / 2) ** 0.92; return [x0 + s * long, t < 0.3 ? lerp(foot, eave[k], t / 0.3) : eave[k] + (top - eave[k]) * bow + out * 0.8, (t < 0.3 ? z0 : z0 - (deep[k] - 0.05) * (1 - Math.cos((u * Math.PI) / 2)) ** 0.72) + out * (1 - u * 0.6)]; };
    const lift = own.alive ? [0.7, 0, 0.5][k] : 0, ts = [0, 0.3, 0.5, 0.68, 0.84, 1], ss = cuts(0, 1, n), at = (s: number) => x0 + s * long, inDoor = (c: number) => at(ss[c + 1]) > dx - dw / 2 && at(ss[c]) < dx + dw / 2;
    glaze(b, own, on, ss, ts, { heavy: n, r: 0.055, how: (c, j) => (inDoor(c) && j === 0 ? 'none' : lift && j === 3 && c % 2 ? 'none' : undefined) });
    if (lift) for (let c = 1; c < n; c += 2) { const [, hy, hz] = on(ss[c], ts[4]), up: Skin = (s, t, out = 0) => { const [px, py, pz] = on(s, t, out), dy = py - hy, dz = pz - hz; return [px, hy + 0.04 + dy * Math.cos(lift) + dz * Math.sin(lift), hz + dz * Math.cos(lift) - dy * Math.sin(lift)]; }; glaze(b, own, up, [ss[c] + 0.004, ss[c + 1] - 0.004], [ts[3], ts[4]], { heavy: 1, r: 0.026 }); }
    // Gables.
    for (const [s, way] of [[0, -1], [1, 1]] as const) if (!(k < 2 && s === 1)) { const gable: Skin = (u, t, out = 0) => { const p = on(s, lerp(0.0, 0.98, way > 0 ? u : 1 - u)); return [p[0] + way * out, lerp(foot, p[1], t), p[2]]; }; glaze(b, own, gable, way > 0 ? [0.02, 0.31, 0.5, 0.75, 1] : [0, 0.25, 0.5, 0.69, 0.98], [0, 0.5, 1], { heavy: 4, r: 0.04, fine: 2 }); }
    else { const gable: Skin = (u, t, out = 0) => { const p = on(1, lerp(0, 0.98, u)); return [p[0] + out, lerp(foot, p[1], t), p[2]]; }; glaze(b, own, gable, [0, 0.31, 0.65, 1], [0, 1], { heavy: 3, r: 0.035 }); }
    // The low wall, and in it the door of that class.
    const body = [box(long + 0.12, foot, 0.32, 0.08).at((from + to) / 2, 0, z0), box(0.3, foot, deep[k], 0.08).at(to - 0.08, 0, zb + deep[k] / 2), ...(k ? [] : [box(0.3, foot, deep[k], 0.08).at(from + 0.1, 0, zb + deep[k] / 2)]), box(dw + 0.42, dh + 0.24, 0.44, 0.1).at(dx, 0, z0 + 0.03)];
    b.clay(carve(0.03, fuse(0.05, ...body), prism(archway(dw, dh, 0, 0), -1, 1).at(dx, 0, z0)).uneven(0.022, 0.35, 3 + k, 2).swell((y) => 0.06 * Math.max(0, 1 - y / 0.5), 0.06, 0.06), (_, y) => (y < 0.2 ? own.foot : own.wall), { cell: 0.075, error: 0.008, floor: -0.1, care: 0.8 });
    const leaf: Look = { color: [own.dress.cloth[0], mix(own.dress.cloth[0], own.dress.door, 0.5), own.dress.door][k], kind: 'wood', wear: own.alive ? 0.22 : 0.5, bevel: 0.01 }, r = dw / 2 - 0.03;
    b.at([dx - r, 0.02, z0 + 0.1], own.alive ? [1.2, 0.5, 2.0][k] : [0.05, 0.9, 0.2][k], () => b.at([r, 0, 0], 0, () => { b.slab([[-r, 0], [r, 0], [r, dh - r], ...Array.from({ length: 7 }, (_, i): P2 => { const a = (i / 6) * Math.PI; return [Math.cos(a) * r, dh - r + Math.sin(a) * r - 0.03]; }), [-r, dh - r]], 0.045, leaf); b.at([r * 0.7, dh * 0.45, 0.03], 0, () => b.lathe([[0.025, 0], [0.028, 0.015], [0, 0.028]], 8, { color: HUE.brass, kind: 'metal', ghost: true }), Math.PI / 2); }));
    b.at([dx, 0, z0 + 0.5], 0, () => b.box(dw + 0.3, 0.05, 0.4, { color: HUE.pale, kind: 'stone', bevel: 0.02, soft: true, wear: 0.3 }));
    // Inside.
    b.at([(from + to) / 2, 0.02, zb + deep[k] / 2], 0, () => b.box(long, 0.04, deep[k] - 0.1, potting(own)));
    const age = [0.08, 0.38, 0.75][k], size = [1, 1.15, 1.5][k];
    b.at([(from + to) / 2, 0.05, zb + 0.45], 0, () => bench(b, own, long * 0.86, [0.7, 0.95, 1.15][k], age, age + 0.15, 0, 2)); if (k) b.at([(from + to) / 2 + (k === 1 ? -0.5 : 0.55), 0.05, zb + deep[k] - 0.8], 0, () => b.at([0, 0, 0], 0, () => bench(b, own, (long * 0.5) / size, 0.4, age, age + 0.2, Math.PI, 2), 0, 0, size));
    if (own.alive) b.lamp([(from + to) / 2, eave[k] + 0.3, zb + deep[k] * 0.5], 4.5, 1);
    hands(b, own, on, 0.05, 0.95, 0.09, 0.24, 5 + Math.round(own.design.rich * 5));
    // One has grown since Monday.
    if (k === 2) { const s = 0.7; b.at([at(s), 0.05, zb + 1.5], 0, () => { b.lathe([[0.3, 0], [0.4, 0.44], [0.46, 0.46], [0.46, 0.55], [0, 0.5]], 14, { color: HUE.tile, kind: 'terracotta', wear: 0.3 }); b.at([0, 0.45, 0], 0, () => helia(b, 2.15, 0.5, { yaw: 0.2, up: 0.4, past: !own.alive })); }); }
  }
  // --- The stove, at the warm end, with its room over it for the one who keeps it going.
  const hx = w / 2 - sw / 2, h = floors > 1 ? 5.5 : 3.1, zf = -1.35, d = 3.9;
  front.door({ at: [hx - 0.1, 0, zf], w: 0.8, ajar: own.alive ? 0.4 : 0.1 }).window({ at: [w / 2, 1.1, zf - 1.7], yaw: Math.PI / 2, w: 0.55, h: 0.75 }).window({ at: [hx, 1.2, zf - d], yaw: Math.PI, w: 0.5, h: 0.6 }); if (floors > 1) front.window({ at: [hx, 3.45, zf], w: 0.75, h: 1.0, top: 'arch', leaves: true, box: 0.2 }).window({ at: [w / 2, 3.5, zf - 2], yaw: Math.PI / 2, w: 0.5, h: 0.7 });
  front.raise([{ w: sw, h, d, at: [hx, 0, zf - d / 2], round: 0.42, batter: 0.2, parapet: [0.3, 0.32], worn: 1 }], { more: [box(0.7, h + 1.3, 0.7, 0.14).at(hx + 0.3, 0, zf - d + 0.4)] }); b.at([hx + 0.3, h + 1.28, zf - d + 0.4], 0, () => b.lathe([[0.4, 0], [0.46, 0.06], [0.38, 0.15], [0.24, 0.15], [0.22, 0.02]], 14, { color: own.dress.foot, kind: 'stone', wear: 0.3 }));
  // On the jamb they mark how tall they were. The last stroke is over the door.
  for (let k = 0; k < 12; k++) b.at([hx - 0.72 + 0.03 * (k % 2), 0.3 + 0.135 * k + 0.03 * Math.sin(k * 5), zf + 0.13 - 0.05 * (0.3 + 0.135 * k) / 2], 0, () => b.slab(rectangle(k % 4 ? 0.12 : 0.2, 0.018), 0.006, { color: HANDS[k % 5], kind: 'plain', bevel: 0, ghost: true, front: true }), 0, b.between(-0.08, 0.08));
  // --- A stool at each door, each for its class; and before the last one, a case, a pot, the road.
  const last = rooms[2], lx = last.from + 0.05 + (last.to - last.from - 0.1) * 0.32, lz = zb + deep[2];
  b.at([lx + 1.05, 0, lz + 0.55], 0.35, () => suitcase(b, 0.56, 0.38, 0.18, 0xa86a3a)); b.at([lx + 1.0, 0.38, lz + 0.55], 0.2, () => (own.alive ? child(b, { r: 0.16, mood: 'awake', look: 0.3, scarf: 0xa83a2c, pot: HUE.tile }) : seedling(b, 0.16, 0.6, HUE.tile, false)));
  own.extra(b, 0.3, () => { b.at([rooms[0].from + 1.7, 0, zb + deep[0] + 0.55], 0.2, () => stool(b, 0.28, 0.14)); b.at([rooms[1].from + 0.6, 0, zb + deep[1] + 0.5], 0, () => stool(b, 0.42, 0.16)); b.at([rooms[1].from + 1.1, 0, zb + deep[1] + 0.55], 0.7, () => wateringCan(b)); });
  b.at([rooms[0].from + 0.95 + (rooms[0].to - rooms[0].from) * 0.3, 0, zb + deep[0] + 0.32], 0, () => { if (own.design.rich > 0.2) b.at([0.45, 0, 0], 0, () => cloakroom(b, own, 3)); });
  own.lived(b, () => { b.at([rooms[0].from + 0.4, 0, zb + deep[0] + 0.9], 0, () => pot(b, 0.3, 0.5, HUE.tile, 'agave')); b.at([hx + 0.75, 0, zf + 0.35], 0, () => pot(b, 0.24, 0.4, HUE.tile, 'flower')); }, () => { b.at([rooms[1].from, 0.02, zb + deep[1] + 0.4], 0, () => dune(b, 5, 2, 0.6)); b.at([hx, 0.02, zf + 0.4], 0, () => dune(b, 2.6, 1.6, 0.45)); });
  b.at([rooms[1].from, 0, zb - 0.85], Math.PI, () => yard(b, own, room * 0.6, 2.0));
}

/** Three schools for those who still have a pot. One leaves when one is taller than the glass. */
export const TYPE: Typology = {
  name: 'Serre', floors: [1, 2], width: [11, 16], deep: 7.5, matters: ['lime', 'adobe', 'stone', 'brick'], dresses: ['gardens', 'petals', 'pistil', 'cliff', 'under'],
  plans: ['La chenille', 'Le grand fanal', 'Les trois classes'],
  draw(b, own) { [caterpillar, lanternHouse, classes][own.plan](b, own); },
};
