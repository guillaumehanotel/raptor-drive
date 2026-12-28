import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, fuse, outline, prism } from '../../architecture/clay/sdf';
import { curve, type Builder, type P2, type P3 } from '../../architecture/mesh';
import { bracket, climber, foliage, HUE, lantern, pot } from '../../quarter/fittings';
import { bucket, chair, rope } from '../../quarter/parts-a';
import { handcart } from '../../quarter/parts-C';
import { ladder, trunk } from '../civic';
import { turnedBy } from '../craft';
import { Own, type Typology } from '../design';
import { dune, IRON, leaves, lerp, mix, orchard, pannier, pantiles, ridge, shadoof, TAU, thatch, wellies, well, windpump, yard } from '../land';
import { bar, Shell } from '../shell';

const roofOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
/** Whoever hopes has a chair, and beside it a pail that is ready. */
function seat(b: Builder, own: Own, at: P3, yaw: number): void {
  b.at(at, yaw, () => { if (own.alive) { chair(b, own.dress.door); b.at([0.44, 0, 0.12], 0, () => bucket(b, 0.15, 0.27, 0x9b938a, HUE.water)); own.extra(b, 0.3, () => b.at([-0.42, 0.33, 0.1], 0.4, () => { lantern(b, 0.1, 0.9, 1, 4.5); b.tube([[-0.07, 0.02, 0], [0, 0.17, 0], [0.07, 0.02, 0]], 0.009, 4, IRON); })); } else b.at([0, 0.16, 0], 0, () => chair(b, own.dress.door), 0, 1.45); });
}
/** What has come down, by the basket: brown, gold, brown. */
function harvest(b: Builder, own: Own, count: number): void { for (let k = 0; k < count; k++) b.at([k * 0.55 + b.between(-0.05, 0.05), 0, b.between(-0.08, 0.08)], b.random() * 6, () => pannier(b, 0.23, 0.26, () => (own.alive ? foliage(b, [{ at: [0, 0.04, 0], r: 0.19 }], { low: 0x8a5a26, high: 0xcf9440, leaf: 0.12, thick: 1.2 }) : undefined))); }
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
  // The two gables carry the ridge; between them the roof sags as it likes, over nothing.
  const under = (z0: number, z1: number, low: number) => prism(outline([[-hw / 2 + 0.06, h - 0.3], [hw / 2 - 0.06, h - 0.3], [hw / 2 - 0.06, h - 0.12 - low * 0.5], [0, h + rise - 0.08 - low], [-hw / 2 + 0.06, h - 0.12 - low * 0.5]]), z0, z1, 0.05).at(hx, 0, zf - hd / 2), peak = fuse(0, under(hd / 2 - 0.45, hd / 2 - 0.06, 0), under(-hd / 2 + 0.06, -hd / 2 + 0.45, 0), under(-hd / 2 + 0.3, hd / 2 - 0.3, 0.42));
  // --- One wall after another: high by the gate, low where one leans to talk, and where the tree was, lower still.
  front.raise([{ w: hw, h: h - 0.12, d: hd, at: [hx, 0, zf - hd / 2], round: 0.28, batter: 0.2 }, { w: gw, h: 2.85, d: 0.72, at: [gx, 0, zw], round: 0.2, batter: 0.1 }, { w: 0.5, h: 1.75, d: 0.42, at: [x0 + hw + 0.12, 0, zw], round: 0.12, batter: 0.06 },
    { w: mid - gx - gw / 2 + 0.2, h: 1.6, d: 0.42, at: [(gx + gw / 2 + mid) / 2, 0, zw], round: 0.12, batter: 0.08 }, { w: right - mid, h: 0.92, d: 0.46, at: [(mid + right) / 2, 0, zw + 0.02], round: 0.16, batter: 0.08 }, { w: 0.44, h: 1.15, d: zw - zb, at: [right - 0.05, 0, (zw + zb) / 2], round: 0.16, batter: 0.08 }, { w: right - x0 - hw, h: 1.95, d: 0.42, at: [(x0 + hw + right) / 2, 0, zb + 0.15], round: 0.14, batter: 0.08 }],
    { more: [peak, box(0.75, 1.35, 0.75, 0.16).at(right - 0.1, 0, zw), box(0.7, h + rise + 0.75, 0.62, 0.14).at(hx - 0.7, 0, zf - hd + 0.55)], cell: 0.125, cut: [ellipsoid(0.5, 0.28, 0.5).at(lerp(mid, right, 0.55), 0.96, zw)] });
  b.at([hx, h + rise + 0.2, zf - hd / 2], Math.PI / 2, () => gable(b, hd + 0.5, [hw / 2 + 0.3, hw / 2 + 0.3], rise + 0.25, tile, { sag: 0.16, kick: 0.25, size: 0.33, gone: own.alive ? 0.01 : 0.06 }));
  b.at([gx, 2.85, zw], 0, () => backOf(b, gw + 0.35, tile, 0.62)); b.at([(gx + gw / 2 + mid) / 2 + 0.05, 1.6, zw], 0, () => backOf(b, mid - gx - gw / 2 - 0.1, tile)); b.at([hx - 0.7, h + rise + 0.72, zf - hd + 0.55], 0, () => b.lathe([[0.42, 0], [0.47, 0.06], [0.38, 0.14], [0.24, 0.14], [0.22, 0]], 14, { color: own.dress.foot, kind: 'stone', wear: 0.3 }));
  // The gate: two leaves of board, one of which has not been shut since the drought.
  for (const s of [-1, 1]) b.at([gx + s * 0.72, 0.05, zw - 0.1], s > 0 ? (own.alive ? 1.35 : 0.5) : own.alive ? -0.25 : -0.08, () => { for (let k = 0; k < 4; k++) b.at([-s * (0.09 + k * 0.175), 0, 0], 0, () => b.box(0.165, 1.52 + 0.09 * k, 0.05, { color: tinted(b, own.dress.door, 0.08), kind: 'wood', wear: 0.3, bevel: 0.01 })); for (const y of [0.3, 1.2]) b.at([-s * 0.35, y, 0.035], 0, () => b.box(0.7, 0.1, 0.05, { ...own.wood })); });
  b.at([gx, 2.42, zw + 0.42], 0, () => folded(b, own.alive ? 0xa98a5e : 0xb5a07c));
  // --- Within: the awning along the house, the well in the middle of everything, sheds against the far wall.
  b.at([x0 + hw + 0.05, 2.27, zf - 4.0], Math.PI / 2, () => { pantiles(b, 4.4, 1.5, 0.36, tile, { sag: 0.08 }); for (const x of [-2, 0, 2]) trunk(b, [x, -2.27, 1.32], [x, -0.52, 1.32], 0.075, own.wood, 0.25); bar(b, [-2.2, -0.48, 1.32], [2.2, -0.5, 1.32], 0.13, 0.14, own.wood); });
  const sw = Math.min(4.6, (right - x0 - hw) * 0.42), sx = right - sw - 0.35; b.at([gx + 0.35, 0, -3.4], 0.4, () => well(b, own));
  b.at([sx + sw / 2, 2.45, zb + 0.3], 0, () => { pantiles(b, sw, 1.9, 0.6, tile, { sag: 0.14 }); for (const x of [-sw / 2 + 0.15, sw / 2 - 0.15]) trunk(b, [x, -2.45, 1.7], [x, -0.72, 1.7], 0.08, own.wood, 0.25); bar(b, [-sw / 2, -0.68, 1.7], [sw / 2, -0.7, 1.7], 0.14, 0.14, own.wood); });
  b.at([sx + sw / 2, 0, zb + 1.1], 0, () => leaves(b, sw * 0.8, 1.2, 0.8, 50));
  // --- The two trees, and what is between them: one gives, one is given a chance. Their nets pass over the wall.
  b.at([right - 0.7, 0, zb - 1.0], 0, () => windpump(b, own, 9.6, 0.35, 1.2));
  const gxt = gx + gw / 2 + 0.55; orchard(b, own, [gxt, 0, -5.6], [gxt + 1.55, 2.0, -4.0], { gives: true, h: 6.3, spread: 2.3, poles: [[gxt - 0.5, 2.75, -3.2], [gxt + 1.2, 2.85, -2.1], [gxt + 3.2, 3.1, -3.6]] });
  const nx = right - 2.55; orchard(b, own, [right - 0.75, 0, -2.6], [nx, 1.3, -1.8], { gives: false, h: 4.9, spread: 1.9, poles: [[nx - 1.6, 2.65, -2.8], [nx - 1.4, 2.2, -0.35], [nx + 0.95, 2.35, -0.3]] });
  seat(b, own, [nx - 0.3, 0, zw + 0.68], Math.PI + 0.25);
  // --- Before the wall.
  b.at([gx + gw / 2 + 1.75, 0, zw + 0.55], 0, () => harvest(b, own, own.some(1, 2))); own.extra(b, 0.35, () => b.at([gx + gw / 2 + 0.75, 0, zw + 0.75], 0.5, () => handcart(b, () => b.at([0, 0.05, 0], 0, () => leaves(b, 0.55, 0.85, 0.25, 24)))));
  own.lived(b, () => { b.at([gx + 1.0, 2.0, zw + 0.4], 0, () => bracket(b, 0.4, () => lantern(b, 0.14, 0.85, 1, 6))); b.lamp([x0 + hw + 0.9, 1.9, zf - 3.6], 5, 1); for (const [x, r] of [[hx - 1.6, 0.27], [hx + 0.2, 0.2]] as const) b.at([x, 0, zf + 0.38], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.25 ? 'agave' : 'flower')); own.extra(b, 0.3, () => { rope(b, [x0 + hw + 0.1, 2.0, zf - 2.2], [sx + 0.15, 2.0, zb + 2.0], 0.16); for (const [t, c] of [[0.3, own.dress.cloth[0]], [0.55, HUE.linen], [0.78, own.dress.cloth[1]]] as const) b.at([lerp(x0 + hw, sx, t), 1.86, lerp(zf - 2.2, zb + 2, t)], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.6, -0.7 * v, 0.03 * Math.sin(u * 9)], 5, 3, 0.012, { color: c, kind: 'cloth', wear: 0.2, ghost: true })); }); b.at([hx + 1.35, 0, zf + 0.32], 0.2, () => wellies(b, 0x6a4128)); }, () => { b.at([gx, 0.02, zw + 0.3], 0.1, () => dune(b, 3.4, 2.2, 0.5)); b.at([lerp(mid, right, 0.5), 0.02, zw + 0.5], 0, () => dune(b, 4, 2, 0.6)); });
  b.at([hx, 0, zf - hd], Math.PI, () => yard(b, own, hw - 0.4, h - 0.4));
}

/** One roof for everybody, so low at one end that children go up it; under its edge, all that one does in a day. */
function longhouse(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, silo = 3.0, bay = 1.25, wait = 3.0, long = w - silo - bay - wait, x0 = -w / 2 + wait, xc = x0 + long / 2, top = floors > 1 ? 5.9 : 4.7, zr = -4.3, zw = -2.35, h = floors > 1 ? 3.7 : 2.5, d = 4.6, tile = roofOf(own), front = new Shell(b, own), eave = -0.45;
  const at = (t: number) => x0 + long * t;
  front.door({ at: [at(0.42), 0, zw], w: 0.95, ajar: own.alive ? 0.6 : 0.1 }).window({ at: [at(0.27), 1.0, zw], w: 0.75, h: 0.9, leaves: true, box: 0.2 }).window({ at: [at(0.57), 1.05, zw], w: 0.6, h: 0.8, pot: 0.3 }).hole({ flat: archway(1.9, 2.05, 0, 0), at: [at(0.82), 0, zw], deep: 2.2 }).hole({ flat: archway(0.9, 1.15, 0, 0), at: [at(0.1), 0, zw], deep: 1.2 });
  for (const t of [0.2, 0.5, 0.78]) front.window({ at: [at(t), 1.0, zw - d], yaw: Math.PI, w: 0.5, h: 0.65 }); front.window({ at: [x0 + 0.12, 1.1, zw - 2], yaw: -Math.PI / 2, w: 0.5, h: 0.65 }); if (floors > 1) front.window({ at: [x0 + long - 0.12, 3.6, zr], yaw: Math.PI / 2, w: 0.6, h: 0.8, leaves: true });
  const side = (low: number) => outline([[-zw - 0.04, 0], [-zw - 0.04, h - 0.35 - low * 0.4], [-zr, top - 0.32 - low], [-zw + d - 0.04, h - 0.35 - low * 0.4], [-zw + d - 0.04, 0]]);
  front.raise([{ w: long - 0.24, h: h - 0.4, d, at: [xc, 0, zw - d / 2], round: 0.26, batter: 0.16 }], { more: [prism(side(0), -long / 2 + 0.14, -long / 2 + 0.5, 0.08).at(xc, 0, 0, Math.PI / 2), prism(side(0), long / 2 - 0.5, long / 2 - 0.14, 0.08).at(xc, 0, 0, Math.PI / 2), prism(side(0.45), -long / 2 + 0.3, long / 2 - 0.3, 0.08).at(xc, 0, 0, Math.PI / 2), box(0.85, top + 0.85, 0.75, 0.16).at(at(0.64), 0, zr - 0.35)], cell: 0.1 });
  // --- The roof. It has the back of an animal that sleeps.
  const run = zr - eave, drop = top - 2.18, back = zw - d - zr; b.at([xc, top, zr], 0, () => gable(b, long + 0.45, [Math.abs(run), Math.abs(back) + 0.45], drop, tile, { sag: 0.34, kick: 0.22, size: 0.335, gone: own.alive ? 0.008 : 0.05 }));
  b.at([at(0.64), top + 0.84, zr - 0.35], 0, () => { b.lathe([[0.5, 0], [0.56, 0.07], [0.46, 0.16], [0.3, 0.16], [0.28, 0]], 14, { color: own.dress.foot, kind: 'stone', wear: 0.3 }); for (const s of [-1, 1]) b.at([s * 0.14, 0.1, 0], 0, () => b.lathe([[0.1, 0], [0.11, 0.4], [0.14, 0.44], [0.09, 0.44]], 10, { color: tinted(b, HUE.tile, 0.1), kind: 'terracotta', wear: 0.3 })); });
  // --- The posts: trees that were not worth anything else. The beam follows them, not the other way round.
  const posts = [0.02, 0.2, 0.36, 0.51, 0.68, 0.96], pz = eave - 0.42, high = (t: number) => 2.12 - 0.17 * Math.sin(Math.PI * t); for (const t of posts) trunk(b, [at(t) + b.between(-0.06, 0.06), 0, pz + 0.05], [at(t), high(t) - 0.1, pz], 0.1, own.wood, 0.34); for (let k = 1; k < posts.length; k++) bar(b, [at(posts[k - 1]) - 0.1, high(posts[k - 1]) - 0.04, pz], [at(posts[k]) + 0.1, high(posts[k]) - 0.04, pz], 0.16, 0.17, own.wood);
  // It has had water for thirty years: up the first post, over the edge, and thinner toward the ridge.
  own.extra(b, 0.45, () => { const y = (z: number) => top - drop * (((zr - z) / run) + 0.22 * ((zr - z) / run) * (1 - (zr - z) / run)) + 0.16; const e = at(0.96); for (const [n, line] of ([[0, [[e - 0.14, 0, pz + 0.12], [e + 0.08, 0.9, pz + 0.1], [e - 0.13, 1.7, pz + 0.12], [e - 0.1, 2.12, eave + 0.1], [e - 0.4, y(eave - 0.35), eave - 0.35], [e - 0.75, y(-1.5), -1.5], [e - 0.6, y(-2.4), -2.4]]], [1, [[e - 0.4, y(eave - 0.35), eave - 0.35], [e - 0.95, y(eave - 0.45), eave - 0.45], [e - 1.6, y(eave - 0.7), eave - 0.7]]]] as [number, P3[]][])) { b.tube(curve(line, 18), (t) => (n ? 0.022 : 0.05) * (1 - 0.75 * t), 6, { color: 0x6e4d38, kind: 'wood', ghost: true }); if (own.alive) climber(b, n ? line : line.slice(3), { r: 0.24, hang: 0.35, flower: 0.45, thick: 0.75, stem: false }); } });
  b.at([xc, 0.02, (zw + eave) / 2 - 0.1], 0, () => b.box(long - 0.2, 0.09, Math.abs(zw - eave) + 0.35, { color: mix(own.dress.foot, 0xc9b08c, 0.45), kind: 'stone', wear: 0.3, bevel: 0.03, soft: true }));
  // --- Under it, from left to right: who sleeps, who mends, who comes back, what waits.
  b.at([at(0.1), 0.1, zw - 0.55], 0, () => leaves(b, 0.9, 0.9, 0.35, 24));
  own.extra(b, 0.2, () => { for (const [t, c] of [[0.335, 0xa98a5e], [0.495, 0x8f7a56]] as const) b.at([at(t), 2.0, zw + 0.06], 0, () => folded(b, c)); }); b.at([at(0.28), 0.1, pz - 0.25], 0.5, () => { b.at([0, 0, 0], 0, () => chair(b, own.dress.door)); own.lived(b, () => { b.at([0.75, 0, 0.0], 0, () => { pannier(b, 0.24, 0.24); for (let k = 0; k < 9; k++) b.tube([[0.1 * Math.cos(k), 0.2, 0.1 * Math.sin(k)], [-0.25, 0.42 - 0.02 * k, 0.06 * Math.sin(k * 2)], [-0.62, 0.5, 0.08 * Math.cos(k * 2)]], 0.011, 3, { color: 0xf6efdc, kind: 'cloth', ghost: true }); }); }); });
  b.at([at(0.555), 0.1, zw + 0.42], 0, () => harvest(b, own, 2)); b.at([at(0.82), 0.1, zw - 0.35], 0.0, () => { b.at([0, 0, -0.75], 0, () => leaves(b, 1.6, 1.2, 1.0, 60)); b.at([0.1, 0, 0.85], 0.35, () => handcart(b, () => b.at([0, 0.05, 0], 0, () => leaves(b, 0.55, 0.85, 0.25, 24)))); });
  own.lived(b, () => { b.at([at(0.485), 1.9, zw + 0.5], 0, () => { b.tube([[0, 0.45, 0], [0, 0.1, 0]], 0.01, 4, { color: 0x3a2c28, kind: 'plain', ghost: true }); lantern(b, 0.1, 0.9, 1, 6); }); b.lamp([at(0.82), 1.7, zw - 0.6], 4.5, 0.9); b.at([at(0.47) + 0.12, 0.1, zw + 0.26], 0, () => wellies(b, 0x6a4128)); for (const [t, r] of [[0.02, 0.28], [0.21, 0.2], [0.72, 0.24]] as const) b.at([at(t) + 0.3, 0, eave + 0.02], 0, () => pot(b, r, r * 1.6, tinted(b, HUE.tile, 0.1), r > 0.22 ? 'agave' : 'flower')); });
  // --- The silo: a jar as tall as a house for all that has fallen since spring.
  const sx = w / 2 - silo / 2 - 0.02, sz = -3.35, sr = 1.28, sh = floors > 1 ? 4.6 : 3.6; b.clay(turnedBy((y) => sr + 0.13 * Math.sin((y / sh) * Math.PI) - 0.02 * y, 0.55, sh, sr + 0.3, 0.3).at(sx, 0, sz).uneven(0.03, 0.5, 4, 2), { ...own.wall, color: mix(own.wall.color, own.dress.cloth[1], 0.15) }, { cell: 0.11, error: 0.012 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; b.at([sx + Math.sin(a) * sr * 0.82, 0, sz + Math.cos(a) * sr * 0.82], a, () => { b.box(0.3, 0.62, 0.3, { color: HUE.pale, kind: 'stone', soft: true, bevel: 0.04 }); b.at([0, 0.5, 0], 0, () => b.lathe([[0.2, 0], [0.3, 0.02], [0.28, 0.1], [0.14, 0.12]], 10, { color: HUE.pale, kind: 'stone', soft: true })); }); }
  b.at([sx, sh - 0.04, sz], 0, () => thatch(b, sr + 0.4, 1.6, own.alive, { lean: 0.1 })); for (const y of [1.35, 2.5]) b.at([sx, y, sz], 0, () => b.lathe([[sr + 0.09, -0.05], [sr + 0.19, -0.04], [sr + 0.19, 0.04], [sr + 0.09, 0.05]], 26, IRON));
  b.at([sx - 0.1, sh - 1.25, sz + sr + 0.07], 0, () => { b.box(0.62, 0.72, 0.09, { color: own.dress.door, kind: 'wood', wear: 0.3, bevel: 0.015 }); for (const s of [-1, 1]) bar(b, [s * 0.36, -0.06, 0.02], [s * 0.36, 0.8, 0.02], 0.09, 0.1, own.wood); }); for (const s of [-1, 1]) bar(b, [sx - 0.1 + s * 0.2, 0, sz + sr + 1.0], [sx - 0.1 + s * 0.18, sh - 1.05, sz + sr + 0.12], 0.06, 0.06, own.wood); for (let k = 1; k < 9; k++) { const t = k / 9.5; b.tube([[sx - 0.32, (sh - 1.05) * t, lerp(sz + sr + 1.0, sz + sr + 0.12, t)], [sx + 0.12, (sh - 1.05) * t, lerp(sz + sr + 1.0, sz + sr + 0.12, t)]], 0.022, 5, own.wood); }
  // --- Between the two, some sky: the tree that gives looks over the roof, and its net is hung on the house and on the granary.
  const gapx = x0 + long + bay / 2; orchard(b, own, [gapx + 0.2, 0, -7.4], [gapx, 2.3, -5.2], { gives: true, h: 7.4, spread: 2.2, hooks: [[x0 + long - 0.1, 2.95, -3.2], [sx - sr - 0.12, 3.1, sz + 0.2]], poles: [[gapx - 1.2, 3.2, -7.0], [gapx + 1.4, 3.3, -6.6]], hangs: 1 });
  // At the other end, whoever sits on the last chair of the porch has the dead one before him.
  const nx = x0 - 1.55; orchard(b, own, [-w / 2 + 0.35, 0, -2.9], [nx, 1.25, -1.75], { gives: false, h: 4.9, spread: 1.8, hooks: [[at(0.02) - 0.1, 1.95, pz + 0.05]], poles: [[nx - 0.95, 2.1, -0.5], [nx + 0.85, 2.6, -3.4]] }); seat(b, own, [nx + 0.35, 0, -0.35], Math.PI - 0.5);
  b.at([x0 + 1.9, 0, zw - d - 1.5], 0, () => windpump(b, own, floors > 1 ? 7.6 : 6.4, -0.35, 1.05, { wood: true, vane: own.dress.door }));
  own.lived(b, () => {}, () => { b.at([at(0.42), 0.05, eave - 0.2], 0.1, () => dune(b, 4.6, 2.4, 0.55)); b.at([at(0.85), 0.05, zw + 0.6], 0, () => dune(b, 3, 2, 0.45)); });
  b.at([xc, 0, zw - d], Math.PI, () => yard(b, own, long * 0.6, 2.0));
}

/** A jar turned over, one without its lid, and a tower that is older than both: whoever married built beside, and one wall goes around everybody. */
function rounds(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, k = w / 14, front = new Shell(b, own), R1 = 2.15 * k ** 0.6, R2 = 1.75, R3 = 1.2, H1 = 2.6, H2 = 2.75, H3 = floors > 1 ? 6.7 : 5.5;
  const c1: P2 = [-w / 2 + R1 + 0.15, -R1 - 0.55], c3: P2 = [w / 2 - R3 - 0.3, -R3 - 0.9], c2: P2 = [c1[0] + R1 + 1.75, -6.7], on = (c: P2, r: number, a: number, y = 0): P3 => [c[0] + Math.sin(a) * r, y, c[1] + Math.cos(a) * r];
  const body = (r: number, h: number, flare = 0.16) => turnedBy((y) => r + flare * Math.max(0, 1 - y / 1.3) - 0.03 * y, -0.12, h, r + 0.3, 0.3);
  front.door({ at: on(c1, R1, 0.35), yaw: 0.35, w: 0.95, ajar: own.alive ? 0.7 : 0.15 }).window({ at: on(c1, R1, -0.55, 1.0), yaw: -0.55, w: 0.62, h: 0.8, top: 'arch', leaves: true, box: 0.2 }).window({ at: on(c1, R1, -1.9, 1.15), yaw: -1.9, w: 0.42, h: 0.55 }).window({ at: on(c1, R1, 2.9, 1.15), yaw: 2.9, w: 0.42, h: 0.55 });
  front.door({ at: on(c2, R2, -0.3), yaw: -0.3, w: 0.78, h: 1.6, top: 'lintel', color: own.dress.cloth[0] }).window({ at: on(c2, R2, 0.55, 1.35), yaw: 0.55, w: 0.42, h: 0.5 }).window({ at: on(c2, R2, 3.1, 1.15), yaw: 3.1, w: 0.42, h: 0.55 });
  // --- The wall between them: it goes where the ground allowed it, lower as the stones gave out.
  const arc = (from: P3, to: P3, belly: number, h: number) => { const n = 12, at = (t: number): P2 => [lerp(from[0], to[0], t), -(lerp(from[2], to[2], t) + belly * Math.sin(t * Math.PI))], ring: P2[] = []; for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); ring.push([x, y - 0.2]); } for (let i = n; i >= 0; i--) { const [x, y] = at(i / n); ring.push([x, y + 0.2]); } return prism(outline(ring), -0.1, h, 0.12).at(0, 0, 0, 0, -Math.PI / 2); };
  const gate = c1[0] + R1 + 1.4, za = -0.95, low = arc([gate + 0.75, 0, za + 0.05], on(c3, R3 * 0.7, -1.3), 0.45, 0.85), rear = arc(on(c2, R2 * 0.8, 1.6), on(c3, R3 * 0.8, 3.3), -0.5, 1.5), left = arc(on(c1, R1 * 0.8, 2.6), on(c2, R2 * 0.8, -1.7), -0.4, 1.5);
  front.raise([{ w: 0.62, h: 1.75, d: 0.62, at: [gate - 0.72, 0, za], round: 0.2, batter: 0.1 }, { w: 0.62, h: 1.5, d: 0.62, at: [gate + 0.72, 0, za], round: 0.2, batter: 0.1 }], { more: [body(R1, H1).at(c1[0], 0, c1[1]), body(R2, H2).at(c2[0], 0, c2[1]), low, rear, left], cut: [cylinder(R2 - 0.42, 2, 0.05).at(c2[0], H2 - 0.42, c2[1]), ellipsoid(0.7, 0.24, 0.6).at(c2[0] + 0.7, H2 + 0.08, c2[1] + R2 - 0.2)], cell: 0.11 });
  b.at([c1[0], H1 - 0.05, c1[1]], 0, () => thatch(b, R1 + 0.5, 2.75, own.alive, { mended: 0.95, lean: 0.14 }));
  b.at([c1[0] - 0.75, H1 + 1.15, c1[1] - 0.55], 0, () => b.lathe([[0.24, -0.3], [0.25, 0.45], [0.31, 0.5], [0.2, 0.52]], 12, { color: HUE.tile, kind: 'terracotta', wear: 0.3 }));
  // --- The one without a lid: under this sun a roof is a table. What came down whole is laid there to dry.
  b.at([c2[0], H2 - 0.4, c2[1]], 0, () => b.lathe([[R2 - 0.36, 0], [0, 0.03]], 18, { color: 0xc49a70, kind: 'plaster', wear: 0.3 }));
  for (let q = 0; q < 6; q++) { const a = -0.95 + q * 0.34, p = on(c2, R2 - 0.16, a, H2 - 0.52); b.tube([p, [p[0] + Math.sin(a) * 0.42, p[1] - 0.02, p[2] + Math.cos(a) * 0.42]], 0.065, 7, { color: own.dress.wood, kind: 'wood', wear: 0.3 }); }
  own.lived(b, () => { for (let q = 0; q < own.some(15, 6); q++) { const a = -0.9 + q * 0.13 + b.between(-0.03, 0.03), r = b.between(0.075, 0.12); if (q % 6 === 4) continue; b.at(on(c2, R2 - 0.2, a, H2 - 0.03 - (a > 0.12 && a < 0.72 ? 0.13 : 0)), 0, () => b.lathe([[0, 0], [r * 0.8, r * 0.25], [r, r * 0.8], [r * 0.7, r * 1.4], [0.02, r * 1.5], [0, r * 1.8]], 9, { color: b.pick([0xd97a2c, 0xc8542c, 0xe0a03c, 0xb8482f]), kind: 'plain', ghost: true })); } b.at(on(c2, R2 - 0.02, 0.05, H2 - 0.0), 0.05, () => b.sheet((u, v) => [(u - 0.5) * 0.62, 0.05 - 0.75 * Math.max(0, v - 0.2), 0.02 - 0.3 * Math.max(0, 0.2 - v) + 0.02 * Math.sin(u * 8)], 6, 5, 0.012, { color: own.dress.cloth[0], kind: 'cloth', wear: 0.15, ghost: true }, undefined, (_, v) => (Math.floor(v * 7) % 3 === 1 ? 0xd9a441 : own.dress.cloth[0]))); });
  ladder(b, [c2[0] - 1.75, 0, c2[1] + R2 + 0.35], [c2[0] - 1.2, H2 - 0.05, c2[1] + R2 - 0.75], 0.42, own.wood);
  // --- The tower of those who come and go by the air: seeds with wings, dust, a bird once. One hole each. It leans on nobody.
  b.at([c3[0], 0, c3[1]], 0, () => {
    const old = new Own({ ...own.design, matter: own.design.matter === 'stone' ? 'adobe' : 'stone', wear: Math.min(1, own.design.wear + 0.35) }, 0); old.wall.color = mix(own.wall.color, 0xb9a890, 0.62); const tower = new Shell(b, old), at = (a: number, y: number): P3 => [Math.sin(a) * (R3 - 0.03 * y), y, Math.cos(a) * (R3 - 0.03 * y)];
    tower.door({ at: at(-0.45, 0), yaw: -0.45, w: 0.7, h: 1.42, ajar: 0.2, color: own.dress.door }); if (floors > 1) tower.window({ at: at(0.4, 2.6), yaw: 0.4, w: 0.36, h: 0.5 });
    for (let row = 0; row < (floors > 1 ? 4 : 3); row++) for (let q = 0; q < 7; q++) { const a = -1.15 + q * 0.38 + 0.19 * (row % 2); if ((row * 7 + q) % 9 !== 5) tower.hole({ flat: archway(0.2, 0.28, 0, 0), at: at(a, H3 - 1.25 - row * 0.48), yaw: a, deep: 0.35, flare: 0.02 }); }
    tower.raise([], { more: [turnedBy((y) => R3 + 0.24 * Math.max(0, 1 - y / 1.5) - 0.03 * y, -0.4, H3, R3 + 0.3, 0.3), cylinder(R3 + 0.1, 0.17, 0.06).at(0, H3 - 2.72, 0), cylinder(R3 + 0.06, 0.15, 0.05).at(0, H3 - 0.62, 0)], cut: [cylinder(R3 - 0.45, 2, 0.04).at(0, H3 - 0.5, 0), ellipsoid(0.75, 0.5, 0.9).at(-0.85, H3 + 0.12, 0.6), ellipsoid(0.4, 0.3, 0.6).at(0.75, H3 + 0.05, 0.75)], cell: 0.1, chips: 0 });
    for (let q = 0; q < 5; q++) { const a = -0.96 + q * 0.38, p = at(a, H3 - 1.32); b.tube([p, [p[0] + Math.sin(a) * 0.2, p[1], p[2] + Math.cos(a) * 0.2]], 0.016, 4, own.wood); }
    // Up there, four sticks and what is left of a sheet: one keeps the watch for the wind.
    const post = (a: number, y: number): P3 => [Math.sin(a) * 0.72, y, Math.cos(a) * 0.72], tops = [1.25, 1.1, 1.75, 1.85]; for (let q = 0; q < 4; q++) b.tube([post(q * 1.571 + 0.785, H3 - 0.6), post(q * 1.571 + 0.785, H3 + tops[q])], 0.04, 6, own.wood);
    if (own.alive) b.sheet((u, v) => { const c = (i: number): P3 => { const p = post(i * 1.571 + 0.785, H3 + tops[i]); return [p[0] * 1.25, p[1], p[2] * 1.25]; }, [p, q, r, s] = [c(1), c(2), c(0), c(3)], m = (i: number) => lerp(lerp(p[i], q[i], u), lerp(r[i], s[i], u), v); return [m(0), m(1) + 0.02 - 0.5 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), m(2)]; }, 7, 7, 0.014, { color: own.dress.cloth[0], kind: 'cloth', wear: 0.25, ghost: true }, { color: 0xf0dcb8, kind: 'cloth', wear: 0.2, ghost: true }, (_, v) => (Math.floor(v * 5) % 2 ? own.dress.cloth[1] : own.dress.cloth[0]));
    else b.sheet((u, v) => { const p = post(3 * 1.571 + 0.785, H3 + tops[3]); return [p[0] + 0.4 * u, p[1] - 0.9 * v - 0.2 * u, p[2] + 0.1 * Math.sin(v * 6)]; }, 4, 6, 0.012, { color: own.dress.cloth[0], kind: 'cloth', wear: 0.5, ghost: true });
  }, 0.015, 0.05);
  // The gate: a hurdle on one hinge.
  b.at([gate - 0.42, 0.12, za + 0.1], own.alive ? 1.15 : 0.12, () => { for (const y of [0, 0.42, 0.85]) bar(b, [0, y, 0], [0.9, y + 0.02, 0], 0.05, 0.07, { ...own.wood, color: own.dress.door }); for (const x of [0.04, 0.46, 0.88]) bar(b, [x, -0.05, 0.03], [x, 1.02, 0.03], 0.06, 0.05, { ...own.wood, color: own.dress.door }); bar(b, [0.04, 0.05, 0.05], [0.88, 0.85, 0.05], 0.05, 0.05, own.wood); });
  // --- In the arms of the wall: the net of the dead tree is tied to the tower, that of the living one to the roof where all of it dries.
  const nx = c3[0] - R3 - 1.55; b.at([gate + 2.15, 0, -3.7], Math.PI + 0.12, () => shadoof(b, own, 5.9, 1.75));
  orchard(b, own, [Math.max(nx - 1.5, gate + 3.55), 0, -2.75], [nx, 1.35, -1.75], { gives: false, h: 4.8, spread: 1.8, hooks: [[c3[0] - R3 + 0.02, 3.2, c3[1] + 0.35]], poles: [[nx + 0.55, 2.35, -0.2], [nx - 1.35, 2.2, -0.4]], hangs: 2 }); seat(b, own, [nx - 0.45, 0, za + 1.0], Math.PI + 0.2);
  orchard(b, own, [c3[0] - 0.5, 0, -7.2], [c3[0] - 2.1, 1.95, -5.7], { gives: true, h: 6.6, spread: 2.2, poles: [[c3[0] - 1.1, 2.9, -4.2], [c3[0] - 3.6, 2.9, -4.6], [c3[0] - 3.7, 3.0, -6.8]] });
  // --- Before it.
  own.extra(b, 0.4, () => b.at([gate - 1.5, 0, za + 0.75], 0.7, () => handcart(b, () => b.at([0, 0.05, 0], 0, () => leaves(b, 0.55, 0.85, 0.25, 24))))); b.at([gate + 1.2, 0, za + 0.75], 0, () => harvest(b, own, own.some(1, 2)));
  b.at(on(c1, R1 + 0.02, -0.1, 1.95), -0.1, () => folded(b, own.alive ? 0xa98a5e : 0xb5a07c));
  own.lived(b, () => { b.at(on(c1, R1 - 0.02, 0.72, 1.9), 0.72, () => bracket(b, 0.42, () => lantern(b, 0.14, 0.85, 1, 6))); b.lamp([c2[0] - 0.3, 1.8, c2[1] + R2 + 0.6], 4.5, 0.8); b.at(on(c1, R1 + 0.42, -1.05), 0, () => pot(b, 0.27, 0.44, HUE.tile, 'agave')); b.at(on(c1, R1 + 0.35, 0.02), 0, () => wellies(b, 0x6a4128)); b.at(on(c3, R3 + 0.5, 0.45), 0, () => pot(b, 0.2, 0.32, HUE.tile, 'flower')); }, () => { b.at([gate, 0.02, za + 0.2], 0.1, () => dune(b, 3.6, 2.2, 0.5)); b.at([nx, 0.02, za + 0.6], 0, () => dune(b, 3.6, 1.8, 0.55)); });
  b.at([c2[0], 0, c2[1] - R2 - 0.02], Math.PI, () => yard(b, own, 1.7, 1.9, false));
}

/** Nobody picks here. One stretches a net, one sits down, and what is ripe comes when it wants. */
export const TYPE: Typology = {
  name: 'Ferme isolée', floors: [1, 2], width: [14, 18], deep: 9, matters: ['adobe', 'lime', 'stone', 'brick'], dresses: ['belt', 'gardens', 'edge', 'petals', 'cliff'],
  plans: ['La cour fermée', 'La longère', 'Les trois ronds'],
  draw(b, own) { [yardFarm, longhouse, rounds][own.plan](b, own); },
};
