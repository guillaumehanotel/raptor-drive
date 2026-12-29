import { lerp } from '../noise';
import { clamp } from './geometry';
import type { Place, RoadKind } from './spec';
import { type BuiltRoad, type World, nearestOn } from './terrain';

/**
 * HOW LONG IT TAKES. The roads of the drawn world as a net one can drive: where they meet, how far and how long between two
 * places. A junction is where a point of a road is set on another road (or where one ends on another): two roads that only
 * cross do not meet, one goes over the other.
 */

/** m/s flat out, as measured in the game (229, 224 and 197 km/h; 158 off the roads), and what a bend lets through. */
export const DRIVE: Record<RoadKind, { top: number; grip: number } | null> = {
  main: { top: 63.6, grip: 9 }, road: { top: 62.2, grip: 8.5 }, track: { top: 54.7, grip: 6.5 }, trail: null, rail: null,
};
export const OFFROAD = 30; // m/s across open ground, bumps and detours counted
const GAIN = 5.5, BRAKE = 11; // m/s²
const TURN = 3; // s lost taking another road
const JOIN = 26; // m: closer than this, two roads meet
/** A driver who does not know the road, or looks at the land: this many times the fastest. */
export const EASY = 1.35;

interface Edge { to: number; road: BuiltRoad; from: number; until: number; time: number }
export interface Leg { road: BuiltRoad; from: number; to: number }
export interface Trip { /** m. */ length: number; /** s, flat out. */ time: number; legs: Leg[]; /** m off the roads, at both ends. */ off: number }

export class Routes {
  /** s from the start of each road to each of its points, without lifting. */
  private readonly clock = new Map<BuiltRoad, Float64Array>();
  private readonly nodes: { x: number; z: number; edges: Edge[] }[] = [];
  private readonly stops = new Map<BuiltRoad, { at: number; node: number }[]>();

  constructor(readonly world: World) {
    const roads = world.roads.filter((road) => DRIVE[road.spec.kind]);
    for (const road of roads) this.clock.set(road, clockOf(road));
    const node = (x: number, z: number) => { let k = this.nodes.findIndex((n) => Math.hypot(n.x - x, n.z - z) < JOIN); if (k < 0) k = this.nodes.push({ x, z, edges: [] }) - 1; return k; };
    for (const road of roads) {
      const stops: { at: number; node: number }[] = [], stop = (at: number) => { const [x, z] = pointAt(road, at); stops.push({ at, node: node(x, z) }); };
      stop(0); stop(road.length);
      for (const other of roads) {
        if (other === road) continue;
        for (const [x, z] of other.spec.points) { const near = nearestOn(road, x, z); if (near.gap < JOIN && near.at > JOIN && near.at < road.length - JOIN) stop(near.at); }
      }
      stops.sort((a, b) => a.at - b.at);
      this.stops.set(road, stops);
      for (let k = 0; k + 1 < stops.length; k++) {
        const a = stops[k], b = stops[k + 1];
        if (a.node === b.node) continue;
        const time = this.timeOn(road, a.at, b.at);
        this.nodes[a.node].edges.push({ to: b.node, road, from: a.at, until: b.at, time });
        this.nodes[b.node].edges.push({ to: a.node, road, from: b.at, until: a.at, time });
      }
    }
  }

  /** The closest road one can drive. */
  near(x: number, z: number, reach = 1500): { road: BuiltRoad; at: number; gap: number; y: number } | null {
    let best: { road: BuiltRoad; at: number; gap: number; y: number } | null = null;
    for (const road of this.clock.keys()) { const near = nearestOn(road, x, z); if (near.gap < reach && (!best || near.gap < best.gap)) best = { road, ...near }; }
    return best;
  }

  /** s between two points of a road. */
  timeOn(road: BuiltRoad, from: number, to: number): number {
    const clock = this.clock.get(road)!, read = (at: number) => { const { at: along } = road; let i = Math.min(along.length - 2, Math.max(0, Math.floor((at / road.length) * (along.length - 1)))); while (i > 0 && along[i] > at) i--; while (i < along.length - 2 && along[i + 1] < at) i++; return lerp(clock[i], clock[i + 1], clamp((at - along[i]) / (along[i + 1] - along[i] || 1))); };
    return Math.abs(read(to) - read(from));
  }

  /** The fastest way by road between two points of the land: one drives across open ground to the nearest road and from it. */
  between(ax: number, az: number, bx: number, bz: number, reach = 1500): Trip | null {
    const a = this.near(ax, az, reach), b = this.near(bx, bz, reach);
    if (!a || !b) return null;
    const off = a.gap + b.gap;
    if (a.road === b.road && !this.stops.get(a.road)!.some(({ at }) => at > Math.min(a.at, b.at) && at < Math.max(a.at, b.at))) return { length: Math.abs(a.at - b.at) + off, time: this.timeOn(a.road, a.at, b.at) + off / OFFROAD, legs: [{ road: a.road, from: a.at, to: b.at }], off };
    // From the two junctions around the start to the two around the end.
    const around = (road: BuiltRoad, at: number) => { const stops = this.stops.get(road)!, after = stops.findIndex((s) => s.at >= at), list = after < 0 ? [stops[stops.length - 1]] : after === 0 ? [stops[0]] : [stops[after - 1], stops[after]]; return list.map((s) => ({ ...s, time: this.timeOn(road, at, s.at) })); };
    const starts = around(a.road, a.at), ends = around(b.road, b.at), cost = new Float64Array(this.nodes.length).fill(Infinity), back: (Edge & { node: number } | null)[] = this.nodes.map(() => null), open: number[] = [];
    for (const s of starts) { if (s.time < cost[s.node]) { cost[s.node] = s.time; open.push(s.node); } }
    while (open.length) {
      let k = 0; for (let i = 1; i < open.length; i++) if (cost[open[i]] < cost[open[k]]) k = i;
      const at = open.splice(k, 1)[0], came = back[at];
      for (const edge of this.nodes[at].edges) {
        const time = cost[at] + edge.time + ((came ? came.road : a.road) !== edge.road ? TURN : 0);
        if (time < cost[edge.to]) { cost[edge.to] = time; back[edge.to] = { ...edge, node: at }; if (!open.includes(edge.to)) open.push(edge.to); }
      }
    }
    let best: (typeof ends)[number] | null = null, total = Infinity;
    for (const e of ends) { const time = cost[e.node] + e.time; if (time < total) { total = time; best = e; } }
    if (!best) return null;
    const legs: Leg[] = [{ road: b.road, from: best.at, to: b.at }];
    let node = best.node;
    for (let edge = back[node]; edge; edge = back[node]) { legs.unshift({ road: edge.road, from: edge.from, to: edge.until }); node = edge.node; }
    const start = starts.find((s) => s.node === node)!;
    legs.unshift({ road: a.road, from: a.at, to: start.at });
    const kept = legs.filter((leg) => Math.abs(leg.to - leg.from) > 0.5), length = kept.reduce((sum, leg) => sum + Math.abs(leg.to - leg.from), 0);
    return { length: length + off, time: total + off / OFFROAD, legs: kept, off };
  }

  /** Between two places, each joined to the net where it is the closest. */
  trip(a: Place, b: Place): Trip | null { return this.between(a.x, a.z, b.x, b.z, Math.max(1500, a.radius + 600, b.radius + 600)); }

  /** The points of a trip, one after the other: x, z, y. */
  path(trip: Trip): number[][] {
    const out: number[][] = [];
    for (const { road, from, to } of trip.legs) {
      const { line, at } = road, step = from < to ? 1 : -1, lo = Math.min(from, to), hi = Math.max(from, to);
      out.push(pointAt(road, from));
      for (let i = step > 0 ? 0 : line.length - 1; i >= 0 && i < line.length; i += step) if (at[i] > lo && at[i] < hi) out.push([line[i][0], line[i][1], line[i][2]]);
      out.push(pointAt(road, to));
    }
    return out;
  }
}

/** Where a road is, `at` metres along it: x, z, y. */
export function pointAt(road: BuiltRoad, at: number): number[] {
  const { line, at: along } = road;
  let i = 0; while (i < along.length - 2 && along[i + 1] < at) i++;
  const t = clamp((at - along[i]) / (along[i + 1] - along[i] || 1));
  return [lerp(line[i][0], line[i + 1][0], t), lerp(line[i][1], line[i + 1][1], t), lerp(line[i][2], line[i + 1][2], t)];
}

/** How fast each point of a road is taken, flat out: its bends hold the speed down, and one brakes before them. */
export function speedsOf(road: BuiltRoad): Float64Array {
  const { line, at } = road, n = line.length, how = DRIVE[road.spec.kind]!, v = new Float64Array(n).fill(how.top), reach = 4;
  for (let i = reach; i < n - reach; i++) {
    const [ax, az] = line[i - reach], [bx, bz] = line[i], [cx, cz] = line[i + reach], a = Math.hypot(bx - ax, bz - az), b = Math.hypot(cx - bx, cz - bz), c = Math.hypot(cx - ax, cz - az), cross = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
    if (cross > 1e-6) v[i] = Math.min(how.top, Math.sqrt(how.grip * ((a * b * c) / (2 * cross))));
  }
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * GAIN * (at[i] - at[i - 1])));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * BRAKE * (at[i + 1] - at[i])));
  return v;
}

function clockOf(road: BuiltRoad): Float64Array {
  const v = speedsOf(road), { at } = road, clock = new Float64Array(v.length);
  for (let i = 1; i < v.length; i++) clock[i] = clock[i - 1] + (at[i] - at[i - 1]) / Math.max(4, (v[i] + v[i - 1]) / 2);
  return clock;
}

/** « 6 min 20 » */
export const spell = (seconds: number): string => (seconds < 60 ? `${Math.round(seconds)} s` : `${Math.floor(seconds / 60)} min ${String(Math.round(seconds % 60)).padStart(2, '0')}`);
