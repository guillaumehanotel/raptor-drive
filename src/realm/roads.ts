import { SPACING } from '../atlas';
import { FAMILIES } from '../network';
import type { RoadSpec } from './config';
import type { RealmWorld } from './ground';

/** `lane`: the ways in of the places, and the loops which leave a road to come back to it. */
export const WAYS = ['highway', 'road', 'track', 'lane', 'rail', 'pipe'] as const;
export type WayKind = (typeof WAYS)[number];
/** x, z, y in turn, in the coordinates of the realm, about 16 m apart. */
export interface Way { name: string; kind: WayKind; width: number; points: Float32Array }
/** km/h held on average. */
export interface Speeds { highway: number; road: number; track: number; lane: number; offroad: number }
/** Four fifths of what tools/realm-ride.mjs holds without the boost, foot down and never wrong: 229, 224, 197 and 130 km/h. With it: 298, 288, 273 and 140. */
export const SPEEDS: Speeds = { highway: 185, road: 180, track: 155, lane: 60, offroad: 100 };
export interface Route {
  /** m, with the first and last steps off the road. */
  distance: number;
  /** s */
  duration: number;
  /** m off any road. */
  off: number;
  points: [x: number, z: number][];
}
/** m from the line where a road is no longer a road: what the limits do to it, see border.ts. */
export const CLOSED = { range: 400, rift: 45, sandsea: 700, storm: 120, blight: 460, roots: 150 };

/** Every road, railway and pipeline of the realm, whole. */
export function collectWays(world: RealmWorld, width: number, height: number): Way[] {
  const { origin, atlas } = world, segments = new Map<string, { x: number; z: number; y: number; x1: number; z1: number; y1: number; width: number; dirt: boolean }[]>();
  const from = (v: number) => Math.floor(v / SPACING), more = 1200;
  for (let j = from(-height / 2 - more - origin.z + 512); j <= from(height / 2 + more - origin.z + 512); j++) for (let i = from(-width / 2 - more - origin.x); i <= from(width / 2 + more - origin.x); i++) {
    for (const s of atlas.district(i, j).segments) {
      let list = segments.get(s.way);
      if (!list) segments.set(s.way, list = []);
      list.push({ x: s.x + origin.x, z: s.z + origin.z, y: s.y, x1: s.x + s.dx + origin.x, z1: s.z + s.dz + origin.z, y1: s.y + s.dy, width: s.width, dirt: s.dirt });
    }
  }
  const ways: Way[] = [];
  for (const [name, list] of segments) {
    // A way crosses several districts: its pieces are put end to end again.
    const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`, starts = new Map<string, number[]>(), after = new Int32Array(list.length).fill(-1), first = new Uint8Array(list.length).fill(1);
    list.forEach((s, n) => { const k = key(s.x, s.z), known = starts.get(k); if (known) known.push(n); else starts.set(k, [n]); });
    list.forEach((s, n) => {
      for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) for (const m of starts.get(key(s.x1 + a, s.z1 + b)) ?? []) {
        if (m !== n && after[n] < 0 && first[m] && Math.abs(list[m].x - s.x1) + Math.abs(list[m].z - s.z1) < 0.6) { after[n] = m; first[m] = 0; }
      }
    });
    const line = name.startsWith('line'), access = /access|drive|loop/.test(name), widest = Math.max(...list.map((s) => s.width)), { dirt } = list[0];
    const kind: WayKind = line ? (list[0].width < 3 ? 'rail' : 'pipe') : access ? 'lane' : dirt ? 'track' : widest > 9 ? 'highway' : 'road';
    for (let n = 0; n < list.length; n++) if (first[n]) {
      const points = [list[n].x, list[n].z, list[n].y];
      for (let m = n, count = 0; m >= 0 && count < list.length; m = after[m], count++) points.push(list[m].x1, list[m].z1, list[m].y1);
      ways.push({ name, kind, width: kind === 'highway' ? FAMILIES.highway.width : list[n].width, points: Float32Array.from(points) });
    }
  }
  return ways;
}

export const wayOf = (road: RoadSpec): Way => ({ name: `realm ${road.id}`, kind: road.dirt ? 'track' : 'road', width: road.width, points: Float32Array.from(road.points.flat()) });

const STEP = 5; // points of a way between two vertices: 80 m
const HASH = 160; // m
const JOIN = 130; // m between the end of a way in and the road it leaves

/** The roads as a graph, to find one's way. */
export class Roads {
  readonly xs: number[] = [];
  readonly zs: number[] = [];
  /** Vertices of the largest part one can drive through without leaving the roads. */
  readonly main: Uint8Array;
  /** Its share of the length of all the roads. */
  readonly joined: number;
  readonly total: number;
  private readonly links: { to: number; long: number; kind: WayKind; way: number }[][] = [];
  private readonly near = new Map<number, number[]>();

  constructor(readonly ways: Way[], world: RealmWorld) {
    const { border } = world, ends: number[] = [];
    let total = 0;
    const order = ways.map((_, n) => n).filter((n) => ways[n].kind !== 'rail' && ways[n].kind !== 'pipe').sort((a, b) => +(ways[a].kind === 'lane') - +(ways[b].kind === 'lane'));
    for (const n of order) {
      const { points, kind, name } = ways[n], count = points.length / 3, free = kind === 'lane' || name.startsWith('realm');
      let before = -1, long = 0;
      for (let k = 0; k < count; k++) {
        const x = points[k * 3], z = points[k * 3 + 1];
        if (k) long += Math.hypot(x - points[k * 3 - 3], z - points[k * 3 - 2]);
        const end = k === count - 1;
        if (k % STEP && !end) continue;
        const { distance, limit } = border.at(x, z);
        if (distance < CLOSED[limit]) { before = -1; long = 0; continue; }
        // Two roads share the exact same junction.
        const same = !k || end ? this.find(x, z, 3) : -1, v = same >= 0 ? same : this.vertex(x, z);
        if (before >= 0 && before !== v) { this.join(before, v, long, kind, n); total += long; }
        if (free && (!k || end)) ends.push(v);
        before = v;
        long = 0;
      }
    }
    for (const v of ends) { const to = this.find(this.xs[v], this.zs[v], JOIN, v); if (to >= 0) this.join(v, to, Math.hypot(this.xs[v] - this.xs[to], this.zs[v] - this.zs[to]), 'lane', -1); }
    this.total = total;
    [this.main, this.joined] = this.largest();
  }

  get size(): number { return this.xs.length; }
  degree(v: number): number { return this.links[v].length; }

  private vertex(x: number, z: number): number {
    const v = this.xs.length, key = this.cell(x, z), known = this.near.get(key);
    this.xs.push(x); this.zs.push(z); this.links.push([]);
    if (known) known.push(v); else this.near.set(key, [v]);
    return v;
  }
  private cell(x: number, z: number): number { return Math.floor(x / HASH) * 65536 + Math.floor(z / HASH); }
  private join(a: number, b: number, long: number, kind: WayKind, way: number): void {
    this.links[a].push({ to: b, long, kind, way });
    this.links[b].push({ to: a, long, kind, way });
  }

  /** The closest vertex, -1 without one within `reach`. `but`: neither this one nor those it is already joined to. */
  find(x: number, z: number, reach: number, but = -1, only?: (v: number) => boolean): number {
    let best = -1, least = reach;
    const rings = Math.ceil(reach / HASH), ci = Math.floor(x / HASH), cj = Math.floor(z / HASH);
    for (let r = 0; r <= rings; r++) {
      if (best >= 0 && (r - 1) * HASH > least) break;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i += Math.abs(j - cj) === r ? 1 : Math.max(1, 2 * r)) for (const v of this.near.get(i * 65536 + j) ?? []) {
        const d = Math.hypot(this.xs[v] - x, this.zs[v] - z);
        if (d >= least || v === but || (but >= 0 && this.links[but].some((l) => l.to === v)) || (only && !only(v))) continue;
        [best, least] = [v, d];
      }
    }
    return best;
  }

  private largest(): [Uint8Array, number] {
    const part = new Int32Array(this.size).fill(-1), lengths: number[] = [];
    for (let v = 0; v < this.size; v++) if (part[v] < 0) {
      const heap = [v], name = lengths.length;
      let long = 0;
      for (part[v] = name; heap.length;) for (const l of this.links[heap.pop()!]) { long += l.long / 2; if (part[l.to] < 0) { part[l.to] = name; heap.push(l.to); } }
      lengths.push(long);
    }
    const best = lengths.indexOf(Math.max(...lengths));
    return [Uint8Array.from(part, (p) => +(p === best)), lengths.length ? lengths[best] / lengths.reduce((a, b) => a + b) : 0];
  }

  /** Quickest way between two vertices, or to all of them without a goal. `tax`: s added to a way already used, by its rank. */
  search(from: number, goal: number, speeds: Speeds = SPEEDS, tax?: Map<number, number>): { time: Float64Array; before: Int32Array; by: Int32Array } {
    const time = new Float64Array(this.size).fill(Infinity), before = new Int32Array(this.size).fill(-1), by = new Int32Array(this.size).fill(-1), heap = new Heap();
    time[from] = 0;
    heap.push(from, 0);
    while (heap.size) {
      const v = heap.pop(), here = time[v];
      if (v === goal) break;
      if (heap.last > here) continue;
      const { [v]: links } = this.links;
      for (let n = 0; n < links.length; n++) {
        const { to, long, kind, way } = links[n], t = here + long / (speeds[kind as keyof Speeds] / 3.6) * (tax?.get(way) ?? 1);
        if (t < time[to]) { time[to] = t; before[to] = v; by[to] = n; heap.push(to, t); }
      }
    }
    return { time, before, by };
  }

  /** The vertices, the ways and the length of a route found by `search`. */
  trace(found: ReturnType<Roads['search']>, goal: number, speeds: Speeds = SPEEDS): { vertices: number[]; ways: Map<number, number>; distance: number; duration: number } {
    const vertices = [goal], ways = new Map<number, number>();
    let distance = 0, duration = 0;
    for (let v = goal; found.before[v] >= 0; v = found.before[v]) {
      const link = this.links[found.before[v]][found.by[v]];
      distance += link.long;
      duration += link.long / (speeds[link.kind as keyof Speeds] / 3.6);
      ways.set(link.way, (ways.get(link.way) ?? 0) + link.long);
      vertices.push(found.before[v]);
    }
    return { vertices: vertices.reverse(), ways, distance, duration };
  }

  /** From a point to another by the roads, off them until the first and after the last. */
  route(a: { x: number; z: number }, b: { x: number; z: number }, speeds: Speeds = SPEEDS): Route | null {
    const here = (v: number) => this.main[v] === 1, from = this.find(a.x, a.z, 8000, -1, here), to = this.find(b.x, b.z, 8000, -1, here);
    if (from < 0 || to < 0) return null;
    const found = this.search(from, to, speeds);
    if (found.time[to] === Infinity) return null;
    const { vertices, distance, duration } = this.trace(found, to, speeds), { xs, zs } = this;
    const steps = Math.hypot(a.x - xs[from], a.z - zs[from]) + Math.hypot(b.x - xs[to], b.z - zs[to]), off = steps < 160 ? 0 : steps;
    return { distance: distance + steps, duration: duration + steps / (speeds.offroad / 3.6), off, points: [[a.x, a.z], ...vertices.map((v): [number, number] => [xs[v], zs[v]]), [b.x, b.z]] };
  }
}

/** Smallest first. `last`: the value of what was popped. */
export class Heap {
  private readonly names: number[] = [];
  private readonly values: number[] = [];
  last = 0;
  get size(): number { return this.names.length; }
  push(name: number, value: number): void {
    const { names, values } = this;
    let k = names.length;
    for (; k; ) { const up = (k - 1) >> 1; if (values[up] <= value) break; names[k] = names[up]; values[k] = values[up]; k = up; }
    names[k] = name; values[k] = value;
  }
  pop(): number {
    const { names, values } = this, top = names[0], name = names.pop()!, value = values.pop()!, count = names.length;
    this.last = count ? values[0] : value;
    if (count) {
      let k = 0;
      for (;;) {
        let down = 2 * k + 1;
        if (down >= count) break;
        if (down + 1 < count && values[down + 1] < values[down]) down++;
        if (values[down] >= value) break;
        names[k] = names[down]; values[k] = values[down]; k = down;
      }
      names[k] = name; values[k] = value;
    }
    return top;
  }
}
