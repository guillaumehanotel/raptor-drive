import { archway, box, carve, cylinder, ellipsoid, fuse, outline, prism, rect, type Flat, type Shape } from '../../architecture/clay/sdf';
import { stone, tinted, voussoirs } from '../../architecture/clay/masonry';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { foliage, HUE, lantern, main, timber } from '../../quarter/fittings';
import { chain, drum, lerp, log, shade, table, tin } from '../../quarter/parts-a';
import { drift } from '../../quarter/parts-d';
import { fall } from '../../quarter/parts-e';
import { aged, belt, cog, cogRadius, hearth, hoop, IRON, jar, load, meshed, pulley, sign, smoked, TAU, toolBoard, toned, turnedBy } from '../craft';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const REPAIR = 0x3f7f78, YELLOW = 0xf0b81e, MINIUM = 0xb5472c, RAW = 0x8b8178;
/** On the sign: the wheel of a valve. */
const WHEEL: Flat[] = [{ box: [-0.24, -0.24, 0.24, 0.24], d: (x, y) => { const r = Math.hypot(x, y); let d = Math.max(Math.abs(r - 0.19) - 0.034, -1); d = Math.min(d, r - 0.06); for (const a of [0.3, 1.35, 2.4]) d = Math.min(d, Math.max(Math.abs(x * Math.sin(a) - y * Math.cos(a)) - 0.019, r - 0.19)); return d; } }];

/** A hand wheel in the xy plane, its axle toward -z. The one that opens something is yellow; those that are being made have the colour of their iron, or of their first coat. */
function crank(b: Builder, r: number, color = YELLOW, out = 0.16, spokes = 5): void {
  const look: Look = { color, kind: color === HUE.wood ? 'wood' : 'metal', wear: color === YELLOW ? 0.14 : 0.32, ghost: true };
  b.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * TAU; return [Math.sin(a) * r, Math.cos(a) * r, 0] as P3; }), Math.max(0.018, r * 0.1), 7, look, false);
  for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU + 0.3; b.tube([[Math.sin(a) * r * 0.1, Math.cos(a) * r * 0.1, 0], [Math.sin(a) * r, Math.cos(a) * r, 0]], r * 0.065, 5, look, false); }
  b.tube([[0, 0, Math.min(0.09, r * 0.25)], [0, 0, -out]], r * 0.16, 9, { ...look, color: color === YELLOW ? HUE.brass : 0x5b5550, kind: 'metal' });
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
/** The arm that turns, and what it holds: the body of a great valve that waits for its wheel. `reach` along +x from the post. */
function jib(b: Builder, own: Own, h: number, reach: number, load: () => void = () => greatValve(b, own)): void {
  const top = (x: number): number => h - 0.42 + (0.22 * (x + 0.55)) / (reach + 0.55), hx = reach - 0.2, hy = top(hx), knee = reach * 0.66;
  b.at([0, 0, 0], 0, () => stone(b, 0.62, 0.3, 0.62, { color: HUE.pale, kind: 'stone', wear: 0.15 }));
  log(b, [0, 0.22, 0], [0.03, h, 0], 0.15, 0.12, own.wood); timber(b, [-0.55, h - 0.42, 0], [reach, h - 0.2, 0], 0.16, 0.2, own.wood);
  // The brace goes into the post and into the arm; an iron strap holds each end.
  timber(b, [0.0, h - 1.5, 0], [knee, top(knee) - 0.03, 0], 0.12, 0.13, own.wood);
  b.at([knee - 0.06, top(knee) - 0.05, 0], 0, () => b.box(0.1, 0.17, 0.2, { ...IRON, bevel: 0.012, ghost: true }), 0, 0.12); b.at([knee - 0.06, top(knee) + 0.1, 0], 0, () => b.box(0.1, 0.02, 0.2, { ...IRON, bevel: 0.006, ghost: true }), 0, 0.12);
  for (const y of [h - 1.42, h - 0.42]) b.at([0.02, y, 0], 0, () => hoop(b, 0.135, 0.09)); b.tube([[-0.5, h - 0.32, 0], [0.03, h - 0.02, 0], [reach * 0.93, h - 0.13, 0]], 0.016, 5, IRON, false);
  // A stirrup around the arm, its wheel under it, and only then the chain.
  b.at([hx, hy, 0], 0, () => { for (const x of [-0.035, 0.035]) b.tube([[x, 0.12, 0.1], [x, 0.12, -0.1], [x, -0.2, -0.1], [x, -0.3, -0.03], [x, -0.3, 0.03], [x, -0.2, 0.1], [x, 0.12, 0.1]], 0.016, 5, IRON, false); b.at([0, -0.23, 0], 0, () => b.lathe([[0, -0.05], [0.12, -0.05], [0.09, 0], [0.12, 0.05], [0, 0.05]], 14, { color: 0x5f4a3e, kind: 'metal', wear: 0.3, ghost: true }), 0, Math.PI / 2); });
  const low = own.alive ? 1.45 : 0.95; chain(b, [hx, hy - 0.28, 0], [hx, low + 0.4, 0], 0.045, HUE.iron);
  b.at([hx, low, 0], 0.5, load);
}
function greatValve(b: Builder, own: Own): void {
  const body: Look = { color: HUE.oxide, kind: 'metal', wear: 0.35, ghost: true };
  b.lathe([[0.02, 0.42], [0.05, 0.4], [0.05, 0.28], [0.13, 0.25], [0.13, 0.18], [0.09, 0.16], [0.21, 0.02], [0.23, -0.12], [0.14, -0.26], [0, -0.29]].reverse() as [number, number][], 16, body);
  for (const s of [-1, 1]) b.at([s * 0.18, -0.08, 0], 0, () => b.lathe([[0.13, 0], [0.13, 0.14], [0.21, 0.15], [0.21, 0.21], [0.11, 0.215], [0.1, 0.1], [0, 0.1]], 14, body), 0, (-s * Math.PI) / 2);
  own.lived(b, () => b.at([0, -0.06, 0.38], 0, () => crank(b, 0.2, RAW, 0.2, 4)));
}
/** Hands and tools at the back of the shop: the board, the bench with its vice, a drawer left open, wheels at every stage. */
function bench(b: Builder, own: Own, w: number, board = true): void {
  const wood: Look = { color: 0x7a5236, kind: 'wood', wear: 0.25 };
  if (board) b.at([0, 1.74, 0.04], 0, () => toolBoard(b, Math.min(2.2, w * 0.8), own.alive, REPAIR));
  b.at([0, 0, 0.42], 0, () => {
    // A bench one can hit: a plank a hand thick, four legs, a shelf low down.
    b.clay(box(w, 0.13, 0.68, 0.035).at(0, 0.66, 0).uneven(0.012, 0.35, 5), { ...wood, color: 0x9a6b42 }, { cell: 0.07, error: 0.006 });
    for (const x of [-0.44, 0.44]) for (const z of [-0.22, 0.24]) timber(b, [x * w, 0, z], [x * w * 0.98, 0.68, z], 0.14, 0.14, wood); timber(b, [-w * 0.44, 0.22, 0.0], [w * 0.44, 0.22, 0.0], 0.46, 0.05, wood);
    b.at([w * 0.16, 0.5, own.alive ? 0.3 : 0.08], 0, () => { b.box(0.5, 0.17, 0.5, { ...wood, color: own.dress.door, bevel: 0.012, ghost: true }); b.at([0, 0.175, 0], 0, () => b.slabFlat(0.42, 0.42, { color: 0x3a261a, kind: 'wood', ghost: true })); b.at([0, 0.09, 0.27], 0, () => b.lathe([[0, -0.02], [0.03, -0.02], [0.03, 0.02], [0, 0.03]], 8, IRON), Math.PI / 2); });
    own.lived(b, () => {
      b.at([-w * 0.32, 0.79, 0.16], 0.2, () => { b.box(0.17, 0.17, 0.24, { color: REPAIR, kind: 'metal', wear: 0.3, bevel: 0.015, ghost: true }); for (const z of [0.1, 0.24]) b.at([0, 0.14, z], 0, () => b.box(0.28, 0.11, 0.07, { color: REPAIR, kind: 'metal', wear: 0.3, bevel: 0.012, ghost: true })); b.tube([[-0.12, 0.1, 0.32], [0.12, 0.1, 0.32]], 0.013, 5, IRON); b.at([0, 0.32, 0.17], 0.1, () => crank(b, 0.17, HUE.wood, 0.05, 7)); });
      b.at([w * 0.38, 0.79, 0.05], 0, () => { b.at([0, 0.17, 0], -0.4, () => crank(b, 0.17, MINIUM, 0.04, 5), -0.25); });
      // Shavings: under the vice, and as far as they have rolled.
      for (let k = 0; k < own.some(16, 4); k++) b.at([-w * 0.32 + b.between(-0.35, 0.5), k % 3 ? 0.01 : 0.8, b.between(0.1, 0.6) * (k % 3 ? 1.2 : 0.4)], k, () => b.tube(Array.from({ length: 6 }, (_, i) => { const a = i * 1.1; return [Math.cos(a) * 0.035, 0.03 + Math.sin(a) * 0.03, i * 0.014] as P3; }), 0.009, 3, { color: 0xe0b878, kind: 'straw', ghost: true, fine: true }, false));
    });
  });
}
/** The big one: taller than whoever makes it, on two trestles, its bolts not all in. It is for the dam, or for nobody: they go on with it. */
function unfinished(b: Builder, own: Own): void {
  for (const x of [-0.42, 0.42]) { timber(b, [x, 0.46, -0.42], [x, 0.46, 0.42], 0.13, 0.12, own.wood); for (const z of [-0.32, 0.32]) for (const e of [-1, 1]) timber(b, [x + e * 0.16, 0, z * 1.2], [x + e * 0.03, 0.44, z], 0.07, 0.07, { ...own.wood, ghost: true }); }
  const iron: Look = { color: 0x8a5a44, kind: 'metal', wear: 0.4 };
  b.at([0, 0.98, 0], 0, () => {
    b.clay(fuse(0.06, ellipsoid(0.4, 0.42, 0.38), cylinder(0.27, 0.42, 0.02).at(0, 0.2, 0)), iron, { cell: 0.075, error: 0.008 });
    for (const s of [-1, 1]) b.at([s * 0.3, 0, 0], 0, () => { b.lathe([[0.25, 0], [0.25, 0.24], [0.4, 0.25], [0.4, 0.35], [0.24, 0.35], [0.22, 0.1], [0, 0.1]], 18, iron); for (let k = 0; k < 8; k++) if (s < 0 || k % 3) b.at([Math.sin(k * 0.785) * 0.33, 0.35, Math.cos(k * 0.785) * 0.33], 0, () => b.lathe([[0.034, 0], [0.034, 0.04], [0, 0.045]], 6, { ...IRON, ghost: true })); }, 0, (-s * Math.PI) / 2);
    b.lathe([[0.38, 0.6], [0.38, 0.68], [0.16, 0.7], [0.1, 0.78], [0.085, 1.1], [0, 1.1]], 16, { ...iron, color: 0x8a8178 });
    own.lived(b, () => b.at([0, 1.02, 0], 0, () => b.at([0, 0, 0], 0, () => crank(b, 0.44, MINIUM, 0.1, 6), Math.PI / 2 - 0.06)));
  });
}
/** Lengths of pipe that stand, on a roof or against a wall, in a rail that keeps them from walking away: taller than everything around. */
function upright(b: Builder, own: Own, w: number, tall: number, many: number): void {
  for (const z of [-0.2, 0.2]) { timber(b, [-w / 2, 0.85, z], [w / 2, 0.87, z], 0.09, 0.11, own.wood); for (const s of [-1, 1]) timber(b, [s * w * 0.46, -0.1, z], [s * w * 0.46, 0.98, z], 0.1, 0.1, own.wood); }
  for (let k = 0; k < many; k++) { const h = tall * [0.8, 1, 0.66, 0.9, 0.54, 0.74][k % 6] * b.between(0.96, 1.04), r = [0.1, 0.075, 0.12, 0.09, 0.07, 0.085][k % 6], x = ((k + 0.5) / many - 0.5) * w * 0.84, lean = b.between(-0.05, 0.05) * h, look: Look = { color: k === 1 ? HUE.water : b.pick([0x7d6a58, HUE.oxide, 0x9a8f84, 0xa5674c]), kind: 'metal', wear: k === 1 ? 0.05 : 0.35, ghost: true }; b.tube([[x, -0.12, 0], [x + lean * 0.4, h * 0.5, 0.02], [x + lean, h, -0.02]], r, 9, look); b.at([x + lean, h - 0.05, -0.02], 0, () => b.lathe([[r, 0], [r + 0.035, 0], [r + 0.035, 0.06], [r * 0.7, 0.062], [r * 0.6, 0.01], [0, 0.0]], 10, look)); }
}
const dark = (own: Own, z: number) => toned((_x, y, pz) => (pz < z ? { color: smoked(0x9a7452, (y - 1.2) * 0.45), wear: 0.15 } : own.inside));

/**
 * Three roofs like the teeth of a saw, each looking at the morning through its glass. The lowest came first; each one was
 * built when there was one apprentice more. The yard belongs to the pipes, and to the arm that lifts them.
 */
function teeth(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, yard = Math.min(3.2, w * 0.27), L = w - yard - 0.2, x0 = s * (w / 2 - yard), at = (d: number) => x0 - s * d, up = floors > 1 ? 1.7 : 0, parts = [0.29, 0.33, 0.38].map((p) => p * L), low = [2.45, 2.6, 2.75].map((h) => h + up), high = [3.65, 4.15, 4.75].map((h) => h + up), front = new Front(b, own), d = 5.2, starts = [0, parts[0], parts[0] + parts[1]];
  const bay = Math.min(2.75, (parts[0] + parts[1]) * 0.56), bx = at((parts[0] + parts[1]) * 0.485), doorX = at(starts[2] + parts[2] * 0.4);
  front.hole({ flat: archway(bay, 2.3, 0, 0, 0.5), at: [bx, 0, 0], deep: 0.62, flare: 0.04 }).door({ at: [doorX, 0, 0], top: 'lintel', ajar: own.alive ? 0.35 : 0.12 });
  front.window({ at: [at(starts[2] + parts[2] * 0.74), low[2] + 0.55, 0], w: 0.62, top: 'round' });
  if (up) for (const k of [0, 1]) front.window({ at: [at(starts[k] + parts[k] * 0.55), 3.05, 0], w: 0.6, h: 0.8, leaves: k === 1, pot: 0.3 });
  const gables: Shape[] = parts.flatMap((p, k) => { const xa = at(starts[k] + 0.02), xb = at(starts[k] + p - 0.02), ring: [number, number][] = [[xa, 1], [xb, 1], [xb, high[k] - 0.06], [xa, low[k] - 0.06]]; return [prism(outline(s > 0 ? ring.slice().reverse() : ring), -0.5, -0.02, 0.1), prism(outline(s > 0 ? ring.slice().reverse() : ring), -d + 0.02, -d + 0.45, 0.08)]; });
  const valleys = [starts[1], starts[2]].map((d0, k) => ({ x: at(d0 + 0.12), y: low[k + 1] - 0.28 }));
  front.window({ at: [at(starts[2] + parts[2] * 0.55), 1.0, -d], yaw: Math.PI, w: 1.0, h: 0.7, leaves: true, pot: 0.3 }).door({ at: [at(parts[0] * 0.62), 0, -d], yaw: Math.PI, w: 0.76, top: 'lintel', color: tinted(b, own.dress.wood, 0.1), ajar: 0 });
  front.raise([{ w: L, h: 2.35 + up, d, at: [at(L / 2), 0, -d / 2], round: 0.3, batter: 0.18, parapet: [0.05, 0.05], worn: 0 }], { cell: 0.1, more: [...gables, box(0.62, 1.9, 0.6, 0.24).at(at(0.05), 0, -0.1), box(0.62, 1.5, 0.6, 0.24).at(at(L - 0.05), 0, -0.1)], cut: [box(parts[0] + parts[1] - 0.9, 3.2, 3.4, 0.15).at(bx, -0.4, -0.55 - 1.7)], reveal: dark(own, -0.5), look: aged(own, [...valleys.map(({ x, y }) => ({ x, y, z: -d, wide: 0.5, long: 2.2 })), { x: at(starts[1] + 0.05), y: low[1] - 0.1, z: 0, wide: 0.45, long: 1.3 }, { x: at(starts[2] + 0.05), y: low[2] - 0.1, z: 0, wide: 0.4, long: 1.2 }]) });
  // Behind, each valley has its spout, and each spout its jar.
  for (const [k, { x, y }] of valleys.entries()) b.at([x, 0, -d - 0.05], Math.PI, () => { b.sheet((u, v) => { const a = (u - 0.5) * 2.8; return [Math.sin(a) * 0.13, y + 0.2 - Math.cos(a) * 0.12 - 0.05 * v, -0.4 + v * 0.95]; }, 8, 2, 0.02, { color: HUE.oxide, kind: 'copper', wear: 0.2, ghost: true }); if (k) main(b, [[0, y - 0.0, 0.46], [0, y - 0.2, 0.46], [0, 0.85, 0.46]], 0.06, { every: 9 }); b.at([0, 0, 0.5], 0, () => jar(b, 0.34 - 0.05 * k, 0.72 - 0.1 * k, k ? HUE.tile : own.dress.door, own.alive)); });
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
    // Three depths: what is being made, where it is made, what it is made of.
    b.at([-s * bay * 0.2, 0.02, -1.35], 0.35 * s, () => unfinished(b, own));
    b.at([s * bay * 0.1, 0.02, -3.72], 0, () => bench(b, own, bay * 1.02));
    b.at([-s * bay * 0.62, 0.02, -3.0], 0, () => { for (const [x, h, r, c] of [[0, 1.9, 0.07, 0xa5674c], [0.17, 1.6, 0.09, 0x9a8f84], [-0.15, 2.05, 0.055, HUE.oxide], [0.32, 1.25, 0.06, 0x7d6a58]] as const) b.tube([[x * s, 0, 0.1], [x * s * 0.8, h, -0.22]], r, 8, { color: c, kind: 'metal', wear: 0.35, ghost: true }); });
    own.lived(b, () => { b.at([s * bay * 0.38, 0.31, -0.75], -0.5 * s, () => crank(b, 0.3, RAW, 0.05, 6), -0.28); b.at([s * bay * 0.42, 0.0, -1.7], 0, () => stone(b, 0.5, 0.4, 0.42, { color: 0x7a5236, kind: 'wood', wear: 0.2 })); });
    b.at([s * bay * 0.18, 2.75, -1.5], 0, () => shade(b, 0.42, 0.36, REPAIR, own.alive ? 1.9 : 0)); if (own.alive) b.lamp([-s * bay * 0.2, 1.9, -2.9], 3.5, 1.1);
    // Its two leaves, cut to the arch, on irons as long as an arm. One has been folded on the wall for years, the other is moved with the sun.
    const leaf = bay * 0.48, tall = (x: number) => 1.78 + 0.5 * Math.sqrt(Math.max(0, 1 - (1 - x / (bay / 2)) ** 2));
    for (const [q, swing] of [[s, own.alive ? 3.02 : 2.2], [-s, own.alive ? 1.12 : 0.3]] as const) b.at([-q * (bay / 2 + 0.01), 0.05, 0.07], 0, () => b.at([0, 0, 0], -q * swing, () => {
      const n = 6, each = leaf / n;
      for (let k = 0; k < n; k++) { const x0 = k * each + 0.006, x1 = (k + 1) * each - 0.006, low0 = k === n - 1 ? 0.06 : 0; b.slab(([[x0, low0], [x1, low0 * 0.4], [x1, tall(x1) - 0.05], [x0, tall(x0) - 0.05]] as [number, number][]).map(([x, y]) => [q * x, y] as [number, number]), 0.05, { ...frame, wear: 0.2 + (k === n - 1 ? 0.25 : 0), color: tinted(b, k === 3 && q === s ? 0xb08a62 : own.dress.door, 0.1), bevel: 0.01, ghost: k > 0 }); }
      for (const y of [0.34, 1.5]) for (const z of [-0.012, 0.062]) { b.tube([[-q * 0.02, y, z], [q * leaf * 0.72, y + 0.01, z]], 0.024, 5, IRON); b.at([q * leaf * 0.76, y + 0.01, z], 0, () => b.lathe([[0, -0.012], [0.05, -0.012], [0.05, 0.012], [0, 0.014]], 10, IRON), Math.PI / 2); }
      timber(b, [q * 0.1, 0.42, 0.065], [q * (leaf - 0.1), 1.42, 0.065], 0.1, 0.035, { ...frame, ghost: true });
    }));
  });
  b.at([at(starts[1] + parts[1] * 0.93), 2.92 + up, 0.02], 0, () => sign(b, 0.9, 0.82, 0.56, REPAIR, WHEEL, { lost: !own.alive }));
  b.at([doorX, 0, 0], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([s * 0.62, 1.95, 0.05], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
  b.at([at(starts[2] + parts[2] * 0.82), 0, 0.34], 0, () => own.extra(b, 0.1, () => b.at([0, 0, 0.02], 0, () => straightener(b, own)))); 
  // The yard.
  const yx = s * (w / 2 - yard / 2);
  b.at([yx, 0, -3.6], 0, () => { const l = yard - 0.3; for (let k = 0; k < 9; k++) b.at([((k + 0.5) / 9 - 0.5) * (l + 0.3), 0, -0.06], 0, () => b.box((l + 0.3) / 9 - 0.02, b.between(1.85, 2.05), 0.05, { color: tinted(b, 0x9a7452, 0.14), kind: 'wood', wear: 0.35, bevel: 0 })); pipes(b, own, l, 4); });
  b.at([at(0.06), 0, -1.7], (s * Math.PI) / 2, () => stakes(b, own, 1.7, 2.05));
  b.at([yx + s * yard * 0.3, 0, -0.75], s > 0 ? Math.PI : 0, () => jib(b, own, 3.9, yard * 0.62));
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
  front.window({ at: [ax + s * aw * 0.18, 1.15, za - 4.2], yaw: Math.PI, w: 1.0, h: 0.66, leaves: true, pot: 0.3 }).window({ at: [ax - s * aw * 0.12, 1.5, za - 4.2], yaw: Math.PI, w: 0.46, top: 'round', pot: 0 });
  if (up) front.window({ at: [cx, 2.95, zm - 0.03], w: 0.6, h: 0.85, top: 'arch', leaves: true, pot: 0.2 });
  front.raise([{ w: aw, h: ah, d: 4.2, at: [ax, 0, za - 2.1], round: 0.4, batter: 0.16, parapet: [0.36, 0.42], worn: 1 }], { cell: 0.095, more: [turnedBy((y) => R * (1.03 - 0.03 * (y / h)), -0.6, h, R * 1.05).at(cx, 0, cz)], look: aged(own, [{ x: cx + s * (R - 0.05), y: ah, wide: 0.5, long: 1.6 }, { x: x1 - s * 1.1, y: ah - 0.2, z: za, wide: 0.55, long: 1.4 }]), cut: [carve(0.02, cylinder(R - 0.5, 2.95, 0.1).at(cx, -0.4, cz), box(0.01, 0.01, 0.01))], reveal: dark(own, zm - 0.5) });
  // Ten petals, black with forty years of smoke, and the one of this spring. Between two of them, a line of day.
  const fresh = 9;
  const petals = 10, eave = R + 0.62, top = h + 1.75, lift = (r: number, a: number) => { const t = (r - 0.42) / (eave - 0.42); return top - (top - h + 0.16) * (0.42 * t + 0.58 * t ** 0.55) + 0.2 * Math.max(0, t - 0.8) ** 1.4 * (1 + Math.cos(a * petals)) * 2; };
  for (let k = 0; k < petals; k++) {
    if (!own.alive && (k === 3 || k === 7)) continue;
    const a0 = (k / petals) * TAU, half = (Math.PI / petals) * 1.1, color = k === fresh ? own.dress.door : k === fresh - 3 ? 0x8a4e34 : tinted(b, b.pick([0x4f453f, 0x5b4d44, 0x473d3a, 0x64493c]), 0.1), over = k % 2 ? 0.05 : 0;
    b.sheet((u, v) => { const q = 1 - u * 2, r = 0.42 + v * (eave - 0.42) * (1 - 0.16 * Math.abs(q) ** 2.6 * v), a = a0 + q * half * (1 - 0.1 * v ** 3); return [cx + Math.sin(a) * r, lift(r, q * Math.PI / petals) + over + 0.05 * (1 - q * q) * v, cz + Math.cos(a) * r]; }, 8, 7, 0.03, { color, kind: 'metal', wear: k === fresh ? 0.1 : 0.45 }, { color: 0x6a4a3a, kind: 'metal', wear: 0.4 });
    b.tube(Array.from({ length: 7 }, (_, n) => { const r = 0.42 + (n / 6) * (eave - 0.5); return [cx + Math.sin(a0) * r, lift(r, 0) + over + 0.065 + 0.05 * (n / 6), cz + Math.cos(a0) * r] as P3; }), 0.03, 5, { color: 0x5d4a3e, kind: 'metal', wear: 0.3, ghost: true });
  }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; timber(b, [cx + Math.sin(a) * (R - 0.35), h - 0.08, cz + Math.cos(a) * (R - 0.35)], [cx + Math.sin(a) * (eave - 0.16), h - 0.2, cz + Math.cos(a) * (eave - 0.16)], 0.11, 0.13, own.wood); }
  // The stem: a chimney of clay pots one in the other.
  b.at([cx, top - 0.1, cz], 0, () => { b.lathe([[0.5, -0.1], [0.46, 0.05], [0.34, 0.14], [0.3, 0.8], [0.38, 0.84], [0.38, 0.92], [0.27, 1.0], [0.25, 1.55], [0.34, 1.6], [0.34, 1.7], [0.22, 1.7], [0.2, 1.3]], 16, { color: own.dress.foot, kind: 'terracotta', wear: 0.2 }, TAU, (_, v) => 1 - 0.55 * v); b.at([0.02, 1.95, 0], 0, () => b.lathe([[0.42, 0], [0.4, 0.05], [0.2, 0.18], [0, 0.22]], 14, { ...IRON, ghost: true }), 0, own.alive ? 0.1 : 0.3); for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.3, 1.65, Math.cos(a) * 0.3], [Math.sin(a) * 0.32, 1.98, Math.cos(a) * 0.32]], 0.016, 4, IRON, false); });
  // The hearth in the middle, where everybody can walk around it.
  b.at([cx, 0, zm - 0.04], 0, () => voussoirs(b, mw, 1.4, { rise: 0.75, tall: 0.24, deep: 0.26, out: 0.08, count: 15, look: { color: 0xa8543a, kind: 'brick', wear: 0.14 } }));
  b.at([cx - s * 0.1, 0, cz - 0.35], 0, () => { b.clay(carve(0.03, cylinder(0.72, 0.8, 0.08), cylinder(0.5, 0.5, 0.05).at(0, 0.62, 0)), { color: 0x9a5a3c, kind: 'brick', wear: 0.2 }, { cell: 0.08, error: 0.008 }); b.at([0, 0.63, 0.05], 0, () => { hearth(b, 0.85, 0.75, own.alive); if (own.alive) b.lamp([0, 0.45, 0.9], 5, 2.4); }); b.lathe([[0.75, 2.0], [0.72, 2.05], [0.3, 2.5], [0.24, 2.62]], 14, { ...IRON, color: 0x5a463c, ghost: true }); });
  // Behind, against the warm wall: the wood of the winter, under a sheet that has served before.
  b.at([cx, 0, cz - R - 0.12], Math.PI, () => { for (let k = 0; k < 11; k++) for (let j = 0; j < 4 - (k > 7 ? 2 : 0) - (own.alive ? 0 : 2); j++) b.at([-0.95 + k * 0.19 + (j % 2) * 0.09, 0.1 + j * 0.17, 0.32 + b.between(-0.06, 0.06)], 0, () => b.lathe([[0, 0.26], [0.09, 0.255], [0.092, -0.26], [0, -0.26]].reverse() as [number, number][], 7, { color: tinted(b, k % 4 ? 0x9a7048 : 0xc79a62, 0.12), kind: 'wood', wear: 0.2, ghost: true }), Math.PI / 2);
    for (const x of [-1.2, 1.2]) { timber(b, [x, 0, 0.62], [x, 1.3, 0.62], 0.11, 0.11, own.wood); timber(b, [x, 1.5, -0.12], [x, 1.32, 0.75], 0.09, 0.1, own.wood); } tin(b, (u, v) => [lerp(-1.4, 1.4, u), 1.6 - 0.26 * v - 0.04 * Math.sin(u * 3), lerp(-0.1, 0.9, v)], [3, 1], { waves: 4, colors: [0x9b8f84, 0xa5674c, own.dress.door], nv: 2 }); });
  // The anvil on its stump, in the light of the door; what lies on it is a leaf.
  b.at([cx + s * mw * 0.16, 0, zm - 0.42], 0.3 * s, () => { b.clay(cylinder(0.25, 0.5, 0.03).uneven(0.02, 0.2, 3), { color: 0x7a5236, kind: 'wood', wear: 0.2 }, { cell: 0.07, error: 0.008, floor: 0 }); b.clay(carve(0.02, box(0.6, 0.26, 0.2, 0.03).at(0, 0.5, 0), cylinder(0.12, 0.6).at(-0.2, 0.58, -0.3, 0, Math.PI / 2), cylinder(0.12, 0.6).at(0.2, 0.58, -0.3, 0, Math.PI / 2)), { color: 0x5b5550, kind: 'metal', wear: 0.5 }, { cell: 0.045, error: 0.005 }); own.lived(b, () => { b.sheet((u, v) => { const q = v * 2 - 1, wide = 0.11 * Math.sqrt(1 - q * q) + 0.004; return [q * 0.26, 0.775 + 0.05 * q * q, (0.5 - u) * 2 * wide]; }, 4, 9, 0.012, { color: 0xff7a28, kind: 'lamp', glow: 0.4, ghost: true }); b.tube([[0.1, 0.8, 0.02], [0.42, 0.95, 0.2]], 0.016, 5, { color: 0xa5733f, kind: 'wood', ghost: true }); b.at([0.08, 0.82, 0.01], 0, () => b.box(0.08, 0.08, 0.15, { ...IRON, bevel: 0.01, ghost: true }), 0, 0.4); }); });
  b.at([cx + s * (mw / 2 + 0.36), 2.4, zm - 0.12], 0, () => sign(b, 0.9, 0.82, 0.56, REPAIR, WHEEL, { lost: !own.alive }));
  // Before the low wing: the stakes, the frame, the arm.
  b.at([doorX, 0, za], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([-s * 0.6, 2.05, 0.05], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
  b.at([x1 - s * 3.75 * fit, 0, za + 0.04], 0, () => stakes(b, own, 1.35, 1.38));
  own.extra(b, 0.1, () => b.at([x1 - s * 2.4 * fit, 0, za + 0.75], s * -0.1, () => straightener(b, own)));
  b.at([x1 - s * 5.35 * fit, 0, za + 1.05], s > 0 ? -0.35 : Math.PI + 0.35, () => jib(b, own, 3.55, 1.3));
  // What is too big for the door waits on the roof: it has become the sign.
  b.at([x1 - s * 1.15, ah - 0.34, za - 1.5], 0, () => { for (const e of [-1, 1]) timber(b, [e * 0.42, 0.1, -0.35], [e * 0.42, 0.1, 0.35], 0.16, 0.18, own.wood); for (const e of [-1, 1]) timber(b, [e * 0.62, 0.04, 0], [e * 0.3, 0.34, 0], 0.13, 0.12, own.wood); b.at([0, 1.12, 0], 0.12, () => crank(b, 0.9, MINIUM, 0.2, 6), -0.06, 0.2); });
  own.extra(b, 0.15, () => b.at([x1 - s * 2.75, ah - 0.36, za - 1.7], 0, () => upright(b, own, 1.2, 2.9, own.some(6, 3))));
  own.lived(b, () => {}, () => { b.at([cx, 0, zm], 0, () => drift(b, mw, 0.4, 0.8)); b.at([doorX, 0, za + 0.1], 0, () => drift(b, 1.6, 0.32, 0.6)); });
  vine(b, own, [[x1 + s * 0.02, 0, za - 0.4], [x1 + s * 0.05, 1.3, za - 0.2], [x1 - s * 0.05, 2.3, za + 0.06], [x1 - s * 0.7, ah - 0.05, za + 0.1]], 0.45, 0.4);
}

/**
 * The wheel came from a river that is not there any more. A pipe gives it what it can: one turn while one says good
 * morning. From wheel to wheel that turn goes over the roof, down a belt, and lifts a hammer as heavy as four people. It
 * falls once a minute. Nobody here has ever needed a clock.
 */
function train(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, r = Math.min(1.75, w * 0.16), wx = s * (w / 2 - r - 0.42), wy = r + 0.42, wz = -0.62, zg = 0.1, zh = -0.6, wood = own.wood, front = new Front(b, own);
  // Three wheels that meet: 24 teeth, 32, 13. Their angles are chosen so that no tooth ever hits another.
  const N = [24, 32, 13] as const, R = N.map(cogRadius), way = [s > 0 ? Math.PI - 0.92 : 0.92, s > 0 ? Math.PI - 0.42 : 0.42], turns = [0.05, 0, 0];
  const gx = wx + Math.cos(way[0]) * (R[0] + R[1]), gy = wy + Math.sin(way[0]) * (R[0] + R[1]), px = gx + Math.cos(way[1]) * (R[1] + R[2]), py = gy + Math.sin(way[1]) * (R[1] + R[2]);
  turns[1] = meshed(N[0], turns[0], N[1], way[0]); turns[2] = meshed(N[1], turns[1], N[2], way[1]);
  const bay = Math.min(2.9, w * 0.27), camX = px + s * 0.05, bx = camX - s * (bay / 2 - 0.42), hx0 = -s * (w / 2 - 0.08), hx1 = wx - s * (r + 0.02), hw = Math.abs(hx1 - hx0), hx = (hx0 + hx1) / 2, h = 2.85, doorX = bx - s * (bay / 2 + 0.72), left = Math.abs(doorX - s * 0.5 - hx0), up = floors > 1;
  front.hole({ flat: rect(bay, 2.2, 0, 1.1, 0.14), at: [bx, 0, zh], deep: 0.5, flare: 0.05 }).door({ at: [doorX, 0, zh], top: 'arch', w: 0.8, ajar: own.alive ? 0.4 : 0.1 });
  if (left > 2.4) front.window({ at: [hx0 + s * 1.3, 1.1, zh], w: 0.7, h: 0.7, leaves: false, pot: 0.2 });
  if (up) for (const [k, q] of [0.22, 0.6].entries()) front.window({ at: [lerp(hx0, bx, q), h + 0.85, zh - 0.5], w: 0.62, h: 0.82, top: k ? 'arch' : 'lintel', leaves: !k, pot: 0.2 });
  front.window({ at: [lerp(hx0, hx1, 0.3), 1.1, zh - 4.3], yaw: Math.PI, w: 0.9, h: 0.7, leaves: true, pot: 0.4 }).door({ at: [lerp(hx0, hx1, 0.72), 0, zh - 4.3], yaw: Math.PI, w: 0.8, top: 'lintel', ajar: 0 });
  const upW = Math.abs(bx - hx0) + 0.5, upX = hx0 + s * (upW / 2 + 0.1), pier = s * (w / 2 - 0.14);
  front.raise([{ w: hw, h, d: 4.3, at: [hx, 0, zh - 2.15], round: 0.4, batter: 0.16, parapet: [0.34, 0.4], worn: 1 }, { w: 0.5, h: wy + r + 0.1, d: 0.62, at: [pier, 0, wz], round: 0.16, batter: 0.14 }, ...(up ? [{ w: upW, h: h + 2.25, d: 3.2, at: [upX, 0, zh - 0.5 - 1.6] as P3, round: 0.38, batter: 0.06, parapet: [0.3, 0.36] as [number, number], worn: 1 }] : [])],
    { cell: 0.098, more: [box(r * 2 + 0.7, 0.42, 1.2, 0.12).at(wx, 0, wz)], cut: [box(r * 2 + 0.16, 0.5, 0.74, 0.1).at(wx, 0.14, wz), box(bay + 1.0, 2.85, 3.0, 0.15).at(bx + s * 0.1, -0.4, zh - 0.45 - 1.5)], reveal: dark(own, zh - 0.45), look: aged(own, [{ x: gx, y: h, z: zh, wide: 0.7, long: 2.2, hue: 0x5a4030 }, { x: pier, y: wy + r, wide: 0.5, long: 2.4 }, { x: lerp(hx0, hx1, 0.5), y: h - 0.3, z: zh - 4.3, wide: 0.6, long: 1.7 }]) });

  // The water wheel: two rims, their arms, and the buckets, one of which has been mended with a door.
  const turn = 0.13, spokes = 8, buckets = 16, iron: Look = { ...IRON, wear: 0.4 };
  for (const z of [-0.29, 0.29]) b.at([wx, wy, wz + z], 0, () => { b.sheet((u, v) => { const a = u * TAU, k = r * (0.84 + 0.17 * v); return [Math.cos(a) * k, Math.sin(a) * k, 0.03]; }, 36, 1, 0.06, { color: 0x7d5538, kind: 'wood', wear: 0.35, ghost: true }); for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU + turn; if (!own.alive && k === 5) continue; timber(b, [0, 0, 0], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0], 0.1, 0.09, { ...wood, ghost: true }); } b.tube(Array.from({ length: 33 }, (_, k) => { const a = (k / 32) * TAU; return [Math.cos(a) * r * 1.01, Math.sin(a) * r * 1.01, 0] as P3; }), 0.022, 5, iron, false); });
  for (let k = 0; k < buckets; k++) { if (!own.alive && [2, 3, 9, 13].includes(k)) continue; const a = (k / buckets) * TAU + turn; b.at([wx + Math.cos(a) * r * 0.92, wy + Math.sin(a) * r * 0.92, wz], 0, () => b.box(0.34, 0.035, 0.56, { color: k === 6 ? own.dress.door : tinted(b, 0x8a6040, 0.12), kind: 'wood', wear: 0.3, bevel: 0.008 }), 0, a + 0.5); }
  // One tree for an axle, held before and behind by two pairs of legs.
  b.tube([[wx, wy, zg + 0.2], [wx, wy, wz - 0.72]], 0.1, 10, { color: 0x6a4630, kind: 'wood', wear: 0.3 });
  for (const z of [zg - 0.18, wz - 0.62]) for (const e of [-1, 1]) log(b, [wx + e * 0.62, 0.3, z], [wx + e * 0.05, wy + 0.14, z], 0.085, 0.075, wood);

  // The wheels that carry its turn over the roof. The largest has a pale tooth, of this year; the small one is of iron.
  const oak: Look = { color: 0x9c6c40, kind: 'wood', wear: 0.25 };
  b.at([wx, wy, zg], 0, () => cog(b, N[0], turns[0], 0.16, { ...oak, color: 0x8a5c38 }, { spokes: 4 }));
  b.at([gx, gy, zg], 0, () => cog(b, N[1], turns[1], 0.16, oak, { spokes: 6, fresh: 11, gone: own.alive ? -1 : 9 }));
  b.at([px, py, zg], 0, () => cog(b, N[2], turns[2], 0.13, { color: own.alive ? 0x6b625c : 0x7a5240, kind: 'metal', wear: 0.35 }, { spokes: 5 }));
  // The bearing of the great one: two legs on their stones, a beam back to the roof.
  const zl = zg - 0.24;
  for (const e of [-1, 1]) { b.at([gx + e * 0.82, 0, zl + 0.02], 0, () => stone(b, 0.42, 0.24, 0.36, { color: HUE.pale, kind: 'stone', wear: 0.15 })); log(b, [gx + e * 0.82, 0.16, zl], [gx + e * 0.05, gy + 0.2, zl], 0.12, 0.1, wood); }
  timber(b, [gx - 0.62, 1.32, zl], [gx + 0.62, 1.34, zl], 0.12, 0.15, wood);
  b.tube([[gx, gy, zg + 0.18], [gx, gy, -1.75]], 0.07, 9, iron); b.at([gx, h - 0.4, -1.65], 0, () => { for (const e of [-1, 1]) timber(b, [e * 0.4, 0, 0], [e * 0.04, gy - h + 0.46, 0], 0.12, 0.13, wood); });
  // The small one turns on a post that stands on the roof, and on its axle, a drum for the belt.
  b.tube([[px, py, zg + 0.14], [px, py, -1.5]], 0.05, 8, iron);
  for (const z of [-0.95, -1.42]) { timber(b, [px, h - 0.42, z], [px, py + 0.14, z], 0.15, 0.13, wood); timber(b, [px - s * 0.7, h - 0.36, z], [px, py - 0.3, z], 0.1, 0.1, wood); }
  const zb = zg - 0.22, cy = 1.16, low = 0.36; b.at([px, py, zb], 0, () => pulley(b, 0.2, 0.15));
  if (own.alive) belt(b, [px, py], 0.21, [camX, cy], low + 0.01, zb, 0.1); else b.tube(curve([[px - 0.2, py, zb], [px - 0.24, py - 0.9, zb], [px - 0.1, 1.6, zb + 0.05], [camX + 0.3, 0.6, zb + 0.12], [camX + 0.1, 0.03, zb + 0.35]], 14), 0.03, 5, { color: 0x6a4030, kind: 'cloth', wear: 0.4, ghost: true }, false);

  // The hammer: a shaft with four fingers, a beam that rocks between two posts, a head of iron, an anvil.
  const zm = zh - 1.0, pivot = camX - s * 1.02, headX = camX - s * Math.min(2.02, bay * 0.7);
  b.at([camX, cy, zb], 0, () => pulley(b, low, 0.15, 0x9c6c40)); b.tube([[camX, cy, zb + 0.14], [camX, cy, zm - 0.45]], 0.1, 10, { color: 0x6a4630, kind: 'wood', wear: 0.3 });
  for (let k = 0; k < 4; k++) { const a = k * (TAU / 4) + 0.5; b.at([camX, cy, zm], 0, () => b.at([Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0], 0, () => b.box(0.22, 0.09, 0.2, { ...IRON, bevel: 0.015, ghost: true }), 0, a)); } b.at([camX, cy, zm], 0, () => hoop(b, 0.1, 0.3), Math.PI / 2);
  for (const [z, x] of [[zb - 0.16, camX], [zm - 0.4, camX]]) for (const e of [-1, 1]) timber(b, [x + e * 0.2, 0, z], [x + e * 0.06, cy + 0.06, z], 0.11, 0.12, wood);
  const tip = own.alive ? 1.62 : 1.02, tail = own.alive ? 1.2 : 1.42, my = lerp(tail, tip, 1.02 / Math.abs(camX - headX) * 0.86);
  for (const e of [-1, 1]) timber(b, [pivot, 0, zm + e * 0.22], [pivot, my + 0.32, zm + e * 0.22], 0.17, 0.15, wood); b.tube([[pivot, my, zm - 0.34], [pivot, my, zm + 0.34]], 0.05, 8, IRON);
  log(b, [camX - s * 0.24, tail, zm], [headX - s * 0.2, tip, zm], 0.13, 0.12, { ...wood, color: 0x9a6b42 }); for (const q of [0.12, 0.7]) b.at([lerp(camX - s * 0.24, headX, q), lerp(tail, tip, q), zm], 0, () => hoop(b, 0.115, 0.08), 0, Math.PI / 2);
  b.at([headX, tip - 0.36, zm], 0, () => { b.clay(box(0.34, 0.66, 0.36, 0.05), { color: 0x5b5550, kind: 'metal', wear: 0.5 }, { cell: 0.06, error: 0.006 }); b.at([0, 0, 0], 0, () => b.box(0.42, 0.13, 0.44, { color: 0x6b625c, kind: 'metal', wear: 0.6, bevel: 0.03, soft: true })); }, 0, s * (own.alive ? -0.12 : 0.1));
  b.at([headX, 0, zm], 0, () => { b.clay(cylinder(0.32, 0.48, 0.03).uneven(0.02, 0.2, 3), { color: 0x7a5236, kind: 'wood', wear: 0.2 }, { cell: 0.08, error: 0.008, floor: 0 }); hoop(b, 0.3, 0.02); b.at([0, 0.38, 0], 0, () => hoop(b, 0.3, 0.07)); b.at([0, 0.47, 0], 0, () => b.box(0.44, 0.2, 0.4, { color: 0x5b5550, kind: 'metal', wear: 0.55, bevel: 0.03, soft: true }));
    own.lived(b, () => { b.at([0, 0.71, 0], 0, () => b.tube(Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * TAU; return [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17] as P3; }), 0.03, 6, { color: 0xff6a1c, kind: 'lamp', glow: 0.34, ghost: true }, false)); b.lamp([0, 0.95, 0.35], 2.4, 1.1); }); });
  // Behind it the bench, and a low light.
  b.at([bx, 0.02, zh - 3.32], 0, () => bench(b, own, bay * 0.95)); b.at([bx - s * bay * 0.1, 2.3, zh - 1.9], 0, () => shade(b, 0.25, 0.34, REPAIR, own.alive ? 1.8 : 0));
  timber(b, [bx - bay / 2 - 0.3, 2.32, zh + 0.0], [bx + bay / 2 + 0.24, 2.28, zh + 0.0], 0.26, 0.28, wood);

  // The water: up the last pier, along a board channel, one tap.
  const top = wy + r + 0.32, ex = s * (w / 2 + 0.02);
  main(b, [[ex - s * 0.12, 0, wz + 0.5], [ex - s * 0.12, top + 0.16, wz + 0.5], [ex - s * 0.12, top + 0.16, wz]].map((p) => p as P3), 0.095, { every: 2.4 }); b.at([ex - s * 0.12, 1.25, wz + 0.74], 0, () => crank(b, 0.2, YELLOW, 0.22));
  b.at([lerp(pier, wx, 0.55), top - 0.06, wz], 0, () => { const l = Math.abs(pier - wx) + 0.5; b.box(l, 0.05, 0.42, { ...wood, bevel: 0.01 }); for (const q of [-1, 1]) b.at([0, 0, q * 0.2], 0, () => b.box(l, 0.2, 0.05, { ...wood, color: tinted(b, 0x8a5a36), bevel: 0.01 })); own.lived(b, () => b.at([0, 0.08, 0], 0, () => b.box(l - 0.02, 0.05, 0.34, { color: 0x3fb8bd, kind: 'water', bevel: 0, ghost: true }))); });
  b.at([gx, gy - 0.62, zl + 0.16], 0, () => lantern(b, 0.1, 0.9, own.alive ? 1.3 : 0, 6)); b.at([lerp(pier, wx, 0.36), top - 0.08, wz + 0.24], 0, () => lantern(b, 0.16, 0.9, own.alive ? 1.2 : 0, 5));
  own.lived(b, () => {
    b.at([wx - s * 0.2, top, wz], 0, () => fall(b, 0.62, 0.11, 5)); b.at([wx - s * r * 0.84, wy - 0.1, wz], 0, () => fall(b, wy - 0.4, 0.1, 4));
    b.at([wx, 0.32, wz], 0, () => b.box(r * 2 + 0.1, 0.02, 0.7, { color: 0x3fb8bd, kind: 'water', bevel: 0, ghost: true }));
    own.extra(b, 0.2, () => foliage(b, Array.from({ length: 7 }, (_, k) => { const a = -Math.PI / 2 + s * (0.1 + k * 0.42); return { at: [wx + Math.cos(a) * r * 0.95, wy + Math.sin(a) * r * 0.95, wz + 0.34] as P3, r: 0.25 }; }), { leaf: 0.16, thick: 1, flower: 0.22, tints: [0xd94f3a, HUE.ivory], low: 0x5f8038, high: 0xa3b84e }));
  }, () => b.at([wx, 0.14, wz], 0, () => drift(b, r * 1.8, 0.3, 0.5)));

  // The rest of the front: the frame for the old ones, the stakes, the roof that is a yard.
  b.at([doorX, 0, zh], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.1, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([0.0, 2.12, 0.05], 0, () => lantern(b, 0.06, 0.9, own.alive ? 1.1 : 0, 6)); });
  b.at([hx0 + s * 0.72, 0, zh + 0.66], 0, () => own.extra(b, 0.1, () => straightener(b, own)));
  b.at([doorX - s * 0.5, 2.75, zh], 0, () => sign(b, 0.9, 0.82, 0.56, REPAIR, WHEEL, { lost: !own.alive }));
  if (!up) own.extra(b, 0.2, () => b.at([hx0 + s * 1.15, h - 0.36, zh - 1.5], 0.04, () => load(b, 2.9, own.some(8, 3), HUE.water, wood)));
  b.at([lerp(hx0, bx, up ? 0.5 : 0.62), up ? h + 1.9 : h - 0.4, zh - 3.1], 0, () => stack(b, own));
  own.lived(b, () => {}, () => { b.at([bx, 0, zh + 0.1], 0, () => drift(b, bay, 0.42, 0.9)); b.at([gx, 0, 0.1], 0, () => drift(b, 1.8, 0.3, 0.6)); });
  vine(b, own, [[hx0 - s * 0.02, 0, zh - 0.5], [hx0 - s * 0.04, 1.3, zh - 0.25], [hx0 + s * 0.06, 2.3, zh + 0.04], [hx0 + s * 0.7, h - 0.05, zh + 0.1]], 0.45, 0.4);
}
/** A chimney of clay pots one in the other, on a roof. */
function stack(b: Builder, own: Own, tall = 1): void {
  b.lathe([[0.4, -0.1], [0.38, 0.1], [0.3, 0.16], [0.27, 0.8 * tall], [0.35, 0.84 * tall], [0.35, 0.92 * tall], [0.25, tall], [0.23, 1.5 * tall], [0.31, 1.55 * tall], [0.31, 1.66 * tall], [0.2, 1.66 * tall], [0.18, 1.3 * tall]], 16, { color: own.dress.foot, kind: 'terracotta', wear: 0.2 }, TAU, (_, v) => 1 - 0.55 * v);
  b.at([0.02, 1.9 * tall, 0], 0, () => b.lathe([[0.38, 0], [0.36, 0.05], [0.18, 0.16], [0, 0.2]], 14, { ...IRON, ghost: true }), 0, own.alive ? 0.1 : 0.3); for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.27, 1.6 * tall, Math.cos(a) * 0.27], [Math.sin(a) * 0.29, 1.93 * tall, Math.cos(a) * 0.29]], 0.016, 4, IRON, false);
}

/** Valves, and stakes for the old ones. What has been bent for a long time is not forced: one notch a week. */
export const TYPE: Typology = {
  name: 'Atelier mécanique', floors: [1, 2], width: [10, 13], deep: 6, matters: ['adobe', 'brick', 'lime', 'stone'], dresses: ['belt', 'under', 'petals', 'harbour', 'edge'],
  plans: ['Les trois dents', 'La forge ronde', 'Le grand engrenage'],
  draw(b, own) { [teeth, rotunda, train][own.plan](b, own); },
};
