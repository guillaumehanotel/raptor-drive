import type { Built } from '../architecture/clay/pack';
import type { P3 } from '../architecture/mesh';
import { CROPS, FIELDS, townLand } from './plan';
import { quads, type Quad } from './quads';

/** THE FIELDS OF THE PLAIN, row by row: the ground itself is too coarse to draw what grows there. */
export interface Plot {
  /** m along the lane and beside it, to x and z. */
  at: (s: number, off: number) => readonly [x: number, z: number, yaw: number]; s: number; off: number; kind: number;
  /** m beside the lane, then along it: those of FIELDS otherwise. */
  wide?: number; long?: number;
}
/** Whether a plot would lie over one of these: where a lane bends, the squares of its two arms meet, and the one on the bend is folded. */
export function crowded(plot: Plot, among: readonly Plot[]): boolean {
  const corners = ({ at, s, off, wide = FIELDS.wide, long = FIELDS.long }: Plot, k: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(s + v * k * long, off + u * k * wide));
  const own = corners(plot, 0.45), half = (plot.long ?? FIELDS.long) / 2;
  if (plot.at(plot.s - half, plot.off)[2] !== plot.at(plot.s + half, plot.off)[2]) return true;
  const [x0, z0] = plot.at(plot.s, plot.off);
  return among.some((other) => {
    const [x1, z1] = other.at(other.s, other.off);
    if (Math.hypot(x1 - x0, z1 - z0) > 60) return false;
    const theirs = corners(other, 0.45);
    // Two convex shapes are apart when a side of one has all of the other behind it.
    return ![own, theirs].some((ring, n) => { const rest = n ? own : theirs, turn = Math.sign(ring.reduce((sum, [x, z], k) => { const [a, c] = ring[(k + 1) % 4]; return sum + x * c - a * z; }, 0)); return ring.some(([x, z], k) => { const [a, c] = ring[(k + 1) % 4]; return rest.every(([px, pz]) => ((a - x) * (pz - z) - (c - z) * (px - x)) * turn < 0); }); });
  });
}
/** m: the earth left bare around a plot, and how far in each of its corners may be: no two are square. */
const PATH = 0.9, ASKEW = 3.4;
/** m from one row to the next, m they stand, share of the row that is leaf: corn, vines, wheat, ploughed earth, clover. */
const ROWS = [[1.9, 1.15, 0.78], [2.1, 0.22, 0.9], [1.5, 0.75, 0.94], [1.7, 0.34, 1], [1.45, 0.5, 0.84]] as const;
const dice = ({ s, off }: Plot, k: number): number => { const v = Math.sin(s * 12.9898 + off * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const mix = (a: number, c: number, t: number): number => [16, 8, 0].reduce((sum, at) => sum | (Math.round(((a >> at) & 255) + (((c >> at) & 255) - ((a >> at) & 255)) * t) << at), 0);
/** A point of a plot, `u` and `v` from -1 to 1 between its four corners: where it is along the lane and beside it. */
export function within(plot: Plot, u: number, v: number): readonly [s: number, off: number] {
  const { s, off, wide = FIELDS.wide, long = FIELDS.long } = plot, p = (u + 1) / 2, q = (v + 1) / 2, inner = (first: number) => { const [a, b, c, d] = [0, 1, 2, 3].map((k) => PATH + ASKEW * dice(plot, first + k)); return (a * (1 - p) + b * p) * (1 - q) + (c * (1 - p) + d * p) * q; };
  return [s + v * (long / 2 - inner(4)), off + u * (wide / 2 - inner(0))];
}
/** `plain`: seen from kilometres away, each plot the one colour of what grows there. */
export function crops(plots: readonly Plot[], plain = false): Built {
  const list: Quad[] = [];
  /** Seen from above, whichever way its corners were given. */
  const face = (a: P3, b: P3, c: P3, d: P3, color: Quad['color']) => {
    const [x1, y1, z1] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], [x2, y2, z2] = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, n = Math.hypot(nx, ny, nz) || 1, up = ny < 0 ? -1 : 1;
    list.push({ at: up > 0 ? [a, b, c, d] : [d, c, b, a], way: [(up * nx) / n, (up * ny) / n, (up * nz) / n], color: typeof color === 'number' || up > 0 ? color : [color[3], color[2], color[1], color[0]], kind: 'plain', wear: 0.1 });
  };
  for (const plot of plots) {
    const { at, kind, wide = FIELDS.wide, long = FIELDS.long } = plot, [each, tall, share] = ROWS[kind], [dark, light] = CROPS[kind], across = dice(plot, 9) < 0.42;
    // Rows run along the lane or toward it: `t` along a row, `r` from one to the next.
    const spot = (r: number, t: number, lift: number): P3 => { const [s, off] = across ? within(plot, t, r) : within(plot, r, t), [x, z] = at(s, off); return [x, townLand(x, z) + lift, z]; };
    const rows = Math.max(4, Math.round(((across ? long : wide) - 2 * PATH - ASKEW) / each)), pieces = 4;
    // Its earth, a little wider than what grows on it, with an edge no plough ever drew straight.
    const EARTH = plain ? 1 : 5, edge = (k: number) => 1.04 + 0.05 * Math.sin(k * 2.7 + plot.s) + 0.05 * dice(plot, 20 + k);
    for (let i = 0; i < EARTH; i++) for (const side of [-1, 1]) {
      const t0 = -1 + (2 * i) / EARTH, t1 = -1 + (2 * (i + 1)) / EARTH, end = (t: number) => t * (Math.abs(t) === 1 ? 1.06 : 1), out = (k: number) => side * edge(k + (side > 0 ? 10 : 0));
      face(spot(0, end(t0), 0.13), spot(0, end(t1), 0.13), spot(out(i + 1), end(t1), 0.03), spot(out(i), end(t0), 0.03), plain ? mix(dark, light, 0.45) : mix(0x7a5236, 0x97693f, dice(plot, 40 + i)));
    }
    if (plain) continue;
    for (let k = 0; k < rows; k++) {
      const mid = -1 + (2 * (k + 0.5)) / rows, half = share / rows, from = -1 + 0.09 * dice(plot, 60 + k), to = 1 - 0.09 * dice(plot, 90 + k);
      let last = dice(plot, 300 + k);
      for (let i = 0; i < pieces; i++) {
        const t0 = from + ((to - from) * i) / pieces, t1 = from + ((to - from) * (i + 1)) / pieces, roll = dice(plot, 120 + k * pieces + i), thin = i === pieces - 1 ? 0.55 : 1;
        // Here and there nothing came up.
        if (roll < 0.035 && kind !== 3) { last = roll; continue; }
        const next = 0.25 + 0.75 * roll, h0 = tall * (i ? 0.75 + 0.25 * last : 0.55), h1 = tall * (0.75 + 0.25 * next) * thin, crest0 = mix(dark, light, 0.45 + 0.55 * last), crest1 = mix(dark, light, 0.45 + 0.55 * next), foot = mix(dark, 0x4a3a24, 0.28);
        for (const side of [-1, 1]) face(spot(mid, t0, 0.12 + h0), spot(mid, t1, 0.12 + h1), spot(mid + side * half, t1, 0.12), spot(mid + side * half, t0, 0.12), [crest0, crest1, foot, foot]);
        last = next;
      }
    }
  }
  return quads(list);
}
