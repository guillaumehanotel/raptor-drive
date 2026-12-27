import { SANDSTONE } from './afar';
import { arch, disc, rectangle, type Builder, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT;
/** Cliffs as they are drawn: beds of stone one over the other, each cut by upright joints. */

/** A wall of rock along z. `front(z, t)`: x of its face, t from 0 at the foot to 1 on top. `side`: +1 when the rock lies toward +x. */
export function cliff(b: Builder, side: 1 | -1, [z0, z1]: [number, number], [y0, y1]: [number, number], front: (z: number, t: number) => number, look: { beds?: number; deep?: number; joint?: number; rough?: number } = {}): void {
  const { beds = 9, deep = 34, joint = 8, rough = 1.7 } = look, tall = Array.from({ length: beds }, (_, k) => (k % 3 === 1 ? b.between(0.35, 0.6) : b.between(0.9, 1.7))), sum = tall.reduce((a, c) => a + c, 0);
  let y = y0;
  for (let k = 0; k < beds; k++) {
    const h = ((y1 - y0) * tall[k]) / sum, t = (y + h / 2 - y0) / (y1 - y0), thin = k % 3 === 1, tint = thin ? b.pick([0xb97a55, 0xc08a62]) : b.pick(SANDSTONE), ring: P2[] = [];
    // Its face, buttress after buttress; a thin bed stands out a little.
    for (let z = z0, out = 0; z < z1;) {
      const to = Math.min(z1, z + b.between(0.45, 1.6) * joint), step = b.between(-rough, rough) - (thin ? 0.7 : 0);
      out = out * 0.35 + step;
      const cut = Math.min(0.9, (to - z) * 0.12);
      ring.push([front(z, t) + side * out, -z], [front((z + to) / 2, t) + side * (out - b.between(0, 0.9)), -(z + to) / 2], [front(to, t) + side * (out + 0.1), -(to - cut)], [front(to, t) + side * (out + 1.5), -to + cut * 0.4]);
      z = to;
    }
    const back = Math.max(...[z0, (z0 + z1) / 2, z1].map((z) => side * front(z, 1))) + deep;
    ring.push([side * back, -z1], [side * back, -z0]);
    b.at([0, y, 0], 0, () => b.slab(ring, h + 0.02, { color: tint, kind: 'stone', wear: -0.12, bevel: Math.min(0.35, h * 0.2) }), -Math.PI / 2);
    y += h;
  }
}
/** A boulder or a butt of rock, stacked the same way, about the origin. */
export function stack(b: Builder, r: number, h: number, look: { beds?: number; lean?: number; sides?: number } = {}): void {
  const { beds = 6, lean = 0.3, sides = 13 } = look, bump = Array.from({ length: sides }, () => b.between(0.75, 1.15));
  let y = -1;
  for (let k = 0; k < beds; k++) {
    const thin = k % 3 === 1, tall = ((h + 1) / beds) * (thin ? 0.6 : b.between(1, 1.4)), own = r * (1 - (lean * k) / beds) * (thin ? 1.05 : b.between(0.94, 1.02));
    b.at([0, y, 0], 0, () => b.slab(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 6.2832, l = own * bump[i] * b.between(0.94, 1.05); return [Math.cos(a) * l, Math.sin(a) * l] as P2; }), tall + 0.02, { color: thin ? 0xb97a55 : b.pick(SANDSTONE), kind: 'stone', wear: -0.12, bevel: Math.min(0.35, tall * 0.2) }), -Math.PI / 2);
    y += tall;
  }
}

/** A home dug in the cliff: only its front shows. At z = 0, looking along +z. */
export function caveHome(b: Builder, w: number, look: { hue?: number; accent?: number; balcony?: boolean } = {}): void {
  const { hue = b.pick([P.cream, P.chalk, P.sand, P.rose]), accent = b.pick([P.red, P.turquoise, P.blue, P.red]), balcony = true } = look, h = b.between(3.4, 4.2), more = Math.max(1, Math.round((w - 2.6) / 2.1));
  const at = (k: number) => -w / 2 + 2.9 + ((k + 0.5) * (w - 3.4)) / more, windows = Array.from({ length: more }, (_, k) => (k % 2 ? disc(0.55, at(k), 1.85, 16) : arch(1.25, 1.5, at(k), 1.05, 0.55, 10))), door = arch(1.2, 2.3, -w / 2 + 1.5, 0.02, 0.55, 10);
  b.at([0, 0, -2.6], 0, () => b.slab(arch(w, h, 0, 0, Math.min(w * 0.42, h * 0.62), 18), 2.9, { color: hue, bevel: 0.14 }, [door, ...windows]));
  b.at([0, 0, 0.02], 0, () => { for (const outline of windows) parts.glazing(b, outline, { bars: [2, 2], lit: b.random() < 0.6 ? 1 : 0.2, frame: accent }); });
  b.at([-w / 2 + 1.5, 0, 0], 0, () => b.slab(arch(1.2, 2.3, 0, 0.02, 0.55, 10), 0.08, { color: accent, kind: 'wood', bevel: 0.02 }));
  if (!balcony) return;
  b.at([0, -0.35, 0.9], 0, () => b.box(w + 0.6, 0.35, 2.6, { color: hue, bevel: 0.08 }, 0.5));
  b.at([0, 0, 2.1], 0, () => parts.railing(b, w + 0.3));
  b.at([w * 0.2, 0, 1.75], 0, () => parts.bed(b, w * 0.5, 0.5, 1.2));
  if (b.random() < 0.6) b.at([0, h - 0.6, 0.3], 0, () => parts.awning(b, w * 0.7, 1.5, 0.55, accent, P.chalk));
}

/** The front of a retaining wall, `w` long and `h` high: tall niches, a painted sun. At z = 0, looking along +z. */
export function bastion(b: Builder, w: number, h: number, look: { hue?: number; niches?: number; fan?: boolean } = {}): void {
  const { hue = P.cream, niches = Math.round(w / 8), fan = false } = look, holes = fan ? [] : Array.from({ length: niches }, (_, k) => arch(Math.min(4.6, w / niches - 2.4), h * 0.62, ((k + 0.5) / niches - 0.5) * w, h * 0.12, 2.2, 14));
  b.at([0, 0, -1.4], 0, () => { b.slab(rectangle(w, h, 0, 0, h / 2), 1.4, { color: hue, bevel: 0.08 }, holes); b.at([0, 0, -0.2], 0, () => b.slab(rectangle(w - 0.4, h - 0.4, 0, 0, h / 2), 0.25, { color: P.adobe, wear: 0.2, front: true })); });
  b.at([0, h - 0.5, -0.5], 0, () => b.box(w + 0.05, 0.5, 1.5, { color: P.stone, kind: 'stone', bevel: 0.06 }));
  if (fan) b.at([0, h * 0.24, 0.02], 0, () => parts.mark(b, 'fan', Math.min(w * 0.42, h * 0.62), P.red));
}

/** Its cup opens like a parasol, ribbed, over a slender foot. */
export function parasol(b: Builder, tall: number, r: number, tint: number = P.turquoise): void {
  b.lathe([[r * 0.24, 0], [r * 0.14, tall * 0.06], [r * 0.09, tall * 0.4], [r * 0.12, tall * 0.72], [r * 0.3, tall * 0.88], [r * 0.34, tall * 0.9]], 16, { color: P.chalk });
  const side: P2[] = [[r * 0.2, tall * 0.84], [r * 0.5, tall * 0.88], [r * 0.82, tall * 0.96], [r, tall * 1.04]];
  b.lathe([...side, [r * 0.98, tall * 1.05], [r * 0.8, tall * 0.985], [r * 0.48, tall * 0.91], [0, tall * 0.88]], 28, { color: tint, kind: 'metal', wear: 0.14 });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.2832; b.tube(side.map(([p, y]) => [Math.sin(a) * p, y - 0.04, Math.cos(a) * p] as P3), 0.05 + r * 0.008, 5, { color: P.rust, kind: 'metal', ghost: true }, false); }
  for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.2832; b.tube([[Math.sin(a) * r * 0.1, tall * 0.62, Math.cos(a) * r * 0.1], [Math.sin(a) * r * 0.62, tall * 0.9, Math.cos(a) * r * 0.62]], 0.09, 5, { color: P.chalk, ghost: true }); }
}
/** Round arches over the void, along x, `long` in all, its top at y = 0. `feet`: how far down it stands. */
export function arches(b: Builder, long: number, wide: number, count: number, feet: number, look: { pier?: number; crown?: number; hue?: number; rise?: number } = {}): void {
  const { pier = 10, crown = 6, hue = P.cream, rise } = look, bay = long / count, open = bay - pier;
  b.at([0, -feet, -wide / 2], 0, () => b.slab(rectangle(long, feet, 0, 0, feet / 2), wide, { color: hue, bevel: 0.25 }, Array.from({ length: count }, (_, k) => arch(open, feet - crown + 0.4, (k + 0.5) * bay - long / 2, -0.4 + 0.41, rise ?? open / 2, 22))));
  // A string course and the feet, wider than what they bear.
  for (const s of [-1, 1]) b.at([0, -crown * 0.42, s * (wide / 2)], 0, () => b.box(long, 0.7, 0.9, { color: P.chalk, bevel: 0.1 }));
  for (let k = 1; k < count; k++) b.at([k * bay - long / 2, -feet, 0], 0, () => { b.box(pier * 1.35, feet * 0.09, wide + pier * 0.35, { color: P.stone, kind: 'stone', bevel: 0.2 }); b.at([0, feet * 0.09, 0], 0, () => b.box(pier * 1.16, feet * 0.03, wide + pier * 0.16, { color: hue, bevel: 0.2 })); });
}
/** A lattice tower for a lift, `h` high, open on every side. */
export function liftShaft(b: Builder, h: number, w = 3.4): void {
  const half = w / 2, iron = { color: P.brick, kind: 'metal', wear: 0.2 } as const, steps = Math.round(h / 3.4);
  for (const x of [-half, half]) for (const z of [-half, half]) b.at([x, 0, z], 0, () => b.box(0.28, h + 3.4, 0.28, { ...iron, bevel: 0.03 }));
  for (let k = 0; k <= steps; k++) for (let s = 0; s < 4; s++) b.at([0, (k * h) / steps, 0], (s * Math.PI) / 2, () => { if (k || s % 2) b.tube([[-half, 0, half], [half, 0, half]], 0.07, 5, { ...iron, ghost: true }); if (k < steps && k && !(k === steps - 1)) b.tube([[k % 2 ? -half : half, 0, half], [k % 2 ? half : -half, h / steps, half]], 0.045, 5, { ...iron, ghost: true }); });
  b.at([0, h + 3.4, 0], 0, () => { b.box(w + 0.9, 0.3, w + 0.9, { color: P.red, kind: 'metal', bevel: 0.05 }); b.at([0, 0.9, -0.12], 0, () => b.slab(disc(0.8, 0, 0, 20), 0.24, { color: P.rust, kind: 'metal' }, [disc(0.55, 0, 0, 20)])); });
}
/** The cabin that goes in it. */
export function cage(b: Builder, w = 3): void {
  b.box(w, 0.08, w, { color: P.wood, kind: 'wood', ghost: true });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([(x * w) / 2.06, 0, (z * w) / 2.06], 0, () => b.box(0.09, 2.6, 0.09, { color: P.gold, kind: 'metal', ghost: true }));
  for (let s = 0; s < 4; s++) b.at([0, 0, 0], (s * Math.PI) / 2, () => b.at([0, 0, w / 2.06], 0, () => { for (const y of [0.5, 0.95]) b.at([0, y, 0], 0, () => b.box(w * 0.97, 0.05, 0.05, { color: P.gold, kind: 'metal', ghost: true })); }));
  b.at([0, 2.6, 0], 0, () => b.box(w * 1.05, 0.12, w * 1.05, { color: P.turquoise, kind: 'metal', ghost: true }));
}
