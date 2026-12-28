import { tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, outline, prism, rect } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { LEAF_MARK } from '../../architecture/icons';
import { basket, crate, foliage, HUE, jug, lantern, pot, sash, towel, valve } from '../../quarter/fittings';
import { chair, cup, drum, kettle, shade as lampshade, tool, tyre } from '../../quarter/parts-a';
import { cushion } from '../../quarter/parts-b';
import { archStones, footBath } from '../../quarter/parts-C';
import { washing } from '../../quarter/parts-e';
import { pipe } from '../civic';
import type { Own, Typology } from '../design';
import { apron, banked, BRASS, dune, pad, bulbs, damp, ease, IRON, lerp, mix, packing, pour, pump, shade, stains, TAU, wellies, yard, type Shade } from '../land';
import { bar, Shell, stubs } from '../shell';

/** Pumps have always been repainted with what was left of the cloth dyer's red. */
const enamel = (own: Own): number => own.dress.cloth[0];
const TAR = 0x7a685e;
/** Whoever drives has feet too: the second pump gives water, and somebody has put a bench before it. */
function footStop(b: Builder, own: Own, long = 1.5): void {
  footBath(b, long, 0.56, 0.34);
  if (!own.alive) b.at([0, 0.2, 0.28], 0, () => b.box(long - 0.16, 0.06, 0.4, { color: 0xcfa06a, kind: 'sand', ghost: true }));
  b.at([0, 0, -0.34], 0, () => { for (const s of [-1, 1]) b.at([s * long * 0.36, 0, 0], 0, () => b.box(0.2, 0.4, 0.3, { color: HUE.pale, kind: 'stone', bevel: 0.03, soft: true })); b.at([0, 0.4, 0], 0, () => b.box(long + 0.16, 0.07, 0.36, { ...own.wood, bevel: 0.02, soft: true })); });
  own.lived(b, () => {
    own.extra(b, 0.2, () => b.at([-long * 0.26, 0.47, -0.34], 0.06, () => cushion(b, 0.44, 0.34, 0.09, own.dress.cloth[0], HUE.chevron)));
    own.extra(b, 0.35, () => b.at([long * 0.36, 0.47, -0.2], 0.1, () => towel(b, 0.3, 0.42, HUE.linen, own.dress.cloth[0])));
  });
  // Somebody has gone home with bare roots.
  b.at([long * 0.62, 0.01, 0.42], -0.5, () => wellies(b, 0x6a4128, 0.95));
}
/** Everything one is sold without leaving the seat, in a room two metres deep. `w` and `h` of its opening, its back at -deep. */
function shop(b: Builder, own: Own, w: number, h: number, deep: number): void {
  const wood: Look = { ...own.wood, ghost: true }, tins = [0xa83a2c, 0x3f8f83, 0xd9a441, 0x56697f, 0xe6d6bd];
  b.at([0, 0.01, -deep / 2], 0, () => b.box(w, 0.03, deep, { color: 0x8a6a50, kind: 'wood', wear: 0.3, ghost: true }));
  for (const y of [0.62, 1.12, 1.6]) b.at([-w * 0.1, y, -deep + 0.2], 0, () => { b.box(w * 0.72, 0.04, 0.32, wood); own.lived(b, () => { let x = -w * 0.32; while (x < w * 0.32) { const r = b.between(0.05, 0.1), hi = b.between(0.12, 0.3); if (b.random() < 0.35 + 0.6 * own.design.rich) b.at([x + r, 0.04, b.between(-0.04, 0.06)], 0, () => b.lathe([[r, 0], [r, hi], [r * 0.5, hi + 0.02], [0, hi + 0.02]], 9, { color: tinted(b, b.pick(tins), 0.1), kind: 'metal', wear: 0.2, ghost: true })); x += r * 2 + b.between(0.01, 0.1); } }, () => { if (y > 1) b.at([w * 0.1, 0.04, 0], 0, () => b.lathe([[0.08, 0], [0.08, 0.2], [0, 0.21]], 9, { color: 0x9a7a5c, kind: 'metal', wear: 0.5, ghost: true })); }); });
  for (const x of [-w * 0.46, w * 0.26]) bar(b, [x, 0, -deep + 0.2], [x, 1.9, -deep + 0.2], 0.07, 0.07, wood);
  // A counter, its till, the cup of whoever has just gone out.
  b.at([w * 0.2, 0, -deep * 0.42], -0.12, () => { b.box(w * 0.5, 0.78, 0.4, { color: own.dress.door, kind: 'wood', wear: 0.25, bevel: 0.02 }); b.at([0, 0.78, 0], 0, () => b.box(w * 0.56, 0.05, 0.5, { ...own.wood, wear: 0.05 })); own.lived(b, () => { b.at([-w * 0.12, 0.83, 0], 0.2, () => jug(b, 0.24, 0x9a9088)); b.at([w * 0.12, 0.83, 0.02], 0, () => crate(b, 0.34, 0.24, 0.16, () => foliage(b, [{ at: [0, 0.04, 0], r: 0.14 }], { leaf: 0.09 }))); }); });
  own.lived(b, () => { b.at([-w * 0.1, h - 0.02, -deep * 0.45], 0, () => lampshade(b, 0.34, 0.22, 0x3f5a50, 0.95)); });
}
/** A square of glass with small panes, which has already had stones. */
function glazing(b: Builder, own: Own, w: number, h: number, bars: [number, number]): void {
  sash(b, w, h, { frame: own.dress.door, bars, lit: own.alive ? 0.5 : 0 });
  if (!own.alive) for (const [x, y, r] of [[-0.2, 0.62, 0.13], [0.27, 0.3, 0.1]] as const) b.at([x * w, y * h, 0.014], b.random(), () => b.slab(Array.from({ length: 9 }, (_, k): P2 => { const a = (k / 9) * TAU, q = r * (k % 2 ? 0.5 : 1.2); return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.004, { color: 0x1c1514, kind: 'plain', bevel: 0, ghost: true, front: true }));
}
const mark = (b: Builder, color: number, size: number): void => { for (const part of LEAF_MARK) b.slab(part.map(([x, y]) => [x * size, y * size]), 0.008, { color, kind: 'plain', bevel: 0, ghost: true, front: true, wear: 0.3 }); };

/** One trunk of steel, one leaf that leans on nothing, and a long low cabin that lives in its shade. */
function folded(b: Builder, own: Own): void {
  const { width: w, floors, rich } = own.design, tx = -w * 0.33, z0 = -2.35, tail = -1.35, reach = w * 0.5 + 0.25 - tx;
  b.at([w * 0.02, 0, -1.9], 0, () => apron(b, w * 0.98, 5.4, 0.07, TAR, own.alive));
  stains(b, [[-w / 2 - 0.5, 0.02, 0.95], [-w * 0.34, 0.07, 0.2], [-w * 0.1, 0.07, -0.55], [w * 0.17, 0.07, -0.95]], own.alive ? 34 : 26);
  // --- The trunk: cut out of the plates of a ship, its eye where the lifting hook went.
  const eye = ellipsoid(0.27, 0.37, 2).at(-0.2, 3.42, 0, 0, 0, 0.35), body = prism(outline([[-0.34, -0.2], [0.36, -0.2], [0.3, 0.9], [0.31, 1.7], [0.46, 2.5], [0.86, 3.2], [1.6, 3.82], [2.7, 4.16], [2.7, 4.32], [1.5, 4.4], [0.2, 4.44], [-0.75, 4.42], [-1.0, 4.1], [-0.93, 3.5], [-0.66, 2.75], [-0.4, 1.95], [-0.28, 1.0]]), -0.21, 0.21, 0.1);
  const ivory = own.dress.cloth[1], rust = mix(0x9a5a34, own.dress.wood, 0.25);
  b.at([tx, 0, z0], 0, () => {
    b.clay(fuse(0.02, carve(0.05, body.swell((y) => 0.1 * Math.max(0, 1 - y / 1.4), 0.1, 0.1), eye)).uneven(0.012, 0.5, 5), (x, y) => ({ color: y < 1.75 + 0.12 * Math.sin(x * 9) ? ivory : y < 1.98 + 0.1 * Math.sin(x * 9) ? enamel(own) : rust, kind: 'metal', wear: (own.alive ? 0.14 : 0.36) + (y > 2 ? 0.12 : 0) }), { cell: 0.08, error: 0.009 });
    b.at([0.02, 0, 0], 0, () => b.box(1.15, 0.34, 1.0, { color: HUE.pale, kind: 'stone', wear: 0.2, bevel: 0.07, soft: true }, 0.12));
    for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.5; b.at([-0.2 + Math.sin(a) * 0.42, 3.42 + Math.cos(a) * 0.52, 0.205], 0, () => b.lathe([[0.035, 0], [0.026, 0.02], [0, 0.026]], 6, { ...IRON, fine: true }), Math.PI / 2); }
  });
  // --- The leaf: folded down on the side of the road, open toward its tip.
  const leaf: Shade = {
    mid: (s) => [tx + lerp(tail, reach, s), 4.46 + 0.3 * Math.sin(ease(s, 0, 0.9) * Math.PI) + 1.45 * ease(s, 0.5, 1.12), z0 - 0.3 * ease(s, 0.6, 1)],
    wide: (s, side) => (side > 0 ? 2.75 : 2.1) * Math.sin(Math.min(1, 0.03 + s * 2.3) * Math.PI * 0.5) ** 0.75 * Math.max(0, 1 - Math.max(0, (s - 0.36) / 0.64) ** 1.35) + 0.004,
    lift: (s, side) => (side > 0 ? lerp(-0.72, 0.3, ease(s, 0.32, 0.95)) : lerp(0.12, 0.3, s)),
    sweep: 0.12,
  };
  const on = shade(b, leaf, { veins: 11, alive: own.alive, gone: own.alive ? [] : [[4, 1], [7, -1]], mended: own.alive ? [[4, 1]] : [], rib: 0.17 });
  own.extra(b, 0.3, () => bulbs(b, [on(0.16, 0.94, -0.06), on(0.38, 0.95, -0.06), on(0.6, 0.95, -0.06), on(0.8, 0.9, -0.06)], own, 0.2));
  // --- What the leaf drinks goes down by the trunk, to the second pump.
  const p1 = w * 0.165, p2 = w * 0.33, blue: Look = { color: HUE.water, kind: 'metal', wear: own.alive ? 0.2 : 0.42 };
  pipe(b, [[tx + 0.02, 2.2, z0 + 0.36], [tx + 0.02, 0.44, z0 + 0.42], [tx + 0.62, 0.2, z0 + 0.44], [p2, 0.2, z0 + 0.44], [p2, 0.3, z0 + 0.2]], 0.075, blue);
  b.tube(curve([[tx + 1.3, 4.2, z0 + 0.32], [tx + 0.62, 3.6, z0 + 0.33], [tx + 0.2, 2.9, z0 + 0.34], [tx + 0.03, 2.4, z0 + 0.36], [tx + 0.02, 2.15, z0 + 0.36]], 16), 0.075, 12, blue);
  b.at([tx + 0.02, 1.25, z0 + 0.42], 0, () => valve(b, 0.2, 0.2));
  // --- The island and those who stand on it.
  b.at([(p1 + p2) / 2, 0.06, z0 + 0.12], 0, () => b.box(p2 - p1 + 1.5, 0.14, 1.06, { color: 0xc9b797, kind: 'stone', wear: 0.25, bevel: 0.05, soft: true }, 0.5));
  b.at([p1, 0.2, z0 + 0.1], 0.04, () => pump(b, own, enamel(own)));
  b.at([p2, 0.2, z0 + 0.1], -0.06, () => pump(b, own, enamel(own), { hot: false, hose: [[0.62, 1.1, 0.06], [0.98, 0.9, 0.2], [1.06, 0.55, 0.36]] }));
  if (!own.alive) { b.at([p1, 0.1, z0 + 0.35], 0, () => banked(b, 0.75, 0.6)); b.at([p2, 0.1, z0 + 0.2], 0, () => banked(b, 0.6, 0.4)); }
  b.at([p2 + 1.35, 0.06, z0 + 0.35], 0, () => { b.tube([[-0.3, 0.72, 0.1], [-0.28, 0.55, 0.16], [-0.26, 0.42, 0.24]], 0.03, 7, BRASS); footStop(b, own); if (own.alive) b.tube([[-0.26, 0.42, 0.24], [-0.25, 0.3, 0.27]], 0.016, 5, { color: 0xbfe6e0, kind: 'water', ghost: true }); });
  // --- The cabin. Its right end is as round as a tank, for it was one.
  const cw = w * 0.6, cx = -w / 2 + cw / 2 + 0.1, zc = -4.75, d = 2.7, h = 2.62, R = d / 2, bay = Math.min(2.6, cw * 0.32), bx = cx + cw * 0.02, front = new Shell(b, own), end = cx + cw / 2 - R + 0.2;
  front.hole({ flat: rect(bay, 2.0, 0, 1.0, 0.06), at: [bx, 0.02, zc], deep: 2.1, flare: 0.04 });
  const wx = cx - cw * 0.31, ww = Math.min(1.7, cw * 0.21);
  front.hole({ flat: rect(ww, 0.95, 0, 0.475, 0.05), at: [wx, 1.0, zc], deep: 0.4, flare: 0.06 }).then(() => b.at([wx, 1.0, zc - 0.22], 0, () => glazing(b, own, ww + 0.04, 0.99, [Math.max(2, Math.round(ww / 0.42)), 2])));
  front.door({ at: [cx + cw * 0.29, 0, zc], top: 'plain', w: 0.8, pane: true }).window({ at: [cx - cw * 0.2, 1.05, zc - d], yaw: Math.PI, w: 0.6, h: 0.8 }).window({ at: [cx + cw * 0.24, 1.2, zc - d], yaw: Math.PI, w: 0.4, h: 0.5 }).window({ at: [-w / 2 + 0.1, 1.05, zc - d * 0.55], yaw: -Math.PI / 2, w: 0.55, h: 0.7 });
  if (own.wall.kind === 'plaster') front.coat(box(60, 0.2, 60).at(0, 1.0, 0).uneven(0.012, 0.5, 4), { color: enamel(own), wear: 0.2 + own.design.wear * 0.2 });
  const more = [cylinder(R - 0.06, h, 0.1).at(end, 0, zc - R).swell((y) => 0.06 * Math.max(0, 1 - y / 1.4), 0.06, 0.06)];
  // Behind the counter, a hole one gives the change through to whoever lives behind: the day comes in by it.
  front.hole({ flat: rect(0.62, 0.72, 0, 0.36, 0.06), at: [bx + bay * 0.36, 1.1, zc - d], yaw: Math.PI, deep: 0.95, flare: 0.03 });
  if (floors > 1) { more.push(cylinder(1.12, h + 3.55, 0.1).at(end - 0.1, 0, zc - R - 0.2)); for (const a of [-0.8, 0, 0.8, 2.4]) front.window({ at: [end - 0.1 + Math.sin(a) * 1.12, h + 2.5, zc - R - 0.2 + Math.cos(a) * 1.12], yaw: a, w: 0.62, h: 0.7, top: 'plain', lit: 0.7, pot: a ? 2 : 0.3 }); }
  front.raise([{ w: cw - R, h, d, at: [cx - R / 2, 0, zc - d / 2], round: 0.35, batter: 0.1 }], { more });
  b.at([bx, 0, zc - 0.05], 0, () => shop(b, own, bay, 2.0, 2.0));
  bar(b, [bx - bay / 2 - 0.25, 2.1, zc + 0.02], [bx + bay / 2 + 0.25, 2.12, zc + 0.02], 0.18, 0.2, own.wood);
  // A lip of concrete all around, thin, thrown by somebody who had seen a picture of it: it hangs between its two ends, and a corner has gone.
  const lip = (r: number, y: number, thick: number, look: Look, broken: number) => { const x0 = cx - cw / 2 - r, x1 = end + R + r, mid = zc - R, half = R + r, bite = (x: number) => Math.max(0, broken - (x - x0)) * (0.8 + 0.25 * Math.sin((x - x0) * 23)); b.sheet((u, v) => { const x = lerp(x0, x1, 1 - (1 - u) ** 1.25), over = Math.max(0, x - end), wide = Math.sqrt(Math.max(0.0004, half * half - over * over)), z = lerp(mid + wide - bite(x), mid - wide, v); return [x, y + thick - 0.075 * Math.sin(Math.PI * Math.min(1, (x - x0) / (end - x0))) - 0.03 * (1 - v) + 0.012 * Math.sin(x * 2.3), z]; }, 40, 5, thick, look); };
  lip(0.42, h - 0.12, 0.17, { color: mix(own.wall.color, 0xf4ead4, 0.4), kind: 'plaster', wear: 0.3 }, 0.85);
  lip(0.3, h + 0.05, 0.14, { color: enamel(own), kind: 'plaster', wear: 0.3 }, 0.95);
  for (let k = 0; k < 4; k++) { const x = cx - cw / 2 - 0.3 + k * 0.19; b.tube([[x + 0.1, h - 0.03, zc - 0.35], [x + 0.03, h - 0.04, zc + 0.12 + 0.05 * k], [x - 0.02, h - 0.1 - 0.04 * (k % 2), zc + 0.27 + 0.03 * k]], 0.014, 5, { color: 0x8a4a2c, kind: 'metal', wear: 0.4, ghost: true }); }
  // One cannot see the sky between a roof and a leaf without putting something there: the water of the week, last week's crates.
  const hold: Look = { color: 0x9b938a, kind: 'metal', wear: own.alive ? 0.25 : 0.5 }; if (floors < 2) b.at([end - 0.25, h + 0.1, zc - R - 0.1], 0, () => { for (let k = 0; k < 4; k++) { const a = 0.785 + k * 1.571; b.tube([[Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62], [Math.sin(a) * 0.56, 0.5, Math.cos(a) * 0.56]], 0.045, 6, IRON); } b.at([0, 0.46, 0], 0, () => { b.lathe([[0, 0], [0.76, 0.0], [0.8, 0.06], [0.78, 0.5], [0.8, 0.55], [0.78, 0.6], [0.77, 1.15], [0.8, 1.2], [0.5, 1.4], [0.16, 1.46], [0.16, 1.54], [0, 1.55]], 22, hold, undefined, (_, t) => (t > 0.2 && t < 0.46 ? enamel(own) : own.dress.cloth[1])); }); for (let k = 0; k < 7; k++) b.tube([[-0.18, 0.02 + k * 0.24, 0.83], [0.18, 0.02 + k * 0.24, 0.83]], 0.014, 4, IRON); for (const q of [-0.18, 0.18]) b.tube([[q, -0.02, 0.83], [q, 1.7, 0.83]], 0.018, 4, IRON); });
  pipe(b, [[end - 1.0, h + 0.75, zc - R - 0.1], [end - 1.7, h + 0.75, zc - R - 0.1], [end - 1.7, h - 0.02, zc - R - 0.1]], 0.05, { color: HUE.water, kind: 'metal', wear: 0.25 });
  // The stove was put in after the roof: its pipe goes out by the side, then thinks better of it.
  { const x = cx - cw / 2 - 0.04, z = zc - d * 0.78; b.tube(curve([[x + 0.3, 1.9, z], [x - 0.3, 1.94, z], [x - 0.34, 2.3, z], [x - 0.34, 3.7, z], [x - 0.27, 4.9, z - 0.03]], 18), 0.1, 9, { color: 0x5a4c46, kind: 'metal', wear: 0.35 }); for (const y of [2.5, 3.5, 4.3]) b.at([x - 0.33, y, z], 0, () => b.lathe([[0.1, -0.05], [0.122, 0], [0.1, 0.05]], 9, IRON)); b.at([x - 0.27, 4.98, z - 0.03], 0, () => b.lathe([[0.1, -0.08], [0.25, 0.0], [0.05, 0.14], [0, 0.15]], 11, { color: 0x7a5a48, kind: 'metal', wear: 0.4 }), 0.1, 0.12); b.tube([[x - 0.3, 3.3, z], [x + 0.5, h + 0.1, z + 0.5]], 0.012, 4, IRON); }
  own.extra(b, 0.3, () => { for (const [x, y, z, yaw] of [[0, 0, 0, 0.1], [0.72, 0, 0.1, -0.2], [0.2, 0.31, 0.02, 0.3]] as const) b.at([cx - cw * 0.12 + x, h + 0.13 + y, zc - 0.75 + z], yaw, () => packing(b, 0.6, 0.42, 0.3)); });
  if (floors > 1) b.at([end - 0.1, h + 3.5, zc - R - 0.2], 0, () => { b.lathe([[1.0, 0], [1.42, 0.02], [1.46, 0.1], [1.3, 0.18], [0.5, 0.42], [0, 0.5]], 26, { color: enamel(own), kind: 'metal', wear: 0.25 }); b.tube([[0, 0.45, 0], [0, 1.1, 0]], 0.03, 6, IRON); });
  b.at([wx + ww * 0.5 + 0.62, 1.62, zc + 0.05], 0, () => mark(b, own.dress.foot === 0x6f6058 ? 0x5f7f5c : own.dress.door, 0.62));
  b.at([cx - 0.4, 0, zc - d], Math.PI, () => yard(b, own, cw - R, h - 0.25));
  // --- What has gathered at the foot of the wall.
  own.extra(b, 0.1, () => { for (const [x, y, z, r] of [[0, 0, 0, 0.36], [0.03, 0.22, 0.02, 0.36], [-0.03, 0.44, 0, 0.34]] as const) b.at([-w / 2 + 0.75 + x, 0.03 + y, zc + 0.5 + z], b.random() * 6, () => tyre(b, r, 0.22)); b.at([-w / 2 + 0.72, 0.7, zc + 0.5], 0, () => { own.lived(b, () => foliage(b, [{ at: [0, 0.18, 0], r: 0.34 }, { at: [0.2, 0.05, 0.2], r: 0.22 }], { leaf: 0.17, flower: 0.3 })); }); });
  own.extra(b, 0.4, () => { b.at([bx + bay / 2 + 0.4, 0.03, zc + 0.42], 0, () => drum(b, own.dress.door)); b.at([bx + bay / 2 + 0.92, 0.03, zc + 0.36], 0, () => drum(b, 0xc9973f, { h: 0.6, open: true, r: 0.23 })); });
  for (let k = 0; k < 3; k++) if (rich > 0.25 + k * 0.1) b.at([cx + cw * 0.18, 1.72 - 0.06 * k, zc + 0.03], 0, () => b.at([-0.18 + k * 0.17, 0, 0], 0, () => tool(b, 'wrench', 0.42 - 0.07 * k)));
  // Somebody sits there from one car to the next. The next one has been a long time.
  b.at([p1 - 1.15, 0.07, z0 + 0.25], own.alive ? 0.5 : 0.9, () => { if (own.alive) chair(b, own.dress.door); else b.at([0, 0.17, 0], 0, () => chair(b, own.dress.door), 0, 1.45); });
  own.extra(b, 0.55, () => b.at([p1 - 0.8, 0.07, z0 + 0.6], 0, () => basket(b, 0.17, 0.2, () => foliage(b, [{ at: [0, 0.03, 0], r: 0.14 }], { low: 0x8a5a26, high: 0xcf9440, leaf: 0.1, thick: 1.4 }))));
  own.lived(b, () => { for (const [x, z, r] of [[w * 0.3, -4.6, 0.3], [w * 0.345, -4.1, 0.2]] as const) b.at([x, 0.04, z], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.25 ? 'agave' : 'flower')); b.at([bx + bay / 2 + 0.3, 2.0, zc + 0.05], 0, () => { b.tube([[0, 0.1, -0.02], [0, 0.12, 0.26]], 0.018, 6, IRON); b.at([0, 0.1, 0.24], 0, () => lantern(b, 0.08, 0.8, 1, 5)); }); }, () => { b.at([bx, 0.02, zc + 0.25], 0, () => dune(b, bay * 1.9, 2.0, 0.55)); b.at([w * 0.36, 0.02, -3.9], 0.4, () => dune(b, 5, 2.4, 0.6)); });
}

/** It came on wheels, for one summer. Blocks under it, then a deck, then a kitchen of clay: `long` along x, its front at z = 0. */
function caravan(b: Builder, own: Own, long: number): void {
  const deep = 2.15, y0 = 0.52, h = 2.0, r = 0.78, line = rect(long, h, 0, y0 + h / 2, r), paint = enamel(own), body = own.wall.kind === 'metal' ? own.wall.color : own.dress.cloth[1], band = y0 + 0.62;
  const doorX = long * 0.12, wins: [number, number][] = [[-long * 0.27, 0.95], [long * 0.36, 0.52]];
  const holes = [prism(rect(0.78, 1.72, 0, 0.86, 0.12), -0.09, 1).at(doorX, y0 + 0.08, 0), ...wins.map(([x, w]) => prism(rect(w, 0.62, 0, 0.31, 0.14), -0.12, 1).at(x, y0 + 0.86, 0)), prism(rect(1.0, 0.6, 0, 0.3, 0.14), -0.12, 1).at(-long * 0.1, y0 + 0.88, -deep, Math.PI)];
  b.clay(carve(0.02, prism(line, -deep, 0, 0.3).uneven(0.016, 0.9, 7, 2), ...holes), (x, y, z) => ({ color: y < band + 0.02 * Math.sin(x * 3 + z) ? paint : body, kind: 'metal', wear: (own.alive ? 0.16 : 0.38) + own.design.wear * 0.15 }), { cell: 0.09, error: 0.008, care: 0.7 });
  const seam: Look = { color: mix(body, 0x4a3a30, 0.45), kind: 'metal', wear: 0.2, ghost: true };
  // Hoops where the plates meet, a bright rod between the two paints.
  for (const x of [-long * 0.44 + 0.2, -long * 0.08, long * 0.24]) b.tube([[x, y0 + 0.06, 0.012], [x, y0 + h - 0.32, 0.012], [x, y0 + h - 0.09, -0.08], [x, y0 + h + 0.012, -0.36], [x, y0 + h + 0.012, -deep + 0.36], [x, y0 + h - 0.09, -deep + 0.08], [x, y0 + h - 0.32, -deep - 0.012], [x, y0 + 0.06, -deep - 0.012]], 0.02, 5, seam);
  for (const [x0, x1] of [[-long / 2 + 0.05, doorX - 0.42], [doorX + 0.42, long / 2 - 0.05]] as const) b.tube([[x0, band + 0.02, -0.02], [(x0 + x1) / 2, band + 0.02, 0.018], [x1, band + 0.02, -0.02]], 0.022, 6, { ...BRASS, color: 0xc9bfae });
  for (const [x, w] of wins) b.at([x, y0 + 0.86, -0.1], 0, () => { sash(b, w - 0.02, 0.6, { frame: own.dress.door, bars: [w > 0.7 ? 2 : 1, 1], lit: own.alive ? 0.6 : 0 }); if (own.alive) for (const s of [-1, 1]) b.sheet((u, v) => [s * (w * 0.48 - u * w * 0.24 * (1 - 0.35 * Math.sin(v * 2.6))), 0.57 - 0.5 * v, 0.03 + 0.012 * Math.sin(u * 16)], 7, 5, 0.006, { color: own.dress.cloth[0], kind: 'cloth', ghost: true }); });
  b.at([-long * 0.1, y0 + 0.88, -deep + 0.1], Math.PI, () => sash(b, 0.98, 0.58, { frame: own.dress.door, bars: [2, 1], lit: own.alive ? 0.6 : 0 }));
  b.at([doorX, y0 + 0.08, -0.08], own.alive ? 0 : 0.0, () => { b.box(0.76, 1.7, 0.05, { color: own.dress.door, kind: 'metal', wear: 0.25, bevel: 0.02 }); b.at([0, 1.05, 0.03], 0, () => b.slab(rectangle(0.42, 0.42, 0.08, 0, 0.2), 0.015, { color: HUE.glass, kind: 'glass', glow: own.alive ? 0.55 : 0, bevel: 0.004, front: true, ghost: true })); b.at([0.29, 0.86, 0.04], 0, () => b.lathe([[0.03, 0], [0.035, 0.02], [0, 0.03]], 8, BRASS), Math.PI / 2); });
  // One wheel is still there; for the others, what there was.
  b.at([-long * 0.12, 0.33, -0.18], 0, () => b.at([0, 0, 0], 0, () => tyre(b, 0.33, 0.2), Math.PI / 2));
  for (const x of [-long * 0.4, long * 0.4]) for (const z of [-0.35, -deep + 0.35]) for (let k = 0; k < 3; k++) b.at([x + b.between(-0.04, 0.04), k * 0.19, z], b.between(-0.15, 0.15), () => b.box(0.44, 0.185, 0.3, { color: tinted(b, 0xb8a88e, 0.1), kind: 'stone', bevel: 0.02 }));
  for (const z of [-0.5, -deep + 0.5]) bar(b, [-long / 2 + 0.3, y0 - 0.02, z], [long / 2 - 0.3, y0 - 0.02, z], 0.1, 0.12, IRON);
  bar(b, [long / 2 - 0.4, y0 - 0.03, -deep / 2], [long / 2 + 0.75, y0 - 0.16, -deep / 2], 0.1, 0.1, IRON); b.at([long / 2 + 0.7, 0, -deep / 2], 0, () => bar(b, [0, 0, 0], [0, y0 - 0.18, 0], 0.09, 0.09, own.wood));
  // A roof light, a stove pipe with its hat.
  b.at([long * 0.3, y0 + h - 0.05, -deep * 0.6], 0, () => { b.tube([[0, 0, 0], [0.02, 0.62, 0]], 0.075, 9, { ...IRON, ghost: false }); b.at([0.02, 0.66, 0], 0, () => b.lathe([[0.08, -0.06], [0.17, 0], [0, 0.1]], 10, IRON)); });
  b.at([doorX, 0, 0.08], 0, () => { for (let k = 0; k < 2; k++) b.at([0, 0.18 + k * 0.2, 0.42 - k * 0.27], 0, () => b.box(0.86, 0.05, 0.26, { ...own.wood, bevel: 0.012 })); for (const s of [-1, 1]) bar(b, [s * 0.38, 0, 0.55], [s * 0.38, 0.46, 0.0], 0.05, 0.12, own.wood); });
}
/** Three leaves that float over a dry lake, and under them somebody who meant to leave in September. */
function lilies(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, k = w / 13.5, x1 = w * 0.1 + 1.0, z1 = -2.0, blue: Look = { color: HUE.water, kind: 'metal', wear: own.alive ? 0.2 : 0.42 };
  b.at([w * 0.04, 0, -1.8], 0, () => apron(b, w * 0.94, 5.2, 0.07, TAR, own.alive));
  stains(b, [[-w / 2 - 0.4, 0.02, 1.0], [-w * 0.26, 0.07, 0.35], [-w * 0.02, 0.07, -0.2], [x1 - 0.9, 0.07, -0.65]], own.alive ? 34 : 26);
  // --- One root, three stalks.
  const stalk: Look = { color: mix(0x5f8060, RIND, own.alive ? 0.2 : 0.55), kind: 'metal', wear: own.alive ? 0.18 : 0.4 }, base: P3 = [x1, 0.1, z1];
  let spill: P3 = [x1 + 3, 4, z1 + 2];
  const pads: { at: P3; r: number; tilt: readonly [number, number]; slit: number; thick: number; way: P3 }[] = [
    { at: [x1 + 0.35 * k, 4.15, z1 + 0.1], r: 3.25 * k, tilt: [0.03, 0.07], slit: 2.5, thick: 0.23, way: [x1 + 0.35, 2.2, z1 + 0.05] },
    { at: [x1 - 3.7 * k, 5.7, z1 - 0.75], r: 2.2 * k, tilt: [0.34, -0.1], slit: -2.4, thick: 0.17, way: [x1 - 1.35, 3.0, z1 - 0.3] },
    { at: [x1 + 2.95 * k, 6.75, z1 - 0.7], r: 1.4 * k, tilt: [0.5, -0.22], slit: 2.7, thick: 0.13, way: [x1 + 1.35, 3.1, z1 - 0.35] },
  ];
  for (const [n, { at, r, tilt, slit, thick, way }] of pads.entries()) {
    const from: P3 = [base[0] + (n - 1) * -0.0 + [0, -0.22, 0.24][n], base[1], base[2] - (n ? 0.2 : 0)];
    // The smaller ones pass behind the great one.
    const via: P3[] = n ? [from, [from[0] + (n === 1 ? -0.35 : 0.3), 1.6, from[2] - 0.05], way, [lerp(way[0], at[0], 0.72), lerp(way[1], at[1], 0.5), at[2]], [at[0], at[1] - 0.05, at[2]]] : [from, [from[0] - 0.12, 1.2, from[2]], way, [at[0], at[1] - 0.05, at[2]]];
    b.tube(curve(via, 22), (t) => thick * (1.3 - 0.45 * t + 0.5 * Math.max(0, 0.14 - t) * 4) + (t > 0.93 ? (t - 0.93) * 1.6 : 0), 12, stalk);
    for (const t of [0.3, 0.62]) { const line = curve(via, 40), p = line[Math.round(t * 40)], q = line[Math.round(t * 40) + 1]; b.tube([p, q], thick * 1.32, 12, { ...IRON, ghost: true }); }
    b.at(at, 0, () => { const on = pad(b, r, { alive: own.alive, slit, tilt, ribs: n ? 11 : 15, spout: n ? undefined : SPOUT }); if (!n) own.extra(b, 0.3, () => bulbs(b, [-1.35, -0.75, -0.1, 0.4].map((a) => on(a, 0.985, -0.03)), own, 0.18));
      // All that falls on it finds the fold of its rim: two rivets, a stain, and the bath under it.
      if (!n) { for (const s of [-1, 1]) { const p = on(SPOUT + s * 0.12, 0.86, 0.01); b.at(p, 0, () => b.lathe([[0.03, 0], [0.024, 0.014], [0, 0.02]], 7, BRASS)); } const lip = on(SPOUT, 1, -0.01); spill = [at[0] + lip[0], at[1] + lip[1], at[2] + lip[2]]; } });
  }
  b.clay(fuse(0.12, ellipsoid(1.5, 0.3, 1.0).at(x1, 0.06, z1 - 0.05), ellipsoid(0.75, 0.55, 0.6).at(x1, 0.12, z1 - 0.12)).uneven(0.03, 0.4, 3, 2), { color: 0xc9b797, kind: 'stone', wear: 0.2 }, { cell: 0.1, error: 0.012, floor: 0 });
  // --- Pumps back to back with the root, and the bath where the leaf pours.
  b.at([x1 - 1.05, 0.2, z1 + 0.42], -0.1, () => pump(b, own, enamel(own), { side: -1 }));
  b.at([x1 + 0.98, 0.2, z1 + 0.42], 0.14, () => pump(b, own, enamel(own), { hot: false, hose: [[0.6, 1.1, 0.05], [0.95, 0.75, 0.15], [1.15, 0.35, 0.3], [1.35, 0.2, 0.5]] }));
  b.at([x1 - 1.05, 0.06, z1 + 0.42], -0.1, () => b.box(1.0, 0.15, 0.8, { color: 0xc9b797, kind: 'stone', wear: 0.25, bevel: 0.04, soft: true }, 0.2)); b.at([x1 + 0.98, 0.06, z1 + 0.42], 0.14, () => b.box(1.0, 0.15, 0.8, { color: 0xc9b797, kind: 'stone', wear: 0.25, bevel: 0.04, soft: true }, 0.2));
  const bathX = spill[0] + 0.1, bathZ = spill[2] + 0.12; b.at([bathX + 0.1, 0.074, bathZ + 0.05], 0, () => (own.alive ? damp(b, 2.7, 1.9) : undefined)); b.at([bathX, 0.06, bathZ - 0.22], -0.35, () => footStop(b, own, 1.5));
  if (own.alive) pour(b, spill, [spill[0] + 0.05, 0.4, spill[2] + 0.1]);
  if (!own.alive) { b.at([x1 - 1.05, 0.08, z1 + 0.6], 0, () => banked(b, 0.75, 0.6)); b.at([x1 + 0.98, 0.08, z1 + 0.5], 0, () => banked(b, 0.6, 0.4)); }
  // --- The caravan, and the kitchen that was built against it.
  const long = Math.min(5.4, w * 0.4), kitchen = 2.3, xc = -w / 2 + kitchen + long / 2 + 0.05, zc = -3.7, front = new Shell(b, own), xk = -w / 2 + kitchen / 2 + 0.05, h = floors > 1 ? 4.7 : 2.75;
  b.at([xc, 0, zc], 0, () => caravan(b, own, long));
  const zk = -2.35, dk = 4.1;
  front.window({ at: [xk - 0.2, 1.05, zk], w: 0.6, h: 0.75, leaves: true, pot: 0.2 }).window({ at: [-w / 2 + 0.05, 1.1, zk - 1.6], yaw: -Math.PI / 2, w: 0.5, h: 0.65 }).window({ at: [xk, 1.1, zk - dk], yaw: Math.PI, w: 0.5, h: 0.65 });
  if (floors > 1) front.window({ at: [xk + 0.1, 3.3, zk], w: 0.55, h: 0.72, top: 'arch', frame: true, pot: 0.2 }).door({ at: [xk + kitchen / 2, 2.6, zc - 1.2], yaw: Math.PI / 2, w: 0.7, h: 1.7, color: own.dress.door });
  front.raise([{ w: kitchen + 0.3, h, d: dk, at: [xk, 0, zk - dk / 2], round: 0.4, batter: 0.16, parapet: [0.3, 0.32], worn: 1 }], { more: [ellipsoid(0.62, 1.0, 0.7).at(xk + 0.2, 0.4, zc - 2.6)] });
  b.at([xk + 0.3, h - 0.3, zc - 1.9], 0, () => b.clay(fuse(0.05, cylinder(0.27, 1.25, 0.08).taper(0.12), cylinder(0.3, 0.14, 0.05).at(0, 1.12, 0)), (_, y) => ({ ...own.wall, color: y > 1.0 ? own.dress.foot : own.wall.color }), { cell: 0.08, error: 0.008 }));
  b.at([xk + 0.1, 0, zk - dk], Math.PI, () => yard(b, own, kitchen, h - 0.4));
  // The deck: boards of three colours, a rail where one leans to see who is coming.
  const dw = long * 0.72, dx = xc + long * 0.02; b.at([dx, 0.3, zc + 0.55], 0, () => { for (let i = 0, n = Math.round(dw / 0.24); i < n; i++) b.at([(i + 0.5) * (dw / n) - dw / 2, 0, b.between(-0.05, 0.05)], 0, () => b.box(dw / n - 0.015, 0.05, 1.1, { ...own.wood, color: tinted(b, i % 7 === 3 ? own.dress.door : own.wood.color, 0.12), bevel: 0.008 })); for (const s of [-1, 0, 1]) bar(b, [s * dw * 0.46, -0.3, 0.42], [s * dw * 0.46, 0, 0.42], 0.12, 0.12, own.wood); });
  own.extra(b, 0.25, () => { const y = 2.42, x0 = xc - long * 0.46, wide = long * 0.46; for (const s of [0, 1]) bar(b, [x0 + s * wide, 0.32, zc + 1.0], [x0 + s * wide, y - 0.28, zc + 1.0], 0.08, 0.08, own.wood); b.at([x0 + wide / 2, y, zc + 0.02], 0, () => b.sheet((u, v) => [(0.5 - u) * (wide + 0.3), -0.26 * v - (own.alive ? 0.07 : 0.24) * Math.sin(v * Math.PI) - 0.05 * Math.sin(u * Math.PI) - Math.max(0, v - 0.86) * 1.3, 1.12 * Math.min(1, v / 0.88)], 14, 9, 0.014, { color: own.dress.cloth[0], kind: 'cloth', wear: 0.15, ghost: true }, undefined, (u) => (Math.floor(u * 9) % 2 ? own.dress.cloth[1] : own.dress.cloth[0]))); });
  // Under the awning somebody was having his coffee when we came. He has put the cup down; the kettle is still warm.
  own.lived(b, () => { const x = xc - long * 0.24; b.at([x, 2.2, zc + 0.6], 0, () => lantern(b, 0.12, 0.95, 1, 6)); b.lamp([x + 0.9, 1.7, zc + 1.1], 4.5, 0.8); own.extra(b, 0.15, () => { b.at([x - 0.15, 0.35, zc + 0.62], 0, () => { b.lathe([[0.2, 0], [0.22, 0.04], [0.045, 0.08], [0.04, 0.48], [0.12, 0.52], [0.3, 0.54], [0.3, 0.57], [0, 0.57]], 14, { color: own.dress.door, kind: 'metal', wear: 0.25, ghost: true }); b.at([-0.08, 0.57, 0.02], 0.6, () => kettle(b, 0.1, 0x3f7f86)); b.at([0.15, 0.57, 0.1], 0, () => cup(b, 0.045, HUE.ivory)); }); b.at([x + 0.52, 0.35, zc + 0.66], -1.1, () => chair(b, own.dress.cloth[0])); b.at([x - 0.62, 0.35, zc + 0.6], 0, () => { packing(b, 0.42, 0.36, 0.34); b.at([0, 0.35, 0], 0.3, () => cushion(b, 0.36, 0.32, 0.08, own.dress.cloth[0], HUE.chevron)); }); }); });
  own.lived(b, () => { own.extra(b, 0.3, () => { b.at([dx + dw * 0.4, 0.35, zc + 0.45], -0.5, () => chair(b, own.dress.door)); b.at([xc + long / 2 + 0.72, 0.42, zc - 1.07], 0, () => pot(b, 0.17, 0.26, HUE.tile, 'flower')); }); own.extra(b, 0.45, () => { b.at([dx - dw * 0.42, 0.35, zc + 0.85], 0, () => pot(b, 0.15, 0.25, tinted(b, HUE.tile, 0.1), 'herb')); b.at([-w / 2 + 0.5, 0, zk + 0.42], 0, () => pot(b, 0.26, 0.44, tinted(b, HUE.tile, 0.1), 'agave')); }); }, () => { b.at([xc, 0.02, zc + 1.0], 0, () => dune(b, long * 1.2, 2.2, 0.5)); b.at([w * 0.38, 0.02, -3.6], 0.4, () => dune(b, 4.6, 2.2, 0.55)); });
  pipe(b, [[x1 + 0.3, 0.55, z1 + 0.16], [x1 + 0.62, 0.55, z1 + 0.22], [x1 + 0.72, 0.32, z1 + 0.28]], 0.06, blue);
}
const RIND = 0x9a6a4a, SPOUT = 1.1;

/** The road goes through the house, under a leaf that one steel arm holds over it. Whoever is taller than the house has left a date in the arch. */
function gateway(b: Builder, own: Own): void {
  const { width: w, floors, rich } = own.design, gate = 3.9, pier = 0.95, bw = gate + pier * 2, gx = -w / 2 + bw / 2 + 0.35, zf = -2.35, d = 3.6, top = 3.45, level = 4.5, low = 5.75, high = 7.7, tw = 3.0, tx = gx - bw / 2 + tw / 2, front = new Shell(b, own), foot: Look = { color: own.dress.foot, kind: 'stone', wear: 0.2 };
  b.at([-0.1, 0, -1.6], 0, () => apron(b, w * 0.97, 6.4, 0.06, TAR, own.alive));
  stains(b, [[gx - 0.4, 0.06, 1.3], [gx + 0.1, 0.06, -5.6], [gx + 0.2, 0.06, -3.0], [gx + 0.5, 0.06, -0.5]], own.alive ? 34 : 26);
  front.hole({ flat: archway(gate, top, 0, 0, 1.25), at: [gx, 0, zf], deep: d + 1, flare: 0.03 });
  // --- The house over the arch: a room that has grown a floor on one side only, the other is where the sign stands.
  front.window({ at: [tx + 0.05, 5.75, zf], w: 0.78, h: 1.0, top: 'arch', frame: true, leaves: true, box: 0.2 }).window({ at: [gx + 0.75, 4.72, zf], w: 0.5, h: 0.62, pot: 0.5 }).window({ at: [gx + 2.05, 4.68, zf], w: 0.6, h: 0.7, open: own.dress.cloth[1] });
  front.window({ at: [tx, 5.4, zf - d], yaw: Math.PI, w: 0.6 }).window({ at: [gx + 1.5, 4.6, zf - d], yaw: Math.PI, w: 0.45, h: 0.6 }).window({ at: [gx - bw / 2, 5.3, zf - 2], yaw: -Math.PI / 2, w: 0.55, h: 0.75 }).door({ at: [tx + tw / 2, low - 0.36, zf - 1.9], yaw: Math.PI / 2, w: 0.7, h: 1.6, color: own.dress.door, ajar: own.alive ? 0.5 : 0.1 });
  // --- The wing steps out toward the road: what one buys, and over it the terrace of the one who serves.
  const x0 = gx + bw / 2 - 0.25, ww = w / 2 - x0, wx = x0 + ww / 2, hw = floors > 1 ? 4.75 : 2.7, zw = -1.75, bay = Math.min(2.4, ww * 0.48), bx = wx - ww * 0.13;
  front.hole({ flat: rect(bay, 2.0, 0, 1.0, 0.06), at: [bx, 0.02, zw], deep: 2.1, flare: 0.04 }).door({ at: [wx + ww * 0.33, 0, zw], w: 0.8, top: 'lintel' });
  if (floors > 1) front.window({ at: [bx + 0.3, 3.15, zw], w: 0.7, h: 0.9, leaves: true, box: 0.2 }).window({ at: [wx + ww * 0.33, 3.3, zw], w: 0.45, h: 0.6, pot: 0.6 });
  front.window({ at: [w / 2, 1.1, zw - 1.6], yaw: Math.PI / 2, w: 0.5, h: 0.65 }).window({ at: [wx, 1.1, zw - 3.2], yaw: Math.PI, w: 0.6, h: 0.75 });
  if (own.wall.kind === 'plaster') front.coat(box(60, 0.22, 60).at(0, 1.0, 0).uneven(0.012, 0.5, 4), { color: enamel(own), wear: 0.2 + own.design.wear * 0.2 });
  front.raise([{ w: bw, h: low, d, at: [gx, 0, zf - d / 2], round: 0.45, batter: 0.2, parapet: [0.34, 0.36], worn: 1 }, { w: tw, h: high, d: d - 0.5, at: [tx, 0, zf - d / 2 + 0.05], round: 0.42, batter: 0.2, parapet: [0.32, 0.34], worn: 0 }, { w: ww, h: hw, d: 3.2, at: [wx, 0, zw - 1.6], round: 0.4, batter: 0.16, parapet: [0.34, 0.34], worn: 0 }], {
    // Corners eaten by hubs at the height of a hub, and a bite in the crown: one lorry, one Sunday.
    cell: 0.11, cut: [ellipsoid(0.2, 0.34, 0.34).at(gx - gate / 2 + 0.03, 0.9, zf + 0.02), ellipsoid(0.17, 0.28, 0.3).at(gx + gate / 2 - 0.02, 0.85, zf + 0.04), ellipsoid(0.55, 0.2, 0.36).at(gx + 0.75, top - 0.02, zf + 0.05), ellipsoid(0.5, 0.42, 0.6).at(tx - tw / 2 + 0.1, high + 0.08, zf - 0.1)],
    more: [box(0.62, 0.5, 0.62, 0.14).at(gx - bw / 2 + 0.42, 0, zf + 0.24)],
  });
  b.at([gx, 0, zf + 0.02], 0, () => archStones(b, gate, top, 1.25, { tall: 0.32, deep: 0.26, out: 0.07, each: 0.5, look: foot }));
  // As many strokes as lorries that did not listen.
  for (let k = 0; k < 9; k++) b.at([gx + 1.35 + 0.07 * k, 2.78 - 0.06 * k, zf + 0.1], 0, () => b.slab(rectangle(0.022, 0.15), 0.006, { color: 0x3a2c28, kind: 'plain', bevel: 0, ghost: true, front: true }), 0, k === 4 ? 1.1 : b.between(-0.08, 0.08));
  b.at([gx, level - 0.02, zf + 0.02], 0, () => stubs(b, bw * 0.9, 7, 0.34, 0.09, own.dress.wood));
  b.at([bx, 0, zw - 0.05], 0, () => shop(b, own, bay, 2.0, 2.0)); bar(b, [bx - bay / 2 - 0.25, 2.1, zw + 0.02], [bx + bay / 2 + 0.25, 2.12, zw + 0.02], 0.18, 0.2, own.wood);
  // --- On the low shoulder, a drop out of old plates, turned toward whoever comes from the plain. The wind has pushed it once.
  b.at([gx + 1.55, low - 0.3, zf - 1.25], 0.27, () => {
    const size = 2.5, at = (k: number): P2 => [DROP_BIG[k % 30][0] * size * 1.25, (DROP_BIG[k % 30][1] + 0.39) * size * 1.25 + 0.6], mid = 0.6 + 0.39 * size * 1.25 * 0.9, inner: P2[] = Array.from({ length: 30 }, (_, k) => { const [x, y] = at(k); return [x * 0.64, mid + (y - mid) * 0.64]; }), cream: Look = { color: own.dress.cloth[1], kind: 'metal', wear: 0.2, ghost: true };
    for (const s of [-1, 1]) { bar(b, [s * 0.5, -0.1, -0.12], [s * 0.42, 2.1, -0.12], 0.11, 0.11, own.wood); bar(b, [s * 0.5, -0.1, -1.15], [s * 0.43, 1.6, -0.16], 0.09, 0.09, own.wood); } for (const y of [0.42, 1.7]) bar(b, [-0.62, y, -0.09], [0.62, y + 0.05, -0.09], 0.08, 0.08, own.wood);
    for (let k = 0; k < 30; k++) { if (k === 19 || k === 20 || (!own.alive && k > 2 && k < 6)) continue; const p = at(k), q = at(k + 1), p1 = inner[k], q1 = inner[(k + 1) % 30], far = k % 7 === 2; b.at([0, 0, 0.004 * (k % 2)], 0, () => b.slab([p, q, q1, p1], 0.05, { color: far ? mix(enamel(own), 0x4a3a34, 0.35) : tinted(b, enamel(own), 0.06), kind: 'metal', wear: own.alive ? 0.24 : 0.5, bevel: 0 })); }
    b.tube(Array.from({ length: 31 }, (_, k): P3 => [at(k + 21)[0], at(k + 21)[1], 0.02]).slice(0, 29), 0.04, 6, cream); b.tube(Array.from({ length: 31 }, (_, k): P3 => [inner[k % 30][0], inner[k % 30][1], 0.02]), 0.03, 6, cream);
    b.at([0, 0, -0.03], 0, () => b.slab(inner, 0.03, { color: own.alive ? 0x4f9aa6 : 0x8fa19c, kind: 'metal', wear: 0.25, bevel: 0 })); b.at([-0.12, mid - 0.05, 0.0], 0, () => b.tube([[-0.16, 0.26, 0], [-0.22, 0, 0], [-0.12, -0.23, 0], [0.09, -0.3, 0]], (t) => 0.045 * Math.sin(Math.PI * (0.12 + 0.76 * t)), 6, { color: 0xe8efe2, kind: 'plain', ghost: true }));
    if (rich > 0.2) for (let k = 0; k < 30; k++) { const p = at(k), q = inner[k], dead = [3, 8, 9, 14, 19, 20, 27].includes(k); if (k !== 14 && k !== 20 && (own.alive || k % 4)) b.at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.03], 0, () => b.lathe([[0.03, 0], [0.056, 0.045], [0.034, 0.085], [0, 0.1]], 7, own.alive && !dead ? { color: HUE.light, kind: 'lamp', glow: 0.7, ghost: true } : { color: 0x8a8272, kind: 'glass', ghost: true }), Math.PI / 2); }
    if (own.alive) b.lamp([0, 1.5, 0.7], 6, 0.9);
  }, -0.03, own.alive ? -0.07 : -0.16);
  // --- The arm: a stalk of steel that comes out of the forecourt, bends over the road, and becomes the rib of the leaf.
  const ax = gx + gate / 2 + 0.55, az = -0.35, tail = Math.min(w / 2 - 0.2, ax + 2.5), tip = -w / 2 - 0.75, blue: Look = { color: HUE.water, kind: 'metal', wear: own.alive ? 0.2 : 0.42 }, steel = mix(0x9a5a34, own.dress.wood, 0.25);
  const leaf: Shade = { mid: (s) => [lerp(tail, tip, s), 4.0 + 0.34 * Math.sin(ease(s, 0, 0.9) * Math.PI) + 0.95 * ease(s, 0.55, 1.1), az - 0.05 - 0.25 * Math.sin(s * 2.8)], wide: (s, side) => (side > 0 ? 1.75 : 1.45) * Math.sin(Math.min(1, 0.05 + s * 2.1) * Math.PI * 0.5) ** 0.8 * Math.max(0, 1 - Math.max(0, (s - 0.45) / 0.55) ** 1.5) + 0.004, lift: (s, side) => (side > 0 ? lerp(-0.5, 0.1, ease(s, 0.4, 1)) : lerp(0.0, 0.25, s)), sweep: 0.12 };
  const on = shade(b, leaf, { veins: 10, alive: own.alive, mended: own.alive ? [[6, 1]] : [], gone: own.alive ? [] : [[3, 1], [6, -1]], rib: 0.13 }), sj = (tail - (ax - 1.5)) / (tail - tip), join = on(sj, 0, -0.12), end = on(sj + 0.16, 0, -0.1);
  const arm = curve([[ax + 0.1, 0.1, az - 0.05], [ax + 0.24, 1.3, az - 0.05], [ax + 0.2, 2.6, az - 0.06], [ax - 0.2, 3.5, az - 0.08], [lerp(ax, join[0], 0.62), join[1] - 0.13, lerp(az, join[2], 0.6)], join, end], 26); b.tube(arm, (t) => 0.235 * (1 - 0.6 * t) + 0.12 * Math.max(0, 0.12 - t) * 4, 13, { color: steel, kind: 'metal', wear: own.alive ? 0.28 : 0.5 });
  b.tube(arm.slice(0, 8).map(([x, y, z]): P3 => [x, y, z]), (t) => 0.242 * (1 - 0.6 * t * 0.27) + 0.12 * Math.max(0, 0.12 - t * 0.27) * 4, 13, { color: own.dress.cloth[1], kind: 'metal', wear: 0.3, ghost: true }); for (const k of [8, 14, 19]) b.tube([arm[k], arm[k + 1]], 0.235 * (1 - (0.6 * k) / 26) * 1.18, 12, { ...IRON, ghost: true });
  b.at([ax + 0.1, 0, az - 0.05], 0, () => b.box(1.0, 0.34, 0.95, { color: HUE.pale, kind: 'stone', wear: 0.2, bevel: 0.07, soft: true }, 0.14));
  own.extra(b, 0.3, () => bulbs(b, [on(0.12, 0.95, -0.05), on(0.34, 0.96, -0.05), on(0.56, 0.96, -0.05), on(0.8, 0.92, -0.05)], own, 0.18));
  // --- The pumps stand on both sides of the lane, in its shade; the leaf drinks for the second one.
  const px = ax + 1.1, stone: Look = { color: 0xc9b797, kind: 'stone', bevel: 0.04, soft: true, wear: 0.2 };
  b.at([gx - gate / 2 - 0.25, 0.05, az + 0.05], 0.06, () => { b.box(0.98, 0.14, 0.82, stone, 0.16); b.at([0, 0.13, 0], 0, () => pump(b, own, enamel(own), { side: -1 })); });
  b.at([px, 0.03, az + 0.1], -0.05, () => { b.box(0.95, 0.14, 0.78, stone, 0.16); b.at([0, 0.13, 0], 0, () => pump(b, own, enamel(own), { hot: false, hose: [[0.62, 1.05, 0.06], [0.95, 0.85, 0.1], [1.02, 0.5, 0.06]] })); });
  b.at([px + 1.55, 0.03, az + 0.15], 0, () => { b.tube([[-0.48, 0.68, 0.0], [-0.46, 0.5, 0.0], [-0.42, 0.4, 0.0]], 0.03, 7, BRASS); footStop(b, own, 1.5); if (own.alive) b.tube([[-0.42, 0.4, 0.0], [-0.41, 0.28, 0.01]], 0.016, 5, { color: 0xbfe6e0, kind: 'water', ghost: true }); });
  pipe(b, [[ax + 0.36, 2.3, az + 0.14], [ax + 0.42, 1.1, az + 0.16], [ax + 0.42, 0.42, az + 0.16], [px - 0.2, 0.36, az + 0.16]], 0.065, blue); b.at([ax + 0.42, 1.1, az + 0.23], 0, () => valve(b, 0.18, 0.16));
  // --- An awning of cloth over the counter: the leaf is for those who have wheels.
  const aw = bay + 0.7; own.extra(b, 0.2, () => b.at([bx, 2.62, zw + 0.02], 0, () => { b.sheet((u, v) => [(0.5 - u) * aw, -0.36 * v - (own.alive ? 0.05 : 0.2) * Math.sin(v * Math.PI) - 0.04 * Math.sin(u * Math.PI) - Math.max(0, v - 0.86) * 1.4, 0.95 * Math.min(1, v / 0.88)], 16, 9, 0.014, { color: own.dress.cloth[0], kind: 'cloth', wear: 0.15, ghost: true }, undefined, (u) => (Math.floor(u * 11) % 2 ? own.dress.cloth[1] : own.dress.cloth[0])); for (const s of [-1, 1]) b.tube([[s * (aw / 2 - 0.05), -0.55, 0.02], [s * (aw / 2 - 0.05), -0.4, 0.86]], 0.02, 5, IRON); }));
  b.at([wx + 0.2, 0, zw - 3.2], Math.PI, () => yard(b, own, ww - 0.6, hw - 0.4));
  // --- Up there, the one who serves: his washing, his chair turned toward the road.
  b.at([w / 2 - 0.85, hw - 0.3, zw - 2.2], 0, () => { b.lathe([[0.5, 0], [0.54, 0.1], [0.54, 0.95], [0.5, 1.0], [0.3, 1.15], [0, 1.2]], 18, { color: 0x5a9c86, kind: 'copper', wear: 0.2 }); for (const y of [0.25, 0.75]) b.at([0, y, 0], 0, () => b.lathe([[0.53, -0.03], [0.57, 0], [0.53, 0.03]], 18, IRON)); });
  own.lived(b, () => { own.extra(b, 0.3, () => b.at([wx - 0.1, hw - 0.34, zw - 0.9], 0.2, () => chair(b, own.dress.door))); own.extra(b, 0.35, () => { washing(b, [x0 + 0.3, hw + 1.9, zw - 1.5], [w / 2 - 0.3, hw + 1.35, zw - 1.0], ['shirt', 'sock', 'sock', 'cloth', 'shirt'], 0.18); bar(b, [w / 2 - 0.3, hw - 0.3, zw - 1.0], [w / 2 - 0.28, hw + 1.45, zw - 1.0], 0.07, 0.07, own.wood); }); own.extra(b, 0.5, () => b.at([w / 2 - 0.45, 0, zw + 0.4], 0, () => pot(b, 0.26, 0.44, tinted(b, HUE.tile, 0.1), 'agave'))); }, () => { b.at([gx + 0.4, 0.03, zf - 0.4], 0.1, () => dune(b, 4.2, 4.5, 0.85)); b.at([px, 0.04, az + 0.3], 0, () => banked(b, 0.7, 0.5)); b.at([gx - gate / 2 - 0.25, 0.04, az + 0.3], 0, () => banked(b, 0.6, 0.4)); });
  own.extra(b, 0.45, () => { for (const [x, y] of [[0, 0], [0.04, 0.22]] as const) b.at([x0 + 0.5 + x, y, zw + 0.42], b.random() * 6, () => tyre(b, 0.32, 0.2)); });
}
const DROP_BIG: P2[] = Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * TAU, up = Math.max(0, Math.sin(a)); return [0.27 * Math.cos(a) * (1 - up ** 3 * 0.95), -0.12 + 0.27 * Math.sin(a) + 0.28 * up ** 4]; });

/** Three ways of giving shade to somebody who is only passing: a leaf, a pond of leaves, a house one drives through. */
export const TYPE: Typology = {
  name: 'Station-service', floors: [1, 2], width: [11.5, 16], deep: 8, matters: ['lime', 'adobe', 'tin', 'brick', 'stone'], dresses: ['edge', 'under', 'petals', 'belt', 'harbour'],
  plans: ['La feuille pliée', 'Les nénuphars', 'La porte à camions'],
  draw(b, own) { [folded, lilies, gateway][own.plan](b, own); },
};
