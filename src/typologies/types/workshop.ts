import { archway, box, carve, cylinder, outline, prism, rect, type Flat, type Shape } from '../../architecture/clay/sdf';
import { stone, tinted, voussoirs } from '../../architecture/clay/masonry';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { foliage, HUE, lantern, main, timber } from '../../quarter/fittings';
import { chain, drum, lerp, log, shade, table, tin } from '../../quarter/parts-a';
import { drift } from '../../quarter/parts-d';
import { fall } from '../../quarter/parts-e';
import { hearth, hoop, IRON, jar, sign, smoked, TAU, toolBoard, toned, turnedBy } from '../craft';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const REPAIR = 0x3f7f78, YELLOW = 0xf0b81e;
/** On the sign: the wheel of a valve. */
const WHEEL: Flat[] = [{ box: [-0.24, -0.24, 0.24, 0.24], d: (x, y) => { const r = Math.hypot(x, y); let d = Math.max(Math.abs(r - 0.19) - 0.034, -1); d = Math.min(d, r - 0.06); for (const a of [0.3, 1.35, 2.4]) d = Math.min(d, Math.max(Math.abs(x * Math.sin(a) - y * Math.cos(a)) - 0.019, r - 0.19)); return d; } }];

/** What one turns by hand is yellow. In the xy plane, its axle toward -z. */
function crank(b: Builder, r: number, color = YELLOW, out = 0.16): void {
  const look: Look = { color, kind: 'metal', wear: 0.14, ghost: true };
  b.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * TAU; return [Math.sin(a) * r, Math.cos(a) * r, 0] as P3; }), Math.max(0.018, r * 0.11), 7, look, false);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; b.tube([[Math.sin(a) * r * 0.1, Math.cos(a) * r * 0.1, 0], [Math.sin(a) * r, Math.cos(a) * r, 0]], r * 0.07, 5, look, false); }
  b.tube([[0, 0, 0.05], [0, 0, -out]], r * 0.16, 9, { ...look, color: HUE.brass });
}
/** A stake for somebody: bare below, its sleeve the colour its owner has chosen, a soft head for the chin. */
function stake(b: Builder, h: number, color: number): void {
  b.tube([[0, 0, 0], [0.008, h * 0.5, 0], [0, h, 0]], 0.024, 6, { color: 0xb98a54, kind: 'wood', wear: 0.15, ghost: true });
  b.lathe([[0.03, h * 0.42], [0.042, h * 0.43], [0.042, h * 0.86], [0.03, h * 0.87]], 9, { color, kind: 'cloth', ghost: true });
  b.lathe([[0.024, h - 0.03], [0.055, h], [0.06, h + 0.04], [0.036, h + 0.075], [0, h + 0.085]], 9, { color: HUE.linen, kind: 'cloth', ghost: true });
}
/** Those that are ready, from the smallest to the tallest like the pipes of an organ, along x: somebody waits for each. */
function stakes(b: Builder, own: Own, w: number, tall = 2.0): void {
  const n = Math.max(4, Math.round(w / 0.15)), tints = [own.dress.cloth[0], HUE.linen, own.dress.door, HUE.chevron, own.dress.bright, 0x7d8a9c];
  for (const y of [0.16, 0.62]) timber(b, [-w / 2 - 0.08, y, 0.12], [w / 2 + 0.08, y, 0.12], 0.07, 0.08, own.wood);
  for (const s of [-1, 1]) timber(b, [s * (w / 2 + 0.02), 0, 0.06], [s * (w / 2 + 0.02), 0.72, 0.06], 0.09, 0.09, own.wood);
  for (let k = 0; k < n; k++) { if (own.alive ? k > 2 && b.random() > 0.55 + own.design.rich * 0.5 : k % 4 !== 1) continue; b.at([((k + 0.5) / n - 0.5) * w, 0.02, 0.2], 0, () => stake(b, lerp(0.8, tall, k / (n - 1)) + b.between(-0.04, 0.04), tints[k % 6]), -0.07, b.between(-0.02, 0.02)); }
}
/** The frame by the door: an old one, bent, is lifted one notch a week. Padded hoops, a cord, a yellow wheel. When they left, the hoops stayed open. */
function straightener(b: Builder, own: Own): void {
  const wood = own.wood, h = 2.0;
  b.at([0, 0, 0], 0, () => stone(b, 1.35, 0.14, 0.7, { color: HUE.pale, kind: 'stone', wear: 0.15 }));
  for (const s of [-1, 1]) timber(b, [s * 0.52, 0.1, 0], [s * 0.5, h, 0], 0.11, 0.12, wood); timber(b, [-0.66, h, 0], [0.66, h + 0.02, 0], 0.12, 0.14, wood);
  for (let k = 0; k < 9; k++) b.at([0.52, 0.55 + k * 0.14, 0.068], 0, () => b.box(0.05, 0.03, 0.02, { color: 0x3a2a24, kind: 'metal', ghost: true, bevel: 0 }));
  b.at([0.52, 0.86, 0.2], 0, () => crank(b, 0.17));
  const cord: Look = { color: 0xb99a66, kind: 'straw', ghost: true };
  b.at([0.3, h - 0.12, 0.08], 0, () => b.lathe([[0, -0.03], [0.07, -0.03], [0.05, 0], [0.07, 0.03], [0, 0.03]], 12, { color: 0x8a5a36, kind: 'wood', ghost: true }), Math.PI / 2);
  b.tube([[0.52, 0.9, 0.1], [0.37, h - 0.12, 0.08], [0.23, h - 0.12, 0.08], [0.06, 1.52, 0.02]], 0.011, 4, cord, false);
  for (const [y, x, r] of [[0.92, 0.02, 0.1], [1.28, 0.05, 0.095], [1.5, 0.05, 0.09]] as const) { b.at([x, y, 0], 0, () => b.tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * TAU * (own.alive ? 1 : 0.72); return [Math.sin(a) * r, 0, Math.cos(a) * r] as P3; }), 0.028, 6, { color: HUE.linen, kind: 'cloth', wear: 0.2, ghost: true }, false)); for (const s of [-1, 1]) b.tube([[x + s * r, y, 0], [s * 0.49, y + 0.05, 0]], 0.012, 4, cord, false); }
  own.lived(b, () => {
    b.at([0, 0.13, 0], 0, () => jar(b, 0.24, 0.4, HUE.tile, false));
    const stem = curve([[0.0, 0.45, 0], [-0.03, 0.72, 0], [0.03, 1.0, 0], [0.05, 1.3, 0], [0.04, 1.55, 0.02], [-0.08, 1.76, 0.1], [-0.25, 1.74, 0.24]], 18);
    b.tube(stem, (t) => 0.082 - 0.03 * t + 0.008 * Math.sin(t * 40), 9, { color: 0x8a9a5a, kind: 'plain', wear: 0.25, ghost: true });
    foliage(b, [{ at: [-0.28, 1.74, 0.26], r: 0.15 }, { at: [0.12, 1.1, 0.1], r: 0.12 }], { leaf: 0.17, thick: 1.4, flower: 0.25, tints: [own.dress.bright], low: 0x7f8f3e, high: 0xc0b560 });
  });
}
/** Lengths of pipe on their irons along x, against a wall at z = 0; the last ones sold were the short ones. */
function pipes(b: Builder, own: Own, long: number, rows = 3): void {
  for (const s of [-0.36, 0.36]) { timber(b, [s * long, 0, 0.06], [s * long, 0.35 + rows * 0.42, 0.06], 0.1, 0.1, own.wood); for (let k = 0; k < rows; k++) b.tube([[s * long, 0.32 + k * 0.42, 0.06], [s * long, 0.32 + k * 0.42, 0.46], [s * long, 0.4 + k * 0.42, 0.5]], 0.025, 5, IRON); }
  for (let k = 0; k < rows; k++) for (let n = 0; n < 3; n++) { if (b.random() > (own.alive ? 0.5 + own.design.rich * 0.45 : 0.45)) continue; const r = [0.085, 0.07, 0.055][k % 3], l = long * b.between(0.8, 1.06), x = b.between(-0.05, 0.05) * long, y = 0.35 + k * 0.42 + r, z = 0.14 + n * 0.135, color = b.pick([0x7d6a58, HUE.oxide, 0x9a8f84, 0xa5674c]); b.tube([[x - l / 2, y, z], [x + l / 2, y, z]], r, 9, { color, kind: 'metal', wear: 0.3, ghost: true }); for (const s of [-1, 1]) b.at([x + (s * l) / 2, y, z], 0, () => { b.lathe([[0, 0.004], [r * 0.78, 0.004]].reverse() as [number, number][], 9, { color: 0x2c1f1a, kind: 'metal', ghost: true }); }, 0, -s * Math.PI / 2); }
}
/** The arm that turns, and what it holds: the body of a great valve, its wheel put on last. `reach` along +x from the post. */
function jib(b: Builder, own: Own, h: number, reach: number): void {
  b.at([0, 0, 0], 0, () => stone(b, 0.62, 0.3, 0.62, { color: HUE.pale, kind: 'stone', wear: 0.15 }));
  log(b, [0, 0.22, 0], [0.03, h, 0], 0.15, 0.12, own.wood); timber(b, [-0.55, h - 0.42, 0], [reach, h - 0.2, 0], 0.15, 0.19, own.wood); timber(b, [0, h - 1.5, 0], [reach * 0.62, h - 0.36, 0], 0.11, 0.12, own.wood);
  for (const y of [h - 1.45, h - 0.42]) b.at([0.02, y, 0], 0, () => hoop(b, 0.135, 0.09)); b.tube([[-0.5, h - 0.35, 0], [0.03, h - 0.02, 0], [reach * 0.9, h - 0.14, 0]], 0.014, 5, IRON, false);
  const low = own.alive ? 1.45 : 0.95; chain(b, [reach - 0.18, h - 0.32, 0], [reach - 0.18, low + 0.42, 0], 0.045, HUE.iron);
  b.at([reach - 0.18, low, 0], 0.5, () => greatValve(b, own));
}
function greatValve(b: Builder, own: Own): void {
  const body: Look = { color: HUE.oxide, kind: 'metal', wear: 0.35, ghost: true };
  b.lathe([[0.02, 0.42], [0.05, 0.4], [0.05, 0.28], [0.13, 0.25], [0.13, 0.18], [0.09, 0.16], [0.21, 0.02], [0.23, -0.12], [0.14, -0.26], [0, -0.29]].reverse() as [number, number][], 16, body);
  for (const s of [-1, 1]) b.at([s * 0.18, -0.08, 0], 0, () => b.lathe([[0.13, 0], [0.13, 0.14], [0.21, 0.15], [0.21, 0.21], [0.11, 0.215], [0.1, 0.1], [0, 0.1]], 14, body), 0, (-s * Math.PI) / 2);
  own.lived(b, () => b.at([0, -0.06, 0.4], 0, () => crank(b, 0.2)));
}
/** Hands and tools at the back of the shop: the board, the bench, a vice, small wheels painted this morning. */
function bench(b: Builder, own: Own, w: number): void {
  b.at([0, 1.72, 0.04], 0, () => toolBoard(b, Math.min(2.2, w * 0.8), own.alive, REPAIR));
  b.at([0, 0, 0.42], 0, () => { table(b, w, 0.62, 0.78, 0x7a5236); own.lived(b, () => { b.at([-w * 0.32, 0.78, 0.12], 0.2, () => { b.box(0.16, 0.16, 0.22, { color: REPAIR, kind: 'metal', wear: 0.3, bevel: 0.015, ghost: true }); b.at([0, 0.14, 0.12], 0, () => b.box(0.26, 0.09, 0.06, { color: REPAIR, kind: 'metal', wear: 0.3, bevel: 0.01, ghost: true })); }); for (let k = 0; k < own.some(4, 1); k++) b.at([w * (-0.08 + k * 0.13), 0.94, 0.12 - 0.05 * (k % 2)], 0, () => crank(b, 0.12, k === 1 ? HUE.brass : YELLOW, 0.05), -0.25); }); });
}
const dark = (own: Own, z: number) => toned((_x, y, pz) => (pz < z ? { color: smoked(0x9a7452, (y - 1.2) * 0.45), wear: 0.15 } : own.inside));

/**
 * Three roofs like the teeth of a saw, each looking at the morning through its glass. The lowest came first; each one was
 * built when there was one apprentice more. The yard belongs to the pipes, and to the arm that lifts them.
 */
function teeth(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, yard = Math.min(3.2, w * 0.27), L = w - yard - 0.2, x0 = s * (w / 2 - yard), at = (d: number) => x0 - s * d, up = floors > 1 ? 1.7 : 0, parts = [0.29, 0.33, 0.38].map((p) => p * L), low = [2.45, 2.6, 2.75].map((h) => h + up), high = [3.65, 4.15, 4.75].map((h) => h + up), front = new Front(b, own), d = 5.2, starts = [0, parts[0], parts[0] + parts[1]];
  const bay = Math.min(3.0, (parts[0] + parts[1]) * 0.66), bx = at((parts[0] + parts[1]) * 0.5), doorX = at(starts[2] + parts[2] * 0.36);
  front.hole({ flat: archway(bay, 2.3, 0, 0, 0.5), at: [bx, 0, 0], deep: 0.62, flare: 0.04 }).door({ at: [doorX, 0, 0], top: 'lintel', ajar: own.alive ? 0.35 : 0.12 });
  front.window({ at: [at(starts[2] + parts[2] * 0.74), low[2] + 0.55, 0], w: 0.62, top: 'round' });
  if (up) for (const k of [0, 1]) front.window({ at: [at(starts[k] + parts[k] * 0.55), 3.05, 0], w: 0.6, h: 0.8, leaves: k === 1, pot: 0.3 });
  const gables: Shape[] = parts.flatMap((p, k) => { const xa = at(starts[k] + 0.02), xb = at(starts[k] + p - 0.02), ring: [number, number][] = [[xa, 1], [xb, 1], [xb, high[k] - 0.06], [xa, low[k] - 0.06]]; return [prism(outline(s > 0 ? ring.slice().reverse() : ring), -0.5, -0.02, 0.1), prism(outline(s > 0 ? ring.slice().reverse() : ring), -d + 0.02, -d + 0.45, 0.08)]; });
  front.raise([{ w: L, h: 2.35 + up, d, at: [at(L / 2), 0, -d / 2], round: 0.3, batter: 0.18, parapet: [0.05, 0.05], worn: 0 }], { cell: 0.1, more: [...gables, box(0.62, 1.9, 0.6, 0.24).at(at(0.05), 0, -0.1), box(0.62, 1.5, 0.6, 0.24).at(at(L - 0.05), 0, -0.1)], cut: [box(parts[0] + parts[1] - 0.9, 3.2, 3.0, 0.15).at(bx, -0.4, -0.55 - 1.5)], reveal: dark(own, -0.5) });
  const colors = own.alive ? [0xa79c90, 0x9b8f84, 0xa5674c, 0xb9a88c, own.dress.door] : [0xa08e7e, 0x9a7a62, 0xa5674c, 0x9c8a78], frame: Look = { color: own.dress.door, kind: 'wood', wear: 0.3 };
  parts.forEach((p, k) => {
    const xa = at(starts[k] - 0.14), xb = at(starts[k] + p + 0.12), ya = low[k], yb = high[k] + 0.06, zf = 0.42, zb = -d - 0.25, sag = 0.07;
    tin(b, (u, v) => { const t = s > 0 ? v : 1 - v; return [lerp(xa, xb, t), lerp(ya, yb, t) + 0.07 - sag * Math.sin(t * Math.PI) * Math.sin(u * Math.PI), lerp(zf, zb, u)]; }, [5, 1], { waves: 5, colors, nv: 3, deep: 0.028, gone: (i) => !own.alive && (k === 1 ? i === 1 : k === 2 && i === 3) });
    for (const z of [zf - 0.03]) timber(b, [xa, ya - 0.03, z], [xb, yb - 0.03, z], 0.08, 0.22, frame);
    for (const z of [-1.6, -3.4]) timber(b, [xa + s * -0.2, ya + 0.0, z], [xb, yb - 0.07, z], 0.11, 0.14, own.wood);
    // The glass, toward the morning: panes of three winters.
    const xg = at(starts[k] + p - 0.06), h0 = k < 2 ? low[k + 1] - 0.1 : low[k] - 0.05, hg = yb - 0.12 - h0;
    b.at([xg, h0, -d / 2 - 0.15], (-s * Math.PI) / 2, () => { const n = 5, W = d - 0.5; for (let j = 0; j < n; j++) { if (!own.alive && (j + k) % 3 === 1) continue; b.at([((j + 0.5) / n - 0.5) * W, 0.04, -0.02], 0, () => b.box(W / n - 0.05, hg - 0.08, 0.02, own.alive ? { color: 0xffb45a, kind: 'lamp', glow: 0.26, bevel: 0, ghost: true } : { color: 0x5a5148, kind: 'glass', bevel: 0, ghost: true })); } for (let j = 0; j <= n; j++) timber(b, [(j / n - 0.5) * W, 0, 0], [(j / n - 0.5) * W, hg, 0], 0.07, 0.08, { ...frame, ghost: true }); for (const y of [0.02, hg]) timber(b, [-W / 2 - 0.1, y, 0], [W / 2 + 0.1, y, 0], 0.1, 0.1, frame); });
  });
  b.at([bx, 0, 0], 0, () => {
    b.at([0, 0.02, -3.45], 0, () => bench(b, own, bay * 1.05)); b.at([-s * bay * 0.3, 2.75, -0.9], 0, () => shade(b, 0.35, 0.36, REPAIR, own.alive ? 1.8 : 0));
    // Its two doors folded on the wall: one still has the shape of a hand on it, in grease.
    for (const q of [-1, 1]) b.at([q * (bay / 2 + 0.02), 0.06, 0.04], 0, () => b.at([0, 0, 0], q * (own.alive ? -0.5 : -1.05), () => { const lw = bay * 0.27; for (let k = 0; k < 4; k++) b.at([q * lw * (k + 0.5) / 4, 0, 0], 0, () => b.box(lw / 4 - 0.01, 2.05, 0.05, { ...frame, wear: 0.16, color: tinted(b, own.dress.door, 0.1), bevel: 0.01, ghost: k > 0 }), 0, 0, 1); }));
  });
  b.at([at(starts[1] + parts[1] * 0.98), 2.35, 0.02], 0, () => sign(b, 0.9, 0.82, 0.56, REPAIR, WHEEL, { lost: !own.alive }));
  b.at([doorX, 0, 0], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([s * 0.62, 1.95, 0.05], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
  b.at([at(starts[2] + parts[2] * 0.76), 0, 0.34], 0, () => own.extra(b, 0.1, () => b.at([0, 0, 0.02], 0, () => straightener(b, own)))); 
  // The yard.
  const yx = s * (w / 2 - yard / 2);
  b.at([yx, 0, -3.6], 0, () => { const l = yard - 0.3; for (let k = 0; k < 9; k++) b.at([((k + 0.5) / 9 - 0.5) * (l + 0.3), 0, -0.06], 0, () => b.box((l + 0.3) / 9 - 0.02, b.between(1.85, 2.05), 0.05, { color: tinted(b, 0x9a7452, 0.14), kind: 'wood', wear: 0.35, bevel: 0 })); pipes(b, own, l, 4); });
  b.at([at(0.06), 0, -1.7], (s * Math.PI) / 2, () => stakes(b, own, 1.7, 2.05));
  b.at([yx + s * yard * 0.3, 0, -0.75], s > 0 ? Math.PI : 0, () => jib(b, own, 3.5, yard * 0.62));
  own.extra(b, 0.4, () => b.at([yx + s * yard * 0.28, 0, 0.3], 0, () => drum(b, REPAIR, { r: 0.25, h: 0.74 })));
  own.lived(b, () => {}, () => { b.at([bx, 0, 0.1], 0, () => drift(b, bay, 0.4, 0.9)); b.at([yx, 0, -1.6], 0, () => drift(b, yard * 0.8, 0.45, 1)); });
  vine(b, own, [[at(L + 0.05), 0, 0.1], [at(L - 0.1), 1.4, 0.24], [at(L - 0.12), 2.6 + up, 0.2], [at(L - 0.4), 3.6 + up, 0.2]], 0.45, 0.35);
}

/**
 * A forge under a flower turned over: ten petals of iron, beaten one each year, and the smoke goes out where the stem was.
 * Everything here is bent by fire, except the stakes. Those must be straight.
 */
function rotunda(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, R = Math.min(2.55, w * 0.24), up = floors > 1 ? 1.9 : 0, h = 2.6 + up, cx = -s * (w / 2 - R - 0.35), cz = -R + 0.25, front = new Front(b, own), ah = 2.6, x0 = cx + s * R * 0.75, x1 = s * (w / 2 - 0.08), aw = Math.abs(x1 - x0), ax = (x0 + x1) / 2, za = -0.75, mw = Math.min(2.4, R * 1.0), zm = cz + R;
  const doorX = x1 - s * 0.95, fit = Math.min(1, (w - 2 * R - 0.43) / 5.7);
  front.hole({ flat: archway(mw, 2.15, 0, 0, 0.75), at: [cx, 0, zm], deep: 0.75, flare: 0.05 }).door({ at: [doorX, 0, za], top: 'arch', ajar: own.alive ? 0.4 : 0.1 });
  front.window({ at: [x1 - s * 3.75 * fit, 1.55, za], w: 0.95, h: 0.62, leaves: false, pot: 0.2 });
  if (up) front.window({ at: [cx, 2.95, zm - 0.03], w: 0.6, h: 0.85, top: 'arch', leaves: true, pot: 0.2 });
  front.raise([{ w: aw, h: ah, d: 4.2, at: [ax, 0, za - 2.1], round: 0.4, batter: 0.16, parapet: [0.36, 0.42], worn: 1 }], { cell: 0.095, more: [turnedBy((y) => R * (1.03 - 0.03 * (y / h)), -0.6, h, R * 1.05).at(cx, 0, cz)], cut: [carve(0.02, cylinder(R - 0.5, 2.95, 0.1).at(cx, -0.4, cz), box(0.01, 0.01, 0.01))], reveal: dark(own, zm - 0.5) });
  // Ten petals. Between two of them, a line of day.
  const petals = 10, eave = R + 0.62, top = h + 1.75, lift = (r: number, a: number) => { const t = (r - 0.42) / (eave - 0.42); return top - (top - h + 0.16) * (0.42 * t + 0.58 * t ** 0.55) + 0.2 * Math.max(0, t - 0.8) ** 1.4 * (1 + Math.cos(a * petals)) * 2; };
  for (let k = 0; k < petals; k++) {
    if (!own.alive && (k === 3 || k === 7)) continue;
    const a0 = (k / petals) * TAU, half = (Math.PI / petals) * 1.1, color = k === 2 ? 0xa5674c : k % 2 ? tinted(b, 0x9b8f84, 0.08) : tinted(b, own.dress.door, 0.08), over = k % 2 ? 0.05 : 0;
    b.sheet((u, v) => { const q = 1 - u * 2, r = 0.42 + v * (eave - 0.42) * (1 - 0.16 * Math.abs(q) ** 2.6 * v), a = a0 + q * half * (1 - 0.1 * v ** 3); return [cx + Math.sin(a) * r, lift(r, q * Math.PI / petals) + over + 0.05 * (1 - q * q) * v, cz + Math.cos(a) * r]; }, 8, 7, 0.03, { color, kind: 'metal', wear: 0.35 }, { color: 0x6a4a3a, kind: 'metal', wear: 0.4 });
    b.tube(Array.from({ length: 7 }, (_, n) => { const r = 0.42 + (n / 6) * (eave - 0.5); return [cx + Math.sin(a0) * r, lift(r, 0) + over + 0.065 + 0.05 * (n / 6), cz + Math.cos(a0) * r] as P3; }), 0.03, 5, { color: 0x5d4a3e, kind: 'metal', wear: 0.3, ghost: true });
  }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; timber(b, [cx + Math.sin(a) * (R - 0.35), h - 0.08, cz + Math.cos(a) * (R - 0.35)], [cx + Math.sin(a) * (eave - 0.16), h - 0.2, cz + Math.cos(a) * (eave - 0.16)], 0.11, 0.13, own.wood); }
  // The stem: a chimney of clay pots one in the other.
  b.at([cx, top - 0.1, cz], 0, () => { b.lathe([[0.5, -0.1], [0.46, 0.05], [0.34, 0.14], [0.3, 0.8], [0.38, 0.84], [0.38, 0.92], [0.27, 1.0], [0.25, 1.55], [0.34, 1.6], [0.34, 1.7], [0.22, 1.7], [0.2, 1.3]], 16, { color: own.dress.foot, kind: 'terracotta', wear: 0.2 }, TAU, (_, v) => 1 - 0.55 * v); b.at([0.02, 1.95, 0], 0, () => b.lathe([[0.42, 0], [0.4, 0.05], [0.2, 0.18], [0, 0.22]], 14, { ...IRON, ghost: true }), 0, own.alive ? 0.1 : 0.3); for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.3, 1.65, Math.cos(a) * 0.3], [Math.sin(a) * 0.32, 1.98, Math.cos(a) * 0.32]], 0.016, 4, IRON, false); });
  // The hearth in the middle, where everybody can walk around it.
  b.at([cx, 0, zm - 0.04], 0, () => voussoirs(b, mw, 1.4, { rise: 0.75, tall: 0.24, deep: 0.26, out: 0.08, count: 15, look: { color: 0xa8543a, kind: 'brick', wear: 0.14 } }));
  b.at([cx - s * 0.1, 0, cz - 0.35], 0, () => { b.clay(carve(0.03, cylinder(0.72, 0.8, 0.08), cylinder(0.5, 0.5, 0.05).at(0, 0.62, 0)), { color: 0x9a5a3c, kind: 'brick', wear: 0.2 }, { cell: 0.08, error: 0.008 }); b.at([0, 0.63, 0.05], 0, () => { hearth(b, 0.85, 0.75, own.alive); if (own.alive) b.lamp([0, 0.45, 0.9], 5, 2.4); }); b.lathe([[0.75, 2.0], [0.72, 2.05], [0.3, 2.5], [0.24, 2.62]], 14, { ...IRON, color: 0x5a463c, ghost: true }); });
  // The anvil on its stump, in the light of the door; what lies on it is a leaf.
  b.at([cx + s * mw * 0.16, 0, zm - 0.42], 0.3 * s, () => { b.clay(cylinder(0.25, 0.5, 0.03).uneven(0.02, 0.2, 3), { color: 0x7a5236, kind: 'wood', wear: 0.2 }, { cell: 0.07, error: 0.008, floor: 0 }); b.clay(carve(0.02, box(0.6, 0.26, 0.2, 0.03).at(0, 0.5, 0), cylinder(0.12, 0.6).at(-0.2, 0.58, -0.3, 0, Math.PI / 2), cylinder(0.12, 0.6).at(0.2, 0.58, -0.3, 0, Math.PI / 2)), { color: 0x5b5550, kind: 'metal', wear: 0.5 }, { cell: 0.045, error: 0.005 }); own.lived(b, () => { b.sheet((u, v) => { const q = v * 2 - 1, wide = 0.11 * Math.sqrt(1 - q * q) + 0.004; return [q * 0.26, 0.775 + 0.05 * q * q, (0.5 - u) * 2 * wide]; }, 4, 9, 0.012, { color: 0xff7a28, kind: 'lamp', glow: 0.4, ghost: true }); b.tube([[0.1, 0.8, 0.02], [0.42, 0.95, 0.2]], 0.016, 5, { color: 0xa5733f, kind: 'wood', ghost: true }); b.at([0.08, 0.82, 0.01], 0, () => b.box(0.08, 0.08, 0.15, { ...IRON, bevel: 0.01, ghost: true }), 0, 0.4); }); });
  b.at([cx + s * (mw / 2 + 0.36), 2.4, zm - 0.12], 0, () => sign(b, 0.9, 0.82, 0.56, REPAIR, WHEEL, { lost: !own.alive }));
  // Before the low wing: the stakes, the frame, the arm.
  b.at([doorX, 0, za], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([-s * 0.6, 2.05, 0.05], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
  b.at([x1 - s * 3.75 * fit, 0, za + 0.04], 0, () => stakes(b, own, 1.35, 1.38));
  own.extra(b, 0.1, () => b.at([x1 - s * 2.4 * fit, 0, za + 0.75], s * -0.1, () => straightener(b, own)));
  b.at([x1 - s * 5.35 * fit, 0, za + 1.05], s > 0 ? -0.35 : Math.PI + 0.35, () => jib(b, own, 3.7, 1.25));
  b.at([ax + s * aw * 0.12, ah - 0.02, za - 1.9], 0, () => own.extra(b, 0.3, () => pipes(b, own, aw * 0.6, 2)));
  own.lived(b, () => {}, () => { b.at([cx, 0, zm], 0, () => drift(b, mw, 0.4, 0.8)); b.at([doorX, 0, za + 0.1], 0, () => drift(b, 1.6, 0.32, 0.6)); });
  vine(b, own, [[x1 + s * 0.02, 0, za - 0.4], [x1 + s * 0.05, 1.3, za - 0.2], [x1 - s * 0.05, 2.3, za + 0.06], [x1 - s * 0.7, ah - 0.05, za + 0.1]], 0.45, 0.4);
}

/**
 * The wheel came from a river that is not there any more. A leaf on the roof and the company's pipe give it what they can:
 * it makes one turn while one says good morning, and that is enough for the lathe. Beans have taken it for a trellis,
 * so on Sundays somebody winds them back.
 */
function mill(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, tw = Math.min(3.4, w * 0.295), th = floors > 1 ? 7.4 : 5.6, r = Math.min(1.75, w * 0.165), wx = s * (w / 2 - r - 0.25), tx = wx - s * (r + tw / 2 + 0.28), front = new Front(b, own), hx1 = tx - s * (tw / 2 - 0.3), hx0 = -s * (w / 2 - 0.08), hw = Math.abs(hx1 - hx0), hx = (hx0 + hx1) / 2, hh = 2.7, zh = -0.35, wy = r + 0.42, wz = -0.95;
  const bay = Math.min(2.7, hw - 1.95), bx = hx0 + s * (1.5 + bay / 2), wood = own.wood;
  front.door({ at: [tx - s * tw * 0.2, 0, 0], top: 'arch', ajar: own.alive ? 0.4 : 0.1 }).window({ at: [tx + s * tw * 0.18, 2.75, 0], w: 0.58, h: 0.8, leaves: true, pot: 0.1 }).window({ at: [tx - s * tw * 0.2, 4.05, 0], w: 0.5, top: 'round' });
  if (floors > 1) front.window({ at: [tx + s * tw * 0.12, 5.2, 0], w: 0.62, h: 0.85, top: 'arch', leaves: true, pot: 0.2 });
  front.hole({ flat: rect(bay, 2.15, 0, 1.075, 0.12), at: [bx, 0, zh], deep: 0.55, flare: 0.04 });
  front.raise([{ w: tw, h: th, d: 3.9, at: [tx, 0, -1.95], round: 0.46, batter: 0.32, parapet: [0.14, 0.14], worn: 0 }, { w: hw + 0.2, h: hh, d: 4.4, at: [hx + s * 0.1, 0, zh - 2.2], round: 0.38, batter: 0.15, parapet: [0.34, 0.4], worn: 1 }, { w: 0.42, h: wy + 0.02, d: 0.6, at: [s * (w / 2 - 0.05), 0, wz], round: 0.16, batter: 0.16 }], { cell: 0.095, more: [box(r * 2 + 0.5, 0.42, 1.25, 0.12).at(wx, 0, wz)], cut: [box(r * 2 + 0.16, 0.5, 0.8, 0.1).at(wx, 0.14, wz), box(hw - 0.85, 2.72, 2.9, 0.15).at(hx, -0.4, zh - 0.5 - 1.45)], reveal: dark(own, zh - 0.45) });
  // The tower's hat: a tin roof on four posts, its loft open to the wind.
  const ty = th - 0.12;
  for (const qx of [-1, 1]) for (const z of [-0.5, -3.3]) timber(b, [tx + qx * (tw / 2 - 0.42), ty - 0.1, z], [tx + qx * (tw / 2 - 0.42), ty + 0.95 + (z > -1 ? 0 : -0.15), z], 0.15, 0.15, wood);
  for (const q of [-1, 1]) { tin(b, (u, v) => { const t = q > 0 ? 1 - v : v, x = tx + q * (tw / 2 + 0.28) * (1 - (q > 0 ? 1 - t : 1 - t)), z = lerp(0.42, -4.2, u); return [x, ty + 1.72 - 0.86 * Math.abs(x - tx) / (tw / 2) - 0.05 * Math.sin(u * Math.PI), z]; }, [4, 1], { waves: 5, colors: own.alive ? [0xa79c90, own.dress.door, 0xa5674c, 0xb9a88c] : [0xa08e7e, 0x9a7a62, 0xa5674c], nv: 2, deep: 0.026, gone: (i) => !own.alive && q > 0 && i === 1 }); timber(b, [tx, ty + 1.68, 0.4], [tx + q * (tw / 2 + 0.26), ty + 0.74, 0.4], 0.08, 0.2, { color: own.dress.door, kind: 'wood', wear: 0.3 }); }
  for (const z of [-0.5, -3.3]) timber(b, [tx - tw / 2 + 0.3, ty + 0.9, z], [tx + tw / 2 - 0.3, ty + 0.88, z], 0.14, 0.16, wood); timber(b, [tx, ty + 1.58, 0.3], [tx, ty + 1.55, -4.1], 0.14, 0.16, wood);
  own.lived(b, () => b.at([tx, ty + 0.85, -0.6], 0, () => lantern(b, 0.12, 0.9, 1, 5)));
  // The wheel: two rims, their arms, and the buckets, one of which has been mended with a door.
  const turn = 0.13, spokes = 8, buckets = 16, iron: Look = { ...IRON, wear: 0.4 };
  for (const z of [-0.29, 0.29]) b.at([wx, wy, wz + z], 0, () => { b.sheet((u, v) => { const a = u * TAU, k = r * (0.84 + 0.17 * v); return [Math.cos(a) * k, Math.sin(a) * k, 0.03]; }, 36, 1, 0.06, { color: 0x7d5538, kind: 'wood', wear: 0.35, ghost: true }); for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU + turn; if (!own.alive && k === 5) continue; timber(b, [0, 0, 0], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0], 0.1, 0.09, { ...wood, ghost: true }); } b.tube(Array.from({ length: 33 }, (_, k) => { const a = (k / 32) * TAU; return [Math.cos(a) * r * 1.01, Math.sin(a) * r * 1.01, 0] as P3; }), 0.022, 5, iron, false); });
  for (let k = 0; k < buckets; k++) { if (!own.alive && [2, 3, 9, 13].includes(k)) continue; const a = (k / buckets) * TAU + turn; b.at([wx + Math.cos(a) * r * 0.92, wy + Math.sin(a) * r * 0.92, wz], 0, () => b.box(0.34, 0.035, 0.56, { color: k === 6 ? own.dress.door : tinted(b, 0x8a6040, 0.12), kind: 'wood', wear: 0.3, bevel: 0.008 }), 0, a + 0.5); }
  b.tube([[wx, wy, wz + 0.62], [wx, wy, wz - 0.5]], 0.11, 10, { color: 0x6a4630, kind: 'wood', wear: 0.3 }); b.at([wx, wy, wz + 0.55], 0, () => hoop(b, 0.115, 0.08), Math.PI / 2); b.tube([[tx + s * tw * 0.4, wy, wz], [s * (w / 2 + 0.05), wy, wz]], 0.075, 9, iron);
  // What makes it turn: the pipe along the tower, a wooden channel, one tap.
  const px = tx + s * (tw / 2 - 0.12), cy = wy + r + 0.32;
  main(b, [[px - s * 0.5, 0.0, 0.32], [px - s * 0.5, cy + 0.12, 0.32], [px + s * 0.18, cy + 0.12, 0.32], [px + s * 0.18, cy + 0.12, wz]].map((p) => p as P3), 0.095, { every: 2.4 });
  b.at([px - s * 0.5, 1.25, 0.56], 0, () => crank(b, 0.2, YELLOW, 0.22));
  b.at([(px + wx) / 2 + s * 0.12, cy - 0.06, wz], 0, () => { const l = Math.abs(wx - px) + 0.35; b.box(l, 0.05, 0.42, { ...wood, bevel: 0.01 }); for (const q of [-1, 1]) b.at([0, 0, q * 0.2], 0, () => b.box(l, 0.2, 0.05, { ...wood, color: tinted(b, 0x8a5a36), bevel: 0.01 })); own.lived(b, () => b.at([0, 0.08, 0], 0, () => b.box(l - 0.02, 0.05, 0.34, { color: 0x3fb8bd, kind: 'water', bevel: 0, ghost: true }))); });
  own.lived(b, () => {
    b.at([wx + s * 0.22, cy, wz], 0, () => fall(b, 0.62, 0.11, 5)); b.at([wx + s * r * 0.86, wy - 0.1, wz], 0, () => fall(b, wy - 0.4, 0.1, 4));
    b.at([wx, 0.32, wz], 0, () => b.box(r * 2 + 0.1, 0.02, 0.76, { color: 0x3fb8bd, kind: 'water', bevel: 0, ghost: true }));
    own.extra(b, 0.2, () => foliage(b, Array.from({ length: 9 }, (_, k) => { const a = Math.PI / 2 + s * (0.5 + k * 0.42); return { at: [wx + Math.cos(a) * r * 0.95, wy + Math.sin(a) * r * 0.95, wz + 0.36] as P3, r: 0.27 }; }), { leaf: 0.16, thick: 1, flower: 0.22, tints: [0xd94f3a, HUE.ivory], low: 0x5f8038, high: 0xa3b84e }));
  }, () => b.at([wx, 0.14, wz], 0, () => drift(b, r * 1.8, 0.3, 0.5)));
  // The bay, and what the wheel moves: a belt, a pulley, a lathe.
  b.at([bx, 0, zh], 0, () => {
    timber(b, [-bay / 2 - 0.3, 2.28, 0.0], [bay / 2 + 0.3, 2.25, 0.0], 0.26, 0.28, wood);
    b.at([0, 0.02, -3.2], 0, () => bench(b, own, bay * 1.05)); b.at([0, 2.25, -1.4], 0, () => shade(b, 0.2, 0.34, REPAIR, own.alive ? 1.8 : 0));
    b.tube([[-bay / 2 - 0.2, 1.98, -0.95], [bay / 2 + 0.2, 1.98, -0.95]], 0.045, 7, iron); b.at([s * bay * 0.27, 1.98, -0.95], 0, () => b.lathe([[0.06, -0.09], [0.24, -0.08], [0.25, 0], [0.24, 0.08], [0.06, 0.09]], 18, { color: 0x8a5a36, kind: 'wood', wear: 0.2, ghost: true }), 0, Math.PI / 2);
    b.at([s * bay * 0.27, 0, -0.95], 0, () => { b.sheet((u, v) => { const a = u * TAU, y = Math.cos(a), k = 0.24 - 0.12 * (1 - y) / 2; return [(v - 0.5) * 0.09, y > 0 ? 1.98 + y * 0.255 : 1.0 + y * 0.13 + (1 - Math.abs(y)) * 0.0, Math.sin(a) * k]; }, 24, 1, 0.01, { color: 0x6a4030, kind: 'cloth', wear: 0.2, ghost: true }); b.box(0.9, 0.12, 0.34, { color: REPAIR, kind: 'metal', wear: 0.35, bevel: 0.02 }); for (const q of [-1, 1]) b.at([q * 0.36, 0, 0], 0, () => b.box(0.12, 1.1, 0.3, { color: REPAIR, kind: 'metal', wear: 0.35, bevel: 0.02 })); b.tube([[-0.42, 1.0, 0], [0.42, 1.0, 0]], 0.05, 9, { color: 0xc9a066, kind: 'wood', ghost: true }); });
  });
  b.at([tx - s * (tw / 2 - 0.42), 2.95, 0.02], 0, () => sign(b, 0.9, 0.82, 0.56, REPAIR, WHEEL, { lost: !own.alive }));
  b.at([hx0 + s * 0.62, 0, zh + 0.62], 0, () => own.extra(b, 0.1, () => straightener(b, own)));
  b.at([tx + s * tw * 0.115, 0, 0.26], 0, () => stakes(b, own, 0.62, 1.95));
  b.at([hx, hh - 0.36, zh - 2.4], 0, () => own.extra(b, 0.35, () => pipes(b, own, hw * 0.6, 2)));
  b.at([tx - s * tw * 0.2, 0, 0], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([s * 0.62, 2.0, 0.08], 0, () => lantern(b, 0.1, 0.9, own.alive ? 1.1 : 0, 6)); });
  own.lived(b, () => {}, () => b.at([bx, 0, zh + 0.1], 0, () => drift(b, bay, 0.42, 0.9)));
}

/** Valves, and stakes for the old ones. What has been bent for a long time is not forced: one notch a week. */
export const TYPE: Typology = {
  name: 'Atelier mécanique', floors: [1, 2], width: [10, 13], deep: 6, matters: ['adobe', 'brick', 'lime', 'stone'], dresses: ['belt', 'under', 'petals', 'harbour', 'edge'],
  plans: ['Les trois dents', 'La forge ronde', 'La roue'],
  draw(b, own) { [teeth, rotunda, mill][own.plan](b, own); },
};
