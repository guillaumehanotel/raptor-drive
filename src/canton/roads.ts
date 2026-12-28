import { smoothstep } from '../noise';
import { HALF, RAMPS, ROADS, type RoadKind, type RoadPlan } from './plan';

/** What tools/build-canton.mjs worked out from the plan: x, z, y in turn, a point every 8 m or so, and which ones do not lie on the ground. */
export interface RoadLine { id: string; kind: RoadKind; points: number[]; /** Per span of the plan, first and last point. */ spans: [first: number, last: number][] }

/** One stretch between two points. */
interface Piece { road: Line; k: number; x: number; z: number; y: number; dx: number; dz: number; dy: number; inverse: number; /** 0: on the ground, 1: over a void, 2: under the rock. */ span: 0 | 1 | 2 }
/** The closest place of a road. `off`: m from its middle, positive on its right. `s`: m from its start. */
export interface OnRoad { road: Line; gap: number; off: number; y: number; s: number; k: number; t: number; span: 0 | 1 | 2 }

export class Line {
  readonly x: Float64Array;
  readonly z: Float64Array;
  readonly y: Float64Array;
  /** m from the start. */
  readonly s: Float64Array;
  readonly half: number;
  readonly count: number;
  readonly plan: RoadPlan;
  constructor(readonly id: string, readonly kind: RoadKind, points: ArrayLike<number>, readonly spans: [number, number][], readonly rank: number) {
    const n = this.count = points.length / 3;
    this.plan = ROADS.find((one) => one.id === id)!;
    this.half = HALF[kind];
    [this.x, this.z, this.y, this.s] = [0, 1, 2, 3].map(() => new Float64Array(n)) as [Float64Array, Float64Array, Float64Array, Float64Array];
    for (let k = 0; k < n; k++) { this.x[k] = points[k * 3]; this.z[k] = points[k * 3 + 1]; this.y[k] = points[k * 3 + 2]; if (k) this.s[k] = this.s[k - 1] + Math.hypot(this.x[k] - this.x[k - 1], this.z[k] - this.z[k - 1]); }
  }
  get long(): number { return this.s[this.count - 1]; }
  spanAt(k: number): 0 | 1 | 2 { for (const [n, [a, b]] of this.spans.entries()) if (k >= a && k < b) return this.plan.spans![n].kind === 'tunnel' ? 2 : 1; return 0; }
  /** Place at so many metres from the start. */
  at(s: number): { x: number; z: number; y: number; heading: number; k: number } {
    let low = 0, high = this.count - 2;
    while (low < high) { const mid = (low + high + 1) >> 1; if (this.s[mid] <= s) low = mid; else high = mid - 1; }
    const k = low, t = Math.min(1, Math.max(0, (s - this.s[k]) / (this.s[k + 1] - this.s[k] || 1))), mix = (list: Float64Array) => list[k] + (list[k + 1] - list[k]) * t;
    // The way it looks turns between the points too: what follows the road does not jerk.
    const way = (n: number) => { const a = Math.max(0, n - 1), b = Math.min(this.count - 1, n + 1); return Math.atan2(this.x[b] - this.x[a], this.z[b] - this.z[a]); }, h0 = way(k), h1 = way(k + 1);
    return { x: mix(this.x), z: mix(this.z), y: mix(this.y), heading: h0 + Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) * t, k };
  }
  /** A place beside it: `off` m to its right. */
  beside(s: number, off: number): { x: number; z: number; y: number; heading: number } { const p = this.at(s); return { ...p, x: p.x - Math.cos(p.heading) * off, z: p.z + Math.sin(p.heading) * off }; }
}

const SQUARE = 64, REACH = 72; // m
/** Banks: m down, or up, for each metre away from the road. */
const FILL = 0.5, CUT = 1.35, SHEER = 3.4;
const RANK: Record<RoadKind, number> = { rail: 0, track: 1, road: 2, main: 3 };

/** All the roads of the canton, and what they do to the ground. No three.js here: the threads that build the ground read it too. */
export class RoadMap {
  readonly lines: Line[];
  private readonly squares = new Map<number, Piece[]>();
  private readonly none: Piece[] = [];
  constructor(lines: RoadLine[]) {
    this.lines = lines.map(({ id, kind, points, spans }) => new Line(id, kind, points, spans, RANK[kind]));
    for (const road of [...this.lines].sort((a, b) => a.rank - b.rank)) for (let k = 0; k + 1 < road.count; k++) {
      const x = road.x[k], z = road.z[k], dx = road.x[k + 1] - x, dz = road.z[k + 1] - z, piece: Piece = { road, k, x, z, y: road.y[k], dx, dz, dy: road.y[k + 1] - road.y[k], inverse: 1 / (dx * dx + dz * dz || 1), span: road.spanAt(k) };
      for (let j = Math.floor((Math.min(z, z + dz) - REACH) / SQUARE); j <= Math.floor((Math.max(z, z + dz) + REACH) / SQUARE); j++) for (let i = Math.floor((Math.min(x, x + dx) - REACH) / SQUARE); i <= Math.floor((Math.max(x, x + dx) + REACH) / SQUARE); i++) {
        const key = i * 65536 + j, list = this.squares.get(key);
        if (list) list.push(piece); else this.squares.set(key, [piece]);
      }
    }
  }
  line(id: string): Line { const one = this.lines.find((l) => l.id === id); if (!one) throw new Error(`No road ${id}`); return one; }
  /** Where to join the roads from a place, whatever the distance. Not on the rail, nor over a void. `beyond`: m, no closer than that. */
  nearest(x: number, z: number, beyond = 0): { road: Line; x: number; y: number; z: number; heading: number; s: number } {
    let best = Infinity, line = this.lines[0], at = 0;
    for (const road of this.lines) if (road.kind !== 'rail') for (let k = 0; k < road.count; k++) { const gap = Math.hypot(road.x[k] - x, road.z[k] - z); if (gap >= beyond && gap < best && !road.spanAt(k)) { best = gap; line = road; at = road.s[k]; } }
    return { road: line, s: at, ...line.at(at) };
  }
  /** Those close to a place, the least important first; each in its closest point. Kept in the same objects: read them at once. */
  private readonly found: OnRoad[] = [];
  around(x: number, z: number): OnRoad[] {
    const pieces = this.squares.get(Math.floor(x / SQUARE) * 65536 + Math.floor(z / SQUARE)) ?? this.none, { found } = this;
    let count = 0, last = null as OnRoad | null;
    for (const p of pieces) {
      const u = x - p.x, v = z - p.z, t = Math.min(1, Math.max(0, (u * p.dx + v * p.dz) * p.inverse)), a = u - t * p.dx, b = v - t * p.dz, gap = Math.sqrt(a * a + b * b);
      if (last?.road !== p.road) { if (gap > REACH) continue; last = found[count] ??= { road: p.road, gap: 0, off: 0, y: 0, s: 0, k: 0, t: 0, span: 0 }; count++; last.road = p.road; last.gap = Infinity; }
      if (gap >= last.gap) continue;
      last.gap = gap; last.off = p.dx * v - p.dz * u > 0 ? gap : -gap; last.y = p.y + t * p.dy; last.k = p.k; last.t = t; last.span = p.span; last.s = p.road.s[p.k] + t / Math.sqrt(p.inverse);
    }
    found.length = count;
    return found;
  }
  /** The ground once the roads have been cut in it. `step`: m between two points of who asks; a road is made wide enough for one of them to fall on it. */
  carve(h: number, x: number, z: number, step = 2): number {
    for (const { gap, y, road, span } of this.around(x, z)) {
      if (span === 1) continue;
      if (span === 2) { if (step <= 4 && gap < road.half + 1.5) h = Math.min(h, y); continue; }
      const flat = road.half + (road.rank > 1 ? 2.6 : 1) + (step > 2 ? step * 0.75 : 0), out = Math.max(0, gap - flat), round = out * out / (out + 5); // the edge of a bank is worn
      const least = y - 0.03 - (road.plan.sheer ? SHEER : FILL) * round, most = y - 0.03 + CUT * round;
      h = h < least ? least : h > most ? most : h;
    }
    for (const r of RAMPS) {
      const u = x - r.x, v = z - r.z;
      if (Math.abs(u) > 30 || Math.abs(v) > 30) continue;
      const ahead = u * Math.sin(r.heading) + v * Math.cos(r.heading), side = Math.abs(u * Math.cos(r.heading) - v * Math.sin(r.heading));
      if (ahead > 0 || ahead < -r.run || side > r.half + 3) continue;
      const t = 1 + ahead / r.run;
      h += r.up * t * t * (1.6 - 0.6 * t) * smoothstep(r.half + 3, r.half, side);
    }
    return h;
  }
}
