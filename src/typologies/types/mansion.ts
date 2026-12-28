import { tinted } from '../../architecture/clay/masonry';
import { archway, box, capsule, cylinder, ellipsoid, fuse, outline, prism, rect, round, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { awning, boards, foliage, HUE, jug, lantern, pot } from '../../quarter/fittings';
import { balcony } from '../../quarter/parts-C';
import { cushion, roofing } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { stool } from '../../quarter/parts-e';
import { type Own, type Typology } from '../design';
import { vine } from '../front';
import { bar, block, cabin, clipped, column, grille, jet, pergola, pipe, Shell, slabs, slit, stalk, stubs, valve } from '../shell';

const GROUND = 2.85, STOREY = 2.45, TAU = Math.PI * 2;
const level = (k: number): number => (k ? GROUND + (k - 1) * STOREY : 0);
const stoneOf = (own: Own): Look => ({ color: own.alive ? 0xe6d9bd : 0xcdbb9c, kind: 'stone', wear: 0.05 + own.design.wear * 0.15 });
const copperOf = (own: Own): number => (own.alive ? 0x5fa893 : 0x8c8a72);
const tileOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? (own.alive ? HUE.tile : 0xb08068) : own.dress.roof);
/** Big cut stones up a corner, long and short by turns. */
function quoins(b: Builder, x: number, z: number, y0: number, y1: number, side: number, look: Look): void {
  const n = Math.round((y1 - y0) / 0.42); for (let k = 0; k < n; k++) { const long = k % 2 ? 0.34 : 0.52; b.at([x - (side * long) / 2 + side * 0.03, y0 + ((y1 - y0) * k) / n + 0.01, z - (k % 2 ? 0.26 : 0.17) + 0.035], 0, () => block(b, long, (y1 - y0) / n - 0.02, k % 2 ? 0.52 : 0.34, look, 0.004)); }
}
/** A crown of copper leaves round a tank, cut like the rim of a corolla. At the origin: the top of the wall. */
function crown(b: Builder, r: number, h: number, color: number, points = 9): void {
  b.sheet((u, v) => { const a = u * TAU, tip = Math.abs(Math.sin(a * points * 0.5)) ** 0.7, y = v * h * (0.55 + 0.45 * tip), q = r * (1 + 0.05 * v) + 0.3 * v * v * v * (0.4 + 0.6 * tip); return [Math.sin(a) * q, y, Math.cos(a) * q]; }, points * 8, 4, 0.025, { color, kind: 'copper', wear: 0.15, ghost: true }, { color: 0x7a5a40, kind: 'copper' });
  for (let k = 0; k < points; k++) { const a = ((k + 0.5) / points) * TAU; b.tube([0, 0.4, 0.75, 0.98].map((v): P3 => { const q = r * (1 + 0.05 * v) + 0.3 * v ** 3 + 0.015; return [Math.sin(a) * q, v * h, Math.cos(a) * q]; }), (t) => 0.028 - 0.016 * t, 5, { color: HUE.oxide, kind: 'copper', ghost: true }); }
  for (const y of [-0.04, 0.12]) b.at([0, y, 0], 0, () => b.lathe([[r - 0.04, -0.04], [r + 0.05, -0.035], [r + 0.05, 0.035], [r - 0.04, 0.04]], 26, { color: HUE.oxide, kind: 'copper', ghost: true }));
}
/** The paint of the mouldings of a house where one pays somebody to do them. */
const frame = (own: Own): Look => ({ color: own.dress.foot, wear: 0.06 + own.design.wear * 0.12 });
/** A stone fruit on a post, turned on the wheel; one of them has been knocked by a cart. */
function finial(b: Builder, look: Look, knocked: boolean): void {
  b.lathe([[0.13, 0], [0.13, 0.025], [0.07, 0.045], [0.055, 0.08], [0.09, 0.1], [0.145, 0.15], [0.168, 0.21], [0.16, 0.27], [0.125, 0.32], [0.075, knocked ? 0.35 : 0.365], ...(knocked ? [[0.03, 0.335], [0, 0.34]] : [[0.045, 0.4], [0.05, 0.42], [0.02, 0.45], [0, 0.455]]) as P2[]], 24, look);
}
/** What has been put down on the other side of the gate, in line, each with its scarf: all are empty. */
function queue(b: Builder, own: Own, many: number, way: number): void {
  for (let k = 0; k < many; k++) b.apart(() => b.at([way * k * 0.46, 0, b.between(-0.06, 0.06)], b.random() * 6, () => { const h = [0.42, 0.34, 0.5, 0.3, 0.4][k % 5]; jug(b, h, [0x9a5a40, 0x56697f, 0xb98a52, 0x7d8a5a, 0x8f4a44][k % 5]); b.at([0, h * 0.62, 0], 0, () => b.lathe([[h * 0.24, -0.03], [h * 0.29, 0], [h * 0.23, 0.035]], 10, { color: [own.dress.cloth[0], HUE.chevron, HUE.ivory][k % 3], kind: 'cloth', ghost: true })); }));
}

/**
 * Two bodies in an L about a court. Three arches for the shade, a garden on the roof, a tank of which one sees the crown from
 * the whole quarter; and in the court a fountain, that nobody drinks from: it runs for the noise. The gate is new. It is the
 * only new thing of the house, and it stands on the side where one waits with a jug.
 */
function loggia(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), pale = stoneOf(own), ww = w * 0.34, xw = t * (w / 2 - ww / 2), xi = t * (w / 2 - ww), mw = w - ww, xm = -t * (ww / 2), zm = -2.75, zw = -0.1, back = -7.3;
  const mh = level(2), wh = level(n) + (n > 2 ? 0.25 : 0.85), each = (mw - 0.45) / 3, R = 1.12, tx = -t * (w / 2 - R - 0.05), tz = -4.7, th = wh + (n > 2 ? 0.7 : 1.5);
  const at = (k: number) => xm + (k - 1) * each;
  for (let k = 0; k < 3; k++) {
    shell.hole({ flat: archway(each - 0.46, 2.32), at: [at(k), 0.1, zm], deep: 0.5, flare: 0.03, frame: [0.13, 0.06] });
    if (k === 1) shell.window({ at: [at(k), GROUND + 0.14, zm], w: 0.95, h: 1.85, top: 'arch', open: 0xefe2c2, leaves: true, sill: false, frame: true });
    else shell.window({ at: [at(k), GROUND + 0.62, zm], w: 0.72, h: 1.3, top: 'arch', leaves: true, pot: k ? 0.5 : 2, frame: true });
  }
  shell.door({ at: [at(1), 0.14, zm - 2.0], w: 1.0, h: 2.05, stones: true, pane: true });
  shell.window({ at: [at(t > 0 ? 0 : 2), 0.95, zm - 2.0], w: 0.7, h: 1.0, top: 'arch', sill: false });
  // The wing: behind its cage of iron on the street, tall and shut above.
  shell.window({ at: [xw, 1.0, zw], w: 1.0, h: 1.35, top: 'arch', stones: true, pot: 2 });
  shell.window({ at: [xw, GROUND + 0.16, zw], w: 1.0, h: 1.9, top: 'arch', leaves: true, sill: false, frame: true });
  if (n > 2) for (const s of [-1, 1]) shell.window({ at: [xw + s * ww * 0.2, level(2) + 0.85, zw], w: 0.46, h: 0.8, top: 'arch', pot: s > 0 ? 0.6 : 2 });
  shell.window({ at: [xi, GROUND + 0.7, -1.5], yaw: (-t * Math.PI) / 2, w: 0.7, h: 1.15, top: 'arch', leaves: true, pot: 0.4 });
  for (let k = 0; k < 3; k++) { const a = -t * -0.35 + k * 0.4 * t, y = mh + 0.5 + k * ((th - mh - 1.4) / 3); shell.window({ at: [tx + Math.sin(a) * R, y, tz + Math.cos(a) * R], yaw: a, w: 0.26, h: 0.46, top: 'arch', sill: false }); }
  for (const [x, y] of [[xm - t, 1.1], [xm + t, GROUND + 0.9], [xw, 1.1], [xw, GROUND + 0.9]] as const) shell.window({ at: [x, y, back], yaw: Math.PI, w: 0.6, h: 0.9, top: 'arch', pot: 2 });
  // Round holes in the low wall of the garden.
  const holes = Math.max(4, Math.round((mw - 1.2) / 0.62));
  for (let k = 0; k < holes; k++) shell.hole({ flat: round(0.15 * [1, 0.88, 1.12, 0.96, 1.15, 0.9, 1.05][k % 7], 0, 0), at: [xm + ((k + 0.5) / holes - 0.5) * (mw - 0.7), mh + 0.43 + 0.02 * ((k * 3) % 4 - 1.5), zm], deep: 0.7 });
  const more: Shape[] = [cylinder(R, th + 0.4, 0.05).at(tx, -0.4, tz), cylinder(R + 0.09, 0.22, 0.08).at(tx, th - 0.55, tz), box(mw - 0.1, 0.2, 0.36, 0.05).at(xm, mh - 0.3, zm + 0.02), box(ww + 0.12, 0.2, 0.4, 0.05).at(xw, wh - 0.25, zw - 0.02), box(ww + 0.02, 0.12, 0.3, 0.04).at(xw, GROUND - 0.06, zw - 0.06), box(1.5, 0.5, 0.42, 0.08).at(at(t > 0 ? 0 : 2), -0.1, zm - 1.75), box(mw - 0.04, 0.13, 0.3, 0.045).at(xm, GROUND - 0.16, zm - 0.06)];
  shell.raise([
    { w: mw, h: mh + 0.78, d: zm - back, at: [xm, 0, (zm + back) / 2], round: 0.16, batter: 0.08, parapet: [0.78, 0.26], worn: 0.25 },
    { w: ww, h: wh, d: zw - back, at: [xw, 0, (zw + back) / 2], round: 0.16, batter: 0.1 },
  ], { kept: true, trim: frame(own), more, cut: [box(mw - 0.85, 2.52, 1.66, 0.06).at(xm + t * 0.05, 0.1, zm - 1.18)] });
  quoins(b, t * (w / 2), zw, 0.45, wh - 0.35, t, pale); quoins(b, xi, zw, 0.45, wh - 0.35, -t, pale);
  // Drums under the arches, their floor of stone.
  for (let k = 0; k < 4; k++) b.at([at(0) + (k - 0.5) * each, 0.1, zm + 0.08], 0, () => column(b, 1.72, 0.11, pale));
  b.at([xm + t * 0.0, 0, zm + 0.12], 0, () => slabs(b, mw - 0.1, 0.12, 0.6, pale, 0.9)); b.at([xm, 0.02, zm - 1.1], 0, () => b.box(mw - 0.9, 0.1, 1.8, { color: own.dress.foot, kind: 'terracotta', wear: 0.1 }));
  b.at([xm, mh + 0.76, zm - 0.13], 0, () => slabs(b, mw - 0.1, 0.09, 0.38, pale, 0.75));
  b.at([at(1), 2.5, zm - 1.0], 0, () => lantern(b, 0.3, 1.1, own.alive ? 1 : 0, 7));
  b.at([xw - t * ww * 0.36, 2.35, zw + 0.02], 0, () => { bar(b, [0, 0, -0.05], [0, 0.05, 0.32], 0.045, 0.05, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.27], 0, () => lantern(b, 0.06, 0.8, own.alive ? 1 : 0, 5)); });
  // A cage on the window of the street, the balcony one never stands on.
  b.at([xw, 0.95, zw + 0.03], 0, () => { b.at([0, -0.06, 0.12], 0, () => b.box(1.42, 0.07, 0.36, pale)); b.at([-0.58, 0, 0.24], 0, () => grille(b, 1.16, 1.5, { each: 0.165, color: 0x4a4038, tip: 0x8a6a3a, wear: 0.25 })); for (const s of [-1, 1]) b.tube([[s * 0.58, 1.18, 0], [s * 0.58, 1.18, 0.24]], 0.016, 5, { color: 0x4a4038, kind: 'metal' }); });
  b.at([xw, GROUND - 0.02, zw + 0.02], 0, () => balcony(b, Math.min(2.1, ww - 0.5), 0.92, 0.85, (l, h) => b.at([-l / 2, 0, 0], 0, () => grille(b, l, h * 0.92, { each: 0.17, color: 0x4a4038, tip: 0x8a6a3a, wear: 0.25 })), { color: own.dress.wood, struts: 3 }));
  b.at([at(1), GROUND - 0.0, zm + 0.02], 0, () => { b.at([0, -0.1, 0.18], 0, () => b.box(1.7, 0.12, 0.62, pale)); for (const s of [-1, 1]) b.at([s * 0.62, -0.42, 0.1], 0, () => b.slab([[-0.09, 0], [0.09, 0], [0.09, 0.32], [-0.09, 0.32]], 0.32, pale)); b.at([-0.78, 0.02, 0.44], 0, () => grille(b, 1.56, 0.82, { each: 0.17, color: 0x4a4038, tip: 0x8a6a3a, wear: 0.25 })); });
  b.at([xw, GROUND + 2.25, zw + 0.02], 0, () => awning(b, 1.5, { out: 0.75, drop: 0.36, a: own.dress.cloth[0], c: own.dress.cloth[1], hem: 0.16, tired: own.alive ? 0 : 1 }));
  // Roof of the wing.
  const roof = (yaw: number, run: number) => b.at([xw, wh + 0.95, zw - 2.0], yaw, () => roofing(b, ww + 0.5, { run, drop: run * 0.46, sag: 0.05, color: tileOf(own), tile: 0.38, step: 0.52, ridge: !yaw, rafters: 0.7 }));
  roof(0, 2.3); roof(Math.PI, 2.3); for (const s of [-1, 1]) b.at([xw + s * (ww / 2 - 0.1), wh - 0.1, zw - 2.0], Math.PI / 2, () => b.slab([[-2.0, 0], [2.0, 0], [0, 0.98]], 0.12, own.wall));
  // --- The tank and its crown; its water comes down in the garden first.
  b.at([tx, th, tz], 0, () => { crown(b, R + 0.02, 0.85, copperOf(own)); if (own.alive) b.at([0, 0.2, 0], 0, () => b.lathe([[R, 0], [0, 0.01]], 20, { color: 0x4f9fa0, kind: 'water' })); });
  // From the ring of the tank to the fountain: over the low wall, down the corner of the court, across under the flags' edge.
  const cx = (-t * w) / 2 + t * (mw / 2), cz = (zm + zw) / 2 + 0.12, basin = Math.min(0.92, mw * 0.14), dx = -t * (w / 2 - 0.13), dz = zm + 0.17;
  pipe(b, [[tx, th + 0.02, tz + R + 0.03], [tx, th - 0.12, tz + R + 0.17], [tx, mh + 1.02, tz + R + 0.17], [dx, mh + 1.02, zm - 0.5], [dx, mh + 1.0, dz], [dx, 0.2, dz], [cx - t * basin * 0.3, 0.2, dz + 0.1], [cx - t * basin * 0.3, 0.3, cz - basin * 0.9]], 0.06);
  b.at([dx, 1.3, dz + 0.05], 0, () => valve(b, 0.16, 0.1, 5));
  { const k = t > 0 ? 1 : holes - 2; b.at([xm + ((k + 0.5) / holes - 0.5) * (mw - 0.7), mh + 0.31, zm - 0.12], 0, () => pot(b, 0.11, 0.17, own.dress.foot, own.alive ? 'flower' : 'none')); }
  // --- The garden of the roof.
  const free = mw - 2.5, gx = xm + t * 1.2;
  b.at([gx, mh, zm - 1.75], 0, () => pergola(b, own, Math.max(1.8, free - 0.7), 1.7, 2.15));
  for (let k = 0; k < own.some(3, 1); k++) b.at([gx + (k - 1) * Math.max(0.8, free * 0.38), mh, zm - 0.62], 0, () => clipped(b, 1.12, 0.3, own.dress.door, k === 1 ? 2 : 1, own.alive));
  own.lived(b, () => own.extra(b, 0.5, () => { b.at([gx, mh, zm - 1.9], 0.4, () => { stool(b, 0.42, 0.2); b.at([0, 0.42, 0], 0, () => cushion(b, 0.4, 0.34, 0.1, own.dress.cloth[0])); }); }));
  // --- The court: water for nobody, and the only new thing.
  b.at([cx, 0, cz], 0, () => jet(b, basin, pale, own.alive ? 'runs' : 'dry'));
  const x0 = -t * (w / 2 - 0.16), x1 = xi - t * 0.05, long = Math.abs(x1 - x0), gate = 1.15, one = (long - gate) / 2 - 0.43, fresh = { color: own.alive ? 0x26304a : 0x5a4a40, tip: own.alive ? 0xc9973f : 0x8a6a4a, wear: own.alive ? 0 : 0.35 };
  const part = (a: number, len: number) => { b.at([a + (t * len) / 2, 0, zw - 0.12], 0, () => { slabs(b, len, 0.34, 0.26, pale, 0.7); b.at([-len / 2, 0.34, 0], 0, () => grille(b, len, 1.42, { each: 0.135, ...fresh })); }); };
  const first = x0 + t * 0.17; part(first, one); part(x1 - t * one, one);
  // It turns at the corner and goes back to the arcade: what is closed is closed.
  const side = zw - 0.12 - (zm + 0.1) - 0.3; b.at([x0, 0, zw - 0.29 - side / 2], Math.PI / 2, () => { slabs(b, side, 0.34, 0.26, pale, 0.7); b.at([-side / 2, 0.34, 0], 0, () => grille(b, side, 1.42, { each: 0.135, ...fresh })); });
  for (const [k, x] of [x0, first + t * (one + 0.17), x1 - t * (one + 0.17)].entries()) b.at([x, 0, zw - 0.12], 0, () => { b.box(0.34, 1.95, 0.34, { ...pale, bevel: 0.03 }); b.at([0, 1.95, 0], 0, () => { b.box(0.46, 0.1, 0.46, pale); b.at([0, 0.1, 0], 0, () => finial(b, pale, k === 1)); }); });
  const hinge = first + t * (one + 0.35); b.at([hinge, 0.06, zw - 0.12], t > 0 ? 0 : Math.PI, () => b.at([0, 0, 0], own.alive ? -0.02 : 0.9, () => grille(b, gate - 0.05, 1.72, { each: 0.135, ...fresh })));
  own.extra(b, 0.12, () => b.at([first + t * (one * 0.35 + 0.1), 0, zw + 0.42], 0, () => (own.alive ? queue(b, own, own.some(5, 1), t) : b.at([0, 0.02, 0], 0, () => jug(b, 0.4, 0x9a8a78)))));
  own.lived(b, () => { for (const s of [-1, 1]) own.extra(b, 0.3, () => b.at([at(1) + s * (each * 0.5 + 0.02), 0.12, zm + 0.46], 0, () => clipped(b, 0.85, 0.24, own.dress.door))); }, () => { b.at([xm, 0, zm + 0.5], 0, () => drift(b, mw * 0.7, 0.42, 1.0)); b.at([xw, 0, zw], 0, () => drift(b, ww * 0.7, 0.3, 0.6)); });
  vine(b, own, [[xi - t * 0.12, 0, zm + 0.9], [xi - t * 0.1, 1.8, zm + 0.8], [xi - t * 0.12, 3.4, zm + 0.5], [xi - t * 0.5, 4.4, zm + 0.1], [xi - t * 1.4, 5.0, zm + 0.08]], 0.3, 0.45);
}

/**
 * From the street, a wall. The house looks inward, and what it looks at is the grandfather: he has rooted in the court the
 * year of the first well, nobody has dared move him, and he has passed the roofs. He has his shawl, his spectacles, and a
 * window at the height of his eyes, where somebody comes to read to him.
 */
function elder(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), pale = stoneOf(own), z = -0.15, back = -7.4, wallH = 3.05, px = -t * w * 0.17, tw = 2.5, tx = t * (w / 2 - tw / 2), th = level(n) + (n > 2 ? 0.35 : 1.1), bh = level(Math.max(2, n - 1)) + 0.2, ox = px + t * 1.75, oz = -3.3;
  // Its crest: the old way, a wave to each side of a round.
  const crest = (long: number, h: number, up: number): P2[] => { const line: P2[] = [[-long / 2, -0.4], [long / 2, -0.4], [long / 2, h]]; for (let k = 0; k <= 26; k++) { const x = (0.5 - k / 26) * long, a = Math.abs(x) / (long / 2); line.push([x, h + up * (a < 0.42 ? Math.sqrt(Math.max(0, 1 - (a / 0.42) ** 2)) * 0.62 + 0.38 : a < 0.8 ? 0.38 * (0.5 + 0.5 * Math.cos(((a - 0.42) / 0.38) * Math.PI)) + 0.0 : 0)]); } return line; };
  shell.hole({ flat: archway(1.72, 2.62), at: [px, 0, z + 0.2], deep: 0.5, flare: 0.03, frame: [0.2, 0.08] });
  shell.hole({ flat: round(0.3, 0, 0), at: [px, 3.62, z + 0.2], deep: 1.1, frame: [0.09, 0.05] });
  shell.window({ at: [px - t * (w * 0.5 - Math.abs(px)) * 0.62, 1.35, z], w: 0.4, h: 0.62, top: 'arch', sill: false });
  // The corner tower: small below, all window above.
  shell.window({ at: [tx, 1.15, z + 0.1], w: 0.5, h: 0.8, top: 'arch', pot: 2, frame: true });
  for (let k = 1; k < n - 1; k++) shell.window({ at: [tx - t * 0.2, level(k) + 0.7, z + 0.1], w: 0.66, h: 1.15, top: 'arch', leaves: true, box: 0.3, frame: true });
  // One slit has stayed from the time of the thefts of water.
  const slitY = n > 2 ? level(2) + 0.75 : GROUND + 0.7; shell.hole({ flat: rect(0.16, 0.95, 0, 0.475, 0.02), at: [tx + t * 0.78, slitY, z + 0.1], deep: 0.6, flare: 0.02 });
  // At the height of his eyes, towards him.
  const eye = Math.max(level(n - 1) + 0.75, 5.0);
  shell.window({ at: [tx - (t * tw) / 2, eye, -1.5], yaw: (-t * Math.PI) / 2, w: 0.85, h: 1.15, top: 'arch', open: own.dress.cloth[0], leaves: true, stones: true });
  for (let k = 1; k < 3; k++) for (const x of [-0.32, -0.02, 0.26]) if (level(k) + 1.8 < bh) shell.window({ at: [x * w, level(k) + 0.6, back + 2.1], w: 0.66, h: 1.2, top: 'arch', leaves: true, pot: 0.5 });
  for (const x of [-0.3, 0.3]) shell.window({ at: [x * w, GROUND + 0.7, back], yaw: Math.PI, w: 0.6, h: 0.9, top: 'arch', pot: 2 });
  shell.raise([
    { w, h: wallH, d: 0.62, at: [0, 0, z - 0.31], round: 0.14, batter: 0.12, worn: 0.6 },
    { w: tw, h: th, d: 3.0, at: [tx, 0, z - 1.4], round: 0.2, batter: 0.1 },
    { w, h: bh + 0.42, d: 2.1, at: [0, 0, back + 1.05], round: 0.2, batter: 0.05, parapet: [0.42, 0.26], worn: 0.7 },
    { w: 0.6, h: wallH - 0.3, d: 6.4, at: [-t * (w / 2 - 0.3), 0, -3.8], round: 0.14, batter: 0.02, worn: 1 },
    { w: 0.6, h: wallH - 0.2, d: 4.4, at: [t * (w / 2 - 0.3), 0, -4.8], round: 0.14, batter: 0.02, worn: 1 },
  ], { kept: true, trim: frame(own), more: [prism(outline(crest(3.15, 3.35, 1.1)), -0.62, 0.2, 0.05).at(px, 0, z), box(3.35, 0.16, 0.95, 0.05).at(px, 3.06, z - 0.18), box(tw + 0.2, 0.2, 3.2, 0.06).at(tx, th - 0.18, z - 1.4), ...Array.from({ length: n - 1 }, (_, k) => box(tw + 0.14, 0.13, 3.14, 0.05).at(tx, level(k + 1) - 0.12, z - 1.4))] });
  b.at([-t * (w / 2 - (w / 2 - Math.abs(px) - 1.6) / 2), wallH, z - 0.31], 0, () => slabs(b, w / 2 - Math.abs(px) - 1.65, 0.1, 0.78, { color: own.dress.foot, kind: 'terracotta' }, 0.6));
  const span = Math.abs(tx - (t * tw) / 2 - px) - 1.6; if (span > 0.4) b.at([px + t * (1.6 + span / 2), wallH, z - 0.31], 0, () => slabs(b, span, 0.1, 0.78, { color: own.dress.foot, kind: 'terracotta' }, 0.6));
  b.at([tx + t * 0.78, slitY, z + 0.1], 0, () => slit(b, 0.16, 0.95, pale)); quoins(b, t * (w / 2), z + 0.1, 0.45, th - 0.3, t, pale);
  // The bell of the gate, in its eye: the rope has been cut short, he sleeps in the afternoon.
  b.at([px, 3.62, z - 0.12], 0, () => { bar(b, [-0.4, 0.21, 0], [0.4, 0.21, 0], 0.06, 0.06, own.wood); b.at([0, -0.14, 0], 0, () => b.lathe([[0.15, 0], [0.155, 0.02], [0.115, 0.09], [0.095, 0.19], [0.06, 0.255], [0.025, 0.27], [0.03, 0.32], [0, 0.33]], 16, { color: 0x9a6f35, kind: 'metal', wear: 0.2 }), 0, 0.1); b.tube([[0.01, -0.02, 0], [0.03, -0.2, 0.01], [0.03, -0.27, 0.01]], 0.013, 5, { color: 0xb09468, kind: 'straw', ghost: true }); });
  // --- The door: two leaves for the carts, a small one in it for who comes on foot; it is always the same that opens.
  for (const s of [-1, 1]) b.at([px + s * 1.0, 0, z + 0.26], 0, () => column(b, 1.84, 0.12, pale));
  b.at([px, 0, z - 0.26], 0, () => {
    boards(b, 1.7, 2.6, { color: own.dress.door, kind: 'wood', wear: 0.2 + own.design.wear * 0.2 }, { arch: 0.85, each: 0.21, thick: 0.07 });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) b.at([(k - 2.5) * 0.27, 0.35 + r * 0.55, 0.06], 0, () => b.lathe([[0.034, 0], [0.026, 0.02], [0, 0.03]], 6, { color: HUE.brass, kind: 'metal', ghost: true, fine: true }), Math.PI / 2);
    b.at([t * 0.42, 0.06, 0.05], 0, () => { b.box(0.72, 1.5, 0.05, { color: own.dress.wood, kind: 'wood', wear: 0.15 }); b.at([0, 0.03, 0.03], 0, () => boards(b, 0.62, 1.42, { color: tinted(b, own.dress.bright, 0.04), kind: 'wood', wear: 0.2 }, { thick: 0.04 })); b.at([-t * 0.22, 0.75, 0.1], 0, () => b.lathe([[0, 0], [0.03, 0.01], [0.035, 0.03], [0, 0.05]], 8, { color: HUE.brass, kind: 'metal' }), Math.PI / 2); });
  });
  b.at([px, 0, z + 0.45], 0, () => slabs(b, 2.5, 0.12, 0.6, pale, 0.85));
  for (const s of [-1, 1]) b.at([px + s * 1.32, 2.3, z + 0.22], 0, () => { bar(b, [0, 0, -0.05], [0, 0.05, 0.3], 0.045, 0.05, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, 0.26], 0, () => lantern(b, 0.06, 0.85, own.alive ? 1 : 0, 5)); });
  // --- The room of lattice on the tower.
  b.at([tx, th + 0.14, z + 0.28], 0, () => {
    const cw = tw + 0.42, ch = 1.85, cd = 3.0, paint = own.dress.door;
    for (const s of [-1, 0, 1]) b.at([s * (cw / 2 - 0.25), -0.5, -0.15], 0, () => bar(b, [0, 0, -0.1], [0, 0.42, 0.14], 0.13, 0.13, own.wood));
    cabin(b, own, { w: cw, h: ch, d: cd, colors: [paint, paint, tinted(b, paint, 0.12), own.dress.wood], frame: own.dress.wood, window: { x: 0, y: 0.68, w: 1.35, h: 0.9, open: true } });
    b.at([0, ch + 0.95, -cd / 2], 0, () => roofing(b, cw + 0.6, { run: cd / 2 + 0.4, drop: 0.92, sag: 0.03, color: tileOf(own), tile: 0.38, step: 0.52, rafters: 0.55 }));
    b.at([0, ch + 0.95, -cd / 2], Math.PI, () => roofing(b, cw + 0.6, { run: cd / 2 + 0.4, drop: 0.92, sag: 0.03, color: tileOf(own), tile: 0.38, step: 0.52, rafters: 0, ridge: false }));
    for (const s of [-1, 1]) b.at([s * (cw / 2), ch - 0.02, -cd / 2], Math.PI / 2, () => b.slab([[-cd / 2, 0], [cd / 2, 0], [0, 0.85]], 0.06, { color: paint, kind: 'wood', wear: 0.25 }));
  });
  own.lived(b, () => { b.at([tx - t * (tw / 2 + 0.16), eye + 0.02, -1.5], (-t * Math.PI) / 2, () => cushion(b, 0.7, 0.34, 0.12, own.dress.cloth[0])); b.lamp([tx - t * (tw / 2 + 0.2), eye + 0.7, -1.5], 2.6, 0.5); b.at([tx - t * (tw / 2 + 0.16), eye + 0.15, -1.42], 0.4, () => { for (const e of [-1, 1]) b.at([e * 0.09, 0, 0], 0, () => b.box(0.18, 0.025, 0.24, { color: e > 0 ? 0xf3e6c8 : 0xe9dabb, kind: 'plain', ghost: true, bevel: 0.004 }), 0, -e * 0.16); }); });
  grandfather(b, own, [ox, 0, oz], t, eye, Math.max(th + 1.9, eye + 4.3));
  // The low roof of the back, its pots.
  for (let k = 0; k < own.some(4, 1); k++) b.apart(() => b.at([(-0.36 + 0.24 * k) * w, bh, back + 1.6], 0, () => (own.alive ? clipped(b, 0.95, 0.28, own.dress.foot) : (pot(b, 0.2, 0.3, HUE.tile, 'none'), b.at([0, 0.25, 0], 0, () => stalk(b, 0.7, 0.2, 0))))));
  own.lived(b, () => { own.extra(b, 0.2, () => { b.at([px + t * 1.5, 0, z + 0.62], 0.3, () => pot(b, 0.26, 0.4, HUE.tile, 'agave')); b.at([px - t * 1.55, 0, z + 0.6], 0, () => pot(b, 0.22, 0.34, own.dress.door, 'flower')); }); }, () => { b.at([px, 0, z + 0.25], 0, () => drift(b, 2.6, 0.5, 0.9)); b.at([tx, 0, z + 0.1], 0, () => drift(b, 2.0, 0.3, 0.6)); });
  vine(b, own, [[t * (w / 2 - tw - 0.35), 0, z + 0.16], [t * (w / 2 - tw - 0.3), 1.6, z + 0.14], [t * (w / 2 - tw - 0.5), 2.7, z + 0.12], [t * (w / 2 - tw - 1.2), 3.15, z + 0.05]], 0.4, 0.4);
}
/** An old carob: a trunk of three that have grown into one, his face where it forks, one arm on the wall of the street. */
function grandfather(b: Builder, own: Own, [x, y, z]: P3, t: number, eye: number, top: number): void {
  const bark: Look = { color: own.alive ? 0x7d5c46 : 0x93806c, kind: 'wood', wear: 0.12 }, seed = own.design.seed, high = top - 1.2, chest = eye - 0.75;
  const limb = (a: P3, c: P3, r0: number, r1: number): Shape => capsule(a, c, r0, r1);
  const tips: P3[] = [[-1.9, high + 0.2, 0.1], [-0.9, high + 1.1, -0.5], [0.35, high + 1.5, 0.3], [1.5, high + 0.7, -0.4], [1.0, high + 0.2, 1.0], [-0.5, high + 0.3, 1.1]].map(([a, c, d]) => [a * t, c, d]);
  const elbow: P3 = [t * 1.12, Math.max(3.5, chest - 1.15), 1.35], hand: P3 = [t * 0.5, 3.27, 2.88];
  b.at([x, y, z], 0, () => {
    const fork: P3 = [0.05 * t, eye + 1.05, 0.0];
    b.clay(fuse(0.16, limb([0, -0.3, 0], fork, 0.66, 0.5), limb([0.4, -0.3, 0.35], [0.12, 1.9, 0.14], 0.38, 0.26), limb([-0.45, -0.3, 0.25], [-0.1, 2.4, 0.1], 0.36, 0.22),
      // A nose that was a branch, brows, a chin; shoulders, one arm.
      limb([0, eye + 0.22, 0.42], [0, eye - 0.16, 0.74], 0.13, 0.14), ...[-1, 1].map((s) => ellipsoid(0.24, 0.075, 0.16).at(s * 0.27, eye + 0.34, 0.46, 0, 0, -s * 0.18)), ellipsoid(0.3, 0.16, 0.2).at(0, eye - 0.52, 0.42), ...[-1, 1].map((s) => limb([0, chest, 0], [s * 0.72, chest - 0.18, 0.05], 0.42, 0.24)),
      limb([t * 0.72, chest - 0.2, 0.1], elbow, 0.2, 0.135), limb(elbow, hand, 0.135, 0.09),
      ...tips.slice(0, 5).map((p) => limb(fork, [p[0] * 0.75, p[1] - 0.45, p[2] * 0.75], 0.27, 0.075))).uneven(0.05, 0.4, seed + 4, 3), bark, { cell: 0.085, error: 0.009 });
    for (const p of tips) for (let k = 0; k < 2; k++) b.tube(curve([[p[0] * 0.72, p[1] - 0.5, p[2] * 0.72], [p[0] * 0.9, p[1] - 0.1, p[2] * 0.9], [p[0] + b.between(-0.5, 0.5), p[1] + b.between(0.2, 0.6), p[2] + b.between(-0.4, 0.4)]], 7), (u) => 0.055 * (1 - 0.75 * u), 6, bark);
    // Lids: he sleeps, or he listens. A mouth under what hangs from his lip.
    for (const s of [-1, 1]) { b.at([s * 0.27, eye + 0.1, 0.5], 0, () => b.lathe(Array.from({ length: 6 }, (_, i): [number, number] => [0.13 * Math.sin((i / 5) * Math.PI), -0.13 * Math.cos((i / 5) * Math.PI)]), 12, { ...bark, color: tinted(b, own.alive ? 0x8f6b52 : 0xa08c76, 0.03), ghost: true })); b.tube(curve([[s * 0.27 - 0.12, eye + 0.08, 0.6], [s * 0.27, eye + 0.03, 0.645], [s * 0.27 + 0.12, eye + 0.08, 0.6]], 8), 0.016, 5, { color: 0x3a281e, kind: 'plain', ghost: true }); }
    for (let k = 0; k < 4; k++) b.tube(curve([hand, [hand[0] - t * 0.1 + 0.05 * k * t, hand[1] + 0.02, hand[2] + 0.13], [hand[0] - t * (0.18 - 0.05 * k), hand[1] - 0.08, hand[2] + 0.2]], 6), 0.028, 5, bark);
    if (!own.alive) return;
    foliage(b, [...tips, [0.2, high + 0.9, 0.2] as P3, [-1.2 * t, high + 0.7, 0.8] as P3].map((p, k) => ({ at: p, r: [1.0, 1.05, 1.1, 1.0, 0.8, 0.75, 0.9, 0.7][k] })), { leaf: 0.38, thick: 0.52, low: HUE.deep, high: 0x7f9a4c });
    // Brows and moustache of grey moss.
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { b.blade([s * (0.12 + 0.035 * k), eye + 0.36 + 0.02 * Math.sin(k), 0.6], s * (0.5 + 0.09 * k), -0.35, 0.2, 0.075, 0.7, 0xb9bfa0, 0xdfe0c8, 2); b.blade([s * (0.03 + 0.032 * k), eye - 0.24 - 0.006 * k, 0.72 - 0.018 * k], s * (0.45 + 0.1 * k), -0.75, 0.32, 0.09, 0.8, 0xb9bfa0, 0xdfe0c8, 2); }
    const brass: Look = { color: 0xe0b23e, kind: 'metal', ghost: true }; for (const s of [-1, 1]) { b.tube(Array.from({ length: 19 }, (_, k) => [s * 0.28 + 0.215 * Math.cos((k / 18) * TAU), eye + 0.07 + 0.2 * Math.sin((k / 18) * TAU), 0.7] as P3), 0.021, 6, brass); b.tube(curve([[s * 0.49, eye + 0.1, 0.7], [s * 0.585, eye + 0.13, 0.48], [s * 0.6, eye + 0.13, 0.16], [s * 0.5, eye + 0.06, -0.12], [s * 0.36, eye - 0.02, -0.26]], 10), 0.016, 5, brass); } b.tube(curve([[-0.07, eye + 0.1, 0.7], [0, eye + 0.14, 0.74], [0.07, eye + 0.1, 0.7]], 5), 0.018, 5, brass);
    // His shawl, knitted by four generations: the wool has changed at each. It is crossed on the chest and a point hangs.
    const wool = [own.dress.cloth[0], 0xe8d8b8, HUE.chevron, own.dress.cloth[0], 0xe8d8b8, 0x5f7fa0, own.dress.cloth[0]], rows = wool.length, y0 = eye - 0.6;
    const drape = (u: number, v: number): P3 => { const a = (u - 0.5) * 6.0, side = Math.abs(Math.sin(a)), front = Math.max(0, Math.cos(a)), r = 0.6 + 0.42 * Math.sin(Math.min(1, v * 1.25) * 1.57) * (0.35 + 0.65 * side) + 0.035 * v * Math.sin(a * 7), low = 1.0 + 0.55 * front ** 3 - 0.25 * side; return [Math.sin(a) * (r + 0.02), y0 - v * low - 0.12 * front * (1 - v), Math.cos(a) * (0.62 + 0.24 * v + 0.03 * v * Math.sin(a * 7)) + 0.04]; };
    for (let k = 0; k < rows; k++) b.sheet((u, v) => drape(u, (k + v) / rows), 34, 1, 0.045, { color: wool[k], kind: 'cloth', ghost: true });
    b.tube(Array.from({ length: 25 }, (_, k) => { const p = drape(k / 24, 0); return [p[0] * 1.02, p[1] + 0.02, p[2] * 1.02] as P3; }), 0.055, 6, { color: wool[0], kind: 'cloth', ghost: true });
    for (let k = 0; k < 26; k++) { const p = drape((k + 0.5) / 26, 1); b.tube([p, [p[0] * 1.02, p[1] - 0.17, p[2] * 1.02]], 0.019, 4, { color: 0xe8d8b8, kind: 'cloth', ghost: true }); }
    b.at([hand[0] - t * 0.16, hand[1] - 0.09, hand[2] + 0.1], 0, () => { b.lathe([[0.02, 0], [0.16, 0.014], [0.06, 0.024], [0.095, 0.08], [0.105, 0.15], [0.09, 0.15], [0.06, 0.06], [0, 0.06]], 12, { color: 0xf0e6d2, kind: 'terracotta', ghost: true }); b.at([0, 0.12, 0], 0, () => b.lathe([[0.092, 0], [0, 0.003]], 10, { color: 0x4f9fa0, kind: 'water', ghost: true })); });
  });
}

/**
 * One goes up to it by both sides. At the top, a greenhouse of copper and glass, green when nothing in the street is; and on
 * its arm, a mirror of brass that takes the sun over the roof of the neighbours. Their pots, below, all lean the same way.
 */
function winter(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), pale = stoneOf(own), base = 1.32, mw = Math.min(8.4, w * 0.73), xm = -t * (w / 2 - mw / 2), zm = -2.35, back = -7.2, H = base + (n - 1) * 2.62 + 0.35, aw = w - mw + 0.3, xa = t * (w / 2 - aw / 2), za = -0.75, ah = 2.7, copper: Look = { color: copperOf(own), kind: 'copper', wear: 0.12, ghost: true };
  const up = (k: number) => base + k * 2.62;
  // --- Openings.
  shell.door({ at: [xm, base + 0.02, zm], w: 1.12, h: 2.1, frame: true, pane: true });
  for (const s of [-1, 1]) { shell.window({ at: [xm + s * mw * 0.32, base + 0.45, zm], w: 0.86, h: 1.5, top: 'arch', leaves: true, frame: true, pot: s === t ? 0.5 : 2, open: s === -t ? 0xefe2c2 : undefined }); shell.window({ at: [xm + s * mw * 0.32, 0.42, zm + 0.02], w: 0.5, h: 0.4, sill: false, lit: 0.3, pot: 2 }); }
  for (let k = 1; k < n - 1; k++) for (const s of [-1, 0, 1]) shell.window({ at: [xm + s * mw * 0.32, up(k) + (s ? 0.62 : 0.16), zm], w: s ? 0.78 : 0.92, h: s ? 1.2 : 1.75, top: 'arch', leaves: true, frame: true, sill: !!s, pot: 0.4 });
  // On the side of the annex, over its roof: a window that looks at whoever lives there.
  for (let k = 1; k < n - 1; k++) shell.window({ at: [xm + (t * mw) / 2, up(k) + 0.55, -4.2], yaw: (t * Math.PI) / 2, w: 0.78, h: 1.2, top: 'arch', leaves: true, frame: true, pot: 2 });
  // Below the landing, low: for those who carry.
  shell.door({ at: [xm, 0.0, zm + 1.32], w: 0.72, h: 1.0, top: 'plain', color: 0x7a5a3a, deep: 0.22 });
  shell.door({ at: [xa - t * aw * 0.04, 0.02, za], w: 0.8, h: 1.82, top: 'lintel', color: 0x7a5a3a }).window({ at: [xa + t * aw * 0.3, 1.1, za], w: 0.46, h: 0.6, pot: 0.4 });
  for (const x of [-0.28, 0.28]) for (let k = 0; k < n - 1; k++) shell.window({ at: [xm + x * mw, up(k) + 0.6, back], yaw: Math.PI, w: 0.62, h: 1.0, top: 'arch', pot: 2 });
  shell.coat(box(mw + 0.5, base + 0.12, 6, 0.02).at(xm, -0.3, -4.6), { color: pale.color, kind: 'stone', wear: 0.1 }).coat(box(aw + 0.6, 4, 8, 0.02).at(xa + t * 0.35, -0.5, -4.2), { color: own.alive ? 0xd9b48a : 0xc4ab8a, wear: 0.12 + own.design.wear * 0.2 });
  const pilaster = [-0.5, -0.17, 0.17, 0.5].map((s) => box(0.34, H - 0.1, 0.24, 0.04).at(xm + s * (mw - 0.36), 0, zm + 0.02));
  shell.raise([
    { w: mw, h: H, d: zm - back, at: [xm, 0, (zm + back) / 2], round: 0.08, batter: 0.06 },
    { w: aw, h: ah + 0.3, d: za - back - 1, at: [xa, 0, (za + back + 1) / 2], round: 0.26, batter: 0.12, parapet: [0.3, 0.26], worn: 1 },
  ], { kept: true, trim: frame(own), more: [...pilaster, box(mw + 0.16, 0.2, 0.4, 0.05).at(xm, base - 0.14, zm), box(mw + 0.34, 0.26, 0.56, 0.07).at(xm, H - 0.26, zm), box(2.3, base, 1.34, 0.06).at(xm, -0.02, zm + 0.66)] });
  // --- The two flights: each step stands on the ground, the rail runs on by itself.
  const rises = 7;
  for (const s of [-1, 1]) {
    const reachX = Math.min(2.1, mw / 2 - 1.75), line = curve([[xm + s * 1.1, 0, zm + 0.72], [xm + s * (1.1 + reachX * 0.6), 0, zm + 0.78], [xm + s * (1.1 + reachX), 0, zm + 1.25], [xm + s * (1.05 + reachX), 0, zm + 2.05]], 30);
    const spot = (u: number): [P3, number] => { const f = u * 29, i = Math.min(28, Math.floor(f)), p = line[i], q = line[i + 1], g = f - i; return [[p[0] + (q[0] - p[0]) * g, 0, p[2] + (q[2] - p[2]) * g], Math.atan2(q[0] - p[0], q[2] - p[2])]; };
    for (let k = 0; k < rises - 1; k++) { const [p, a] = spot((k + 0.5) / (rises - 1)), h = base - ((k + 1) * base) / rises; b.at(p, a, () => { b.box(1.12, h - 0.07, 0.62, { ...pale, bevel: 0.01 }); b.at([0, h - 0.08, 0.02], 0, () => block(b, 1.24, 0.08, 0.6, { ...pale, color: 0xf0e6d0 }, 0.004)); }); }
    const side = (u: number, off: number, y: number): P3 => { const [p, a] = spot(Math.min(1, u)), e = s * off; return [p[0] + Math.cos(a) * e, y, p[2] - Math.sin(a) * e]; };
    const at = (u: number) => base * (1 - u * 0.93);
    for (let k = 0; k <= 12; k++) { const q = side(k / 12, 0.52, at(k / 12)); b.at(q, 0, () => b.lathe([[0.075, -0.2], [0.07, 0.02], [0.04, 0.06], [0.078, 0.22], [0.07, 0.34], [0.034, 0.46], [0.06, 0.6]], 7, { ...pale, ghost: true })); }
    b.tube(Array.from({ length: 14 }, (_, k) => side(k / 13, 0.52, at(k / 13) + 0.68)), 0.085, 8, pale);
    b.at(side(1, 0.52, 0), 0, () => { b.box(0.3, 0.95, 0.3, pale); b.at([0, 0.95, 0], 0, () => (own.alive ? pot(b, 0.15, 0.2, own.dress.foot, 'flower') : pot(b, 0.15, 0.2, own.dress.foot, 'none'))); });
  }
  b.at([xm, base - 0.02, zm + 0.68], 0, () => { slabs(b, 2.4, 0.07, 1.42, { ...pale, color: 0xf0e6d0 }, 0.8); b.at([-1.08, 0.07, 0.62], 0, () => grille(b, 2.16, 0.78, { each: 0.17, color: 0x4a4038, tip: 0x8a6a3a, wear: 0.2 })); });
  // A fan of copper over the door.
  b.at([xm, base + 2.5, zm + 0.08], 0, () => { b.sheet((u, v) => { const a = (0.5 - u) * Math.PI, r = v * 0.98; return [Math.sin(a) * r, 0.34 * (1 - v * v) - 0.03 * Math.abs(Math.sin(u * 8 * Math.PI)) * v, Math.cos(a) * r]; }, 24, 4, 0.018, copper, { color: 0x7a5a40, kind: 'copper' }); for (const s of [-1, 1]) b.tube(curve([[s * 0.75, -0.42, 0], [s * 0.76, -0.1, 0.22], [s * 0.66, 0.06, 0.55]], 7), 0.022, 5, { color: 0x4a4038, kind: 'metal' }); b.at([0, 0.02, 0.45], 0, () => lantern(b, 0.12, 0.9, own.alive ? 1 : 0, 6)); });
  for (let k = 0, m = Math.round(mw / 0.4); k < m; k++) b.at([xm + ((k + 0.5) / m - 0.5) * mw, H - 0.42, zm + 0.16], 0, () => b.box(0.13, 0.15, 0.17, { ...pale, bevel: 0.015 }));
  glasshouse(b, own, xm, H, zm - 0.45, Math.min(2.75, mw * 0.36), 3.3);
  for (const s of [-1, 1]) b.at([xm + s * (mw / 2 - 0.45), H, zm - 0.4], 0, () => clipped(b, 0.95, 0.27, own.dress.door, 1, own.alive));
  // --- The mirror: over the neighbours, a wheel to bring it round.
  const foot: P3 = [xm + t * (mw / 2 - 0.35), H, zm - 1.7], knee: P3 = [xm + t * (mw / 2 + 0.25), H + 2.1, zm - 1.4], hand: P3 = [Math.sign(t) * Math.min(w / 2 - 0.35, Math.abs(xm + t * (mw / 2 + 1.5))), H + 2.75, zm - 0.9], iron: Look = { color: HUE.iron, kind: 'metal', wear: 0.15 }, tin: Look = { color: own.alive ? 0xcfd3c6 : 0x958f82, kind: 'metal', wear: own.alive ? 0.02 : 0.35 };
  b.at(foot, 0, () => b.lathe([[0.28, 0], [0.28, 0.08], [0.14, 0.14], [0.11, 0.5], [0, 0.5]], 14, { color: HUE.iron, kind: 'metal' }));
  b.tube([foot, knee], 0.07, 8, { color: HUE.iron, kind: 'metal' }); b.tube([knee, hand], 0.055, 8, { color: HUE.iron, kind: 'metal' }); b.at(knee, 0, () => b.lathe([[0, -0.13], [0.1, -0.12], [0.13, -0.09], [0.13, 0.09], [0.1, 0.12], [0, 0.13]], 14, iron), Math.PI / 2); b.at([foot[0], H + 0.75, foot[2] + 0.08], 0, () => valve(b, 0.2, 0.1, 5));
  b.at(hand, -t * 0.75, () => b.at([0, 0, 0.05], 0, () => { // Tin that is polished on Sundays; its rim of copper has taken a chimney pot one night of wind.
    const rim = (a: number): number => 0.87 - 0.1 * Math.exp(-(((a - 0.7) / 0.22) ** 2)) - 0.035 * Math.exp(-(((a - 3.6) / 0.3) ** 2)), on = (a: number, q: number): P3 => [Math.cos(a) * rim(a) * q, 0.12 * q * q - 0.06 + 0.012 * Math.sin(a * 5) * q + (q > 0.8 ? 0.09 * Math.exp(-(((a - 0.7) / 0.2) ** 2)) : 0), Math.sin(a) * rim(a) * q];
    b.sheet((u, v) => on(u * TAU, 0.02 + 0.97 * v), 32, 5, 0.025, tin, { color: 0x7a6a58, kind: 'metal', wear: 0.3 }); b.tube(Array.from({ length: 33 }, (_, k) => on((k / 32) * TAU, 1)), 0.045, 7, { color: HUE.oxide, kind: 'copper', wear: 0.2 }); for (let k = 0; k < 3; k++) b.at([0, 0, 0], k * 1.05, () => b.tube([[-0.8, -0.03, 0], [-0.4, -0.1, 0], [0, -0.13, 0], [0.4, -0.1, 0], [0.8, -0.03, 0]], 0.025, 5, { color: HUE.iron, kind: 'metal' })); }), 1.15);
  // --- The annex: one lives there in the shade of the other; whatever grows turns to where the light has gone.
  for (let k = 0; k < own.some(4, 1); k++) b.apart(() => b.at([xa + (k - 1.4) * aw * 0.24, ah + 0.02, za - 0.55 - 0.3 * (k % 2)], 0, () => { pot(b, 0.15, 0.22, HUE.tile, 'none'); if (!own.alive) return b.at([0, 0.18, 0], 0, () => stalk(b, 0.6, 0.2, 0)); const tall = b.between(0.55, 0.95), path = curve([[0, 0.18, 0], [0, 0.18 + tall * 0.5, 0], [-t * tall * 0.55, 0.18 + tall * 0.95, 0.05]], 8); b.tube(path, (u) => 0.02 - 0.008 * u, 5, { color: 0x8a9a5a, kind: 'wood', ghost: true }); for (let j = 3; j < path.length; j++) for (const e of [-1, 1]) b.blade(path[j], (-t * Math.PI) / 2 + e * 0.9, 0.5, 0.17, 0.08, 0.5, 0xa9b36a, 0xc9cf8a, 2); }));
  b.at([xa, ah - 0.42, za], 0, () => stubs(b, aw * 0.8, 3, 0.3));
  b.at([xa + t * aw * 0.2, ah, za - 2.6], 0, () => b.lathe([[0.24, 0], [0.22, 1.1], [0.3, 1.15], [0.3, 1.25], [0.16, 1.3], [0.16, 1.5], [0, 1.52]], 12, { color: HUE.tile, kind: 'terracotta', wear: 0.15 }));
  own.lived(b, () => { own.extra(b, 0.35, () => b.at([xa + t * aw * 0.3, 0, za + 0.4], 0.5, () => { stool(b, 0.4, 0.18); b.at([0, 0.4, 0], 0, () => jug(b, 0.24, 0x9a5a40)); })); own.extra(b, 0.2, () => b.at([xm - t * (mw / 2 - 0.35), 0, zm + 0.6], 0, () => clipped(b, 1.3, 0.34, own.dress.door, 2))); }, () => { b.at([xm, 0, zm + 1.5], 0, () => drift(b, 2.4, 0.5, 0.9)); b.at([xa, 0, za], 0, () => drift(b, aw * 0.8, 0.35, 0.7)); });
  vine(b, own, [[t * (w / 2 - 0.12), 0, za + 0.14], [t * (w / 2 - 0.15), 1.4, za + 0.12], [t * (w / 2 - 0.4), 2.5, za + 0.1], [t * (w / 2 - 1.1), 2.85, za + 0.04]], 0.45, 0.3);
}
/** A vault of ribs and panes over a jungle; its gable to the street is a rose cut in two. From (x, y) on, going back from z. */
function glasshouse(b: Builder, own: Own, x: number, y: number, z: number, r: number, deep: number): void {
  const rib: Look = { color: copperOf(own), kind: 'copper', wear: 0.12, ghost: true }, wall = 0.72, arch = (q: number, zz: number, k: number, m: number): P3 => { const a = (k / m) * Math.PI; return [-Math.cos(a) * q, wall + Math.sin(a) * q * 1.12, zz]; };
  b.at([x, y, z], 0, () => {
    b.at([0, 0, -deep / 2], 0, () => { b.box(r * 2 + 0.22, 0.24, deep + 0.22, { color: own.dress.foot, kind: 'brick' }); });
    const hoops = 4; for (let i = 0; i <= hoops; i++) { const zz = (-deep * i) / hoops; b.tube([[-r, 0.2, zz], ...Array.from({ length: 19 }, (_, k) => arch(r, zz, k, 18)), [r, 0.2, zz]], i ? 0.045 : 0.075, 7, rib); }
    for (let k = 0; k <= 8; k++) b.tube([arch(r, 0.05, k, 8), arch(r, -deep, k, 8)], k === 4 ? 0.06 : 0.03, 6, rib);
    // The gable: rays and two rings.
    for (let k = 1; k < 8; k++) b.tube([arch(r * 0.3, 0, k, 8), arch(r, 0, k, 8)], 0.028, 5, rib);
    for (const q of [0.3, 0.66]) b.tube(Array.from({ length: 15 }, (_, k) => arch(r * q, 0, k, 14)), 0.03, 6, rib);
    b.tube([[-r, wall, 0], [r, wall, 0]], 0.05, 6, rib); for (let k = 1; k < 8; k++) b.tube([[(k / 4 - 1) * r, 0.2, 0], [(k / 4 - 1) * r, wall, 0]], 0.026, 5, rib);
    const glass: Look = { color: 0xbfe0d2, kind: 'glass', bevel: 0, ghost: true };
    b.sheet((u, v) => { const p = arch(r - 0.01, -deep * v, u * 18, 18); return p; }, 18, 2, 0.006, glass);
    b.at([0, 0, -0.02], 0, () => b.slab([[-r, 0.22], [r, 0.22], ...Array.from({ length: 19 }, (_, k): P2 => { const p = arch(r, 0, 18 - k, 18); return [p[0], p[1]]; })], 0.008, glass));
    b.at([0, 0, -deep], 0, () => { b.slab([[-r, 0.22], [r, 0.22], ...Array.from({ length: 13 }, (_, k): P2 => { const p = arch(r, 0, 12 - k, 12); return [p[0], p[1]]; })], 0.008, glass); for (let k = 1; k < 8; k++) b.tube([arch(r * 0.3, 0, k, 8), arch(r, 0, k, 8)], 0.028, 4, rib); });
    // One pane went the year of the hail: a board, since.
    for (let i = 0; i < 3; i++) { const q0 = 0.655 + i * 0.118, q1 = q0 + 0.112, line = [arch(r * q0, 0, 5, 8), arch(r * q0, 0, 6, 8), arch(r * q1, 0, 6, 8), arch(r * q1, 0, 5.5, 8), arch(r * q1, 0, 5, 8)].map(([px, py]): P2 => [px, py]); b.at([0, 0, 0.045 + 0.006 * i], 0, () => b.slab(line, 0.03, { color: tinted(b, i === 1 ? 0x9a7048 : HUE.wood, 0.12), kind: 'wood', wear: 0.2, bevel: 0.006 })); for (const k of [5.06, 5.94]) { const [px, py] = arch(r * (q0 + q1) * 0.5, 0, k, 8); b.at([px, py, 0.06 + 0.006 * i], 0, () => b.lathe([[0.018, 0], [0.012, 0.01], [0, 0.012]], 5, { color: HUE.iron, kind: 'metal', ghost: true, fine: true }), Math.PI / 2); } }
    b.at([0, wall + r * 1.12, 0], 0, () => b.lathe([[0.07, 0], [0.05, 0.12], [0.1, 0.22], [0.03, 0.34], [0.02, 0.62], [0, 0.75]], 12, { color: HUE.oxide, kind: 'copper', wear: 0.1 }));
    if (own.alive) {
      foliage(b, [[-0.62, 0.62, -0.62, 0.6], [0.02, 0.5, -0.55, 0.55], [0.6, 0.62, -0.6, 0.6], [-0.2, 1.15, -1.3, 0.75], [0.45, 1.25, -1.5, 0.75], [-0.6, 1.35, -1.9, 0.6]].map(([px, py, pz, q]) => ({ at: [px * r, py, pz] as P3, r: q })), { leaf: 0.3, thick: 0.62, flower: 0.07, tints: [0xe0503a, 0xf0c03a], low: 0x4f8a45, high: 0x8fc060 });
      for (let k = 0; k < 11; k++) { const a = k * 2.4; b.tube(curve([[0.1, 0.4, -1.2], [0.1 + Math.sin(a) * 0.35, 1.9, -1.2 + Math.cos(a) * 0.3], [0.1 + Math.sin(a) * 1.15, 1.75 + 0.2 * (k % 3), -1.2 + Math.cos(a) * 0.8]], 8), 0.014, 4, { color: 0x6f8a4a, kind: 'wood', ghost: true }); b.blade([0.1 + Math.sin(a) * 0.4, 1.95, -1.2 + Math.cos(a) * 0.3], a, -0.15, 1.25, 0.46, 1.0, 0x6fa04c, 0xa6d070, 5); }
      b.lamp([0, 1.4, -0.9], 6, 0.9); b.at([0, wall + r * 0.75, -0.9], 0, () => { b.tube([[0, 0, 0], [0, r * 0.37, 0]], 0.01, 4, rib); b.lathe([[0, -0.12], [0.1, -0.08], [0.12, 0], [0.05, 0.1], [0, 0.12]], 10, { color: HUE.light, kind: 'lamp', glow: 0.8, ghost: true }); });
    } else for (let k = 0; k < 5; k++) b.at([(k - 2) * r * 0.32, 0.24, -0.6 - 0.3 * (k % 2)], 0, () => stalk(b, b.between(0.8, 1.5), 0.3, 0));
  });
}

export const TYPE: Typology = {
  name: 'Maison bourgeoise', floors: [2, 3], width: [9.5, 13], deep: 7.6, matters: ['lime', 'adobe', 'stone', 'brick'], dresses: ['pistil', 'petals', 'gardens', 'belt', 'harbour'],
  plans: ['La loggia', 'L’aïeul', 'Le jardin d’hiver'],
  draw(b, own) { [loggia, elder, winter][own.plan](b, own); },
};
