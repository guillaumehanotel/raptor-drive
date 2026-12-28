import { strongest } from '../biome-map';
import type { RealmWorld } from './ground';
import { Heap, type Route, type Speeds, SPEEDS } from './roads';

const STEP = 160; // m
const LAYERS = ['height', 'rock', 'salt', 'trail', 'square'] as const;
type Layer = (typeof LAYERS)[number];

/** The whole realm read once, a point every 160 m: where a town can stand, where one can pass off the roads. */
export class Survey {
  readonly step = STEP;
  readonly wide: number;
  readonly deep: number;
  readonly x0: number;
  readonly z0: number;
  readonly height: Float32Array;
  readonly rock: Float32Array;
  readonly salt: Float32Array;
  readonly trail: Float32Array;
  readonly mud: Float32Array;
  readonly desert: Uint8Array;
  /** m to the line. */
  readonly edge: Float32Array;
  /** m to the closest road or building, as the generator counts them: up to a few hundred. */
  readonly away: Float32Array;
  private readonly sums = {} as Record<Layer, Float64Array>;

  constructor(world: RealmWorld, width: number, height: number) {
    this.wide = Math.ceil(width / STEP) + 1;
    this.deep = Math.ceil(height / STEP) + 1;
    this.x0 = -(this.wide - 1) / 2 * STEP;
    this.z0 = -(this.deep - 1) / 2 * STEP;
    const count = this.wide * this.deep, { origin, border } = world;
    [this.height, this.rock, this.salt, this.trail, this.mud, this.edge, this.away] = Array.from({ length: 7 }, () => new Float32Array(count));
    this.desert = new Uint8Array(count);
    // By blocks as large as those the generator keeps: far quicker than line after line.
    const block = 6;
    for (let b = 0; b < this.deep; b += block) for (let a = 0; a < this.wide; a += block) for (let j = b; j < Math.min(b + block, this.deep); j++) for (let i = a; i < Math.min(a + block, this.wide); i++) {
      const x = this.x0 + i * STEP, z = this.z0 + j * STEP, k = j * this.wide + i, d = border.distance(x, z);
      this.edge[k] = d;
      if (d < -700) { this.height[k] = 0; continue; }
      const p = world.place(x - origin.x, z - origin.z);
      this.height[k] = p.height; this.rock[k] = p.rock; this.salt[k] = p.salt; this.trail[k] = p.trail; this.mud[k] = p.mud; this.away[k] = Math.min(9999, p.away ?? 9999);
      this.desert[k] = strongest(world.biomesAt(x - origin.x, z - origin.z));
    }
    for (const layer of LAYERS) this.sums[layer] = this.sum(layer);
  }

  index(x: number, z: number): number {
    const i = Math.max(0, Math.min(this.wide - 1, Math.round((x - this.x0) / STEP))), j = Math.max(0, Math.min(this.deep - 1, Math.round((z - this.z0) / STEP)));
    return j * this.wide + i;
  }
  at(k: number): { x: number; z: number } { return { x: this.x0 + (k % this.wide) * STEP, z: this.z0 + Math.floor(k / this.wide) * STEP }; }

  private sum(layer: Layer): Float64Array {
    const { wide, deep } = this, out = new Float64Array((wide + 1) * (deep + 1)), from = layer === 'square' ? this.height : this[layer];
    for (let j = 0; j < deep; j++) for (let i = 0, row = 0; i < wide; i++) {
      const v = from[j * wide + i];
      row += layer === 'square' ? v * v : v;
      out[(j + 1) * (wide + 1) + i + 1] = out[j * (wide + 1) + i + 1] + row;
    }
    return out;
  }

  /** Mean of a layer in a square of `reach` m each way. */
  mean(layer: Layer, x: number, z: number, reach: number): number {
    const { wide, deep, sums: { [layer]: s } } = this, r = Math.round(reach / STEP), i = Math.round((x - this.x0) / STEP), j = Math.round((z - this.z0) / STEP);
    const i0 = Math.max(0, i - r), i1 = Math.min(wide, i + r + 1), j0 = Math.max(0, j - r), j1 = Math.min(deep, j + r + 1), w = wide + 1;
    return (s[j1 * w + i1] - s[j0 * w + i1] - s[j1 * w + i0] + s[j0 * w + i0]) / ((i1 - i0) * (j1 - j0));
  }

  /** m by which the heights differ around a place. */
  uneven(x: number, z: number, reach: number): number { return Math.sqrt(Math.max(0, this.mean('square', x, z, reach) - this.mean('height', x, z, reach) ** 2)); }

  /** Lowest and highest points around. */
  range(x: number, z: number, reach: number): [number, number] {
    const { wide, deep, height } = this, r = Math.round(reach / STEP), i = Math.round((x - this.x0) / STEP), j = Math.round((z - this.z0) / STEP);
    let low = Infinity, high = -Infinity;
    for (let b = Math.max(0, j - r); b <= Math.min(deep - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(wide - 1, i + r); a++) { const h = height[b * wide + a]; if (h < low) low = h; if (h > high) high = h; }
    return [low, high];
  }

  /** The great dry basins: patches of salt, the widest first. km². */
  basins(): { x: number; z: number; area: number; cells: number[] }[] {
    const seen = new Uint8Array(this.salt.length), found: { x: number; z: number; area: number; cells: number[] }[] = [];
    for (let k = 0; k < seen.length; k++) if (!seen[k] && this.salt[k] > 0.5 && this.edge[k] > 200) {
      const cells = [k];
      seen[k] = 1;
      for (let n = 0; n < cells.length; n++) for (const next of [cells[n] - 1, cells[n] + 1, cells[n] - this.wide, cells[n] + this.wide]) if (!seen[next] && this.salt[next] > 0.5 && this.edge[next] > 200) { seen[next] = 1; cells.push(next); }
      const area = cells.length * STEP * STEP / 1e6;
      if (area < 0.6) continue;
      let x = 0, z = 0;
      for (const c of cells) { const p = this.at(c); x += p.x / cells.length; z += p.z / cells.length; }
      found.push({ x, z, area, cells });
    }
    return found.sort((a, b) => b.area - a.area);
  }

  /** Seconds to cross from a point to its neighbour off the roads. Infinity on a wall. */
  private pace(k: number, to: number, long: number, speed: number): number {
    if (this.edge[to] < 60) return Infinity;
    const slope = Math.abs(this.height[to] - this.height[k]) / long;
    if (slope > 0.62) return Infinity;
    return long / speed * (1 + 5 * slope + 0.9 * this.rock[to] + 2.5 * Math.max(0, this.mud[to]) - 0.25 * this.salt[to]);
  }

  /** The quickest way across the land, round the cliffs. */
  crossing(a: { x: number; z: number }, b: { x: number; z: number }, speeds: Speeds = SPEEDS): Route | null {
    const from = this.index(a.x, a.z), goal = this.index(b.x, b.z), { time, before } = this.spread([from], (k, to, long) => this.pace(k, to, long, speeds.offroad / 3.6), goal, (k) => {
      const p = this.at(k); return Math.hypot(p.x - b.x, p.z - b.z) / (speeds.offroad / 3.6) * 0.75;
    });
    if (time[goal] === Infinity) return null;
    const points: [number, number][] = [];
    for (let k = goal; k >= 0; k = before[k]) { const p = this.at(k); points.push([p.x, p.z]); }
    points.reverse();
    points[0] = [a.x, a.z];
    points[points.length - 1] = [b.x, b.z];
    // (Eight directions only: the detours of the grid are taken back.)
    const smooth = points.map((p, n): [number, number] => (n && n < points.length - 1 ? [(points[n - 1][0] + 2 * p[0] + points[n + 1][0]) / 4, (points[n - 1][1] + 2 * p[1] + points[n + 1][1]) / 4] : p));
    let distance = 0;
    for (let n = 1; n < smooth.length; n++) distance += Math.hypot(smooth[n][0] - smooth[n - 1][0], smooth[n][1] - smooth[n - 1][1]);
    const straight = Math.hypot(a.x - b.x, a.z - b.z), long = Math.max(straight, distance * 0.97);
    return { distance: long, duration: Math.max(straight / (speeds.offroad / 3.6), time[goal] * 0.96), off: long, points: smooth };
  }

  /** Dijkstra over the points, eight neighbours each. */
  spread(from: number[], cost: (k: number, to: number, long: number) => number, goal = -1, guess?: (k: number) => number): { time: Float64Array; before: Int32Array } {
    const { wide, deep } = this, time = new Float64Array(wide * deep).fill(Infinity), before = new Int32Array(wide * deep).fill(-1), done = new Uint8Array(wide * deep), heap = new Heap();
    for (const k of from) { time[k] = 0; heap.push(k, 0); }
    while (heap.size) {
      const k = heap.pop();
      if (done[k]) continue;
      done[k] = 1;
      if (k === goal) break;
      const i = k % wide, j = (k - i) / wide;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if ((!a && !b) || i + a < 0 || i + a >= wide || j + b < 0 || j + b >= deep) continue;
        const to = k + b * wide + a;
        if (done[to]) continue;
        const t = time[k] + cost(k, to, a && b ? STEP * Math.SQRT2 : STEP);
        if (t < time[to]) { time[to] = t; before[to] = k; heap.push(to, t + (guess?.(to) ?? 0)); }
      }
    }
    return { time, before };
  }
}
