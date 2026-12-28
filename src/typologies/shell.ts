import * as THREE from 'three';
import { tinted, type Adobe, type Body, type Hole } from '../architecture/clay/masonry';
import { archway, ellipsoid, fuse, rect, round, type Shape } from '../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../architecture/mesh';
import { boards, door, foliage, HUE, pot, sash } from '../quarter/fittings';
import { archStones } from '../quarter/parts-C';
import { walls } from '../quarter/parts-b';
import type { Own } from './design';

/** What the houses where many live have in common: the big house, the tenement, the hotel, the saloon. */
const TAU = Math.PI * 2;
interface Spot { at: P3; yaw?: number }
export interface Pane extends Spot {
  w?: number; h?: number; top?: 'arch' | 'lintel' | 'round' | 'plain'; deep?: number; frame?: boolean;
  /** Its two leaves of wood, folded on the wall. */
  leaves?: boolean;
  /** Those leaves drawn to: somebody sleeps. */
  shut?: boolean;
  sill?: boolean;
  /** Richness from which a pot stands there. */
  pot?: number;
  lit?: number;
  /** No glass: one sees the room, its lamp, and a curtain that the draught has pulled out. */
  open?: number | true;
  /** A long box of earth under it, from that richness. */
  box?: number;
  color?: number;
  /** Stones round its arch. */
  stones?: boolean;
}
export interface Way extends Spot { w?: number; h?: number; top?: 'arch' | 'lintel' | 'plain'; deep?: number; color?: number; ajar?: number; frame?: boolean; stones?: boolean; pane?: boolean }

/** As far as somebody's arm goes with a brush, about (x, y): its edge is the edge of the gesture. */
export const reach = (x: number, y: number, z: number, rx: number, ry: number, seed: number, deep = 1.4): Shape => fuse(0.12, ellipsoid(rx, ry, deep).at(x, y, z), ellipsoid(rx * 0.62, ry * 0.8, deep).at(x + rx * 0.42, y - ry * 0.14, z)).uneven(0.1, 0.32, seed, 3);

/** `Front` (front.ts) for walls that several hands have painted: the same grammar, coats over the plaster, rooms one sees into. */
export class Shell {
  private readonly holes: NonNullable<Adobe['holes']> = [];
  private readonly later: (() => void)[] = [];
  private readonly coats: { in: Shape; look: Look }[] = [];
  constructor(private readonly b: Builder, private readonly own: Own) {}

  hole(hole: Hole & Spot): this { this.holes.push(hole); return this; }
  /** Paint over the plaster; the first one said wins. */
  coat(shape: Shape, look: Look): this { this.coats.push({ in: shape, look }); return this; }

  window({ at, yaw = 0, w = 0.6, h = 0.8, top = 'lintel', deep = 0.28, frame = false, leaves = false, shut = false, sill: ledge = true, pot: from = 0.55, lit = 0.55, open, box: earth, color, stones = false }: Pane): this {
    const { b, own } = this, { dress, alive, design: { wear } } = own, flat = top === 'round' ? round(w / 2, 0, w / 2) : top === 'arch' ? archway(w, h) : rect(w, h, 0, h / 2, 0.05), high = top === 'round' ? w : h, paint = color ?? dress.door, air = open !== undefined && alive;
    this.holes.push({ flat, at, yaw, deep: air ? 0.85 : deep, flare: 0.08, frame: frame ? [0.1, 0.05] : undefined });
    this.later.push(() => b.at(at, yaw, () => {
      if (air) b.apart(() => this.room(w, high, typeof open === 'number' ? open : dress.cloth[1]));
      else if (Math.abs(yaw) > 3 || w < 0.4) b.at([0, 0, -deep + 0.02], 0, () => casement(b, w + 0.04, high + 0.04, top === 'arch', top === 'round', paint, alive ? lit : 0));
      else b.at([0, 0, -deep + 0.02], 0, () => sash(b, w + 0.04, high + 0.04, { round: top === 'round' ? 1 : 0, frame: paint, lit: alive ? lit : 0 }));
      if (stones) archStones(b, w, h, w / 2 - 0.001, { tall: 0.17, deep: 0.16, out: 0.05, each: 0.22, look: { color: dress.foot, kind: 'terracotta' } });
      if (top === 'lintel') bar(b, [-w / 2 - 0.18, h + 0.07, 0.0], [w / 2 + 0.18, h + 0.06 + b.between(-0.02, 0.02), 0.0], 0.16, 0.15, own.wood);
      if (ledge && top !== 'round') b.at([0, -0.1, -0.07], 0, () => slabs(b, w + 0.26, 0.1, 0.42, { color: dress.foot, kind: 'terracotta' }, 0.42));
      own.lived(b, () => {
        if (shut) blinds(b, w, h, paint, [Math.PI - 0.05, Math.PI - b.between(0.02, 0.3)]); else if (leaves) blinds(b, w, h, paint, [b.between(0.05, 0.45), b.between(0.05, 0.45)]);
        if (earth !== undefined) own.extra(b, earth, () => b.at([0, 0.0, 0.2], 0, () => planter(b, w + 0.16, own.dress.foot)));
        else if (ledge) own.extra(b, from, () => b.at([b.between(-0.14, 0.14), 0, 0.15], 0, () => pot(b, 0.1, 0.15, tinted(b, HUE.tile, 0.1), b.pick(['flower', 'herb', 'flower', 'agave']))));
      }, () => {
        // Boarded when they left; one leaf still hangs by its lower hinge.
        if (b.random() < 0.6) for (let k = 0; k < 2 + Math.round(b.random()); k++) { const y = high * (0.22 + 0.3 * k), lean = b.between(-0.2, 0.2); bar(b, [-w / 2 - 0.12, y - lean * 0.3, 0.05], [w / 2 + 0.12, y + lean * 0.3, 0.06], 0.13, 0.035, { color: HUE.grey, kind: 'wood', wear: 0.3 }); }
        else if (leaves) b.at([w / 2 + 0.05, 0, 0.05], 0, () => b.at([w * 0.22, -0.08, 0], 0.15, () => boards(b, w / 2, h, { color: paint, kind: 'wood', wear: 0.35 + wear * 0.2 }, { bars: false, thick: 0.035 }), 0, -0.22));
      });
    }));
    return this;
  }
  /** What is seen through an open window: a leaf pushed back, a shelf, a lamp, a curtain that is half outside. */
  private room(w: number, h: number, cloth: number): void {
    const { b, own } = this, frame: Look = { color: own.dress.door, kind: 'wood', wear: 0.2, bevel: 0.012, soft: true, ghost: true };
    for (const s of [-1, 1]) b.at([s * (w / 2 - 0.01), 0.03, -0.24], s * b.between(1.05, 1.35), () => b.at([-s * w * 0.22, 0, 0], 0, () => { b.at([0, h * 0.48, 0], 0, () => { b.slab([[-w * 0.22, -h * 0.46], [w * 0.22, -h * 0.46], [w * 0.22, h * 0.46], [-w * 0.22, h * 0.46]], 0.04, frame, [[[-w * 0.22 + 0.05, -h * 0.46 + 0.06], [w * 0.22 - 0.05, -h * 0.46 + 0.06], [w * 0.22 - 0.05, h * 0.46 - 0.06], [-w * 0.22 + 0.05, h * 0.46 - 0.06]]]); b.slab([[-w * 0.18, -h * 0.42], [w * 0.18, -h * 0.42], [w * 0.18, h * 0.42], [-w * 0.18, h * 0.42]], 0.01, { color: HUE.glass, kind: 'glass', glow: 0.3, ghost: true, bevel: 0 }); }); }));
    b.at([0, h * 0.42, -0.78], 0, () => { b.box(w * 0.8, 0.035, 0.12, { color: HUE.wood, kind: 'wood', bevel: 0.008, ghost: true }); for (let k = 0; k < 3; k++) b.at([(k - 1) * w * 0.25, 0.035, 0], 0, () => b.lathe([[0.035, 0], [0.05, 0.05], [0.03, 0.12], [0.036, 0.14], [0, 0.14]], 9, { color: b.pick([0x9a5a40, 0x56697f, 0xb98a52, 0x7d8a5a]), kind: 'terracotta', ghost: true })); });
    const side = b.random() < 0.5 ? -1 : 1, phase = b.random() * 6, blow = b.between(0.1, 0.26);
    b.sheet((u, v) => { const x = side * (w / 2 - 0.02 - u * w * (0.42 + 0.12 * v)); return [x, h * 0.96 - v * h * 1.02, -0.12 + blow * v * v + 0.022 * Math.sin(u * 13 + phase) * (0.4 + v)]; }, 9, 8, 0.012, { color: cloth, kind: 'cloth', wear: 0.08, ghost: true });
    b.tube([[-w / 2, h * 0.97, -0.13], [w / 2, h * 0.97, -0.13]], 0.012, 5, { color: HUE.wood, kind: 'wood', ghost: true });
    b.at([side * w * -0.12, h * 0.8, -0.5], 0, () => b.lathe([[0, -0.06], [0.05, -0.045], [0.06, 0], [0.03, 0.05], [0, 0.06]], 9, { color: HUE.light, kind: 'lamp', glow: 0.7, ghost: true }));
    b.lamp([0, h * 0.7, -0.35], 2.6, 0.5);
  }
  door({ at, yaw = 0, w = 0.82, h = 1.9, top = 'arch', deep = 0.34, color, ajar, frame = false, stones = false, pane = false }: Way): this {
    const { b, own } = this, { dress, alive } = own;
    this.holes.push({ flat: top === 'arch' ? archway(w, h) : rect(w, h + 0.1, 0, h / 2 - 0.05, 0.03), at: [at[0], at[1] + 0.01, at[2]], yaw, deep, flare: 0.05, frame: frame ? [0.14, 0.06] : undefined });
    this.later.push(() => b.at([at[0], at[1] + 0.02, at[2]], yaw, () => {
      b.at([0, 0, -deep + 0.03], 0, () => door(b, w - 0.04, h - 0.02, color ?? dress.door, { arch: top === 'arch' ? w / 2 : 0, frame: dress.wood, ajar: ajar ?? (alive ? 0 : 0.35), pane }));
      if (top === 'lintel') bar(b, [-w / 2 - 0.24, h + 0.08, 0.0], [w / 2 + 0.24, h + 0.1, 0.0], 0.2, 0.17, own.wood);
      if (stones) archStones(b, w, h, w / 2 - 0.001, { tall: 0.22, deep: 0.2, out: 0.06, each: 0.27, look: { color: dress.foot, kind: 'terracotta' } });
    }));
    return this;
  }
  /** Drawn once the wall stands. */
  then(draw: () => void): this { this.later.push(draw); return this; }
  /** `up`: heights where rain gets in, a floor or a terrace, with x and z of the face. */
  raise(bodies: Body[], more: Partial<Adobe> = {}): void {
    const { b, own } = this, { wear, floors } = own.design, scars: NonNullable<Adobe['scars']> = [];
    for (const [k, { w, h, d, at = [0, 0, 0], yaw = 0 }] of bodies.entries()) if (!yaw && wear > 0.08) for (let n = 0; n < Math.round(wear * 3 + (k ? -0.3 : 0.5)); n++) b.apart(() => {
      const low = n % 2 === 0 && at[1] < 0.5, side = b.random() < 0.5 ? -1 : 1;
      scars.push({ at: [at[0] + side * w * b.between(0.32, 0.5), at[1] + (low ? b.between(0.2, 0.7) : h - b.between(0.15, 0.6)), at[2] + d / 2], size: b.between(0.45, 0.8) * (0.7 + wear), tall: b.between(0.5, 1) });
    });
    walls(b, { look: own.wall, foot: { h: 0.42, look: own.foot, out: 0.05 }, reveal: own.inside, soft: 0.07, chips: 2 + Math.round(wear * 6), cell: 0.078 + 0.006 * floors, bodies, holes: this.holes, scars: [...scars, ...(more.scars ?? [])], ...Object.fromEntries(Object.entries(more).filter(([key]) => key !== 'scars')) }, this.coats);
    for (const draw of this.later) draw();
  }
}

// --- Cheap pieces: what a tall front repeats ------------------------------------------------------------------------

/** A squared piece of wood from a point to another, hewn: a tenth of the triangles of `timber`. */
export function bar(b: Builder, from: P3, to: P3, w = 0.12, h = w, look: Look = { color: HUE.wood, kind: 'wood' }): void {
  const [x, y, z] = from, dx = to[0] - x, dy = to[1] - y, dz = to[2] - z, long = Math.hypot(dx, dy, dz), flat = Math.hypot(dx, dz);
  b.at(from, flat > 1e-3 ? Math.atan2(dx, dz) : 0, () => b.at([0, -h / 2, long / 2], 0, () => b.box(w, h, long, { ...look, color: tinted(b, look.color, 0.09), bevel: Math.min(0.022, w * 0.22, h * 0.22) }), 0, b.between(-0.02, 0.02)), -Math.atan2(dy, flat));
}
/** A frame, a pane, a cross: what a small window or one of the yard needs. */
export function casement(b: Builder, w: number, h: number, arch: boolean, disc: boolean, color: number, lit: number): void {
  const line = (q: number): [number, number][] => (disc ? Array.from({ length: 14 }, (_, k) => [Math.cos((k / 14) * TAU) * (w / 2 - q), h / 2 + Math.sin((k / 14) * TAU) * (h / 2 - q)]) : arch ? [[-w / 2 + q, q], [w / 2 - q, q], ...Array.from({ length: 9 }, (_, k): [number, number] => [Math.cos((k / 8) * Math.PI) * (w / 2 - q), h - w / 2 + Math.sin((k / 8) * Math.PI) * (w / 2 - q)])] : [[-w / 2 + q, q], [w / 2 - q, q], [w / 2 - q, h - q], [-w / 2 + q, h - q]]), wood: Look = { color, kind: 'wood', wear: 0.2, bevel: 0, ghost: true };
  b.slab(line(0), 0.05, wood, [line(0.045)]); b.at([0, 0, -0.012], 0, () => b.slab(line(0.03), 0.01, { color: HUE.glass, kind: 'glass', glow: lit, bevel: 0, ghost: true }));
  b.box(0.028, h - 0.04, 0.035, wood); b.at([0, h * 0.5, 0], 0, () => b.box(w - 0.04, 0.028, 0.035, wood));
}
/** Two louvred leaves either side of a window whose foot is the origin, each turned on its hinge by `open` (0: on the wall, pi: drawn to). */
export function blinds(b: Builder, w: number, h: number, color: number, open: [number, number] = [0.1, 0.2]): void {
  const own = w / 2, rows = Math.round(h / 0.1), tall = h - 0.12;
  for (const s of [-1, 1]) b.at([s * (w / 2 + 0.03), 0, 0.03], -s * open[s < 0 ? 0 : 1], () => b.at([(s * w) / 4 + s * 0.02, h / 2, 0], 0, () => {
    const look: Look = { color: tinted(b, color, 0.05), kind: 'wood', wear: 0.25, ghost: true };
    for (const e of [-1, 1]) { b.at([e * (own / 2 - 0.028), -h / 2, 0], 0, () => b.box(0.056, h, 0.042, { ...look, bevel: 0.008 })); b.at([0, e * (h / 2 - 0.03) - 0.03, 0], 0, () => b.box(own - 0.1, 0.06, 0.036, { ...look, bevel: 0.008 })); }
    b.sheet((u, v) => { const k = v * rows; return [(u - 0.5) * (own - 0.1), (v - 0.5) * tall, 0.012 - 0.024 * (Math.round(k * 2) % 2)]; }, 1, rows * 2, 0.006, { ...look, soft: false });
  }));
}
/** Corrugated tin from y = 0 at its back down along +z, with a corner that has curled up. */
export function sheeting(b: Builder, w: number, run: number, drop: number, color: number, wave = 0.16): void {
  const curl = b.between(0.02, 0.07), bend = b.between(-0.02, 0.05), n = Math.round(w / wave);
  b.sheet((u, v) => [(0.5 - u) * w, -drop * v + (Math.round(u * n * 4) % 4 === 1 ? 0.02 : Math.round(u * n * 4) % 4 === 3 ? -0.02 : 0) + bend * Math.sin(v * 3.1) + curl * v ** 6 * Math.sin(u * 4), run * v], n * 4, 3, 0.01, { color, kind: 'metal', wear: 0.4, ghost: true }, { color: 0x6a4433, kind: 'metal', wear: 0.4 });
}
/** A cobalt pipe through its points, its elbows round, straps where it runs along something. */
export function pipe(b: Builder, points: readonly P3[], r = 0.055, color: number = HUE.water): void {
  b.tube(points.length > 2 ? points.flatMap((p, k): P3[] => { const a = points[k - 1], c = points[k + 1]; if (!a || !c) return [[...p]]; const near = (q: P3): P3 => { const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), t = Math.min(0.45, 0.16 / d); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; }; const m = near(a), n = near(c); return [m, [(m[0] + n[0]) / 4 + p[0] / 2, (m[1] + n[1]) / 4 + p[1] / 2, (m[2] + n[2]) / 4 + p[2] / 2], n]; }) : [...points], r, 9, { color, kind: 'metal', wear: 0.2 });
  points.slice(1).forEach((q, k) => { const p = points[k], long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (long < 1) return; const n = Math.max(1, Math.round(long / 1.8)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, e = 0.03 / long, on = (s: number): P3 => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s]; b.tube([on(t - e), on(t + e)], r * 1.35, 9, { color: HUE.brass, kind: 'metal', wear: 0.2, ghost: true }); } });
}

/** A stone or a tile, set by hand, standing on y = 0: for steps and copings, thirty of which cost one of `stone`. */
export function block(b: Builder, w: number, h: number, d: number, look: Look, loose = 0.012): void {
  b.at([b.between(-loose, loose), b.between(-loose, loose) * 0.5, b.between(-loose, loose)], b.between(-loose, loose) * 1.5, () => b.box(w, h, d, { ...look, color: tinted(b, look.color, 0.08), bevel: Math.min(0.035, h * 0.3) }), 0, b.between(-loose, loose));
}
/** Blocks side by side along x, centred, none as long as the next. */
export function slabs(b: Builder, long: number, h: number, d: number, look: Look, each = 0.55): void {
  const n = Math.max(1, Math.round(long / each)), cuts = Array.from({ length: n + 1 }, (_, k) => (k / n - 0.5) * long + (k && k < n ? b.between(-0.12, 0.12) * (long / n) : 0));
  for (let k = 0; k < n; k++) b.at([(cuts[k] + cuts[k + 1]) / 2, 0, 0], 0, () => block(b, cuts[k + 1] - cuts[k] - 0.014, h * b.between(0.92, 1.1), d * b.between(0.96, 1.04), look));
}
/** Ends of beams out of a wall whose face is at z = 0, along x, centred: one of them has been sawn. */
export function stubs(b: Builder, w: number, count: number, out = 0.36, r = 0.085, color: number = HUE.dark): void {
  const sawn = Math.floor(b.random() * count);
  for (let k = 0; k < count; k++) { const x = ((k + 0.5) / count - 0.5) * w + b.between(-0.04, 0.04), long = k === sawn ? 0.08 : out * b.between(0.8, 1.15), own = r * b.between(0.88, 1.12), lean = b.between(-0.03, 0.03); b.tube([[x, 0, -0.12], [x, 0, long - 0.02], [x, lean, long]], (t) => own * (t > 0.9 ? 0.86 : 1), 9, { color: tinted(b, color, 0.12), kind: 'wood', wear: 0.2, ghost: true }); }
}

// --- Hardware ------------------------------------------------------------------------------------------------------

/** A trough of fired clay under a window, its painted teeth, what overflows from it. */
export function planter(b: Builder, w: number, color: number, flower = 0.35): void {
  const d = 0.13, form = (t: number): [number, number] => [[-d, 0.0], [-d * 0.8, -0.2], [d * 0.8, -0.2], [d * 1.05, 0.02], [d * 0.85, 0.02], [d * 0.7, -0.05]][Math.min(5, Math.round(t * 5))] as [number, number];
  b.sheet((u, v) => { const [z, y] = form(v); return [(u - 0.5) * w * (0.94 + 0.06 * (1 + y * 5)), y, z]; }, 2, 5, 0.02, { color, kind: 'terracotta', wear: 0.15, ghost: true });
  for (const s of [-1, 1]) b.at([s * w * 0.48, -0.1, 0], (s * Math.PI) / 2, () => b.slab([[-d, -0.1], [d, -0.1], [d, 0.12], [-d, 0.1]], 0.02, { color, kind: 'terracotta', ghost: true, bevel: 0.006 }));
  const n = Math.max(3, Math.round(w / 0.2));
  foliage(b, Array.from({ length: n }, (_, k) => ({ at: [((k + 0.5) / n - 0.5) * w * 0.95, 0.04 + b.between(-0.02, 0.05), 0.03] as P3, r: b.between(0.12, 0.17) })), { leaf: 0.095, thick: 1.5, flower });
  for (let k = 0; k < n; k++) { const x = b.between(-0.45, 0.45) * w; for (let j = 0; j < 4; j++) b.blade([x + 0.02 * j, 0.0 - j * 0.08, d + 0.03], b.between(-1, 1), -0.8, 0.1, 0.06, 0.6, HUE.leaf, HUE.young, 2); }
}

/** A round leaf of beaten copper, a hand wide in its middle, that takes the dew: its stalk under it at the origin, ribs, a notch, a rim turned up. Its lip is toward +z. */
export function dish(b: Builder, r: number, { cup = 0.3, tilt = 0.24, color = 0x5fa893, under = 0x7a5a40, ribs = 9 }: { cup?: number; tilt?: number; color?: number; under?: number; ribs?: number } = {}): void {
  // The stalk is not in the middle: more leaf in front than behind.
  const at = (turn: number, t: number, off = 0): P3 => {
    const a = Math.PI + 0.13 + turn * (TAU - 0.26), wide = r * (1 - 0.04 * Math.abs(Math.sin(turn * ribs * Math.PI)) * t) * (1 + 0.18 * Math.cos(a)) * (1 - 0.35 * Math.exp(-(((turn * (1 - turn)) / 0.03) ** 2)) * t), q = wide * t, wave = Math.sin(turn * ribs * TAU + 0.6);
    return [Math.sin(a) * q, cup * r * t ** 2.2 + 0.018 * wave * t * r - tilt * Math.cos(a) * q - 0.12 * r * Math.max(0, Math.cos(a)) * t ** 4 + off, Math.cos(a) * q];
  };
  b.sheet((u, v) => at(1 - u, 0.03 + 0.97 * v), 27, 5, 0.022, { color: tinted(b, color, 0.05), kind: 'copper', wear: 0.2, ghost: true }, { color: under, kind: 'copper' });
  for (let k = 0; k <= ribs; k++) { const turn = Math.min(0.995, Math.max(0.005, k / ribs)); b.tube([0.02, 0.35, 0.7, 0.97].map((t) => at(turn, t, -0.028)), (t) => r * 0.032 * (1 - 0.7 * t), 5, { color: HUE.oxide, kind: 'copper', ghost: true }); }
  b.lathe([[0.02, -0.12], [r * 0.09, -0.05], [r * 0.12, 0.015], [r * 0.05, 0.03], [0, 0.03]], 10, { color: HUE.oxide, kind: 'copper', ghost: true });
}

/** A tank of riveted copper on its stand: plates, hoops, a hat. Stands on y = 0. */
export function boiler(b: Builder, r = 0.42, h = 1.1, color = 0x5fa893): void {
  b.lathe([[0, 0.02], [r * 0.94, 0.02], [r, 0.08], [r * 0.985, h * 0.45], [r, h * 0.9], [r * 0.93, h], [r * 0.45, h * 1.12], [r * 0.16, h * 1.15], [r * 0.14, h * 1.22], [0, h * 1.23]], 24, { color, kind: 'copper', wear: 0.2 });
  for (const t of [0.09, 0.5, 0.9]) b.at([0, h * t, 0], 0, () => { b.lathe([[r * 0.99, -0.035], [r + 0.035, -0.03], [r + 0.035, 0.03], [r * 0.99, 0.035]], 24, { color: HUE.oxide, kind: 'copper', ghost: true }); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; b.at([Math.sin(a) * (r + 0.035), 0, Math.cos(a) * (r + 0.035)], a, () => b.lathe([[0.016, 0], [0.012, 0.01], [0, 0.013]], 6, { color: HUE.brass, kind: 'metal', ghost: true, fine: true }), Math.PI / 2); } });
}

/** A big glazed jar, water to its neck: thrown in two halves, a white wave drawn round it with a finger. */
export function vat(b: Builder, r: number, h: number, water = true, color = 0x35479a): void {
  const at = (t: number): number => r * (0.62 + 0.42 * Math.sin(Math.min(1, t * 1.18) * 2.6) ** 0.9 - 0.18 * t), glaze: Look = { color, kind: 'terracotta', wear: 0.12 };
  b.lathe([...Array.from({ length: 9 }, (_, k): [number, number] => [at(k / 8), (k / 8) * h * 0.92]), [at(1) + 0.045, h * 0.94], [at(1) + 0.05, h], [at(1) - 0.03, h], [at(1) - 0.05, h * 0.86], [0, h * 0.86]], 22, glaze);
  for (const [t, wave] of [[0.4, 0.05], [0.66, 0]] as const) b.tube(Array.from({ length: 33 }, (_, k) => { const a = (k / 32) * TAU, y = t + wave * Math.abs(Math.sin(a * 4)), q = at(y) + 0.003; return [Math.sin(a) * q, y * h * 0.92, Math.cos(a) * q] as P3; }), 0.014, 4, { color: 0xefe6d2, kind: 'plain', ghost: true });
  if (water) b.at([0, h * 0.885, 0], 0, () => b.lathe([[at(1) - 0.04, 0], [0, 0.004]], 14, { color: 0x4f9fa0, kind: 'water' }));
}

/** Two poles that go on into the sky, rungs tied with rope: how one goes from a roof to the next. */
export function ladder(b: Builder, from: P3, to: P3, { w = 0.42, past = 0.8, color = 0x9a7048 }: { w?: number; past?: number; color?: number } = {}): void {
  const a = new THREE.Vector3(...from), way = new THREE.Vector3(...to).sub(a), long = way.length(), side = new THREE.Vector3(way.z, 0, -way.x);
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); way.normalize();
  const on = (t: number, s: number): P3 => { const p = a.clone().addScaledVector(way, t).addScaledVector(side, s * w * (0.56 - 0.12 * (t / long))); return [p.x, p.y, p.z]; };
  for (const s of [-1, 1]) { const top = long + past * b.between(0.75, 1.15); b.tube(curve([on(-0.05, s), on(long * 0.5, s * 1.06), on(top, s * 0.95)], 8), (t) => 0.045 - 0.014 * t, 7, { color: tinted(b, color, 0.08), kind: 'wood', wear: 0.2, ghost: true }); }
  for (let t = 0.24; t < long + 0.12; t += 0.27) { const p = on(t, -1.12), q = on(t + b.between(-0.02, 0.02), 1.12); b.tube([p, q], 0.021, 6, { color: tinted(b, color, 0.12), kind: 'wood', wear: 0.15, ghost: true }); }
}

/** Dry since that summer: a stalk that has lost its head's weight, or not yet. */
export function stalk(b: Builder, h: number, lean = 0.2, head = 0.12): void {
  const turn = b.random() * TAU, x = Math.sin(turn), z = Math.cos(turn), path = curve([[0, 0, 0], [x * lean * 0.3, h * 0.6, z * lean * 0.3], [x * lean, h * 0.95, z * lean], [x * lean * 1.9, h * 0.86, z * lean * 1.9]], 8);
  b.tube(path, (t) => 0.03 - 0.016 * t, 6, { color: 0x8a6f4c, kind: 'wood', ghost: true });
  if (head) b.at(path[path.length - 1], turn, () => b.lathe([[0, -0.03], [head, -0.015], [head * 0.9, 0.03], [0, 0.05]], 10, { color: 0x4f3826, kind: 'straw', ghost: true }), 2.3);
  for (let k = 0; k < 3; k++) { const p = path[2 + k]; b.blade(p, turn + k * 2.2, -0.9, 0.3, 0.12, 0.9, 0x7a5c38, 0xa9865a, 3); }
}

export interface Cabin { w: number; h: number; d: number; colors: readonly number[]; frame?: number; window?: { x: number; y: number; w: number; h: number; open?: number | true; shut?: boolean }; door?: { x: number; color: number }; back?: boolean }
/** A room of planks from three other rooms, its front at z = 0, on y = 0, going back to -d. No roof. */
export function cabin(b: Builder, own: Own, { w, h, d, colors, frame = HUE.dark, window: pane, door: way, back = true }: Cabin): void {
  const wood = (color: number): Look => ({ color: tinted(b, color, 0.1), kind: 'wood', wear: 0.18 + own.design.wear * 0.3, bevel: 0.01, ghost: false }), each = 0.23;
  const wall = (long: number, gap?: { x: number; y: number; w: number; h: number }) => {
    const n = Math.max(3, Math.round(long / each)), one = long / n;
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5) * one - long / 2, color = colors[Math.floor(b.random() ** 1.6 * colors.length)], lift = b.between(-0.05, 0.03), out = b.between(-0.012, 0.012);
      const piece = (y0: number, y1: number) => { if (y1 - y0 > 0.05) b.at([x, y0, out], 0, () => b.box(one - 0.012, y1 - y0, 0.045, wood(color)), 0, b.between(-0.006, 0.006)); };
      if (gap && x + one * 0.5 > gap.x - gap.w / 2 + 0.03 && x - one * 0.5 < gap.x + gap.w / 2 - 0.03) { piece(lift, gap.y); piece(gap.y + gap.h, h); } else piece(lift, h);
    }
  };
  const hole = pane ?? (way ? { x: way.x, y: 0, w: 0.84, h: 1.9 } : undefined);
  wall(w, hole);
  for (const s of [-1, 1]) b.at([s * (w / 2 - 0.02), 0, -d / 2], (s * Math.PI) / 2, () => wall(d));
  if (back) b.at([0, 0, -d], 0, () => b.box(w, h, 0.05, wood(colors[0])));
  // What holds it, seen: four posts, two rails, a floor on its beams.
  for (const s of [-1, 1]) for (const z of [0.02, -d - 0.02]) bar(b, [s * (w / 2 + 0.01), -0.12, z], [s * (w / 2 + 0.01), h + 0.02, z], 0.13, 0.13, wood(frame));
  b.at([0, -0.14, 0.05], 0, () => b.box(w + 0.24, 0.14, 0.15, wood(frame))); b.at([0, h - 0.06, 0.05], 0, () => b.box(w + 0.2, 0.12, 0.13, wood(frame)));
  b.at([0, -0.08, -d / 2], 0, () => b.box(w, 0.08, d, wood(frame)));
  if (pane) b.at([pane.x, pane.y, 0], 0, () => {
    const { w: a, h: c, open, shut } = pane, paint = own.dress.door;
    for (const s of [-1, 1]) b.at([s * (a / 2 + 0.03), -0.05, 0.03], 0, () => b.box(0.08, c + 0.1, 0.09, wood(paint)));
    b.at([0, c, 0.03], 0, () => b.box(a + 0.2, 0.09, 0.11, wood(paint))); b.at([0, -0.09, 0.07], 0, () => b.box(a + 0.26, 0.07, 0.22, wood(paint)));
    if (open !== undefined && own.alive) {
      const cloth = typeof open === 'number' ? open : own.dress.cloth[1], side = b.random() < 0.5 ? -1 : 1;
      b.at([0, 0, -0.9], 0, () => b.box(a + 0.5, c, 0.02, { color: 0x9a6a42, kind: 'wood', ghost: true })); b.lamp([0, c * 0.8, -0.35], 2.4, 0.5);
      b.at([side * -a * 0.15, c * 0.78, -0.5], 0, () => b.lathe([[0, -0.06], [0.05, -0.045], [0.06, 0], [0.03, 0.05], [0, 0.06]], 9, { color: HUE.light, kind: 'lamp', glow: 0.7, ghost: true }));
      b.sheet((u, v) => [side * (a / 2 - 0.02 - u * a * 0.46), c * 0.98 - v * c * 1.05, -0.04 + 0.16 * v * v + 0.02 * Math.sin(u * 13) * (0.4 + v)], 9, 7, 0.012, { color: cloth, kind: 'cloth', wear: 0.08, ghost: true });
    } else b.at([0, 0, -0.03], 0, () => sash(b, a, c, { frame: paint, lit: own.alive ? 0.55 : 0 }));
    if (shut && own.alive) blinds(b, a, c, paint, [Math.PI - 0.03, Math.PI - 0.12]);
  });
  if (way) b.at([way.x, 0.0, -0.03], 0, () => door(b, 0.8, 1.88, way.color, { arch: 0, frame, ajar: own.alive ? 0 : 0.4 }));
}
/** Treads between two strings, straight from a floor to the next: a miller's stair, one rail for the hand. */
export function flight(b: Builder, from: P3, to: P3, wide: number, look: Look, rail = 1): void {
  const [x0, y0, z0] = from, [x1, y1, z1] = to, n = Math.max(3, Math.round((y1 - y0) / 0.23)), long = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / long, uz = (z1 - z0) / long, side = (s: number, q: P3): P3 => [q[0] - uz * s, q[1], q[2] + ux * s];
  for (const s of [-1, 1]) bar(b, side((s * wide) / 2, [x0, y0 - 0.04, z0]), side((s * wide) / 2, [x1, y1 - 0.06, z1]), 0.06, 0.24, look);
  for (let k = 1; k < n; k++) { const t = k / n; b.at([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 0.02, z0 + (z1 - z0) * t], Math.atan2(ux, uz), () => b.box(wide - 0.05, 0.045, 0.27, { ...look, color: tinted(b, look.color, 0.12), bevel: 0.01 }), 0, b.between(-0.015, 0.015)); }
  if (rail) { const at = (t: number, up: number): P3 => side((rail * wide) / 2, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + up, z0 + (z1 - z0) * t]); for (const t of [0.04, 0.5, 0.96]) b.tube([at(t, 0), at(t, 0.86)], 0.024, 6, look); b.tube([at(0.0, 0.84), at(0.5, 0.82), at(1.0, 0.86)], 0.03, 7, { ...look, wear: 0.05 }); }
}

// --- What money puts before a wall --------------------------------------------------------------------------------

/** Bars and their spears from x = 0 to `w`, on y = 0. `twist`: every other bar has been turned by the smith. */
export function grille(b: Builder, w: number, h: number, { color = 0x2a2d36, tip = 0xc9a24a, each = 0.15, wear = 0.03 }: { color?: number; tip?: number; each?: number; wear?: number } = {}): void {
  const iron: Look = { color, kind: 'metal', wear, ghost: true }, n = Math.max(2, Math.round(w / each));
  for (const y of [0.1, h * 0.78]) b.at([w / 2, y, 0], 0, () => b.box(w, 0.035, 0.05, { ...iron, bevel: 0.006 }));
  for (let k = 0; k <= n; k++) { const x = (k / n) * w, tall = h * (k % 2 ? 0.94 : 1.04); b.tube([[x, 0, 0], [x, tall, 0]], 0.013, 5, iron); b.at([x, tall - 0.01, 0], 0, () => b.lathe([[0.012, 0], [0.034, 0.035], [0.02, 0.075], [0, 0.14]], 5, { color: tip, kind: 'metal', wear: wear * 2, ghost: true })); }
}
/** A drum, its foot and its head of cut stone. */
export function column(b: Builder, h: number, r: number, look: Look): void {
  const foot = r * 1.5; b.box(foot * 2, 0.12, foot * 2, { ...look, bevel: 0.02 });
  b.lathe([[r * 1.35, 0.12], [r * 1.38, 0.18], [r * 1.05, 0.24], [r, 0.3], [r * 1.02, h * 0.45], [r * 0.88, h - 0.3], [r * 1.02, h - 0.28], [r * 1.02, h - 0.23], [r * 0.9, h - 0.21], [r * 1.4, h - 0.1], [0, h - 0.1]], 14, look);
  b.at([0, h - 0.11, 0], 0, () => b.box(foot * 2.1, 0.11, foot * 2.1, { ...look, bevel: 0.02 }));
}
/** A basin of stone and its cup on a stem; `flow`: the water falls from the cup, all day. */
export function jet(b: Builder, r: number, look: Look, water: 'runs' | 'dry' = 'runs'): void {
  b.lathe([[r * 0.96, 0], [r, 0.05], [r * 0.93, 0.14], [r * 0.95, 0.36], [r * 1.06, 0.42], [r * 1.07, 0.52], [r * 0.99, 0.55], [r * 0.86, 0.53], [r * 0.84, 0.2], [0, 0.2]], 22, look);
  b.lathe([[r * 0.26, 0.2], [r * 0.2, 0.3], [r * 0.12, 0.45], [r * 0.17, 0.75], [r * 0.1, 0.95], [r * 0.16, 1.08], [r * 0.44, 1.2], [r * 0.52, 1.31], [r * 0.48, 1.34], [r * 0.38, 1.27], [r * 0.09, 1.24], [r * 0.12, 1.42], [r * 0.05, 1.5], [0, 1.58]], 16, look);
  if (water !== 'runs') { b.at([0, 0.2, 0], 0, () => b.lathe([[r * 0.83, 0], [r * 0.4, 0.05], [0, 0.06]], 16, { color: 0xc4ab8a, kind: 'sand' })); return; }
  const wet: Look = { color: 0x5fb3b0, kind: 'water', ghost: true };
  b.at([0, 0.44, 0], 0, () => b.lathe([[r * 0.86, 0], [0, 0.004]], 20, wet)); b.at([0, 1.3, 0], 0, () => b.lathe([[r * 0.45, 0], [r * 0.1, 0.005]], 16, wet));
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + b.between(-0.15, 0.15), far = r * b.between(0.6, 0.68); b.tube(curve([[Math.sin(a) * r * 0.49, 1.33, Math.cos(a) * r * 0.49], [Math.sin(a) * r * 0.58, 1.22, Math.cos(a) * r * 0.58], [Math.sin(a) * far, 0.44, Math.cos(a) * far]], 6), (t) => 0.016 - 0.006 * t, 5, { color: 0xbfe6e0, kind: 'water', ghost: true }); }
  for (let k = 0; k < 5; k++) { const a = k * 1.26; b.tube(curve([[0, 1.55, 0], [Math.sin(a) * 0.05, 1.85 - 0.04 * (k % 2), Math.cos(a) * 0.05], [Math.sin(a) * r * 0.3, 1.32, Math.cos(a) * r * 0.3]], 7), 0.01, 5, { color: 0xbfe6e0, kind: 'water', ghost: true }); }
}
/** One who has just come from the barber: a stem, one ball or two, not a leaf that passes. Stands in its box. */
export function clipped(b: Builder, h: number, r: number, box: number, balls = 1, alive = true): void {
  b.lathe([[0.02, 0], [r * 0.62, 0], [r * 0.78, r * 0.9], [r * 0.86, r * 0.92], [r * 0.86, r * 1.05], [r * 0.7, r * 1.05], [0, r * 0.98]], 4, { color: box, kind: 'wood', wear: 0.1 });
  b.tube([[0, r, 0], [0.01, h * 0.6, 0], [0, h, 0]], 0.028, 6, { color: 0x6a4a34, kind: 'wood', ghost: true });
  if (!alive) { for (let k = 0; k < 7; k++) { const a = k * 2.4; b.tube([[0, h * (0.72 + 0.04 * k), 0], [Math.sin(a) * r * 0.8, h * (0.8 + 0.05 * k), Math.cos(a) * r * 0.8]], 0.01, 4, { color: 0x7a5f48, kind: 'wood', ghost: true }); } return; }
  for (let k = 0; k < balls; k++) { const q = r * (1 - 0.28 * k), y = h + k * r * 1.45; b.at([0, y, 0], 0, () => b.lathe(Array.from({ length: 7 }, (_, i): [number, number] => [q * 0.86 * Math.sin((i / 6) * Math.PI), -q * 0.86 * Math.cos((i / 6) * Math.PI)]), 10, { color: HUE.deep, kind: 'cloth', ghost: true })); foliage(b, [{ at: [0, y, 0], r: q }], { leaf: 0.1, thick: 1.5 }); }
}
/** Four posts or six, beams across, canes; a creeper has taken it. Centred, `w` along x, on y = 0. */
export function pergola(b: Builder, own: Own, w: number, d: number, h: number, flower = 0.25): void {
  const n = Math.max(2, Math.round(w / 2) + 1);
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const x = (k / (n - 1) - 0.5) * w; bar(b, [x, 0, (s * d) / 2], [x + b.between(-0.03, 0.03), h, (s * d) / 2], 0.11, 0.11, own.wood); }
  for (const s of [-1, 1]) bar(b, [-w / 2 - 0.3, h + 0.05, (s * d) / 2], [w / 2 + 0.3, h + 0.05 + b.between(-0.04, 0.04), (s * d) / 2], 0.11, 0.13, own.wood);
  const m = Math.round(w / 0.42); for (let k = 0; k <= m; k++) { const x = (k / m - 0.5) * (w + 0.3); bar(b, [x, h + 0.14, -d / 2 - b.between(0.2, 0.4)], [x + b.between(-0.04, 0.04), h + 0.14, d / 2 + b.between(0.2, 0.42)], 0.06, 0.08, own.wood); }
  if (own.alive) foliage(b, Array.from({ length: Math.round(w * 2.2) }, () => ({ at: [b.between(-0.5, 0.5) * w, h + b.between(0.1, 0.32), b.between(-0.5, 0.55) * d] as P3, r: b.between(0.26, 0.42) })), { leaf: 0.2, thick: 0.75, flower });
  else for (let k = 0; k < 4; k++) b.tube(curve([[-w / 2, h * 0.3, d / 2], [-w * 0.3, h + 0.2, d * b.between(-0.4, 0.4)], [w * b.between(0, 0.5), h + 0.25, d * b.between(-0.4, 0.4)]], 8), 0.018, 5, { color: 0x7a5f48, kind: 'wood', ghost: true });
}
