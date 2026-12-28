import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, fuse, outline, prism, rect } from '../../architecture/clay/sdf';
import type { Builder, P2, P3 } from '../../architecture/mesh';
import { basket, bracket, foliage, HUE, lantern, pot } from '../../quarter/fittings';
import { bucket, chair, rope } from '../../quarter/parts-a';
import { handcart } from '../../quarter/parts-C';
import { trunk } from '../civic';
import { fallen, turnedBy } from '../craft';
import type { Own, Typology } from '../design';
import { dune, IRON, lerp, mix, net, pantiles, ridge, TAU, thatch, tree, wellies, well, windpump, yard } from '../land';
import { bar, Shell } from '../shell';

const roofOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
/** One that still gives, its old net under it: here one does not pick, one waits. */
function giving(b: Builder, own: Own, h: number, r: number): void {
  b.apart(() => tree(b, h, r * 0.92, { leaves: own.alive ? 0.9 : 0, from: 0.46, boughs: 5, low: 0x5a6e34, high: 0xb8943c, thick: 0.17 }));
  net(b, r, 1.15, { full: own.alive ? 0.75 : 0.3, torn: !own.alive });
}
/** One that has been dead for ten years, and under it a net as white as bread, bought this morning. A chair looks at it. */
function hoping(b: Builder, own: Own, h: number, r: number, sit: P3, yaw: number): void {
  b.apart(() => tree(b, h, r * 0.86, { leaves: 0, from: 0.5, boughs: 5, thick: 0.16, bark: 0x8a7464 }));
  net(b, r, 1.05, { fresh: own.alive, full: 0.1, torn: !own.alive, stakes: 5 });
  b.at(sit, yaw, () => { if (own.alive) { chair(b, own.dress.door); b.at([0.42, 0, 0.15], 0, () => bucket(b, 0.15, 0.27, 0x9b938a, HUE.water)); } else b.at([0, 0.16, 0], 0, () => chair(b, own.dress.door), 0, 1.45); });
}
/** What has come down, by the basket: brown, gold, brown. */
function harvest(b: Builder, own: Own, count: number): void { for (let k = 0; k < count; k++) b.at([k * 0.55 + b.between(-0.05, 0.05), 0, b.between(-0.08, 0.08)], b.random() * 6, () => basket(b, 0.23, 0.26, () => (own.alive ? foliage(b, [{ at: [0, 0.04, 0], r: 0.19 }], { low: 0x8a5a26, high: 0xcf9440, leaf: 0.12, thick: 1.2 }) : undefined))); }
/** An old net, folded over a peg. */
function folded(b: Builder, color: number): void { for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.045, l = b.between(0.6, 0.95); b.tube([[x, 0, 0.05], [x * 1.7, -l * 0.5, 0.1], [x * 1.2 + b.between(-0.04, 0.04), -l, 0.07]], 0.02, 4, { color: tinted(b, color, 0.14), kind: 'cloth', wear: 0.3, ghost: true }); } b.at([0, 0.02, 0.04], 0, () => b.lathe([[0.02, -0.06], [0.03, 0.0], [0.03, 0.04], [0, 0.05]], 6, { color: HUE.wood, kind: 'wood', ghost: true }), Math.PI / 2); }
/** A wall's back is of tiles, so that the rain which does not come would run off. `long` along x. */
function backOf(b: Builder, long: number, color: number, wide = 0.3): void { for (const s of [0, Math.PI]) b.at([0, 0.12, 0], s, () => pantiles(b, long, wide, 0.13, color, { sag: 0.03, size: 0.24 })); ridge(b, long, color, () => 0.13); }
/** A gable roof whose ridge runs along x: about the middle of the ridge. */
function gable(b: Builder, long: number, runs: [number, number], drop: number, color: number, o: { size?: number; sag?: number; kick?: number; gone?: number } = {}): void {
  const y = [0, Math.PI].map((yaw, k) => { let f: (x: number, z: number) => number = () => 0; b.at([0, 0, 0], yaw, () => { f = pantiles(b, long, runs[k], drop, color, o); }); return f; }); ridge(b, long + 0.05, color, (x) => Math.min(y[0](x, 0), y[1](-x, 0)) + 0.05);
}

/** A yard one can close: the house shows its gable, the rest turns its back to the wind and looks inside. */
function yardFarm(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, hw = 4.0, x0 = -w / 2, hx = x0 + hw / 2, zf = -0.55, hd = 7.0, h = floors > 1 ? 4.9 : 2.75, rise = 1.35, tile = roofOf(own), front = new Shell(b, own);
  const gx = x0 + hw + 1.35, gw = 2.3, right = w / 2 - 0.2, zw = -0.75, mid = lerp(gx + gw / 2, right, 0.42), zb = -7.5;
  // --- The gable to the road, two small eyes, a high one for the owl.
  front.window({ at: [hx - 0.85, 1.05, zf], w: 0.72, h: 0.95, leaves: true, box: 0.2 }).window({ at: [hx + 0.95, 1.2, zf], w: 0.45, h: 0.6, pot: 0.4 }).window({ at: [hx, h + 0.25, zf], w: 0.4, h: 0.6, top: 'arch', frame: true });
  if (floors > 1) front.window({ at: [hx - 0.8, 3.25, zf], w: 0.62, h: 0.85, leaves: true }).window({ at: [hx + 0.9, 3.35, zf], w: 0.5, h: 0.7, pot: 0.5 }).window({ at: [x0 + hw, 3.3, zf - 4.4], yaw: Math.PI / 2, w: 0.55, h: 0.75, leaves: true });
  front.window({ at: [x0, 1.1, zf - 2], yaw: -Math.PI / 2, w: 0.55, h: 0.75 }).window({ at: [x0, 1.1, zf - 5], yaw: -Math.PI / 2, w: 0.45, h: 0.6 }).window({ at: [hx, 1.1, zf - hd], yaw: Math.PI, w: 0.6, h: 0.8 }).door({ at: [x0 + hw, 0, zf - 3.6], yaw: Math.PI / 2, w: 0.85, ajar: own.alive ? 0.5 : 0.1 }).window({ at: [x0 + hw, 1.05, zf - 5.1], yaw: Math.PI / 2, w: 0.6, h: 0.75 });
  front.hole({ flat: archway(1.5, 2.12, 0, 0), at: [gx, 0, zw + 0.35], deep: 1.6 });
  const peak = prism(outline([[-hw / 2 + 0.06, h - 0.3], [hw / 2 - 0.06, h - 0.3], [hw / 2 - 0.06, h - 0.1], [0, h + rise - 0.22], [-hw / 2 + 0.06, h - 0.1]]), -hd / 2 + 0.06, hd / 2 - 0.06, 0.05).at(hx, 0, zf - hd / 2);
  // --- One wall after another: high by the gate, low where one leans to talk, and where the tree was, lower still.
  front.raise([{ w: hw, h, d: hd, at: [hx, 0, zf - hd / 2], round: 0.28, batter: 0.2 }, { w: gw, h: 2.85, d: 0.72, at: [gx, 0, zw], round: 0.2, batter: 0.1 }, { w: 0.5, h: 1.75, d: 0.42, at: [x0 + hw + 0.12, 0, zw], round: 0.12, batter: 0.06 },
    { w: mid - gx - gw / 2 + 0.2, h: 1.6, d: 0.42, at: [(gx + gw / 2 + mid) / 2, 0, zw], round: 0.12, batter: 0.08 }, { w: right - mid, h: 0.92, d: 0.46, at: [(mid + right) / 2, 0, zw + 0.02], round: 0.16, batter: 0.08 }, { w: 0.44, h: 1.15, d: zw - zb, at: [right - 0.05, 0, (zw + zb) / 2], round: 0.16, batter: 0.08 }, { w: right - x0 - hw, h: 1.95, d: 0.42, at: [(x0 + hw + right) / 2, 0, zb + 0.15], round: 0.14, batter: 0.08 }],
    { more: [peak, box(0.75, 1.35, 0.75, 0.16).at(right - 0.1, 0, zw), box(0.7, h + rise + 0.75, 0.62, 0.14).at(hx - 0.7, 0, zf - hd + 0.55)], cell: 0.125, cut: [ellipsoid(0.5, 0.28, 0.5).at(lerp(mid, right, 0.55), 0.96, zw)] });
  b.at([hx, h + rise + 0.02, zf - hd / 2], Math.PI / 2, () => gable(b, hd + 0.5, [hw / 2 + 0.3, hw / 2 + 0.3], rise + 0.25, tile, { sag: 0.16, kick: 0.25, gone: own.alive ? 0.01 : 0.06 }));
  b.at([gx, 2.85, zw], 0, () => backOf(b, gw + 0.35, tile, 0.62)); b.at([(gx + gw / 2 + mid) / 2 + 0.05, 1.6, zw], 0, () => backOf(b, mid - gx - gw / 2 - 0.1, tile)); b.at([hx - 0.7, h + rise + 0.72, zf - hd + 0.55], 0, () => b.lathe([[0.42, 0], [0.47, 0.06], [0.38, 0.14], [0.24, 0.14], [0.22, 0]], 14, { color: own.dress.foot, kind: 'stone', wear: 0.3 }));
  // The gate: two leaves of board, one of which has not been shut since the drought.
  for (const s of [-1, 1]) b.at([gx + s * 0.72, 0.05, zw - 0.1], s > 0 ? (own.alive ? 1.35 : 0.5) : own.alive ? -0.25 : -0.08, () => { for (let k = 0; k < 4; k++) b.at([-s * (0.09 + k * 0.175), 0, 0], 0, () => b.box(0.165, 1.52 + 0.09 * k, 0.05, { color: tinted(b, own.dress.door, 0.08), kind: 'wood', wear: 0.3, bevel: 0.01 })); for (const y of [0.3, 1.2]) b.at([-s * 0.35, y, 0.035], 0, () => b.box(0.7, 0.1, 0.05, { ...own.wood })); });
  b.at([gx, 2.42, zw + 0.42], 0, () => folded(b, own.alive ? 0xa98a5e : 0xb5a07c));
  // --- Within: the awning along the house, the well in the middle of everything, sheds against the far wall.
  b.at([x0 + hw + 0.05, 2.27, zf - 4.0], Math.PI / 2, () => { pantiles(b, 4.4, 1.5, 0.36, tile, { sag: 0.08 }); for (const x of [-2, 0, 2]) trunk(b, [x, -2.27, 1.32], [x, -0.52, 1.32], 0.075, own.wood, 0.25); bar(b, [-2.2, -0.48, 1.32], [2.2, -0.5, 1.32], 0.13, 0.14, own.wood); });
  const cx = (x0 + hw + right) / 2; b.at([gx + 0.35, 0, -3.4], 0.4, () => well(b, own));
  const sw = right - cx + 0.6; b.at([right - sw / 2 - 0.1, 2.45, zb + 0.3], 0, () => { pantiles(b, sw, 1.9, 0.6, tile, { sag: 0.14 }); for (const x of [-sw / 2 + 0.15, 0, sw / 2 - 0.15]) trunk(b, [x, -2.45, 1.7], [x, -0.72, 1.7], 0.08, own.wood, 0.25); bar(b, [-sw / 2, -0.68, 1.7], [sw / 2, -0.7, 1.7], 0.14, 0.14, own.wood); });
  b.at([right - sw / 2 - 0.1, 0, zb + 1.1], 0, () => fallen(b, sw * 0.8, 1.2, 0.8, 70));
  // --- The two trees, and what is between them: one gives, one is given a chance.
  b.at([right - 1.75, 0, -4.75], 0, () => giving(b, own, 4.9, 1.6));
  b.at([mid + 0.85, 0, -2.2], 0.1, () => hoping(b, own, 3.9, 1.12, [-1.6, 0, -0.35], 1.75));
  b.at([Math.min(right - 0.9, right), 0, zb - 0.2], 0, () => windpump(b, own, 7.4, 0.35));
  // --- Before the wall.
  b.at([mid + 0.4, 0, zw + 0.55], 0, () => harvest(b, own, own.some(1, 3))); own.extra(b, 0.35, () => b.at([gx + gw / 2 + 0.75, 0, zw + 0.75], 0.5, () => handcart(b, () => b.at([0, 0.05, 0], 0, () => fallen(b, 0.55, 0.85, 0.25, 24)))));
  own.lived(b, () => { b.at([gx + 1.0, 2.0, zw + 0.4], 0, () => bracket(b, 0.4, () => lantern(b, 0.14, 0.85, 1, 6))); b.lamp([x0 + hw + 0.9, 1.9, zf - 3.6], 5, 1); for (const [x, r] of [[hx - 1.6, 0.27], [hx + 0.2, 0.2]] as const) b.at([x, 0, zf + 0.38], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.25 ? 'agave' : 'flower')); own.extra(b, 0.3, () => { rope(b, [x0 + hw + 0.1, 2.0, zf - 6.3], [right - sw, 2.0, zb + 2.0], 0.16); for (const [t, c] of [[0.3, own.dress.cloth[0]], [0.55, HUE.linen], [0.78, own.dress.cloth[1]]] as const) b.at([lerp(x0 + hw, right - sw, t), 1.88, lerp(zf - 6.3, zb + 2, t)], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.6, -0.7 * v, 0.03 * Math.sin(u * 9)], 5, 3, 0.012, { color: c, kind: 'cloth', wear: 0.2, ghost: true })); }); b.at([hx + 1.35, 0, zf + 0.32], 0.2, () => wellies(b, 0x6a4128)); }, () => { b.at([gx, 0.02, zw + 0.3], 0.1, () => dune(b, 3.4, 2.2, 0.5)); b.at([lerp(mid, right, 0.5), 0.02, zw + 0.5], 0, () => dune(b, 4, 2, 0.6)); });
  b.at([hx, 0, zf - hd], Math.PI, () => yard(b, own, hw - 0.4, h - 0.4));
}

/** One roof for everybody, so low at one end that children go up it; under its edge, all that one does in a day. */
function longhouse(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, silo = 3.0, long = w - silo + 0.1, x0 = -w / 2, xc = x0 + long / 2, top = floors > 1 ? 5.9 : 4.7, zr = -4.3, zw = -2.35, h = floors > 1 ? 3.7 : 2.5, d = 4.6, tile = roofOf(own), front = new Shell(b, own), eave = -0.45;
  const at = (t: number) => x0 + long * t;
  front.door({ at: [at(0.42), 0, zw], w: 0.95, ajar: own.alive ? 0.6 : 0.1 }).window({ at: [at(0.27), 1.0, zw], w: 0.75, h: 0.9, leaves: true, box: 0.2 }).window({ at: [at(0.57), 1.05, zw], w: 0.6, h: 0.8, pot: 0.3 }).hole({ flat: archway(1.9, 2.05, 0, 0), at: [at(0.82), 0, zw], deep: 2.2 }).hole({ flat: archway(0.9, 1.15, 0, 0), at: [at(0.1), 0, zw], deep: 1.2 });
  for (const t of [0.2, 0.5, 0.78]) front.window({ at: [at(t), 1.0, zw - d], yaw: Math.PI, w: 0.5, h: 0.65 }); front.window({ at: [x0 + 0.12, 1.1, zw - 2], yaw: -Math.PI / 2, w: 0.5, h: 0.65 }); if (floors > 1) front.window({ at: [x0 + long - 0.12, 3.6, zr], yaw: Math.PI / 2, w: 0.6, h: 0.8, leaves: true });
  const side = outline([[-zw - 0.04, 0], [-zw - 0.04, h - 0.35], [-zr, top - 0.32], [-zw + d - 0.04, h - 0.35], [-zw + d - 0.04, 0]].map(([z, y]): P2 => [z, y]));
  front.raise([{ w: long - 0.24, h: h - 0.4, d, at: [xc, 0, zw - d / 2], round: 0.26, batter: 0.16 }], { more: [prism(side, -long / 2 + 0.14, long / 2 - 0.14, 0.08).at(xc, 0, 0, Math.PI / 2), box(0.85, top + 0.85, 0.75, 0.16).at(at(0.64), 0, zr - 0.35)], cell: 0.1 });
  // --- The roof. It has the back of an animal that sleeps.
  const run = zr - eave, drop = top - 2.18, back = zw - d - zr; b.at([xc, top, zr], 0, () => gable(b, long + 0.45, [Math.abs(run), Math.abs(back) + 0.45], drop, tile, { sag: 0.34, kick: 0.22, size: 0.3, gone: own.alive ? 0.008 : 0.05 }));
  b.at([at(0.64), top + 0.84, zr - 0.35], 0, () => { b.lathe([[0.5, 0], [0.56, 0.07], [0.46, 0.16], [0.3, 0.16], [0.28, 0]], 14, { color: own.dress.foot, kind: 'stone', wear: 0.3 }); for (const s of [-1, 1]) b.at([s * 0.14, 0.1, 0], 0, () => b.lathe([[0.1, 0], [0.11, 0.4], [0.14, 0.44], [0.09, 0.44]], 10, { color: tinted(b, HUE.tile, 0.1), kind: 'terracotta', wear: 0.3 })); });
  if (own.dress.roof === HUE.moss || own.alive) own.extra(b, 0.6, () => b.at([at(0.2), top - drop * 0.62, lerp(zr, eave, 0.62)], 0, () => foliage(b, [{ at: [0, 0.12, 0], r: 0.35 }, { at: [0.5, 0.05, 0.15], r: 0.26 }], { leaf: 0.16, flower: 0.3 })));
  // --- The posts: trees that were not worth anything else. The beam follows them, not the other way round.
  const posts = [0.02, 0.2, 0.36, 0.51, 0.68, 0.96], pz = eave - 0.42, high = (t: number) => 2.12 - 0.17 * Math.sin(Math.PI * t); for (const t of posts) trunk(b, [at(t) + b.between(-0.06, 0.06), 0, pz + 0.05], [at(t), high(t) - 0.1, pz], 0.1, own.wood, 0.34); for (let k = 1; k < posts.length; k++) bar(b, [at(posts[k - 1]) - 0.1, high(posts[k - 1]) - 0.04, pz], [at(posts[k]) + 0.1, high(posts[k]) - 0.04, pz], 0.16, 0.17, own.wood);
  b.at([xc, 0.02, (zw + eave) / 2 - 0.1], 0, () => b.box(long - 0.2, 0.09, Math.abs(zw - eave) + 0.35, { color: mix(own.dress.foot, 0xc9b08c, 0.45), kind: 'stone', wear: 0.3, bevel: 0.03, soft: true }));
  // --- Under it, from left to right: who sleeps, who mends, who comes back, what waits.
  b.at([at(0.1), 0.1, zw - 0.55], 0, () => fallen(b, 0.9, 0.9, 0.35, 24));
  own.extra(b, 0.2, () => { for (const [t, c] of [[0.335, 0xa98a5e], [0.495, 0x8f7a56]] as const) b.at([at(t), 2.0, zw + 0.06], 0, () => folded(b, c)); }); b.at([at(0.28), 0.1, pz - 0.25], 0.5, () => { b.at([0, 0, 0], 0, () => chair(b, own.dress.door)); own.lived(b, () => { b.at([0.75, 0, 0.0], 0, () => { basket(b, 0.24, 0.24); for (let k = 0; k < 9; k++) b.tube([[0.1 * Math.cos(k), 0.2, 0.1 * Math.sin(k)], [-0.25, 0.42 - 0.02 * k, 0.06 * Math.sin(k * 2)], [-0.62, 0.5, 0.08 * Math.cos(k * 2)]], 0.011, 3, { color: 0xf6efdc, kind: 'cloth', ghost: true }); }); }); });
  b.at([at(0.555), 0.1, zw + 0.42], 0, () => harvest(b, own, 2)); b.at([at(0.82), 0.1, zw - 0.35], 0.0, () => { b.at([0, 0, -0.75], 0, () => fallen(b, 1.6, 1.2, 1.0, 60)); b.at([0.1, 0, 0.85], 0.35, () => handcart(b, () => b.at([0, 0.05, 0], 0, () => fallen(b, 0.55, 0.85, 0.25, 24)))); });
  own.lived(b, () => { b.at([at(0.485), 1.9, zw + 0.5], 0, () => { b.tube([[0, 0.45, 0], [0, 0.1, 0]], 0.01, 4, { color: 0x3a2c28, kind: 'plain', ghost: true }); lantern(b, 0.1, 0.9, 1, 6); }); b.lamp([at(0.82), 1.7, zw - 0.6], 4.5, 0.9); b.at([at(0.47) + 0.12, 0.1, zw + 0.26], 0, () => wellies(b, 0x6a4128)); for (const [t, r] of [[0.02, 0.28], [0.21, 0.2], [0.72, 0.24]] as const) b.at([at(t) + 0.3, 0, eave + 0.02], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.22 ? 'agave' : 'flower')); });
  // --- The silo: a jar as tall as a house for all that has fallen since spring.
  const sx = w / 2 - silo / 2 - 0.02, sz = -3.35, sr = 1.28, sh = floors > 1 ? 4.6 : 3.6; b.clay(turnedBy((y) => sr + 0.13 * Math.sin((y / sh) * Math.PI) - 0.02 * y, 0.55, sh, sr + 0.3, 0.3).at(sx, 0, sz).uneven(0.03, 0.5, 4, 2), { ...own.wall, color: mix(own.wall.color, own.dress.cloth[1], 0.15) }, { cell: 0.11, error: 0.012 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; b.at([sx + Math.sin(a) * sr * 0.82, 0, sz + Math.cos(a) * sr * 0.82], a, () => { b.box(0.3, 0.62, 0.3, { color: HUE.pale, kind: 'stone', soft: true, bevel: 0.04 }); b.at([0, 0.5, 0], 0, () => b.lathe([[0.2, 0], [0.3, 0.02], [0.28, 0.1], [0.14, 0.12]], 10, { color: HUE.pale, kind: 'stone', soft: true })); }); }
  b.at([sx, sh - 0.04, sz], 0, () => thatch(b, sr + 0.42, 1.75, own.alive)); for (const y of [1.35, 2.5]) b.at([sx, y, sz], 0, () => b.lathe([[sr + 0.09, -0.05], [sr + 0.19, -0.04], [sr + 0.19, 0.04], [sr + 0.09, 0.05]], 26, IRON));
  b.at([sx - 0.1, sh - 1.25, sz + sr + 0.07], 0, () => { b.box(0.62, 0.72, 0.09, { color: own.dress.door, kind: 'wood', wear: 0.3, bevel: 0.015 }); for (const s of [-1, 1]) bar(b, [s * 0.36, -0.06, 0.02], [s * 0.36, 0.8, 0.02], 0.09, 0.1, own.wood); }); for (const s of [-1, 1]) bar(b, [sx - 0.1 + s * 0.2, 0, sz + sr + 1.0], [sx - 0.1 + s * 0.18, sh - 1.05, sz + sr + 0.12], 0.06, 0.06, own.wood); for (let k = 1; k < 9; k++) { const t = k / 9.5; b.tube([[sx - 0.32, (sh - 1.05) * t, lerp(sz + sr + 1.0, sz + sr + 0.12, t)], [sx + 0.12, (sh - 1.05) * t, lerp(sz + sr + 1.0, sz + sr + 0.12, t)]], 0.022, 5, own.wood); }
  // --- The tree stands before the silo, where one sees it from every seat of the porch.
  b.at([w / 2 - 1.55, 0, -0.35], 0.2, () => hoping(b, own, 3.7, 1.2, [-1.75, 0, -0.25], 1.6));
  b.at([at(0.12), 0, zw - d - 1.1], 0, () => windpump(b, own, floors > 1 ? 8.4 : 7.2, 0.35, 1.0));
  own.lived(b, () => {}, () => { b.at([at(0.42), 0.05, eave - 0.2], 0.1, () => dune(b, 4.6, 2.4, 0.55)); b.at([at(0.85), 0.05, zw + 0.6], 0, () => dune(b, 3, 2, 0.45)); });
  b.at([xc, 0, zw - d], Math.PI, () => yard(b, own, long * 0.6, 2.0));
}

/** Three jars turned over and a wall that goes from one to the next: whoever married built another. */
function rounds(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, k = w / 14, front = new Shell(b, own), R1 = 2.15 * k ** 0.6, R2 = 1.65, R3 = 1.12, H1 = 2.7, H2 = 2.35, H3 = floors > 1 ? 6.6 : 5.2;
  const c1: P2 = [-w / 2 + R1 + 0.15, -R1 - 0.55], c2: P2 = [w * 0.06, -5.7], c3: P2 = [w / 2 - R3 - 0.25, -R3 - 1.1], on = (c: P2, r: number, a: number, y = 0): P3 => [c[0] + Math.sin(a) * r, y, c[1] + Math.cos(a) * r];
  const body = (r: number, h: number, flare = 0.16) => turnedBy((y) => r + flare * Math.max(0, 1 - y / 1.3) - 0.03 * y, -0.12, h, r + 0.3, 0.3);
  front.door({ at: on(c1, R1, 0.35), yaw: 0.35, w: 0.95, ajar: own.alive ? 0.7 : 0.15 }).window({ at: on(c1, R1, -0.55, 1.05), yaw: -0.55, w: 0.62, h: 0.8, top: 'arch', leaves: true, box: 0.2 }).window({ at: on(c1, R1, -1.9, 1.15), yaw: -1.9, w: 0.42, h: 0.55 }).window({ at: on(c1, R1, 2.9, 1.15), yaw: 2.9, w: 0.42, h: 0.55 });
  front.door({ at: on(c2, R2, -0.15), yaw: -0.15, w: 0.8, h: 1.75, color: own.dress.cloth[0] }).window({ at: on(c2, R2, 0.75, 1.1), yaw: 0.75, w: 0.42, h: 0.55 }).window({ at: on(c2, R2, 3.1, 1.15), yaw: 3.1, w: 0.42, h: 0.55 });
  front.door({ at: on(c3, R3, -0.35), yaw: -0.35, w: 0.72, h: 1.65 });
  // The tower of those who come and go by the air: seeds with wings, dust, a bird once. One hole each.
  for (let row = 0; row < (floors > 1 ? 4 : 3); row++) for (let q = 0; q < 7; q++) { const a = -1.15 + q * 0.38 + 0.19 * (row % 2), y = H3 - 0.75 - row * 0.5; front.hole({ flat: archway(0.2, 0.28, 0, 0), at: on(c3, R3 - 0.03 * y, a, y), yaw: a, deep: 0.35, flare: 0.02 }); }
  if (floors > 1) front.window({ at: on(c3, R3 - 0.06, 0.5, 2.6), yaw: 0.5, w: 0.36, h: 0.5 });
  // --- The wall between them: it goes where the ground allowed it, lower as the stones gave out.
  const arc = (from: P3, to: P3, belly: number, h: number, h2: number) => { const n = 12, at = (t: number): P2 => [lerp(from[0], to[0], t), -(lerp(from[2], to[2], t) + belly * Math.sin(t * Math.PI))], ring: P2[] = []; for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); ring.push([x, y - 0.2]); } for (let i = n; i >= 0; i--) { const [x, y] = at(i / n); ring.push([x, y + 0.2]); } return prism(outline(ring), -0.1, Math.max(h, h2), 0.12).at(0, 0, 0, 0, -Math.PI / 2); };
  const gate = c1[0] + R1 + 1.45, za = -0.95, low = arc([gate + 0.75, 0, za + 0.05], on(c3, R3 * 0.7, -1.3), 0.45, 0.95, 0.95), rear = arc(on(c2, R2 * 0.8, 1.6), on(c3, R3 * 0.8, 3.3), -0.5, 1.5, 1.5), left = arc(on(c1, R1 * 0.8, 2.6), on(c2, R2 * 0.8, -1.7), -0.4, 1.5, 1.5);
  front.raise([{ w: 0.62, h: 1.75, d: 0.62, at: [gate - 0.72, 0, za], round: 0.2, batter: 0.1 }, { w: 0.62, h: 1.6, d: 0.62, at: [gate + 0.72, 0, za], round: 0.2, batter: 0.1 }], { more: [fuse(0, body(R1, H1).at(c1[0], 0, c1[1])), body(R2, H2).at(c2[0], 0, c2[1]), body(R3, H3, 0.2).at(c3[0], 0, c3[1]), low, rear, left, cylinder(R3 + 0.12, 0.16, 0.06).at(c3[0], H3 - 2.45, c3[1])], cell: 0.11 });
  b.at([c1[0], H1 - 0.05, c1[1]], 0, () => thatch(b, R1 + 0.5, 2.7, own.alive)); b.at([c2[0], H2 - 0.05, c2[1]], 1, () => thatch(b, R2 + 0.45, 2.15, own.alive)); b.at([c3[0], H3 - 0.05, c3[1]], 2, () => thatch(b, R3 + 0.36, 1.5, own.alive));
  // Under each hole a perch; the paint has come down from there.
  for (let q = 0; q < 5; q++) { const a = -0.96 + q * 0.38, y = H3 - 1.3; const p = on(c3, R3 - 0.02 * y, a, y); b.tube([p, [p[0] + Math.sin(a) * 0.2, y, p[2] + Math.cos(a) * 0.2]], 0.016, 4, own.wood); }
  // A smoke hole that wears a jar.
  b.at([c1[0] - 0.75, H1 + 1.15, c1[1] - 0.55], 0, () => b.lathe([[0.24, -0.3], [0.25, 0.35], [0.31, 0.4], [0.2, 0.42]], 12, { color: HUE.tile, kind: 'terracotta', wear: 0.3 }));
  // The gate: a hurdle on one hinge.
  b.at([gate - 0.42, 0.12, za + 0.1], own.alive ? 1.15 : 0.12, () => { for (const y of [0, 0.42, 0.85]) bar(b, [0, y, 0], [0.9, y + 0.02, 0], 0.05, 0.07, { ...own.wood, color: own.dress.door }); for (const x of [0.04, 0.46, 0.88]) bar(b, [x, -0.05, 0.03], [x, 1.02, 0.03], 0.06, 0.05, { ...own.wood, color: own.dress.door }); bar(b, [0.04, 0.05, 0.05], [0.88, 0.85, 0.05], 0.05, 0.05, own.wood); });
  // --- In the arms of the wall.
  const m = (gate + 0.7 + c3[0] - R3) / 2; b.at([m + 0.15, 0, -2.75], 0.3, () => hoping(b, own, 3.9, 1.3, [-1.5, 0, 1.0], 2.6)); b.at([gate - 0.35, 0, -3.35], 0.3, () => well(b, own, 0.56));
  b.at([c3[0] - 0.55, 0, -5.9], 0, () => giving(b, own, 5.2, 1.75));
  b.at([c1[0] + 0.75, 0, -6.2], 0, () => windpump(b, own, floors > 1 ? 7.8 : 6.9, 0.35, 0.95));
  // --- Before it.
  b.at([m - 0.5, 0, za + 0.95], 0, () => harvest(b, own, own.some(1, 3))); own.extra(b, 0.4, () => b.at([gate - 1.5, 0, za + 0.75], 0.7, () => handcart(b, () => b.at([0, 0.05, 0], 0, () => fallen(b, 0.55, 0.85, 0.25, 24)))));
  b.at(on(c1, R1 + 0.02, -0.1, 1.95), -0.1, () => folded(b, own.alive ? 0xa98a5e : 0xb5a07c));
  own.lived(b, () => { b.at(on(c1, R1 - 0.02, 0.72, 1.9), 0.72, () => bracket(b, 0.42, () => lantern(b, 0.14, 0.85, 1, 6))); b.lamp([c2[0] - 0.3, 1.8, c2[1] + R2 + 0.6], 4.5, 0.8); b.at(on(c1, R1 + 0.42, -1.05), 0, () => pot(b, 0.27, 0.44, HUE.tile, 'agave')); b.at(on(c1, R1 + 0.35, 0.02), 0, () => wellies(b, 0x6a4128)); b.at(on(c3, R3 + 0.4, 0.45), 0, () => pot(b, 0.2, 0.32, HUE.tile, 'flower')); }, () => { b.at([gate, 0.02, za + 0.2], 0.1, () => dune(b, 3.6, 2.2, 0.5)); b.at([m, 0.02, za + 0.6], 0, () => dune(b, 3.6, 1.8, 0.55)); });
  b.at([c2[0], 0, c2[1] - R2 - 0.02], Math.PI, () => yard(b, own, 1.7, 1.9, false)); void rect;
}

/** Nobody picks here. One stretches a net, one sits down, and what is ripe comes when it wants. */
export const TYPE: Typology = {
  name: 'Ferme isolée', floors: [1, 2], width: [13, 17], deep: 9, matters: ['adobe', 'lime', 'stone', 'brick'], dresses: ['belt', 'gardens', 'edge', 'petals', 'cliff'],
  plans: ['La cour fermée', 'La longère', 'Les trois ronds'],
  draw(b, own) { [yardFarm, longhouse, rounds][own.plan](b, own); },
};
