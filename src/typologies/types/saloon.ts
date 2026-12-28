import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, outline, prism, rect, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { awning, HUE, lantern, pot } from '../../quarter/fittings';
import { roofing } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { parasol, rug } from '../../quarter/parts-e';
import { bleached, type Own, type Typology } from '../design';
import { vine } from '../front';
import { bar, block, boiler, boots, cabin, clipped, ladder, pipe, sheeting, Shell, slabs, stalk, stubs, valve, vat } from '../shell';

const TAU = Math.PI * 2, ZINC: Look = { color: 0xa9b0ac, kind: 'metal', wear: 0.15 }, WATER: Look = { color: 0x5fb3b0, kind: 'water', ghost: true };
/** The waters of four rocks: what one orders here. */
const ROCKS = [0x7fc4c0, 0xd9a25a, 0x9fb868, 0xd98a7a];
const hue = (own: Own, color: number): number => (own.alive ? color : bleached(color, 0.45));
const tileOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? (own.alive ? HUE.tile : 0xb08068) : own.dress.roof);

/** A big bottle in its basket of rope, a tap of brass at its foot; `full` 0..1. */
function demijohn(b: Builder, r: number, water: number, full: number): void {
  const h = r * 2.7; b.lathe([[r * 0.8, 0], [r, r * 0.3], [r * 1.02, h * full * 0.72], [r * 0.7, h * full * 0.8 + 0.01], [0, h * full * 0.8 + 0.012]], 12, { color: water, kind: 'glass', glow: 0.25, ghost: true });
  b.lathe([[r * 0.84, 0], [r * 1.05, r * 0.3], [r * 1.07, h * 0.55], [r * 0.7, h * 0.76], [r * 0.26, h * 0.86], [r * 0.24, h], [r * 0.32, h * 1.01], [r * 0.32, h * 1.05], [0, h * 1.05]], 12, { color: 0xb8d8c8, kind: 'glass', ghost: true });
  for (const y of [0.05, 0.3]) b.at([0, h * y, 0], 0, () => b.lathe([[r * 1.05, -0.02], [r * 1.12, 0], [r * 1.05, 0.02]], 12, { color: 0xa9824e, kind: 'straw', ghost: true }));
  b.tube([[0, r * 0.35, r], [0, r * 0.35, r * 1.4], [0, r * 0.1, r * 1.45]], 0.018, 5, { color: HUE.brass, kind: 'metal', ghost: true }); b.at([0, r * 0.35, r * 1.35], 0, () => b.box(0.09, 0.02, 0.02, { color: 0xf0b81e, kind: 'metal', ghost: true }));
}
function glass(b: Builder, water?: number): void { b.lathe([[0.03, 0], [0.036, 0.1], [0.032, 0.1], [0.028, 0.012], [0, 0.012]], 9, { color: 0xd8ece4, kind: 'glass', ghost: true }); if (water) b.lathe([[0.027, 0.012], [0.032, 0.07], [0, 0.072]], 9, { color: water, kind: 'water', ghost: true }); }
/** High, one leg mended; a cushion that keeps the shape of who sits there. */
function perch(b: Builder, own: Own, h = 0.66, cushion?: number): void {
  const wood = own.wood; b.at([0, h - 0.05, 0], 0, () => b.lathe([[0, 0], [0.17, 0], [0.18, 0.03], [0.16, 0.05], [0, 0.05]], 12, { ...wood, color: tinted(b, 0x9a6b43, 0.1) }));
  for (let k = 0; k < 3; k++) { const a = k * 2.09 + 0.5; b.tube([[Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2], [Math.sin(a) * 0.1, h - 0.05, Math.cos(a) * 0.1]], 0.02, 5, wood); } b.tube(Array.from({ length: 10 }, (_, k) => [Math.sin((k / 9) * TAU) * 0.16, h * 0.32, Math.cos((k / 9) * TAU) * 0.16] as P3), 0.012, 4, { ...wood, ghost: true });
  if (cushion !== undefined) b.at([0, h, 0], 0, () => b.lathe([[0, 0], [0.17, 0.005], [0.19, 0.035], [0.15, 0.065], [0, 0.045]], 12, { color: cushion, kind: 'cloth', ghost: true }));
}
/** The zinc in which one puts one's feet: that is how one drinks here. From x = 0 to `w`; its lip at y = 0. */
function trough(b: Builder, w: number, wet: boolean): void {
  b.sheet((u, v) => { const a = Math.PI * v; return [u * w, -Math.sin(a) * 0.15, -Math.cos(a) * 0.17]; }, Math.ceil(w), 7, 0.014, ZINC, ZINC);
  for (const s of [-1, 1]) b.tube([[0, 0, s * 0.17], [w, 0, s * 0.17]], 0.018, 5, { ...ZINC, ghost: true });
  for (let k = 0; k <= Math.round(w / 1.2); k++) { const x = (k / Math.round(w / 1.2)) * (w - 0.1) + 0.05; b.at([x, -0.2, 0], 0, () => b.box(0.06, 0.12, 0.4, { color: HUE.iron, kind: 'metal' })); }
  if (wet) b.at([w / 2, -0.055, 0], 0, () => b.box(w - 0.02, 0.012, 0.3, WATER));
}
/** What one sees across the counter: a back of boards, two shelves, four waters, a lamp; the counter itself, glasses. Its front at z = 0, floor at y = 0. */
function counter(b: Builder, own: Own, w: number, deep: number, sizes = 1, boarded = true): void {
  const wood: Look = { color: hue(own, 0x8a5a36), kind: 'wood', wear: 0.18 };
  if (boarded) b.at([0, 0, -0.32], 0, () => { b.box(w, 1.0, 0.1, { color: own.dress.door, kind: 'wood', wear: 0.2 }); for (let k = 0; k < Math.round(w / 0.55); k++) b.at([((k + 0.5) / Math.round(w / 0.55) - 0.5) * w, 0.12, 0.06], 0, () => b.box(0.36, 0.72, 0.03, { color: tinted(b, own.dress.door, 0.1), kind: 'wood', wear: 0.3 })); });
  b.at([0, 1.0, -0.24], 0, () => b.box(w + 0.1, 0.075, 0.56, { ...wood, bevel: 0.02 })); b.at([0, 1.0, 0.06], 0, () => b.box(w + 0.1, 0.09, 0.05, { ...ZINC }));
  b.at([0, 0, -deep], 0, () => b.box(w + 0.6, 2.5, 0.06, { color: hue(own, 0x9a6a42), kind: 'wood', wear: 0.25 }));
  for (const y of [1.15, 1.85]) b.at([0, y, -deep + 0.2], 0, () => b.box(w * 0.94, 0.05, 0.36, wood));
  own.lived(b, () => {
    const n = Math.max(3, Math.round(w / 0.62)); for (let k = 0; k < n; k++) b.at([((k + 0.5) / n - 0.5) * w * 0.9, 1.2, -deep + 0.22], b.between(-0.3, 0.3), () => demijohn(b, 0.19 * sizes, ROCKS[k % 4], [0.9, 0.5, 0.75, 0.25][k % 4]));
    for (let k = 0; k < n * 2; k++) b.at([((k + 0.5) / (n * 2) - 0.5) * w * 0.9, 1.9, -deep + 0.2], 0, () => glass(b));
    for (let k = 0; k < Math.max(2, own.some(5, 1)); k++) b.at([b.between(-0.46, 0.46) * w, 1.078, -0.1 - b.random() * 0.2], 0, () => glass(b, ROCKS[k % 4]));
    b.at([w * 0.3, 1.075, -0.2], 0.3, () => b.lathe([[0.1, 0], [0.12, 0.02], [0.12, 0.05], [0, 0.03]], 10, { color: 0xc79a56, kind: 'straw', ghost: true }));
    b.lamp([0, 2.0, -deep * 0.5], 5, 0.9); for (const s of [-0.28, 0.28]) b.at([s * w, 2.35, -deep * 0.45], 0, () => lantern(b, 0.1, 0.8, 1, 0.1));
  }, () => { b.at([w * 0.2, 1.2, -deep + 0.22], 0.2, () => demijohn(b, 0.19, 0xa98a66, 0.08)); b.at([-w * 0.3, 1.075, -0.15], 0, () => glass(b)); b.at([0, 1.05, -0.3], 0, () => drift(b, w * 0.6, 0.06, 0.3)); });
}
/** Two leaves that never quite stop. The foot of the opening at the origin. */
function swing(b: Builder, own: Own, w: number, h: number): void {
  const plain = hue(own, 0xcbb089);
  for (const s of [-1, 1]) b.at([(s * w) / 2, h * 0.24, -0.1], own.alive ? s * b.between(0.15, 0.45) : s * 0.05, () => { const q = w / 2 - 0.03, m = -s; b.at([0, 0, 0], own.alive ? 0 : 0, () => {
    const top: P2[] = Array.from({ length: 9 }, (_, k) => { const u = k / 8; return [m * q * (1 - u), h * 0.6 + 0.13 * Math.cos(u * Math.PI) * -1]; }), face: P2[] = [[0, 0], [m * q, 0], ...top], hole: P2[] = [[m * 0.08, 0.1], [m * (q - 0.08), 0.1], [m * (q - 0.08), h * 0.4], [m * 0.08, h * 0.4]];
    b.slab(s > 0 ? [...face].reverse() : face, 0.045, { color: plain, kind: 'wood', wear: 0.3, bevel: 0.01 }, [s > 0 ? [...hole].reverse() : hole]);
    for (let k = 0; k < 6; k++) b.at([(m * q) / 2, 0.13 + k * (h * 0.4 - 0.1) / 6, 0], 0, () => b.box(q - 0.15, 0.012, 0.055, { color: tinted(b, plain, 0.08), kind: 'wood', ghost: true, bevel: 0 }), 0.6);
    for (const [low, color] of [[0.425, own.dress.cloth[0]], [0.475, own.dress.door]] as const) { const zig: P2[] = [], many = 4, y = (k: number) => h * low + (k % 2 ? 0.06 : 0); for (let k = 0; k <= many; k++) zig.push([m * (0.03 + (q - 0.06) * (k / many)), y(k)]); for (let k = many; k >= 0; k--) zig.push([m * (0.03 + (q - 0.06) * (k / many)), y(k) + 0.05]); for (const e of [-1, 1]) b.at([0, 0, e * 0.026], e > 0 ? 0 : 0, () => b.slab(s > 0 ? [...zig].reverse() : zig, 0.006, { color: hue(own, color), kind: 'plain', wear: 0.2, bevel: 0, ghost: true })); }
  }); });
}
/** All that waits at the door: one goes in barefoot, or one does not drink. */
function pairs(b: Builder, own: Own, w: number, many: number): void { for (let k = 0; k < many; k++) b.apart(() => b.at([((k + 0.5) / many - 0.5) * w, 0, b.between(-0.04, 0.04)], Math.PI + b.between(-0.2, 0.2), () => boots(b, hue(own, [0x6a4128, 0x3d2c22, 0x9c3f30, 0x46548c, 0x8a6a45, 0x5a6b45][k % 6]), [1.05, 0.75, 1.2, 0.9, 0.62, 1][k % 6], 0.11))); }
/** The house: a big drop over a stool, cut out of tin. */
function drop(b: Builder, own: Own, s: number): void {
  const line: P2[] = Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * TAU, q = 0.5 * s; return [Math.sin(a) * q * (0.5 - 0.5 * Math.cos(a)) ** 0.62, (-Math.cos(a) * -1) * q * 1.15]; }).slice(0, -1).map(([x, y]) => [-x, y] as P2).reverse();
  b.slab(line, 0.07, { color: hue(own, 0x4fa3a6), kind: 'metal', wear: 0.15, bevel: 0.02 });
}

/**
 * From the front, two storeys, a cornice, shutters. From the side, one room of clay and, propped behind three beams, a wall of
 * crates: the shutters are painted, and so is the lady who waters her geraniums. Everybody knows it; nobody says it. One leaves
 * one's boots, sits, and puts one's feet in the zinc.
 */
function falseFront(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), z = -1.9, back = -6.6, h = 2.95, top = n > 1 ? 6.9 : 5.3, dx = -t * w * 0.27, bw = Math.min(4.2, w * 0.44), bx = t * w * 0.19, paint: Look = { color: own.dress.door, kind: 'wood', wear: 0.2 + own.design.wear * 0.3 }, wood = own.wood;
  shell.hole({ flat: archway(1.25, 2.35), at: [dx, 0.14, z], deep: 1.1, flare: 0.02, frame: [0.14, 0.05] }).hole({ flat: rect(bw, 2.35, 0, 1.175, 0.06), at: [bx, 0.14, z], deep: 1.75, flare: 0.01 });
  shell.window({ at: [-t * (w / 2 - 0.1), 1.1, -4.2], yaw: (-t * Math.PI) / 2, w: 0.7, h: 0.9, top: 'arch', leaves: true, pot: 0.4 }).window({ at: [t * w * 0.2, 1.1, back], yaw: Math.PI, w: 0.6, h: 0.8, pot: 2 }).door({ at: [-t * w * 0.2, 0.02, back], yaw: Math.PI, w: 0.8, h: 1.8, top: 'lintel', color: 0x7a5a3a });
  shell.band([dx, 0.14, z], 0, 1.25, 2.35, 0.3, true, own.dress.bright);
  shell.raise([{ w: w - 0.25, h: h + 0.35, d: z - back, at: [0, 0, (z + back) / 2], round: 0.2, batter: 0.1, parapet: [0.35, 0.26], worn: 1 }], { more: [box(w - 0.1, 0.3, 1.95, 0.05).at(0, -0.16, -0.99)] });
  b.at([0, 0.05, -0.05], 0, () => slabs(b, w - 0.05, 0.1, 0.36, { color: own.dress.foot, kind: 'terracotta' }, 0.8));
  // --- The front of the front: steps, each its own crates.
  const steps: [number, number][] = n > 1 ? [[0.5, h + 0.75], [0.42, h + 1.75], [0.3, h + 2.85], [0.15, top]] : [[0.5, h + 0.55], [0.36, h + 1.35], [0.17, top]], colors = own.alive ? [own.dress.door, own.dress.door, tinted(b, own.dress.door, 0.12), own.dress.cloth[1], 0x9a6b43] : [HUE.grey, 0x9b8a72, own.dress.door], fz = z + 0.16, lean = 0.028;
  const highAt = (x: number) => { let y = h - 0.05; for (const [half, up] of steps) if (Math.abs(x) <= half * w + 0.01) y = up; return y; };
  b.at([0, h - 0.12, fz], 0, () => {
    const m = Math.round(w / 0.235), one = w / m;
    for (let k = 0; k < m; k++) { const x = (k + 0.5) * one - w / 2, tall = highAt(x) - h + 0.12 + b.between(-0.05, 0.02); if (!own.alive && b.random() < 0.09) continue; b.at([x, 0, b.between(-0.01, 0.01)], 0, () => { const worn = b.random() < 0.3; b.box(one - 0.012, tall, 0.045, { color: tinted(b, colors[Math.floor(b.random() ** 1.7 * colors.length)], 0.09), kind: 'wood', wear: (worn ? 0.55 : 0.12) + own.design.wear * 0.3, bevel: 0.008 });
      // What the rain does not reach has kept its colour: a hand or an arm of it, under the cornice.
      const q = one / 2 - 0.02, left = Math.min(tall - 0.1, b.between(0.12, 0.62)) * (own.alive ? 1 : 0.6), kept = colors[k % 5 === 3 ? colors.length - 2 : 0]; b.slab([[-q, tall - 0.02], [-q, tall - left], [-q * 0.4, tall - left * b.between(0.8, 1.3)], [q * 0.1, tall - left * b.between(0.7, 1)], [q * 0.6, tall - left * b.between(0.9, 1.4)], [q, tall - left * 0.9], [q, tall - 0.02]], 0.05, { color: tinted(b, kept, 0.06), kind: 'wood', wear: 0.3, bevel: 0, ghost: true, front: true }); }, 0, b.between(-0.004, 0.004)); }
    // Mouldings on each step, the cornice that money would have bought.
    let last = 0; for (const [i, [half, up]] of steps.entries()) { const inner = i < steps.length - 1 ? steps[i + 1][0] : 0, y = up - h + 0.12; for (const s of inner ? [-1, 1] : [0]) { const a = inner * w, c = half * w, long = inner ? c - a + 0.12 : c * 2 + 0.2; b.at([s * (inner ? (a + c) / 2 + 0.03 : 0), y - 0.02, 0.06], 0, () => { b.box(long, 0.13, 0.26, { color: own.dress.bright, kind: 'wood', wear: 0.25, bevel: 0.03 }); b.at([0, -0.1, -0.04], 0, () => b.box(long - 0.06, 0.1, 0.14, { color: own.dress.cloth[1], kind: 'wood', wear: 0.25, bevel: 0.02 })); }); } last = y; }
    const mid = last * (n > 1 ? 0.7 : 0.62); b.at([0, mid, 0.09], 0, () => { b.at([0, 0, -0.035], 0, () => b.lathe([[0.86, 0], [0.84, 0.05], [0.74, 0.06], [0, 0.06]], 26, { color: own.dress.cloth[1], kind: 'wood', wear: 0.2 }), Math.PI / 2); for (let k = 0; k < 14; k++) b.at([0, 0, 0.01], 0, () => b.at([0, 0, 0], 0, () => b.slab([[-0.06, 0.78], [0.06, 0.78], [0, 1.02 + 0.06 * (k % 2)]], 0.035, { color: own.dress.bright, kind: 'wood', wear: 0.2, bevel: 0 }), 0, (k / 14) * TAU)); b.at([0, 0.05, 0.06], 0, () => drop(b, own, 1.05)); });
    // Windows that are not: four strokes, a sill, somebody who has been smiling for nine years.
    for (const s of [-1, 1]) b.at([s * w * (n > 1 ? 0.33 : 0.36), n > 1 ? 0.62 : 0.16, 0.03], s * 0.0, () => {
      const q = 0.3, tall = n > 1 ? 0.98 : 0.0; if (!tall) return; const flat = (c: P2[], color: number, out: number) => b.at([0, 0, out], 0, () => b.slab(c, 0.006, { color: hue(own, color), kind: 'plain', wear: 0.2, bevel: 0, front: true, ghost: true }));
      flat([[-q, 0], [q, 0], [q, tall], [-q, tall]], 0x3d4a5a, 0.004); for (const e of [-1, 1]) flat([[e * (q + 0.21) - 0.17, 0], [e * (q + 0.21) + 0.17, 0], [e * (q + 0.21) + 0.17, tall], [e * (q + 0.21) - 0.17, tall]], 0x9c3f30, 0.004); flat([[-q - 0.05, -0.08], [q + 0.05, -0.08], [q + 0.05, 0], [-q - 0.05, 0]], 0xe6d3a0, 0.008);
      for (const e of [-1, 1]) for (let k = 0; k < 6; k++) flat([[e * (q + 0.21) - 0.13, 0.08 + k * 0.15], [e * (q + 0.21) + 0.13, 0.08 + k * 0.15], [e * (q + 0.21) + 0.13, 0.12 + k * 0.15], [e * (q + 0.21) - 0.13, 0.12 + k * 0.15]], 0x7a2c22, 0.009);
      if (s === t) { const disc = (x: number, y: number, r: number, color: number, out: number) => flat(Array.from({ length: 14 }, (_, k) => [x + Math.cos((k / 14) * TAU) * r, y + Math.sin((k / 14) * TAU) * r * 1.12] as P2), color, out); disc(0, 0.26, 0.21, 0xb5673c, 0.01); disc(0, 0.6, 0.16, 0xd98a66, 0.014); for (const e of [-1, 1]) { disc(e * 0.055, 0.63, 0.017, 0x2a1c14, 0.018); disc(e * 0.095, 0.56, 0.03, 0xc05a48, 0.017); } disc(0, 0.53, 0.035, 0x7a2c22, 0.018); for (let k = 0; k < 5; k++) flat([[(k - 2) * 0.05 - 0.03, 0.74], [(k - 2) * 0.05 + 0.03, 0.74], [(k - 2) * 0.09, 0.93]], 0x6f8a5a, 0.013); }
      else { flat([[-q, 0], [-0.02, 0], [-0.1, 0.45], [-0.06, tall], [-q, tall]], 0xe9dcc0, 0.01); flat([[q, 0], [0.1, 0], [0.14, 0.45], [0.06, tall], [q, tall]], 0xe9dcc0, 0.01); }
    });
    for (const [k, [half, up]] of steps.entries()) if (k) { const e = half * w - 0.12, y = up - h - 0.23; bar(b, [-e, y, -0.075], [e, y, -0.075], 0.09, 0.11, wood); }
  }, -lean);
  // Its props, on the roof: whoever walks round the house has understood.
  for (const x of [-0.36, 0, 0.36]) { const up = highAt(x * w) - 0.45; bar(b, [x * w, up, fz - 0.12 - lean * (up - h)], [x * w + 0.1, h + 0.0, z - (n > 1 ? 2.2 : 1.5)], 0.12, 0.12, wood); }
  // --- The gallery.
  const gz = -0.2, gy = h - 0.35, posts = Math.max(4, Math.round(w / 2.2) + 1);
  for (let k = 0; k < posts; k++) { const x = ((k / (posts - 1)) * 2 - 1) * (w / 2 - 0.2) + (k && k < posts - 1 ? b.between(-0.12, 0.12) : 0); bar(b, [x, 0.12, gz], [x + b.between(-0.03, 0.03), gy, gz], 0.13, 0.13, wood); for (const s of [-1, 1]) if ((k || s > 0) && (k < posts - 1 || s < 0)) bar(b, [x + s * 0.04, gy - 0.5, gz], [x + s * 0.5, gy - 0.02, gz], 0.08, 0.09, wood); }
  bar(b, [-w / 2, gy + 0.07, gz], [w / 2, gy + 0.05, gz], 0.15, 0.17, wood);
  b.at([0, h + 0.18, z + 0.2], 0, () => roofing(b, w + 0.2, { run: 1.95, drop: 0.42, sag: 0.05, droop: (u, v) => 0.12 * v * Math.max(0, (t > 0 ? u : 1 - u) - 0.65) / 0.35, color: tileOf(own), tile: 0.38, step: 0.5, rafters: 0.7, ridge: false }));
  // --- The bar on the gallery, the zinc below the stools, that goes on to water the neighbour's vine.
  b.at([bx, 0.14, z + 0.05], 0, () => counter(b, own, bw - 0.1, 1.62));
  b.at([0, 0.1, z + 0.62], 0, () => b.at([bx - bw / 2 - 0.2, 0.24, 0], 0, () => trough(b, bw + 0.4, own.alive)));
  const stools = Math.max(3, Math.round(bw / 0.8)); for (let k = 0; k < stools; k++) b.apart(() => { const x = bx + ((k + 0.5) / stools - 0.5) * (bw - 0.2); if (!own.alive && k % 2) return b.at([x, 0.3, z + 1.05], b.random() * 6, () => perch(b, own, 0.66), Math.PI / 2 - 0.15); b.at([x, 0.14, z + 1.02], b.random(), () => perch(b, own, 0.68, own.alive && k !== 1 ? [own.dress.cloth[0], HUE.chevron, own.dress.door][k % 3] : undefined)); });
  b.at([dx, 0.14, z - 0.12], 0, () => swing(b, own, 1.2, 1.95)); b.at([dx, 2.2, z - 0.75], 0, () => lantern(b, 0.05, 0.9, own.alive ? 1 : 0, 6)); own.lived(b, () => b.lamp([dx, 1.6, z - 0.6], 4, 0.6));
  for (const x of [-0.42, 0.12]) b.at([x * w, gy - 0.02, gz + 0.0], 0, () => lantern(b, 0.14, 0.95, own.alive ? 1 : 0, 6));
  // Boots, on the step, all by the wall; and a pair that the sand has begun to take.
  own.extra(b, 0.05, () => (own.alive ? b.at([dx - t * 0.0, 0.14, z + 0.95], 0, () => { b.at([0, -0.0, 0], 0, () => b.box(2.0, 0.05, 0.34, { ...wood, color: 0x9a6b43 })); b.at([0, 0.05, 0], 0, () => pairs(b, own, 1.8, own.some(5, 2))); }) : b.at([dx + 0.5, 0.05, z + 1.1], 0.4, () => boots(b, 0x8a7a66, 1, 0.12))));
  own.lived(b, () => { own.extra(b, 0.3, () => b.at([-t * (w / 2 - 0.45), 0, 0.02], 0, () => vat(b, 0.3, 0.72))); own.extra(b, 0.4, () => b.at([bx + t * (bw / 2 + 0.1), 1.2, z + 0.12], 0, () => rug(b, 0.42, 0.7, [own.dress.cloth[0], HUE.ivory], HUE.chevron, { teeth: 2, folds: 0.03 }))); }, () => { b.at([bx, 0.1, -0.8], 0, () => drift(b, bw * 1.1, 0.42, 1.4)); b.at([dx, 0.1, -1.0], 0, () => drift(b, 1.8, 0.25, 1.2)); });
  vine(b, own, [[t * (w / 2 - 0.12), 0.1, gz + 0.02], [t * (w / 2 - 0.12), 1.3, gz + 0.04], [t * (w / 2 - 0.2), 2.5, gz + 0.1], [t * (w / 2 - 1.2), 2.72, gz + 0.12]], 0.35, 0.45);
}

/**
 * A tank wagon that never arrived: the line has been taken up since, the sand has kept the wheels. Somebody has cut the side
 * out with a torch, hung the piece on two poles for the shade, and serves what is left. The level is written inside, in chalk,
 * every evening, a little lower.
 */
function wagon(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), L = Math.min(8.2, w * 0.74), R = 1.32, cx = -t * (w / 2 - L / 2 - 0.55), cy = 1.72, cz = -2.35, tilt = t * 0.035, steel: Look = { color: hue(own, tileOf(own) === HUE.tile ? 0xa5503f : tileOf(own)), kind: 'metal', wear: 0.3 + own.design.wear * 0.4 }, band: Look = { color: hue(own, HUE.ivory), kind: 'metal', wear: 0.3 }, inside: Look = { color: 0x7a4a34, kind: 'metal', wear: 0.4 }, iron: Look = { color: HUE.iron, kind: 'metal', wear: 0.3 }, ow = L * 0.56, ox = -t * L * 0.06, a0 = -0.28, a1 = 1.12;
  // The store of clay it leans on, its chimney: what does not travel.
  const sx = t * (w / 2 - 1.35), sh = n > 1 ? 4.6 : 2.7;
  shell.door({ at: [sx - t * 0.1, 0.02, -1.15], w: 0.82, h: 1.85, top: 'arch', stones: true }).window({ at: [sx - t * 0.0, 1.1, -5.3], yaw: Math.PI, w: 0.55, h: 0.7, pot: 2 });
  if (n > 1) shell.window({ at: [sx, 3.1, -1.15], w: 0.8, h: 0.9, top: 'arch', leaves: true, open: 0xefe2c2, box: 0.25 }).window({ at: [sx + t * 1.25, 3.1, -3], yaw: (t * Math.PI) / 2, w: 0.6, h: 0.8, top: 'arch', leaves: true });
  shell.raise([{ w: 2.5, h: sh, d: 4.15, at: [sx, 0, -1.15 - 2.07], round: 0.3, batter: 0.14, parapet: [0.3, 0.24], worn: 1 }, { w: w - 1.2, h: 1.9, d: 0.5, at: [-t * 0.5, 0, -5.1], round: 0.16, batter: 0.06, worn: 1 }]);
  b.at([sx, sh - 0.5, -1.15], 0, () => stubs(b, 2.0, 3, 0.3)); own.extra(b, 0.2, () => b.at([sx - t * 0.1, 2.25, -1.13], 0, () => awning(b, 1.5, { out: 0.8, drop: 0.35, a: own.dress.cloth[1], c: own.dress.cloth[1], hem: 0.16, band: 0.8, tired: own.alive ? 0 : 1 })));
  b.at([cx, cy, cz], 0, () => b.at([0, 0, 0], 0, () => {
    // Its skin: round but for the piece that is missing.
    const at = (x: number, a: number, r = R): P3 => [x, Math.sin(a) * r, Math.cos(a) * r], part = (x0: number, x1: number, from: number, to: number, look: Look) => b.sheet((u, v) => at(x0 + (x1 - x0) * u, from + (to - from) * v), Math.max(1, Math.round((x1 - x0) / 0.8)), Math.max(3, Math.round((to - from) / 0.26)), 0.03, look, inside);
    const xl = ox - ow / 2, xr = ox + ow / 2, stripes: [number, number, Look][] = [[-L / 2, -L * 0.36, steel], [-L * 0.36, -L * 0.33, band]];
    for (const [p, q, look] of stripes) { part(p, q, 0, TAU, look); part(-q, -p, 0, TAU, look); } part(-L * 0.33, xl, 0, TAU, steel); part(xr, L * 0.33, 0, TAU, steel); part(xl, xr, a1, TAU + a0, steel);
    for (const s of [-1, 1]) b.at([s * (L / 2), 0, 0], (s * Math.PI) / 2, () => b.at([0, 0, 0], 0, () => b.lathe([[R, -0.02], [R * 0.96, 0.12], [R * 0.75, 0.27], [R * 0.4, 0.36], [0, 0.38]], 24, steel), Math.PI / 2));
    for (const x of [-L / 2 + 0.03, -L * 0.345, L * 0.345, L / 2 - 0.03]) { b.tube(Array.from({ length: 25 }, (_, k) => at(x, (k / 24) * TAU, R + 0.02)), 0.032, 5, { ...steel, ghost: true }); for (let k = 0; k < 14; k++) { const a = -0.9 + (k / 13) * 3.2; b.at(at(x + 0.09, a, R + 0.005), 0, () => b.lathe([[0.026, 0], [0.018, 0.018], [0, 0.022]], 5, { ...iron, ghost: true, fine: true }), Math.PI / 2 - a); } }
    // The cut: its lip hammered over, not quite straight.
    b.tube([...Array.from({ length: 7 }, (_, k) => at(xl, a0 + ((a1 - a0) * k) / 6, R + 0.005)), ...Array.from({ length: 7 }, (_, k) => at(xr, a1 + ((a0 - a1) * k) / 6, R + 0.005)), at(xl, a0, R + 0.005)], 0.035, 6, { color: 0xb8795a, kind: 'metal', wear: 0.4 });
    // Its piece, lifted for the shade; its poles, borrowed.
    const hinge = at(0, a1, R + 0.02), out = 1.55; b.sheet((u, v) => [xl + (xr - xl) * u, hinge[1] + 0.16 * Math.sin(v * Math.PI) + 0.1 * v + 0.04 * v * Math.sin(u * 7), hinge[2] + out * v], 10, 6, 0.03, own.alive ? steel : { ...steel, wear: 0.7 }, { color: hue(own, 0xd9b48a), kind: 'metal', wear: 0.25 });
    for (const [x, d] of [[xl - 0.02, 0.0], [xr + 0.02, 0.0]] as const) bar(b, [x + d, -cy + 0.0, hinge[2] + out - 0.05], [x, hinge[1] + 0.06, hinge[2] + out - 0.12], 0.075, 0.075, own.wood);
    for (let k = 0; k < Math.round(ow / 0.26); k++) b.at([xl + (k + 0.5) * (ow / Math.round(ow / 0.26)), hinge[1] + 0.09, hinge[2] + out + 0.0], 0, () => b.slab([[-0.12, 0], [0.12, 0], [0.1, -0.16], [0, -0.22], [-0.1, -0.16]].reverse() as P2[], 0.012, { color: k % 2 ? own.dress.cloth[1] : own.dress.cloth[0], kind: 'cloth', wear: 0.1, ghost: true, bevel: 0 }));
    // Boards close the bar at both ends, sawn to the curve: a coat, a hat, the calendar of a year that was good.
    for (const e of [-1, 1]) b.at([e < 0 ? xl - 0.1 : xr + 0.1, 0, 0], (-e * Math.PI) / 2, () => {
      const m = 12, one = (R * 2) / m, up = (x: number) => Math.sqrt(Math.max(0, (R - 0.01) ** 2 - x * x)); for (let k = 0; k < m; k++) { const x0 = -R + k * one + 0.005, x1 = x0 + one - 0.01, xm = (x0 + x1) / 2; b.slab([[x0, -up(x0)], [xm, -up(xm)], [x1, -up(x1)], [x1, up(x1)], [xm, up(xm)], [x0, up(x0)]], 0.03, { color: tinted(b, hue(own, 0x6f4a33), 0.14), kind: 'wood', wear: 0.25, bevel: 0 }); }
      b.at([0, 0.42, 0.03], 0, () => b.box(1.3, 0.07, 0.03, { color: 0x4a3324, kind: 'wood', ghost: true })); for (let k = 0; k < 4; k++) b.tube([[k * 0.36 - 0.54, 0.46, 0.04], [k * 0.36 - 0.54, 0.43, 0.12], [k * 0.36 - 0.54, 0.47, 0.13]], 0.01, 4, iron);
      own.lived(b, () => { const x = e < 0 ? -0.18 : 0.54, c = e < 0 ? own.dress.door : 0xb9643f; b.sheet((u, v) => { const q = 0.05 + 0.17 * v ** 0.6; return [x + (u - 0.5) * 2 * q, 0.45 - 0.72 * v, 0.1 + 0.05 * Math.sin(u * 14) * v + 0.05 * Math.sin(u * Math.PI)]; }, 12, 5, 0.014, { color: hue(own, c), kind: 'cloth', wear: 0.2 });
        if (e > 0) b.at([0.0, -0.16, 0.03], 0, () => { b.box(0.3, 0.42, 0.01, { color: 0xe9dcc0, kind: 'plain', ghost: true, bevel: 0 }); b.at([0, 0.22, 0.008], 0, () => b.box(0.26, 0.17, 0.004, { color: 0x4fa3a6, kind: 'plain', ghost: true, bevel: 0 })); for (let k = 0; k < 12; k++) b.at([((k % 4) - 1.5) * 0.062, 0.04 + 0.055 * Math.floor(k / 4), 0.008], 0, () => b.box(0.04, 0.03, 0.004, { color: k > 8 ? 0xa83a2c : 0xb9a98c, kind: 'plain', ghost: true, bevel: 0 })); }, 0, -0.05);
        else b.at([-0.36, 0.5, 0.12], 0, () => b.lathe([[0.17, -0.01], [0.18, 0], [0.085, 0.02], [0.08, 0.1], [0, 0.11]], 12, { color: 0xc79a56, kind: 'straw', ghost: true }), 1.25); });
    });
    // The bar, inside. Chalk: where the water was, each evening.
    b.at([ox, -cy + 0.76, Math.cos(a0) * R - 0.02], 0, () => counter(b, own, ow - 0.05, 1.75, 0.95, false));
    for (let k = 0; k < 9; k++) b.at([xl + 0.35 + k * 0.17, 0.62 - k * 0.075, -0.42], 0, () => b.box(0.12, 0.022, 0.01, { color: 0xf0e8d6, kind: 'plain', ghost: true, bevel: 0 }));
    // Manhole, handrail, ladder, chimney.
    b.at([L * 0.0, R - 0.03, -0.1], 0, () => { b.lathe([[0.36, 0], [0.36, 0.26], [0.42, 0.28], [0.42, 0.34], [0.3, 0.42], [0, 0.45]], 18, steel); b.at([0, 0.45, 0], 0, () => valve(b, 0.2, 0.12, 5), -Math.PI / 2); });
    b.tube([[-L * 0.45, R + 0.28, 0.42], [L * 0.45, R + 0.28, 0.42]], 0.022, 6, iron); for (const x of [-0.45, -0.15, 0.15, 0.45]) b.tube([[x * L, R - 0.12, 0.42], [x * L, R + 0.28, 0.42]], 0.018, 5, iron);
    b.at([t * L * 0.4, R - 0.1, -0.35], 0, () => { b.lathe([[0.13, 0], [0.12, 1.15], [0.12, 1.2], [0, 1.2]], 12, iron); b.at([0, 1.32, 0], 0, () => b.lathe([[0.25, 0], [0.02, 0.17], [0, 0.17]], 12, iron)); for (const a of [0, 2.1, 4.2]) b.tube([[Math.sin(a) * 0.12, 1.15, Math.cos(a) * 0.12], [Math.sin(a) * 0.14, 1.34, Math.cos(a) * 0.14]], 0.01, 4, iron); });
    // The house: a drop on an iron arm at the end of the tank, against the sky.
    b.at([-t * (L / 2 - 0.16), R - 0.04, 0.1], 0, () => { b.tube([[0, 0, 0], [0, 1.55, 0]], 0.035, 7, iron); b.tube(curve([[0, 0.75, 0], [-t * 0.22, 1.18, 0.0], [-t * 0.62, 1.4, 0]], 7), 0.02, 5, iron); b.tube([[t * 0.12, 1.42, 0], [-t * 0.82, 1.42, 0]], 0.026, 6, iron); for (const x of [-0.12, 0.12]) b.tube([[-t * 0.52 + x, 1.42, 0], [-t * 0.52 + x * 0.3, 1.2, 0]], 0.009, 4, iron); b.at([-t * 0.52, 0.72, 0], -t * 0.35, () => drop(b, own, 0.86)); b.at([0, 1.55, 0], 0, () => b.lathe([[0.035, 0], [0.06, 0.05], [0, 0.11]], 8, iron)); });
    // The ladder goes round with the skin, up to the rail.
    { const lx = -t * L * 0.4, q = R + 0.13, path: P3[] = [[lx, -cy, R + 0.34], [lx, -0.1, q], ...Array.from({ length: 6 }, (_, k): P3 => { const a = 0.12 + (k / 5) * 1.0; return [lx, Math.sin(a) * q, Math.cos(a) * q]; }), [lx, R + 0.3, 0.46], [lx, R + 0.36, 0.4], [lx, R + 0.27, 0.37]], wood: Look = { color: hue(own, 0x9a7048), kind: 'wood', wear: 0.3, ghost: true }; for (const s of [-1, 1]) b.tube(path.map(([x, y, z]): P3 => [x + s * 0.19, y, z]), 0.027, 6, iron); for (let k = 0; k < 11; k++) { const y = -cy + 0.3 + k * 0.29, a = Math.asin(Math.min(1, Math.max(0, y / q))), z = y < 0 ? R + 0.34 + (q - R - 0.34) * ((y + cy) / cy) : Math.cos(a) * q; if (y < q * 0.96) b.tube([[lx - 0.2, y, z], [lx + 0.2, y, z]], 0.022, 5, wood); } }
    // Frame and wheels; two have gone under.
    for (const s of [-1, 1]) bar(b, [-L / 2 - 0.35, -R - 0.02, s * 0.72], [L / 2 + 0.35, -R - 0.02, s * 0.72], 0.16, 0.24, iron); for (const s of [-1, 1]) { b.at([s * (L / 2 + 0.38), -R - 0.15, 0], 0, () => b.box(0.14, 0.3, 2.1, iron)); for (const z of [-0.62, 0.62]) b.at([s * (L / 2 + 0.44), -R - 0.0, z], (s * Math.PI) / 2, () => b.lathe([[0.06, 0], [0.06, 0.28], [0.2, 0.3], [0.2, 0.35], [0, 0.37]], 12, iron), Math.PI / 2); }
    for (const x of [-0.36, -0.2, 0.2, 0.36]) for (const z of [-0.78, 0.78]) if (z < 0 || x !== -t * 0.36) b.at([x * L, -R - 0.42, z], 0, () => { b.at([0, 0, -0.06], 0, () => b.lathe([[0, 0], [0.4, 0], [0.42, 0.03], [0.36, 0.05], [0.35, 0.12], [0.3, 0.12], [0.28, 0.05], [0.1, 0.05], [0.08, 0.14], [0, 0.14]], 18, iron), Math.PI / 2); });
  }), 0, tilt);
  // Sand to the axles on the side of the wind.
  for (const [x, long, h] of [[-0.2, 2.6, 0.5], [0.32, 2.2, own.alive ? 0.34 : 0.7]] as const) b.at([cx - t * x * -L, 0, cz + 0.5], 0, () => drift(b, long, h, 1.0)); if (!own.alive) b.at([cx, 0, cz + 1.0], 0, () => drift(b, L * 0.8, 0.8, 1.5));
  // --- Before it: duckboards, the zinc, the stools, the boots.
  // One wheel was sold: three sleepers do as well.
  b.at([cx - t * 0.36 * L, 0, cz + 0.78], 0.1, () => { for (let k = 0; k < 3; k++) b.at([0, k * 0.15, 0], k * 0.35, () => block(b, 0.62, 0.145, 0.24, { color: hue(own, 0x7a5a42), kind: 'wood', wear: 0.35 })); });
  const fz = -0.86, floor = 0.46, dw = ow + 0.24, mid = cx + ox, timber: Look = { color: hue(own, 0x9a6b43), kind: 'wood', wear: 0.3 };
  // A stage as high as one's knee, so that one sits before the counter and not under it; two steps on the side of the door.
  b.at([mid, 0, 0], 0, () => { const m = Math.round(dw / 0.24), one = dw / m; for (let k = 0; k < m; k++) b.at([(k + 0.5) * one - dw / 2, floor - 0.055, -0.68 + b.between(-0.02, 0.02)], b.between(-0.012, 0.012), () => b.box(one - 0.018, 0.055, 1.0, { ...timber, color: tinted(b, timber.color, 0.13), bevel: 0.008 }), 0, b.between(-0.01, 0.01));
    for (const z of [-0.24, -1.1]) { bar(b, [-dw / 2 + 0.02, floor - 0.13, z], [dw / 2 - 0.02, floor - 0.13, z], 0.09, 0.14, own.wood); const legs = Math.max(3, Math.round(dw / 1.3) + 1); for (let k = 0; k < legs; k++) { const x = (k / (legs - 1) - 0.5) * (dw - 0.24); bar(b, [x, 0, z], [x, floor - 0.18, z], 0.12, 0.12, own.wood); if (z > -1) b.at([x, 0, z], 0, () => block(b, 0.24, 0.07, 0.24, { color: hue(own, HUE.pale), kind: 'stone', wear: 0.1 })); } } for (const e of [-1, 1]) bar(b, [e * (dw / 2 - 0.05), floor - 0.13, -1.1], [e * (dw / 2 - 0.05), floor - 0.13, -0.24], 0.08, 0.13, own.wood);
    for (const [k, y] of [[0, 0.3], [1, 0.15]] as const) { const x = t * (dw / 2 + 0.16 + k * 0.3); b.at([x, y - 0.05, -0.68], 0, () => b.box(0.31, 0.055, 0.86, { ...timber, color: tinted(b, timber.color, 0.13), bevel: 0.01 })); for (const z of [-0.36, -1.0]) b.at([x, 0, z], 0, () => b.box(0.27, y - 0.05, 0.07, own.wood)); } });
  b.at([mid - ow / 2 - 0.05, floor + 0.21, fz], 0, () => trough(b, ow + 0.1, own.alive));
  const stools = Math.max(3, Math.round(ow / 0.86)); for (let k = 0; k < stools; k++) b.apart(() => { const x = mid + ((k + 0.5) / stools - 0.5) * (ow - 0.2); if (!own.alive && k % 2) return b.at([x, floor + 0.18, fz + 0.36], b.random() * 6, () => perch(b, own, 0.62), Math.PI / 2 - 0.15); b.at([x, floor, fz + 0.38], b.random(), () => perch(b, own, 0.64, own.alive && k !== 1 ? [own.dress.cloth[0], HUE.chevron, own.dress.door][k % 3] : undefined)); });
  // The boots stay below, all along: nobody goes up shod.
  own.extra(b, 0.05, () => (own.alive ? b.at([mid - t * 0.2, 0, -0.06], 0.0, () => pairs(b, own, ow * 0.72, own.some(5, 2))) : b.at([mid + 0.5, 0, -0.02], 0.4, () => boots(b, 0x8a7a66, 1, 0.12))));
  own.lived(b, () => { own.extra(b, 0.35, () => b.at([-t * (w / 2 - 0.72), 0, -0.3], 0.3, () => { b.lathe([[0.2, 0.02], [0.24, 0.3], [0.2, 0.58], [0, 0.58]], 14, { color: 0x8a5a36, kind: 'wood', wear: 0.2 }); for (const y of [0.12, 0.46]) b.at([0, y, 0], 0, () => b.lathe([[0.215, -0.025], [0.245, 0], [0.215, 0.025]], 14, iron)); b.at([0.05, 0.58, 0.07], 0, () => glass(b, ROCKS[1])); b.at([-0.08, 0.58, -0.04], 0, () => glass(b)); b.at([0.0, 2.0, -0.05], 0.2, () => parasol(b, 0.8, 0xe2cfa6, 0xd9c49a, 1.95), 0.05, 0.06); for (const s of [-1, 1]) b.at([s * 0.46, 0, s * 0.06], 0, () => perch(b, own, 0.36, s > 0 ? own.dress.door : undefined)); })); own.extra(b, 0.2, () => b.at([sx + t * 0.85, 0, -0.75], 0, () => pot(b, 0.24, 0.36, HUE.tile, 'agave'))); }, () => b.at([sx, 0, -1.0], 0, () => drift(b, 1.9, 0.4, 0.8)));
  b.at([cx + ox, cy + Math.sin(a1) * R + 0.0, -0.25], 0, () => { for (const s of [-0.3, 0.3]) b.at([s * ow, 0.12, 0], 0, () => lantern(b, 0.2, 0.9, own.alive ? 1 : 0, 6)); });
  // Two rails still lie there, and go nowhere.
  for (const z of [-0.78, 0.78]) b.at([-t * (w / 2 - 0.5), 0.02, cz + z], 0, () => b.box(1.6, 0.1, 0.08, { color: 0x7a5442, kind: 'metal', wear: 0.6 }));
  if (n > 1) { b.at([cx - t * L * 0.02, cy + R + 0.22, cz + 0.62], 0, () => { b.at([0, -0.1, -0.75], 0, () => b.box(2.9, 0.1, 1.9, own.wood)); cabin(b, own, { w: 2.5, h: 1.75, d: 1.5, colors: own.alive ? [0x9a6b43, own.dress.door, 0xb98a58, own.dress.bright] : [HUE.grey, 0x9b8a72], window: { x: 0, y: 0.62, w: 1.05, h: 0.74, open: true } }); b.at([0, 2.2, -1.75], 0, () => sheeting(b, 2.95, 2.2, 0.45, hue(own, 0x8f9a94))); for (const s of [-1, 1]) b.at([s * 1.25, 1.72, -0.75], (s * Math.PI) / 2, () => b.slab(s > 0 ? [[-0.75, 0], [0.75, 0], [0.75, 0.42]] : [[-0.75, 0], [0.75, 0], [-0.75, 0.42]], 0.05, { color: 0x8b5c39, kind: 'wood', wear: 0.3 })); }); }
}

/**
 * The well, and the wheel over it: eleven jars that go down empty and come up full. The water falls in the zinc, the zinc goes
 * round the counter under everybody's feet, and what is left goes back to the well. Whoever cannot pay turns the wheel: there
 * is a saddle for that, and it is never cold.
 */
function noria(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), r = Math.min(2.55, w * 0.27) + (n > 1 ? 0.35 : 0), wx = t * (w / 2 - r - 0.35), wy = r + 0.62, wz = -1.05, z = -1.75, h = n > 1 ? 4.9 : 2.95, back = -6.6, rw = w - 0.2, bx = -t * (w / 2 - (w - 2 * r - 0.9) / 2 - 0.15), bw = Math.max(2.3, w - 2 * r - 1.35), jars = 11, wood = own.wood, iron: Look = { color: HUE.iron, kind: 'metal', wear: 0.25 };
  // Long as the wheel, no wider than it must: it leaves the pavement to who walks.
  const bz = -0.92, half0 = r * 0.72, basin = (q: number, tall: number, y: number, soft: number): Shape[] => [box(half0 * 2, tall, q * 2, soft).at(wx, y, bz), ...[-1, 1].map((s) => cylinder(q, tall, soft).at(wx + s * half0, y, bz))];
  const low = 2.95, up = -t * (w / 2 - bw / 2 - 0.9);
  shell.hole({ flat: archway(bw, 2.4, 0, 0, Math.min(0.9, bw * 0.4)), at: [bx, 0.02, z], deep: 1.75, flare: 0.02, frame: [0.2, 0.07] });
  shell.door({ at: [-t * w * 0.05, 0.02, back], yaw: Math.PI, w: 0.8, h: 1.85, top: 'lintel', color: 0x7a5a3a }).window({ at: [wx, 1.5, z], w: 0.62, top: 'round', frame: true }).window({ at: [wx + t * r * 0.62, 1.2, z], w: 0.5, h: 0.7, top: 'arch' }).window({ at: [wx - t * r * 0.62, 1.2, z], w: 0.5, h: 0.7, top: 'arch' });
  if (n > 1) { shell.window({ at: [up - t * 0.6, low + 0.62, z], w: 0.75, h: 0.95, top: 'arch', leaves: true, box: 0.25, open: 0xefe2c2 }); shell.window({ at: [up + t * 0.9, low + 0.75, z], w: 0.5, h: 0.75, top: 'arch', leaves: true, pot: 0.4 }); }
  for (const x of [-0.28, 0.25]) shell.window({ at: [x * w, 1.1, back], yaw: Math.PI, w: 0.6, h: 0.8, top: x > 0 ? 'arch' : 'lintel', pot: 2 });
  shell.band([bx, 0.02, z], 0, bw, 2.4, 0.33, true, hue(own, own.dress.bright), Math.min(0.9, bw * 0.4));
  const bodies = [{ w: rw, h: low + 0.3, d: z - back, at: [0, 0, (z + back) / 2] as P3, round: 0.34, batter: 0.14, parapet: [0.3, 0.28] as [number, number], worn: 1 }], more: Shape[] = [box(0.8, wy + 0.42, 0.9, 0.16).at(wx, 0, z - 0.3), ...basin(0.76, 0.62, -0.05, 0.1)];
  if (n > 1) bodies.push({ w: bw + 1.3, h, d: 3.4, at: [up, 0, z - 1.75], round: 0.3, batter: 0.04, parapet: [0.3, 0.26], worn: 1 });
  // A shell over the bar, to remember that there was a stream.
  more.push(prism(outline([[-bw * 0.62, -0.3], [bw * 0.62, -0.3], [bw * 0.62, 0.0], ...Array.from({ length: 15 }, (_, k): P2 => { const a = (k / 14) * Math.PI; return [Math.cos(a) * bw * 0.46, Math.sin(a) * (n > 1 ? 0.0 : 0.85) + 0.02]; }), [-bw * 0.62, 0.0]]), -0.5, 0.04, 0.05).at(bx, low + 0.28, z));
  shell.raise(bodies, { more, cut: basin(0.54, 1.2, 0.12, 0.02) });
  // --- The well: a kerb of stones, water below.
  const lip: Look = { color: hue(own, HUE.pale), kind: 'stone', wear: 0.1 }, wet: Look = own.alive ? WATER : { color: 0xc4ab8a, kind: 'sand' }, level = own.alive ? 0.42 : 0.18, along = Math.max(4, Math.round((half0 * 2) / 0.52));
  for (const s of [-1, 1]) { for (let k = 0; k < along; k++) b.at([wx + ((k + 0.5) / along - 0.5) * half0 * 2, 0.55, bz + s * 0.65], b.between(-0.03, 0.03), () => block(b, (half0 * 2) / along - 0.03, 0.12, 0.32, lip)); for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * Math.PI * s; b.at([wx + s * half0 + Math.abs(Math.sin(a)) * s * 0.65, 0.55, bz + Math.cos(a) * 0.65], a, () => block(b, 0.38, 0.12, 0.32, lip)); } b.at([wx + s * half0, level, bz], 0, () => b.lathe([[0.55, 0], [0, 0.004]], 18, wet)); }
  b.at([wx, level - 0.006, bz], 0, () => b.box(half0 * 2, 0.012, 1.1, wet));
  // --- The wheel: two rims, spokes, a jar at each; it stopped between two, that day.
  const turn = own.alive ? 0.22 : 0.05, R1 = r, half = 0.24, rim: Look = { ...wood, color: tinted(b, hue(own, 0x8a5a36), 0.05) };
  b.at([wx, wy, wz + 0.1], 0, () => {
    for (const s of [-1, 1]) { for (const q of [R1, R1 * 0.7]) { const m = q === R1 ? 22 : 16; for (let k = 0; k < m; k++) { const a = (k / m) * TAU + turn, c = ((k + 1) / m) * TAU + turn; bar(b, [Math.sin(a) * q, Math.cos(a) * q, s * half], [Math.sin(c) * q, Math.cos(c) * q, s * half], q === R1 ? 0.07 : 0.05, q === R1 ? 0.17 : 0.1, rim); } } for (let k = 0; k < jars; k++) if (own.alive || k !== 3) { const a = (k / jars) * TAU + turn; bar(b, [Math.sin(a) * 0.12, Math.cos(a) * 0.12, s * half * 0.96], [Math.sin(a) * R1, Math.cos(a) * R1, s * half * 0.96], 0.06, 0.085, k % 4 === 2 ? { ...rim, color: own.dress.door } : rim); } }
    b.at([0, 0, 0], 0, () => b.lathe([[0, -0.75], [0.09, -0.74], [0.09, -0.3], [0.22, -0.28], [0.22, 0.28], [0.09, 0.3], [0.09, 0.5], [0, 0.52]], 12, iron), Math.PI / 2);
    for (let k = 0; k < jars; k++) b.apart(() => { const a = ((k + 0.5) / jars) * TAU + turn, x = Math.sin(a) * (R1 - 0.2), y = Math.cos(a) * (R1 - 0.2); if (!own.alive && b.random() < 0.45) return;
      b.tube([[x, y, -half], [x, y, half]], 0.03, 5, rim); const past = Math.cos(a) > 0.42 && Math.sin(a) * -t > -0.12, broken = k === 7, q = b.between(1.02, 1.24), tall = q * b.pick([0.86, 1, 1.12]), clay: Look = { color: tinted(b, [0xb5673c, 0x9a5a40, 0xc98a52, 0xa8603f][k % 4], 0.1), kind: 'terracotta', wear: 0.12 }, roll = past && own.alive ? t * 1.15 : -t * (a < Math.PI ? 1 : -1) * 0.2;
      // Turned, a lip, tied to its rung by the neck; one has lost its shoulder and goes on going round.
      b.at([x, y, 0], 0, () => b.at([0, -0.23 * tall, 0], 0, () => {
        const line: P2[] = [[0, -0.17], [0.07, -0.168], [0.112, -0.14], [0.15, -0.075], [0.168, 0], [0.163, 0.065], [0.137, 0.13], [0.1, 0.18]].map(([p, y2]) => [p * q, y2 * tall]);
        if (broken) b.sheet((u, v) => { const g = -u * TAU, m = v * (line.length - 2.2 - 1.6 * Math.max(0, Math.sin(g * 2 + 1)) * Math.abs(Math.sin(g * 5))), i0 = Math.min(line.length - 2, Math.floor(m)), f = m - i0; const p = line[i0][0] + (line[i0 + 1][0] - line[i0][0]) * f, y2 = line[i0][1] + (line[i0 + 1][1] - line[i0][1]) * f; return [Math.sin(g) * p, y2, Math.cos(g) * p]; }, 16, 7, 0.018, clay);
        else { b.lathe([...line, [0.079 * q, 0.215 * tall], [0.082 * q, 0.245 * tall], [0.115 * q, 0.285 * tall], [0.122 * q, 0.3 * tall], [0.1 * q, 0.305 * tall], [0.068 * q, 0.24 * tall], [0, 0.2 * tall]], 16, clay); for (const y2 of [0.212, 0.232]) b.at([0, y2 * tall, 0], 0, () => b.lathe([[0.075 * q, -0.012], [0.098 * q, 0], [0.075 * q, 0.012]], 10, { color: 0xc7a56a, kind: 'straw', ghost: true })); if (k % 3 === 1) b.at([0, 0.03, 0], 0, () => b.lathe([[0.166 * q, -0.022], [0.172 * q, -0.02], [0.172 * q, 0.02], [0.164 * q, 0.022]], 16, { color: hue(own, HUE.ivory), kind: 'plain', ghost: true })); }
      }), 0, roll);
      if (past && own.alive && !broken) b.tube(curve([[x - t * 0.06, y + 0.02, 0], [x - t * 0.2, y - 0.02, 0], [x - t * 0.3, y - 0.22, 0], [x - t * 0.32, r * 0.62 - 0.15, 0]], 7), 0.028, 6, { color: 0xbfe6e0, kind: 'water', ghost: true });
      if (own.alive && y < -R1 * 0.5) b.tube([[x, y - 0.4, 0], [x, 0.45 - wy, 0]], 0.012, 4, { color: 0xbfe6e0, kind: 'water', ghost: true }); });
  });
  // Who holds it, in front: two legs; the crank, the saddle of who has nothing.
  for (const s of [-1, 1]) bar(b, [wx + s * 0.95, 0.55, wz + 0.62], [wx, wy + 0.06, wz + 0.55], 0.14, 0.15, wood); bar(b, [wx - 0.62, wy * 0.52, wz + 0.6], [wx + 0.62, wy * 0.52, wz + 0.6], 0.1, 0.1, wood);
  // The pulley that the rope drives: five spokes, a groove polished by it. Yellow is for the feet, below.
  b.at([wx, wy, wz + 0.68], 0, () => { b.lathe([[0.27, -0.045], [0.36, -0.05], [0.355, -0.03], [0.31, 0], [0.355, 0.03], [0.36, 0.05], [0.27, 0.045], [0.27, -0.045]], 20, { color: hue(own, 0x9a6b43), kind: 'wood', wear: 0.25 }); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; b.tube([[Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05], [Math.sin(a) * 0.29, 0, Math.cos(a) * 0.29]], 0.024, 6, { color: hue(own, 0x8a5a36), kind: 'wood', ghost: true }); } b.lathe([[0.09, -0.07], [0.1, 0.05], [0.05, 0.08], [0, 0.09]], 12, iron); }, Math.PI / 2);
  const px = wx - t * (r * 0.8); b.at([px, 0, -0.12], 0, () => { b.tube([[0, 0, 0], [0, 1.12, 0]], 0.035, 7, iron); b.tube([[-t * 0.05, 0, 0], [t * 0.5, 0.02, 0]], 0.03, 6, iron); b.at([0, 1.12, 0], 0, () => b.lathe([[0, 0], [0.12, 0.0], [0.15, 0.05], [0.1, 0.08], [0, 0.06]], 10, { color: 0x6a3a26, kind: 'cloth' })); b.at([t * 0.36, 0.42, 0], 0, () => { b.lathe([[0.17, -0.02], [0.19, 0], [0.17, 0.02], [0, 0.02]], 16, iron); }, Math.PI / 2); for (const s of [-1, 1]) { b.tube([[t * 0.36, 0.42, s * 0.05], [t * 0.36 + s * 0.12, 0.42 + s * 0.12, s * 0.09]], 0.014, 5, iron); b.at([t * 0.36 + s * 0.12, 0.4 + s * 0.12, s * 0.14], 0, () => b.box(0.11, 0.03, 0.08, { color: 0xf0b81e, kind: 'metal' })); } b.tube([[0, 0.42, 0], [t * 0.36, 0.42, 0]], 0.022, 5, iron); b.tube([[t * 0.36, 0.42, 0], [t * 0.62, 0.02, 0]], 0.02, 5, iron); });
  for (const s of [-1, 1]) b.tube([[px + t * 0.36, 0.42 + s * 0.18, -0.1], [wx, wy + s * 0.3, wz + 0.68]], 0.01, 4, iron);
  // --- The flume: from the top of the wheel, on its posts, to the zinc of the bar.
  const fy = wy + r * 0.62, fx0 = wx + t * r * 0.06, fx1 = bx - t * bw * 0.42, fyEnd = Math.max(low + 0.62, fy - 0.35), fz = wz + 0.14, gut = (a: P3, c: P3, q = 0.15) => { b.sheet((u, v) => { const g = Math.PI * v; return [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - Math.sin(g) * q * 0.8, a[2] + (c[2] - a[2]) * u - Math.cos(g) * q * Math.sign(c[0] - a[0] || 1)]; }, Math.ceil(Math.abs(c[0] - a[0])), 6, 0.014, ZINC, ZINC); if (own.alive) b.sheet((u, v) => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - 0.045, a[2] + (0.5 - v) * -q * 1.7 * Math.sign(c[0] - a[0] || 1)], 3, 1, 0.006, WATER); };
  gut([fx0, fy, fz], [fx1, fyEnd, fz]); for (const u of [0.35, 0.72, 0.98]) { const x = fx0 + (fx1 - fx0) * u, y = fy + (fyEnd - fy) * u; bar(b, [x, low - 0.1, z - 0.16], [x, y - 0.14, z - 0.16], 0.1, 0.1, wood); bar(b, [x, y - 0.2, z - 0.26], [x, y - 0.18, fz + 0.24], 0.08, 0.08, wood); bar(b, [x, Math.max(low - 0.25, y - 0.85), z - 0.06], [x, y - 0.23, fz - 0.1], 0.06, 0.07, wood); }
  if (own.alive) { b.tube(curve([[fx1, fyEnd - 0.05, fz], [fx1 - t * 0.14, fyEnd - 0.2, fz + 0.02], [fx1 - t * 0.17, fyEnd - 1.0, fz + 0.04], [fx1 - t * 0.17, 0.42, fz + 0.04]], 12), 0.034, 7, WATER); }
  // --- The bar.
  b.at([bx, 0.03, z + 0.04], 0, () => counter(b, own, bw - 0.12, 1.6));
  const x0 = bx - t * (bw / 2 + 0.25), x1 = wx - t * r * 0.72, gz = z + 0.62; b.at([Math.min(x0, x1), 0.4, gz], 0, () => trough(b, Math.abs(x1 - x0), own.alive));
  const stools = Math.max(3, Math.round(bw / 0.78)); for (let k = 0; k < stools; k++) b.apart(() => { const x = bx + ((k + 0.5) / stools - 0.5) * (bw - 0.1); if (!own.alive && k % 2) return b.at([x, 0.2, z + 1.15], b.random() * 6, () => perch(b, own, 0.66), Math.PI / 2 - 0.15); b.at([x, 0, z + 1.06], b.random(), () => perch(b, own, 0.74, own.alive && k !== 1 ? [own.dress.cloth[0], HUE.chevron, own.dress.door][k % 3] : undefined)); });
  // A shade of canes on three poles, over who drinks.
  own.extra(b, 0.25, () => { const cw = bw + 0.7, y0 = low - 0.12; for (const s of [-1, 1]) bar(b, [bx + (s * cw) / 2, 0, -0.12], [bx + (s * cw) / 2 + s * 0.02, 2.42, -0.12], 0.09, 0.09, wood); bar(b, [bx - cw / 2 - 0.15, 2.46, -0.12], [bx + cw / 2 + 0.15, 2.44, -0.12], 0.09, 0.1, wood); const m = Math.round(cw / 0.1); for (let k = 0; k < m; k++) if (own.alive || b.random() > 0.3) { const x = bx + ((k + 0.5) / m - 0.5) * (cw + 0.2); b.tube([[x, y0, z + 0.05], [x + b.between(-0.03, 0.03), 2.54, 0.02 + b.between(-0.08, 0.12)]], 0.024, 4, { color: tinted(b, own.alive ? 0xc9a566 : 0xa8906c, 0.14), kind: 'straw', ghost: true }); } });
  b.at([bx, 2.44, -0.12], 0, () => lantern(b, 0.16, 0.95, own.alive ? 1 : 0, 6)); b.at([wx - t * 0.62, wy * 0.52 - 0.05, wz + 0.62], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5));
  own.extra(b, 0.05, () => (own.alive ? b.at([wx + t * r * 0.1, 0, 0.1], 0, () => pairs(b, own, Math.min(2.2, r * 1.1), own.some(6, 2))) : b.at([bx + 0.4, 0, -0.1], 0.4, () => boots(b, 0x8a7a66, 1, 0.12))));
  own.lived(b, () => { b.at([bx - t * (bw / 2 + 0.55), 0, z + 0.5], 0, () => (own.design.rich > 0.2 ? pot(b, 0.22, 0.34, HUE.tile, 'agave') : undefined)); for (let k = 0; k < own.some(3, 0); k++) b.at([-t * (w / 2 - 0.9 - k * 0.9), n > 1 ? h : low, -4.2], 0, () => clipped(b, 0.8, 0.26, own.dress.foot)); }, () => { b.at([bx, 0, -0.8], 0, () => drift(b, bw * 1.2, 0.42, 1.3)); b.at([wx, 0, 0.0], 0, () => drift(b, r * 1.5, 0.35, 0.8)); b.at([-t * w * 0.3, low, -3.5], 0, () => stalk(b, 0.7, 0.2, 0)); });
  // What the sky gives, once a year, waits on the roof and comes down to the well.
  { const ex = t * (w / 2 - 0.24), tank = t * (w / 2 - 1.0), out = wx + t * Math.min(r * 0.55, half0); b.at([tank, low - 0.02, -3.1], 0, () => { for (const p of [-1, 1]) b.at([p * 0.32, 0, 0], 0, () => block(b, 0.2, 0.3, 0.95, { color: hue(own, HUE.pale), kind: 'stone', wear: 0.1 })); b.at([0, 0.3, 0], 0, () => boiler(b, 0.5, 1.0, own.alive ? 0x5fa893 : 0x8c8a72)); });
    pipe(b, [[tank, low + 0.72, -2.68], [ex, low + 0.72, -2.5], [ex, low + 0.72, z + 0.14], [ex, 0.98, z + 0.14], [out, 0.98, z + 0.14], [out, 0.98, -1.36], [out, 0.72, -1.36]], 0.05); b.at([ex, 1.6, z + 0.2], 0, () => valve(b, 0.15, 0.08, 5)); }
  b.at([up, low - 0.12, z], 0, () => stubs(b, Math.min(rw * 0.4, bw), 3, 0.3)); b.at([up + t * 0.3, (n > 1 ? h : low) - 0.05, -4.3], 0, () => b.lathe([[0.26, 0], [0.24, 1.0], [0.32, 1.05], [0.32, 1.15], [0.16, 1.2], [0.16, 1.42], [0, 1.44]], 12, { color: HUE.tile, kind: 'terracotta', wear: 0.15 }));
  vine(b, own, [[-t * (w / 2 - 0.15), 0, z + 0.16], [-t * (w / 2 - 0.15), 1.4, z + 0.16], [-t * (w / 2 - 0.3), 2.7, z + 0.12], [-t * (w / 2 - 1.0), 3.2, z + 0.08]], 0.4, 0.45);
}

export const TYPE: Typology = {
  name: 'Saloon', floors: [1, 2], width: [8, 11.5], deep: 6.8, matters: ['adobe', 'wood', 'brick', 'lime'], dresses: ['petals', 'belt', 'edge', 'harbour', 'under'],
  plans: ['Le fronton', 'Le wagon', 'La noria'],
  draw(b, own) { [falseFront, wagon, noria][own.plan](b, own); },
};
